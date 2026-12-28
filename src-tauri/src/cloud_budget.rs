//! Durable, conservative budget reservations for explicitly approved cloud requests.
use rusqlite::{params, Connection, OptionalExtension, TransactionBehavior};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{path::Path, time::{SystemTime, UNIX_EPOCH}};

const MICROS_PER_USD: u64 = 1_000_000;
const MAX_USD_MICROS: u64 = 1_000_000_000;
const MAX_TOKEN_CAP: u64 = 100_000;
const MAX_REPORTED_TOKENS: u64 = 10_000_000;
const QUOTE_TTL: i64 = 300;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Config {
    pub provider: String,
    pub model: String,
    pub token_cap: u64,
    pub usd_cap: String,
    pub input_rate: String,
    pub output_rate: String,
    pub approved: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct Policy {
    pub id: i64,
    pub provider: String,
    pub model: String,
    pub token_cap: u64,
    pub usd_cap_micros: u64,
    pub input_rate_micros: u64,
    pub output_rate_micros: u64,
}

#[derive(Clone, Debug)]
pub struct Reservation {
    pub id: i64,
    pub policy: Policy,
    pub input_limit: u64,
    pub output_limit: u64,
    pub reserved_tokens: u64,
    pub reserved_micros: u64,
}

fn err(e: impl std::fmt::Display) -> String { e.to_string() }
fn now() -> Result<i64,String> {
    i64::try_from(SystemTime::now().duration_since(UNIX_EPOCH).map_err(err)?.as_secs()).map_err(err)
}

fn connect(path: &Path) -> Result<Connection,String> {
    let connection=super::connect(path)?;
    connection.busy_timeout(std::time::Duration::from_secs(5)).map_err(err)?;
    connection.execute_batch(
        "PRAGMA foreign_keys=ON;
         CREATE TABLE IF NOT EXISTS cloud_policies(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            provider TEXT NOT NULL, model TEXT NOT NULL,
            token_cap INTEGER NOT NULL, usd_cap_micros INTEGER NOT NULL,
            input_rate_micros INTEGER NOT NULL, output_rate_micros INTEGER NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
         );
         CREATE TABLE IF NOT EXISTS cloud_quotes(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            policy_id INTEGER NOT NULL REFERENCES cloud_policies(id),
            prompt_digest TEXT NOT NULL, input_limit INTEGER NOT NULL, output_limit INTEGER NOT NULL,
            reserved_tokens INTEGER NOT NULL, reserved_micros INTEGER NOT NULL,
            expires_at INTEGER NOT NULL, claimed INTEGER NOT NULL DEFAULT 0 CHECK(claimed IN(0,1))
         );
         CREATE TABLE IF NOT EXISTS cloud_reservations(
            quote_id INTEGER PRIMARY KEY REFERENCES cloud_quotes(id),
            status TEXT NOT NULL, accounted_tokens INTEGER NOT NULL, accounted_micros INTEGER NOT NULL,
            prompt_tokens INTEGER, completion_tokens INTEGER, total_tokens INTEGER,
            reported_cost_micros INTEGER,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, completed_at TEXT
         );"
    ).map_err(err)?;
    Ok(connection)
}

fn exact_micros(text: &str) -> Result<u64,String> {
    let (whole,fraction)=text.split_once('.').unwrap_or((text,""));
    if whole.is_empty() || whole.len()>4 || fraction.len()>6
        || !whole.bytes().all(|b|b.is_ascii_digit()) || !fraction.bytes().all(|b|b.is_ascii_digit())
    {
        return Err("Enter a positive USD amount with at most six decimal places".into());
    }
    let whole=whole.parse::<u64>().map_err(err)?;
    let fraction=if fraction.is_empty(){0}else{fraction.parse::<u64>().map_err(err)?*10_u64.pow(6-fraction.len() as u32)};
    let value=whole*MICROS_PER_USD+fraction;
    if value==0 || value>MAX_USD_MICROS {
        return Err("USD amount must exceed zero and be at most 1000".into());
    }
    Ok(value)
}

fn policy(connection:&Connection) -> Result<Option<Policy>,String> {
    connection.query_row(
        "SELECT id,provider,model,token_cap,usd_cap_micros,input_rate_micros,output_rate_micros
         FROM cloud_policies ORDER BY id DESC LIMIT 1",[],
        |r|Ok(Policy{id:r.get(0)?,provider:r.get(1)?,model:r.get(2)?,token_cap:r.get(3)?,
            usd_cap_micros:r.get(4)?,input_rate_micros:r.get(5)?,output_rate_micros:r.get(6)?})
    ).optional().map_err(err)
}

fn totals(connection:&Connection)->Result<(u64,u64),String>{
    connection.query_row(
        "SELECT COALESCE(SUM(accounted_tokens),0),COALESCE(SUM(accounted_micros),0) FROM cloud_reservations",[],
        |r|Ok((r.get(0)?,r.get(1)?))
    ).map_err(err)
}

fn cost(tokens:u64,rate:u64)->Result<u64,String>{
    let cost=(tokens as u128 * rate as u128).div_ceil(MICROS_PER_USD as u128);
    u64::try_from(cost).map_err(err)
}

fn total_cost(input:u64,output:u64,policy:&Policy)->Result<u64,String>{
    cost(input,policy.input_rate_micros)?.checked_add(cost(output,policy.output_rate_micros)?)
        .ok_or("Cloud cost overflow".into())
}

fn check_budget(connection:&Connection,policy:&Policy,tokens:u64,micros:u64)->Result<(u64,u64),String>{
    let (used_tokens,used_micros)=totals(connection)?;
    let after_tokens=used_tokens.checked_add(tokens).ok_or("Token budget overflow")?;
    let after_micros=used_micros.checked_add(micros).ok_or("USD budget overflow")?;
    if after_tokens>policy.token_cap {return Err("Workspace token budget exceeded".into());}
    if after_micros>policy.usd_cap_micros {return Err("Workspace USD budget exceeded".into());}
    Ok((after_tokens,after_micros))
}

fn validate_pair(provider:&str,model:&str)->Result<(),String>{
    super::core::cloud_endpoint(provider)?;
    super::core::cloud_request(model,"validate model",true)?;
    if provider=="openrouter" && (!model.contains('/') || model=="openrouter/auto") {
        return Err("Select a concrete OpenRouter model".into());
    }
    Ok(())
}

pub fn configure(path:&Path,config:Config)->Result<Policy,String>{
    if !config.approved {return Err("Explicit budget approval required".into());}
    validate_pair(&config.provider,&config.model)?;
    if !(512..=MAX_TOKEN_CAP).contains(&config.token_cap) {return Err("Token cap must be 512–100000".into());}
    let usd=exact_micros(&config.usd_cap)?;
    let input=exact_micros(&config.input_rate)?;
    let output=exact_micros(&config.output_rate)?;
    let mut connection=connect(path)?;
    let tx=connection.transaction_with_behavior(TransactionBehavior::Immediate).map_err(err)?;
    tx.execute(
        "INSERT INTO cloud_policies(provider,model,token_cap,usd_cap_micros,input_rate_micros,output_rate_micros)
         VALUES(?1,?2,?3,?4,?5,?6)",
        params![config.provider,config.model,config.token_cap,usd,input,output]).map_err(err)?;
    let saved=policy(&tx)?.ok_or("Missing saved policy")?;
    tx.commit().map_err(err)?;
    Ok(saved)
}

fn digest(prompt:&str)->String{
    Sha256::digest(prompt.as_bytes()).iter().map(|byte|format!("{byte:02x}")).collect()
}

fn limits(provider:&str,model:&str,prompt:&str,approved:bool,p:&Policy)->Result<(u64,u64,u64,u64),String>{
    validate_pair(provider,model)?;
    if p.provider!=provider || p.model!=model {return Err("Save a budget policy for this exact provider/model".into());}
    let estimate=super::core::cloud_preview(model,prompt,approved,0,p.token_cap)?;
    let input=estimate["input_byte_based_estimate"].as_u64().ok_or("Missing input estimate")?;
    let output=estimate["output_limit"].as_u64().ok_or("Missing output estimate")?;
    let tokens=input.checked_add(output).ok_or("Token estimate overflow")?;
    Ok((input,output,tokens,total_cost(input,output,p)?))
}

/// Calculate the same limits as a quote without initializing or writing the ledger.
pub fn estimate(path:&Path,provider:&str,model:&str,prompt:&str)->Result<Value,String>{
    let missing="Configure a USD and token budget first";
    if !path.is_file(){return Err(missing.into());}
    let mut connection=Connection::open_with_flags(path,rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY).map_err(err)?;
    connection.busy_timeout(std::time::Duration::from_secs(5)).map_err(err)?;
    let tx=connection.transaction().map_err(err)?;
    let tables:i64=tx.query_row("SELECT COUNT(*) FROM sqlite_schema WHERE type='table' AND name IN ('cloud_policies','cloud_reservations')",[],|r|r.get(0)).map_err(err)?;
    if tables!=2{return Err(missing.into());}
    let p=policy(&tx)?.ok_or(missing)?;
    // Passing true only enables the pure calculation; no quote, claim or transport is called.
    let (input,output,tokens,micros)=limits(provider,model,prompt,true,&p)?;
    let (after_tokens,after_micros)=check_budget(&tx,&p,tokens,micros)?;
    let remaining_tokens = p.token_cap - after_tokens;
    let remaining_micros = p.usd_cap_micros - after_micros;
    // Each identical run uses one rounded quote. Positive rates and limits are
    // enforced by configuration; fail closed for malformed legacy policies.
    let token_runs = remaining_tokens.checked_div(tokens).ok_or("Invalid token estimate")?;
    let usd_runs = remaining_micros.checked_div(micros).ok_or("Invalid cost estimate")?;
    let additional_runs = token_runs.min(usd_runs);
    let limiting_budget = match token_runs.cmp(&usd_runs) {
        std::cmp::Ordering::Less => "tokens",
        std::cmp::Ordering::Greater => "usd",
        std::cmp::Ordering::Equal => "both",
    };
    Ok(json!({"policy_id":p.id,"provider":provider,"model":model,
        "input_byte_based_estimate":input,"output_limit":output,"estimated_tokens":tokens,"estimated_micros":micros,
        "after_tokens":after_tokens,"after_micros":after_micros,"token_cap":p.token_cap,"usd_cap_micros":p.usd_cap_micros,
        "remaining_tokens":remaining_tokens,"remaining_micros":remaining_micros,
        "affordable_runs":additional_runs+1,"additional_runs":additional_runs,"limiting_budget":limiting_budget}))
}

pub fn quote(path:&Path,provider:&str,model:&str,prompt:&str,approved:bool)->Result<Value,String>{
    let mut connection=connect(path)?;
    let tx=connection.transaction_with_behavior(TransactionBehavior::Immediate).map_err(err)?;
    let p=policy(&tx)?.ok_or("Configure a USD and token budget first")?;
    let (input,output,tokens,micros)=limits(provider,model,prompt,approved,&p)?;
    let (after_tokens,after_micros)=check_budget(&tx,&p,tokens,micros)?;
    let expires=now()?.checked_add(QUOTE_TTL).ok_or("Quote time overflow")?;
    tx.execute(
        "INSERT INTO cloud_quotes(policy_id,prompt_digest,input_limit,output_limit,reserved_tokens,reserved_micros,expires_at)
         VALUES(?1,?2,?3,?4,?5,?6,?7)",
        params![p.id,digest(prompt),input,output,tokens,micros,expires]).map_err(err)?;
    let id=tx.last_insert_rowid();
    tx.commit().map_err(err)?;
    Ok(json!({"quote_id":id,"policy_id":p.id,"provider":provider,"model":model,
        "input_byte_based_estimate":input,"output_limit":output,"reserved_tokens":tokens,"reserved_micros":micros,
        "after_tokens":after_tokens,"after_micros":after_micros,"token_cap":p.token_cap,
        "usd_cap_micros":p.usd_cap_micros,"expires_at":expires,"network_enabled":false}))
}

pub fn claim(path:&Path,id:i64,provider:&str,model:&str,prompt:&str,approved:bool)->Result<Reservation,String>{
    if !approved{return Err("Explicit cloud approval required".into());}
    let mut connection=connect(path)?;
    let tx=connection.transaction_with_behavior(TransactionBehavior::Immediate).map_err(err)?;
    let p=policy(&tx)?.ok_or("Configure a budget first")?;
    let ticket:(i64,String,u64,u64,u64,u64,i64,bool)=tx.query_row(
        "SELECT policy_id,prompt_digest,input_limit,output_limit,reserved_tokens,reserved_micros,expires_at,claimed
         FROM cloud_quotes WHERE id=?1",[id],|r|Ok((r.get(0)?,r.get(1)?,r.get(2)?,r.get(3)?,
            r.get(4)?,r.get(5)?,r.get(6)?,r.get(7)?))
    ).optional().map_err(err)?.ok_or("Unknown cloud quote")?;
    if ticket.7 {return Err("Cloud quote already used".into());}
    if ticket.6<=now()? {return Err("Cloud quote expired".into());}
    if ticket.0!=p.id || ticket.1!=digest(prompt) {return Err("Cloud quote changed; create a new quote".into());}
    let (input,output,tokens,micros)=limits(provider,model,prompt,approved,&p)?;
    if (ticket.2,ticket.3,ticket.4,ticket.5)!=(input,output,tokens,micros) {
        return Err("Cloud quote no longer matches request".into());
    }
    check_budget(&tx,&p,tokens,micros)?;
    tx.execute("UPDATE cloud_quotes SET claimed=1 WHERE id=?1 AND claimed=0",[id]).map_err(err)?;
    tx.execute("INSERT INTO cloud_reservations(quote_id,status,accounted_tokens,accounted_micros) VALUES(?1,'reserved',?2,?3)",
        params![id,tokens,micros]).map_err(err)?;
    tx.commit().map_err(err)?;
    Ok(Reservation{id,policy:p,input_limit:input,output_limit:output,reserved_tokens:tokens,reserved_micros:micros})
}

/// Round an OpenRouter-reported charge upwards to an integer micro-dollar.
/// JSON may use scientific notation; avoid doing money arithmetic in floats.
fn provider_micros(value:&Value)->Option<u64>{
    let raw=value.as_number()?.to_string();
    let (mantissa,exponent)=raw.split_once(['e','E']).map(|(m,e)|(m,e.parse::<i32>().ok())).unwrap_or((&raw,Some(0)));
    let (whole,fraction)=mantissa.split_once('.').unwrap_or((mantissa,""));
    if whole.starts_with('-') || whole.is_empty() || !whole.bytes().chain(fraction.bytes()).all(|b|b.is_ascii_digit()){
        return None;
    }
    let digits=format!("{whole}{fraction}").parse::<u128>().ok()?;
    if digits==0{return Some(0);}
    let shift=exponent?.checked_add(6)?.checked_sub(i32::try_from(fraction.len()).ok()?)?;
    let amount=if shift>=0{
        digits.checked_mul(10_u128.checked_pow(shift as u32)?)?
    }else{
        match 10_u128.checked_pow(shift.unsigned_abs()){
            Some(divisor)=>digits.div_ceil(divisor),
            None=>1,
        }
    };
    u64::try_from(amount).ok()
}

/// Keep each reservation even if the transport failed, the process crashed, or
/// usage was unavailable. Account for higher reported usage conservatively.
pub fn settle(path:&Path,reservation:&Reservation,raw:Option<&Value>,valid_response:bool)->Result<Value,String>{
    let mut tokens=reservation.reserved_tokens;
    let mut micros=reservation.reserved_micros;
    let mut status="transport_failed";
    let mut prompt_tokens=None;
    let mut completion_tokens=None;
    let mut total_tokens=None;
    let mut reported_cost=None;
    if let Some(raw)=raw {
        let usage=&raw["usage"];
        let (input,output,total)=(usage["prompt_tokens"].as_u64(),usage["completion_tokens"].as_u64(),usage["total_tokens"].as_u64());
        status=if valid_response{"usage_unknown"}else{"response_invalid"};
        if [input,output,total].into_iter().flatten().any(|count|count>MAX_REPORTED_TOKENS){
            // An implausibly high report must not allow subsequent requests.
            tokens=tokens.max(MAX_REPORTED_TOKENS);
            micros=micros.max(MAX_USD_MICROS+1);
            status="usage_exceeded";
        }else{
            prompt_tokens=input;completion_tokens=output;total_tokens=total;
            let known_input=input.unwrap_or(0);
            let known_output=output.unwrap_or(0);
            let known_total=known_input+known_output;
            let reported_total=total.unwrap_or(known_total);
            let unclassified=reported_total.saturating_sub(known_total);
            let largest_rate=reservation.policy.input_rate_micros.max(reservation.policy.output_rate_micros);
            tokens=tokens.max(known_total).max(reported_total);
            let observed=total_cost(known_input,known_output,&reservation.policy)?
                .checked_add(cost(unclassified,largest_rate)?).ok_or("Reported usage cost overflow")?;
            micros=micros.max(observed);
            if known_input>reservation.input_limit || known_output>reservation.output_limit || reported_total>reservation.reserved_tokens{
                status="usage_exceeded";
            }else if input.is_some() && output.is_some() && total==Some(known_total) && valid_response {
                status="succeeded";
            }
        }
        if reservation.policy.provider=="openrouter" && !usage["cost"].is_null(){
            reported_cost=provider_micros(&usage["cost"]);
            if let Some(actual)=reported_cost{
                micros=micros.max(actual.min(MAX_USD_MICROS*100));
                if actual>reservation.reserved_micros {status="usage_exceeded";}
            }else{
                micros=micros.max(MAX_USD_MICROS+1);
                status="usage_exceeded";
            }
        }
    }
    if tokens>reservation.reserved_tokens || micros>reservation.reserved_micros {status="usage_exceeded";}
    let connection=connect(path)?;
    let changed=connection.execute(
        "UPDATE cloud_reservations SET status=?1,accounted_tokens=?2,accounted_micros=?3,
         prompt_tokens=?4,completion_tokens=?5,total_tokens=?6,reported_cost_micros=?7,completed_at=CURRENT_TIMESTAMP
         WHERE quote_id=?8 AND status='reserved'",
        params![status,tokens,micros,prompt_tokens,completion_tokens,total_tokens,
                reported_cost.filter(|cost|*cost<=i64::MAX as u64),reservation.id]).map_err(err)?;
    if changed!=1{return Err("Cloud reservation was already finalized".into());}
    let (used_tokens,used_micros)=totals(&connection)?;
    Ok(json!({"quote_id":reservation.id,"status":status,"reserved_tokens":reservation.reserved_tokens,
        "reserved_micros":reservation.reserved_micros,"accounted_tokens":tokens,"accounted_micros":micros,
        "reported_cost_micros":reported_cost,"workspace_tokens":used_tokens,"workspace_micros":used_micros}))
}

pub fn state(path:&Path)->Result<Value,String>{
    let connection=connect(path)?;
    let current=policy(&connection)?;
    let (tokens,micros)=totals(&connection)?;
    let mut statement=connection.prepare(
        "SELECT r.quote_id,p.provider,p.model,r.status,q.reserved_tokens,q.reserved_micros,
                r.accounted_tokens,r.accounted_micros,r.prompt_tokens,r.completion_tokens,r.total_tokens,r.reported_cost_micros,r.created_at
         FROM cloud_reservations r JOIN cloud_quotes q ON q.id=r.quote_id JOIN cloud_policies p ON p.id=q.policy_id
         ORDER BY r.quote_id DESC LIMIT 20").map_err(err)?;
    let rows=statement.query_map([],|r|Ok(json!({
        "quote_id":r.get::<_,i64>(0)?,"provider":r.get::<_,String>(1)?,"model":r.get::<_,String>(2)?,
        "status":r.get::<_,String>(3)?,"reserved_tokens":r.get::<_,u64>(4)?,"reserved_micros":r.get::<_,u64>(5)?,
        "accounted_tokens":r.get::<_,u64>(6)?,"accounted_micros":r.get::<_,u64>(7)?,
        "prompt_tokens":r.get::<_,Option<u64>>(8)?,"completion_tokens":r.get::<_,Option<u64>>(9)?,
        "total_tokens":r.get::<_,Option<u64>>(10)?,"reported_cost_micros":r.get::<_,Option<u64>>(11)?,"created_at":r.get::<_,String>(12)?
    }))).map_err(err)?;
    let history=rows.collect::<Result<Vec<_>,_>>().map_err(err)?;
    Ok(json!({"policy":current,"used_tokens":tokens,"used_micros":micros,"history":history}))
}

#[cfg(test)]
mod tests{
    use super::*;
    fn fixture()->(std::path::PathBuf,std::path::PathBuf){
        let root=std::env::temp_dir().join(format!("asf-m8-policy-{}-{}",std::process::id(),
            SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_nanos()));
        std::fs::create_dir(&root).unwrap();
        (root.clone(),root.join("ledger.sqlite3"))
    }
    #[test]
    fn integer_money_and_provider_amounts(){
        assert_eq!(exact_micros("0.000001").unwrap(),1);
        assert_eq!(exact_micros("1.234567").unwrap(),1_234_567);
        for bad in ["0","-1","1e-3","0.0000001","1000.000001","1.2.3","NaN"]{
            assert!(exact_micros(bad).is_err(),"{bad}");
        }
        assert_eq!(provider_micros(&json!(0.0000033)),Some(4));
        assert_eq!(provider_micros(&json!(1e-8)),Some(1));
        assert_eq!(provider_micros(&json!(0)),Some(0));
        assert_eq!(provider_micros(&json!(-0.1)),None);
    }
    #[test]
    fn estimate_matches_quote_and_leaves_ledger_unchanged(){
        let (root,path)=fixture();
        assert_eq!(estimate(&path,"openai","test","hello").unwrap_err(),"Configure a USD and token budget first");
        assert!(!path.exists());
        let empty=Connection::open(&path).unwrap();drop(empty);
        let empty_bytes=std::fs::read(&path).unwrap();
        assert!(estimate(&path,"openai","test","hello").is_err());
        assert_eq!(std::fs::read(&path).unwrap(),empty_bytes);
        configure(&path,Config{provider:"openai".into(),model:"test".into(),token_cap:1500,usd_cap:"0.003".into(),
            input_rate:"1".into(),output_rate:"2".into(),approved:true}).unwrap();
        let prompt="Xin chào 🧾";
        let before=std::fs::read(&path).unwrap();
        let projected=estimate(&path,"openai","test",prompt).unwrap();
        assert_eq!(projected["input_byte_based_estimate"],prompt.len()+128);
        assert_eq!(projected["estimated_tokens"],prompt.len()+640);
        assert!(projected.get("quote_id").is_none());
        assert!(estimate(&path,"openai","other",prompt).unwrap_err().contains("exact provider/model"));
        assert!(estimate(&path,"openai","test",&"x".repeat(2000)).is_err());
        assert_eq!(std::fs::read(&path).unwrap(),before);
        let ticket=quote(&path,"openai","test",prompt,true).unwrap();
        for key in ["policy_id","input_byte_based_estimate","output_limit","after_tokens","after_micros","token_cap","usd_cap_micros"]{
            assert_eq!(ticket[key],projected[key]);
        }
        assert_eq!(ticket["reserved_tokens"],projected["estimated_tokens"]);
        assert_eq!(ticket["reserved_micros"],projected["estimated_micros"]);
        let reservation=claim(&path,ticket["quote_id"].as_i64().unwrap(),"openai","test",prompt,true).unwrap();
        let used=estimate(&path,"openai","test",prompt).unwrap();
        assert_eq!(projected["affordable_runs"],2);
        assert_eq!(projected["limiting_budget"],"both");
        assert_eq!(used["affordable_runs"],1);
        assert_eq!(used["additional_runs"],0);
        assert_eq!(used["after_tokens"],reservation.reserved_tokens*2);
        assert_eq!(used["after_micros"],reservation.reserved_micros*2);
        assert_eq!(used["remaining_tokens"],1500-reservation.reserved_tokens*2);
        assert_eq!(used["remaining_micros"],3000-reservation.reserved_micros*2);
        assert!(estimate(&path,"openai","test",&"x".repeat(300)).unwrap_err().contains("budget exceeded"));
        std::fs::remove_dir_all(root).unwrap();
    }
    #[test]
    fn capacity_uses_whole_runs_and_rounds_each_component_per_quote(){
        let (root,path)=fixture();
        // "CSV" needs 131 input + 512 output tokens. Each component rounds to one micro-USD.
        for (cap,usd,runs,bound) in [
            (643,"0.10",1,"tokens"),
            (1285,"0.10",1,"tokens"),
            (1286,"0.10",2,"tokens"),
            (10000,"0.000005",2,"usd"),
            (1286,"0.000004",2,"both"),
            (643,"0.000002",1,"both"),
        ]{
            let current=configure(&path,Config{provider:"openai".into(),model:"demo".into(),token_cap:cap,
                usd_cap:usd.into(),input_rate:"0.000001".into(),output_rate:"0.000001".into(),approved:true}).unwrap();
            let before=std::fs::read(&path).unwrap();
            let result=estimate(&path,"openai","demo","CSV").unwrap();
            assert_eq!(result["policy_id"],current.id);
            assert_eq!(result["estimated_micros"],2);
            assert_eq!(result["affordable_runs"],runs);
            assert_eq!(result["additional_runs"],runs-1);
            assert_eq!(result["limiting_budget"],bound);
            assert_eq!(std::fs::read(&path).unwrap(),before);
        }
        std::fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn capacity_rechecks_ledger_and_rejects_unaffordable_runs(){
        let (root,path)=fixture();
        let save=|cap,usd:&str|configure(&path,Config{provider:"openai".into(),model:"test".into(),token_cap:cap,
            usd_cap:usd.into(),input_rate:"1".into(),output_rate:"2".into(),approved:true}).unwrap();
        save(10000,"0.002310");
        let read=||estimate(&path,"openai","test","CSV");
        let ticket=quote(&path,"openai","test","CSV",true).unwrap();
        assert_eq!(read().unwrap()["affordable_runs"],2);
        let reservation=claim(&path,ticket["quote_id"].as_i64().unwrap(),"openai","test","CSV",true).unwrap();
        assert_eq!(read().unwrap()["affordable_runs"],1);
        save(10000,"0.002309");
        let before=std::fs::read(&path).unwrap();
        assert_eq!(read().unwrap_err(),"Workspace USD budget exceeded");
        assert_eq!(std::fs::read(&path).unwrap(),before);
        save(1285,"1");
        assert_eq!(read().unwrap_err(),"Workspace token budget exceeded");
        save(10000,"1");
        assert_eq!(read().unwrap()["affordable_runs"],14);
        // A higher reported usage must decrease the next estimate; settlement never releases the minimum.
        settle(&path,&reservation,Some(&json!({"usage":{"prompt_tokens":1000,"completion_tokens":1,"total_tokens":1001}})),true).unwrap();
        assert_eq!(read().unwrap()["affordable_runs"],13);
        std::fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn expired_quote_and_missing_usage_remain_conservative(){
        let (root,path)=fixture();
        let mut config=Config{provider:"openai".into(),model:"test".into(),token_cap:10000,usd_cap:"0.01".into(),
            input_rate:"1".into(),output_rate:"2".into(),approved:false};
        assert!(configure(&path,config).is_err());
        config=Config{provider:"openai".into(),model:"test".into(),token_cap:10000,usd_cap:"0.01".into(),
            input_rate:"1".into(),output_rate:"2".into(),approved:true};
        configure(&path,config).unwrap();
        let prompt="private text for quote";
        let first=quote(&path,"openai","test",prompt,true).unwrap()["quote_id"].as_i64().unwrap();
        let database=connect(&path).unwrap();
        let hash:String=database.query_row("SELECT prompt_digest FROM cloud_quotes WHERE id=?1",[first],|row|row.get(0)).unwrap();
        assert_eq!(hash,digest(prompt));
        assert_ne!(hash,prompt);
        database.execute("UPDATE cloud_quotes SET expires_at=0 WHERE id=?1",[first]).unwrap();
        assert!(claim(&path,first,"openai","test",prompt,true).unwrap_err().contains("expired"));
        assert_eq!(state(&path).unwrap()["used_micros"],0);
        let next=quote(&path,"openai","test",prompt,true).unwrap()["quote_id"].as_i64().unwrap();
        assert!(claim(&path,next,"openai","test",prompt,false).is_err());
        let reservation=claim(&path,next,"openai","test",prompt,true).unwrap();
        let report=settle(&path,&reservation,Some(&json!({"choices":[{"message":{"content":"OK"}}]})),true).unwrap();
        assert_eq!(report["status"],"usage_unknown");
        assert_eq!(report["accounted_micros"],reservation.reserved_micros);
        assert!(settle(&path,&reservation,None,false).is_err());
        let partial=quote(&path,"openai","test","short",true).unwrap()["quote_id"].as_i64().unwrap();
        let reservation=claim(&path,partial,"openai","test","short",true).unwrap();
        let over=settle(&path,&reservation,Some(&json!({"usage":{"prompt_tokens":2000}})),false).unwrap();
        assert_eq!(over["status"],"usage_exceeded");
        assert_eq!(over["accounted_tokens"],2000);
        drop(database);std::fs::remove_dir_all(root).unwrap();
    }
}
