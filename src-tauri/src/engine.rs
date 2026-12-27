use crate::core::{self, process_job::ProcessJob, Core};
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    fs::{self, File, OpenOptions},
    io,
    os::windows::{fs::OpenOptionsExt, process::CommandExt},
    path::{Path, PathBuf},
    process::{Command, Stdio},
    time::{Duration, Instant},
};
mod releases;
mod planner;
pub use releases::{compare_stored_handoffs, export_comparison_report, list_comparison_reports, read_comparison_report, StoredHandoff, export_release, list_received_handoffs, save_received_handoff, set_handoff_archived, verify_handoff, release_case_details, release_history, release_run, preview_release, preview_history, PreviewInput, suite_case_history, suite_case_details, compare_case_revisions, replace_case_expectations, CaseExpectations, save_case, set_case_enabled, run_suite, acceptance_history, CaseDraft};
pub use planner::{plan_history,propose_plan,PlanRecord};

#[derive(Clone, Copy)]
enum Profile { Calculator, Temperature, Text, CsvReport }

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct ReportSpec {
    column: String,
    decimals: u8,
}

impl Default for ReportSpec {
    fn default() -> Self {
        Self {column:"value".into(),decimals:2}
    }
}

impl ReportSpec {
    fn validate(&self) -> Result<(),String> {
        if self.column.is_empty() || self.column.len()>32
            || !self.column.as_bytes()[0].is_ascii_alphabetic()
            || !self.column.bytes().all(|b| b.is_ascii_alphanumeric() || b==b'_')
        {
            return Err("CSV column must contain 1–32 ASCII letters, digits or underscores and begin with a letter".into());
        }
        if self.decimals>4 {
            return Err("CSV report precision must be 0–4".into());
        }
        Ok(())
    }
}

impl Profile {
    const ALL: [Self; 4] = [Self::Calculator, Self::Temperature, Self::Text, Self::CsvReport];
    fn id(self) -> &'static str {
        match self { Self::Calculator => "calculator", Self::Temperature => "temperature", Self::Text => "text", Self::CsvReport => "csv-report" }
    }
    fn label(self) -> &'static str {
        match self { Self::Calculator => "Calculator CLI", Self::Temperature => "Temperature converter", Self::Text => "Text utility", Self::CsvReport => "CSV report" }
    }
    fn artifact(self) -> &'static str {
        match self { Self::Calculator => "calculator.pyz", Self::Temperature => "temperature.pyz", Self::Text => "text-tool.pyz", Self::CsvReport => "csv-report.pyz" }
    }
    fn instructions(self) -> &'static str {
        match self {
            Self::Calculator => "Write one Python function calculate(a, op, b). Use if op == '+', '-', '*', '/'. Return a+b, a-b, a*b, a/b. Raise ZeroDivisionError when dividing by zero and ValueError for an invalid operator. Explicit arithmetic only. Never use eval, exec, type checking, imports, print, lists, examples, or test code. Output only the function.",
            Self::Temperature => "Write one Python function convert(value, unit). If unit == 'C', return value * 9 / 5 + 32. If unit == 'F', return (value - 32) * 5 / 9. For other units raise ValueError('invalid unit'). No eval, exec, imports, print, examples, or test code. Output only the function.",
            Self::CsvReport => "Read a CSV value column and report count, total, minimum, maximum and average.",
            Self::Text => "Write one Python function transform(text, mode). If mode == 'upper' return text.upper(). If 'lower' return text.lower(). If 'strip' return text.strip(). If 'title' return text.title(). Otherwise raise ValueError('invalid mode'). No eval, exec, imports, print, examples, or test code. Output only the function.",
        }
    }
    fn lesson(self) -> &'static str {
        match self {
            Self::Calculator => "Preserve all four arithmetic operators and errors. The + operator must return a + b. Return one calculate function.",
            Self::Temperature => "C to F is value * 9 / 5 + 32; F to C is (value - 32) * 5 / 9. Reject an invalid unit. Return one convert function.",
            Self::CsvReport => "Keep CSV parsing in the trusted wrapper and preserve the analysis and presentation contracts.",
            Self::Text => "Use text.upper(), text.lower(), text.strip(), text.title() for the respective modes. Reject unknown modes. Return one transform function.",
        }
    }
    fn parse(id: &str) -> Result<Self, String> {
        Self::ALL.into_iter().find(|profile| profile.id() == id).ok_or("Unsupported application profile".into())
    }
}

#[derive(Clone, Copy)]
enum ReportModule { Analysis, Presentation }
impl ReportModule {
    const ALL:[Self;2]=[Self::Analysis,Self::Presentation];
    fn id(self)->&'static str {match self{Self::Analysis=>"analysis",Self::Presentation=>"presentation"}}
    fn instructions(self)->&'static str{
        match self{
            Self::Analysis=>"Write exactly one Python function summarize(values). values is a list of floats. If empty raise ValueError('empty'). Return a tuple of five items (len(values), sum(values), min(values), max(values), sum(values)/len(values)). No imports, loops, print, examples or tests. Return only the function definition.",
            Self::Presentation=>r#"Write exactly one Python function render(count,total,minimum,maximum,average). Return a single-line Python f-string containing exactly four escaped \n separators: Count: {count}\nTotal: {total:.2f}\nMin: {minimum:.2f}\nMax: {maximum:.2f}\nAverage: {average:.2f}. No leading or trailing newline. Do not use triple quotes or literal line breaks inside the string. No imports, print, examples, or tests. Return only the function definition."#,
        }
    }
    fn lesson(self)->&'static str{
        match self{
            Self::Analysis=>"Return count, total, minimum, maximum, average in that order; average is sum(values)/len(values). Reject an empty dataset.",
            Self::Presentation=>r#"Return five exact lines Count, Total, Min, Max, Average. Format all amounts to two decimals. Use four escaped \n separators in a single-line f-string with no leading or trailing newline."#,
        }
    }
    fn instructions_for(self,spec:Option<&ReportSpec>)->String{
        if matches!(self,Self::Presentation){
            let decimals=spec.map_or(2,|spec|spec.decimals);
            self.instructions().replace(".2f",&format!(".{decimals}f"))
        }else{
            self.instructions().to_owned()
        }
    }
    fn candidate(self)->String{format!("candidate-{}.txt",self.id())}
    fn source(self)->String{format!("{}.py",self.id())}
}

pub fn profiles() -> Value {
    json!(Profile::ALL.iter().map(|profile| json!({"id":profile.id(),"label":profile.label()})).collect::<Vec<_>>())
}

#[derive(Debug, Serialize)]
pub struct EngineRun {
    id: i64,
    project: String,
    profile: String,
    status: String,
    phase: String,
    attempt: i64,
    result: Value,
    artifact: Option<String>,
    created_at: String,
}

fn db(path: &Path) -> Result<Connection, String> {
    let connection = super::connect(path)?;
    connection.busy_timeout(Duration::from_secs(5)).map_err(error)?;
    connection.execute_batch(
        "CREATE TABLE IF NOT EXISTS engine_runs(
            id INTEGER PRIMARY KEY,
            project TEXT COLLATE NOCASE NOT NULL REFERENCES projects(name),
            profile TEXT NOT NULL,
            status TEXT NOT NULL,
            phase TEXT NOT NULL,
            attempt INTEGER NOT NULL DEFAULT 0,
            result TEXT NOT NULL DEFAULT '{}',
            artifact TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS engine_lessons(
            run_id INTEGER PRIMARY KEY REFERENCES engine_runs(id),
            profile TEXT NOT NULL,
            lesson TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS engine_module_lessons(
            run_id INTEGER NOT NULL REFERENCES engine_runs(id),
            profile TEXT NOT NULL,
            module TEXT NOT NULL,
            lesson TEXT NOT NULL,
            PRIMARY KEY(run_id,module)
        );
        CREATE TABLE IF NOT EXISTS engine_report_precision_lessons(
            run_id INTEGER PRIMARY KEY REFERENCES engine_runs(id),
            decimals INTEGER NOT NULL CHECK(decimals BETWEEN 0 AND 4 AND decimals<>2),
            lesson TEXT NOT NULL
        );"
    ).map_err(error)?;
    releases::schema(&connection)?;
    planner::schema(&connection)?;
    Ok(connection)
}

fn error(e: impl std::fmt::Display) -> String { e.to_string() }

/// Windows denies a second open while this file handle is live. The persistent
/// file contains no state and the OS releases the lock when a process exits.
fn lock(path: &Path) -> Result<Option<File>, String> {
    let parent = path.parent().ok_or("Invalid store path")?.canonicalize().map_err(error)?;
    let lock_path = parent.join("asf-engine.lock");
    match fs::symlink_metadata(&lock_path) {
        Ok(metadata) if !metadata.is_file() || metadata.file_type().is_symlink() => return Err("Invalid engine lock path".into()),
        Ok(_) => {},
        Err(e) if e.kind() == io::ErrorKind::NotFound => {},
        Err(e) => return Err(error(e)),
    }
    match OpenOptions::new().read(true).write(true).create(true).truncate(false).share_mode(0).open(&lock_path) {
        Ok(file) => {
            if !file.metadata().map_err(error)?.is_file() {
                return Err("Invalid engine lock file".into());
            }
            Ok(Some(file))
        }
        Err(e) if matches!(e.raw_os_error(), Some(32 | 33)) => Ok(None),
        Err(e) => Err(error(e)),
    }
}

fn recover(connection:&Connection,workspace:&Path)->Result<(),String>{
    let pending={
        let mut statement=connection.prepare("SELECT id,project,status,result FROM engine_runs WHERE status='running' OR phase='cleanup_pending'").map_err(error)?;
        let items=statement.query_map([],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,String>(1)?,r.get::<_,String>(2)?,r.get::<_,String>(3)?))).map_err(error)?;
        items.collect::<Result<Vec<_>,_>>().map_err(error)?
    };
    for (id,project,status,raw) in pending {
        let status=if status=="running"{"interrupted"}else{status.as_str()};
        let mut result:Value=serde_json::from_str(&raw).map_err(error)?;
        let (phase,recovery)=match cleanup_run(workspace,&project,id){
            Ok(evidence)=>(status,evidence),
            Err(message)=>("cleanup_pending",json!({"error":message})),
        };
        result["sandbox_recovery"]=recovery;
        connection.execute("UPDATE engine_runs SET status=?1,phase=?2,result=?3 WHERE id=?4",
                           params![status,phase,result.to_string(),id]).map_err(error)?;
    }
    releases::recover(connection,workspace)?;
    planner::recover(connection)?;
    Ok(())
}

fn rows(connection: &Connection, project: &str) -> Result<Vec<EngineRun>, String> {
    let mut statement = connection.prepare(
        "SELECT id,project,profile,status,phase,attempt,result,artifact,created_at
         FROM engine_runs WHERE project=?1 ORDER BY id DESC LIMIT 20"
    ).map_err(error)?;
    let mapped = statement.query_map([project], |row| {
        let raw: String = row.get(6)?;
        let result = serde_json::from_str(&raw).map_err(|e|
            rusqlite::Error::FromSqlConversionFailure(6, rusqlite::types::Type::Text, Box::new(e)))?;
        Ok(EngineRun {
            id: row.get(0)?, project: row.get(1)?, profile: row.get(2)?, status: row.get(3)?,
            phase: row.get(4)?, attempt: row.get(5)?, result,
            artifact: row.get(7)?, created_at: row.get(8)?,
        })
    }).map_err(error)?;
    mapped.collect::<Result<Vec<_>, _>>().map_err(error)
}

pub fn history(path: &Path, project: &str) -> Result<Vec<EngineRun>, String> {
    if !super::valid(project) { return Err("Invalid project name".into()); }
    let connection = db(path)?;
    if let Some(_guard) = lock(path)? {
        let root=path.parent().and_then(Path::parent).and_then(Path::parent).ok_or("Invalid workspace database location")?;
        recover(&connection,root)?;
    }
    rows(&connection, project)
}

fn phase(connection: &Connection, id: i64, phase: &str, attempt: i64) -> Result<(), String> {
    connection.execute(
        "UPDATE engine_runs SET phase=?1,attempt=?2 WHERE id=?3 AND status='running'",
        params![phase, attempt, id],
    ).map_err(error)?;
    Ok(())
}

fn contained_child(parent: &Path, name: &str) -> Result<PathBuf, String> {
    let parent = parent.canonicalize().map_err(error)?;
    let child = parent.join(name);
    match fs::create_dir(&child) {
        Ok(()) => {},
        Err(e) if e.kind() == io::ErrorKind::AlreadyExists && name == "asf-runs" => {},
        Err(e) => return Err(error(e)),
    }
    let child = child.canonicalize().map_err(error)?;
    if child.parent() != Some(parent.as_path()) || !child.is_dir() {
        return Err("Run directory outside project".into());
    }
    Ok(child)
}

fn python() -> Result<PathBuf, String> {
    if let Some(configured) = std::env::var_os("STUDIO_PYTHON_PATH") {
        let path = PathBuf::from(configured);
        if !path.is_absolute() || !path.is_file() { return Err("Invalid STUDIO_PYTHON_PATH".into()); }
        return path.canonicalize().map_err(error);
    }
    let paths = std::env::var_os("PATH").ok_or("Python PATH unavailable")?;
    for directory in std::env::split_paths(&paths) {
        if directory.is_absolute() {
            let candidate = directory.join("python.exe");
            if candidate.is_file() && !candidate.to_string_lossy().to_ascii_lowercase().contains("windowsapps") {
                return candidate.canonicalize().map_err(error);
            }
        }
    }
    Err("Python executable unavailable; configure STUDIO_PYTHON_PATH".into())
}

pub fn python_available() -> bool {
    python().is_ok()
}

// The installed executable carries its own trusted workers. The project
// workspace contains data, and cannot substitute the Python verifier.
const EMBEDDED_WORKERS: [(&str, &[u8]); 4] = [
    ("asf_profiles.py", include_bytes!("../../scripts/asf_profiles.py")),
    ("asf_calculator.py", include_bytes!("../../scripts/asf_calculator.py")),
    ("asf_sandbox.py", include_bytes!("../../scripts/asf_sandbox.py")),
    ("asf_report.py", include_bytes!("../../scripts/asf_report.py")),
];

fn stage_embedded_workers(workspace: &Path, attempt: &Path, script_name: &str) -> Result<PathBuf, String> {
    use std::io::Write;
    let root=workspace.canonicalize().map_err(error)?;
    let attempt=attempt.canonicalize().map_err(error)?;
    if !attempt.is_dir() || !attempt.starts_with(&root) || attempt==root {
        return Err("Worker attempt outside workspace".into());
    }
    if !matches!(script_name,"asf_profiles.py"|"asf_sandbox.py") {
        return Err("Unsupported embedded worker".into());
    }
    let nonce=std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(error)?.as_nanos();
    let runtime=contained_child(&attempt,&format!("asf-worker-{}-{nonce}",std::process::id()))?;
    for (name,bytes) in EMBEDDED_WORKERS {
        let path=runtime.join(name);
        let mut file=OpenOptions::new().write(true).create_new(true).open(&path).map_err(error)?;
        file.write_all(bytes).and_then(|_|file.sync_all()).map_err(error)?;
        if path.canonicalize().map_err(error)?!=path || fs::read(&path).map_err(error)?!=bytes {
            return Err("Embedded worker staging verification failed".into());
        }
    }
    Ok(runtime.join(script_name))
}

fn run_python(workspace:&Path,attempt:&Path,script_name:&str,args:&[&std::ffi::OsStr])->Result<Value,String>{
    let script=stage_embedded_workers(workspace,attempt,script_name)?;
    let job = ProcessJob::new(512 * 1024 * 1024).map_err(error)?;
    let mut command = Command::new(python()?);
    command.args(["-I", "-S", "-B"]).arg(script).args(args)
        .current_dir(attempt).env_clear().creation_flags(0x08000000)
        .stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    for name in ["SYSTEMROOT", "WINDIR", "SYSTEMDRIVE", "USERPROFILE", "LOCALAPPDATA", "APPDATA", "PROGRAMDATA", "HOMEDRIVE", "HOMEPATH", "TEMP", "TMP"] {
        if let Some(value) = std::env::var_os(name) { command.env(name, value); }
    }
    let mut child = command.spawn().map_err(error)?;
    job.attach(&mut child).map_err(error)?;
    let stdout = child.stdout.take().ok_or("Missing worker stdout")?;
    let stderr = child.stderr.take().ok_or("Missing worker stderr")?;
    let output = std::thread::spawn(move || core::read_bounded(stdout));
    let diagnostic = std::thread::spawn(move || core::read_bounded(stderr));
    let start = Instant::now();
    let status = loop {
        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) if start.elapsed() < Duration::from_secs(90) => std::thread::sleep(Duration::from_millis(100)),
            _ => {
                drop(job);
                let _ = child.wait();
                let _ = output.join();
                let _ = diagnostic.join();
                return Err("Worker timed out or failed".into());
            }
        }
    };
    let peak = job.peak_memory().map_err(error)?;
    drop(job);
    let stdout = output.join().map_err(|_| "Worker output read failed")?.map_err(error)?;
    let stderr = diagnostic.join().map_err(|_| "Worker diagnostic read failed")?.map_err(error)?;
    if !status.success() {
        return Err(format!("Worker failed ({}): {}", status, String::from_utf8_lossy(&stderr)));
    }
    let mut result: Value = serde_json::from_slice(&stdout).map_err(error)?;
    result["peak_job_bytes"] = json!(peak);
    result["worker_origin"] = json!("embedded");
    Ok(result)
}

fn worker(workspace:&Path,attempt:&Path,profile:Profile)->Result<Value,String>{
    let result=run_python(workspace,attempt,"asf_profiles.py",&[std::ffi::OsStr::new(profile.id()),attempt.as_os_str()])?;
    if result["profile"] != profile.id() { return Err("Worker returned different profile".into()); }
    if result["status"] == "accepted" {
        let sandbox=&result["sandbox"];
        for field in ["appcontainer_token_verified","private_read_denied","private_write_denied","loopback_denied","child_process_denied","profile_cleanup"] {
            if sandbox[field]!=true { return Err("Missing sandbox acceptance evidence".into()); }
        }
        if sandbox["capabilities"]!=0 || result["artifact"]!=profile.artifact() {
            return Err("Unexpected sandbox or artifact result".into());
        }
        if matches!(profile,Profile::CsvReport){
            for module in ReportModule::ALL{
                if result["modules"][module.id()]["status"]!="accepted"||
                   result["files"][module.source()]!=result["modules"][module.id()]["sha256"]{
                    return Err("Missing verified module manifest".into());
                }
            }
        }
    }
    Ok(result)
}

fn existing_child(parent:&Path,name:&str)->Result<Option<PathBuf>,String>{
    let parent=parent.canonicalize().map_err(error)?;
    let path=parent.join(name);
    match fs::symlink_metadata(&path){
        Err(e) if e.kind()==io::ErrorKind::NotFound=>Ok(None),
        Err(e)=>Err(error(e)),
        Ok(metadata)=>{
            if !metadata.is_dir()||metadata.file_type().is_symlink()||path.canonicalize().map_err(error)?!=path{
                return Err("Recovery directory outside expected run".into());
            }
            Ok(Some(path))
        }
    }
}

fn cleanup_attempt(workspace:&Path,attempt:&Path)->Result<Value,String>{
    let mut lease=false;
    for entry in fs::read_dir(attempt).map_err(error)? {
        let entry=entry.map_err(error)?;
        let name=entry.file_name();
        let name=name.to_string_lossy();
        if name.starts_with("asf-sandbox-lease-")&&name.ends_with(".json"){lease=true;break;}
    }
    if !lease{return Ok(json!({"recovered":[]}));}
    let outcome=run_python(workspace,attempt,"asf_sandbox.py",&[std::ffi::OsStr::new("--recover"),attempt.as_os_str()])?;
    let records=outcome["recovered"].as_array().ok_or("Invalid sandbox recovery evidence")?;
    if records.iter().any(|item|item["profile_cleanup"]!=true||item["staging_cleanup"]!=true){
        return Err("Sandbox lease recovery incomplete".into());
    }
    Ok(outcome)
}

fn cleanup_run(workspace:&Path,project:&str,id:i64)->Result<Value,String>{
    let project=Core::new(workspace).project(project)?;
    let Some(runs)=existing_child(&project,"asf-runs")? else{return Ok(json!([]));};
    let Some(run)=existing_child(&runs,&format!("run-{id}"))? else{return Ok(json!([]));};
    let mut results=Vec::new();
    for attempt in 1..=2{
        if let Some(folder)=existing_child(&run,&format!("attempt-{attempt}"))?{
            results.push(cleanup_attempt(workspace,&folder)?);
        }
    }
    Ok(json!(results))
}

fn knowledge(connection: &Connection, workspace: &Path, profile: Profile) -> Result<Option<String>, String> {
    let recent: Option<String> = connection.query_row(
        "SELECT lesson FROM engine_lessons WHERE profile=?1 ORDER BY run_id DESC LIMIT 1",
        [profile.id()], |row| row.get(0),
    ).optional().map_err(error)?;
    if recent.is_some() || !matches!(profile, Profile::Calculator) { return Ok(recent); }
    let path = workspace.join("Knowledge/asf-m1.sqlite3");
    if !path.is_file() { return Ok(None); }
    let root = workspace.canonicalize().map_err(error)?;
    let canonical = path.canonicalize().map_err(error)?;
    if !canonical.starts_with(root) { return Err("Knowledge outside workspace".into()); }
    let store = Connection::open_with_flags(canonical, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY).map_err(error)?;
    store.query_row("SELECT lesson FROM lessons WHERE task=?1", [profile.id()], |row| row.get(0))
        .optional().map_err(error)
}

fn repair_prompt(profile: Profile, source: &str, result: &Value) -> Result<String, String> {
    let tests = result["tests"].as_array().ok_or("Missing functional tests")?;
    let failures: Vec<String> = tests.iter().filter(|test| test["passed"] == false)
        .map(|test| format!("args {} expected {}", test["args"],test["expected"])).collect();
    let prompt = format!("Fix the failed functional tests: {}.\nCurrent code:\n{source}\n{}",
                         failures.join("; "),profile.instructions());
    if prompt.len() > 3000 { return Err("Repair context exceeds local limit".into()); }
    Ok(prompt)
}

fn execute(
    connection: &Connection,
    workspace: &Path,
    run: &Path,
    id: i64,
    goal: &str,
    profile: Profile,
    infer: &mut impl FnMut(&str) -> Result<String, String>,
) -> Result<(Value, Option<PathBuf>, Option<String>), String> {
    let lesson = knowledge(connection, workspace, profile)?;
    let mut prompt = format!("Goal: {goal}");
    if let Some(ref lesson) = lesson {
        if lesson.len() <= 400 { prompt.push_str(&format!("\nVerified knowledge: {lesson}")); }
    }
    prompt.push_str(&format!("\n{}",profile.instructions()));
    if prompt.len() > 3000 { return Err("Project goal exceeds local prompt limit".into()); }
    let original_prompt = prompt.clone();
    let mut attempts = Vec::new();
    let start = Instant::now();
    for number in 1..=2 {
        phase(connection, id, if number == 1 { "generating" } else { "repairing" }, number)?;
        let directory = contained_child(run, &format!("attempt-{number}"))?;
        fs::write(directory.join("prompt.txt"), &prompt).map_err(error)?;
        let output = infer(&prompt)?;
        fs::write(directory.join("candidate.txt"), output).map_err(error)?;
        phase(connection, id, "verifying", number)?;
        let report = worker(workspace, &directory, profile)?;
        fs::write(directory.join("verification.json"), serde_json::to_vec_pretty(&report).map_err(error)?).map_err(error)?;
        attempts.push(report.clone());
        let status = report["status"].as_str().ok_or("Invalid verification response")?;
        if status == "accepted" {
            let artifact = directory.join(profile.artifact());
            if !artifact.is_file() { return Err("Accepted artifact missing".into()); }
            let learned = if number == 2 { Some(profile.lesson().to_owned()) } else { None };
            return Ok((json!({"attempts":attempts,"knowledge":lesson,"elapsed_ms":start.elapsed().as_millis()}), Some(artifact), learned));
        }
        if number == 2 || !matches!(status, "failed" | "rejected") {
            return Ok((json!({"attempts":attempts,"knowledge":lesson,"elapsed_ms":start.elapsed().as_millis()}), None, None));
        }
        if status == "rejected" {
            // Do not pass rejected model code back to the model or execute it.
            let reason=report["reason"].as_str().unwrap_or("invalid format");
            let reason=if reason.len()<=140{reason}else{"invalid format"};
            prompt = format!("{original_prompt}\nPrevious response was rejected ({reason}). Correct the format and output only the requested function.");
            if prompt.len() > 3000 { return Err("Retry context exceeds local limit".into()); }
        } else {
            let source = fs::read_to_string(directory.join("generated.py")).map_err(error)?;
            prompt = repair_prompt(profile,&source, &report)?;
        }
    }
    unreachable!()
}

fn module_knowledge(connection:&Connection,module:ReportModule)->Result<Option<String>,String>{
    connection.query_row(
        "SELECT lesson FROM engine_module_lessons WHERE profile='csv-report' AND module=?1 ORDER BY run_id DESC LIMIT 1",
        [module.id()],|row|row.get(0)).optional().map_err(error)
}

fn report_knowledge(connection:&Connection,module:ReportModule,spec:Option<&ReportSpec>)->Result<Option<String>,String>{
    let decimals=spec.map_or(2,|spec|spec.decimals);
    if matches!(module,ReportModule::Presentation) && decimals!=2 {
        return connection.query_row(
            "SELECT lesson FROM engine_report_precision_lessons WHERE decimals=?1 ORDER BY run_id DESC LIMIT 1",
            [decimals],|row|row.get(0)).optional().map_err(error);
    }
    module_knowledge(connection,module)
}

fn report_prompt(goal:&str,module:ReportModule,lesson:Option<&str>,previous:Option<(&Path,&Value)>,spec:Option<&ReportSpec>)->Result<String,String>{
    let mut prompt=format!("Goal: {goal}\nModule: {}",module.source());
    if let Some(lesson)=lesson {if lesson.len()<=400{prompt.push_str(&format!("\nVerified module knowledge: {lesson}"));}}
    if let Some((directory,result))=previous {
        if result["status"]=="failed"{
            let source=fs::read_to_string(directory.join(module.source())).map_err(error)?;
            let failed:Vec<String>=result["tests"].as_array().ok_or("Missing module tests")?
                .iter().filter(|test|test["passed"]==false).map(|test|{
                    let actual:String=test["stdout"].as_str().unwrap_or_default().chars().take(160).collect();
                    format!("args {} expected {}, actual stdout {}, exit {}",test["args"],test["expected"],json!(actual),test["exit"])
                }).collect();
            prompt.push_str(&format!("\nFix the failed module tests: {}.\nCurrent module:\n{source}",failed.join("; ")));
        } else {
            let reason=result["reason"].as_str().unwrap_or("invalid module");
            prompt.push_str(&format!("\nPrevious module output was rejected ({}). Output only the requested function.",if reason.len()<=140{reason}else{"invalid module"}));
        }
    }
    prompt.push_str(&format!("\n{}",module.instructions_for(spec)));
    if prompt.len()>3000{return Err("Module prompt exceeds local input limit".into());}
    Ok(prompt)
}

fn execute_report(
    connection:&Connection,workspace:&Path,run:&Path,id:i64,goal:&str,
    infer:&mut impl FnMut(&str)->Result<String,String>,spec:Option<&ReportSpec>,
)->Result<(Value,Option<PathBuf>,Option<String>),String>{
    phase(connection,id,"planning",0)?;
    let ideas=ReportModule::ALL.map(|module|json!({"module":module.id(),"file":module.source(),"contract":module.instructions_for(spec)}));
    let mut plan=json!({"profile":"csv-report","goal":goal,"modules":ideas,"entrypoint":"report.py","package":"csv-report.pyz"});
    if let Some(spec)=spec {plan["report_spec"]=json!(spec);}
    fs::write(run.join("plan.json"),serde_json::to_vec_pretty(&plan).map_err(error)?).map_err(error)?;
    connection.execute("UPDATE engine_runs SET result=?1 WHERE id=?2",params![json!({"plan":plan}).to_string(),id]).map_err(error)?;
    let mut knowledge=serde_json::Map::new();
    for module in ReportModule::ALL {knowledge.insert(module.id().into(),json!(report_knowledge(connection,module,spec)?));}
    let start=Instant::now();
    let mut attempts:Vec<Value>=Vec::new();
    let mut previous_directory:Option<PathBuf>=None;
    for number in 1..=2{
        let directory=contained_child(run,&format!("attempt-{number}"))?;
        if let Some(spec)=spec {
            fs::write(directory.join("report-spec.json"),serde_json::to_vec_pretty(spec).map_err(error)?).map_err(error)?;
        }
        let mut reused=serde_json::Map::new();
        for module in ReportModule::ALL {
            let previous=previous_directory.as_ref().zip(attempts.last()).map(|(path,report)|(path.as_path(),&report["modules"][module.id()]));
            match previous {
                Some((path,report)) if report["status"]=="accepted"=>{
                    phase(connection,id,&format!("reusing:{}",module.id()),number)?;
                    fs::copy(path.join(module.source()),directory.join(module.candidate())).map_err(error)?;
                    reused.insert(module.id().into(),report["sha256"].clone());
                }
                _=>{
                    phase(connection,id,&format!("{}:{}",if number==1{"generating"}else{"repairing"},module.id()),number)?;
                    let prompt=report_prompt(goal,module,knowledge[module.id()].as_str(),previous,spec)?;
                    fs::write(directory.join(format!("prompt-{}.txt",module.id())),&prompt).map_err(error)?;
                    fs::write(directory.join(module.candidate()),infer(&prompt)?).map_err(error)?;
                }
            }
        }
        phase(connection,id,"verifying:modules",number)?;
        let mut report=worker(workspace,&directory,Profile::CsvReport)?;
        if report["report_spec"]!=json!(spec) {
            return Err("Worker report specification mismatch".into());
        }
        for (module,hash) in &reused {
            if report["modules"][module]["sha256"]!=*hash {
                return Err(format!("Previously verified module hash changed: {module}"));
            }
        }
        report["reused_modules"]=json!(reused);
        fs::write(directory.join("verification.json"),serde_json::to_vec_pretty(&report).map_err(error)?).map_err(error)?;
        attempts.push(report);
        connection.execute("UPDATE engine_runs SET result=?1 WHERE id=?2",
            params![json!({"plan":plan,"attempts":attempts,"module_knowledge":knowledge}).to_string(),id]).map_err(error)?;
        let status=attempts.last().and_then(|r|r["status"].as_str()).ok_or("Missing module verification status")?;
        if status=="accepted"{
            let artifact=directory.join(Profile::CsvReport.artifact());
            if !artifact.is_file(){return Err("Missing multi-module artifact".into());}
            let learned:Vec<&str>=if number==2{ReportModule::ALL.into_iter()
                .filter(|module|attempts[0]["modules"][module.id()]["status"]!="accepted").map(ReportModule::id).collect()}else{Vec::new()};
            return Ok((json!({"plan":plan,"attempts":attempts,"module_knowledge":knowledge,"learned_modules":learned,"elapsed_ms":start.elapsed().as_millis()}),Some(artifact),None));
        }
        if number==2||!matches!(status,"failed"|"rejected"){
            return Ok((json!({"plan":plan,"attempts":attempts,"module_knowledge":knowledge,"elapsed_ms":start.elapsed().as_millis()}),None,None));
        }
        previous_directory=Some(directory);
    }
    unreachable!()
}

fn run_with(
    database: &Path, workspace: &Path, name: &str, profile: Profile,
    infer: impl FnMut(&str) -> Result<String, String>,
) -> Result<EngineRun, String> {
    run_with_spec(database,workspace,name,profile,None,infer)
}

fn run_with_spec(
    database: &Path, workspace: &Path, name: &str, profile: Profile, spec:Option<&ReportSpec>,
    infer: impl FnMut(&str) -> Result<String, String>,
) -> Result<EngineRun, String> {
    run_choice(database,workspace,name,RunChoice::Manual(profile,spec.cloned()),infer)
}

enum RunChoice { Manual(Profile,Option<ReportSpec>), Approved(i64) }

fn run_choice(
    database:&Path,workspace:&Path,name:&str,choice:RunChoice,
    mut infer:impl FnMut(&str)->Result<String,String>,
)->Result<EngineRun,String>{
    if !super::valid(name) { return Err("Invalid project name".into()); }
    let _guard = lock(database)?.ok_or("An ASF engine run is already active")?;
    let mut connection = db(database)?;
    recover(&connection,workspace)?;
    releases::ensure_cleanup_complete(&connection)?;
    let (name, goal): (String, String) = connection.query_row(
        "SELECT name,goal FROM projects WHERE name=?1", [name], |row| Ok((row.get(0)?, row.get(1)?)),
    ).map_err(error)?;
    if goal.trim().is_empty() { return Err("Project goal is required".into()); }
    let (profile,owned_spec,approved)=match choice{
        RunChoice::Manual(profile,spec)=>(profile,spec,None),
        RunChoice::Approved(id)=>{
            let plan=planner::claimable(&connection,id,&name,&goal)?;
            (plan.profile,plan.spec.clone(),Some(plan))
        }
    };
    let spec=owned_spec.as_ref();
    if let Some(spec)=spec {
        if !matches!(profile,Profile::CsvReport) {return Err("Report specification requires CSV profile".into());}
        spec.validate()?;
    }
    let core = Core::new(workspace);
    core.project_context(&name)?;
    let project = core.project(&name)?;
    let runs = contained_child(&project, "asf-runs")?;
    let reservation=connection.transaction().map_err(error)?;
    let initial=approved.as_ref().map(|plan|json!({"approved_plan":plan.provenance})).unwrap_or_else(||json!({}));
    reservation.execute(
        "INSERT INTO engine_runs(project,profile,status,phase,result) VALUES (?1,?2,'running','preparing',?3)",
        params![name, profile.id(),initial.to_string()],
    ).map_err(error)?;
    let id=reservation.last_insert_rowid();
    if let Some(plan)=approved.as_ref(){planner::consume(&reservation,plan.id,id)?;}
    reservation.commit().map_err(error)?;
    let outcome = contained_child(&runs, &format!("run-{id}"))
        .and_then(|run|{
            if let Some(plan)=approved.as_ref(){
                fs::write(run.join("approved-plan.json"),serde_json::to_vec_pretty(&plan.provenance).map_err(error)?).map_err(error)?;
            }
            if matches!(profile,Profile::CsvReport){
                execute_report(&connection,workspace,&run,id,&goal,&mut infer,spec)
            }else{execute(&connection,workspace,&run,id,&goal,profile,&mut infer)}
        });
    let (mut result, artifact, lesson) = match outcome {
        Ok(outcome) => outcome,
        Err(message) => {
            let raw:String=connection.query_row("SELECT result FROM engine_runs WHERE id=?1",[id],|row|row.get(0)).map_err(error)?;
            let mut evidence:Value=serde_json::from_str(&raw).map_err(error)?;
            evidence["error"]=json!(message);
            if let Some(spec)=spec {evidence["report_spec"]=json!(spec);}
            (evidence,None,None)
        },
    };
    if let Some(plan)=approved.as_ref(){result["approved_plan"]=plan.provenance.clone();}
    let status = if artifact.is_some() { "accepted" } else { "failed" };
    let mut terminal_phase=status;
    if status=="failed"{
        match cleanup_run(workspace,&name,id){
            Ok(evidence)=>result["sandbox_recovery"]=evidence,
            Err(message)=>{
                terminal_phase="cleanup_pending";
                result["sandbox_recovery"]=json!({"error":message});
            }
        }
    }
    let artifact = artifact.map(|path| path.to_string_lossy().to_string());
    let transaction = connection.transaction().map_err(error)?;
    transaction.execute(
        "UPDATE engine_runs SET status=?1,phase=?2,result=?3,artifact=?4 WHERE id=?5",
        params![status,terminal_phase,result.to_string(),artifact,id],
    ).map_err(error)?;
    if let Some(lesson) = lesson {
        transaction.execute("INSERT INTO engine_lessons(run_id,profile,lesson) VALUES (?1,?2,?3)",
                            params![id, profile.id(), lesson]).map_err(error)?;
    }
    if status=="accepted"&&matches!(profile,Profile::CsvReport){
        for module in ReportModule::ALL{
            if result["learned_modules"].as_array().is_some_and(|items|items.iter().any(|item|item==module.id())){
                let decimals=spec.map_or(2,|spec|spec.decimals);
                if matches!(module,ReportModule::Presentation) && decimals!=2 {
                    let lesson=format!("Return exact Count, Total, Min, Max, Average lines; format amounts to {decimals} decimals. Use escaped newlines with no leading or trailing newline.");
                    transaction.execute("INSERT INTO engine_report_precision_lessons(run_id,decimals,lesson) VALUES (?1,?2,?3)",
                        params![id,decimals,lesson]).map_err(error)?;
                }else{
                    transaction.execute("INSERT INTO engine_module_lessons(run_id,profile,module,lesson) VALUES (?1,?2,?3,?4)",
                        params![id,profile.id(),module.id(),module.lesson()]).map_err(error)?;
                }
            }
        }
    }
    transaction.commit().map_err(error)?;
    rows(&connection, &name)?.into_iter().find(|run| run.id == id).ok_or("Missing run record".into())
}

pub fn run(database: &Path, workspace: &Path, name: &str, profile: &str, spec:Option<ReportSpec>) -> Result<EngineRun, String> {
    let core = Core::new(workspace);
    let profile=Profile::parse(profile)?;
    if let Some(spec)=spec {
        run_with_spec(database,workspace,name,profile,Some(&spec),|prompt|core.infer_code(prompt))
    }else{
        run_with(database, workspace, name, profile, |prompt| core.infer_code(prompt))
    }
}

pub fn run_approved(database:&Path,workspace:&Path,name:&str,plan_id:i64,approved:bool)->Result<EngineRun,String>{
    if !approved{return Err("Explicit plan approval required".into());}
    let core=Core::new(workspace);
    run_choice(database,workspace,name,RunChoice::Approved(plan_id),|prompt|core.infer_code(prompt))
}
#[cfg(test)]
mod tests {
    use super::*;

    const GOOD: &str = "def calculate(a, op, b):\n    if op == '+':\n        return a + b\n    elif op == '-':\n        return a - b\n    elif op == '*':\n        return a * b\n    elif op == '/':\n        if b == 0:\n            raise ZeroDivisionError('zero')\n        return a / b\n    else:\n        raise ValueError('operator')";

    #[test]
    #[ignore = "requires isolated M2 workspace and the installed local model"]
    fn real_engine_repair() {
        let root = PathBuf::from(std::env::var_os("ASF_M3_TEST_WORKSPACE").or_else(||std::env::var_os("ASF_M2_TEST_WORKSPACE")).expect("isolated workspace"));
        let path = root.join("Projects/Studio/studio.sqlite3");
        let name = format!("M2Repair_{}", std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_millis());
        super::super::create_at(&path, name.clone(), "Create a four operation calculator".into()).unwrap();
        let core = Core::new(&root);
        let mut calls = 0;
        let run = run_with(&path, &root, &name, Profile::Calculator, |prompt| {
            calls += 1;
            if calls == 1 { Ok(GOOD.replacen("return a + b", "return a - b", 1)) }
            else { core.infer_code(prompt) }
        }).unwrap();
        println!("REAL_ENGINE_REPAIR={}", serde_json::to_string(&run).unwrap());
        assert_eq!(calls, 2);
        assert_eq!(run.status, "accepted", "{}", run.result);
        assert_eq!(run.result["attempts"][0]["status"], "failed");
        assert_eq!(run.result["attempts"][1]["status"], "accepted");
    }

    const TEMPERATURE: &str = "def convert(value, unit):\n    if unit == 'C': return value * 9 / 5 + 32\n    elif unit == 'F': return (value - 32) * 5 / 9\n    raise ValueError('unit')";
    const TEXT: &str = "def transform(text, mode):\n    if mode == 'upper': return text.upper()\n    elif mode == 'lower': return text.lower()\n    elif mode == 'strip': return text.strip()\n    elif mode == 'title': return text.title()\n    raise ValueError('mode')";

    fn real_profile_repair(profile: Profile, defective: String) {
        let root=PathBuf::from(std::env::var_os("ASF_M3_TEST_WORKSPACE").expect("isolated M3 workspace"));
        let path=root.join("Projects/Studio/studio.sqlite3");
        let name=format!("M3Repair_{}_{}",profile.id(),std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_millis());
        super::super::create_at(&path,name.clone(),profile.label().into()).unwrap();
        let core=Core::new(&root);
        let mut calls=0;
        let run=run_with(&path,&root,&name,profile,|prompt|{
            calls+=1;
            if calls==1{Ok(defective.clone())}else{core.infer_code(prompt)}
        }).unwrap();
        println!("REAL_M3_REPAIR={}",serde_json::to_string(&run).unwrap());
        assert_eq!(calls,2);
        assert_eq!(run.status,"accepted","{}",run.result);
        assert_eq!(run.result["attempts"][0]["status"],"failed");
        assert_eq!(run.result["attempts"][1]["sandbox"]["profile_cleanup"],true);
    }

    #[test]
    #[ignore = "requires isolated M3 workspace and installed local model"]
    fn real_temperature_repair() {
        real_profile_repair(Profile::Temperature,TEMPERATURE.replacen("value * 9 / 5 + 32","value * 9 / 5",1));
    }

    #[test]
    #[ignore = "requires isolated M3 workspace and installed local model"]
    fn real_text_repair() {
        real_profile_repair(Profile::Text,TEXT.replacen("return text.upper()","return text.lower()",1));
    }

    const REPORT_ANALYSIS:&str="def summarize(values):\n    if not values: raise ValueError('empty')\n    return (len(values), sum(values), min(values), max(values), sum(values)/len(values))";
    const REPORT_PRESENTATION:&str=r#"def render(count,total,minimum,maximum,average):
    return f"Count: {count}\nTotal: {total:.2f}\nMin: {minimum:.2f}\nMax: {maximum:.2f}\nAverage: {average:.2f}""#;

    fn test_workspace(prefix:&str)->(PathBuf,PathBuf){
        let root=std::env::temp_dir().join(format!("{prefix}-{}-{}",std::process::id(),std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        let studio=root.join("Projects/Studio");
        fs::create_dir_all(studio.join("scripts")).unwrap();
        for module in ["asf_calculator.py","asf_profiles.py","asf_sandbox.py","asf_report.py"]{
            fs::copy(Path::new(env!("CARGO_MANIFEST_DIR")).join("../scripts").join(module),studio.join("scripts").join(module)).unwrap();
        }
        let path=studio.join("studio.sqlite3");
        (root,path)
    }

    #[test]
    fn replacing_case_expectations_preserves_the_original_and_rolls_back_on_failure() {
        let (root, path) = test_workspace("asf-m23-revision");
        super::super::create_at(&path, "Revision".into(), "Calculator".into()).unwrap();
        super::super::create_at(&path, "Other".into(), "Other".into()).unwrap();
        let run = run_with(&path, &root, "Revision", Profile::Calculator, |_| Ok(GOOD.into())).unwrap();
        let draft = serde_json::from_value(json!({
            "name":"Division","input":{"profile":"calculator","left":"81","operator":"/","right":"9"},
            "expected_exit":0,"expected_stdout":"10.0","expected_stderr":""
        })).unwrap();
        let original = save_case(&path, &root, "Revision", run.id, draft).unwrap();
        let case_id = original["id"].as_i64().unwrap();
        let expected = |stdout: &str| serde_json::from_value::<CaseExpectations>(json!({
            "expected_exit":0, "expected_stdout":stdout, "expected_stderr":""
        })).unwrap();

        assert!(replace_case_expectations(&path, &root, "Other", case_id, expected("9.0")).is_err());
        assert!(replace_case_expectations(&path, &root, "Revision", case_id, expected("10.0")).is_err());
        let connection = db(&path).unwrap();
        connection.execute_batch(
            "CREATE TRIGGER reject_replacement BEFORE INSERT ON engine_acceptance_cases
             WHEN NEW.expected_stdout='rejected' BEGIN SELECT RAISE(ABORT, 'test insertion error'); END;"
        ).unwrap();
        assert!(replace_case_expectations(&path, &root, "Revision", case_id, expected("rejected"))
            .unwrap_err().contains("test insertion error"));
        assert_eq!(acceptance_history(&path, &root, "Revision").unwrap()["cases"], json!([original]));

        let revised = replace_case_expectations(&path, &root, "Revision", case_id, expected("9.0\r\n")).unwrap();
        assert_ne!(revised["id"], original["id"]);
        for field in ["input", "profile", "project", "name", "origin_run_id"] {
            assert_eq!(revised[field], original[field]);
        }
        assert_eq!(revised["expected_stdout"], "9.0");
        assert_eq!(revised["enabled"], true);
        let history = acceptance_history(&path, &root, "Revision").unwrap();
        assert_eq!(history["revisions"],json!([{
            "case_id":revised["id"],"previous_case_id":case_id,"operation_id":null,"matches_actual":null,
            "differences":{"stdout":{"line":1,"column":1,"expected":"1","actual":"9"},"stderr":null}
        }]));
        let mut archived = original;
        archived["enabled"] = json!(false);
        assert_eq!(history["cases"], json!([archived, revised]));
        assert!(replace_case_expectations(&path, &root, "Revision", case_id, expected("9.0")).is_err());

        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn revision_source_is_bound_to_the_failed_case_and_committed_atomically() {
        let (root, path) = test_workspace("asf-m27-source");
        super::super::create_at(&path, "Trace".into(), "Calculator".into()).unwrap();
        let run = run_with(&path, &root, "Trace", Profile::Calculator, |_| Ok(GOOD.into())).unwrap();
        let mut ids = vec![];
        for name in ["Match", "Manual correction"] {
            let draft = serde_json::from_value(json!({
                "name":name,"input":{"profile":"calculator","left":"81","operator":"/","right":"9"},
                "expected_exit":0,"expected_stdout":"10.0","expected_stderr":""
            })).unwrap();
            let case = save_case(&path, &root, "Trace", run.id, draft).unwrap();
            ids.push(case["id"].as_i64().unwrap());
        }
        let failed = release_run(&path, &root, "Trace", run.id, "publish").unwrap();
        assert_eq!(failed["status"],"failed");
        let op = failed["id"].as_i64().unwrap();
        let revise = |case_id, operation:i64, expected:&str| {
            let draft=serde_json::from_value(json!({
                "source_operation_id":operation,"expected_exit":0,"expected_stdout":expected,"expected_stderr":""
            })).unwrap();
            replace_case_expectations(&path,&root,"Trace",case_id,draft)
        };
        let initial=acceptance_history(&path,&root,"Trace").unwrap();
        assert!(revise(ids[0],op+1,"9.0").is_err());
        let connection=db(&path).unwrap();
        connection.execute_batch(
            "CREATE TRIGGER reject_origin BEFORE INSERT ON engine_case_revisions
             BEGIN SELECT RAISE(ABORT,'origin failed'); END;"
        ).unwrap();
        assert!(revise(ids[0],op,"9.0").unwrap_err().contains("origin failed"));
        assert_eq!(acceptance_history(&path,&root,"Trace").unwrap(),initial);
        connection.execute_batch("DROP TRIGGER reject_origin").unwrap();
        let a=revise(ids[0],op,"9.0\r\n").unwrap();
        assert!(revise(a["id"].as_i64().unwrap(),op,"11.0").is_err());
        let b=revise(ids[1],op,"9.1").unwrap();
        let saved=acceptance_history(&path,&root,"Trace").unwrap();
        let changes=json!({"stdout":{"line":1,"column":1,"expected":"1","actual":"9"},"stderr":null});
        assert_eq!(saved["revisions"],json!([
            {"case_id":a["id"],"previous_case_id":ids[0],"operation_id":op,"matches_actual":true,"differences":changes},
            {"case_id":b["id"],"previous_case_id":ids[1],"operation_id":op,"matches_actual":false,"differences":changes}
        ]));
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn revision_comparison_follows_only_recorded_ancestors_in_the_selected_project() {
        let (root, path) = test_workspace("asf-m29-compare");
        super::super::create_at(&path, "Review".into(), "Calculator".into()).unwrap();
        super::super::create_at(&path, "Other".into(), "Other project".into()).unwrap();
        let run = run_with(&path, &root, "Review", Profile::Calculator, |_| Ok(GOOD.into())).unwrap();
        let draft = || serde_json::from_value(json!({
            "name":"Division","input":{"profile":"calculator","left":"81","operator":"/","right":"9"},
            "expected_exit":0,"expected_stdout":"9.0","expected_stderr":""
        })).unwrap();
        let save = || save_case(&path,&root,"Review",run.id,draft()).unwrap()["id"].as_i64().unwrap();
        let first = save();
        let unrelated = save();
        let change = |id, output:&str| {
            let edit = serde_json::from_value(json!({
                "expected_exit":0,"expected_stdout":output,"expected_stderr":""
            })).unwrap();
            replace_case_expectations(&path,&root,"Review",id,edit).unwrap()["id"].as_i64().unwrap()
        };
        let second = change(first, "9.1");
        let third = change(second, "9.0");
        let compare = |later, earlier| compare_case_revisions(&path, "Review", later, earlier);
        assert_eq!(compare(third,first).unwrap(),json!({"stdout":null,"stderr":null}));
        assert_eq!(compare(third,second).unwrap()["stdout"],json!({
            "line":1,"column":3,"expected":"1","actual":"0"
        }));
        assert!(compare(third,unrelated).is_err());
        assert!(compare(third,third).is_err());
        assert!(compare(first,third).is_err());
        assert!(compare_case_revisions(&path,"Other",third,first).is_err());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn release_gate_blocks_publish_and_activation_until_cases_pass(){
        let (root,path)=test_workspace("asf-m12-gate");
        super::super::create_at(&path,"Gate".into(),"Calculator".into()).unwrap();
        let first=run_with(&path,&root,"Gate",Profile::Calculator,|_|Ok(GOOD.into())).unwrap();
        let second=run_with(&path,&root,"Gate",Profile::Calculator,|_|Ok(GOOD.replace("'zero'","'division by zero'"))).unwrap();
        let published=release_run(&path,&root,"Gate",first.id,"publish").unwrap();
        assert_eq!(published["status"],"accepted");
        assert_eq!(published["evidence"]["acceptance_gate"]["status"],"not_configured");
        let draft=|name:&str,input:Value,exit:u8,stdout:&str,stderr:&str|
            serde_json::from_value::<CaseDraft>(json!({"name":name,"input":input,"expected_exit":exit,"expected_stdout":stdout,"expected_stderr":stderr})).unwrap();
        let good=save_case(&path,&root,"Gate",second.id,draft("Divide",json!({"profile":"calculator","left":"81","operator":"/","right":"9"}),0,"9.0","")).unwrap();
        let error_case=save_case(&path,&root,"Gate",second.id,draft("Expected zero",json!({"profile":"calculator","left":"4","operator":"/","right":"0"}),2,"","zero")).unwrap();
        let error_id=error_case["id"].as_i64().unwrap();
        let blocked=release_run(&path,&root,"Gate",second.id,"publish").unwrap();
        assert_eq!(blocked["status"],"failed","{blocked}");
        assert_eq!(blocked["active_run"],first.id);
        let gate=&blocked["evidence"]["acceptance_gate"];
        assert_eq!(gate["status"],"failed");
        assert_eq!(gate["passed"],1);
        assert_eq!(gate["total"],2);
        assert_eq!(gate["results"][0]["case_id"],good["id"]);
        assert_eq!(gate["results"][1]["reason"],"Mismatch: stderr");
        assert_eq!(gate["results"][1]["evidence"]["exit"],2);
        assert_eq!(gate["results"][1]["evidence"]["input_cleanup"],true);
        assert_eq!(gate["results"][1]["evidence"]["sandbox"]["profile_cleanup"],true);
        let listing=release_history(&path,&root,"Gate").unwrap();
        assert_eq!(listing["versions"].as_array().unwrap().len(),1);
        assert_eq!(listing["events"][0]["acceptance_gate"]["status"],"failed");
        let operation=Core::new(&root).project("Gate").unwrap().join("release/asf-operations");
        let blocked_directory=operation.join(format!("operation-{}",blocked["id"].as_i64().unwrap()));
        let saved:Value=serde_json::from_slice(&fs::read(blocked_directory.join("acceptance-gate.json")).unwrap()).unwrap();
        assert_eq!(saved,*gate);
        for result in gate["results"].as_array().unwrap(){
            let directory=blocked_directory.join(format!("gate-case-{}",result["case_id"].as_i64().unwrap()));
            assert!(!directory.join("request.json").exists()&&!directory.join("preview-input.csv").exists());
        }
        set_case_enabled(&path,&root,"Gate",error_id,false).unwrap();
        let retry=release_run(&path,&root,"Gate",second.id,"publish").unwrap();
        assert_eq!(retry["status"],"accepted","{retry}");
        assert_eq!(retry["active_run"],second.id);
        assert_eq!(retry["evidence"]["acceptance_gate"]["passed"],1);
        assert_eq!(retry["evidence"]["acceptance_gate"]["total"],1);

        let failed_operation = blocked["id"].as_i64().unwrap();
        let details = release_case_details(&path, "Gate", failed_operation, error_id).unwrap();
        assert_eq!(details, json!({
            "differences":{"stdout":null,"stderr":{"line":1,"column":1,"expected":"z","actual":"d"}},
            "expected":{"exit":2,"stdout":"","stderr":"zero"},
            "actual":{"exit":2,"stdout":"","stderr":gate["results"][1]["evidence"]["stderr"]},
        }));
        assert!(details["actual"]["stderr"].as_str().unwrap().contains("division by zero"));
        assert!(release_case_details(&path, "Gate", failed_operation, good["id"].as_i64().unwrap()).is_err());
        assert!(release_case_details(&path, "Gate", retry["id"].as_i64().unwrap(), error_id).is_err());
        super::super::create_at(&path,"OtherGate".into(),"Calculator".into()).unwrap();
        assert!(release_case_details(&path, "OtherGate", failed_operation, error_id).is_err());
        assert!(export_release(&path,&root,"Gate",second.id+1).is_err());
        assert!(export_release(&path,&root,"Wrong",second.id).is_err());
        let handoff=export_release(&path,&root,"Gate",second.id).unwrap();
        assert_eq!(handoff["reused"],false);
        assert_eq!(export_release(&path,&root,"Gate",second.id).unwrap()["reused"],true);
        let exported=PathBuf::from(handoff["directory"].as_str().unwrap());
        let fingerprint=handoff["handoff_sha256"].as_str().unwrap();
        let received=verify_handoff(&exported,&fingerprint.to_ascii_uppercase()).unwrap();
        assert_eq!(received["project"],"Gate");
        assert_eq!(received["run_id"],second.id);
        assert_eq!(received["archive_sha256"],handoff["sha256"]);
        assert!(verify_handoff(&exported,&"0".repeat(64)).unwrap_err().contains("mismatch"));
        assert!(verify_handoff(Path::new("relative"),fingerprint).is_err());
        fs::write(exported.join("extra.txt"),b"extra").unwrap();
        assert!(verify_handoff(&exported,fingerprint).unwrap_err().contains("four files"));
        fs::remove_file(exported.join("extra.txt")).unwrap();
        let verification:Value=serde_json::from_slice(&fs::read(exported.join("verification.json")).unwrap()).unwrap();
        assert_eq!(verification["acceptance_gate"],json!({"status":"passed","passed":1,"total":1}));
        assert_eq!(verification["publish_operation_id"],retry["id"]);
        assert_eq!(verification["sha256"],handoff["sha256"]);
        assert!(verification["expected_stdout"].is_null());
        fs::write(exported.join("README.txt"),b"changed").unwrap();
        assert!(verify_handoff(&exported,fingerprint).unwrap_err().contains("mismatch"));
        fs::remove_file(exported.join("README.txt")).unwrap();
        assert!(verify_handoff(&exported,fingerprint).unwrap_err().contains("four files"));
        assert!(export_release(&path,&root,"Gate",second.id).unwrap_err().contains("changed files"));
        set_case_enabled(&path,&root,"Gate",error_id,true).unwrap();
        let rollback=release_run(&path,&root,"Gate",first.id,"activate").unwrap();
        assert_eq!(rollback["status"],"accepted","{rollback}");
        assert_eq!(rollback["active_run"],first.id);
        assert_eq!(rollback["evidence"]["acceptance_gate"]["passed"],2);
        assert_eq!(rollback["evidence"]["acceptance_gate"]["results"][1]["evidence"]["exit"],2);
        let failed_activation=release_run(&path,&root,"Gate",second.id,"activate").unwrap();
        assert_eq!(failed_activation["status"],"failed");
        assert_eq!(failed_activation["active_run"],first.id);
        assert_eq!(failed_activation["evidence"]["acceptance_gate"]["status"],"failed");
        // Interrupt a nested gate after reservation. Recovery must clean both input files
        // and preserve prior release heads and any completed verdicts.
        let connection=db(&path).unwrap();
        let mut interrupted=blocked["evidence"].clone();
        interrupted["acceptance_gate"]["status"]=json!("running");
        interrupted["acceptance_gate"]["passed"]=json!(0);
        interrupted["acceptance_gate"]["results"][0]["status"]=json!("running");
        interrupted["acceptance_gate"]["results"][1]["status"]=json!("pending");
        connection.execute("INSERT INTO engine_release_operations(project,profile,run_id,action,previous_run,status,evidence) VALUES('Gate','calculator',?1,'activate',?2,'running',?3)",params![second.id,first.id,interrupted.to_string()]).unwrap();
        let op=connection.last_insert_rowid();
        let directory=contained_child(&operation,&format!("operation-{op}")).unwrap();
        let child=contained_child(&directory,&format!("gate-case-{}",good["id"].as_i64().unwrap())).unwrap();
        fs::write(child.join("request.json"),b"temporary").unwrap();
        fs::write(child.join("preview-input.csv"),b"temporary").unwrap();
        let recovered=release_history(&path,&root,"Gate").unwrap();
        assert_eq!(recovered["events"][0]["status"],"interrupted");
        assert_eq!(recovered["events"][0]["acceptance_gate"]["status"],"interrupted");
        assert_eq!(recovered["events"][0]["acceptance_gate"]["results"][0]["status"],"interrupted");
        assert!(!child.join("request.json").exists()&&!child.join("preview-input.csv").exists());
        // A modified manifest of a previously published run cannot be activated,
        // even if all enabled cases pass on the immutable qualification copy.
        set_case_enabled(&path,&root,"Gate",error_id,false).unwrap();
        let manifest=operation.join(format!("operation-{}",retry["id"].as_i64().unwrap())).join("manifest.json");
        let original=fs::read(&manifest).unwrap();
        fs::write(&manifest,b"{}").unwrap();
        assert!(export_release(&path,&root,"Gate",second.id).unwrap_err().contains("integrity"));
        let tampered=release_run(&path,&root,"Gate",second.id,"activate").unwrap();
        assert_eq!(tampered["status"],"failed","{tampered}");
        assert_eq!(tampered["active_run"],first.id);
        assert!(tampered["evidence"]["error"].as_str().unwrap().contains("manifest changed"));
        fs::write(&manifest,original).unwrap();
        assert_eq!(release_run(&path,&root,"Gate",second.id,"activate").unwrap()["active_run"],second.id);
        assert!(preview_history(&path,&root,"Gate").unwrap().is_empty());
        assert_eq!(acceptance_history(&path,&root,"Gate").unwrap()["suites"].as_array().unwrap().len(),0);
        println!("M12_GATE_BLOCKED={} M12_GATE_RETRY={} M12_GATE_ROLLBACK={} M12_GATE_TAMPER={}",gate["status"],retry["evidence"]["acceptance_gate"]["status"],rollback["evidence"]["acceptance_gate"]["status"],tampered["status"]);
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn reusable_acceptance_suites_compare_and_preserve_versions(){
        let (root,path)=test_workspace("asf-m11-suites");
        super::super::create_at(&path,"Tests".into(),"Calculator".into()).unwrap();
        super::super::create_at(&path,"Other".into(),"Other project".into()).unwrap();
        let original=run_with(&path,&root,"Tests",Profile::Calculator,|_|Ok(GOOD.into())).unwrap();
        let updated=run_with(&path,&root,"Tests",Profile::Calculator,|_|Ok(GOOD.replace("'zero'","'division by zero'"))).unwrap();
        let input=json!({"profile":"calculator","left":"81","operator":"/","right":"9"});
        let make=|name:&str,input:Value,exit:u8,stdout:&str,stderr:&str|
            serde_json::from_value::<CaseDraft>(json!({"name":name,"input":input,"expected_exit":exit,"expected_stdout":stdout,"expected_stderr":stderr})).unwrap();
        let preview=serde_json::from_value::<PreviewInput>(input.clone()).unwrap();
        assert!(preview_release(&path,&root,"Tests",original.id,preview).unwrap_err().contains("Only published"));
        assert!(run_suite(&path,&root,"Tests",original.id).is_err());
        for run in [&original,&updated] {
            assert_eq!(release_run(&path,&root,"Tests",run.id,"publish").unwrap()["status"],"accepted");
        }
        assert!(run_suite(&path,&root,"Tests",original.id).is_err());
        assert!(save_case(&path,&root,"Other",original.id,make("Wrong project",input.clone(),0,"9.0","")).is_err());
        assert!(save_case(&path,&root,"Tests",original.id,make("Wrong profile",json!({"profile":"text","text":"x","mode":"upper"}),0,"X","")).is_err());
        assert!(save_case(&path,&root,"Tests",original.id,make("Oversize",input.clone(),0,&"x".repeat(16385),"")).is_err());
        let success=save_case(&path,&root,"Tests",original.id,make("Division",input.clone(),0,"9.0\r\n","")).unwrap();
        let expected_error=save_case(&path,&root,"Tests",original.id,make("Zero",json!({"profile":"calculator","left":"9","operator":"/","right":"0"}),2,"","zero")).unwrap();
        let mismatch=save_case(&path,&root,"Tests",original.id,make("Mismatch",input.clone(),0,"wrong","")).unwrap();
        let error_id=expected_error["id"].as_i64().unwrap();
        let mismatch_id=mismatch["id"].as_i64().unwrap();
        let first=run_suite(&path,&root,"Tests",original.id).unwrap();
        assert_eq!(first["status"],"failed","{first}");
        assert_eq!(first["passed"],2);
        assert_eq!(first["results"][1]["status"],"passed");
        assert_eq!(first["results"][2]["reason"],"Mismatch: stdout");
        let second=run_suite(&path,&root,"Tests",updated.id).unwrap();
        assert_eq!(second["status"],"failed","{second}");
        assert_eq!(second["passed"],1);
        assert_eq!(second["results"][1]["reason"],"Mismatch: stderr");
        assert_ne!(first["sha256"],second["sha256"]);
        let first_id=first["id"].as_i64().unwrap();
        let second_id=second["id"].as_i64().unwrap();
        let success_id=success["id"].as_i64().unwrap();
        let file_before=fs::read(&path).unwrap();
        let passed=suite_case_details(&path,"Tests",first_id,success_id).unwrap();
        assert_eq!(passed["status"],"passed");
        assert_eq!(passed["expected"],json!({"exit":0,"stdout":"9.0","stderr":""}));
        assert_eq!(passed["actual"]["stdout"],first["results"][0]["stdout"]);
        assert_eq!(passed["differences"],json!({"stdout":null,"stderr":null}));
        assert_eq!(passed["suite_id"],first_id);
        assert_eq!(passed["run_id"],original.id);
        assert_eq!(passed["preview_id"],first["results"][0]["preview_id"]);
        let failed=suite_case_details(&path,"Tests",second_id,mismatch_id).unwrap();
        assert_eq!(failed["status"],"failed");
        assert_eq!(failed["expected"]["stdout"],"wrong");
        assert_eq!(failed["actual"]["stdout"],second["results"][2]["stdout"]);
        assert_eq!(failed["differences"]["stdout"],json!({"line":1,"column":1,"expected":"w","actual":"9"}));
        let different_stderr=suite_case_details(&path,"Tests",second_id,error_id).unwrap();
        assert_eq!(different_stderr["expected"]["exit"],2);
        assert_eq!(different_stderr["actual"]["exit"],2);
        assert_eq!(different_stderr["differences"]["stderr"],json!({"line":1,"column":1,"expected":"z","actual":"d"}));
        assert!(suite_case_details(&path,"Other",second_id,mismatch_id).is_err());
        assert!(suite_case_details(&path,"Tests",second_id,-1).is_err());
        assert!(suite_case_details(&path,"Tests",-1,mismatch_id).is_err());
        let results=suite_case_history(&path,"Tests",mismatch_id).unwrap();
        assert_eq!(results.len(),2);
        assert_eq!(results[0]["suite_id"],second_id);
        assert_eq!(results[0]["run_id"],updated.id);
        assert_eq!(results[0]["status"],"failed");
        assert_eq!(results[0]["preview_id"],failed["preview_id"]);
        assert_eq!(results[1]["suite_id"],first_id);
        assert_eq!(results[1]["run_id"],original.id);
        assert!(suite_case_history(&path,"Other",mismatch_id).is_err());
        assert!(suite_case_history(&path,"Tests",-1).is_err());
        assert_eq!(fs::read(&path).unwrap(),file_before);
        assert!(set_case_enabled(&path,&root,"Other",mismatch_id,false).is_err());
        set_case_enabled(&path,&root,"Tests",mismatch_id,false).unwrap();
        set_case_enabled(&path,&root,"Tests",error_id,false).unwrap();
        let third=run_suite(&path,&root,"Tests",updated.id).unwrap();
        assert_eq!(third["status"],"passed","{third}");assert_eq!(third["total"],1);
        set_case_enabled(&path,&root,"Tests",error_id,true).unwrap();
        let connection=db(&path).unwrap();
        let sha=third["sha256"].as_str().unwrap();
        connection.execute("INSERT INTO engine_acceptance_suites(project,run_id,profile,sha256,status) VALUES('Tests',?1,'calculator',?2,'running')",params![updated.id,sha]).unwrap();
        let interrupted=connection.last_insert_rowid();
        connection.execute("INSERT INTO engine_previews(project,run_id,profile,sha256,input_sha256,status) VALUES('Tests',?1,'calculator',?2,'test','running')",params![updated.id,sha]).unwrap();
        let preview=connection.last_insert_rowid();
        connection.execute("INSERT INTO engine_acceptance_results(suite_id,case_id,preview_id,status) VALUES(?1,?2,?3,'pending')",
            params![interrupted,success["id"].as_i64().unwrap(),preview]).unwrap();
        let guard=lock(&path).unwrap().unwrap();
        let running_history=acceptance_history(&path,&root,"Tests").unwrap();
        assert_eq!(running_history["suites"][0]["status"],"running");
        assert!(running_history["latest_suite_results"].as_array().unwrap().iter().any(|result|
            result["case_id"]==success["id"] && result["suite_id"]==interrupted && result["status"]=="pending"));
        assert!(run_suite(&path,&root,"Tests",updated.id).is_err());
        let pending=suite_case_details(&path,"Tests",interrupted,success_id).unwrap();
        assert_eq!(pending["status"],"pending");
        assert_eq!(pending["actual"],json!({"exit":null,"stdout":null,"stderr":null}));
        assert_eq!(pending["differences"],json!({"stdout":null,"stderr":null}));
        let records=suite_case_history(&path,"Tests",success_id).unwrap();
        assert_eq!(records[0]["suite_id"],interrupted);
        assert_eq!(records[0]["status"],"pending");
        drop(guard);
        let history=acceptance_history(&path,&root,"Tests").unwrap();
        assert_eq!(history["suites"][0]["status"],"interrupted");
        assert_eq!(history["suites"][0]["results"][0]["status"],"interrupted");
        let recovered=suite_case_details(&path,"Tests",interrupted,success_id).unwrap();
        assert_eq!(recovered["status"],"interrupted");
        assert_eq!(recovered["preview_id"],preview);
        assert_eq!(recovered["actual"]["stdout"],Value::Null);
        assert_eq!(suite_case_history(&path,"Tests",success_id).unwrap()[0]["status"],"interrupted");
        let latest=history["latest_suite_results"].as_array().unwrap();
        assert!(latest.iter().any(|result| result["case_id"]==success["id"] && result["suite_id"]==interrupted
            && result["status"]=="interrupted" && result["preview_id"]==preview));
        assert!(latest.iter().any(|result| result["case_id"]==mismatch_id && result["suite_id"]==second["id"]
            && result["status"]=="failed" && result["reason"]=="Mismatch: stdout"));
        assert_eq!(preview_history(&path,&root,"Tests").unwrap()[0]["status"],"interrupted");
        assert_eq!(history["cases"][2]["enabled"],false);
        assert_eq!(history["cases"][0]["origin_run_id"],original.id);
        let listing=release_history(&path,&root,"Tests").unwrap();
        assert_eq!(listing["versions"][0]["active"],true);
        let published=PathBuf::from(listing["versions"][1]["artifact"].as_str().unwrap());
        fs::write(&published,b"modified archive").unwrap();
        let tampered=run_suite(&path,&root,"Tests",original.id).unwrap();
        assert_eq!(tampered["status"],"error","{tampered}");
        assert_eq!(tampered["results"][0]["status"],"error");
        assert_eq!(tampered["results"][1]["status"],"skipped");
        assert!(tampered["results"][1]["preview_id"].is_null());
        let skipped=suite_case_details(&path,"Tests",tampered["id"].as_i64().unwrap(),error_id).unwrap();
        assert_eq!(skipped["status"],"skipped");
        assert_eq!(skipped["actual"],json!({"exit":null,"stdout":null,"stderr":null}));
        assert_eq!(skipped["differences"],json!({"stdout":null,"stderr":null}));
        assert_eq!(release_history(&path,&root,"Tests").unwrap()["versions"][0]["active"],true);
        for n in 0..8{
            let created=save_case(&path,&root,"Tests",updated.id,make(&format!("Bound {n}"),input.clone(),0,"9.0","")).unwrap();
            assert!(suite_case_history(&path,"Tests",created["id"].as_i64().unwrap()).unwrap().is_empty());
        }
        assert!(save_case(&path,&root,"Tests",updated.id,make("Too many",input,0,"9.0","")).is_err());
        assert!(set_case_enabled(&path,&root,"Tests",mismatch_id,true).is_err());
        // Synthetic, valid saved suite rows make the archived case's last result older
        // than the ten-suite display window without running eleven sandboxes.
        let mut newest=0;
        for _ in 0..11 {
            connection.execute("INSERT INTO engine_acceptance_suites(project,run_id,profile,sha256,status) VALUES('Tests',?1,'calculator',?2,'passed')",
                params![updated.id,sha]).unwrap();
            let suite_id=connection.last_insert_rowid();
            newest=suite_id;
            connection.execute("INSERT INTO engine_acceptance_results(suite_id,case_id,status) VALUES(?1,?2,'passed')",
                params![suite_id,success["id"].as_i64().unwrap()]).unwrap();
        }
        // The results schema permits inconsistent relationships, so explicitly exclude
        // rows whose project or profile does not match the case.
        for (project,profile) in [("Other","calculator"),("Tests","text")] {
            connection.execute("INSERT INTO engine_acceptance_suites(project,run_id,profile,sha256,status) VALUES(?1,?2,?3,?4,'passed')",
                params![project,updated.id,profile,sha]).unwrap();
            let suite_id=connection.last_insert_rowid();
            connection.execute("INSERT INTO engine_acceptance_results(suite_id,case_id,status) VALUES(?1,?2,'passed')",
                params![suite_id,mismatch_id]).unwrap();
        }
        let history=acceptance_history(&path,&root,"Tests").unwrap();
        assert_eq!(history["suites"].as_array().unwrap().len(),10);
        assert!(!history["suites"].as_array().unwrap().iter().any(|suite| suite["id"]==second["id"]));
        let latest=history["latest_suite_results"].as_array().unwrap();
        assert_eq!(latest.len(),3);
        assert!(latest.iter().any(|result| result["case_id"]==success["id"] && result["status"]=="passed"
            && result["suite_id"]==newest && result["run_id"]==updated.id));
        assert!(latest.iter().any(|result| result["case_id"]==error_id && result["status"]=="skipped"
            && result["suite_id"]==tampered["id"] && result["preview_id"].is_null()));
        assert!(latest.iter().any(|result| result["case_id"]==mismatch_id && result["status"]=="failed"
            && result["suite_id"]==second["id"]));
        let other=acceptance_history(&path,&root,"Other").unwrap();
        assert!(other["cases"].as_array().unwrap().is_empty());
        assert!(other["latest_suite_results"].as_array().unwrap().is_empty());
        assert!(other["suites"][0]["results"].as_array().unwrap().is_empty());
        assert!(history["suites"][0]["results"].as_array().unwrap().is_empty());
        assert_eq!(suite_case_details(&path,"Tests",second_id,mismatch_id).unwrap(),failed);
        assert!(suite_case_details(&path,"Tests",newest,mismatch_id).is_err());
        let records=suite_case_history(&path,"Tests",success_id).unwrap();
        assert_eq!(records.len(),16);
        assert_eq!(records[0]["suite_id"],newest);
        assert_eq!(records.last().unwrap()["suite_id"],first_id);
        assert!(records.windows(2).all(|pair| pair[0]["suite_id"].as_i64().unwrap()>pair[1]["suite_id"].as_i64().unwrap()));
        assert!(records.iter().all(|record| record["case_id"]==success_id && record.get("actual").is_none()));
        assert_eq!(suite_case_history(&path,"Tests",mismatch_id).unwrap(),results);
        // A preview is usable only when its project, profile, run and archive hash
        // match the suite identity. The historical list also hides mismatched payloads.
        for (project,profile,run_id,hash) in [
            ("Other","calculator",updated.id,sha),
            ("Tests","text",updated.id,sha),
            ("Tests","calculator",original.id,sha),
            ("Tests","calculator",updated.id,"invalid-hash")
        ] {
            connection.execute("INSERT INTO engine_acceptance_suites(project,run_id,profile,sha256,status) VALUES('Tests',?1,'calculator',?2,'failed')",
                params![updated.id,sha]).unwrap();
            let suite_id=connection.last_insert_rowid();
            connection.execute("INSERT INTO engine_previews(project,run_id,profile,sha256,input_sha256,status,evidence) VALUES(?1,?2,?3,?4,'fixture','completed',?5)",
                params![project,run_id,profile,hash,json!({"exit":0,"stdout":"unrelated output","stderr":""}).to_string()]).unwrap();
            let preview_id=connection.last_insert_rowid();
            connection.execute("INSERT INTO engine_acceptance_results(suite_id,case_id,preview_id,status) VALUES(?1,?2,?3,'failed')",
                params![suite_id,mismatch_id,preview_id]).unwrap();
            assert!(suite_case_details(&path,"Tests",suite_id,mismatch_id).unwrap_err().contains("preview does not match"));
            let listing=acceptance_history(&path,&root,"Tests").unwrap();
            assert_eq!(listing["suites"][0]["id"],suite_id);
            assert_eq!(listing["suites"][0]["results"][0]["stdout"],Value::Null);
            assert_eq!(suite_case_history(&path,"Tests",mismatch_id).unwrap(),results);
        }
        connection.execute("INSERT INTO engine_acceptance_suites(project,run_id,profile,sha256,status) VALUES('Tests',?1,'calculator','wrong-release-hash','passed')",[updated.id]).unwrap();
        let invalid=connection.last_insert_rowid();
        connection.execute("INSERT INTO engine_acceptance_results(suite_id,case_id,status) VALUES(?1,?2,'passed')",params![invalid,mismatch_id]).unwrap();
        assert_eq!(suite_case_history(&path,"Tests",mismatch_id).unwrap(),results);
        assert!(suite_case_details(&path,"Tests",invalid,mismatch_id).is_err());
        println!("M11_SUITES={}",json!([first,second,third,tampered]));
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn published_previews_are_bound_isolated_and_recovered(){
        let (root,path)=test_workspace("asf-m10-preview");
        super::super::create_at(&path,"Trials".into(),"Offline tools".into()).unwrap();
        super::super::create_at(&path,"Other".into(),"Other project".into()).unwrap();
        let parse=|data:Value| serde_json::from_value::<PreviewInput>(data).unwrap();
        let calculator=run_with(&path,&root,"Trials",Profile::Calculator,|_|Ok(GOOD.into())).unwrap();
        let calc_input=json!({"profile":"calculator","left":"81","operator":"/","right":"9"});
        assert!(preview_release(&path,&root,"Trials",calculator.id,parse(calc_input.clone())).is_err());
        assert_eq!(release_run(&path,&root,"Trials",calculator.id,"publish").unwrap()["status"],"accepted");
        let temperature=run_with(&path,&root,"Trials",Profile::Temperature,|_|Ok(TEMPERATURE.into())).unwrap();
        let text=run_with(&path,&root,"Trials",Profile::Text,|_|Ok(TEXT.into())).unwrap();
        let report=run_choice(&path,&root,"Trials",RunChoice::Manual(Profile::CsvReport,Some(ReportSpec{column:"amount".into(),decimals:3})),|prompt|
            Ok(if prompt.contains("Module: analysis.py"){REPORT_ANALYSIS.into()}else{REPORT_PRESENTATION.replace(".2f",".3f")})).unwrap();
        for run in [&temperature,&text,&report]{
            assert_eq!(run.status,"accepted","{}",run.result);
            assert_eq!(release_run(&path,&root,"Trials",run.id,"publish").unwrap()["status"],"accepted");
        }
        let examples=[
            (calculator.id,calc_input.clone(),"9.0\n"),
            (temperature.id,json!({"profile":"temperature","value":"-10","unit":"C"}),"14.0\n"),
            (text.id,json!({"profile":"text","text":"Đà Nẵng \"quoted\"","mode":"upper"}),"ĐÀ NẴNG \"QUOTED\"\n"),
            (report.id,json!({"profile":"csv-report","csv":"value,amount\n100,2.345\n999,-0.125\n"}),"Count: 2\nTotal: 2.220\nMin: -0.125\nMax: 2.345\nAverage: 1.110\n"),
        ];
        let heads_before=release_history(&path,&root,"Trials").unwrap();
        assert!(preview_release(&path,&root,"Other",calculator.id,parse(calc_input.clone())).is_err());
        assert!(preview_release(&path,&root,"Trials",temperature.id,parse(calc_input.clone())).is_err());
        assert!(serde_json::from_value::<PreviewInput>(json!({"profile":"csv-report","csv":"value\n1","path":"C:/data.csv"})).is_err());
        assert!(preview_release(&path,&root,"Trials",calculator.id,parse(json!({"profile":"calculator","left":"NaN","operator":"+","right":"1"}))).is_err());
        let guard=lock(&path).unwrap().unwrap();
        assert!(preview_release(&path,&root,"Trials",calculator.id,parse(calc_input.clone())).is_err());
        drop(guard);
        for(id,input,expected) in examples{
            let result=preview_release(&path,&root,"Trials",id,parse(input)).unwrap();
            assert_eq!(result["status"],"completed","{result}");
            assert_eq!(result["evidence"]["stdout"],expected);
            assert_eq!(result["evidence"]["exit"],0);
            assert_eq!(result["evidence"]["input_cleanup"],true);
            assert_eq!(result["evidence"]["sandbox"]["profile_cleanup"],true);
            println!("M10_PREVIEW={result}");
        }
        let invalid=preview_release(&path,&root,"Trials",report.id,parse(json!({"profile":"csv-report","csv":"value\n17\n"}))).unwrap();
        assert_eq!(invalid["status"],"application_error","{invalid}");
        assert_eq!(invalid["evidence"]["exit"],2);
        assert!(invalid["evidence"]["stderr"].as_str().unwrap().contains("amount"));
        let connection=db(&path).unwrap();
        let sha:String=connection.query_row("SELECT sha256 FROM engine_releases WHERE run_id=?1",[report.id],|r|r.get(0)).unwrap();
        connection.execute("INSERT INTO engine_previews(project,run_id,profile,sha256,input_sha256,status) VALUES('Trials',?1,'csv-report',?2,'test','running')",params![report.id,sha]).unwrap();
        let interrupted=connection.last_insert_rowid();
        let previews=Core::new(&root).project("Trials").unwrap().join("release/asf-previews");
        let directory=contained_child(&previews,&format!("preview-{interrupted}")).unwrap();
        fs::write(directory.join("request.json"),b"temporary").unwrap();
        fs::write(directory.join("preview-input.csv"),b"temporary").unwrap();
        let history=preview_history(&path,&root,"Trials").unwrap();
        assert_eq!(history[0]["status"],"interrupted");
        assert!(!directory.join("request.json").exists()&&!directory.join("preview-input.csv").exists());
        assert_eq!(history.len(),6);
        assert!(preview_history(&path,&root,"Other").unwrap().is_empty());
        for entry in fs::read_dir(&previews).unwrap(){
            let directory=entry.unwrap().path();
            assert!(!directory.join("request.json").exists()&&!directory.join("preview-input.csv").exists());
        }
        assert_eq!(release_history(&path,&root,"Trials").unwrap(),heads_before);
        let published=PathBuf::from(heads_before["versions"].as_array().unwrap().iter().find(|version|version["run_id"]==calculator.id).unwrap()["artifact"].as_str().unwrap());
        let manifest=published.parent().unwrap().join("manifest.json");
        let original=fs::read(&manifest).unwrap();
        fs::write(&manifest,b"{}").unwrap();
        let tampered=preview_release(&path,&root,"Trials",calculator.id,parse(calc_input.clone())).unwrap();
        assert_eq!(tampered["status"],"failed");
        assert!(tampered["evidence"]["sandbox"].is_null());
        fs::write(&manifest,original).unwrap();
        fs::write(&published,b"modified archive").unwrap();
        let tampered=preview_release(&path,&root,"Trials",calculator.id,parse(calc_input)).unwrap();
        assert_eq!(tampered["status"],"failed");
        assert!(tampered["evidence"]["sandbox"].is_null());
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn approved_requirement_plan_is_bound_and_published(){
        let (root,path)=test_workspace("asf-m9-plan");
        let goal="CSV report for amount with 3 decimal places";
        super::super::create_at(&path,"Scope".into(),goal.into()).unwrap();
        super::super::create_at(&path,"Other".into(),"Calculator".into()).unwrap();
        let plan=planner::propose_with(&path,&root,"Scope",|prompt|{
            assert!(prompt.contains(goal));Ok(r#"{"profile":"csv-report","column":"amount","decimals":3}"#.into())
        }).unwrap();
        assert_eq!(plan.status,"proposed");
        assert!(history(&path,"Scope").unwrap().is_empty());
        assert!(run_approved(&path,&root,"Scope",plan.id,false).is_err());
        assert!(run_choice(&path,&root,"Other",RunChoice::Approved(plan.id),|_|panic!("wrong project dispatched")).is_err());
        let connection=db(&path).unwrap();
        connection.execute("UPDATE projects SET goal='changed' WHERE name='Scope'",[]).unwrap();
        assert!(run_choice(&path,&root,"Scope",RunChoice::Approved(plan.id),|_|panic!("stale goal dispatched")).is_err());
        connection.execute("UPDATE projects SET goal=?1 WHERE name='Scope'",[goal]).unwrap();
        let run=run_choice(&path,&root,"Scope",RunChoice::Approved(plan.id),|prompt|{
            Ok(if prompt.contains("Module: analysis.py"){REPORT_ANALYSIS.into()}else{
                assert!(prompt.contains(".3f"));REPORT_PRESENTATION.replace(".2f",".3f")
            })
        }).unwrap();
        assert_eq!(run.status,"accepted","{}",run.result);
        assert_eq!(run.result["approved_plan"]["plan_id"],plan.id);
        let linked=plan_history(&path,&root,"Scope").unwrap();
        assert_eq!(linked[0].run_id,Some(run.id));
        assert_eq!(linked[0].status,"consumed");
        assert_eq!(linked[0].run_status.as_deref(),Some("accepted"));
        assert!(run_choice(&path,&root,"Scope",RunChoice::Approved(plan.id),|_|panic!("replayed plan dispatched")).is_err());
        let mut changed=run.result.clone();
        changed["approved_plan"]["goal_sha256"]=json!("tampered");
        connection.execute("UPDATE engine_runs SET result=?1 WHERE id=?2",params![changed.to_string(),run.id]).unwrap();
        assert!(release_run(&path,&root,"Scope",run.id,"publish").is_err());
        connection.execute("UPDATE engine_runs SET result=?1 WHERE id=?2",params![run.result.to_string(),run.id]).unwrap();
        let release=release_run(&path,&root,"Scope",run.id,"publish").unwrap();
        assert_eq!(release["status"],"accepted","{release}");
        assert_eq!(release["evidence"]["package_tests"].as_array().unwrap().len(),12);
        let listing=release_history(&path,&root,"Scope").unwrap();
        assert_eq!(listing["versions"][0]["approved_plan_id"],plan.id);
        let package=PathBuf::from(listing["versions"][0]["artifact"].as_str().unwrap());
        let manifest:Value=serde_json::from_slice(&fs::read(package.parent().unwrap().join("manifest.json")).unwrap()).unwrap();
        assert_eq!(manifest["schema"],3);
        assert_eq!(manifest["approved_plan"],run.result["approved_plan"]);
        println!("M9_APPROVED_RELEASE={}",manifest);
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn unsupported_rejected_and_interrupted_plans_do_not_build(){
        let (root,path)=test_workspace("asf-m9-reject");
        super::super::create_at(&path,"Unknown".into(),"Build a web shop".into()).unwrap();
        let unsupported=planner::propose_with(&path,&root,"Unknown",|_|Ok(r#"{"profile":"unsupported","column":null,"decimals":null}"#.into())).unwrap();
        assert_eq!(unsupported.status,"unsupported");
        let rejected=planner::propose_with(&path,&root,"Unknown",|_|Ok(r#"{"profile":"shell","column":null,"decimals":null}"#.into())).unwrap();
        assert_eq!(rejected.status,"rejected");
        for id in [unsupported.id,rejected.id]{
            assert!(run_choice(&path,&root,"Unknown",RunChoice::Approved(id),|_|panic!("invalid plan dispatched")).is_err());
        }
        let connection=db(&path).unwrap();
        connection.execute("INSERT INTO engine_plans(project,goal,status) VALUES('Unknown','Build a web shop','planning')",[]).unwrap();
        let interrupted=connection.last_insert_rowid();
        let history=plan_history(&path,&root,"Unknown").unwrap();
        assert_eq!(history[0].id,interrupted);
        assert_eq!(history[0].status,"interrupted");
        assert!(rows(&connection,"Unknown").unwrap().is_empty());
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    #[ignore = "requires isolated M9 workspace and installed local model"]
    fn real_requirements_planner(){
        let root=PathBuf::from(std::env::var_os("ASF_M9_TEST_WORKSPACE").expect("isolated M9 workspace"));
        let path=root.join("Projects/Studio/studio.sqlite3");
        let samples=[
            ("Calc","Create a command-line calculator for addition, subtraction, multiplication and division.","calculator"),
            ("Temp","Convert temperatures between Celsius and Fahrenheit.","temperature"),
            ("Text","A CLI to uppercase, lowercase, trim, and title-case text.","text"),
            ("Csv","Create a numeric CSV report using the amount column and 3 decimal places.","csv-report"),
            ("Web","Build an online shop with a database and web checkout.","unsupported"),
        ];
        for (suffix,goal,expected) in samples{
            let project=format!("M9Plan_{suffix}_{}",std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_millis());
            super::super::create_at(&path,project.clone(),goal.into()).unwrap();
            let plan=propose_plan(&path,&root,&project).unwrap();
            println!("M9_REAL_PLAN={}",serde_json::to_string(&plan).unwrap());
            assert_eq!(plan.profile.as_deref(),Some(expected),"{plan:?}");
            assert_eq!(plan.status,if expected=="unsupported"{"unsupported"}else{"proposed"});
            if expected=="csv-report"{assert_eq!(json!(plan.report_spec),json!({"column":"amount","decimals":3}));}
            assert!(history(&path,&project).unwrap().is_empty());
        }
    }

    #[test]
    fn installed_runtime_ignores_workspace_worker_substitution() {
        let root=std::env::temp_dir().join(format!("asf-m7-runtime-{}-{}",std::process::id(),
            std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        let workspace=super::super::workspace::prepare(root.clone()).unwrap();
        let studio=workspace.join("Projects/Studio");
        let db_path=studio.join("studio.sqlite3");
        assert!(!studio.join("src-tauri").exists());
        super::super::create_at(&db_path,"Installed".into(),"Calculator without source".into()).unwrap();
        // A workspace-provided verifier must never be invoked by the executable.
        fs::create_dir(studio.join("scripts")).unwrap();
        let sentinel=studio.join("scripts/asf_profiles.py");
        fs::write(&sentinel,b"raise RuntimeError('untrusted workspace worker')\n").unwrap();
        let run=run_with(&db_path,&workspace,"Installed",Profile::Calculator,|_|Ok(GOOD.into())).unwrap();
        assert_eq!(run.status,"accepted","{}",run.result);
        assert_eq!(run.result["attempts"][0]["worker_origin"],"embedded");
        let release=release_run(&db_path,&workspace,"Installed",run.id,"publish").unwrap();
        assert_eq!(release["status"],"accepted","{release}");
        assert_eq!(release["evidence"]["worker_origin"],"embedded");
        assert_eq!(fs::read(&sentinel).unwrap(),b"raise RuntimeError('untrusted workspace worker')\n");
        let path=PathBuf::from(run.artifact.unwrap());
        let attempt=path.parent().unwrap();
        let dirs=fs::read_dir(attempt).unwrap().filter_map(Result::ok)
            .filter(|entry|entry.file_name().to_string_lossy().starts_with("asf-worker-")).collect::<Vec<_>>();
        assert_eq!(dirs.len(),1);
        for (name,bytes) in EMBEDDED_WORKERS {
            assert_eq!(fs::read(dirs[0].path().join(name)).unwrap(),bytes);
        }
        println!("M7_EMBEDDED_WORKER_ACCEPTED={}",release["status"]);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn report_revisions_requalify_their_own_contract() {
        let (root,path)=test_workspace("asf-m6-revision");
        super::super::create_at(&path,"Budget".into(),"Create a numeric CSV report".into()).unwrap();
        let bad=ReportSpec{column:"amount\nvalue".into(),decimals:3};
        assert!(run_with_spec(&path,&root,"Budget",Profile::CsvReport,Some(&bad),|_|panic!("Invalid specs must not infer")).is_err());
        let spec=ReportSpec{column:"amount".into(),decimals:3};
        assert!(run_with_spec(&path,&root,"Budget",Profile::Calculator,Some(&spec),|_|panic!("Wrong profile must not infer")).is_err());
        let original=run_with(&path,&root,"Budget",Profile::CsvReport,|prompt|{
            Ok(if prompt.contains("Module: analysis.py"){REPORT_ANALYSIS.into()}else{REPORT_PRESENTATION.into()})
        }).unwrap();
        assert_eq!(original.status,"accepted","{}",original.result);
        let mut calls=0;
        let revised=run_with_spec(&path,&root,"Budget",Profile::CsvReport,Some(&spec),|prompt|{
            calls+=1;
            match calls{
                1=>Ok(REPORT_ANALYSIS.into()),
                2=>{assert!(prompt.contains(".3f"));Ok(REPORT_PRESENTATION.into())},
                3=>{assert!(prompt.contains("Unexpected format specification"));Ok(REPORT_PRESENTATION.replace(".2f",".3f"))},
                _=>panic!("Previously verified analysis must be reused"),
            }
        }).unwrap();
        assert_eq!(revised.status,"accepted","{}",revised.result);
        assert_eq!(calls,3);
        let attempts=revised.result["attempts"].as_array().unwrap();
        assert_eq!(attempts[0]["modules"]["presentation"]["status"],"rejected");
        assert_eq!(attempts[1]["reused_modules"]["analysis"],attempts[0]["modules"]["analysis"]["sha256"]);
        assert_eq!(revised.result["plan"]["report_spec"],json!(spec));
        assert_eq!(attempts[1]["report_spec"],json!(spec));
        assert_eq!(attempts[1]["tests"].as_array().unwrap().len(),10);
        assert_eq!(attempts[1]["package_tests"].as_array().unwrap().len(),11);
        assert_ne!(attempts[1]["files"]["presentation.py"],original.result["attempts"][0]["files"]["presentation.py"]);
        assert_ne!(attempts[1]["files"]["report.py"],original.result["attempts"][0]["files"]["report.py"]);
        let connection=db(&path).unwrap();
        assert!(module_knowledge(&connection,ReportModule::Presentation).unwrap().is_none());
        assert!(report_knowledge(&connection,ReportModule::Presentation,Some(&spec)).unwrap().unwrap().contains("3 decimals"));
        let other=ReportSpec{column:"amount".into(),decimals:4};
        assert!(report_knowledge(&connection,ReportModule::Presentation,Some(&other)).unwrap().is_none());
        let old=release_run(&path,&root,"Budget",original.id,"publish").unwrap();
        assert_eq!(old["status"],"accepted","{old}");
        assert_eq!(old["evidence"]["package_tests"].as_array().unwrap().len(),10);
        let new=release_run(&path,&root,"Budget",revised.id,"publish").unwrap();
        assert_eq!(new["status"],"accepted","{new}");
        assert_eq!(new["evidence"]["report_spec"],json!(spec));
        assert_eq!(new["evidence"]["package_tests"].as_array().unwrap().len(),12);
        let rollback=release_run(&path,&root,"Budget",original.id,"activate").unwrap();
        assert_eq!(rollback["status"],"accepted","{rollback}");
        assert_eq!(rollback["active_run"],original.id);
        let listing=release_history(&path,&root,"Budget").unwrap();
        assert_eq!(listing["versions"][0]["report_spec"],json!(spec));
        assert_eq!(listing["versions"][1]["report_spec"],json!(ReportSpec::default()));
        assert_eq!(listing["versions"][1]["active"],true);
        println!("M6_REVISION_GATE={listing}");
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn versioned_release_activation_and_tamper_gate() {
        let (root,path)=test_workspace("asf-m5-release");
        super::super::create_at(&path,"Versions".into(),"Calculator".into()).unwrap();
        super::super::create_at(&path,"Other".into(),"Other project".into()).unwrap();
        let original=run_with(&path,&root,"Versions",Profile::Calculator,|_|Ok(GOOD.into())).unwrap();
        let updated=run_with(&path,&root,"Versions",Profile::Calculator,|_|Ok(GOOD.replace("'operator'","'unsupported operator'"))).unwrap();
        assert_eq!((&original.status[..],&updated.status[..]),("accepted","accepted"));
        assert!(release_run(&path,&root,"Other",original.id,"publish").is_err());
        assert!(release_run(&path,&root,"Versions",original.id,"activate").is_err());
        let first=release_run(&path,&root,"Versions",original.id,"publish").unwrap();
        assert_eq!(first["status"],"accepted","{first}");
        assert_eq!(first["evidence"]["package_tests"].as_array().unwrap().len(),8);
        assert!(release_run(&path,&root,"Versions",original.id,"publish").is_err());
        let second=release_run(&path,&root,"Versions",updated.id,"publish").unwrap();
        assert_eq!(second["status"],"accepted","{second}");
        assert_eq!(second["previous_run"],original.id);
        let rollback=release_run(&path,&root,"Versions",original.id,"activate").unwrap();
        assert_eq!(rollback["status"],"accepted","{rollback}");
        assert_eq!(rollback["previous_run"],updated.id);
        assert_eq!(rollback["active_run"],original.id);
        let listing=release_history(&path,&root,"Versions").unwrap();
        let versions=listing["versions"].as_array().unwrap();
        assert_eq!(versions.len(),2);
        assert_eq!(versions[0]["run_id"],updated.id);
        assert_eq!(versions[0]["active"],false);
        assert_eq!(versions[1]["active"],true);
        assert_ne!(versions[0]["sha256"],versions[1]["sha256"]);
        let published=PathBuf::from(versions[0]["artifact"].as_str().unwrap());
        fs::write(&published,b"modified archive").unwrap();
        let refused=release_run(&path,&root,"Versions",updated.id,"activate").unwrap();
        assert_eq!(refused["status"],"failed");
        assert_eq!(refused["active_run"],original.id);
        assert!(refused["evidence"]["error"].as_str().unwrap().contains("SHA-256 mismatch"));
        let listing=release_history(&path,&root,"Versions").unwrap();
        assert_eq!(listing["versions"][0]["integrity"],false);
        assert_eq!(listing["versions"][1]["integrity"],true);
        assert_eq!(listing["events"][0]["status"],"failed");
        assert_eq!(history(&path,"Versions").unwrap().len(),2);
        assert!(fs::read(PathBuf::from(updated.artifact.unwrap())).unwrap().starts_with(b"PK"));
        println!("M5_RELEASE_GATE={}",listing);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn interrupted_release_preserves_active_version() {
        let (root,path)=test_workspace("asf-m5-recovery");
        super::super::create_at(&path,"Resume".into(),"Calculator".into()).unwrap();
        let run=run_with(&path,&root,"Resume",Profile::Calculator,|_|Ok(GOOD.into())).unwrap();
        assert_eq!(run.status,"accepted");
        let published=release_run(&path,&root,"Resume",run.id,"publish").unwrap();
        assert_eq!(published["status"],"accepted");
        let connection=db(&path).unwrap();
        connection.execute(
            "INSERT INTO engine_release_operations(project,profile,run_id,action,previous_run,status)
             VALUES ('Resume','calculator',?1,'activate',?1,'running')",[run.id]).unwrap();
        let id=connection.last_insert_rowid();
        let release=Core::new(&root).project("Resume").unwrap().join("release/asf-operations");
        let attempt=contained_child(&release,&format!("operation-{id}")).unwrap();
        let script=attempt.join("hold.py");
        fs::write(&script,r#"import sys
from pathlib import Path
sys.path.insert(0,sys.argv[1])
from asf_sandbox import Sandbox
with Sandbox(Path(sys.argv[2])) as sandbox:
    program=sandbox.directory/'hold-active.py'
    program.write_text("import time\ntime.sleep(60)",encoding="utf-8")
    sandbox.run(program,timeout=90)
"#).unwrap();
        let guard=lock(&path).unwrap().unwrap();
        let job=ProcessJob::new(512*1024*1024).unwrap();
        let mut worker=Command::new(python().unwrap()).args(["-I","-S","-B"]).arg(&script)
            .arg(root.join("Projects/Studio/scripts")).arg(&attempt)
            .creation_flags(0x08000000).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::piped()).spawn().unwrap();
        job.attach(&mut worker).unwrap();
        let deadline=Instant::now()+Duration::from_secs(30);
        let lease=loop{
            let active=fs::read_dir(&attempt).unwrap().filter_map(Result::ok).find_map(|entry|{
                let file=entry.path();
                let name=file.file_name()?.to_string_lossy();
                if !name.starts_with("asf-sandbox-lease-") || !name.ends_with(".json"){return None;}
                let state:Value=serde_json::from_slice(&fs::read(&file).ok()?).ok()?;
                state["active_pid"].as_u64().map(|_|file)
            });
            if let Some(active)=active{break active;}
            assert!(worker.try_wait().unwrap().is_none(),"Release sandbox worker exited");
            assert!(Instant::now()<deadline,"Release sandbox child did not start");
            std::thread::sleep(Duration::from_millis(100));
        };
        drop(job);
        worker.wait().unwrap();
        drop(guard);
        let listing=release_history(&path,&root,"Resume").unwrap();
        assert_eq!(listing["events"][0]["id"],id);
        assert_eq!(listing["events"][0]["status"],"interrupted");
        assert_eq!(listing["versions"][0]["active"],true);
        assert_eq!(listing["versions"][0]["run_id"],run.id);
        let recovered:Value=serde_json::from_slice(&fs::read(&lease).unwrap()).unwrap();
        assert_eq!(recovered["status"],"recovered");
        assert_eq!(recovered["profile_cleanup"],true);
        assert_eq!(recovered["staging_cleanup"],true);
        assert!(!attempt.join(recovered["runtime"].as_str().unwrap()).exists());
        assert_eq!(release_history(&path,&root,"Resume").unwrap()["events"][0]["status"],"interrupted");
        println!("M5_INTERRUPTED_RELEASE={recovered}");
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn multi_module_repair_preserves_verified_file(){
        let (root,path)=test_workspace("asf-m4-modules");
        super::super::create_at(&path,"Report".into(),"Build CSV value report".into()).unwrap();
        let mut prompts=Vec::new();
        let run=run_with(&path,&root,"Report",Profile::CsvReport,|prompt|{
            prompts.push(prompt.to_owned());
            match prompts.len(){
                1=>Ok(REPORT_ANALYSIS.replace("sum(values)/len(values)","sum(values)")),
                2=>Ok(REPORT_PRESENTATION.to_owned()),
                3=>{assert!(prompt.contains("Fix the failed module tests")&&prompt.contains("analysis.py"));Ok(REPORT_ANALYSIS.to_owned())},
                _=>panic!("Verified presentation should not be generated again"),
            }
        }).unwrap();
        assert_eq!(run.status,"accepted","{}",run.result);
        assert_eq!(prompts.len(),3);
        let previous=&run.result["attempts"][0];
        let final_result=&run.result["attempts"][1];
        assert_eq!(previous["modules"]["analysis"]["status"],"failed");
        assert_eq!(previous["modules"]["presentation"]["status"],"accepted");
        assert_eq!(final_result["reused_modules"]["presentation"],previous["modules"]["presentation"]["sha256"]);
        assert_eq!(final_result["modules"]["presentation"]["sha256"],previous["modules"]["presentation"]["sha256"]);
        assert_eq!(final_result["sandbox"]["verified_processes"],28);
        let connection=db(&path).unwrap();
        assert_eq!(module_knowledge(&connection,ReportModule::Analysis).unwrap().as_deref(),Some(ReportModule::Analysis.lesson()));
        assert!(module_knowledge(&connection,ReportModule::Presentation).unwrap().is_none());
        assert!(history(&path,"Report").unwrap()[0].artifact.is_some());
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    #[ignore = "requires isolated M4 workspace and installed local model"]
    fn real_report_module_repair(){
        let root=PathBuf::from(std::env::var_os("ASF_M4_TEST_WORKSPACE").expect("isolated M4 workspace"));
        let path=root.join("Projects/Studio/studio.sqlite3");
        let name=format!("M4Repair_{}",std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_millis());
        super::super::create_at(&path,name.clone(),"Build CSV value report".into()).unwrap();
        let core=Core::new(&root);
        let mut calls=0;
        let run=run_with(&path,&root,&name,Profile::CsvReport,|prompt|{
            calls+=1;
            match calls{
                1=>Ok(REPORT_ANALYSIS.replace("sum(values)/len(values)","sum(values)")),
                2=>Ok(REPORT_PRESENTATION.to_owned()),
                _=>core.infer_code(prompt),
            }
        }).unwrap();
        println!("REAL_M4_REPAIR={}",serde_json::to_string(&run).unwrap());
        assert_eq!(run.status,"accepted","{}",run.result);
        assert_eq!(calls,3);
        assert_eq!(run.result["attempts"][0]["modules"]["presentation"]["sha256"],
                   run.result["attempts"][1]["modules"]["presentation"]["sha256"]);
        assert_eq!(run.result["attempts"][0]["modules"]["analysis"]["status"],"failed");
    }

    #[test]
    fn interrupted_active_sandbox_is_recovered(){
        let (root,path)=test_workspace("asf-m4-recovery");
        super::super::create_at(&path,"Recovery".into(),"Test recovery".into()).unwrap();
        let connection=db(&path).unwrap();
        connection.execute("INSERT INTO engine_runs(project,profile,status,phase,attempt) VALUES ('Recovery','csv-report','running','verifying:modules',1)",[]).unwrap();
        let id=connection.last_insert_rowid();
        let project=Core::new(&root).project("Recovery").unwrap();
        let runs=contained_child(&project,"asf-runs").unwrap();
        let run=contained_child(&runs,&format!("run-{id}")).unwrap();
        let attempt=contained_child(&run,"attempt-1").unwrap();
        let script=attempt.join("hold.py");
        fs::write(&script,r#"import sys
from pathlib import Path
sys.path.insert(0,sys.argv[1])
from asf_sandbox import Sandbox
with Sandbox(Path(sys.argv[2])) as sandbox:
    program=sandbox.directory/'hold-active.py'
    program.write_text("import time\ntime.sleep(60)",encoding="utf-8")
    sandbox.run(program,timeout=90)
"#).unwrap();
        let guard=lock(&path).unwrap().unwrap();
        let job=ProcessJob::new(512*1024*1024).unwrap();
        let mut worker=Command::new(python().unwrap()).args(["-I","-S","-B"]).arg(&script)
            .arg(root.join("Projects/Studio/scripts")).arg(&attempt)
            .creation_flags(0x08000000).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::piped()).spawn().unwrap();
        job.attach(&mut worker).unwrap();
        let deadline=Instant::now()+Duration::from_secs(25);
        let (lease,active_pid)=loop{
            let active=fs::read_dir(&attempt).unwrap().filter_map(Result::ok).find_map(|entry|{
                let file=entry.path();
                let name=file.file_name()?.to_string_lossy();
                if !name.starts_with("asf-sandbox-lease-")||!name.ends_with(".json"){return None;}
                let state:Value=serde_json::from_slice(&fs::read(&file).ok()?).ok()?;
                Some((file,state["active_pid"].as_u64()?))
            });
            if let Some(found)=active{break found;}
            if worker.try_wait().unwrap().is_some(){
                let output=worker.wait_with_output().unwrap();
                panic!("Sandbox hold worker failed: {}",String::from_utf8_lossy(&output.stderr));
            }
            assert!(Instant::now()<deadline,"Sandbox child did not start");
            std::thread::sleep(Duration::from_millis(100));
        };
        let active:Value=serde_json::from_slice(&fs::read(&lease).unwrap()).unwrap();
        assert_eq!(active["status"],"active");
        assert!(attempt.join(active["runtime"].as_str().unwrap()).is_dir());
        assert_eq!(history(&path,"Recovery").unwrap()[0].status,"running");
        drop(job);
        worker.wait().unwrap();
        drop(guard);
        let recovered=history(&path,"Recovery").unwrap();
        assert_eq!(recovered[0].status,"interrupted");
        assert_eq!(recovered[0].phase,"interrupted","{}",recovered[0].result);
        let state:Value=serde_json::from_slice(&fs::read(&lease).unwrap()).unwrap();
        assert_eq!(state["status"],"recovered");
        assert_eq!(state["recovered_active_pid"],active_pid);
        assert_eq!(state["profile_cleanup"],true);
        assert_eq!(state["process_ended_before_cleanup"],true);
        assert!(!attempt.join(state["runtime"].as_str().unwrap()).exists());
        assert_eq!(history(&path,"Recovery").unwrap()[0].phase,"interrupted");
        println!("M4_KILLED_SANDBOX_RECOVERY={}",state);
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn profile_contracts_and_knowledge_are_isolated() {
        assert_eq!(profiles().as_array().unwrap().len(),4);
        assert!(Profile::parse("unknown").is_err());
        let root=std::env::temp_dir().join(format!("asf-m3-{}-{}",std::process::id(),std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        let studio=root.join("Projects/Studio");
        fs::create_dir_all(studio.join("scripts")).unwrap();
        for module in ["asf_calculator.py","asf_profiles.py","asf_sandbox.py","asf_report.py"] {
            fs::copy(Path::new(env!("CARGO_MANIFEST_DIR")).join("../scripts").join(module),
                     studio.join("scripts").join(module)).unwrap();
        }
        let path=studio.join("studio.sqlite3");
        super::super::create_at(&path,"M3Demo".into(),"Create application".into()).unwrap();
        let mut calls=0;
        let repaired=run_with(&path,&root,"M3Demo",Profile::Temperature,|prompt|{
            calls+=1;
            assert!(prompt.contains("convert(value, unit)"));
            if calls==1 {Ok(TEMPERATURE.replacen("value * 9 / 5 + 32","value * 9 / 5",1))}
            else {Ok(TEMPERATURE.into())}
        }).unwrap();
        assert_eq!(repaired.status,"accepted","{}",repaired.result);
        assert_eq!(repaired.profile,"temperature");
        assert_eq!(repaired.result["attempts"][0]["status"],"failed");
        assert_eq!(repaired.result["attempts"][1]["sandbox"]["verified_processes"],14);
        let accepted=run_with(&path,&root,"M3Demo",Profile::Text,|prompt|{
            assert!(!prompt.contains("Verified knowledge:"));
            assert!(prompt.contains("transform(text, mode)"));
            Ok(TEXT.into())
        }).unwrap();
        assert_eq!(accepted.status,"accepted","{}",accepted.result);
        assert_eq!(accepted.profile,"text");
        assert_eq!(accepted.result["attempts"][0]["sandbox"]["private_read_denied"],true);
        let connection=db(&path).unwrap();
        assert_eq!(knowledge(&connection,&root,Profile::Temperature).unwrap().unwrap(),Profile::Temperature.lesson());
        assert!(knowledge(&connection,&root,Profile::Text).unwrap().is_none());
        let runs=history(&path,"M3Demo").unwrap();
        assert_eq!(runs[0].profile,"text");
        assert_eq!(runs[1].profile,"temperature");
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn repair_release_history_and_recovery() {
        let root = std::env::temp_dir().join(format!("asf-engine-{}-{}",
            std::process::id(), std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        let studio = root.join("Projects/Studio");
        fs::create_dir_all(studio.join("scripts")).unwrap();
        for module in ["asf_calculator.py","asf_profiles.py","asf_sandbox.py","asf_report.py"] {
            fs::copy(Path::new(env!("CARGO_MANIFEST_DIR")).join("../scripts").join(module),
                     studio.join("scripts").join(module)).unwrap();
        }
        let path = studio.join("studio.sqlite3");
        super::super::create_at(&path, "Alpha".into(), "Create calculator".into()).unwrap();
        super::super::create_at(&path, "Beta".into(), "Create calculator".into()).unwrap();
        let broken = GOOD.replacen("return a + b", "return a - b", 1);
        let mut calls = 0;
        let accepted = run_with(&path, &root, "Alpha", Profile::Calculator, |prompt| {
            calls += 1;
            if calls == 1 { Ok(broken.clone()) } else {
                assert!(prompt.contains("Fix the failed functional tests"));
                Ok(format!("```python\n{GOOD}\n```"))
            }
        }).unwrap();
        assert_eq!(accepted.status, "accepted", "{}", accepted.result);
        assert_eq!(calls, 2);
        assert_eq!(accepted.result["attempts"][0]["status"], "failed");
        assert_eq!(accepted.result["attempts"][1]["status"], "accepted");
        let artifact = PathBuf::from(accepted.artifact.unwrap());
        let artifact_before = fs::read(&artifact).unwrap();
        assert!(!artifact.parent().unwrap().parent().unwrap().join("attempt-1/calculator.pyz").exists());
        let rejected = run_with(&path, &root, "Alpha", Profile::Calculator, |_| Ok("import os".into())).unwrap();
        assert_eq!(rejected.status, "failed");
        assert_eq!(rejected.result["attempts"][0]["status"], "rejected");
        assert!(rejected.artifact.is_none());
        assert_eq!(fs::read(artifact).unwrap(), artifact_before);
        let beta = run_with(&path, &root, "Beta", Profile::Calculator, |prompt| {
            assert!(prompt.contains("Verified knowledge:"));
            Ok(GOOD.into())
        }).unwrap();
        assert_eq!(beta.status, "accepted");
        assert_eq!(history(&path, "Beta").unwrap().len(), 1);
        assert_eq!(history(&path, "Alpha").unwrap().len(), 2);
        let connection = db(&path).unwrap();
        connection.execute("INSERT INTO engine_runs(project,profile,status,phase) VALUES ('Alpha','calculator','running','generating')", []).unwrap();
        let guard = lock(&path).unwrap().unwrap();
        assert_eq!(history(&path, "Alpha").unwrap()[0].status, "running");
        assert!(run_with(&path, &root, "Alpha", Profile::Calculator, |_| unreachable!()).is_err());
        drop(guard);
        assert_eq!(history(&path, "Alpha").unwrap()[0].status, "interrupted");
        drop(connection);
        fs::remove_dir_all(root).unwrap();
    }
}
