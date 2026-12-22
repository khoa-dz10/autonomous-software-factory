use super::*;
use std::{os::windows::fs::MetadataExt, path::{Component, Prefix}};
use windows_sys::Win32::Storage::FileSystem::{GetDriveTypeW, FILE_ATTRIBUTE_REPARSE_POINT};

const README: &str = "ASF application handoff\n\nPython 3.12 or later is required. Run the example command below from this directory.\nmanifest.json identifies the published version and contains its SHA-256.\nverification.json summarizes the original publish operation.\n\n";

pub fn export_release(database: &Path, workspace: &Path, name: &str, run_id: i64) -> Result<Value, String> {
    let _guard = lock(database)?.ok_or("An ASF engine operation is already active")?;
    let connection = db(database)?;
    let target = preview_target(&connection, name, run_id)?;
    let source = operation_directory(workspace, &target.project, target.operation, false)?
        .ok_or("Published version directory missing")?;
    let archive = bounded_archive(&source, target.profile.artifact())?;
    let manifest = bounded_archive(&source, "manifest.json")?;
    if digest(&archive) != target.sha || serde_json::from_slice::<Value>(&manifest).map_err(error)? != target.manifest {
        return Err("Published archive or manifest integrity check failed".into());
    }

    let verification = verification(&connection, &target)?;
    let verification = serde_json::to_vec_pretty(&verification).map_err(error)?;
    let command = match target.profile {
        Profile::Calculator => "python calculator.pyz 17 + 26",
        Profile::Temperature => "python temperature.pyz 20 C",
        Profile::Text => "python text-tool.pyz \"Da Nang\" upper",
        Profile::CsvReport => "python csv-report.pyz input.csv",
    };
    let mut readme = format!("{README}{command}\n");
    if matches!(target.profile, Profile::CsvReport) {
        let spec = match target.manifest.get("report_spec") {
            Some(spec) => serde_json::from_value::<ReportSpec>(spec.clone()).map_err(error)?,
            None => ReportSpec::default(),
        };
        readme.push_str(&format!("Provide a UTF-8 CSV named input.csv with numeric column {}. Output uses {} decimal places.\n", spec.column, spec.decimals));
    }

    let files = [
        (target.profile.artifact(), archive.as_slice()),
        ("manifest.json", manifest.as_slice()),
        ("verification.json", verification.as_slice()),
        ("README.txt", readme.as_bytes()),
    ];
    let handoff_sha256 = handoff_digest(&files);
    let project = Core::new(workspace).project(&target.project)?;
    let release = existing_child(&project, "release")?.ok_or("Release directory missing")?;
    let parent = match existing_child(&release, "asf-exports")? {
        Some(directory) => directory,
        None => contained_child(&release, "asf-exports")?,
    };
    let directory_name = format!("run-{run_id}");
    let (directory, reused) = store_files(&parent, &directory_name, &files)?;
    Ok(json!({"run_id":run_id,"directory":directory,"sha256":target.sha,"handoff_sha256":handoff_sha256,"reused":reused}))
}

fn store_files(parent: &Path, directory_name: &str, files: &[(&str, &[u8])]) -> Result<(PathBuf, bool), String> {
    store_files_with_message(
        parent,
        directory_name,
        files,
        "Existing handoff contains changed files. Move it before saving again.",
    )
}

fn store_files_with_message(
    parent: &Path,
    directory_name: &str,
    files: &[(&str, &[u8])],
    changed_message: &str,
) -> Result<(PathBuf, bool), String> {
    if let Some(directory) = existing_child(parent, directory_name)? {
        if fs::read_dir(&directory).map_err(error)?.take(files.len() + 1).count() != files.len()
            || files.iter().any(|(filename, expected)|
                !bounded_archive(&directory, filename).is_ok_and(|bytes| bytes == *expected))
        {
            return Err(changed_message.into());
        }
        return Ok((directory, true));
    }

    let destination = parent.join(directory_name);
    let nonce = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(error)?.as_nanos();
    let staging = contained_child(parent, &format!(".staging-{}-{nonce}", std::process::id()))?;
    let outcome = (|| {
        for (filename, bytes) in files {
            write_new(&staging.join(filename), bytes)?;
        }
        fs::rename(&staging, &destination).map_err(error)
    })();
    if let Err(message) = outcome {
        for (filename, _) in files {
            let _ = fs::remove_file(staging.join(filename));
        }
        let _ = fs::remove_dir(staging);
        return Err(message);
    }
    Ok((destination, false))
}

fn verification(connection: &Connection, target: &PreviewTarget) -> Result<Value, String> {
    let raw: String = connection.query_row(
        "SELECT evidence FROM engine_release_operations WHERE id=?1 AND project=?2 AND run_id=?3
         AND profile=?4 AND action='publish' AND status='accepted'",
        params![target.operation, target.project, target.run_id, target.profile.id()], |row| row.get(0)
    ).optional().map_err(error)?.ok_or("Accepted publish operation missing")?;
    let evidence: Value = serde_json::from_str(&raw).map_err(error)?;
    let tests = evidence["package_tests"].as_array().filter(|tests| {
        !tests.is_empty() && tests.iter().all(|test| test["passed"] == true)
    }).ok_or("Publish qualification evidence is incomplete")?;
    if evidence["status"] != "accepted" || evidence["sha256"] != target.sha || evidence["profile"] != target.profile.id() {
        return Err("Publish qualification does not match the archive".into());
    }
    let gate = &evidence["acceptance_gate"];
    let gate_summary = if gate.is_null() {
        Value::Null
    } else {
        let results = gate["results"].as_array().ok_or("Missing publish gate results")?;
        let total = results.len();
        let status = if total == 0 {"not_configured"} else {"passed"};
        if gate["status"] != status || gate["total"] != total || gate["passed"] != total
            || gate["run_id"] != target.run_id || gate["sha256"] != target.sha
            || gate["profile"] != target.profile.id() || results.iter().any(|result| result["status"] != "passed") {
            return Err("Publish acceptance evidence does not match the archive".into());
        }
        json!({"status":status,"passed":total,"total":total})
    };
    Ok(json!({"schema":1,"run_id":target.run_id,"profile":target.profile.id(),"sha256":target.sha,
        "publish_operation_id":target.operation,"qualification":{"status":"passed","tests":tests.len()},
        "acceptance_gate":gate_summary}))
}

// Include a format identifier and byte lengths to make the digest unambiguous.
fn prefixed_digest(prefix: &[u8], files: &[(&str, &[u8])]) -> String {
    let mut hash = Sha256::new();
    hash.update(prefix);
    for (name, bytes) in files {
        hash.update((name.len() as u64).to_be_bytes());
        hash.update(name.as_bytes());
        hash.update((bytes.len() as u64).to_be_bytes());
        hash.update(bytes);
    }
    hash.finalize().iter().map(|byte| format!("{byte:02x}")).collect()
}

fn handoff_digest(files: &[(&str, &[u8]); 4]) -> String {
    prefixed_digest(b"ASF-HANDOFF-V1\0", files)
}

fn local_directory(path: &Path) -> Result<PathBuf, String> {
    let mut components = path.components();
    let drive = match components.next() {
        Some(Component::Prefix(prefix)) => match prefix.kind() {
            Prefix::Disk(drive) | Prefix::VerbatimDisk(drive) => drive,
            _ => return Err("Select an absolute directory on a local drive".into()),
        },
        _ => return Err("Select an absolute directory on a local drive".into()),
    };
    if components.next() != Some(Component::RootDir) {
        return Err("Select an absolute directory on a local drive".into());
    }
    let root = [u16::from(drive), u16::from(b':'), u16::from(b'\\'), 0];
    // Windows reports 2 for removable media and 3 for fixed drives.
    if !matches!(unsafe { GetDriveTypeW(root.as_ptr()) }, 2 | 3) {
        return Err("Select a directory on a fixed or removable local drive".into());
    }
    let mut directory = PathBuf::from(format!("{}:\\", char::from(drive)));
    for component in components {
        let Component::Normal(part) = component else { return Err("Invalid directory component".into()); };
        if part.to_string_lossy().contains(':') { return Err("Invalid directory component".into()); }
        directory.push(part);
        let metadata = fs::symlink_metadata(&directory).map_err(error)?;
        if !metadata.is_dir() || metadata.file_attributes() & FILE_ATTRIBUTE_REPARSE_POINT != 0 {
            return Err("Handoff directory cannot contain links or reparse points".into());
        }
    }
    let directory = directory.canonicalize().map_err(error)?;
    let local_prefix = match directory.components().next() {
        Some(Component::Prefix(prefix)) => matches!(prefix.kind(), Prefix::VerbatimDisk(found) | Prefix::Disk(found) if found.eq_ignore_ascii_case(&drive)),
        _ => false,
    };
    if !local_prefix { return Err("Handoff directory resolved outside the selected drive".into()); }
    Ok(directory)
}

struct VerifiedHandoff {
    profile: Profile,
    archive: Vec<u8>,
    manifest: Vec<u8>,
    verification: Vec<u8>,
    readme: Vec<u8>,
    fingerprint: String,
    details: Value,
}

impl VerifiedHandoff {
    fn files(&self) -> [(&str, &[u8]); 4] {
        [
            (self.profile.artifact(), &self.archive),
            ("manifest.json", &self.manifest),
            ("verification.json", &self.verification),
            ("README.txt", &self.readme),
        ]
    }
}

fn read_verified_handoff(directory: &Path, expected: &str) -> Result<VerifiedHandoff, String> {
    let expected = expected.trim();
    if expected.len() != 64 || !expected.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err("Enter the 64-character handoff SHA-256 from the sender".into());
    }

    let directory = local_directory(directory)?;
    if fs::read_dir(&directory).map_err(error)?.take(5).count() != 4 {
        return Err("A handoff must contain exactly four files".into());
    }
    let read = |name: &str| {
        let metadata = fs::symlink_metadata(directory.join(name)).map_err(error)?;
        if metadata.file_attributes() & FILE_ATTRIBUTE_REPARSE_POINT != 0 {
            return Err("Handoff files cannot be links or reparse points".into());
        }
        bounded_archive(&directory, name)
    };
    let manifest_bytes = read("manifest.json")?;
    let manifest: Value = serde_json::from_slice(&manifest_bytes).map_err(error)?;
    let profile = Profile::parse(manifest["profile"].as_str().ok_or("Missing manifest profile")?)?;
    let archive_name = profile.artifact();
    let archive = read(archive_name)?;
    let verification_bytes = read("verification.json")?;
    let readme = read("README.txt")?;
    let actual = handoff_digest(&[
        (archive_name, &archive),
        ("manifest.json", &manifest_bytes),
        ("verification.json", &verification_bytes),
        ("README.txt", &readme),
    ]);
    if !actual.eq_ignore_ascii_case(expected) {
        return Err("Handoff SHA-256 mismatch".into());
    }

    let summary: Value = serde_json::from_slice(&verification_bytes).map_err(error)?;
    let archive_sha256 = digest(&archive);
    let project = manifest["project"].as_str().filter(|name| crate::valid(name)).ok_or("Invalid project in manifest")?;
    let run = manifest["run_id"].as_u64().filter(|run| *run > 0).ok_or("Invalid run ID in manifest")?;
    if manifest["artifact"] != archive_name || manifest["sha256"] != archive_sha256
        || !matches!(manifest["schema"].as_u64(), Some(1..=3))
        || summary["schema"] != 1 || summary["sha256"] != archive_sha256
        || summary["run_id"] != run || summary["profile"] != profile.id()
        || summary["qualification"]["status"] != "passed"
    {
        return Err("Handoff manifest and verification summary disagree".into());
    }
    let details = json!({"project":project,"run_id":run,"profile":profile.id(),
        "archive_sha256":archive_sha256,"handoff_sha256":actual});
    Ok(VerifiedHandoff {
        profile, archive, manifest: manifest_bytes, verification: verification_bytes,
        readme, fingerprint: actual, details,
    })
}

pub fn verify_handoff(directory: &Path, expected: &str) -> Result<Value, String> {
    Ok(read_verified_handoff(directory, expected)?.details)
}

pub fn save_received_handoff(
    database: &Path, workspace: &Path, directory: &Path, expected: &str
) -> Result<Value, String> {
    let handoff = read_verified_handoff(directory, expected)?;
    let _guard = lock(database)?.ok_or("An ASF engine operation is already active")?;
    let releases = match existing_child(workspace, "Releases")? {
        Some(path) => path,
        None => contained_child(workspace, "Releases")?,
    };
    if let Some(archived) = existing_child(&releases, handoff_folder(true))? {
        if existing_child(&archived, &handoff.fingerprint)?.is_some() {
            return Err("Handoff is archived. Restore it to the received catalog.".into());
        }
    }
    let received = match existing_child(&releases, handoff_folder(false))? {
        Some(path) => path,
        None => contained_child(&releases, handoff_folder(false))?,
    };
    let (directory, reused) = store_files(&received, &handoff.fingerprint, &handoff.files())?;
    let mut details = handoff.details;
    details["directory"] = json!(directory);
    details["reused"] = json!(reused);
    Ok(details)
}

fn handoff_fingerprint(value: &str) -> bool {
    value.len() == 64 && value.bytes().all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
}

fn handoff_folder(archived: bool) -> &'static str {
    if archived { "asf-archived" } else { "asf-received" }
}

pub fn set_handoff_archived(
    database: &Path, workspace: &Path, fingerprint: &str, archived: bool
) -> Result<(), String> {
    if !handoff_fingerprint(fingerprint) { return Err("Invalid handoff SHA-256".into()); }
    let _guard = lock(database)?.ok_or("An ASF engine operation is already active")?;
    let releases = existing_child(workspace, "Releases")?.ok_or("No saved handoffs")?;
    let source_parent = existing_child(&releases, handoff_folder(!archived))?.ok_or("Handoff not found")?;
    let source = existing_child(&source_parent, fingerprint)?.ok_or("Handoff not found")?;
    let source = local_directory(&source)?;
    let destination_name = handoff_folder(archived);
    let destination = match existing_child(&releases, destination_name)? {
        Some(path) => path,
        None => contained_child(&releases, destination_name)?,
    };
    let destination = local_directory(&destination)?.join(fingerprint);
    match fs::symlink_metadata(&destination) {
        Ok(_) => return Err("A handoff with this SHA-256 already exists at the destination".into()),
        Err(e) if e.kind() == io::ErrorKind::NotFound => {}
        Err(e) => return Err(error(e)),
    }
    fs::rename(source, destination).map_err(error)
}

#[derive(Deserialize)]
pub struct StoredHandoff {
    fingerprint: String,
    archived: bool,
}

fn load_stored_handoff(releases: &Path, selection: &StoredHandoff) -> Result<VerifiedHandoff, String> {
    if !handoff_fingerprint(&selection.fingerprint) {
        return Err("Invalid handoff SHA-256".into());
    }
    let folder = existing_child(releases, handoff_folder(selection.archived))?
        .ok_or("Handoff catalog not found")?;
    let directory = existing_child(&folder, &selection.fingerprint)?.ok_or("Handoff not found")?;
    read_verified_handoff(&directory, &selection.fingerprint)
}

fn build_comparison(
    releases: &Path, baseline: &StoredHandoff, candidate: &StoredHandoff
) -> Result<Value, String> {
    let baseline = load_stored_handoff(releases, baseline).map_err(|reason| format!("Baseline: {reason}"))?;
    let candidate = load_stored_handoff(releases, candidate).map_err(|reason| format!("Candidate: {reason}"))?;
    let baseline_summary: Value = serde_json::from_slice(&baseline.verification).map_err(error)?;
    let candidate_summary: Value = serde_json::from_slice(&candidate.verification).map_err(error)?;
    let files = ["Application archive", "Manifest", "Verification summary", "README"];
    let changes: Vec<_> = files.iter().zip(baseline.files().into_iter().zip(candidate.files()))
        .map(|(label, (original, compared))| json!({"label":label,"same":original==compared}))
        .collect();
    let publication = |details: Value, summary: Value| json!({
        "details":details,
        "qualification_tests":summary["qualification"]["tests"].as_u64(),
        "acceptance_status":summary["acceptance_gate"]["status"].as_str()
            .filter(|status| matches!(*status,"passed"|"not_configured")),
        "acceptance_passed":summary["acceptance_gate"]["passed"].as_u64(),
        "acceptance_total":summary["acceptance_gate"]["total"].as_u64()
    });
    Ok(json!({
        "baseline":publication(baseline.details, baseline_summary),
        "candidate":publication(candidate.details, candidate_summary),
        "files":changes
    }))
}

fn format_comparison_side(label: &str, side: &Value) -> String {
    let details = &side["details"];
    let project = details["project"].as_str().unwrap_or("unknown");
    let run_id = details["run_id"].as_i64().map(|id| id.to_string()).unwrap_or_else(|| "?".into());
    let profile = details["profile"].as_str().unwrap_or("unknown");
    let qualification = match side["qualification_tests"].as_u64() {
        Some(count) => format!("Qualification {count} tests"),
        None => "Qualification count unavailable".into(),
    };
    let gate = match side["acceptance_status"].as_str() {
        Some("passed") => format!(
            "Acceptance {}/{} passed",
            side["acceptance_passed"].as_u64().unwrap_or(0),
            side["acceptance_total"].as_u64().unwrap_or(0)
        ),
        Some("not_configured") => "Acceptance not configured".into(),
        _ => "Acceptance summary unavailable".into(),
    };
    format!("{label} · {project} · run {run_id} · {profile} · {qualification} · {gate}")
}

fn format_comparison_text(comparison: &Value) -> String {
    let mut lines = vec![
        "Handoff comparison".to_string(),
        format_comparison_side("Baseline", &comparison["baseline"]),
        format_comparison_side("Candidate", &comparison["candidate"]),
    ];
    if let Some(files) = comparison["files"].as_array() {
        for file in files {
            let label = file["label"].as_str().unwrap_or("File");
            let state = if file["same"] == true { "Identical" } else { "Different" };
            lines.push(format!("{label} · {state}"));
        }
    }
    lines.push(String::new());
    lines.push(format!(
        "Baseline handoff SHA-256: {}",
        comparison["baseline"]["details"]["handoff_sha256"].as_str().unwrap_or("")
    ));
    lines.push(format!(
        "Candidate handoff SHA-256: {}",
        comparison["candidate"]["details"]["handoff_sha256"].as_str().unwrap_or("")
    ));
    lines.push("Comparison verifies stored bytes against their folder fingerprints. Confirm those fingerprints with the senders for provenance.".into());
    let mut text = lines.join("\n");
    text.push('\n');
    text
}

pub fn compare_stored_handoffs(
    database: &Path, workspace: &Path, baseline: StoredHandoff, candidate: StoredHandoff
) -> Result<Value, String> {
    let _guard = lock(database)?.ok_or("An ASF engine operation is already active")?;
    let releases = existing_child(workspace, "Releases")?.ok_or("No saved handoffs")?;
    build_comparison(&releases, &baseline, &candidate)
}

pub fn export_comparison_report(
    database: &Path, workspace: &Path, baseline: StoredHandoff, candidate: StoredHandoff
) -> Result<Value, String> {
    let _guard = lock(database)?.ok_or("An ASF engine operation is already active")?;
    let releases = existing_child(workspace, "Releases")?.ok_or("No saved handoffs")?;
    let comparison = build_comparison(&releases, &baseline, &candidate)?;
    let report_json = json!({
        "schema": 1,
        "format": "ASF-COMPARISON-V1",
        "baseline": comparison["baseline"],
        "candidate": comparison["candidate"],
        "files": comparison["files"],
        "note": "Comparison verifies stored bytes against their folder fingerprints. Confirm those fingerprints with the senders for provenance."
    });
    let json_bytes = serde_json::to_vec_pretty(&report_json).map_err(error)?;
    let text_bytes = format_comparison_text(&comparison);
    let files: [(&str, &[u8]); 2] = [
        ("comparison.json", json_bytes.as_slice()),
        ("report.txt", text_bytes.as_bytes()),
    ];
    let report_sha256 = prefixed_digest(b"ASF-COMPARISON-V1\0", &files);
    let parent = match existing_child(&releases, "asf-comparisons")? {
        Some(directory) => directory,
        None => contained_child(&releases, "asf-comparisons")?,
    };
    let (directory, reused) = store_files_with_message(
        &parent,
        &report_sha256,
        &files,
        "Existing comparison report contains changed files. Move it before exporting again.",
    )?;
    Ok(json!({
        "directory": directory,
        "report_sha256": report_sha256,
        "reused": reused,
        "baseline_sha256": baseline.fingerprint,
        "candidate_sha256": candidate.fingerprint
    }))
}

fn read_verified_comparison_report(directory: &Path, expected: &str) -> Result<(Value, String), String> {
    if !handoff_fingerprint(expected) {
        return Err("Invalid comparison report SHA-256".into());
    }
    let directory = local_directory(directory)?;
    if fs::read_dir(&directory).map_err(error)?.take(3).count() != 2 {
        return Err("Comparison report folder must contain comparison.json and report.txt".into());
    }
    let json_bytes = bounded_archive(&directory, "comparison.json")?;
    let text_bytes = bounded_archive(&directory, "report.txt")?;
    let files: [(&str, &[u8]); 2] = [
        ("comparison.json", json_bytes.as_slice()),
        ("report.txt", text_bytes.as_slice()),
    ];
    if prefixed_digest(b"ASF-COMPARISON-V1\0", &files) != expected {
        return Err("Comparison report SHA-256 mismatch".into());
    }
    let comparison: Value = serde_json::from_slice(&json_bytes).map_err(error)?;
    if comparison["format"] != "ASF-COMPARISON-V1" || comparison["schema"] != 1 {
        return Err("Unsupported comparison report format".into());
    }
    let report_text = String::from_utf8(text_bytes).map_err(|_| "Comparison report text is not valid UTF-8".to_string())?;
    Ok((comparison, report_text))
}

/// Lists saved comparison reports, rechecking each report against its folder SHA-256.
pub fn list_comparison_reports(workspace: &Path) -> Result<Value, String> {
    let Some(releases) = existing_child(workspace, "Releases")? else {
        return Ok(json!([]));
    };
    let Some(parent) = existing_child(&releases, "asf-comparisons")? else {
        return Ok(json!([]));
    };
    let parent = local_directory(&parent)?;
    let mut rows = Vec::new();
    for entry in fs::read_dir(&parent).map_err(error)? {
        let entry = entry.map_err(error)?;
        let name = entry.file_name();
        let Some(fingerprint) = name.to_str() else { continue };
        if !handoff_fingerprint(fingerprint) {
            continue;
        }
        let directory = entry.path();
        let row = match read_verified_comparison_report(&directory, fingerprint) {
            Ok((comparison, _)) => {
                let files = comparison["files"].as_array();
                let file_count = files.map(|list| list.len()).unwrap_or(0);
                let identical_count = files
                    .map(|list| list.iter().filter(|item| item["same"] == true).count())
                    .unwrap_or(0);
                json!({
                    "report_sha256": fingerprint,
                    "status": "intact",
                    "directory": directory,
                    "baseline_project": comparison["baseline"]["details"]["project"],
                    "baseline_run_id": comparison["baseline"]["details"]["run_id"],
                    "baseline_profile": comparison["baseline"]["details"]["profile"],
                    "candidate_project": comparison["candidate"]["details"]["project"],
                    "candidate_run_id": comparison["candidate"]["details"]["run_id"],
                    "candidate_profile": comparison["candidate"]["details"]["profile"],
                    "identical_count": identical_count,
                    "file_count": file_count
                })
            }
            Err(reason) => json!({
                "report_sha256": fingerprint,
                "status": "invalid",
                "directory": directory,
                "reason": reason
            }),
        };
        rows.push(row);
    }
    rows.sort_by(|a, b| a["report_sha256"].as_str().cmp(&b["report_sha256"].as_str()));
    Ok(json!(rows))
}

/// Re-verifies and returns a single saved comparison report by SHA-256.
pub fn read_comparison_report(workspace: &Path, fingerprint: &str) -> Result<Value, String> {
    if !handoff_fingerprint(fingerprint) {
        return Err("Invalid comparison report SHA-256".into());
    }
    let releases = existing_child(workspace, "Releases")?.ok_or("No saved comparison reports")?;
    let parent = existing_child(&releases, "asf-comparisons")?.ok_or("No saved comparison reports")?;
    let directory = existing_child(&parent, fingerprint)?.ok_or("Comparison report not found")?;
    let (comparison, report_text) = read_verified_comparison_report(&directory, fingerprint)?;
    Ok(json!({
        "report_sha256": fingerprint,
        "directory": directory,
        "report_text": report_text,
        "comparison": comparison
    }))
}

/// Lists the stored handoffs, rechecking their contents against their folder names.
pub fn list_received_handoffs(workspace: &Path, archived: bool) -> Result<Value, String> {
    let Some(releases) = existing_child(workspace, "Releases")? else {
        return Ok(json!([]));
    };
    let Some(received) = existing_child(&releases, handoff_folder(archived))? else {
        return Ok(json!([]));
    };
    let received = local_directory(&received)?;
    let mut rows = Vec::new();
    for entry in fs::read_dir(&received).map_err(error)? {
        let entry = entry.map_err(error)?;
        let name = entry.file_name();
        let Some(fingerprint) = name.to_str() else { continue };
        // M15 uses lowercase hexadecimal names. Ignore temporary and unrelated entries.
        if !handoff_fingerprint(fingerprint) {
            continue;
        }
        let directory = entry.path();
        let mut row = match read_verified_handoff(&directory, fingerprint) {
            Ok(handoff) => {
                let mut details = handoff.details;
                details["status"] = json!("intact");
                details
            }
            Err(reason) => json!({"handoff_sha256":fingerprint,"status":"invalid","reason":reason}),
        };
        row["directory"] = json!(directory);
        rows.push(row);
    }
    rows.sort_by(|a,b| a["handoff_sha256"].as_str().cmp(&b["handoff_sha256"].as_str()));
    Ok(json!(rows))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn saved_handoff_is_byte_exact_and_rejects_changed_copies() {
        let nonce = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let root = std::env::temp_dir().join(format!("asf-m15-handoff-{}-{nonce}", std::process::id()));
        let db = root.join("Projects/Studio/studio.sqlite3");
        fs::create_dir_all(db.parent().unwrap()).unwrap();
        let source = root.join("receipt");
        fs::create_dir(&source).unwrap();

        let archive = b"example payload, never executed";
        let sha = digest(archive);
        let manifest = serde_json::to_vec(&json!({"schema":1,"project":"Received","profile":"calculator",
            "run_id":9,"artifact":"calculator.pyz","sha256":sha})).unwrap();
        let summary = serde_json::to_vec(&json!({"schema":1,"profile":"calculator","run_id":9,
            "sha256":sha,"qualification":{"status":"passed"}})).unwrap();
        let files: [(&str, &[u8]);4] = [
            ("calculator.pyz",archive),
            ("manifest.json",&manifest),
            ("verification.json",&summary),
            ("README.txt",b"receipt"),
        ];
        for (name, bytes) in files {
            fs::write(source.join(name), bytes).unwrap();
        }
        let expected = handoff_digest(&files);
        assert!(save_received_handoff(&db,&root,&source,&"0".repeat(64)).is_err());
        assert!(!root.join("Releases").exists());
        assert_eq!(list_received_handoffs(&root,false).unwrap(),json!([]));

        let first = save_received_handoff(&db,&root,&source,&expected).unwrap();
        assert_eq!(first["reused"],false);
        let directory = PathBuf::from(first["directory"].as_str().unwrap());
        assert_eq!(directory.file_name().unwrap().to_str().unwrap(),expected);
        assert_eq!(verify_handoff(&directory,&expected).unwrap()["run_id"],9);
        assert_eq!(save_received_handoff(&db,&root,&source,&expected).unwrap()["reused"],true);
        assert!(set_handoff_archived(&db,&root,"../receipt",true).is_err());
        set_handoff_archived(&db,&root,&expected,true).unwrap();
        assert!(!directory.exists());
        let choice = || StoredHandoff {fingerprint:expected.clone(),archived:true};
        let comparison = compare_stored_handoffs(&db,&root,choice(),choice()).unwrap();
        assert!(comparison["files"].as_array().unwrap().iter().all(|row| row["same"] == true));
        let missing = StoredHandoff {fingerprint:expected.clone(),archived:false};
        assert!(compare_stored_handoffs(&db,&root,choice(),missing).unwrap_err().starts_with("Candidate:"));
        let archived = list_received_handoffs(&root,true).unwrap();
        assert_eq!(archived[0]["status"],"intact");
        assert_eq!(archived[0]["handoff_sha256"],expected);
        assert_eq!(list_received_handoffs(&root,false).unwrap(),json!([]));
        assert!(save_received_handoff(&db,&root,&source,&expected).unwrap_err().contains("archived"));
        fs::create_dir(&directory).unwrap();
        fs::write(directory.join("marker"),b"do not overwrite").unwrap();
        assert!(set_handoff_archived(&db,&root,&expected,false).unwrap_err().contains("already exists"));
        assert_eq!(fs::read(directory.join("marker")).unwrap(),b"do not overwrite");
        fs::remove_file(directory.join("marker")).unwrap();
        fs::remove_dir(&directory).unwrap();
        set_handoff_archived(&db,&root,&expected,false).unwrap();
        assert_eq!(list_received_handoffs(&root,true).unwrap(),json!([]));
        let catalog = list_received_handoffs(&root,false).unwrap();
        assert_eq!(catalog[0]["status"],"intact");
        assert_eq!(catalog[0]["project"],"Received");
        assert_eq!(catalog[0]["handoff_sha256"],expected);
        let vault = directory.parent().unwrap();
        fs::create_dir(vault.join(".staging-unused")).unwrap();
        fs::create_dir(vault.join("unrelated")).unwrap();
        fs::create_dir(vault.join("0".repeat(64))).unwrap();
        let catalog = list_received_handoffs(&root,false).unwrap();
        assert_eq!(catalog.as_array().unwrap().len(),2);
        assert_eq!(catalog[0]["status"],"invalid");
        assert_eq!(catalog[1]["status"],"intact");
        for (name, bytes) in files {
            assert_eq!(fs::read(directory.join(name)).unwrap(),bytes);
        }
        fs::write(source.join("README.txt"),b"changed source").unwrap();
        assert!(save_received_handoff(&db,&root,&source,&expected).unwrap_err().contains("mismatch"));
        assert_eq!(fs::read(directory.join("README.txt")).unwrap(),b"receipt");
        fs::write(source.join("README.txt"),b"receipt").unwrap();
        fs::write(directory.join("README.txt"),b"changed destination").unwrap();
        assert!(save_received_handoff(&db,&root,&source,&expected).unwrap_err().contains("changed files"));
        assert_eq!(fs::read(directory.join("README.txt")).unwrap(),b"changed destination");
        let choice = || StoredHandoff {fingerprint:expected.clone(),archived:false};
        assert!(compare_stored_handoffs(&db,&root,choice(),choice()).unwrap_err().contains("mismatch"));
        let catalog = list_received_handoffs(&root,false).unwrap();
        assert_eq!(catalog[1]["status"],"invalid");
        assert!(catalog[1]["project"].is_null());
        assert!(catalog[1]["reason"].as_str().unwrap().contains("mismatch"));
        assert!(!db.exists());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn comparison_report_exports_reuses_and_blocks_tamper() {
        let nonce = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let root = std::env::temp_dir().join(format!("asf-m19-compare-report-{}-{nonce}", std::process::id()));
        let db = root.join("Projects/Studio/studio.sqlite3");
        fs::create_dir_all(db.parent().unwrap()).unwrap();

        let make_handoff = |label: &str, project: &str, run_id: i64, profile: &str, artifact: &str, readme: &[u8]| -> (PathBuf, String) {
            let dir = root.join(format!("src-{label}"));
            fs::create_dir(&dir).unwrap();
            let archive = format!("payload-{label}").into_bytes();
            let sha = digest(&archive);
            let manifest = serde_json::to_vec(&json!({
                "schema":1,"project":project,"profile":profile,"run_id":run_id,"artifact":artifact,"sha256":sha
            })).unwrap();
            let summary = serde_json::to_vec(&json!({
                "schema":1,"profile":profile,"run_id":run_id,"sha256":sha,
                "qualification":{"status":"passed","tests":8},
                "acceptance_gate":{"status":"passed","passed":1,"total":1}
            })).unwrap();
            let files: [(&str, &[u8]); 4] = [
                (artifact, archive.as_slice()),
                ("manifest.json", manifest.as_slice()),
                ("verification.json", summary.as_slice()),
                ("README.txt", readme),
            ];
            for (name, bytes) in files {
                fs::write(dir.join(name), bytes).unwrap();
            }
            (dir, handoff_digest(&files))
        };

        let (src_a, fp_a) = make_handoff("a", "CalcProj", 3, "calculator", "calculator.pyz", b"readme-calc");
        let (src_b, fp_b) = make_handoff("b", "TempProj", 4, "temperature", "temperature.pyz", b"readme-temp");
        let saved_a = save_received_handoff(&db, &root, &src_a, &fp_a).unwrap();
        let dir_a = PathBuf::from(saved_a["directory"].as_str().unwrap());
        save_received_handoff(&db, &root, &src_b, &fp_b).unwrap();
        set_handoff_archived(&db, &root, &fp_b, true).unwrap();

        let sel_a = || StoredHandoff { fingerprint: fp_a.clone(), archived: false };
        let sel_b = || StoredHandoff { fingerprint: fp_b.clone(), archived: true };

        let invalid = StoredHandoff { fingerprint: "../bad".into(), archived: false };
        assert!(export_comparison_report(&db, &root, invalid, sel_b()).is_err());

        let same_first = export_comparison_report(&db, &root, sel_a(), sel_a()).unwrap();
        assert_eq!(same_first["reused"], false);
        let same_dir = PathBuf::from(same_first["directory"].as_str().unwrap());
        let same_json: Value = serde_json::from_slice(&fs::read(same_dir.join("comparison.json")).unwrap()).unwrap();
        assert_eq!(same_json["format"], "ASF-COMPARISON-V1");
        assert!(same_json["files"].as_array().unwrap().iter().all(|f| f["same"] == true));
        let same_text = fs::read_to_string(same_dir.join("report.txt")).unwrap();
        assert!(same_text.contains("Application archive · Identical"));
        assert!(same_text.contains(&fp_a));
        assert_eq!(export_comparison_report(&db, &root, sel_a(), sel_a()).unwrap()["reused"], true);

        let diff = export_comparison_report(&db, &root, sel_a(), sel_b()).unwrap();
        assert_eq!(diff["reused"], false);
        let diff_dir = PathBuf::from(diff["directory"].as_str().unwrap());
        let diff_json: Value = serde_json::from_slice(&fs::read(diff_dir.join("comparison.json")).unwrap()).unwrap();
        assert!(diff_json["files"].as_array().unwrap().iter().all(|f| f["same"] == false));
        let diff_text = fs::read_to_string(diff_dir.join("report.txt")).unwrap();
        assert!(diff_text.contains("Baseline · CalcProj · run 3 · calculator · Qualification 8 tests · Acceptance 1/1 passed"));
        assert!(diff_text.contains("Candidate · TempProj · run 4 · temperature · Qualification 8 tests · Acceptance 1/1 passed"));
        assert!(diff_text.contains("Application archive · Different"));

        // Tamper saved report -> re-export blocked and altered file preserved.
        fs::write(diff_dir.join("report.txt"), b"edited report").unwrap();
        assert!(export_comparison_report(&db, &root, sel_a(), sel_b()).unwrap_err().contains("changed files"));
        assert_eq!(fs::read(diff_dir.join("report.txt")).unwrap(), b"edited report");

        // Tamper source handoff -> export blocked.
        let count_before = fs::read_dir(root.join("Releases/asf-comparisons")).unwrap().count();
        fs::write(dir_a.join("README.txt"), b"tampered").unwrap();
        assert!(export_comparison_report(&db, &root, sel_a(), sel_b()).unwrap_err().contains("mismatch"));
        assert_eq!(fs::read_dir(root.join("Releases/asf-comparisons")).unwrap().count(), count_before);

        assert!(!db.exists());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn comparison_report_catalog_verifies_ignores_junk_and_reads_intact() {
        let nonce = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let root = std::env::temp_dir().join(format!("asf-m20-report-catalog-{}-{nonce}", std::process::id()));
        let db = root.join("Projects/Studio/studio.sqlite3");
        fs::create_dir_all(db.parent().unwrap()).unwrap();

        assert_eq!(list_comparison_reports(&root).unwrap(), json!([]));
        assert!(read_comparison_report(&root, "../bad").is_err());

        let make_handoff = |label: &str, project: &str, run_id: i64, profile: &str, artifact: &str, readme: &[u8]| -> (PathBuf, String) {
            let dir = root.join(format!("src-{label}"));
            fs::create_dir(&dir).unwrap();
            let archive = format!("payload-{label}").into_bytes();
            let sha = digest(&archive);
            let manifest = serde_json::to_vec(&json!({
                "schema":1,"project":project,"profile":profile,"run_id":run_id,"artifact":artifact,"sha256":sha
            })).unwrap();
            let summary = serde_json::to_vec(&json!({
                "schema":1,"profile":profile,"run_id":run_id,"sha256":sha,
                "qualification":{"status":"passed","tests":8}
            })).unwrap();
            let files: [(&str, &[u8]); 4] = [
                (artifact, archive.as_slice()),
                ("manifest.json", manifest.as_slice()),
                ("verification.json", summary.as_slice()),
                ("README.txt", readme),
            ];
            for (name, bytes) in files {
                fs::write(dir.join(name), bytes).unwrap();
            }
            (dir, handoff_digest(&files))
        };

        let (src_a, fp_a) = make_handoff("a", "CalcA", 3, "calculator", "calculator.pyz", b"readme-a");
        let (src_b, fp_b) = make_handoff("b", "CalcB", 6, "calculator", "calculator.pyz", b"readme-a");
        save_received_handoff(&db, &root, &src_a, &fp_a).unwrap();
        save_received_handoff(&db, &root, &src_b, &fp_b).unwrap();
        let sel_a = || StoredHandoff { fingerprint: fp_a.clone(), archived: false };
        let sel_b = || StoredHandoff { fingerprint: fp_b.clone(), archived: false };

        let exported = export_comparison_report(&db, &root, sel_a(), sel_b()).unwrap();
        let report_sha = exported["report_sha256"].as_str().unwrap().to_string();
        let report_dir = PathBuf::from(exported["directory"].as_str().unwrap());

        let reports_root = root.join("Releases/asf-comparisons");
        fs::create_dir(reports_root.join(".staging-ignore")).unwrap();
        fs::create_dir(reports_root.join("unrelated")).unwrap();
        let bad_sha = "f".repeat(64);
        fs::create_dir(reports_root.join(&bad_sha)).unwrap();

        let catalog = list_comparison_reports(&root).unwrap();
        let rows = catalog.as_array().unwrap();
        assert_eq!(rows.len(), 2);
        let intact = rows.iter().find(|r| r["report_sha256"] == report_sha).unwrap();
        assert_eq!(intact["status"], "intact");
        assert_eq!(intact["baseline_run_id"], 3);
        assert_eq!(intact["candidate_run_id"], 6);
        assert_eq!(intact["identical_count"], 1);
        assert_eq!(intact["file_count"], 4);
        let invalid = rows.iter().find(|r| r["report_sha256"] == bad_sha).unwrap();
        assert_eq!(invalid["status"], "invalid");

        let opened = read_comparison_report(&root, &report_sha).unwrap();
        assert_eq!(opened["report_sha256"], report_sha);
        assert!(opened["report_text"].as_str().unwrap().contains("README · Identical"));
        assert!(read_comparison_report(&root, &bad_sha).is_err());

        // Tamper report -> catalog flags invalid independently and read fails.
        fs::write(report_dir.join("report.txt"), b"altered").unwrap();
        let after_tamper = list_comparison_reports(&root).unwrap();
        let tampered_row = after_tamper.as_array().unwrap().iter().find(|r| r["report_sha256"] == report_sha).unwrap();
        assert_eq!(tampered_row["status"], "invalid");
        assert!(tampered_row["reason"].as_str().unwrap().contains("mismatch"));
        assert!(read_comparison_report(&root, &report_sha).unwrap_err().contains("mismatch"));

        assert!(!db.exists());
        fs::remove_dir_all(root).unwrap();
    }
}
