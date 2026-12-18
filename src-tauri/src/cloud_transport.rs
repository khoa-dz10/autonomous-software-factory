use std::time::Duration;

pub async fn send(provider:&str,model:&str,prompt:&str,approved:bool,used:u64,cap:u64)->Result<serde_json::Value,String>{
    let preview=super::core::cloud_preview(model,prompt,approved,used,cap)?;
    let endpoint=super::core::cloud_endpoint(provider)?;
    let key=std::env::var(super::core::cloud_key_name(provider)?).map_err(|_|"Cloud API key missing")?;
    if key.trim().is_empty(){return Err("Cloud API key missing".into());}
    let payload=super::core::cloud_request(model,prompt,approved)?;
    let client=reqwest::Client::builder().https_only(true).no_proxy().redirect(reqwest::redirect::Policy::none()).connect_timeout(Duration::from_secs(10)).timeout(Duration::from_secs(60)).build().map_err(|_|"HTTPS client initialization failed")?;
    let mut response=client.post(endpoint).bearer_auth(key).json(&payload).send().await.map_err(|_|"Cloud transport failed")?;
    if !response.status().is_success(){return Err(format!("Cloud HTTP status {}",response.status().as_u16()));}
    let mut bytes=Vec::new();
    while let Some(chunk)=response.chunk().await.map_err(|_|"Cloud response read failed")?{if bytes.len().saturating_add(chunk.len())>262144{return Err("Cloud response exceeds limit".into());}bytes.extend_from_slice(&chunk);}
    let value=serde_json::from_slice(&bytes).map_err(|_|"Invalid cloud JSON")?;
    let mut result=super::core::cloud_response(&value)?;
    result["reservation"]=preview["reserved_total"].clone();
    Ok(result)
}
#[cfg(test)] mod tests {use super::*;#[test] fn guards_before_network(){tauri::async_runtime::block_on(async {assert!(send("openai","test","hello",false,0,1000).await.is_err());assert!(send("invalid","test","hello",true,0,1000).await.is_err());assert!(send("openai","test","hello",true,999,1000).await.is_err());});}}

// Session-wide conservative reservation; failed requests retain their reservation.
static SESSION_USED: std::sync::Mutex<u64> = std::sync::Mutex::new(0);
fn reserve(used:&mut u64,prompt:&str,cap:u64)->Result<u64,String>{
    let next=super::core::cloud_budget(*used,prompt.len() as u64+128,512,cap)?;
    *used=next; Ok(next)
}
pub async fn send_session(provider:&str,model:&str,prompt:&str,approved:bool,cap:u64)->Result<serde_json::Value,String>{
    super::core::cloud_request(model,prompt,approved)?;
    super::core::cloud_endpoint(provider)?;
    if !super::core::cloud_key_ready(provider){return Err("Cloud API key missing".into());}
    if cap>100000{return Err("Session cap too large".into());}
    let previous={let mut used=SESSION_USED.lock().map_err(|_|"Budget unavailable")?;let previous=*used;reserve(&mut used,prompt,cap)?;previous};
    send(provider,model,prompt,approved,previous,cap).await
}
#[cfg(test)] mod budget_session_tests {use super::*;#[test] fn cumulative(){let mut used=0;assert_eq!(reserve(&mut used,"abc",1500).unwrap(),643);assert_eq!(reserve(&mut used,"abc",1500).unwrap(),1286);assert!(reserve(&mut used,"abc",1500).is_err());assert_eq!(used,1286);}}
pub fn session_usage()->Result<u64,String>{SESSION_USED.lock().map(|n|*n).map_err(|_|"Budget unavailable".into())}

#[cfg(test)] mod response_limit_tests {#[test] fn invalid_payloads(){assert!(super::super::core::cloud_response(&serde_json::json!({"error":"invalid"})).is_err());assert!(super::super::core::cloud_response(&serde_json::json!({"choices":[{"message":{"content":"x".repeat(65537)}}]})).is_err());}}

