mod cloud_transport;
mod cloud_budget;
mod core;
mod engine;
mod workspace;
const DEFAULT_WORKSPACE: &str = r"F:\AppDevelopment";
static WORKSPACE: std::sync::OnceLock<std::path::PathBuf> = std::sync::OnceLock::new();
fn workspace_root() -> std::path::PathBuf { WORKSPACE.get().expect("Workspace initialized").clone() }
#[cfg(test)]
#[test] fn rejects_invalid_workspace() { assert!(workspace::resolve("relative".into()).is_err()); assert!(workspace::resolve(std::env::temp_dir().join("asf-missing-workspace")).is_err()); }
use rusqlite::{Connection, params};
use serde::{Serialize,Deserialize};
use std::path::Path;
use tauri::Manager;
#[derive(Serialize,Deserialize)]
struct Project { name: String, goal: String, stage: i64, stages: Vec<String> }
fn stages() -> Vec<String> { ["Discovery","Requirements","UI UX","Architecture","Implementation","Testing","Release"].iter().map(|s|s.to_string()).collect() }
fn connect(path: &Path) -> Result<Connection,String> {
 let db=Connection::open(path).map_err(|e|e.to_string())?;
 db.execute_batch("CREATE TABLE IF NOT EXISTS projects(name TEXT PRIMARY KEY COLLATE NOCASE, goal TEXT NOT NULL, stage INTEGER NOT NULL DEFAULT 0);").map_err(|e|e.to_string())?; Ok(db)
}
fn valid(name: &str) -> bool { let n=name.to_ascii_lowercase(); !name.is_empty() && name.len()<=64 && name.as_bytes()[0].is_ascii_alphanumeric() && name.bytes().all(|b|b.is_ascii_alphanumeric()||b==b'_'||b==b'-') && !["studio","con","prn","aux","nul"].contains(&n.as_str()) && !(n.len()==4 && (n.starts_with("com")||n.starts_with("lpt")) && matches!(n.as_bytes()[3],b'1'..=b'9')) }
struct Store(std::path::PathBuf);
#[tauri::command]
fn list_projects(store: tauri::State<Store>) -> Result<Vec<Project>,String> {
 list_at(&store.0)
}
fn list_at(path:&Path)->Result<Vec<Project>,String>{
 let db=connect(path)?;
 db.execute_batch("CREATE TABLE IF NOT EXISTS workflow_events(project TEXT COLLATE NOCASE NOT NULL, stage INTEGER NOT NULL, evidence TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(project,stage));").map_err(|e|e.to_string())?;
 let mut stmt=db.prepare("SELECT p.name,p.goal,COALESCE((SELECT MAX(e.stage) FROM workflow_events e WHERE e.project=p.name),0) FROM projects p ORDER BY p.name").map_err(|e|e.to_string())?;
 let rows=stmt.query_map([],|r|Ok(Project{name:r.get(0)?,goal:r.get(1)?,stage:r.get(2)?,stages:stages()})).map_err(|e|e.to_string())?; rows.collect::<Result<Vec<_>,_>>().map_err(|e|e.to_string())
}
#[tauri::command]
fn create_project(store: tauri::State<Store>,name:String,goal:String) -> Result<Project,String> { create_at(&store.0,name,goal) }
fn create_at(path:&Path,name:String,goal:String)->Result<Project,String>{
 let name=name.trim().to_owned(); if !valid(&name)||goal.chars().count()>2000{return Err("Invalid project".into())} let mut db=connect(path)?; let tx=db.transaction().map_err(|e|e.to_string())?;
 tx.execute("INSERT INTO projects(name,goal) VALUES (?1,?2)",params![name,goal]).map_err(|e|if e.sqlite_error_code()==Some(rusqlite::ErrorCode::ConstraintViolation){"Project already exists".to_string()}else{e.to_string()})?;
 let project=Project{name,goal,stage:0,stages:stages()};
 let root=path.parent().and_then(Path::parent).ok_or("Invalid workspace")?.join(&project.name);
 std::fs::create_dir(&root).map_err(|e|e.to_string())?;
 let result=(|| -> Result<(),String>{for folder in ["docs","src","tests","design","release"]{std::fs::create_dir(root.join(folder)).map_err(|e|e.to_string())?;} std::fs::write(root.join("docs/requirements.md"),format!("# {}\n\n{}",project.name,project.goal)).map_err(|e|e.to_string())?; std::fs::write(root.join("studio-project.json"),serde_json::to_vec_pretty(&project).map_err(|e|e.to_string())?).map_err(|e|e.to_string())?; Ok(())})();
 if let Err(e)=result.and_then(|_|tx.commit().map_err(|e|e.to_string())){let cleanup=std::fs::remove_dir_all(&root);return Err(format!("Creation failed: {}; cleanup: {:?}",e,cleanup));} Ok(project)
}
fn migrate(path:&Path)->Result<(),String>{
 let mut db=connect(path)?; let tx=db.transaction().map_err(|e|e.to_string())?;
 let root=path.parent().and_then(Path::parent).ok_or("Invalid workspace")?;
 let base=root.canonicalize().map_err(|e|e.to_string())?;
 for entry in std::fs::read_dir(&base).map_err(|e|e.to_string())?{let entry=entry.map_err(|e|e.to_string())?; let meta=entry.path().join("studio-project.json"); if !meta.is_file(){continue;} let dir=entry.path().canonicalize().map_err(|e|e.to_string())?; let meta=meta.canonicalize().map_err(|e|e.to_string())?; if dir.parent()!=Some(base.as_path()) || meta.parent()!=Some(dir.as_path()){return Err("Legacy metadata outside project".into());} let p:Project=serde_json::from_slice(&std::fs::read(meta).map_err(|e|e.to_string())?).map_err(|e|e.to_string())?; if !valid(&p.name)||entry.file_name().to_string_lossy()!=p.name{return Err("Invalid legacy project".into());} tx.execute("INSERT OR IGNORE INTO projects(name,goal,stage) VALUES (?1,?2,?3)",params![p.name,p.goal,p.stage]).map_err(|e|e.to_string())?; }
 tx.commit().map_err(|e|e.to_string())
}
#[tauri::command] fn core_status() -> core::CoreStatus { core::Core::new(workspace_root()).status() }
#[tauri::command] fn installation_status()->serde_json::Value{
    let root=workspace_root();
    serde_json::json!({"version":env!("CARGO_PKG_VERSION"),"workspace":root,
        "worker_origin":"embedded","python_ready":engine::python_available(),
        "source_self_test_available":core::source_tests_available(&workspace_root())})
}
#[tauri::command] async fn local_infer(prompt:String)->Result<String,String>{tauri::async_runtime::spawn_blocking(move || core::Core::new(workspace_root()).infer(&prompt)).await.map_err(|e|e.to_string())?}
#[tauri::command] async fn cancel_infer(){core::cancel();}
#[tauri::command] fn project_context(name:String)->Result<serde_json::Value,String>{core::Core::new(workspace_root()).project_context(&name)}
#[tauri::command] fn workflow_skills()->Vec<serde_json::Value>{core::Core::new(workspace_root()).workflow_skills()}
#[tauri::command] fn workflow_guidance(phase:String)->Result<String,String>{core::workflow_guidance(&phase).map(str::to_owned)}
#[tauri::command] fn route_task(phase:String,complexity:String,bytes:usize)->Result<serde_json::Value,String>{core::route_task(&phase,&complexity,bytes)}
#[tauri::command] fn cloud_estimate(store:tauri::State<Store>,provider:String,model:String,prompt:String)->Result<serde_json::Value,String>{
    cloud_budget::estimate(&store.0,&provider,&model,&prompt)
}
#[tauri::command] fn cloud_preview(store:tauri::State<Store>,provider:String,model:String,prompt:String,approved:bool)->Result<serde_json::Value,String>{
    cloud_budget::quote(&store.0,&provider,&model,&prompt,approved)
}
#[tauri::command] fn cloud_status(provider:String)->Result<serde_json::Value,String>{core::cloud_status(&provider)}
#[tauri::command]
fn cloud_configure(store:tauri::State<Store>,config:cloud_budget::Config)->Result<cloud_budget::Policy,String>{
    cloud_budget::configure(&store.0,config)
}
#[tauri::command]
fn cloud_budget_state(store:tauri::State<Store>)->Result<serde_json::Value,String>{
    cloud_budget::state(&store.0)
}
#[tauri::command]
async fn cloud_send(store:tauri::State<'_,Store>,quote_id:i64,provider:String,model:String,prompt:String,approved:bool)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    cloud_transport::send_authorized(&path,quote_id,&provider,&model,&prompt,approved).await
}
#[tauri::command]
fn workflow_source(phase:String)->Result<String,String>{core::Core::new(workspace_root()).workflow_source(&phase)}
#[tauri::command]
fn workflow_history(store:tauri::State<Store>,name:String)->Result<serde_json::Value,String>{core::workflow_history(&connect(&store.0)?,&name)}
#[tauri::command]
fn workflow_advance(store:tauri::State<Store>,name:String,expected:i64,approved:bool,evidence:String)->Result<i64,String>{core::persist_advance(&mut connect(&store.0)?,&name,expected,approved,&evidence)}
#[tauri::command]
fn workflow_task(stage:i64)->Result<serde_json::Value,String>{core::workflow_task(stage)}
#[tauri::command]
fn workflow_save_draft(store:tauri::State<Store>,name:String,stage:i64,content:String)->Result<(),String>{core::save_ai_draft(&connect(&store.0)?,&name,stage,&content)}
#[tauri::command]
fn workflow_list_drafts(store:tauri::State<Store>,name:String)->Result<serde_json::Value,String>{core::list_ai_drafts(&connect(&store.0)?,&name)}
#[tauri::command]
async fn studio_self_test(store:tauri::State<'_,Store>,approved:bool)->Result<serde_json::Value,String>{if !approved{return Err("Test approval required".into());}let path=store.0.clone();tauri::async_runtime::spawn_blocking(move||{let mut result=core::run_studio_tests(&workspace_root())?;let id=core::record_studio_test(&connect(&path)?,&result)?;result["evidence_id"]=serde_json::json!(id);Ok(result)}).await.map_err(|e|e.to_string())?}
#[tauri::command]
fn studio_test_history(store:tauri::State<Store>)->Result<serde_json::Value,String>{core::studio_test_history(&connect(&store.0)?)}
#[tauri::command]
async fn engine_run(store:tauri::State<'_,Store>,name:String,profile:Option<String>,report_spec:Option<engine::ReportSpec>)->Result<engine::EngineRun,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::run(&path,&workspace_root(),&name,profile.as_deref().unwrap_or("calculator"),report_spec)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
fn engine_profiles()->serde_json::Value{engine::profiles()}
#[tauri::command]
async fn engine_propose_plan(store:tauri::State<'_,Store>,name:String)->Result<engine::PlanRecord,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::propose_plan(&path,&workspace_root(),&name)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_plan_history(store:tauri::State<'_,Store>,name:String)->Result<Vec<engine::PlanRecord>,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::plan_history(&path,&workspace_root(),&name)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_run_approved(store:tauri::State<'_,Store>,name:String,plan_id:i64,approved:bool)->Result<engine::EngineRun,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::run_approved(&path,&workspace_root(),&name,plan_id,approved)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
fn engine_history(store:tauri::State<Store>,name:String)->Result<Vec<engine::EngineRun>,String>{
    engine::history(&store.0,&name)
}
#[tauri::command]
async fn engine_release(store:tauri::State<'_,Store>,name:String,run_id:i64,action:String)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::release_run(&path,&workspace_root(),&name,run_id,&action)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_release_history(store:tauri::State<'_,Store>,name:String)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::release_history(&path,&workspace_root(),&name)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_release_case_details(store:tauri::State<'_,Store>,name:String,operation_id:i64,case_id:i64)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::release_case_details(&path,&name,operation_id,case_id)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_preview_release(store:tauri::State<'_,Store>,name:String,run_id:i64,input:engine::PreviewInput)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::preview_release(&path,&workspace_root(),&name,run_id,input)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_preview_history(store:tauri::State<'_,Store>,name:String)->Result<Vec<serde_json::Value>,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::preview_history(&path,&workspace_root(),&name)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_save_case(store:tauri::State<'_,Store>,name:String,run_id:i64,draft:engine::CaseDraft)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::save_case(&path,&workspace_root(),&name,run_id,draft)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_replace_case_expectations(store:tauri::State<'_,Store>,name:String,case_id:i64,expectations:engine::CaseExpectations)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::replace_case_expectations(&path,&workspace_root(),&name,case_id,expectations)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_case_enabled(store:tauri::State<'_,Store>,name:String,case_id:i64,enabled:bool)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::set_case_enabled(&path,&workspace_root(),&name,case_id,enabled)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_run_acceptance(store:tauri::State<'_,Store>,name:String,run_id:i64)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::run_suite(&path,&workspace_root(),&name,run_id)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_suite_case_history(
    store: tauri::State<'_, Store>, name: String, case_id: i64,
) -> Result<Vec<serde_json::Value>, String> {
    let path = store.0.clone();
    tauri::async_runtime::spawn_blocking(move ||
        engine::suite_case_history(&path, &name, case_id)
    ).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_suite_case_details(
    store: tauri::State<'_, Store>, name: String, suite_id: i64, case_id: i64,
) -> Result<serde_json::Value, String> {
    let path = store.0.clone();
    tauri::async_runtime::spawn_blocking(move ||
        engine::suite_case_details(&path, &name, suite_id, case_id)
    ).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_compare_case_revisions(
    store: tauri::State<'_, Store>, name: String, case_id: i64, previous_case_id: i64,
) -> Result<serde_json::Value, String> {
    let path = store.0.clone();
    tauri::async_runtime::spawn_blocking(move ||
        engine::compare_case_revisions(&path, &name, case_id, previous_case_id)
    ).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_acceptance_history(store:tauri::State<'_,Store>,name:String)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::acceptance_history(&path,&workspace_root(),&name)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_export_release(store:tauri::State<'_,Store>,name:String,run_id:i64)->Result<serde_json::Value,String>{
    let path=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||engine::export_release(&path,&workspace_root(),&name,run_id)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_verify_handoff(directory:String,expected_sha256:String)->Result<serde_json::Value,String>{
    tauri::async_runtime::spawn_blocking(move||engine::verify_handoff(Path::new(&directory),&expected_sha256)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_save_received_handoff(store:tauri::State<'_,Store>,directory:String,expected_sha256:String)->Result<serde_json::Value,String>{
    let database=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||
        engine::save_received_handoff(&database,&workspace_root(),Path::new(&directory),&expected_sha256)
    ).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_list_received_handoffs(archived:bool)->Result<serde_json::Value,String>{
    tauri::async_runtime::spawn_blocking(move||engine::list_received_handoffs(&workspace_root(),archived))
        .await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_set_handoff_archived(store:tauri::State<'_,Store>,fingerprint:String,archived:bool)->Result<(),String>{
    let database=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||
        engine::set_handoff_archived(&database,&workspace_root(),&fingerprint,archived)
    ).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_compare_stored_handoffs(store:tauri::State<'_,Store>,baseline:engine::StoredHandoff,candidate:engine::StoredHandoff)->Result<serde_json::Value,String>{
    let database=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||
        engine::compare_stored_handoffs(&database,&workspace_root(),baseline,candidate)
    ).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_export_comparison_report(store:tauri::State<'_,Store>,baseline:engine::StoredHandoff,candidate:engine::StoredHandoff)->Result<serde_json::Value,String>{
    let database=store.0.clone();
    tauri::async_runtime::spawn_blocking(move||
        engine::export_comparison_report(&database,&workspace_root(),baseline,candidate)
    ).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_list_comparison_reports()->Result<serde_json::Value,String>{
    tauri::async_runtime::spawn_blocking(move||
        engine::list_comparison_reports(&workspace_root())
    ).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn engine_read_comparison_report(fingerprint:String)->Result<serde_json::Value,String>{
    tauri::async_runtime::spawn_blocking(move||
        engine::read_comparison_report(&workspace_root(),&fingerprint)
    ).await.map_err(|e|e.to_string())?
}
fn main(){
    let cli=workspace::cli_workspace(std::env::args_os().skip(1)).expect("Invalid Studio command line");
    let configured=std::env::var_os("STUDIO_WORKSPACE_ROOT").map(std::path::PathBuf::from);
    tauri::Builder::default().setup(move |app|{
        let root=workspace::select(cli.clone(),configured.clone(),Path::new(DEFAULT_WORKSPACE),&app.path().app_local_data_dir()?)
            .map_err(std::io::Error::other)?;
        let path=root.join("Projects/Studio/studio.sqlite3");
        migrate(&path).map_err(std::io::Error::other)?;
        WORKSPACE.set(root).map_err(|_|std::io::Error::other("Workspace already initialized"))?;
        app.manage(Store(path));Ok(())
    }).invoke_handler(tauri::generate_handler![list_projects,create_project,core_status,installation_status,local_infer,cancel_infer,project_context,workflow_skills,workflow_guidance,route_task,cloud_estimate,cloud_preview,cloud_status,cloud_configure,cloud_budget_state,cloud_send,workflow_source,workflow_history,workflow_advance,workflow_task,workflow_save_draft,workflow_list_drafts,studio_self_test,studio_test_history,engine_run,engine_history,engine_profiles,engine_propose_plan,engine_plan_history,engine_run_approved,engine_release,engine_release_history,engine_release_case_details,engine_export_release,engine_verify_handoff,engine_save_received_handoff,engine_list_received_handoffs,engine_set_handoff_archived,engine_compare_stored_handoffs,engine_export_comparison_report,engine_list_comparison_reports,engine_read_comparison_report,engine_preview_release,engine_preview_history,engine_save_case,engine_replace_case_expectations,engine_case_enabled,engine_run_acceptance,engine_suite_case_history,engine_suite_case_details,engine_compare_case_revisions,engine_acceptance_history]).run(tauri::generate_context!()).expect("Studio runtime error");
}
#[cfg(test)] mod tests {use super::*; #[test] fn sqlite_runtime_includes_required_security_fix() { assert!(rusqlite::version_number() >= 3_054_000, "SQLite runtime {} predates the RUSTSEC-2026-0459 fix", rusqlite::version()); }  #[test] fn names(){assert!(valid("Demo_1"));for n in ["../bad","CON","Studio","LPT1",""]{assert!(!valid(n));}} #[test] fn sqlite(){let db=connect(Path::new(":memory:")).unwrap();db.execute("INSERT INTO projects(name,goal) VALUES (?1,?2)",params!["Demo","test"]).unwrap();assert_eq!(db.query_row("SELECT count(*) FROM projects",[],|r|r.get::<_,i64>(0)).unwrap(),1);}}


#[cfg(test)]
mod integration_tests {
 use super::*;
 #[test] fn lifecycle(){
 let root=std::env::temp_dir().join(format!("studio-test-{}-{}",std::process::id(),std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
 std::fs::create_dir_all(root.join("Studio")).unwrap();
 let path=root.join("Studio/studio.sqlite3");
 assert!(create_at(&path,"../bad".into(),"test".into()).is_err());
 let p=create_at(&path,"Demo".into(),"Vietnamese goal".into()).unwrap(); assert_eq!(p.name,"Demo");
 for folder in ["docs","src","tests","design","release"]{assert!(root.join("Demo").join(folder).is_dir());}
 assert!(root.join("Demo/studio-project.json").is_file());
 assert!(create_at(&path,"demo".into(),"duplicate".into()).is_err());
 std::fs::create_dir(root.join("Existing")).unwrap(); assert!(create_at(&path,"Existing".into(),"collision".into()).is_err());
 {let db=connect(&path).unwrap();assert_eq!(db.query_row("SELECT count(*) FROM projects",[],|r|r.get::<_,i64>(0)).unwrap(),1);}
 std::fs::create_dir(root.join("Legacy")).unwrap(); let legacy=Project{name:"Legacy".into(),goal:"old".into(),stage:2,stages:stages()}; std::fs::write(root.join("Legacy/studio-project.json"),serde_json::to_vec(&legacy).unwrap()).unwrap();
 migrate(&path).unwrap();migrate(&path).unwrap();
 {let db=connect(&path).unwrap();assert_eq!(db.query_row("SELECT count(*) FROM projects",[],|r|r.get::<_,i64>(0)).unwrap(),2);assert_eq!(db.query_row("SELECT stage FROM projects WHERE name='Legacy'",[],|r|r.get::<_,i64>(0)).unwrap(),2);}
 std::fs::remove_dir_all(root).unwrap();
 }
}
















#[cfg(test)]
#[test] fn list_stage_survives_restart(){
 let root=std::env::temp_dir().join(format!("studio-ui-{}-{}",std::process::id(),std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
 std::fs::create_dir_all(&root).unwrap(); let path=root.join("studio.sqlite3");
 {let mut db=connect(&path).unwrap();db.execute_batch("INSERT INTO projects(name,goal) VALUES('Alpha','test'),('Beta','test');").unwrap();assert_eq!(list_at(&path).unwrap()[0].stage,0);core::persist_advance(&mut db,"alpha",0,true,"approved").unwrap();assert_eq!(list_at(&path).unwrap()[0].stage,1);}
 {let db=connect(&path).unwrap();let list=list_at(&path).unwrap();assert_eq!(list[0].stage,core::workflow_history(&db,"Alpha").unwrap()["stage"].as_i64().unwrap());assert_eq!(list[0].stage,1);assert_eq!(list[1].stage,0);}
 std::fs::remove_dir_all(root).unwrap();
}
