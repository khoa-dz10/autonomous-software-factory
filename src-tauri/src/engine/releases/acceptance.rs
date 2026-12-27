//! User-defined acceptance cases, release gates and repeatable published-version checks.
use super::*;

const MAX_ACTIVE: i64 = 10;
const MAX_CASES: i64 = 50;
const MAX_EXPECTED: usize = 16 * 1024;

pub(super) fn schema(connection: &Connection) -> Result<(), String> {
    create_tables(connection)?;
    if requires_origin_migration(connection)? {
        migrate_case_origins(connection)?;
    }
    // Install revision links after any legacy case-table rebuild. Older cases have no inferred parent.
    connection.execute_batch(
        "CREATE TABLE IF NOT EXISTS engine_case_revisions(
            case_id INTEGER PRIMARY KEY REFERENCES engine_acceptance_cases(id),
            previous_case_id INTEGER NOT NULL REFERENCES engine_acceptance_cases(id),
            operation_id INTEGER REFERENCES engine_release_operations(id),
            matches_actual INTEGER CHECK(matches_actual IN (0,1)),
            CHECK(previous_case_id < case_id),
            CHECK(operation_id IS NOT NULL OR matches_actual IS NULL)
        );"
    ).map_err(error)
}

fn migrate_case_origins(connection: &Connection) -> Result<(), String> {
    let tx = rusqlite::Transaction::new_unchecked(connection, rusqlite::TransactionBehavior::Immediate)
        .map_err(error)?;
    if requires_origin_migration(&tx)? {
        // Rebuild cases and their dependent results together so foreign keys remain enforced.
        tx.execute_batch(
            "ALTER TABLE engine_acceptance_results RENAME TO engine_acceptance_results_old;
             ALTER TABLE engine_acceptance_cases RENAME TO engine_acceptance_cases_old;"
        ).map_err(error)?;
        create_tables(&tx)?;
        tx.execute_batch(
            "INSERT INTO engine_acceptance_cases
                 (id,project,profile,origin_run_id,name,input,expected_exit,expected_stdout,expected_stderr,enabled,created_at)
             SELECT id,project,profile,origin_run_id,name,input,expected_exit,expected_stdout,expected_stderr,enabled,created_at
             FROM engine_acceptance_cases_old;
             INSERT INTO engine_acceptance_results (suite_id,case_id,preview_id,status,reason)
             SELECT suite_id,case_id,preview_id,status,reason FROM engine_acceptance_results_old;
             DELETE FROM sqlite_sequence WHERE name='engine_acceptance_cases'
                 AND EXISTS (SELECT 1 FROM sqlite_sequence WHERE name='engine_acceptance_cases_old');
             INSERT INTO sqlite_sequence(name,seq)
             SELECT 'engine_acceptance_cases',seq FROM sqlite_sequence WHERE name='engine_acceptance_cases_old';
             DROP TABLE engine_acceptance_results_old;
             DROP TABLE engine_acceptance_cases_old;"
        ).map_err(error)?;
    }
    tx.commit().map_err(error)
}

fn requires_origin_migration(connection: &Connection) -> Result<bool, String> {
    connection.query_row(
        "SELECT EXISTS (
             SELECT 1 FROM pragma_foreign_key_list('engine_acceptance_cases')
             WHERE [from]='origin_run_id' AND [table]='engine_releases'
         )",
        [], |row| row.get(0)
    ).map_err(error)
}

fn create_tables(connection: &Connection) -> Result<(), String> {
    connection.execute_batch(
        "CREATE TABLE IF NOT EXISTS engine_acceptance_cases(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project TEXT COLLATE NOCASE NOT NULL REFERENCES projects(name),
            profile TEXT NOT NULL,
            origin_run_id INTEGER NOT NULL REFERENCES engine_runs(id),
            name TEXT NOT NULL,
            input TEXT NOT NULL,
            expected_exit INTEGER NOT NULL CHECK(expected_exit BETWEEN 0 AND 255),
            expected_stdout TEXT NOT NULL,
            expected_stderr TEXT NOT NULL,
            enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS engine_acceptance_suites(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project TEXT COLLATE NOCASE NOT NULL REFERENCES projects(name),
            run_id INTEGER NOT NULL REFERENCES engine_releases(run_id),
            profile TEXT NOT NULL,
            sha256 TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('running','passed','failed','error','interrupted')),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS engine_acceptance_results(
            suite_id INTEGER NOT NULL REFERENCES engine_acceptance_suites(id),
            case_id INTEGER NOT NULL REFERENCES engine_acceptance_cases(id),
            preview_id INTEGER UNIQUE REFERENCES engine_previews(id),
            status TEXT NOT NULL CHECK(status IN ('pending','passed','failed','error','interrupted','skipped')),
            reason TEXT,
            PRIMARY KEY(suite_id,case_id)
        );"
    ).map_err(error)
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CaseDraft {
    name: String,
    input: PreviewInput,
    expected_exit: u8,
    expected_stdout: String,
    expected_stderr: String,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct CaseExpectations {
    source_operation_id: Option<i64>,
    expected_exit: u8,
    expected_stdout: String,
    expected_stderr: String,
}

#[derive(Debug, Serialize)]
pub(super) struct Case {
    id: i64,
    project: String,
    profile: String,
    origin_run_id: i64,
    name: String,
    input: PreviewInput,
    expected_exit: u8,
    expected_stdout: String,
    expected_stderr: String,
    enabled: bool,
    created_at: String,
}

const CASE_FIELDS: &str = "id,project,profile,origin_run_id,name,input,expected_exit,expected_stdout,expected_stderr,enabled,created_at";

fn map_case(row: &rusqlite::Row<'_>) -> rusqlite::Result<Case> {
    let raw: String = row.get(5)?;
    let input = serde_json::from_str(&raw).map_err(|e|
        rusqlite::Error::FromSqlConversionFailure(5, rusqlite::types::Type::Text, Box::new(e)))?;
    Ok(Case {
        id: row.get(0)?, project: row.get(1)?, profile: row.get(2)?, origin_run_id: row.get(3)?,
        name: row.get(4)?, input, expected_exit: row.get(6)?, expected_stdout: row.get(7)?,
        expected_stderr: row.get(8)?, enabled: row.get(9)?, created_at: row.get(10)?,
    })
}

fn cases(connection: &Connection, project: &str) -> Result<Vec<Case>, String> {
    let mut statement = connection.prepare(&format!("SELECT {CASE_FIELDS} FROM engine_acceptance_cases WHERE project=?1 ORDER BY id")).map_err(error)?;
    let rows = statement.query_map([project], map_case).map_err(error)?;
    rows.collect::<Result<Vec<_>, _>>().map_err(error)
}

fn find_case(connection: &Connection, project: &str, id: i64) -> Result<Case, String> {
    connection.query_row(&format!("SELECT {CASE_FIELDS} FROM engine_acceptance_cases WHERE project=?1 AND id=?2"),
        params![project,id],map_case).optional().map_err(error)?.ok_or("Acceptance case not found in this project".into())
}

fn normalized(text: &str) -> String {
    let text = text.replace("\r\n", "\n");
    text.strip_suffix('\n').unwrap_or(&text).to_owned()
}

#[derive(Serialize, Debug, PartialEq)]
pub(super) struct OutputDifference {
    line: usize,
    column: usize,
    expected: Option<char>,
    actual: Option<char>,
}

// Stored expectations were normalized once when saved. Only normalize the worker stream here.
pub(super) fn first_difference(expected: Option<&str>, actual: Option<&str>) -> Option<OutputDifference> {
    saved_difference(expected?, &normalized(actual?))
}

fn saved_difference(previous: &str, revised: &str) -> Option<OutputDifference> {
    let mut left = previous.chars();
    let mut right = revised.chars();
    let (mut line, mut column) = (1, 1);
    loop {
        let (expected, actual) = (left.next(), right.next());
        if expected != actual {
            return Some(OutputDifference { line, column, expected, actual });
        }
        match expected {
            None => return None,
            Some('\n') => {
                line += 1;
                column = 1;
            }
            Some(_) => column += 1,
        }
    }
}

#[cfg(test)]
mod difference_tests {
    use super::*;

    #[test]
    fn matches_gate_normalization_and_counts_unicode_characters() {
        assert_eq!(first_difference(Some("a\nb"), Some("a\r\nb\r\n")), None);
        assert_eq!(first_difference(Some(""), Some("\n")), None);
        assert_eq!(first_difference(Some("a\n"), Some("a\n\n")), None);
        assert_eq!(first_difference(Some("a"), None), None);
        assert_eq!(first_difference(None, Some("a")), None);
        assert_eq!(first_difference(Some("đ\n🧾1"), Some("đ\r\n🧾0\n")),
            Some(OutputDifference { line: 2, column: 2, expected: Some('1'), actual: Some('0') }));
    }

    #[test]
    fn comparing_saved_revisions_preserves_intentional_trailing_newlines() {
        assert_eq!(saved_difference("đ\n🧾\n", "đ\n🧾\n"), None);
        assert_eq!(saved_difference("đ\n🧾", "đ\n🧾\n"),
            Some(OutputDifference { line: 2, column: 2, expected: None, actual: Some('\n') }));
        assert_eq!(saved_difference("ok\n\n", "ok\n"),
            Some(OutputDifference { line: 2, column: 1, expected: Some('\n'), actual: None }));
    }

    #[test]
    fn distinguishes_missing_text_and_invisible_characters() {
        assert_eq!(first_difference(Some("A"), Some("AB")),
            Some(OutputDifference { line: 1, column: 2, expected: None, actual: Some('B') }));
        assert_eq!(first_difference(Some("A\n"), Some("A\n")),
            Some(OutputDifference { line: 1, column: 2, expected: Some('\n'), actual: None }));
        assert_eq!(first_difference(Some("x y"), Some("x\ty")),
            Some(OutputDifference { line: 1, column: 2, expected: Some(' '), actual: Some('\t') }));
    }
}

fn active_limit(connection: &Connection, project: &str, profile: &str) -> Result<(), String> {
    let count: i64 = connection.query_row("SELECT count(*) FROM engine_acceptance_cases WHERE project=?1 AND profile=?2 AND enabled=1",
        params![project,profile], |r| r.get(0)).map_err(error)?;
    if count >= MAX_ACTIVE { Err("At most 10 enabled cases per profile".into()) } else { Ok(()) }
}

fn validate_expected_output(stdout: &str, stderr: &str) -> Result<(), String> {
    if [stdout, stderr].iter().any(|s| s.len() > MAX_EXPECTED || s.contains('\0')) {
        return Err("Invalid expected output".into());
    }
    Ok(())
}

fn case_limit(connection: &Connection, project: &str) -> Result<(), String> {
    let count: i64 = connection.query_row(
        "SELECT count(*) FROM engine_acceptance_cases WHERE project=?1",
        [project], |row| row.get(0)
    ).map_err(error)?;
    if count >= MAX_CASES { Err("At most 50 saved cases per project".into()) } else { Ok(()) }
}

pub fn save_case(database: &Path, workspace: &Path, name: &str, run_id: i64, draft: CaseDraft) -> Result<Value, String> {
    let case_name = draft.name.trim();
    if case_name.is_empty() || case_name.chars().count() > 80 || case_name.chars().any(char::is_control) {
        return Err("Invalid acceptance case name".into());
    }
    validate_expected_output(&draft.expected_stdout, &draft.expected_stderr)?;
    let input_profile = draft.input.validate()?;
    let _guard = lock(database)?.ok_or("An ASF engine operation is already active")?;
    let connection = db(database)?;
    super::super::recover(&connection,workspace)?;
    let project = project_name(&connection, name)?;
    let (profile, _, _) = accepted_manifest(&connection, &project, run_id)?;
    if profile.id() != input_profile.id() { return Err("Case input does not match run profile".into()); }
    active_limit(&connection, &project, profile.id())?;
    case_limit(&connection, &project)?;
    let input = serde_json::to_string(&draft.input).map_err(error)?;
    // Persist the canonical comparison strings once. Cases otherwise remain immutable.
    connection.execute(
        "INSERT INTO engine_acceptance_cases(project,profile,origin_run_id,name,input,expected_exit,expected_stdout,expected_stderr)
         VALUES(?1,?2,?3,?4,?5,?6,?7,?8)",
        params![project,profile.id(),run_id,case_name,input,draft.expected_exit,
            normalized(&draft.expected_stdout),normalized(&draft.expected_stderr)]
    ).map_err(error)?;
    Ok(json!(find_case(&connection,&project,connection.last_insert_rowid())?))
}

fn matches_recorded_output(
    connection: &Connection, old: &Case, operation_id: i64, exit: u8, stdout: &str, stderr: &str,
) -> Result<Option<bool>, String> {
    let result = super::failed_case_result(connection, &old.project, operation_id, old.id)?;
    let input = serde_json::to_vec(&old.input).map_err(error)?;
    if result["input_sha256"] != digest(&input) || result["expected_exit"] != old.expected_exit
        || result["expected_stdout"] != old.expected_stdout || result["expected_stderr"] != old.expected_stderr {
        return Err("The release result does not match the saved acceptance case".into());
    }
    let actual = &result["evidence"];
    let (Some(code), Some(out), Some(err)) = (
        actual["exit"].as_i64(), actual["stdout"].as_str(), actual["stderr"].as_str()
    ) else { return Ok(None) };
    Ok(Some(code == i64::from(exit) && normalized(out) == stdout && normalized(err) == stderr))
}

pub fn replace_case_expectations(
    database: &Path, workspace: &Path, name: &str, case_id: i64, expectations: CaseExpectations,
) -> Result<Value, String> {
    validate_expected_output(&expectations.expected_stdout, &expectations.expected_stderr)?;
    let stdout = normalized(&expectations.expected_stdout);
    let stderr = normalized(&expectations.expected_stderr);
    let _guard = lock(database)?.ok_or("An ASF engine operation is already active")?;
    let connection = db(database)?;
    super::super::recover(&connection, workspace)?;
    let tx = rusqlite::Transaction::new_unchecked(&connection, rusqlite::TransactionBehavior::Immediate)
        .map_err(error)?;
    let project = project_name(&tx, name)?;
    let old = find_case(&tx, &project, case_id)?;
    if !old.enabled {
        return Err("Only enabled cases can be revised".into());
    }
    if (expectations.expected_exit, &stdout, &stderr) == (old.expected_exit, &old.expected_stdout, &old.expected_stderr) {
        return Err("Change at least one expected result".into());
    }
    let matches_actual = match expectations.source_operation_id {
        Some(operation) => matches_recorded_output(&tx, &old, operation, expectations.expected_exit, &stdout, &stderr)?,
        None => None,
    };
    case_limit(&tx, &project)?;
    tx.execute(
        "UPDATE engine_acceptance_cases SET enabled=0 WHERE id=?1",
        [case_id]
    ).map_err(error)?;
    tx.execute(
        "INSERT INTO engine_acceptance_cases(project,profile,origin_run_id,name,input,expected_exit,expected_stdout,expected_stderr)
         SELECT project,profile,origin_run_id,name,input,?1,?2,?3
         FROM engine_acceptance_cases WHERE id=?4",
        params![expectations.expected_exit, stdout, stderr, case_id]
    ).map_err(error)?;
    let new_id = tx.last_insert_rowid();
    tx.execute(
        "INSERT INTO engine_case_revisions(case_id,previous_case_id,operation_id,matches_actual)
         VALUES(?1,?2,?3,?4)",
        params![new_id, case_id, expectations.source_operation_id, matches_actual]
    ).map_err(error)?;
    let replacement = find_case(&tx, &project, new_id)?;
    tx.commit().map_err(error)?;
    Ok(json!(replacement))
}

pub fn set_case_enabled(database: &Path, workspace: &Path, name: &str, case_id: i64, enabled: bool) -> Result<Value, String> {
    let _guard = lock(database)?.ok_or("An ASF engine operation is already active")?;
    let connection = db(database)?;
    super::super::recover(&connection,workspace)?;
    let project = project_name(&connection,name)?;
    let case = find_case(&connection,&project,case_id)?;
    if enabled && !case.enabled { active_limit(&connection,&project,&case.profile)?; }
    connection.execute("UPDATE engine_acceptance_cases SET enabled=?1 WHERE id=?2 AND project=?3",
        params![enabled,case_id,project]).map_err(error)?;
    Ok(json!(find_case(&connection,&project,case_id)?))
}

pub(super) fn recover(connection: &Connection) -> Result<(), String> {
    let tx=connection.unchecked_transaction().map_err(error)?;
    tx.execute("UPDATE engine_acceptance_results SET status='interrupted',reason='Suite interrupted before verdict was recorded'
        WHERE status='pending' AND suite_id IN (SELECT id FROM engine_acceptance_suites WHERE status='running')",[]).map_err(error)?;
    tx.execute("UPDATE engine_acceptance_suites SET status='interrupted' WHERE status='running'",[]).map_err(error)?;
    tx.commit().map_err(error)
}

fn compare(case: &Case, preview: &Value) -> (&'static str, Option<String>) {
    if !matches!(preview["status"].as_str(),Some("completed"|"application_error")) {
        return ("error",Some(preview["evidence"]["error"].as_str().unwrap_or("Preview did not complete safely").to_owned()));
    }
    let evidence=&preview["evidence"];
    let mut mismatches=Vec::new();
    if evidence["exit"]!=case.expected_exit { mismatches.push("exit"); }
    if evidence["stdout"].as_str().map(normalized).as_deref()!=Some(case.expected_stdout.as_str()) { mismatches.push("stdout"); }
    if evidence["stderr"].as_str().map(normalized).as_deref()!=Some(case.expected_stderr.as_str()) { mismatches.push("stderr"); }
    if mismatches.is_empty() { ("passed",None) } else { ("failed",Some(format!("Mismatch: {}",mismatches.join(", ")))) }
}

fn suite_details(connection: &Connection, id: i64) -> Result<Value, String> {
    let (run,profile,sha,status,created):(i64,String,String,String,String)=connection.query_row(
        "SELECT run_id,profile,sha256,status,created_at FROM engine_acceptance_suites WHERE id=?1",[id],
        |r|Ok((r.get(0)?,r.get(1)?,r.get(2)?,r.get(3)?,r.get(4)?))).map_err(error)?;
    let mut statement=connection.prepare(
        "SELECT r.case_id,c.name,r.preview_id,r.status,r.reason,p.evidence
         FROM engine_acceptance_results r
         JOIN engine_acceptance_suites s ON s.id=r.suite_id
         JOIN engine_acceptance_cases c ON c.id=r.case_id AND c.project=s.project AND c.profile=s.profile
         LEFT JOIN engine_previews p ON p.id=r.preview_id AND p.project=s.project
             AND p.profile=s.profile AND p.run_id=s.run_id AND p.sha256=s.sha256
         WHERE r.suite_id=?1 ORDER BY r.case_id"
    ).map_err(error)?;
    let rows=statement.query_map([id],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,String>(1)?,r.get::<_,Option<i64>>(2)?,
        r.get::<_,String>(3)?,r.get::<_,Option<String>>(4)?,r.get::<_,Option<String>>(5)?))).map_err(error)?;
    let mut results=Vec::new();
    for row in rows {
        let(case_id,name,preview_id,verdict,reason,raw)=row.map_err(error)?;
        let evidence:Value=raw.map(|raw|serde_json::from_str(&raw)).transpose().map_err(error)?.unwrap_or(Value::Null);
        results.push(json!({"case_id":case_id,"name":name,"preview_id":preview_id,"status":verdict,"reason":reason,
            "exit":evidence["exit"],"stdout":evidence["stdout"],"stderr":evidence["stderr"]}));
    }
    let passed=results.iter().filter(|r|r["status"]=="passed").count();
    Ok(json!({"id":id,"run_id":run,"profile":profile,"sha256":sha,"status":status,
        "created_at":created,"passed":passed,"total":results.len(),"results":results}))
}

pub fn run_suite(database: &Path, workspace: &Path, name: &str, run_id: i64) -> Result<Value, String> {
    let _guard=lock(database)?.ok_or("An ASF engine operation is already active")?;
    let connection=db(database)?;
    super::super::recover(&connection,workspace)?;
    ensure_cleanup_complete(&connection)?;
    let target=preview_target(&connection,name,run_id)?;
    let selected=enabled_cases(&connection,&target.project,target.profile)?;
    if selected.is_empty() { return Err("No enabled acceptance cases for this profile".into()); }
    let tx=connection.unchecked_transaction().map_err(error)?;
    tx.execute("INSERT INTO engine_acceptance_suites(project,run_id,profile,sha256,status) VALUES(?1,?2,?3,?4,'running')",
        params![target.project,run_id,target.profile.id(),target.sha]).map_err(error)?;
    let id=tx.last_insert_rowid();
    for case in &selected {
        tx.execute("INSERT INTO engine_acceptance_results(suite_id,case_id,status) VALUES(?1,?2,'pending')",
            params![id,case.id]).map_err(error)?;
    }
    tx.commit().map_err(error)?;
    let mut status="passed";
    for case in &selected {
        let (verdict,reason)=match preview_locked(&connection,workspace,&target,&case.input,Some((id,case.id))) {
            Ok(preview)=>compare(case,&preview),
            Err(message)=>("error",Some(message)),
        };
        connection.execute("UPDATE engine_acceptance_results SET status=?1,reason=?2 WHERE suite_id=?3 AND case_id=?4",
            params![verdict,reason,id,case.id]).map_err(error)?;
        if verdict=="error" {
            status="error";
            break;
        }
        if verdict=="failed" { status="failed"; }
    }
    let tx=connection.unchecked_transaction().map_err(error)?;
    tx.execute("UPDATE engine_acceptance_results SET status='skipped',reason='Previous case had an infrastructure error' WHERE suite_id=?1 AND status='pending'",[id]).map_err(error)?;
    tx.execute("UPDATE engine_acceptance_suites SET status=?1 WHERE id=?2",params![status,id]).map_err(error)?;
    tx.commit().map_err(error)?;
    suite_details(&connection,id)
}

fn suite_result_summary(row: &rusqlite::Row<'_>) -> rusqlite::Result<Value> {
    Ok(json!({
        "case_id":row.get::<_,i64>(0)?,
        "suite_id":row.get::<_,i64>(1)?,
        "run_id":row.get::<_,i64>(2)?,
        "status":row.get::<_,String>(3)?,
        "reason":row.get::<_,Option<String>>(4)?,
        "preview_id":row.get::<_,Option<i64>>(5)?
    }))
}

/// List recorded results for exactly one case, including results outside the recent suite window.
/// Invalid release or preview identities cannot be used to navigate to unrelated evidence.
pub fn suite_case_history(database: &Path, name: &str, case_id: i64) -> Result<Vec<Value>, String> {
    let connection = Connection::open_with_flags(database, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)
        .map_err(error)?;
    let project = project_name(&connection, name)?;
    find_case(&connection, &project, case_id)?;
    let mut statement = connection.prepare(
        "SELECT r.case_id,r.suite_id,s.run_id,r.status,r.reason,r.preview_id
         FROM engine_acceptance_results r
         JOIN engine_acceptance_suites s ON s.id=r.suite_id
         JOIN engine_acceptance_cases c ON c.id=r.case_id AND c.project=s.project AND c.profile=s.profile
         JOIN engine_releases e ON e.run_id=s.run_id AND e.project=s.project AND e.profile=s.profile AND e.sha256=s.sha256
         LEFT JOIN engine_previews p ON p.id=r.preview_id AND p.project=s.project
             AND p.profile=s.profile AND p.run_id=s.run_id AND p.sha256=s.sha256
         WHERE s.project=?1 AND c.id=?2 AND (r.preview_id IS NULL OR p.id IS NOT NULL)
         ORDER BY s.id DESC"
    ).map_err(error)?;
    let rows = statement.query_map(params![project,case_id], suite_result_summary).map_err(error)?;
    rows.collect::<Result<Vec<_>,_>>().map_err(error)
}

/// Read the exact recorded suite/case result, including archived cases and old suites.
pub fn suite_case_details(database: &Path, name: &str, suite_id: i64, case_id: i64) -> Result<Value, String> {
    let connection = Connection::open_with_flags(database, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)
        .map_err(error)?;
    let project = project_name(&connection, name)?;
    let (run_id, status, reason, preview_id, raw, expected_exit, expected_stdout, expected_stderr) =
        connection.query_row(
            "SELECT s.run_id,r.status,r.reason,r.preview_id,p.evidence,
                    c.expected_exit,c.expected_stdout,c.expected_stderr
             FROM engine_acceptance_results r
             JOIN engine_acceptance_suites s ON s.id=r.suite_id
             JOIN engine_acceptance_cases c ON c.id=r.case_id AND c.project=s.project AND c.profile=s.profile
             JOIN engine_releases e ON e.run_id=s.run_id AND e.project=s.project AND e.profile=s.profile AND e.sha256=s.sha256
             LEFT JOIN engine_previews p ON p.id=r.preview_id AND p.project=s.project
                 AND p.profile=s.profile AND p.run_id=s.run_id AND p.sha256=s.sha256
             WHERE s.project=?1 AND s.id=?2 AND c.id=?3",
            params![project,suite_id,case_id], |row| Ok((
                row.get::<_,i64>(0)?,row.get::<_,String>(1)?,row.get::<_,Option<String>>(2)?,
                row.get::<_,Option<i64>>(3)?,row.get::<_,Option<String>>(4)?,
                row.get::<_,i64>(5)?,row.get::<_,String>(6)?,row.get::<_,String>(7)?
            ))
        ).optional().map_err(error)?.ok_or("Acceptance suite result not found in this project")?;
    if preview_id.is_some() && raw.is_none() {
        return Err("Recorded suite preview does not match the suite identity".into());
    }
    let actual: Value = raw.map(|raw| serde_json::from_str(&raw)).transpose()
        .map_err(error)?.unwrap_or(Value::Null);
    Ok(json!({
        "suite_id":suite_id,"case_id":case_id,"run_id":run_id,
        "status":status,"reason":reason,"preview_id":preview_id,
        "expected":{"exit":expected_exit,"stdout":expected_stdout,"stderr":expected_stderr},
        "actual":{"exit":actual["exit"].as_i64(),"stdout":actual["stdout"].as_str(),"stderr":actual["stderr"].as_str()},
        "differences":{
            "stdout":first_difference(Some(&expected_stdout),actual["stdout"].as_str()),
            "stderr":first_difference(Some(&expected_stderr),actual["stderr"].as_str())
        }
    }))
}

/// Compare only a recorded ancestor, even if an unrelated case shares the same name and input.
pub fn compare_case_revisions(
    database: &Path, name: &str, case_id: i64, previous_case_id: i64,
) -> Result<Value, String> {
    let connection = Connection::open_with_flags(database, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)
        .map_err(error)?;
    let project = project_name(&connection, name)?;
    connection.query_row(
        "WITH RECURSIVE parents(id) AS (
            SELECT id FROM engine_acceptance_cases WHERE project=?1 AND id=?2
            UNION ALL
            SELECT p.id FROM parents
            JOIN engine_case_revisions r ON r.case_id=parents.id
            JOIN engine_acceptance_cases p ON p.id=r.previous_case_id
            WHERE p.project=?1 AND p.id<parents.id
         )
         SELECT p.expected_stdout,c.expected_stdout,p.expected_stderr,c.expected_stderr
         FROM parents
         JOIN engine_acceptance_cases p ON p.id=parents.id
         JOIN engine_acceptance_cases c ON c.id=?2
         WHERE parents.id=?3 AND parents.id<>?2",
        params![project, case_id, previous_case_id], |row| revision_differences(row, 0)
    ).optional().map_err(error)?.ok_or("Select a previous case in this revision history".into())
}

fn revision_differences(row: &rusqlite::Row<'_>, offset: usize) -> rusqlite::Result<Value> {
    let output = |index| row.get::<_, String>(offset + index);
    Ok(json!({
        "stdout":saved_difference(&output(0)?, &output(1)?),
        "stderr":saved_difference(&output(2)?, &output(3)?)
    }))
}

// A case can be absent from the ten suites shown in the history panel. Select its
// latest recorded suite result across the full project and matching profile.
fn latest_suite_results(connection: &Connection, project: &str) -> Result<Vec<Value>, String> {
    let mut statement = connection.prepare(
        "SELECT case_id,suite_id,run_id,status,reason,preview_id
         FROM (
             SELECT r.case_id,r.suite_id,s.run_id,r.status,r.reason,r.preview_id,
                    ROW_NUMBER() OVER (PARTITION BY r.case_id ORDER BY s.id DESC) AS position
             FROM engine_acceptance_suites s
             JOIN engine_acceptance_results r ON r.suite_id=s.id
             JOIN engine_acceptance_cases c ON c.id=r.case_id AND c.project=s.project AND c.profile=s.profile
             WHERE s.project=?1
         )
         WHERE position=1 ORDER BY case_id"
    ).map_err(error)?;
    let rows = statement.query_map([project], suite_result_summary).map_err(error)?;
    rows.collect::<Result<Vec<_>,_>>().map_err(error)
}

pub fn acceptance_history(database: &Path, workspace: &Path, name: &str) -> Result<Value, String> {
    let connection=db(database)?;
    if let Some(_guard)=lock(database)? { super::super::recover(&connection,workspace)?; }
    // Use one SQLite read snapshot for case, revision and suite evidence.
    let connection=connection.unchecked_transaction().map_err(error)?;
    let project=project_name(&connection,name)?;
    let ids={
        let mut statement=connection.prepare("SELECT id FROM engine_acceptance_suites WHERE project=?1 ORDER BY id DESC LIMIT 10").map_err(error)?;
        let rows=statement.query_map([&project],|r|r.get::<_,i64>(0)).map_err(error)?;
        rows.collect::<Result<Vec<_>,_>>().map_err(error)?
    };
    let suites=ids.into_iter().map(|id|suite_details(&connection,id)).collect::<Result<Vec<_>,_>>()?;
    let mut statement=connection.prepare(
        "SELECT r.case_id,r.previous_case_id,r.operation_id,r.matches_actual,
                old.expected_stdout,c.expected_stdout,old.expected_stderr,c.expected_stderr
         FROM engine_case_revisions r
         JOIN engine_acceptance_cases c ON c.id=r.case_id
         JOIN engine_acceptance_cases old ON old.id=r.previous_case_id AND old.project=c.project
         WHERE c.project=?1 ORDER BY r.case_id"
    ).map_err(error)?;
    let revisions=statement.query_map([&project],|row| {
        Ok(json!({
            "case_id":row.get::<_,i64>(0)?, "previous_case_id":row.get::<_,i64>(1)?,
            "operation_id":row.get::<_,Option<i64>>(2)?, "matches_actual":row.get::<_,Option<bool>>(3)?,
            "differences":revision_differences(row, 4)?
        }))
    }).map_err(error)?.collect::<Result<Vec<_>,_>>().map_err(error)?;
    drop(statement);
    let history=json!({
        "cases":cases(&connection,&project)?,
        "suites":suites,
        "revisions":revisions,
        "latest_suite_results":latest_suite_results(&connection,&project)?
    });
    connection.commit().map_err(error)?;
    Ok(history)
}


// All enabled cases are captured under the same workspace lock as publication.
pub(super) fn enabled_cases(connection:&Connection,project:&str,profile:Profile)->Result<Vec<Case>,String>{
    let selected=cases(connection,project)?.into_iter()
        .filter(|case|case.enabled && case.profile==profile.id()).collect::<Vec<_>>();
    if selected.len() as i64>MAX_ACTIVE{return Err("Too many enabled acceptance cases".into());}
    for case in &selected{
        if case.input.validate()?.id()!=profile.id(){return Err("Stored acceptance input profile mismatch".into());}
    }
    Ok(selected)
}

pub(super) fn gate_snapshot(selected:&[Case],manifest:&Value)->Result<Value,String>{
    let mut results=Vec::new();
    for case in selected{
        let input=serde_json::to_vec(&case.input).map_err(error)?;
        results.push(json!({"case_id":case.id,"name":case.name,"input_sha256":digest(&input),
            "expected_exit":case.expected_exit,"expected_stdout":case.expected_stdout,"expected_stderr":case.expected_stderr,
            "status":"pending"}));
    }
    Ok(json!({"schema":1,"run_id":manifest["run_id"],"profile":manifest["profile"],"sha256":manifest["sha256"],
        "status":if selected.is_empty(){"not_configured"}else{"pending"},
        "passed":0,"total":selected.len(),"results":results}))
}

/// Only unfinished gates change on interruption or prerequisite failure.
pub(super) fn finish_uncompleted_gate(gate:&mut Value,status:&str,result_status:&str,reason:&str){
    if !matches!(gate["status"].as_str(),Some("pending"|"running")){return;}
    gate["status"]=json!(status);
    if let Some(results)=gate["results"].as_array_mut(){
        for result in results{
            if matches!(result["status"].as_str(),Some("pending"|"running")){
                result["status"]=json!(if status=="error" && result["status"]=="running"{"error"}else{result_status});
                result["reason"]=json!(reason);
            }
        }
    }
}

fn persist_gate(connection:&Connection,operation:i64,evidence:&Value)->Result<(),String>{
    connection.execute("UPDATE engine_release_operations SET evidence=?1 WHERE id=?2 AND status='running'",
        params![evidence.to_string(),operation]).map_err(error)?;
    Ok(())
}

pub(super) fn run_release_gate(connection:&Connection,workspace:&Path,directory:&Path,profile:Profile,manifest:&Value,
    selected:&[Case],operation:i64,evidence:&mut Value)->Result<(),String>{
    if selected.is_empty(){return Ok(());}
    evidence["acceptance_gate"]["status"]=json!("running");
    persist_gate(connection,operation,evidence)?;
    let mut failed=false;
    let mut passed=0;
    for (index,case) in selected.iter().enumerate(){
        evidence["acceptance_gate"]["results"][index]["status"]=json!("running");
        persist_gate(connection,operation,evidence)?;
        let input=serde_json::to_vec(&case.input).map_err(error)?;
        let child=contained_child(directory,&format!("gate-case-{}",case.id))?;
        let outcome=run_preview_worker(workspace,&child,directory,profile,manifest,&input);
        let mut report=match outcome{
            Ok(report)=>report,
            Err(message)=>json!({"status":"failed","error":message}),
        };
        let verdict=match cleanup_preview_input(workspace,&child){
            Ok(recovery)=>{
                report["input_cleanup"]=json!(true);
                report["sandbox_recovery"]=recovery;
                compare(case,&json!({"status":report["status"],"evidence":report}))
            },
            Err(message)=>{
                report["input_cleanup"]=json!(false);
                report["sandbox_recovery"]=json!({"error":message});
                ("error",Some("Acceptance case cleanup is pending".into()))
            },
        };
        let (status,reason)=verdict;
        if status=="passed"{passed+=1;}
        if status=="failed"{failed=true;}
        let gate=&mut evidence["acceptance_gate"];
        let result=&mut gate["results"][index];
        result["status"]=json!(status);
        result["reason"]=json!(reason);
        result["evidence"]=report;
        gate["passed"]=json!(passed);
        if status=="error"{
            finish_uncompleted_gate(gate,"error","skipped","Previous case had an infrastructure error");
            persist_gate(connection,operation,evidence)?;
            return Ok(());
        }
        persist_gate(connection,operation,evidence)?;
    }
    evidence["acceptance_gate"]["status"]=json!(if failed{"failed"}else{"passed"});
    persist_gate(connection,operation,evidence)
}

pub(super) fn gate_summary(gate:&Value)->Value{
    if gate.is_null(){return Value::Null;}
    let results=gate["results"].as_array().map(|results|results.iter().map(|r|json!({
        "case_id":r["case_id"],"name":r["name"],"status":r["status"],"reason":r["reason"],
        "exit":r["evidence"]["exit"]
    })).collect::<Vec<_>>()).unwrap_or_default();
    json!({"status":gate["status"],"passed":gate["passed"],"total":gate["total"],"results":results})
}
