#[cfg(windows)]
#[path="process_job.rs"]
pub(crate) mod process_job;
use std::path::PathBuf;
use serde::Serialize;
#[derive(Serialize)]
pub struct CoreStatus { pub model_ready: bool, pub engine_ready: bool, pub skills_ready: bool }
pub struct Core { root: PathBuf }
impl Core {
 pub fn new(root: impl Into<PathBuf>) -> Self { Self { root: root.into() } }
 pub fn model(&self) -> PathBuf { self.root.join("Models/qwen2.5-coder-1.5b-instruct-q4_k_m.gguf") }
 pub fn engine(&self) -> PathBuf { self.root.join("Tools/llama.cpp/llama-cli.exe") }
 fn contained_directory(&self,relative:&str)->Result<PathBuf,String>{
  let root=self.root.canonicalize().map_err(|e|e.to_string())?;
  let directory=root.join(relative).canonicalize().map_err(|e|e.to_string())?;
  if !directory.starts_with(&root)||!directory.is_dir(){return Err("Directory outside workspace".into());}
  Ok(directory)
 }
 fn contained_file(&self,path:PathBuf)->Result<PathBuf,String>{
  let root=self.root.canonicalize().map_err(|e|e.to_string())?;
  let file=path.canonicalize().map_err(|e|e.to_string())?;
  if !file.starts_with(&root)||!file.is_file(){return Err("File outside workspace".into());}
  Ok(file)
 }
 pub fn status(&self) -> CoreStatus { CoreStatus { model_ready: self.model().is_file(), engine_ready: self.engine().is_file(), skills_ready: self.root.join("Skills/superpowers").is_dir() } }
 pub fn project(&self, name: &str) -> Result<PathBuf,String> { if !super::valid(name) { return Err("Invalid project".into()); } let base=self.contained_directory("Projects")?; let path=base.join(name).canonicalize().map_err(|e|e.to_string())?; if path.parent()!=Some(base.as_path()) || !path.join("studio-project.json").is_file() {return Err("Project outside workspace or missing metadata".into());} Ok(path) }
}
#[cfg(test)] mod tests { use super::*; #[test] fn paths(){let c=Core::new(std::path::Path::new("workspace")); assert!(c.model().ends_with("qwen2.5-coder-1.5b-instruct-q4_k_m.gguf")); assert!(c.project("../bad").is_err());} }
pub fn strip_child_secrets(cmd:&mut std::process::Command){
 for name in ["STUDIO_OPENAI_API_KEY","STUDIO_OPENROUTER_API_KEY","OPENAI_API_KEY","OPENROUTER_API_KEY","ANTHROPIC_API_KEY","GEMINI_API_KEY","GOOGLE_API_KEY"] {cmd.env_remove(name);}
 for (name, _) in std::env::vars_os() {
  let upper=name.to_string_lossy().to_ascii_uppercase();
  if ["API_KEY","APIKEY","TOKEN","SECRET","PASSWORD","CREDENTIAL"].iter().any(|marker|upper.contains(marker)){cmd.env_remove(name);}
 }
}
#[cfg(test)] mod sec_child_tests {use super::*; #[test] fn removes_known_keys(){let mut cmd=std::process::Command::new("unused");strip_child_secrets(&mut cmd);assert!(cmd.get_envs().filter(|(_,v)|v.is_none()).count()>=7);}}
const MAX_WORKER_OUTPUT: usize = 262144;
// Drain the pipe even after the limit to avoid blocking the child, while bounding
// the retained bytes. The enclosing job and timeout control the worker lifetime.
pub(crate) fn read_bounded(mut input: impl std::io::Read) -> std::io::Result<Vec<u8>> {
 let mut output=Vec::new();
 let mut buffer=[0u8;8192];
 let mut overflow=false;
 loop {
  let count=input.read(&mut buffer)?;
  if count==0 {break;}
  if count<=MAX_WORKER_OUTPUT-output.len()&&!overflow {
   output.extend_from_slice(&buffer[..count]);
  } else {overflow=true;}
 }
 if overflow {return Err(std::io::Error::other("Worker output exceeds limit"));}
 Ok(output)
}
static CANCEL: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
pub fn cancel(){CANCEL.store(true,std::sync::atomic::Ordering::SeqCst);}
static INFERENCE: std::sync::Mutex<()> = std::sync::Mutex::new(());
impl Core {
 pub fn infer(&self, prompt: &str) -> Result<String,String> {
  self.infer_with(prompt,None,None)
 }
 pub fn infer_code(&self, prompt: &str) -> Result<String,String> {
  self.infer_with(prompt,Some("0.2"),None)
 }
 pub(crate) fn infer_plan(&self,prompt:&str,grammar:&str)->Result<String,String>{
  self.infer_with(prompt,Some("0.0"),Some(grammar))
 }
 fn infer_with(&self,prompt:&str,temperature:Option<&str>,grammar:Option<&str>)->Result<String,String>{
  if prompt.trim().is_empty() || prompt.len()>3000 {return Err("Invalid prompt length".into());}
  let _guard=INFERENCE.try_lock().map_err(|_|"Local model is busy")?;
  if !self.model().is_file() || !self.engine().is_file(){return Err("Local model unavailable".into());}
  let engine=self.contained_file(self.engine())?;
  let model=self.contained_file(self.model())?;
  CANCEL.store(false,std::sync::atomic::Ordering::SeqCst);
  let job=process_job::ProcessJob::new(3 * 1024 * 1024 * 1024).map_err(|e|e.to_string())?;
  let mut command=std::process::Command::new(engine); strip_child_secrets(&mut command);
  command.arg("-m").arg(model).args(["-t","2","-c","2048","-n",if grammar.is_some(){"128"}else{"512"},"-st","--simple-io","--no-display-prompt"]);
  if let Some(value)=temperature{command.args(["--temp",value]);}
  if let Some(value)=grammar{command.args(["--grammar",value]);}
  let mut child=command.args(["-p",prompt]).stdin(std::process::Stdio::null()).stdout(std::process::Stdio::piped()).stderr(std::process::Stdio::null()).spawn().map_err(|e|e.to_string())?;
  job.attach(&mut child).map_err(|e|e.to_string())?;
  let stdout=child.stdout.take().ok_or("Missing stdout")?;
  let reader=std::thread::spawn(move || read_bounded(stdout));
  let start=std::time::Instant::now();
  let status=loop {if CANCEL.load(std::sync::atomic::Ordering::SeqCst)||start.elapsed()>std::time::Duration::from_secs(120){drop(job);let _=child.wait();let _=reader.join();return Err("Inference cancelled or timed out".into());} match child.try_wait(){Ok(Some(status))=>break status,Ok(None)=>std::thread::sleep(std::time::Duration::from_millis(100)),Err(e)=>{drop(job);let _=child.wait();let _=reader.join();return Err(e.to_string());}}};
  let peak=job.peak_memory().map_err(|e|e.to_string())?;
  eprintln!("ASF_INFERENCE_PEAK_JOB_BYTES={peak}");
  drop(job);
  let bytes=reader.join().map_err(|_|"Output reader failed")?.map_err(|e|e.to_string())?;
  if !status.success(){return Err(format!("Local inference failed: {}",status));}
  clean_output(&String::from_utf8_lossy(&bytes),prompt)
 }
}

fn clean_output(raw:&str,prompt:&str)->Result<String,String>{
 let normalized=strip_ansi(raw).replace("\r\n","\n");
 let prompt=prompt.replace("\r\n","\n");
 let expanded=prompt.replace("\\n","\n");
 let mut starts=Vec::new();
 for display in [&prompt,&expanded] {
  let mut markers=vec![format!("> {}\n",display)];
  // llama.cpp b13435 displays at most 500 bytes of the prompt.
  if display.len()>500 {
   if let Some(prefix)=display.get(..500) { markers.push(format!("> {} ... (truncated)\n",prefix)); }
  }
  for marker in markers {
   for (pos,_) in normalized.match_indices(&marker) {
    if pos==0 || normalized.as_bytes()[pos-1]==b'\n' { starts.push(pos+marker.len()); }
   }
  }
 }
 starts.sort_unstable(); starts.dedup();
 if starts.len()!=1 {return Err("Unexpected engine output".into());}
 let body=&normalized[starts[0]..];
 let mut footers=body.match_indices("\n[ Prompt:");
 let (end,_)=footers.next().ok_or("Missing engine completion marker")?;
 if footers.next().is_some(){return Err("Ambiguous engine completion marker".into());}
 let (footer,tail)=body[end+1..].split_once('\n').ok_or("Invalid engine completion marker")?;
 if !footer.ends_with(" ]") || !footer.contains(" t/s") || tail.trim()!="Exiting..." {return Err("Invalid engine completion marker".into());}
 let answer=body[..end].trim();
 if answer.is_empty(){return Err("Empty model response".into());}
 if answer.lines().any(|line|line.starts_with("> ") || line.ends_with("... (truncated)")) || answer.contains(&prompt) && prompt.len()>500 || answer.contains(&expanded) && expanded.len()>500 {return Err("Ambiguous engine response".into());}
 Ok(answer.to_owned())
}
#[cfg(test)] mod output_tests {
 use super::*;
 fn frame(display:&str,answer:&str)->String{format!("Loading model...\r\n> {}\n{}\n\n[ Prompt: 1 t/s ]\nExiting...",display,answer)}
 #[test] fn clean(){assert_eq!(clean_output(&frame("test","hello"),"test").unwrap(),"hello");}
 #[test] fn truncated(){let p="x".repeat(600);let d=format!("{} ... (truncated)",&p[..500]);assert_eq!(clean_output(&frame(&d,"hello"),&p).unwrap(),"hello");}
 #[test] fn escaped_newlines(){let p=format!("{}\\n{}","a".repeat(300),"b".repeat(300));let d=p.replace("\\n","\n");let short=format!("{} ... (truncated)",&d[..500]);assert_eq!(clean_output(&frame(&short,"hello"),&p).unwrap(),"hello");assert_eq!(clean_output(&frame(&d,"hello"),&p).unwrap(),"hello");}
 #[test] fn malformed(){for s in ["bad","> test\nhello","> test\nhello\n[ Prompt: fake ]\nExiting...","> test\nhello\n[ Prompt: 1 t/s ]\nextra"]{assert!(clean_output(s,"test").is_err());}assert!(clean_output(&frame("test",""),"test").is_err());}
 #[test] fn contamination(){assert!(clean_output(&frame("test","> test\nhello"),"test").is_err());assert!(clean_output(&frame("test","hello\n[ Prompt: 1 t/s ]\nmore"),"test").is_err());let p="x".repeat(600);assert!(clean_output(&frame("x ... (truncated)","hello"),&p).is_err());}
 #[test] #[ignore = "requires installed local model and explicit QA prompt"] fn real_qa_prompt(){
  let root=std::env::var("ASF_AI_TEST_ROOT").expect("test root");
  let path=std::env::var("ASF_AI_TEST_PROMPT").expect("test prompt");
  let prompt=std::fs::read_to_string(path).unwrap();
  let answer=Core::new(root).infer(prompt.trim()).expect("real Core inference");
  println!("REAL_CORE_OUTPUT:\n{}",answer);
  assert!(answer.contains("return a + b"));
  assert!(!answer.contains("... (truncated)"));
 }
}


fn strip_ansi(raw:&str)->String { let mut out=String::new(); let mut chars=raw.chars().peekable(); while let Some(c)=chars.next(){if c=='\u{1b}' && chars.peek()==Some(&'['){chars.next();for x in chars.by_ref(){if ('@'..='~').contains(&x){break;}}}else{out.push(c);}}out }
#[cfg(test)] mod ansi_tests {use super::*; #[test] fn colors(){assert_eq!(strip_ansi("\u{1b}[0mhello\u{1b}[35m"),"hello");}}

impl Core {
 pub fn project_context(&self,name:&str)->Result<serde_json::Value,String>{
  let root=self.project(name)?;
  let file=root.join("studio-project.json");
  let canonical=file.canonicalize().map_err(|e|e.to_string())?;
  if canonical.parent()!=Some(root.as_path()){return Err("Metadata outside project".into());}
  use std::io::Read;
  let mut bytes=Vec::new(); std::fs::File::open(canonical).map_err(|e|e.to_string())?.take(65537).read_to_end(&mut bytes).map_err(|e|e.to_string())?;
  if bytes.len()>65536{return Err("Metadata too large".into());}
  let v:serde_json::Value=serde_json::from_slice(&bytes).map_err(|e|e.to_string())?;
  if v.get("name").and_then(|x|x.as_str())!=Some(name){return Err("Project name mismatch".into());}
  Ok(serde_json::json!({"name":name,"goal":v.get("goal"),"stage":v.get("stage"),"stages":v.get("stages")}))
 }
}
#[cfg(test)] mod adapter_tests {use super::*; #[test] fn isolated_context(){let base=std::env::temp_dir().join(format!("studio-adapter-{}",std::process::id())); let projects=base.join("Projects"); let a=projects.join("Alpha");let b=projects.join("Beta");std::fs::create_dir_all(&a).unwrap();std::fs::create_dir_all(&b).unwrap();std::fs::write(a.join("studio-project.json"),r#"{"name":"Alpha","goal":"alpha only","stage":0,"secret":"hidden"}"#).unwrap();std::fs::write(b.join("studio-project.json"),r#"{"name":"Beta","goal":"beta only","stage":1}"#).unwrap();let c=Core::new(&base);let v=c.project_context("Alpha").unwrap();assert_eq!(v["goal"],"alpha only");assert!(v.get("secret").is_none());assert_eq!(c.project_context("Beta").unwrap()["goal"],"beta only");assert!(c.project_context("../Beta").is_err());assert!(c.project_context("Missing").is_err());std::fs::write(a.join("studio-project.json"),vec![b'x';65537]).unwrap();assert!(c.project_context("Alpha").is_err());std::fs::write(a.join("studio-project.json"),r#"{"name":"Beta"}"#).unwrap();assert!(c.project_context("Alpha").is_err());std::fs::remove_dir_all(base).unwrap();}}

const WORKFLOW_SKILLS:[(&str,&str);7]=[("design","brainstorming"),("plan","writing-plans"),("implement","executing-plans"),("test","test-driven-development"),("debug","systematic-debugging"),("review","requesting-code-review"),("verify","verification-before-completion")];
impl Core {pub fn workflow_skills(&self)->Vec<serde_json::Value>{WORKFLOW_SKILLS.iter().map(|(phase,skill)|serde_json::json!({"phase":phase,"skill":skill,"available":self.root.join("Skills/superpowers/skills").join(skill).join("SKILL.md").is_file()})).collect()}}
#[cfg(test)] mod workflow_tests {use super::*; #[test] fn registry(){let c=Core::new("nonexistent-workspace");let s=c.workflow_skills();assert_eq!(s.len(),7);assert_eq!(s[0]["skill"],"brainstorming");assert_eq!(s[0]["available"],false);}}

pub fn workflow_guidance(phase:&str)->Result<&'static str,String>{match phase {"design"=>Ok("Clarify requirements and constraints. Compare approaches. Request design approval before implementation."),"plan"=>Ok("Break approved design into small tasks with files, tests and acceptance criteria."),"implement"=>Ok("Follow the approved plan in small steps. Report blockers and verify each step."),"test"=>Ok("Define failing tests first, implement minimal changes, then refactor and rerun tests."),"debug"=>Ok("Reproduce the failure, gather evidence, identify root cause, test one hypothesis at a time."),"review"=>Ok("Review correctness, security, regressions and missing tests. Prioritize findings."),"verify"=>Ok("Run fresh verification. Report actual evidence and unresolved failures. Do not claim unverified completion."),_=>Err("Unknown workflow phase".into())}}
#[cfg(test)] mod guidance_tests {use super::*; #[test] fn phases(){for (phase,_) in WORKFLOW_SKILLS{assert!(!workflow_guidance(phase).unwrap().is_empty());}assert!(workflow_guidance("../bad").is_err());}}

pub fn route_task(phase:&str,complexity:&str,bytes:usize)->Result<serde_json::Value,String>{if !["simple","complex"].contains(&complexity){return Err("Invalid complexity".into());}if !phase.is_empty(){workflow_guidance(phase)?;}let cloud=complexity=="complex"||bytes>3000||["design","plan","review","verify"].contains(&phase);Ok(serde_json::json!({"recommended":if cloud{"cloud"}else{"local"},"reason":if cloud{"Requires stronger reasoning or larger context"}else{"Bounded task suitable for local model"},"automatic_upload":false}))}
#[cfg(test)] mod routing_tests {use super::*;#[test] fn routes(){assert_eq!(route_task("","simple",100).unwrap()["recommended"],"local");assert_eq!(route_task("plan","simple",100).unwrap()["recommended"],"cloud");assert_eq!(route_task("debug","complex",100).unwrap()["recommended"],"cloud");assert_eq!(route_task("","simple",3001).unwrap()["recommended"],"cloud");assert!(route_task("bad","simple",1).is_err());}}

pub fn cloud_request(model:&str,prompt:&str,approved:bool)->Result<serde_json::Value,String>{if !approved{return Err("Explicit cloud approval required".into());}if model.is_empty()||model.len()>128||!model.bytes().all(|b|b.is_ascii_alphanumeric()||b"-_/.:".contains(&b)){return Err("Invalid model identifier".into());}if prompt.trim().is_empty()||prompt.len()>24000{return Err("Invalid cloud prompt size".into());}Ok(serde_json::json!({"model":model,"messages":[{"role":"user","content":prompt}],"max_tokens":512,"stream":false}))}
#[cfg(test)] mod cloud_tests {use super::*;#[test] fn approval_and_limits(){assert!(cloud_request("provider/model","task",false).is_err());assert!(cloud_request("provider/model",&"a".repeat(24001),true).is_err());assert!(cloud_request("bad model","task",true).is_err());let r=cloud_request("provider/model","task",true).unwrap();assert_eq!(r["max_tokens"],512);assert_eq!(r["messages"][0]["content"],"task");}}

pub fn cloud_response(value:&serde_json::Value)->Result<serde_json::Value,String>{let content=value.pointer("/choices/0/message/content").and_then(|v|v.as_str()).filter(|s|!s.trim().is_empty()).ok_or("Cloud response missing content")?;if content.len()>65536{return Err("Cloud response too large".into());}let usage=value.get("usage");Ok(serde_json::json!({"content":content,"prompt_tokens":usage.and_then(|v|v.get("prompt_tokens")).and_then(|v|v.as_u64()),"completion_tokens":usage.and_then(|v|v.get("completion_tokens")).and_then(|v|v.as_u64()),"total_tokens":usage.and_then(|v|v.get("total_tokens")).and_then(|v|v.as_u64())}))}
#[cfg(test)] mod response_tests {use super::*;#[test] fn parse(){let v=serde_json::json!({"choices":[{"message":{"content":"OK"}}],"usage":{"prompt_tokens":12,"completion_tokens":2,"total_tokens":14}});let r=cloud_response(&v).unwrap();assert_eq!(r["total_tokens"],14);assert_eq!(r["content"],"OK");assert!(cloud_response(&serde_json::json!({"error":{"message":"denied"}})).is_err());assert!(cloud_response(&serde_json::json!({"choices":[{"message":{"content":"OK"}}]})).unwrap()["total_tokens"].is_null());}}

pub fn cloud_budget(used:u64,input_limit:u64,output_limit:u64,cap:u64)->Result<u64,String>{let reserved=used.checked_add(input_limit).and_then(|n|n.checked_add(output_limit)).ok_or("Token budget overflow")?;if reserved>cap{return Err("Session token budget exceeded".into());}Ok(reserved)}
#[cfg(test)] mod budget_tests {use super::*;#[test] fn limits(){assert_eq!(cloud_budget(100,200,512,1000).unwrap(),812);assert!(cloud_budget(900,200,512,1000).is_err());assert!(cloud_budget(u64::MAX,1,512,u64::MAX).is_err());assert_eq!(cloud_budget(0,488,512,1000).unwrap(),1000);}}

pub fn cloud_preview(model:&str,prompt:&str,approved:bool,used:u64,cap:u64)->Result<serde_json::Value,String>{let payload=cloud_request(model,prompt,approved)?;let estimate=(prompt.len() as u64).checked_add(128).ok_or("Input overflow")?;let reserved=cloud_budget(used,estimate,512,cap)?;Ok(serde_json::json!({"model":payload["model"],"input_byte_based_estimate":estimate,"output_limit":512,"reserved_total":reserved,"network_enabled":false}))}
#[cfg(test)] mod preview_tests {use super::*;#[test] fn offline_preview(){let p=cloud_preview("provider/model","hello",true,0,1000).unwrap();assert_eq!(p["reserved_total"],645);assert_eq!(p["network_enabled"],false);assert!(cloud_preview("provider/model","hello",false,0,1000).is_err());assert!(cloud_preview("provider/model","hello",true,900,1000).is_err());}}

pub fn cloud_key_name(provider:&str)->Result<&'static str,String>{match provider{"openai"=>Ok("STUDIO_OPENAI_API_KEY"),"openrouter"=>Ok("STUDIO_OPENROUTER_API_KEY"),_=>Err("Unsupported cloud provider".into())}} pub fn cloud_key_ready(provider:&str)->bool{cloud_key_name(provider).ok().and_then(|name|std::env::var(name).ok()).map(|s|!s.trim().is_empty()).unwrap_or(false)}
pub fn cloud_endpoint(provider:&str)->Result<&'static str,String>{match provider{"openai"=>Ok("https://api.openai.com/v1/chat/completions"),"openrouter"=>Ok("https://openrouter.ai/api/v1/chat/completions"),_=>Err("Unsupported cloud provider".into())}}
#[cfg(test)] mod provider_tests {use super::*;#[test] fn allowlist(){assert_eq!(cloud_endpoint("openai").unwrap(),"https://api.openai.com/v1/chat/completions");assert!(cloud_endpoint("https://example.com").is_err());assert!(cloud_endpoint("openrouter").is_ok());}}

pub fn cloud_status(provider:&str)->Result<serde_json::Value,String>{let endpoint=cloud_endpoint(provider)?;Ok(serde_json::json!({"provider":provider,"endpoint":endpoint,"key_configured":cloud_key_ready(provider),"network_enabled":std::env::var("STUDIO_ENABLE_CLOUD").ok().as_deref()==Some("1")}))}
#[cfg(test)] mod status_tests {use super::*;#[test] fn status(){let s=cloud_status("openai").unwrap();assert_eq!(s["network_enabled"],false);assert!(s["key_configured"].is_boolean());assert!(s.get("key").is_none());assert!(cloud_status("invalid").is_err());}}

#[cfg(test)] mod key_tests {use super::*;#[test] fn isolated_names(){assert_eq!(cloud_key_name("openai").unwrap(),"STUDIO_OPENAI_API_KEY");assert_eq!(cloud_key_name("openrouter").unwrap(),"STUDIO_OPENROUTER_API_KEY");assert!(cloud_key_name("other").is_err());}}

impl Core {
 pub fn workflow_source(&self,phase:&str)->Result<String,String>{
  use std::io::Read;
  let skill=WORKFLOW_SKILLS.iter().find(|(p,_)|*p==phase).map(|(_,s)|*s).ok_or("Unknown workflow phase")?;
  let base=self.contained_directory("Skills/superpowers/skills")?;
  let path=base.join(skill).join("SKILL.md").canonicalize().map_err(|_|"Skill unavailable")?;
  if !path.starts_with(&base){return Err("Skill path outside registry".into());}
  let mut bytes=Vec::new();std::fs::File::open(path).map_err(|_|"Skill read failed")?.take(32769).read_to_end(&mut bytes).map_err(|_|"Skill read failed")?;
  if bytes.len()>32768{return Err("Skill exceeds size limit".into());}
  String::from_utf8(bytes).map_err(|_|"Invalid skill encoding".into())
 }
}
#[cfg(test)] mod source_tests {use super::*;#[test] fn rejects_unknown(){let c=Core::new("nonexistent-workspace");assert!(c.workflow_source("../bad").is_err());assert!(c.workflow_source("design").is_err());}}
#[derive(Debug,PartialEq,Eq)]
pub enum WorkflowStage {Design,Plan,Implement,Test,Review,Verify,Done}
impl WorkflowStage {
 pub fn advance(self,approved:bool,evidence:&str)->Result<Self,String>{
  if !approved || evidence.trim().is_empty() || evidence.len()>8192{return Err("Approval and bounded evidence required".into());}
  match self {Self::Design=>Ok(Self::Plan),Self::Plan=>Ok(Self::Implement),Self::Implement=>Ok(Self::Test),Self::Test=>Ok(Self::Review),Self::Review=>Ok(Self::Verify),Self::Verify=>Ok(Self::Done),Self::Done=>Err("Workflow already complete".into())}
 }
}
#[cfg(test)] mod executor_tests {use super::*;#[test] fn gates(){assert!(WorkflowStage::Design.advance(false,"design").is_err());assert!(WorkflowStage::Plan.advance(true,"").is_err());let mut s=WorkflowStage::Design;for _ in 0..6{s=s.advance(true,"QA evidence").unwrap();}assert_eq!(s,WorkflowStage::Done);assert!(s.advance(true,"extra").is_err());}}
impl WorkflowStage {
 fn index(&self)->i64 {match self{Self::Design=>0,Self::Plan=>1,Self::Implement=>2,Self::Test=>3,Self::Review=>4,Self::Verify=>5,Self::Done=>6}}
 fn from_index(n:i64)->Result<Self,String>{match n{0=>Ok(Self::Design),1=>Ok(Self::Plan),2=>Ok(Self::Implement),3=>Ok(Self::Test),4=>Ok(Self::Review),5=>Ok(Self::Verify),6=>Ok(Self::Done),_=>Err("Invalid stored workflow state".into())}}
}
pub fn persist_advance(db:&mut rusqlite::Connection,name:&str,expected:i64,approved:bool,evidence:&str)->Result<i64,String>{
 use rusqlite::{params,OptionalExtension};
 let tx=db.transaction().map_err(|e|e.to_string())?;
 tx.execute_batch("CREATE TABLE IF NOT EXISTS workflow_events(project TEXT COLLATE NOCASE NOT NULL, stage INTEGER NOT NULL, evidence TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(project,stage));").map_err(|e|e.to_string())?;
 let project:String=tx.query_row("SELECT name FROM projects WHERE name=?1",[name],|r|r.get(0)).map_err(|_|"Project unavailable")?;
 let current:i64=tx.query_row("SELECT stage FROM workflow_events WHERE project=?1 ORDER BY stage DESC LIMIT 1",[&project],|r|r.get(0)).optional().map_err(|e|e.to_string())?.unwrap_or(0);
 if current!=expected{return Err("Workflow state changed".into());}
 let next=WorkflowStage::from_index(current)?.advance(approved,evidence)?.index();
 tx.execute("INSERT INTO workflow_events(project,stage,evidence) VALUES(?1,?2,?3)",params![project,next,evidence]).map_err(|e|e.to_string())?;
 tx.commit().map_err(|e|e.to_string())?; Ok(next)
}
#[cfg(test)] mod persistence_tests {use super::*;#[test] fn isolated_history(){let mut db=rusqlite::Connection::open_in_memory().unwrap();db.execute_batch("CREATE TABLE projects(name TEXT PRIMARY KEY COLLATE NOCASE); INSERT INTO projects VALUES('Alpha'),('Beta');").unwrap();assert_eq!(persist_advance(&mut db,"alpha",0,true,"design").unwrap(),1);assert!(persist_advance(&mut db,"Alpha",0,true,"stale").is_err());assert!(persist_advance(&mut db,"Alpha",1,false,"plan").is_err());assert_eq!(persist_advance(&mut db,"Alpha",1,true,"plan").unwrap(),2);assert_eq!(persist_advance(&mut db,"Beta",0,true,"design").unwrap(),1);assert!(persist_advance(&mut db,"Missing",0,true,"x").is_err());}}
pub fn workflow_history(db:&rusqlite::Connection,name:&str)->Result<serde_json::Value,String>{
 db.execute_batch("CREATE TABLE IF NOT EXISTS workflow_events(project TEXT COLLATE NOCASE NOT NULL, stage INTEGER NOT NULL, evidence TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(project,stage));").map_err(|e|e.to_string())?;
 let project:String=db.query_row("SELECT name FROM projects WHERE name=?1",[name],|r|r.get(0)).map_err(|_|"Project unavailable")?;
 let mut stmt=db.prepare("SELECT stage,evidence,created_at FROM workflow_events WHERE project=?1 ORDER BY stage").map_err(|e|e.to_string())?;
 let rows=stmt.query_map([&project],|r|Ok(serde_json::json!({"stage":r.get::<_,i64>(0)?,"evidence":r.get::<_,String>(1)?,"created_at":r.get::<_,String>(2)?}))).map_err(|e|e.to_string())?;
 let events=rows.collect::<Result<Vec<_>,_>>().map_err(|e|e.to_string())?;
 let stage=events.last().and_then(|e|e["stage"].as_i64()).unwrap_or(0); WorkflowStage::from_index(stage)?;
 Ok(serde_json::json!({"project":project,"stage":stage,"events":events}))
}
#[cfg(test)] mod restart_tests {use super::*;#[test] fn reopen(){let path=std::env::temp_dir().join(format!("studio-workflow-{}.sqlite3",std::process::id()));{let mut db=rusqlite::Connection::open(&path).unwrap();db.execute_batch("CREATE TABLE projects(name TEXT PRIMARY KEY COLLATE NOCASE); INSERT INTO projects VALUES('Alpha');").unwrap();persist_advance(&mut db,"Alpha",0,true,"approved design").unwrap();}{let db=rusqlite::Connection::open(&path).unwrap();let h=workflow_history(&db,"Alpha").unwrap();assert_eq!(h["stage"],1);assert_eq!(h["events"][0]["evidence"],"approved design");}std::fs::remove_file(path).unwrap();}}
pub fn workflow_task(stage:i64)->Result<serde_json::Value,String>{
 let phase=match WorkflowStage::from_index(stage)?{WorkflowStage::Design=>"design",WorkflowStage::Plan=>"plan",WorkflowStage::Implement=>"implement",WorkflowStage::Test=>"test",WorkflowStage::Review=>"review",WorkflowStage::Verify=>"verify",WorkflowStage::Done=>return Err("Workflow already complete".into())};
 Ok(serde_json::json!({"phase":phase,"guidance":workflow_guidance(phase)?,"route":route_task(phase,"simple",0)?,"automatic_advance":false}))
}
#[cfg(test)] mod task_tests {use super::*;#[test] fn stage_routing(){assert_eq!(workflow_task(0).unwrap()["phase"],"design");assert_eq!(workflow_task(1).unwrap()["route"]["recommended"],"cloud");assert_eq!(workflow_task(2).unwrap()["route"]["recommended"],"local");assert_eq!(workflow_task(5).unwrap()["automatic_advance"],false);assert!(workflow_task(6).is_err());assert!(workflow_task(-1).is_err());}}
pub fn save_ai_draft(db:&rusqlite::Connection,name:&str,stage:i64,content:&str)->Result<(),String>{
 if stage<0||stage>=6||content.trim().is_empty()||content.len()>65536{return Err("Invalid AI draft".into());}
 let h=workflow_history(db,name)?;if h["stage"].as_i64()!=Some(stage){return Err("Workflow state changed".into());}
 db.execute_batch("CREATE TABLE IF NOT EXISTS workflow_drafts(id INTEGER PRIMARY KEY, project TEXT COLLATE NOCASE NOT NULL, stage INTEGER NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);").map_err(|e|e.to_string())?;
 db.execute("INSERT INTO workflow_drafts(project,stage,content) VALUES(?1,?2,?3)",rusqlite::params![h["project"].as_str().ok_or("Invalid project")?,stage,content]).map_err(|e|e.to_string())?;Ok(())
}
#[cfg(test)] mod draft_tests {use super::*;#[test] fn draft_is_not_evidence(){let db=rusqlite::Connection::open_in_memory().unwrap();db.execute_batch("CREATE TABLE projects(name TEXT PRIMARY KEY COLLATE NOCASE); INSERT INTO projects VALUES('Alpha');").unwrap();save_ai_draft(&db,"Alpha",0,"Proposed design").unwrap();assert_eq!(workflow_history(&db,"Alpha").unwrap()["stage"],0);assert!(save_ai_draft(&db,"Alpha",1,"stale").is_err());assert!(save_ai_draft(&db,"Alpha",0,"").is_err());let n:i64=db.query_row("SELECT count(*) FROM workflow_drafts",[],|r|r.get(0)).unwrap();assert_eq!(n,1);}}
pub fn list_ai_drafts(db:&rusqlite::Connection,name:&str)->Result<serde_json::Value,String>{
 let h=workflow_history(db,name)?;let project=h["project"].as_str().ok_or("Invalid project")?;
 db.execute_batch("CREATE TABLE IF NOT EXISTS workflow_drafts(id INTEGER PRIMARY KEY, project TEXT COLLATE NOCASE NOT NULL, stage INTEGER NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);").map_err(|e|e.to_string())?;
 let mut stmt=db.prepare("SELECT id,stage,content,created_at FROM workflow_drafts WHERE project=?1 ORDER BY id DESC LIMIT 20").map_err(|e|e.to_string())?;
 let rows=stmt.query_map([project],|r|Ok(serde_json::json!({"id":r.get::<_,i64>(0)?,"stage":r.get::<_,i64>(1)?,"content":r.get::<_,String>(2)?,"created_at":r.get::<_,String>(3)?,"verified":false}))).map_err(|e|e.to_string())?;
 Ok(serde_json::json!(rows.collect::<Result<Vec<_>,_>>().map_err(|e|e.to_string())?))
}
#[cfg(test)] mod draft_list_tests {use super::*;#[test] fn isolated_drafts(){let db=rusqlite::Connection::open_in_memory().unwrap();db.execute_batch("CREATE TABLE projects(name TEXT PRIMARY KEY COLLATE NOCASE); INSERT INTO projects VALUES('Alpha'),('Beta');").unwrap();save_ai_draft(&db,"Alpha",0,"Draft A").unwrap();assert_eq!(list_ai_drafts(&db,"alpha").unwrap()[0]["content"],"Draft A");assert_eq!(list_ai_drafts(&db,"Alpha").unwrap()[0]["verified"],false);assert_eq!(list_ai_drafts(&db,"Beta").unwrap(),serde_json::json!([]));assert!(list_ai_drafts(&db,"Missing").is_err());}}

pub fn verified_test_summary(output:&str,success:bool)->Result<serde_json::Value,String>{
 if output.len()>262144{return Err("Test output too large".into());}
 let mut passed=0u64;let mut failed=0u64;let mut suites=0u64;
 for line in output.lines(){if let Some(rest)=line.trim().strip_prefix("test result: "){let mut parts=rest.split(';');let first=parts.next().unwrap_or("");let second=parts.next().unwrap_or("");let p=first.split_whitespace().nth(1).and_then(|s|s.parse::<u64>().ok()).ok_or("Invalid test summary")?;let f=second.split_whitespace().next().and_then(|s|s.parse::<u64>().ok()).ok_or("Invalid test summary")?;passed=passed.checked_add(p).ok_or("Overflow")?;failed=failed.checked_add(f).ok_or("Overflow")?;suites+=1;}}
 Ok(serde_json::json!({"passed":passed,"failed":failed,"suites":suites,"exit_success":success,"accepted":success&&suites>0&&passed>0&&failed==0}))
}
#[cfg(test)] mod runner_summary_tests {use super::*;#[test] fn requires_real_results(){let ok="test result: ok. 27 passed; 0 failed; 0 ignored";assert_eq!(verified_test_summary(ok,true).unwrap()["accepted"],true);assert_eq!(verified_test_summary(ok,false).unwrap()["accepted"],false);assert_eq!(verified_test_summary("",true).unwrap()["accepted"],false);assert_eq!(verified_test_summary("test result: FAILED. 1 passed; 1 failed;",true).unwrap()["accepted"],false);assert_eq!(verified_test_summary("test result: ok. 0 passed; 0 failed;",true).unwrap()["accepted"],false);}}

pub fn studio_test_args()->[&'static str;8]{["test","--locked","--offline","--manifest-path","src-tauri/Cargo.toml","-j","1","--no-fail-fast"]}
pub fn studio_test_command(root:&std::path::Path)->Result<std::process::Command,String>{
 let canonical=root.canonicalize().map_err(|e|e.to_string())?;if !root.is_absolute(){return Err("Absolute workspace required".into());}let root=root.to_path_buf();if root.canonicalize().map_err(|e|e.to_string())?!=canonical{return Err("Workspace changed".into());}let core=Core::new(&root);let studio=core.contained_directory("Projects/Studio")?;let cargo=core.contained_file(root.join("Tools/cargo/bin/cargo.exe"))?;
 core.contained_file(studio.join("src-tauri/Cargo.toml"))?;
 let mut cmd=std::process::Command::new(cargo);strip_child_secrets(&mut cmd);cmd.current_dir(studio).args(studio_test_args()).env("CARGO_HOME",root.join("Tools/cargo")).env("RUSTUP_HOME",root.join("Tools/rustup")).env("CARGO_NET_OFFLINE","true").env("CARGO_BUILD_JOBS","1");Ok(cmd)
}
#[cfg(test)] mod runner_command_tests {use super::*;#[test] fn fixed_command(){assert_eq!(studio_test_args()[0],"test");assert!(studio_test_args().contains(&"--offline"));assert!(studio_test_command(std::path::Path::new("missing-studio-root")).is_err());}}

pub fn source_tests_available(root:&std::path::Path)->bool {
    studio_test_command(root).is_ok()
}

static TEST_RUN_LOCK:std::sync::Mutex<()>=std::sync::Mutex::new(());
pub fn run_studio_tests(root:&std::path::Path)->Result<serde_json::Value,String>{
 use std::io::Read;use std::process::Stdio;
 let _guard=TEST_RUN_LOCK.try_lock().map_err(|_|"Test runner busy")?;
 let job=process_job::ProcessJob::new(4 * 1024 * 1024 * 1024).map_err(|e|e.to_string())?;
 let mut child=studio_test_command(root)?.stdout(Stdio::piped()).stderr(Stdio::piped()).spawn().map_err(|e|e.to_string())?;
 job.attach(&mut child).map_err(|e|e.to_string())?;
 let stdout=child.stdout.take().ok_or("Missing stdout")?; let mut stderr=child.stderr.take().ok_or("Missing stderr")?; let diagnostics=std::thread::spawn(move||{let mut buf=[0u8;4096];let mut tail=Vec::new();loop{let n=stderr.read(&mut buf)?;if n==0{break;}tail.extend_from_slice(&buf[..n]);if tail.len()>16384{let excess=tail.len()-16384;tail.drain(..excess);}}Ok::<_,std::io::Error>(tail)});
 let reader=std::thread::spawn(move||read_bounded(stdout));
 let start=std::time::Instant::now();let status=loop{if let Some(s)=child.try_wait().map_err(|e|e.to_string())?{break s;}if start.elapsed().as_secs()>=600{drop(job);let _=child.wait();return Err("Test runner timed out".into());}std::thread::sleep(std::time::Duration::from_millis(100));};
 let peak=job.peak_memory().map_err(|e|e.to_string())?;
 drop(job);
 let data=reader.join().map_err(|_|"Reader failed")?.map_err(|e|e.to_string())?;
 let diagnostic=diagnostics.join().map_err(|_|"Diagnostic reader failed")?.map_err(|e|e.to_string())?; let mut result=verified_test_summary(&String::from_utf8_lossy(&data),status.success())?;result["exit_code"]=serde_json::json!(status.code());if !status.success(){result["diagnostic"]=serde_json::json!(String::from_utf8_lossy(&diagnostic));}result["scope"]=serde_json::json!("Studio self-test");result["elapsed_ms"]=serde_json::json!(start.elapsed().as_millis());result["peak_job_bytes"]=serde_json::json!(peak);Ok(result)
}

pub fn record_studio_test(db:&rusqlite::Connection,result:&serde_json::Value)->Result<i64,String>{
 if result.get("scope").and_then(|v|v.as_str())!=Some("Studio self-test"){return Err("Invalid test scope".into());}
 db.execute_batch("CREATE TABLE IF NOT EXISTS studio_test_runs(id INTEGER PRIMARY KEY, result TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").map_err(|e|e.to_string())?;
 db.execute("INSERT INTO studio_test_runs(result) VALUES (?1)",[result.to_string()]).map_err(|e|e.to_string())?;Ok(db.last_insert_rowid())
}
#[cfg(test)] mod test_evidence_tests {use super::*;#[test] fn scope_isolated(){let db=rusqlite::Connection::open_in_memory().unwrap();assert!(record_studio_test(&db,&serde_json::json!({"scope":"Other project"})).is_err());let result=serde_json::json!({"scope":"Studio self-test","accepted":true,"passed":29});assert_eq!(record_studio_test(&db,&result).unwrap(),1);let saved:String=db.query_row("SELECT result FROM studio_test_runs WHERE id=1",[],|r|r.get(0)).unwrap();assert_eq!(serde_json::from_str::<serde_json::Value>(&saved).unwrap(),result);}}

pub fn studio_test_history(db:&rusqlite::Connection)->Result<serde_json::Value,String>{
 db.execute_batch("CREATE TABLE IF NOT EXISTS studio_test_runs(id INTEGER PRIMARY KEY, result TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").map_err(|e|e.to_string())?;
 let mut stmt=db.prepare("SELECT id,result,created_at FROM studio_test_runs ORDER BY id DESC LIMIT 20").map_err(|e|e.to_string())?;
 let rows=stmt.query_map([],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,String>(1)?,r.get::<_,String>(2)?))).map_err(|e|e.to_string())?;let mut out=Vec::new();for row in rows{let(id,result,created_at)=row.map_err(|e|e.to_string())?;let result:serde_json::Value=serde_json::from_str(&result).map_err(|e|e.to_string())?;out.push(serde_json::json!({"id":id,"result":result,"created_at":created_at}));}Ok(serde_json::json!(out))
}
#[cfg(test)] mod test_history_tests{use super::*;#[test]fn latest_first(){let db=rusqlite::Connection::open_in_memory().unwrap();assert_eq!(studio_test_history(&db).unwrap(),serde_json::json!([]));for i in 0..22{record_studio_test(&db,&serde_json::json!({"scope":"Studio self-test","passed":i})).unwrap();}let h=studio_test_history(&db).unwrap();assert_eq!(h.as_array().unwrap().len(),20);assert_eq!(h[0]["id"],22);assert_eq!(h[19]["id"],3);}}

#[cfg(test)]
mod security_runtime_tests {
 use super::*;
 use std::io::Read;
 #[test]
 fn output_is_bounded_at_exact_limit() {
  assert_eq!(read_bounded(std::io::repeat(b'x').take(MAX_WORKER_OUTPUT as u64)).unwrap().len(),MAX_WORKER_OUTPUT);
  assert!(read_bounded(std::io::repeat(b'x').take(MAX_WORKER_OUTPUT as u64+1)).is_err());
 }
 #[test]
 fn canonical_paths_reject_outside_workspace() {
  let base=std::env::temp_dir().join(format!("asf-path-test-{}-{}",std::process::id(),std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
  let root=base.join("root");
  std::fs::create_dir_all(&root).unwrap();
  let inside=root.join("allowed.txt");
  let outside=base.join("outside.txt");
  std::fs::write(&inside,"allowed").unwrap();
  std::fs::write(&outside,"outside").unwrap();
  let core=Core::new(&root);
  assert!(core.contained_file(inside).is_ok());
  assert!(core.contained_file(outside).is_err());
  std::fs::remove_dir_all(base).unwrap();
 }
 #[test]
 fn child_cannot_inherit_api_key() {
  let mut cmd=std::process::Command::new("cmd.exe");
  cmd.env("STUDIO_OPENAI_API_KEY","fake-test-secret");
  strip_child_secrets(&mut cmd);
  let result=cmd.args(["/d","/c","if defined STUDIO_OPENAI_API_KEY (exit /b 1) else (exit /b 0)"]).status().unwrap();
  assert!(result.success());
 }
 #[test]
 fn process_job_terminates_worker() {
  let job=process_job::ProcessJob::new(128*1024*1024).unwrap();
  let mut child=std::process::Command::new("powershell.exe")
   .args(["-NoProfile","-NonInteractive","-Command","Start-Sleep -Seconds 20"])
   .spawn().unwrap();
  job.attach(&mut child).unwrap();
  assert!(child.try_wait().unwrap().is_none());
  drop(job);
  let deadline=std::time::Instant::now()+std::time::Duration::from_secs(5);
  while child.try_wait().unwrap().is_none() {
   if std::time::Instant::now()>=deadline {
    let _=child.kill();
    let _=child.wait();
    panic!("Job closure did not terminate the worker");
   }
   std::thread::sleep(std::time::Duration::from_millis(20));
  }
 }
}
