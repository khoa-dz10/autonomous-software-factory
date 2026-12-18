mod cloud_transport;
mod core;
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
 let db=connect(&store.0)?; let mut stmt=db.prepare("SELECT name,goal,stage FROM projects ORDER BY name").map_err(|e|e.to_string())?;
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
 for entry in std::fs::read_dir(root).map_err(|e|e.to_string())?{let entry=entry.map_err(|e|e.to_string())?; let meta=entry.path().join("studio-project.json"); if !meta.is_file(){continue;} let p:Project=serde_json::from_slice(&std::fs::read(meta).map_err(|e|e.to_string())?).map_err(|e|e.to_string())?; if !valid(&p.name)||entry.file_name().to_string_lossy()!=p.name{return Err("Invalid legacy project".into());} tx.execute("INSERT OR IGNORE INTO projects(name,goal,stage) VALUES (?1,?2,?3)",params![p.name,p.goal,p.stage]).map_err(|e|e.to_string())?; }
 tx.commit().map_err(|e|e.to_string())
}
#[tauri::command] fn core_status() -> core::CoreStatus { core::Core::new(r"F:\AppDevelopment").status() }
#[tauri::command] async fn local_infer(prompt:String)->Result<String,String>{tauri::async_runtime::spawn_blocking(move || core::Core::new(r"F:\AppDevelopment").infer(&prompt)).await.map_err(|e|e.to_string())?}
#[tauri::command] async fn cancel_infer(){core::cancel();}
#[tauri::command] fn project_context(name:String)->Result<serde_json::Value,String>{core::Core::new(r"F:\AppDevelopment").project_context(&name)}
#[tauri::command] fn workflow_skills()->Vec<serde_json::Value>{core::Core::new(r"F:\AppDevelopment").workflow_skills()}
#[tauri::command] fn workflow_guidance(phase:String)->Result<String,String>{core::workflow_guidance(&phase).map(str::to_owned)}
#[tauri::command] fn route_task(phase:String,complexity:String,bytes:usize)->Result<serde_json::Value,String>{core::route_task(&phase,&complexity,bytes)}
#[tauri::command] fn cloud_preview(model:String,prompt:String,approved:bool,used:u64,cap:u64)->Result<serde_json::Value,String>{core::cloud_preview(&model,&prompt,approved,used,cap)}
#[tauri::command] fn cloud_status(provider:String)->Result<serde_json::Value,String>{core::cloud_status(&provider)}
#[tauri::command]
fn cloud_session_usage()->Result<u64,String>{cloud_transport::session_usage()}
#[tauri::command]
async fn cloud_send(provider:String,model:String,prompt:String,approved:bool,cap:u64)->Result<serde_json::Value,String>{if std::env::var("STUDIO_ENABLE_CLOUD").ok().as_deref()!=Some("1"){return Err("Cloud network disabled by configuration".into());}cloud_transport::send_session(&provider,&model,&prompt,approved,cap).await}
#[tauri::command]
fn workflow_source(phase:String)->Result<String,String>{core::Core::new(r"F:\AppDevelopment").workflow_source(&phase)}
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
async fn studio_self_test(store:tauri::State<'_,Store>,approved:bool)->Result<serde_json::Value,String>{if !approved{return Err("Test approval required".into());}let path=store.0.clone();tauri::async_runtime::spawn_blocking(move||{let mut result=core::run_studio_tests(std::path::Path::new(r"F:\AppDevelopment"))?;let id=core::record_studio_test(&connect(&path)?,&result)?;result["evidence_id"]=serde_json::json!(id);Ok(result)}).await.map_err(|e|e.to_string())?}
#[tauri::command]
fn studio_test_history(store:tauri::State<Store>)->Result<serde_json::Value,String>{core::studio_test_history(&connect(&store.0)?)}
fn main(){tauri::Builder::default().setup(|app|{let path=std::path::PathBuf::from(r"F:\AppDevelopment\Projects\Studio\studio.sqlite3");migrate(&path).map_err(std::io::Error::other)?;app.manage(Store(path));Ok(())}).invoke_handler(tauri::generate_handler![list_projects,create_project,core_status,local_infer,cancel_infer,project_context,workflow_skills,workflow_guidance,route_task,cloud_preview,cloud_status,cloud_session_usage,cloud_send,workflow_source,workflow_history,workflow_advance,workflow_task,workflow_save_draft,workflow_list_drafts,studio_self_test,studio_test_history]).run(tauri::generate_context!()).expect("Studio runtime error");}
#[cfg(test)] mod tests {use super::*; #[test] fn names(){assert!(valid("Demo_1"));for n in ["../bad","CON","Studio","LPT1",""]{assert!(!valid(n));}} #[test] fn sqlite(){let db=connect(Path::new(":memory:")).unwrap();db.execute("INSERT INTO projects(name,goal) VALUES (?1,?2)",params!["Demo","test"]).unwrap();assert_eq!(db.query_row("SELECT count(*) FROM projects",[],|r|r.get::<_,i64>(0)).unwrap(),1);}}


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















