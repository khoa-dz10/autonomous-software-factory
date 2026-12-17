use rusqlite::{Connection, params};
use serde::Serialize;
use std::path::Path;
use tauri::Manager;
#[derive(Serialize)]
struct Project { name: String, goal: String, stage: i64, stages: Vec<&'static str> }
fn stages() -> Vec<&'static str> { vec!["Discovery","Requirements","UI UX","Architecture","Implementation","Testing","Release"] }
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
fn create_project(store: tauri::State<Store>,name:String,goal:String) -> Result<Project,String> {
 let name=name.trim().to_owned(); if !valid(&name)||goal.chars().count()>2000{return Err("Invalid project".into())} let db=connect(&store.0)?;
 db.execute("INSERT INTO projects(name,goal) VALUES (?1,?2)",params![name,goal]).map_err(|e|e.to_string())?; Ok(Project{name,goal,stage:0,stages:stages()})
}
fn main(){tauri::Builder::default().setup(|app|{let path=std::path::PathBuf::from(r"F:\AppDevelopment\Projects\Studio\studio.sqlite3");connect(&path).map_err(std::io::Error::other)?;app.manage(Store(path));Ok(())}).invoke_handler(tauri::generate_handler![list_projects,create_project]).run(tauri::generate_context!()).expect("Studio runtime error");}
#[cfg(test)] mod tests {use super::*; #[test] fn names(){assert!(valid("Demo_1"));for n in ["../bad","CON","Studio","LPT1",""]{assert!(!valid(n));}} #[test] fn sqlite(){let db=connect(Path::new(":memory:")).unwrap();db.execute("INSERT INTO projects(name,goal) VALUES (?1,?2)",params!["Demo","test"]).unwrap();assert_eq!(db.query_row("SELECT count(*) FROM projects",[],|r|r.get::<_,i64>(0)).unwrap(),1);}}
