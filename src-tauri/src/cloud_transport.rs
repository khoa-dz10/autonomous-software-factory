use crate::cloud_budget::{self, Reservation};
use serde_json::{json, Value};
use std::{future::Future, path::Path, time::Duration};

fn require_network()->Result<(),String>{
    if std::env::var("STUDIO_ENABLE_CLOUD").ok().as_deref()!=Some("1"){
        return Err("Cloud network disabled by configuration".into());
    }
    Ok(())
}

fn payload(reservation:&Reservation,prompt:&str)->Result<Value,String>{
    let mut body=super::core::cloud_request(&reservation.policy.model,prompt,true)?;
    if reservation.policy.provider=="openai" {
        body.as_object_mut().ok_or("Invalid cloud request")?.remove("max_tokens");
        body["max_completion_tokens"]=json!(reservation.output_limit);
        body["service_tier"]=json!("default");
        body["n"]=json!(1);
    }else{
        body["max_tokens"]=json!(reservation.output_limit);
        // OpenRouter uses USD per million tokens for prompt and completion.
        body["provider"]=json!({
            "max_price":{
                "prompt":reservation.policy.input_rate_micros as f64 / 1_000_000.0,
                "completion":reservation.policy.output_rate_micros as f64 / 1_000_000.0,
                "request":0
            },
            "allow_fallbacks":false,
            "require_parameters":true
        });
        body["usage"]=json!({"include":true});
    }
    Ok(body)
}

async fn send_https(provider:&str,key:&str,body:Value)->Result<Value,String>{
    let endpoint=super::core::cloud_endpoint(provider)?;
    let client=reqwest::Client::builder().https_only(true).no_proxy().redirect(reqwest::redirect::Policy::none())
        .retry(reqwest::retry::never())
        .connect_timeout(Duration::from_secs(10)).timeout(Duration::from_secs(60)).build()
        .map_err(|_|"HTTPS client initialization failed")?;
    let mut response=client.post(endpoint).bearer_auth(key).json(&body).send().await.map_err(|_|"Cloud transport failed")?;
    if !response.status().is_success(){return Err(format!("Cloud HTTP status {}",response.status().as_u16()));}
    let mut bytes=Vec::new();
    while let Some(chunk)=response.chunk().await.map_err(|_|"Cloud response read failed")?{
        if bytes.len().saturating_add(chunk.len())>262144{return Err("Cloud response exceeds limit".into());}
        bytes.extend_from_slice(&chunk);
    }
    serde_json::from_slice(&bytes).map_err(|_|"Invalid cloud JSON".into())
}

/// The transport adapter is injected only by Rust callers/tests. Every live
/// request and QA transport passes the same durable claim before dispatch.
async fn dispatch_with<F,Fut>(
    path:&Path,quote_id:i64,provider:&str,model:&str,prompt:&str,approved:bool,transport:F
)->Result<Value,String>
where F:FnOnce(Value)->Fut,Fut:Future<Output=Result<Value,String>>
{
    let reservation=cloud_budget::claim(path,quote_id,provider,model,prompt,approved)?;
    let body=payload(&reservation,prompt)?;
    match transport(body).await {
        Ok(raw)=>{
            let parsed=super::core::cloud_response(&raw);
            let accounting=cloud_budget::settle(path,&reservation,Some(&raw),parsed.is_ok())?;
            match parsed {
                Ok(mut result)=>{result["budget"]=accounting;Ok(result)},
                Err(message)=>Err(format!("{message}; workspace reservation retained")),
            }
        },
        Err(message)=>{
            cloud_budget::settle(path,&reservation,None,false)?;
            Err(format!("{message}; workspace reservation retained"))
        }
    }
}

pub async fn send_authorized(path:&Path,quote_id:i64,provider:&str,model:&str,prompt:&str,approved:bool)->Result<Value,String>{
    require_network()?;
    super::core::cloud_request(model,prompt,approved)?;
    super::core::cloud_endpoint(provider)?;
    let key=std::env::var(super::core::cloud_key_name(provider)?).map_err(|_|"Cloud API key missing")?;
    if key.trim().is_empty(){return Err("Cloud API key missing".into());}
    dispatch_with(path,quote_id,provider,model,prompt,approved,|body|send_https(provider,&key,body)).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cloud_budget::{Config,configure,quote,state};
    use std::path::PathBuf;

    fn fixture(name:&str)->(PathBuf,PathBuf){
        let root=std::env::temp_dir().join(format!("asf-m8-{name}-{}-{}",std::process::id(),
            std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        std::fs::create_dir(&root).unwrap();
        (root.clone(),root.join("budget.sqlite3"))
    }

    fn policy(provider:&str,model:&str,usd:&str,tokens:u64)->Config{
        Config{provider:provider.into(),model:model.into(),token_cap:tokens,usd_cap:usd.into(),
            input_rate:"1.25".into(),output_rate:"2.50".into(),approved:true}
    }

    #[test]
    fn disabled_by_default_and_invalid_response(){
        if std::env::var("STUDIO_ENABLE_CLOUD").ok().as_deref()!=Some("1"){
            assert!(require_network().is_err());
            let (root,path)=fixture("network-disabled");
            configure(&path,policy("openai","test-model","0.01",10000)).unwrap();
            let q=quote(&path,"openai","test-model","hello",true).unwrap()["quote_id"].as_i64().unwrap();
            assert!(tauri::async_runtime::block_on(send_authorized(&path,q,"openai","test-model","hello",true)).is_err());
            assert_eq!(state(&path).unwrap()["used_micros"],0);
            std::fs::remove_dir_all(root).unwrap();
        }
        assert!(super::super::core::cloud_response(&json!({"error":"invalid"})).is_err());
        assert!(super::super::core::cloud_response(&json!({"choices":[{"message":{"content":"x".repeat(65537)}}]})).is_err());
    }

    #[test]
    fn durable_budget_mock_transport_and_replay(){
        let (root,path)=fixture("durable");
        configure(&path,policy("openai","test-model","0.010",10000)).unwrap();
        let ticket=quote(&path,"openai","test-model","hello",true).unwrap();
        let id=ticket["quote_id"].as_i64().unwrap();
        assert_eq!(ticket["reserved_tokens"],645);
        assert_eq!(ticket["reserved_micros"],1447);
        assert_eq!(state(&path).unwrap()["used_micros"],0);
        let database=&path;
        let result=tauri::async_runtime::block_on(dispatch_with(&path,id,"openai","test-model","hello",true,|body|async move{
            assert_eq!(body["max_completion_tokens"],512);
            assert!(body.get("max_tokens").is_none());
            assert_eq!(body["service_tier"],"default");
            assert_eq!(state(database).unwrap()["used_micros"],1447,"reservation must exist before transport");
            Ok(json!({"choices":[{"message":{"content":"OK"}}],"usage":{"prompt_tokens":10,"completion_tokens":5,"total_tokens":15}}))
        })).unwrap();
        assert_eq!(result["budget"]["status"],"succeeded");
        assert_eq!(state(&path).unwrap()["used_tokens"],645);
        assert_eq!(state(&path).unwrap()["history"][0]["total_tokens"],15);
        assert!(tauri::async_runtime::block_on(dispatch_with(&path,id,"openai","test-model","hello",true,|_|async{panic!("replayed quote dispatched")})).is_err());
        let second=quote(&path,"openai","test-model","hello",true).unwrap()["quote_id"].as_i64().unwrap();
        assert!(tauri::async_runtime::block_on(dispatch_with(&path,second,"openai","test-model","changed",true,|_|async{panic!("changed prompt dispatched")})).is_err());
        let failure=tauri::async_runtime::block_on(dispatch_with(&path,second,"openai","test-model","hello",true,|_|async{Err("simulated timeout".into())}));
        assert!(failure.unwrap_err().contains("reservation retained"));
        let reopened=state(&path).unwrap();
        assert_eq!(reopened["used_micros"],2894);
        assert_eq!(reopened["history"][0]["status"],"transport_failed");
        println!("M8_DURABLE_BUDGET={reopened}");
        std::fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn provider_price_ceiling_usage_and_overage(){
        let (root,path)=fixture("router");
        configure(&path,policy("openrouter","provider/test-model","0.002",10000)).unwrap();
        let ticket=quote(&path,"openrouter","provider/test-model","hello",true).unwrap()["quote_id"].as_i64().unwrap();
        let result=tauri::async_runtime::block_on(dispatch_with(&path,ticket,"openrouter","provider/test-model","hello",true,|body|async move{
            assert_eq!(body["provider"]["max_price"]["prompt"],1.25);
            assert_eq!(body["provider"]["max_price"]["completion"],2.5);
            assert_eq!(body["provider"]["max_price"]["request"],0);
            assert_eq!(body["provider"]["allow_fallbacks"],false);
            assert_eq!(body["provider"]["require_parameters"],true);
            assert_eq!(body["usage"]["include"],true);
            Ok(json!({"choices":[{"message":{"content":"OK"}}],"usage":{"prompt_tokens":150,"completion_tokens":600,"total_tokens":750,"cost":0.00210001}}))
        })).unwrap();
        assert_eq!(result["budget"]["status"],"usage_exceeded");
        assert_eq!(result["budget"]["reported_cost_micros"],2101);
        assert_eq!(state(&path).unwrap()["used_micros"],2101);
        assert!(quote(&path,"openrouter","provider/test-model","hello",true).unwrap_err().contains("USD budget exceeded"));
        std::fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn simultaneous_claims_caps_and_stale_policy(){
        let (root,path)=fixture("concurrent");
        configure(&path,policy("openai","test-model","0.002",10000)).unwrap();
        let first=quote(&path,"openai","test-model","hello",true).unwrap()["quote_id"].as_i64().unwrap();
        let second=quote(&path,"openai","test-model","hello",true).unwrap()["quote_id"].as_i64().unwrap();
        let outcomes=std::thread::scope(|scope|{
            let a=scope.spawn(||cloud_budget::claim(&path,first,"openai","test-model","hello",true));
            let b=scope.spawn(||cloud_budget::claim(&path,second,"openai","test-model","hello",true));
            [a.join().unwrap().is_ok(),b.join().unwrap().is_ok()]
        });
        assert_eq!(outcomes.into_iter().filter(|x|*x).count(),1);
        assert_eq!(state(&path).unwrap()["used_micros"],1447);
        assert_eq!(state(&path).unwrap()["history"][0]["status"],"reserved");
        configure(&path,policy("openai","test-model","0.01",10000)).unwrap();
        let old=quote(&path,"openai","test-model","hello",true).unwrap()["quote_id"].as_i64().unwrap();
        configure(&path,policy("openai","another-model","0.01",10000)).unwrap();
        assert!(cloud_budget::claim(&path,old,"openai","test-model","hello",true).is_err());
        assert_eq!(state(&path).unwrap()["used_micros"],1447);
        configure(&path,policy("openai","test-model","0.01",645)).unwrap();
        assert!(quote(&path,"openai","test-model","hello",true).unwrap_err().contains("token budget exceeded"));
        std::fs::remove_dir_all(root).unwrap();
    }

    #[test]
    #[ignore = "requires isolated M8 UI acceptance workspace; uses simulated transport only"]
    fn mocked_workspace_ledger(){
        let root=PathBuf::from(std::env::var_os("ASF_M8_TEST_WORKSPACE").expect("isolated M8 workspace"));
        assert!(root.join("asf-workspace.json").is_file());
        let path=root.join("Projects/Studio/studio.sqlite3");
        assert!(state(&path).unwrap()["policy"].is_null());
        configure(&path,policy("openai","m8-example-model","0.010",10000)).unwrap();
        let id=quote(&path,"openai","m8-example-model","hello",true).unwrap()["quote_id"].as_i64().unwrap();
        let result=tauri::async_runtime::block_on(dispatch_with(&path,id,"openai","m8-example-model","hello",true,|_|async{
            Ok(json!({"choices":[{"message":{"content":"simulated response"}}],"usage":{"prompt_tokens":10,"completion_tokens":5,"total_tokens":15}}))
        })).unwrap();
        assert_eq!(result["budget"]["status"],"succeeded");
        let id=quote(&path,"openai","m8-example-model","hello",true).unwrap()["quote_id"].as_i64().unwrap();
        assert!(tauri::async_runtime::block_on(dispatch_with(&path,id,"openai","m8-example-model","hello",true,|_|async{
            Err("simulated timeout".into())
        })).is_err());
        let seeded=state(&path).unwrap();
        assert_eq!(seeded["used_tokens"],1290);
        assert_eq!(seeded["used_micros"],2894);
        println!("M8_UI_MOCK_LEDGER={seeded}");
    }
}
