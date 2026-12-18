use std::time::Duration;

pub async fn send(provider:&str,model:&str,prompt:&str,approved:bool,used:u64,cap:u64)->Result<serde_json::Value,String>{
    let preview=super::core::cloud_preview(model,prompt,approved,used,cap)?;
    let endpoint=super::core::cloud_endpoint(provider)?;
    let key=std::env::var(super::core::cloud_key_name(provider)?).map_err(|_|"Cloud API key missing")?;
    if key.trim().is_empty(){return Err("Cloud API key missing".into());}
    let payload=super::core::cloud_request(model,prompt,approved)?;
    let client=reqwest::Client::builder().https_only(true).redirect(reqwest::redirect::Policy::none()).connect_timeout(Duration::from_secs(10)).timeout(Duration::from_secs(60)).build().map_err(|_|"HTTPS client initialization failed")?;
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
