//! Versioned publication and activation of previously accepted engine artifacts.
use super::*;
use sha2::{Digest, Sha256};
use std::io::{Read, Write};

const MAX_ARCHIVE: u64 = 1024 * 1024;
mod acceptance;
mod handoff;
pub use handoff::{compare_stored_handoffs, export_comparison_report, list_comparison_reports, read_comparison_report, StoredHandoff, export_release, list_received_handoffs, save_received_handoff, set_handoff_archived, verify_handoff};
pub use acceptance::{suite_case_history, suite_case_details, compare_case_revisions, replace_case_expectations, CaseExpectations, save_case,set_case_enabled,run_suite,acceptance_history,CaseDraft};

pub(super) fn schema(connection: &Connection) -> Result<(), String> {
    connection.execute_batch(
        "CREATE TABLE IF NOT EXISTS engine_release_operations(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project TEXT COLLATE NOCASE NOT NULL REFERENCES projects(name),
            profile TEXT NOT NULL,
            run_id INTEGER NOT NULL REFERENCES engine_runs(id),
            action TEXT NOT NULL CHECK(action IN ('publish','activate')),
            previous_run INTEGER REFERENCES engine_runs(id),
            status TEXT NOT NULL,
            evidence TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS engine_releases(
            run_id INTEGER PRIMARY KEY REFERENCES engine_runs(id),
            project TEXT COLLATE NOCASE NOT NULL REFERENCES projects(name),
            profile TEXT NOT NULL,
            operation_id INTEGER NOT NULL UNIQUE REFERENCES engine_release_operations(id),
            sha256 TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS engine_release_heads(
            project TEXT COLLATE NOCASE NOT NULL REFERENCES projects(name),
            profile TEXT NOT NULL,
            run_id INTEGER NOT NULL REFERENCES engine_releases(run_id),
            PRIMARY KEY(project,profile)
        );
        CREATE TABLE IF NOT EXISTS engine_previews(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project TEXT COLLATE NOCASE NOT NULL REFERENCES projects(name),
            run_id INTEGER NOT NULL REFERENCES engine_releases(run_id),
            profile TEXT NOT NULL,
            sha256 TEXT NOT NULL,
            input_sha256 TEXT NOT NULL,
            status TEXT NOT NULL,
            evidence TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );"
    ).map_err(error)?;
    acceptance::schema(connection)
}

fn project_name(connection: &Connection, name: &str) -> Result<String, String> {
    if !super::super::valid(name) {
        return Err("Invalid project name".into());
    }
    connection.query_row("SELECT name FROM projects WHERE name=?1", [name], |r| r.get(0)).map_err(error)
}

fn operation_directory(workspace: &Path, project: &str, id: i64, create: bool) -> Result<Option<PathBuf>, String> {
    let project = Core::new(workspace).project(project)?;
    let Some(release) = existing_child(&project, "release")? else {
        return if create { Err("Release directory missing".into()) } else { Ok(None) };
    };
    let parent = match existing_child(&release, "asf-operations")? {
        Some(parent) => parent,
        None if create => contained_child(&release, "asf-operations")?,
        None => return Ok(None),
    };
    let name = format!("operation-{id}");
    if create {
        contained_child(&parent, &name).map(Some)
    } else {
        existing_child(&parent, &name)
    }
}

fn cleanup_operation(workspace: &Path, project: &str, id: i64) -> Result<Value, String> {
    let Some(directory)=operation_directory(workspace,project,id,false)? else{return Ok(json!({"recovered":[]}));};
    let mut recovery=cleanup_attempt(workspace,&directory)?;
    let mut gate_recovery=Vec::new();
    for entry in fs::read_dir(&directory).map_err(error)?{
        let entry=entry.map_err(error)?;
        let name=entry.file_name();
        let name=name.to_string_lossy();
        if name.strip_prefix("gate-case-").is_some_and(|suffix|!suffix.is_empty() && suffix.bytes().all(|b|b.is_ascii_digit())){
            let child=existing_child(&directory,&name)?.ok_or("Gate case directory missing")?;
            gate_recovery.push(cleanup_preview_input(workspace,&child)?);
        }
    }
    if !gate_recovery.is_empty(){recovery["gate_recovery"]=json!(gate_recovery);}
    Ok(recovery)
}

pub(super) fn recover(connection: &Connection, workspace: &Path) -> Result<(), String> {
    let operations = {
        let mut statement = connection.prepare(
            "SELECT id,project,evidence FROM engine_release_operations WHERE status IN ('running','cleanup_pending')"
        ).map_err(error)?;
        let rows = statement.query_map([], |r| Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?, r.get::<_, String>(2)?))).map_err(error)?;
        rows.collect::<Result<Vec<_>, _>>().map_err(error)?
    };
    for (id, project, raw) in operations {
        let mut evidence: Value = serde_json::from_str(&raw).map_err(error)?;
        if let Some(gate)=evidence.get_mut("acceptance_gate"){
            acceptance::finish_uncompleted_gate(gate,"interrupted","interrupted","Release interrupted before verdict was recorded");
        }
        let status = match cleanup_operation(workspace, &project, id) {
            Ok(recovery) => {
                evidence["sandbox_recovery"] = recovery;
                "interrupted"
            }
            Err(message) => {
                evidence["sandbox_recovery"] = json!({"error":message});
                "cleanup_pending"
            }
        };
        connection.execute(
            "UPDATE engine_release_operations SET status=?1,evidence=?2 WHERE id=?3",
            params![status, evidence.to_string(), id]
        ).map_err(error)?;
    }
    recover_previews(connection,workspace)?;
    acceptance::recover(connection)
}

fn bounded_archive(directory: &Path, filename: &str) -> Result<Vec<u8>, String> {
    let path = directory.join(filename);
    let metadata = fs::symlink_metadata(&path).map_err(error)?;
    if !metadata.is_file() || metadata.file_type().is_symlink() || path.canonicalize().map_err(error)? != path {
        return Err("Archive outside expected release directory".into());
    }
    let file = OpenOptions::new().read(true).share_mode(1).open(&path).map_err(error)?;
    let mut bytes = Vec::new();
    file.take(MAX_ARCHIVE + 1).read_to_end(&mut bytes).map_err(error)?;
    if bytes.len() as u64 > MAX_ARCHIVE {
        return Err("Archive exceeds 1 MiB".into());
    }
    Ok(bytes)
}

fn digest(bytes: &[u8]) -> String {
    Sha256::digest(bytes).iter().map(|byte| format!("{byte:02x}")).collect()
}

fn write_new(path: &Path, bytes: &[u8]) -> Result<(), String> {
    let mut file = OpenOptions::new().write(true).create_new(true).open(path).map_err(error)?;
    file.write_all(bytes).and_then(|_| file.sync_all()).map_err(error)
}

fn accepted_manifest(connection: &Connection, project: &str, run_id: i64) -> Result<(Profile, i64, Value), String> {
    let (profile, status, phase, attempt, raw, artifact): (String, String, String, i64, String, Option<String>) = connection.query_row(
        "SELECT profile,status,phase,attempt,result,artifact FROM engine_runs WHERE project=?1 AND id=?2",
        params![project, run_id],
        |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?, r.get(5)?))
    ).optional().map_err(error)?.ok_or("Run does not belong to this project")?;
    let profile = Profile::parse(&profile)?;
    if status != "accepted" || phase != "accepted" || !(1..=2).contains(&attempt) || artifact.is_none() {
        return Err("Only fully accepted engine runs can be released".into());
    }
    let result: Value = serde_json::from_str(&raw).map_err(error)?;
    let final_report = result["attempts"].as_array().and_then(|items| items.get((attempt - 1) as usize))
        .ok_or("Missing accepted run evidence")?;
    let sha = final_report["sha256"].as_str().filter(|sha| {
        sha.len() == 64 && sha.bytes().all(|b| b.is_ascii_hexdigit())
    }).ok_or("Missing accepted archive digest")?;
    if final_report["status"] != "accepted" || final_report["artifact"] != profile.artifact()
        || final_report["sandbox"]["profile_cleanup"] != true {
        return Err("Accepted run evidence is incomplete".into());
    }
    let mut manifest = json!({
        "schema":1, "project":project, "run_id":run_id, "profile":profile.id(),
        "artifact":profile.artifact(), "sha256":sha,
    });
    if matches!(profile, Profile::CsvReport) {
        manifest["files"] = final_report["files"].clone();
        if result["plan"]["report_spec"] != final_report["report_spec"] {
            return Err("Accepted report specification does not match its plan".into());
        }
        if !result["plan"]["report_spec"].is_null() {
            let spec: ReportSpec=serde_json::from_value(result["plan"]["report_spec"].clone()).map_err(error)?;
            spec.validate()?;
            manifest["schema"]=json!(2);
            manifest["report_spec"]=json!(spec);
        }
    } else {
        manifest["source_sha256"] = final_report["source_sha256"].clone();
    }
    if let Some(provenance)=planner::release_provenance(connection,run_id,project,profile,&result)?{
        manifest["schema"]=json!(3);
        manifest["approved_plan"]=provenance;
    }
    Ok((profile, attempt, manifest))
}

fn accepted_directory(workspace: &Path, project: &str, run_id: i64, attempt: i64) -> Result<PathBuf, String> {
    let project = Core::new(workspace).project(project)?;
    let runs = existing_child(&project, "asf-runs")?.ok_or("Run directory missing")?;
    let run = existing_child(&runs, &format!("run-{run_id}"))?.ok_or("Run directory missing")?;
    existing_child(&run, &format!("attempt-{attempt}"))?.ok_or("Accepted attempt directory missing".into())
}

fn current_head(connection: &Connection, project: &str, profile: &str) -> Result<Option<i64>, String> {
    connection.query_row(
        "SELECT run_id FROM engine_release_heads WHERE project=?1 AND profile=?2",
        params![project, profile], |r| r.get(0)
    ).optional().map_err(error)
}

fn qualify(workspace: &Path, directory: &Path, profile: Profile, manifest: &Value, source: &Path) -> Result<Value, String> {
    let bytes = bounded_archive(source, profile.artifact())?;
    if manifest["sha256"] != digest(&bytes) {
        return Err("Archive SHA-256 mismatch; release blocked".into());
    }
    write_new(&directory.join(profile.artifact()), &bytes)?;
    write_new(&directory.join("manifest.json"), &serde_json::to_vec_pretty(manifest).map_err(error)?)?;
    let evidence = run_python(workspace, directory, "asf_profiles.py", &[
        std::ffi::OsStr::new("--verify-package"), std::ffi::OsStr::new(profile.id()), directory.as_os_str()
    ])?;
    write_new(&directory.join("qualification.json"), &serde_json::to_vec_pretty(&evidence).map_err(error)?)?;
    if evidence["status"] == "accepted" {
        let sandbox = &evidence["sandbox"];
        let tests = evidence["package_tests"].as_array().ok_or("Missing qualification tests")?;
        let expected_tests = if matches!(profile, Profile::CsvReport) {
            if manifest["report_spec"].is_null() {10}else{12}
        } else { 8 };
        if evidence["profile"] != profile.id() || evidence["artifact"] != profile.artifact()
            || evidence["sha256"] != manifest["sha256"] || tests.len() != expected_tests
            || evidence["report_spec"] != manifest["report_spec"]
            || tests.iter().any(|test| test["passed"] != true) || sandbox["capabilities"] != 0
            || ["appcontainer_token_verified", "private_read_denied", "private_write_denied",
                "loopback_denied", "child_process_denied", "profile_cleanup"].iter().any(|key| sandbox[*key] != true)
            || digest(&bounded_archive(directory, profile.artifact())?) != manifest["sha256"]
            || digest(&bounded_archive(source, profile.artifact())?) != manifest["sha256"]
        {
            return Err("Incomplete or changed release qualification evidence".into());
        }
    }
    Ok(evidence)
}

/// Publishing a new version or reactivating an earlier published version is a
/// single workspace operation. The active pointer changes only after requalification.
pub fn release_run(database: &Path, workspace: &Path, name: &str, run_id: i64, action: &str) -> Result<Value, String> {
    if !matches!(action, "publish" | "activate") {
        return Err("Invalid release action".into());
    }
    let _guard = lock(database)?.ok_or("An ASF engine operation is already active")?;
    let mut connection = db(database)?;
    super::recover(&connection, workspace)?;
    ensure_cleanup_complete(&connection)?;
    let project = project_name(&connection, name)?;
    let (profile, attempt, manifest) = accepted_manifest(&connection, &project, run_id)?;
    let previous = current_head(&connection, &project, profile.id())?;
    let released: Option<(i64, String)> = connection.query_row(
        "SELECT operation_id,sha256 FROM engine_releases WHERE project=?1 AND profile=?2 AND run_id=?3",
        params![project, profile.id(), run_id], |r| Ok((r.get(0)?, r.get(1)?))
    ).optional().map_err(error)?;
    let source = match (action, released) {
        ("publish", None) => accepted_directory(workspace, &project, run_id, attempt)?,
        ("activate", Some((id, sha))) if manifest["sha256"] == sha => {
            operation_directory(workspace, &project, id, false)?.ok_or("Published version directory missing")?
        }
        ("publish", Some(_)) => return Err("Version already published; activate it instead".into()),
        _ => return Err("Version is not published or its manifest changed".into()),
    };
    let selected=acceptance::enabled_cases(&connection,&project,profile)?;
    let gate=acceptance::gate_snapshot(&selected,&manifest)?;
    let mut evidence=json!({"acceptance_gate":gate});
    connection.execute(
        "INSERT INTO engine_release_operations(project,profile,run_id,action,previous_run,status,evidence)
         VALUES (?1,?2,?3,?4,?5,'running',?6)",
        params![project,profile.id(),run_id,action,previous,evidence.to_string()]
    ).map_err(error)?;
    let id=connection.last_insert_rowid();
    let outcome=(|| -> Result<bool,String>{
        let directory=operation_directory(workspace,&project,id,true)?.ok_or("Release operation directory missing")?;
        let report=qualify(workspace,&directory,profile,&manifest,&source)?;
        evidence=report;
        evidence["acceptance_gate"]=gate;
        if evidence["status"]!="accepted"{
            acceptance::finish_uncompleted_gate(&mut evidence["acceptance_gate"],"blocked","skipped","Built-in qualification failed");
            return Ok(false);
        }
        acceptance::run_release_gate(&connection,workspace,&directory,profile,&manifest,&selected,id,&mut evidence)?;
        if !matches!(evidence["acceptance_gate"]["status"].as_str(),Some("passed"|"not_configured")){
            return Ok(false);
        }
        // Activation still points to the originally published archive. Recheck both
        // copies and the manifest after all user-defined cases have completed.
        if digest(&bounded_archive(&directory,profile.artifact())?)!=manifest["sha256"]
            || digest(&bounded_archive(&source,profile.artifact())?)!=manifest["sha256"]
            || serde_json::from_slice::<Value>(&bounded_archive(&directory,"manifest.json")?).map_err(error)?!=manifest
            || (action=="activate" && serde_json::from_slice::<Value>(&bounded_archive(&source,"manifest.json")?).map_err(error)?!=manifest){
            return Err("Release archive or manifest changed during acceptance".into());
        }
        Ok(true)
    })();
    let mut status=match outcome{
        Ok(true)=>"accepted",
        Ok(false)=>"failed",
        Err(message)=>{
            evidence["error"]=json!(message);
            acceptance::finish_uncompleted_gate(&mut evidence["acceptance_gate"],"error","skipped","Release could not complete qualification or acceptance");
            "failed"
        },
    };
    if status=="failed" && evidence["error"].is_null() && !matches!(evidence["acceptance_gate"]["status"].as_str(),Some("not_configured"|"blocked")){
        evidence["error"]=json!("Acceptance gate did not pass");
    }
    let gate_file=operation_directory(workspace,&project,id,false).and_then(|directory|{
        if let Some(directory)=directory{
            write_new(&directory.join("acceptance-gate.json"),&serde_json::to_vec_pretty(&evidence["acceptance_gate"]).map_err(error)?)
        }else{Ok(())}
    });
    if let Err(message)=gate_file{
        evidence["error"]=json!(message);
        status="failed";
    }
    if status == "failed" {
        match cleanup_operation(workspace, &project, id) {
            Ok(recovery) => evidence["sandbox_recovery"] = recovery,
            Err(message) => {
                evidence["sandbox_recovery"] = json!({"error":message});
                status = "cleanup_pending";
            }
        }
    }
    let transaction = connection.transaction().map_err(error)?;
    if status == "accepted" {
        if action == "publish" {
            transaction.execute(
                "INSERT INTO engine_releases(run_id,project,profile,operation_id,sha256) VALUES (?1,?2,?3,?4,?5)",
                params![run_id, project, profile.id(), id, manifest["sha256"].as_str()]
            ).map_err(error)?;
        }
        transaction.execute(
            "INSERT INTO engine_release_heads(project,profile,run_id) VALUES (?1,?2,?3)
             ON CONFLICT(project,profile) DO UPDATE SET run_id=excluded.run_id",
            params![project, profile.id(), run_id]
        ).map_err(error)?;
    }
    transaction.execute(
        "UPDATE engine_release_operations SET status=?1,evidence=?2 WHERE id=?3",
        params![status, evidence.to_string(), id]
    ).map_err(error)?;
    transaction.commit().map_err(error)?;
    Ok(json!({"id":id,"action":action,"status":status,"run_id":run_id,"previous_run":previous,
              "evidence":evidence,"active_run":current_head(&connection,&project,profile.id())?}))
}

pub fn release_history(database: &Path, workspace: &Path, name: &str) -> Result<Value, String> {
    let connection = db(database)?;
    if let Some(_guard) = lock(database)? {
        super::recover(&connection, workspace)?;
    }
    let project = project_name(&connection, name)?;
    let mut versions = Vec::new();
    let mut statement = connection.prepare(
        "SELECT r.run_id,r.profile,r.operation_id,r.sha256,r.created_at,
                EXISTS(SELECT 1 FROM engine_release_heads h WHERE h.project=r.project AND h.profile=r.profile AND h.run_id=r.run_id),
                e.result
         FROM engine_releases r JOIN engine_runs e ON e.id=r.run_id WHERE r.project=?1 ORDER BY r.operation_id DESC"
    ).map_err(error)?;
    let rows = statement.query_map([&project], |r| {
        Ok((r.get::<_, i64>(0)?,r.get::<_, String>(1)?,r.get::<_, i64>(2)?,r.get::<_, String>(3)?,r.get::<_, String>(4)?,r.get::<_,bool>(5)?,r.get::<_,String>(6)?))
    }).map_err(error)?;
    for row in rows {
        let (run_id, profile, id, sha, created, active, raw) = row.map_err(error)?;
        let profile_id = Profile::parse(&profile)?;
        let result:Value=serde_json::from_str(&raw).map_err(error)?;
        let approved_id=result["approved_plan"]["plan_id"].as_i64();
        let spec=if matches!(profile_id,Profile::CsvReport) {
            if result["plan"]["report_spec"].is_null(){json!(ReportSpec::default())}else{result["plan"]["report_spec"].clone()}
        }else{Value::Null};
        let directory = operation_directory(workspace, &project, id, false);
        let (artifact, integrity) = match directory {
            Ok(Some(directory)) => {
                let integrity = bounded_archive(&directory, profile_id.artifact()).is_ok_and(|bytes| digest(&bytes) == sha);
                (Some(directory.join(profile_id.artifact()).to_string_lossy().into_owned()), integrity)
            }
            _ => (None, false),
        };
        versions.push(json!({"run_id":run_id,"profile":profile,"operation_id":id,"sha256":sha,
                             "created_at":created,"active":active,"integrity":integrity,"artifact":artifact,"report_spec":spec,
                             "approved_plan_id":approved_id}));
    }
    let mut statement = connection.prepare(
        "SELECT id,profile,run_id,action,previous_run,status,evidence,created_at
         FROM engine_release_operations WHERE project=?1 ORDER BY id DESC LIMIT 20"
    ).map_err(error)?;
    let rows = statement.query_map([&project], |r| {
        Ok((r.get::<_,i64>(0)?,r.get::<_,String>(1)?,r.get::<_,i64>(2)?,r.get::<_,String>(3)?,
            r.get::<_,Option<i64>>(4)?,r.get::<_,String>(5)?,r.get::<_,String>(6)?,r.get::<_,String>(7)?))
    }).map_err(error)?;
    let mut events = Vec::new();
    for row in rows {
        let (id,profile,run_id,action,previous,status,evidence,created) = row.map_err(error)?;
        let evidence:Value = serde_json::from_str(&evidence).map_err(error)?;
        events.push(json!({"id":id,"profile":profile,"run_id":run_id,"action":action,"previous_run":previous,
                           "status":status,"reason":evidence["error"].as_str().or_else(||evidence["reason"].as_str()),
                           "tests":evidence["package_tests"].as_array().map(Vec::len),"created_at":created,
                           "acceptance_gate":acceptance::gate_summary(&evidence["acceptance_gate"])}));
    }
    Ok(json!({"project":project,"versions":versions,"events":events}))
}

pub fn release_case_details(database: &Path, name: &str, operation_id: i64, case_id: i64) -> Result<Value, String> {
    let connection = Connection::open_with_flags(database, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY).map_err(error)?;
    let project = project_name(&connection, name)?;
    let case = failed_case_result(&connection, &project, operation_id, case_id)?;
    let actual = &case["evidence"];
    Ok(json!({
        "differences":{
            "stdout":acceptance::first_difference(case["expected_stdout"].as_str(), actual["stdout"].as_str()),
            "stderr":acceptance::first_difference(case["expected_stderr"].as_str(), actual["stderr"].as_str())
        },
        "expected":{"exit":case["expected_exit"].as_i64(),"stdout":case["expected_stdout"].as_str(),"stderr":case["expected_stderr"].as_str()},
        "actual":{"exit":actual["exit"].as_i64(),"stdout":actual["stdout"].as_str(),"stderr":actual["stderr"].as_str()},
    }))
}

fn failed_case_result(connection: &Connection, project: &str, operation_id: i64, case_id: i64) -> Result<Value, String> {
    let raw: String = connection.query_row(
        "SELECT evidence FROM engine_release_operations WHERE project=?1 AND id=?2",
        params![project, operation_id], |row| row.get(0)
    ).optional().map_err(error)?.ok_or("Release operation not found in this project")?;
    let evidence: Value = serde_json::from_str(&raw).map_err(error)?;
    let case = evidence["acceptance_gate"]["results"].as_array()
        .and_then(|cases| cases.iter().find(|case| case["case_id"] == case_id && case["status"] == "failed"))
        .ok_or("No failed result for this case in this release operation")?;
    Ok(case.clone())
}

// User inputs are structured, never a command line or a caller-supplied path.
#[derive(Debug, Deserialize, Serialize)]
#[serde(tag="profile", rename_all="kebab-case", deny_unknown_fields)]
pub enum PreviewInput {
    Calculator {left:String, operator:String, right:String},
    Temperature {value:String, unit:String},
    Text {text:String, mode:String},
    CsvReport {csv:String},
}

impl PreviewInput {
    fn validate(&self)->Result<Profile,String>{
        let valid_number=|value:&str| value.len()<=64 && value.parse::<f64>().is_ok_and(|value|value.is_finite() && value.abs()<=1e12);
        match self{
            Self::Calculator{left,operator,right} if valid_number(left) && valid_number(right)
                && matches!(operator.as_str(),"+"|"-"|"*"|"/")=>Ok(Profile::Calculator),
            Self::Temperature{value,unit} if valid_number(value) && matches!(unit.as_str(),"C"|"F")=>Ok(Profile::Temperature),
            Self::Text{text,mode} if text.len()<=2048 && !text.contains('\0')
                && matches!(mode.as_str(),"upper"|"lower"|"strip"|"title")=>Ok(Profile::Text),
            Self::CsvReport{csv} if !csv.is_empty() && csv.len()<=65536 && !csv.contains('\0')=>Ok(Profile::CsvReport),
            _=>Err("Invalid preview input or unsupported input size".into()),
        }
    }
}

fn preview_directory(workspace:&Path,project:&str,id:i64,create:bool)->Result<Option<PathBuf>,String>{
    let project=Core::new(workspace).project(project)?;
    let Some(release)=existing_child(&project,"release")? else{
        return if create{Err("Release directory missing".into())}else{Ok(None)};
    };
    let parent=match existing_child(&release,"asf-previews")?{
        Some(parent)=>parent,
        None if create=>contained_child(&release,"asf-previews")?,
        None=>return Ok(None),
    };
    let name=format!("preview-{id}");
    if create{contained_child(&parent,&name).map(Some)}else{existing_child(&parent,&name)}
}

fn cleanup_preview_input(workspace:&Path,directory:&Path)->Result<Value,String>{
    let recovery=cleanup_attempt(workspace,directory)?;
    for filename in ["request.json","preview-input.csv"]{
        match fs::remove_file(directory.join(filename)){
            Ok(())=>{},
            Err(e) if e.kind()==io::ErrorKind::NotFound=>{},
            Err(e)=>return Err(error(e)),
        }
    }
    Ok(recovery)
}

fn cleanup_preview(workspace:&Path,project:&str,id:i64)->Result<Value,String>{
    let Some(directory)=preview_directory(workspace,project,id,false)? else{return Ok(json!({"recovered":[]}));};
    cleanup_preview_input(workspace,&directory)
}

fn recover_previews(connection:&Connection,workspace:&Path)->Result<(),String>{
    let pending={
        let mut statement=connection.prepare("SELECT id,project,status,evidence FROM engine_previews WHERE status IN ('running','cleanup_pending')").map_err(error)?;
        let rows=statement.query_map([],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,String>(1)?,r.get::<_,String>(2)?,r.get::<_,String>(3)?))).map_err(error)?;
        rows.collect::<Result<Vec<_>,_>>().map_err(error)?
    };
    for(id,project,status,raw) in pending{
        let mut evidence:Value=serde_json::from_str(&raw).map_err(error)?;
        let terminal=match cleanup_preview(workspace,&project,id){
            Ok(recovery)=>{
                evidence["sandbox_recovery"]=recovery;
                evidence["input_cleanup"]=json!(true);
                if status=="running"{"interrupted"}else{"failed"}
            },
            Err(message)=>{
                evidence["sandbox_recovery"]=json!({"error":message});
                "cleanup_pending"
            },
        };
        connection.execute("UPDATE engine_previews SET status=?1,evidence=?2 WHERE id=?3",
            params![terminal,evidence.to_string(),id]).map_err(error)?;
    }
    Ok(())
}

pub(super) fn ensure_cleanup_complete(connection:&Connection)->Result<(),String>{
    let pending:i64=connection.query_row(
        "SELECT (SELECT count(*) FROM engine_runs WHERE phase='cleanup_pending') +
                (SELECT count(*) FROM engine_release_operations WHERE status='cleanup_pending') +
                (SELECT count(*) FROM engine_previews WHERE status='cleanup_pending')",[],|r|r.get(0)).map_err(error)?;
    if pending>0{Err("Sandbox recovery is pending; refresh history to retry".into())}else{Ok(())}
}

fn run_preview_worker(workspace:&Path,directory:&Path,source:&Path,profile:Profile,manifest:&Value,input:&[u8])->Result<Value,String>{
    let bytes=bounded_archive(source,profile.artifact())?;
    let saved:Value=serde_json::from_slice(&bounded_archive(source,"manifest.json")?).map_err(error)?;
    if digest(&bytes)!=manifest["sha256"] || saved!=*manifest{
        return Err("Published archive or manifest integrity check failed".into());
    }
    write_new(&directory.join(profile.artifact()),&bytes)?;
    write_new(&directory.join("manifest.json"),&serde_json::to_vec_pretty(manifest).map_err(error)?)?;
    write_new(&directory.join("request.json"),input)?;
    let result=run_python(workspace,directory,"asf_profiles.py",&[
        std::ffi::OsStr::new("--preview-package"),std::ffi::OsStr::new(profile.id()),directory.as_os_str()
    ])?;
    let exit=result["exit"].as_u64().ok_or("Preview worker did not report an exit code")?;
    let expected=if exit==0{"completed"}else{"application_error"};
    let sandbox=&result["sandbox"];
    if result["status"]!=expected || result["profile"]!=profile.id() || result["artifact"]!=profile.artifact()
        || result["sha256"]!=manifest["sha256"] || result["stdout"].as_str().is_none() || result["stderr"].as_str().is_none()
        || sandbox["capabilities"]!=0 || sandbox["verified_processes"].as_u64().unwrap_or(0)<2
        || ["appcontainer_token_verified","private_read_denied","private_write_denied","loopback_denied","child_process_denied","profile_cleanup"]
            .iter().any(|key|sandbox[*key]!=true)
        || digest(&bounded_archive(directory,profile.artifact())?)!=manifest["sha256"]{
        return Err("Incomplete preview verification evidence".into());
    }
    Ok(result)
}

struct PreviewTarget {
    project:String,
    run_id:i64,
    profile:Profile,
    operation:i64,
    sha:String,
    manifest:Value,
}

fn preview_target(connection:&Connection,name:&str,run_id:i64)->Result<PreviewTarget,String>{
    let project=project_name(connection,name)?;
    let (profile,_,manifest)=accepted_manifest(connection,&project,run_id)?;
    let (operation,sha):(i64,String)=connection.query_row(
        "SELECT operation_id,sha256 FROM engine_releases WHERE project=?1 AND run_id=?2 AND profile=?3",
        params![project,run_id,profile.id()],|r|Ok((r.get(0)?,r.get(1)?))
    ).optional().map_err(error)?.ok_or("Only published versions can be previewed")?;
    if manifest["sha256"]!=sha{return Err("Published version digest does not match accepted run".into());}
    Ok(PreviewTarget{project,run_id,profile,operation,sha,manifest})
}

fn preview_locked(connection:&Connection,workspace:&Path,target:&PreviewTarget,input:&PreviewInput,
    case_link:Option<(i64,i64)>)->Result<Value,String>{
    if input.validate()?.id()!=target.profile.id(){return Err("Input profile does not match published run".into());}
    let input=serde_json::to_vec(input).map_err(error)?;
    let input_sha=digest(&input);
    let project=&target.project;
    let profile=target.profile;
    // Reserve the preview and link it to the suite's pending case before execution.
    let reservation=connection.unchecked_transaction().map_err(error)?;
    reservation.execute("INSERT INTO engine_previews(project,run_id,profile,sha256,input_sha256,status) VALUES(?1,?2,?3,?4,?5,'running')",
        params![project,target.run_id,profile.id(),target.sha,input_sha]).map_err(error)?;
    let id=reservation.last_insert_rowid();
    if let Some((suite,case))=case_link{
        let changed=reservation.execute("UPDATE engine_acceptance_results SET preview_id=?1 WHERE suite_id=?2 AND case_id=?3 AND status='pending' AND preview_id IS NULL",
            params![id,suite,case]).map_err(error)?;
        if changed!=1{return Err("Acceptance case is no longer pending".into());}
    }
    reservation.commit().map_err(error)?;
    let outcome=(||{
        let source=operation_directory(workspace,project,target.operation,false)?.ok_or("Published version directory missing")?;
        let directory=preview_directory(workspace,project,id,true)?.ok_or("Preview directory missing")?;
        run_preview_worker(workspace,&directory,&source,profile,&target.manifest,&input)
    })();
    let (mut evidence,mut status)=match outcome{
        Ok(report)=>{
            let status=if report["status"]=="completed"{"completed"}else{"application_error"};
            (report,status)
        },
        Err(message)=>(json!({"error":message}),"failed"),
    };
    match cleanup_preview(workspace,project,id){
        Ok(recovery)=>{
            evidence["sandbox_recovery"]=recovery;
            evidence["input_cleanup"]=json!(true);
        },
        Err(message)=>{
            evidence["sandbox_recovery"]=json!({"error":message});
            status="cleanup_pending";
        },
    }
    connection.execute("UPDATE engine_previews SET status=?1,evidence=?2 WHERE id=?3",
        params![status,evidence.to_string(),id]).map_err(error)?;
    Ok(json!({"id":id,"run_id":target.run_id,"profile":profile.id(),"status":status,"sha256":target.sha,
        "input_sha256":input_sha,"evidence":evidence}))
}

pub fn preview_release(database:&Path,workspace:&Path,name:&str,run_id:i64,input:PreviewInput)->Result<Value,String>{
    input.validate()?;
    let _guard=lock(database)?.ok_or("An ASF engine operation is already active")?;
    let connection=db(database)?;
    super::recover(&connection,workspace)?;
    ensure_cleanup_complete(&connection)?;
    let target=preview_target(&connection,name,run_id)?;
    preview_locked(&connection,workspace,&target,&input,None)
}

pub fn preview_history(database:&Path,workspace:&Path,name:&str)->Result<Vec<Value>,String>{
    let connection=db(database)?;
    if let Some(_guard)=lock(database)?{super::recover(&connection,workspace)?;}
    let project=project_name(&connection,name)?;
    let mut statement=connection.prepare("SELECT id,run_id,profile,sha256,input_sha256,status,evidence,created_at FROM engine_previews WHERE project=?1 ORDER BY id DESC LIMIT 20").map_err(error)?;
    let rows=statement.query_map([project],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,i64>(1)?,r.get::<_,String>(2)?,r.get::<_,String>(3)?,
        r.get::<_,String>(4)?,r.get::<_,String>(5)?,r.get::<_,String>(6)?,r.get::<_,String>(7)?))).map_err(error)?;
    let mut history=Vec::new();
    for row in rows{
        let(id,run_id,profile,sha,input_sha,status,raw,created_at)=row.map_err(error)?;
        let evidence:Value=serde_json::from_str(&raw).map_err(error)?;
        history.push(json!({"id":id,"run_id":run_id,"profile":profile,"sha256":sha,"input_sha256":input_sha,
            "status":status,"evidence":evidence,"created_at":created_at}));
    }
    Ok(history)
}
