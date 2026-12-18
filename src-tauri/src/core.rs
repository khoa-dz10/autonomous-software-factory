use std::path::{Path, PathBuf};
use serde::Serialize;
#[derive(Serialize)]
pub struct CoreStatus { pub model_ready: bool, pub engine_ready: bool, pub skills_ready: bool }
pub struct Core { root: PathBuf }
impl Core {
 pub fn new(root: impl Into<PathBuf>) -> Self { Self { root: root.into() } }
 pub fn model(&self) -> PathBuf { self.root.join("Models/qwen2.5-coder-1.5b-instruct-q4_k_m.gguf") }
 pub fn engine(&self) -> PathBuf { self.root.join("Tools/llama.cpp/llama-cli.exe") }
 pub fn status(&self) -> CoreStatus { CoreStatus { model_ready: self.model().is_file(), engine_ready: self.engine().is_file(), skills_ready: self.root.join("Skills/superpowers").is_dir() } }
 pub fn project(&self, name: &str) -> Result<PathBuf,String> { if !super::valid(name) { return Err("Invalid project".into()); } let base=self.root.join("Projects").canonicalize().map_err(|e|e.to_string())?; let path=base.join(name).canonicalize().map_err(|e|e.to_string())?; if path.parent()!=Some(base.as_path()) || !path.join("studio-project.json").is_file() {return Err("Project outside workspace or missing metadata".into());} Ok(path) }
}
#[cfg(test)] mod tests { use super::*; #[test] fn paths(){let c=Core::new(Path::new("workspace")); assert!(c.model().ends_with("qwen2.5-coder-1.5b-instruct-q4_k_m.gguf")); assert!(c.project("../bad").is_err());} }
static INFERENCE: std::sync::Mutex<()> = std::sync::Mutex::new(());
impl Core {
 pub fn infer(&self, prompt: &str) -> Result<String,String> {
  if prompt.trim().is_empty() || prompt.len()>3000 {return Err("Invalid prompt length".into());}
  let _guard=INFERENCE.try_lock().map_err(|_|"Local model is busy")?;
  if !self.model().is_file() || !self.engine().is_file(){return Err("Local model unavailable".into());}
  let output=std::process::Command::new(self.engine()).arg("-m").arg(self.model()).args(["-t","2","-c","2048","-n","512","-st","--simple-io","--no-display-prompt","-p",prompt]).stdin(std::process::Stdio::null()).output().map_err(|e|e.to_string())?;
  if !output.status.success(){return Err(format!("Local inference failed: {}",output.status));}
  Ok(String::from_utf8_lossy(&output.stdout).into_owned())
 }
}
