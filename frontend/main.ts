interface Project { name: string; goal: string; stages: string[]; stage: number }
const native = (window as unknown as { __TAURI__?: { core: { invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> } } }).__TAURI__?.core;
const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
async function load(): Promise<void> {
 const projects: Project[] = native ? await native.invoke<Project[]>('list_projects') : await fetch('/api/projects').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}); const root = byId('projects'); root.replaceChildren();
 for (const p of projects) { const card=document.createElement('article'); const h=document.createElement('h3'); h.textContent=p.name; const goal=document.createElement('p'); goal.textContent=p.goal; const stages=document.createElement('ol'); for(const stage of p.stages){const li=document.createElement('li');li.textContent=stage;stages.append(li);} card.append(h,goal,stages);root.append(card); }
}
byId<HTMLFormElement>('form').addEventListener('submit',async event=>{event.preventDefault();const status=byId('status');try{if(native){const p=await native.invoke<Project>('create_project',{name:byId<HTMLInputElement>('name').value,goal:byId<HTMLTextAreaElement>('goal').value});status.textContent='Created: '+p.name;byId<HTMLFormElement>('form').reset();await load();return;}const response=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:byId<HTMLInputElement>('name').value,goal:byId<HTMLTextAreaElement>('goal').value})});const data=await response.json();status.textContent=response.ok?'Created: '+data.name:data.error;if(response.ok){byId<HTMLFormElement>('form').reset();await load();}}catch(error){status.textContent=String(error);}});
load().catch(()=>{byId('status').textContent='Connection error';});

