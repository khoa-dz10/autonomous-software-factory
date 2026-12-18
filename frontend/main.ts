interface Project { name: string; goal: string; stages: string[]; stage: number }
const native = (window as unknown as { __TAURI__?: { core: { invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> } } }).__TAURI__?.core;
const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
async function load(): Promise<void> {
 const projects: Project[] = native ? await native.invoke<Project[]>('list_projects') : await fetch('/api/projects').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}); const root = byId('projects'); root.replaceChildren();
 for (const p of projects) { const card=document.createElement('article'); const h=document.createElement('h3'); h.textContent=p.name; const goal=document.createElement('p'); goal.textContent=p.goal; const stages=document.createElement('ol'); for(const stage of p.stages){const li=document.createElement('li');li.textContent=stage;stages.append(li);} card.append(h,goal,stages);root.append(card); }
}
byId<HTMLFormElement>('form').addEventListener('submit',async event=>{event.preventDefault();const status=byId('status');try{if(native){const p=await native.invoke<Project>('create_project',{name:byId<HTMLInputElement>('name').value,goal:byId<HTMLTextAreaElement>('goal').value});status.textContent='Created: '+p.name;byId<HTMLFormElement>('form').reset();await load();return;}const response=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:byId<HTMLInputElement>('name').value,goal:byId<HTMLTextAreaElement>('goal').value})});const data=await response.json();status.textContent=response.ok?'Created: '+data.name:data.error;if(response.ok){byId<HTMLFormElement>('form').reset();await load();}}catch(error){status.textContent=String(error);}});
load().catch(()=>{byId('status').textContent='Connection error';});

interface CoreStatus { model_ready:boolean; engine_ready:boolean; skills_ready:boolean }
if(native){
 const section=document.createElement('section'); section.innerHTML='<h2>Local AI</h2><p id="core-state" role="status">Checking engine...</p><label for="ai-prompt">Prompt</label><textarea id="ai-prompt" rows="5" maxlength="1000"></textarea><button id="ai-run" type="button" disabled>Run local AI</button> <button id="ai-cancel" type="button" disabled>Cancel</button><pre id="ai-output" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>';
 byId('projects').after(section); const run=byId<HTMLButtonElement>('ai-run'); const output=byId('ai-output'); const cancel=byId<HTMLButtonElement>('ai-cancel'); cancel.addEventListener('click',async()=>{cancel.disabled=true;output.textContent='Cancelling local model...';try{await native.invoke('cancel_infer');}catch(e){output.textContent=String(e);}});
 native.invoke<CoreStatus>('core_status').then(s=>{byId('core-state').textContent=`Model: ${s.model_ready?'ready':'missing'} | Engine: ${s.engine_ready?'ready':'missing'} | Skills: ${s.skills_ready?'found':'missing'}`;run.disabled=!(s.model_ready&&s.engine_ready);}).catch(e=>{byId('core-state').textContent=String(e);});
 run.addEventListener('click',async()=>{const prompt=byId<HTMLTextAreaElement>('ai-prompt').value.trim();if(!prompt)return;run.disabled=true;cancel.disabled=false;output.textContent='Running local model...';try{output.textContent=await native.invoke<string>('local_infer',{prompt});}catch(e){output.textContent=String(e);}finally{run.disabled=false;cancel.disabled=true;}});
}


