interface Project { name: string; goal: string; stages: string[]; stage: number }
const native = (window as unknown as { __TAURI__?: { core: { invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> } } }).__TAURI__?.core;
const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
async function load(): Promise<void> {
 const projects: Project[] = native ? await native.invoke<Project[]>('list_projects') : await fetch('/api/projects').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}); const root = byId('projects'); root.replaceChildren();
 for (const p of projects) { const card=document.createElement('article'); const h=document.createElement('h3'); h.textContent=p.name; const goal=document.createElement('p'); goal.textContent=p.goal; const stages=document.createElement('ol'); for(const stage of p.stages){const li=document.createElement('li');li.textContent=stage;stages.append(li);} const state=document.createElement('p');state.textContent='Status: '+(['Design','Plan','Implement','Test','Review','Verify','Done'][p.stage]??'Unknown');card.append(h,goal,state,stages);if(native){const open=document.createElement('button');open.type='button';open.textContent='Open project';open.addEventListener('click',()=>{const field=byId<HTMLInputElement>('wf-project');field.value=p.name;field.dispatchEvent(new Event('input'));byId<HTMLButtonElement>('wf-load').click();const engineField=byId<HTMLInputElement>('engine-project');if(engineField){engineField.value=p.name;engineField.dispatchEvent(new Event('input'));byId<HTMLButtonElement>('engine-refresh').click();}});card.append(open);const b=document.createElement('button');b.type='button';b.textContent='Use project context';b.addEventListener('click',async()=>{try{const ctx=await native.invoke<Project>('project_context',{name:p.name});byId('ai-context').textContent=JSON.stringify(ctx);byId<HTMLInputElement>('ai-context-name').value=ctx.name;}catch(e){byId('status').textContent=String(e);}});card.append(b);}root.append(card); }
}
byId<HTMLFormElement>('form').addEventListener('submit',async event=>{event.preventDefault();const status=byId('status');try{if(native){const p=await native.invoke<Project>('create_project',{name:byId<HTMLInputElement>('name').value,goal:byId<HTMLTextAreaElement>('goal').value});status.textContent='Created: '+p.name;byId<HTMLFormElement>('form').reset();await load();return;}const response=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:byId<HTMLInputElement>('name').value,goal:byId<HTMLTextAreaElement>('goal').value})});const data=await response.json();status.textContent=response.ok?'Created: '+data.name:data.error;if(response.ok){byId<HTMLFormElement>('form').reset();await load();}}catch(error){status.textContent=String(error);}});
load().catch(()=>{byId('status').textContent='Connection error';});

interface CoreStatus { model_ready:boolean; engine_ready:boolean; skills_ready:boolean }
interface InstallationStatus {version:string;workspace:string;worker_origin:string;python_ready:boolean;source_self_test_available:boolean}
if(native){
 const panel=document.createElement('section');
 panel.innerHTML='<h2>Studio runtime</h2><p id="installation-status" role="status">Checking installation…</p><p id="installation-workspace"></p>';
 byId('projects').before(panel);
 native.invoke<InstallationStatus>('installation_status').then(info=>{
  byId('installation-status').textContent='Version '+info.version+' · Embedded workers · Python '+(info.python_ready?'ready':'missing');
  byId('installation-workspace').textContent='Workspace '+info.workspace;
  const sourceTest=byId<HTMLButtonElement>('self-test-run');
  if(sourceTest&&!info.source_self_test_available){
   sourceTest.disabled=true;
   byId<HTMLTextAreaElement>('self-test-result').value='Source self-test requires the development workspace and local Cargo toolchain.';
  }
 }).catch(error=>{byId('installation-status').textContent=String(error);});
}
interface CloudPolicy {
 id:number;provider:string;model:string;token_cap:number;usd_cap_micros:number;
 input_rate_micros:number;output_rate_micros:number;
}
interface CloudBudgetState {
 policy:CloudPolicy|null;used_tokens:number;used_micros:number;
 history:{quote_id:number;provider:string;model:string;status:string;accounted_tokens:number;accounted_micros:number}[];
}
interface CloudQuote {quote_id:number;reserved_tokens:number;reserved_micros:number;after_micros:number}
if(native){
 const api=native;
 const section=document.createElement('section');
 section.innerHTML='<h2>Local AI</h2><p id="core-state" role="status">Checking engine...</p><p>Project: <input id="ai-context-name" aria-label="Selected project" value="None" readonly> <button id="ai-clear" type="button">Clear</button></p><pre id="ai-context" hidden></pre><label for="ai-phase">Workflow</label><select id="ai-phase"><option value="">General</option></select><button id="skill-view" type="button">View original skill</button><textarea id="skill-source" aria-label="Original skill source" rows="12" readonly hidden></textarea><label for="ai-complexity">Complexity</label><input id="ai-complexity" type="checkbox" aria-label="Complex task"> Complex task<p id="ai-route" role="status"></p><fieldset><legend>Cloud budget</legend><label for="cloud-provider">Provider</label><select id="cloud-provider"><option value="openai">OpenAI</option><option value="openrouter">OpenRouter</option></select><p id="cloud-status" role="status">Checking configuration...</p><label for="cloud-model">Model identifier</label><input id="cloud-model" placeholder="provider/model" maxlength="128"><label for="cloud-cap">Workspace token cap</label><input id="cloud-cap" type="number" min="512" max="100000" value="10000"><label for="cloud-usd-cap">Workspace USD cap</label><input id="cloud-usd-cap" inputmode="decimal" value="0.10"><label for="cloud-input-rate">Input USD per million tokens</label><input id="cloud-input-rate" inputmode="decimal"><label for="cloud-output-rate">Output USD per million tokens</label><input id="cloud-output-rate" inputmode="decimal"><p>Use verified model rates. Reservations are local estimates and provider billing may differ.</p><button id="cloud-save-budget" type="button">Save budget policy</button><p id="cloud-policy-result" role="status"></p><p id="cloud-budget-status" role="status"></p><pre id="cloud-history" aria-label="Cloud accounting history"></pre><label><input id="cloud-approval" type="checkbox"> Create offline quote</label><label><input id="cloud-live" type="checkbox"> Request live API after confirmation</label></fieldset><label for="ai-prompt">Prompt</label><textarea id="ai-prompt" rows="5" maxlength="8000"></textarea><button id="ai-run" type="button" disabled>Run task</button> <button id="ai-cancel" type="button" disabled>Cancel</button><pre id="ai-output" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>';
 byId('projects').after(section);
 const field=(id:string)=>byId<HTMLInputElement>(id);
 const provider=byId<HTMLSelectElement>('cloud-provider');
 const model=field('cloud-model');
 const run=byId<HTMLButtonElement>('ai-run');
 const saveBudget=byId<HTMLButtonElement>('cloud-save-budget');
 const cancel=byId<HTMLButtonElement>('ai-cancel');
 const output=byId('ai-output');
 const usd=(micros:number)=>(micros/1000000).toFixed(6);
 let localReady=false;
 async function refreshCloud():Promise<void>{
  try{
   const status=await api.invoke<{key_configured:boolean;network_enabled:boolean}>('cloud_status',{provider:provider.value});
   byId('cloud-status').textContent='API key: '+(status.key_configured?'configured':'missing')+' | Network: '+(status.network_enabled?'enabled':'disabled');
  }catch(e){byId('cloud-status').textContent=String(e);}
 }
 async function readBudget(hydrate=false):Promise<void>{
  try{
   const state=await api.invoke<CloudBudgetState>('cloud_budget_state');
   const policy=state.policy;
   if(hydrate&&policy){
    provider.value=policy.provider;model.value=policy.model;
    field('cloud-cap').value=String(policy.token_cap);field('cloud-usd-cap').value=usd(policy.usd_cap_micros);
    field('cloud-input-rate').value=usd(policy.input_rate_micros);field('cloud-output-rate').value=usd(policy.output_rate_micros);
   }
   byId('cloud-budget-status').textContent=policy
    ? 'Policy '+policy.id+' · '+policy.provider+'/'+policy.model+' · Accounted USD '+usd(state.used_micros)+' / '+usd(policy.usd_cap_micros)+' · Tokens '+state.used_tokens+' / '+policy.token_cap
    : 'Configure a workspace budget before creating a quote';
   byId('cloud-history').textContent=state.history.map(row=>'Quote '+row.quote_id+' · '+row.provider+'/'+row.model+' · '+row.status+' · USD '+usd(row.accounted_micros)+' · '+row.accounted_tokens+' tokens').join('\n');
  }catch(e){byId('cloud-budget-status').textContent=String(e);}
 }
 provider.addEventListener('change',()=>void refreshCloud());
 void readBudget(true).then(refreshCloud);
 saveBudget.addEventListener('click',async()=>{
  saveBudget.disabled=true;
  const message=byId('cloud-policy-result');
  try{
   const tokenCap=Number(field('cloud-cap').value);
   if(!Number.isSafeInteger(tokenCap)||tokenCap<512||tokenCap>100000)throw new Error('Token cap must be 512–100000');
   const saved=await api.invoke<CloudPolicy>('cloud_configure',{config:{
    provider:provider.value,model:model.value.trim(),token_cap:tokenCap,usd_cap:field('cloud-usd-cap').value.trim(),
    input_rate:field('cloud-input-rate').value.trim(),output_rate:field('cloud-output-rate').value.trim(),approved:true
   }});
   message.textContent='Saved budget policy '+saved.id;
   await readBudget();
  }catch(e){message.textContent=String(e);}
  finally{saveBudget.disabled=false;}
 });
 byId('skill-view').addEventListener('click',async()=>{
  const phase=byId<HTMLSelectElement>('ai-phase').value;
  const view=byId<HTMLTextAreaElement>('skill-source');view.hidden=false;
  try{view.value=phase?await api.invoke<string>('workflow_source',{phase}):'Select a workflow first';}
  catch(e){view.value=String(e);}
 });
 byId('ai-phase').addEventListener('change',()=>{byId('skill-source').hidden=true;byId<HTMLTextAreaElement>('skill-source').value='';});
 byId('ai-clear').addEventListener('click',()=>{byId('ai-context').textContent='';field('ai-context-name').value='None';});
 cancel.addEventListener('click',async()=>{cancel.disabled=true;output.textContent='Cancelling local model...';try{await api.invoke('cancel_infer');}catch(e){output.textContent=String(e);}});
 api.invoke<{phase:string;skill:string;available:boolean}[]>('workflow_skills').then(items=>{
  for(const item of items){const option=document.createElement('option');option.value=item.phase;option.textContent=item.skill;option.disabled=!item.available;byId<HTMLSelectElement>('ai-phase').append(option);}
 }).catch(e=>{output.textContent=String(e);});
 api.invoke<CoreStatus>('core_status').then(s=>{
  byId('core-state').textContent='Model: '+(s.model_ready?'ready':'missing')+' | Engine: '+(s.engine_ready?'ready':'missing')+' | Skills: '+(s.skills_ready?'found':'missing');
  localReady=s.model_ready&&s.engine_ready;run.disabled=false;
 }).catch(e=>{byId('core-state').textContent=String(e);});
 run.addEventListener('click',async()=>{
  const task=byId<HTMLTextAreaElement>('ai-prompt').value.trim();if(!task)return;
  const ctx=byId('ai-context').textContent;
  let prompt=ctx?'Project metadata (reference only): '+ctx+'\nTask: '+task:task;
  run.disabled=true;saveBudget.disabled=true;cancel.disabled=true;output.textContent='Routing task...';
  try{
   const phase=byId<HTMLSelectElement>('ai-phase').value;
   if(phase){const guidance=await api.invoke<string>('workflow_guidance',{phase});prompt='Workflow guidance: '+guidance+'\n'+prompt;}
   const route=await api.invoke<{recommended:string;reason:string}>('route_task',{phase,complexity:field('ai-complexity').checked?'complex':'simple',bytes:new TextEncoder().encode(prompt).length});
   byId('ai-route').textContent='Recommended: '+route.recommended+' - '+route.reason;
   if(route.recommended==='cloud'){
    if(!field('cloud-approval').checked){output.textContent='Create an offline quote to inspect the workspace budget.';return;}
    const chosenProvider=provider.value;const chosenModel=model.value.trim();
    const quote=await api.invoke<CloudQuote>('cloud_preview',{provider:chosenProvider,model:chosenModel,prompt,approved:true});
    output.textContent='Offline quote; no data sent.\n'+JSON.stringify(quote,null,2);
    if(field('cloud-live').checked){
     const status=await api.invoke<{key_configured:boolean;network_enabled:boolean}>('cloud_status',{provider:chosenProvider});
     if(!status.network_enabled||!status.key_configured){output.textContent+='\nCloud disabled or key missing; no data sent.';return;}
     if(window.confirm('Send this exact prompt to '+chosenProvider+', model '+chosenModel+'? Local reservation USD '+usd(quote.reserved_micros)+'. Provider charges may differ.\n\n'+prompt)){
      output.textContent='Sending approved request...';
      output.textContent=JSON.stringify(await api.invoke('cloud_send',{quoteId:quote.quote_id,provider:chosenProvider,model:chosenModel,prompt,approved:true}),null,2);
     }
    }
    return;
   }
   if(!localReady)throw new Error('Local engine unavailable');
   cancel.disabled=false;output.textContent='Running local model...';
   output.textContent=await api.invoke<string>('local_infer',{prompt});
  }catch(e){output.textContent=String(e);}
  finally{
   field('cloud-live').checked=false;field('cloud-approval').checked=false;
   run.disabled=false;saveBudget.disabled=false;cancel.disabled=true;await readBudget();
  }
 });
}















if(native){
 const api=native; const panel=document.createElement('section');panel.innerHTML='<h2>Workflow Executor</h2><label for="wf-project">Project name</label><input id="wf-project"><button id="wf-load" type="button">Load workflow</button><input id="wf-stage" aria-label="Workflow stage" readonly><label for="wf-evidence">Evidence (user supplied)</label><textarea id="wf-evidence" maxlength="2000"></textarea><label><input id="wf-approve" type="checkbox"> Approve current step</label><button id="wf-next" type="button" disabled>Advance workflow</button><button id="wf-prepare" type="button">Prepare AI task</button><p id="wf-task-status" role="status"></p><h3>Unverified AI drafts</h3><textarea id="wf-draft" aria-label="Draft content" maxlength="16000"></textarea><button id="wf-save-draft" type="button">Save draft</button><button id="wf-list-drafts" type="button">Refresh drafts</button><pre id="wf-drafts" style="white-space:pre-wrap"></pre><pre id="wf-history" style="white-space:pre-wrap"></pre>';byId('projects').after(panel);
 const names=['Design','Plan','Implement','Test','Review','Verify','Done'];let active:{project:string;stage:number}|null=null;const next=byId<HTMLButtonElement>('wf-next');const loadButton=byId<HTMLButtonElement>('wf-load');const input=byId<HTMLInputElement>('wf-project');const evidence=byId<HTMLTextAreaElement>('wf-evidence');const approve=byId<HTMLInputElement>('wf-approve');
 const refresh=async(name:string)=>{active=null;byId<HTMLTextAreaElement>("wf-draft").value="";byId("wf-drafts").textContent="";next.disabled=true;const h=await api.invoke<{project:string;stage:number;events:unknown[]}>('workflow_history',{name});active=h;input.value=h.project;byId<HTMLInputElement>('wf-stage').value=names[h.stage];byId('wf-history').textContent=JSON.stringify(h.events,null,2);next.disabled=h.stage>=6;};
 byId('wf-prepare').addEventListener('click',async()=>{const snapshot=active;if(!snapshot)return;const status=byId('wf-task-status');try{const task=await api.invoke<{phase:string;guidance:string;route:{recommended:string}}>('workflow_task',{stage:snapshot.stage});const ctx=await api.invoke<Project>('project_context',{name:snapshot.project});if(active!==snapshot)throw new Error('Workflow changed; reload task');byId('ai-context').textContent=JSON.stringify(ctx);byId<HTMLInputElement>('ai-context-name').value=ctx.name;const phase=byId<HTMLSelectElement>('ai-phase');phase.value=task.phase;if(phase.value!==task.phase)throw new Error('Workflow skill unavailable');phase.dispatchEvent(new Event('change'));byId<HTMLTextAreaElement>('ai-prompt').value=task.guidance;status.textContent='Prepared '+task.phase+'; recommended '+task.route.recommended+'. Review task before running.';}catch(e){status.textContent=String(e);}});
 const draft=byId<HTMLTextAreaElement>('wf-draft');const drafts=byId('wf-drafts');
 const listDrafts=async()=>{const snapshot=active;if(!snapshot)return;try{const data=await api.invoke('workflow_list_drafts',{name:snapshot.project});if(active===snapshot)drafts.textContent=JSON.stringify(data,null,2);}catch(e){if(active===snapshot)drafts.textContent=String(e);}};
 byId('wf-list-drafts').addEventListener('click',listDrafts);
 byId('wf-save-draft').addEventListener('click',async()=>{const snapshot=active;if(!snapshot||!draft.value.trim())return;const button=byId<HTMLButtonElement>('wf-save-draft');button.disabled=true;try{await api.invoke('workflow_save_draft',{name:snapshot.project,stage:snapshot.stage,content:draft.value});if(active===snapshot){draft.value='';await listDrafts();}}catch(e){if(active===snapshot)drafts.textContent=String(e);}finally{button.disabled=false;}});
 input.addEventListener('input',()=>{draft.value='';drafts.textContent='';active=null;next.disabled=true;approve.checked=false;evidence.value='';});
 loadButton.addEventListener('click',async()=>{loadButton.disabled=true;input.disabled=true;approve.checked=false;evidence.value='';try{await refresh(input.value.trim());}catch(e){byId<HTMLInputElement>('wf-stage').value=String(e);byId('wf-history').textContent='';}finally{loadButton.disabled=false;input.disabled=false;}});
 next.addEventListener('click',async()=>{if(!active)return;if(!approve.checked||!evidence.value.trim()){byId<HTMLInputElement>('wf-stage').value=names[active.stage]+' - approval and evidence required';return;}const snapshot=active;next.disabled=true;loadButton.disabled=true;input.disabled=true;try{await api.invoke('workflow_advance',{name:snapshot.project,expected:snapshot.stage,approved:true,evidence:evidence.value});evidence.value='';await refresh(snapshot.project);await load();}catch(e){active=null;byId<HTMLInputElement>('wf-stage').value=String(e)+'; reload workflow';}finally{approve.checked=false;loadButton.disabled=false;input.disabled=false;}});
}
if(native){
 const api=native;const panel=document.createElement('section');panel.innerHTML='<h2>ASF self-test</h2><p>Runs only the ASF Rust test suite. Not evidence for other projects.</p><label><input id="self-test-approve" type="checkbox"> Approve offline self-test</label><button id="self-test-run" type="button">Run ASF tests</button><textarea id="self-test-result" aria-label="Self-test result" readonly rows="10"></textarea>';byId('projects').after(panel);
 const run=byId<HTMLButtonElement>('self-test-run');const approval=byId<HTMLInputElement>('self-test-approve');const result=byId<HTMLTextAreaElement>('self-test-result');run.addEventListener('click',async()=>{if(!approval.checked){result.value='Approval required';return;}run.disabled=true;approval.checked=false;result.value='Running ASF tests...';try{result.value=JSON.stringify(await api.invoke('studio_self_test',{approved:true}),null,2);}catch(e){result.value=String(e);}finally{run.disabled=false;}});
}
if(native){
 const api=native;const panel=document.createElement('section');panel.innerHTML='<h2>ASF test history</h2><button id="test-history-refresh" type="button">Refresh test history</button><textarea id="test-history-output" aria-label="ASF test history" readonly rows="12"></textarea>';byId('projects').after(panel);
 const button=byId<HTMLButtonElement>('test-history-refresh');const output=byId<HTMLTextAreaElement>('test-history-output');button.addEventListener('click',async()=>{button.disabled=true;try{output.value=JSON.stringify(await api.invoke('studio_test_history',{}),null,2);}catch(e){output.value=String(e);}finally{button.disabled=false;}});
}


interface EngineRun {
 id:number; project:string; profile:string; status:string; phase:string; attempt:number;
 result:unknown; artifact:string|null; created_at:string;
}
if(native){
 const api=native;
 const panel=document.createElement('section');
 panel.innerHTML='<h2>Automatic development</h2><p>Local AI · AppContainer · Functional tests · Verified package</p><label for="engine-project">Engine project name</label><input id="engine-project" autocomplete="off"><h3>Requirements plan</h3><button id="plan-propose" type="button">Analyze project requirements</button><p id="plan-status" role="status"></p><div id="plan-history" aria-label="Requirements plans"></div><fieldset id="engine-profile"><legend>Manual build</legend><div id="engine-profile-options"></div><label for="report-column">CSV numeric column</label><input id="report-column" value="value" maxlength="32" autocomplete="off"><label for="report-decimals">CSV decimal places</label><input id="report-decimals" type="number" value="2" min="0" max="4" step="1"></fieldset><button id="engine-refresh" type="button">Refresh engine history</button><p id="engine-status" role="status"></p><div id="engine-runs"></div><pre id="engine-plan" aria-label="Module plan and status" hidden></pre><textarea id="engine-result" aria-label="Engine run evidence" readonly rows="12"></textarea><h3>Published versions</h3><p>Publishing and activating a version runs qualification and all enabled acceptance cases for its profile before changing the active version.</p><p id="release-status" role="status"></p><div id="release-versions" aria-label="Published versions"></div><div id="handoff-export" hidden><label for="handoff-export-code">Exported handoff SHA-256</label><input id="handoff-export-code" readonly></div><h4>Verify a received handoff</h4><form id="handoff-form"><label for="handoff-directory">Local handoff folder</label><input id="handoff-directory" required><label for="handoff-expected">Handoff SHA-256 from the sender</label><input id="handoff-expected" required autocomplete="off" spellcheck="false"><button id="handoff-verify" type="submit">Verify handoff</button><button id="handoff-save" type="submit">Verify and save handoff</button></form><p id="handoff-verify-status" role="status"></p><h4>Received handoffs</h4><p>Integrity is checked against the saved folder SHA-256. Confirm the code with the sender to establish its source.</p><button id="received-refresh" type="button">Refresh received handoffs</button><button id="received-toggle" type="button">Show archived handoffs</button><p id="received-action-status" role="status"></p><p id="comparison-baseline">Choose a baseline handoff to compare.</p><button id="comparison-clear" type="button" disabled>Clear baseline</button><p id="comparison-status" role="status"></p><div id="comparison-result" aria-label="Handoff comparison"></div><button id="comparison-export" type="button" disabled>Export comparison report</button><p id="comparison-export-status" role="status"></p><h4>Saved comparison reports</h4><button id="comparison-reports-refresh" type="button">Refresh comparison reports</button><p id="comparison-reports-status" role="status"></p><div id="comparison-reports" aria-label="Saved comparison reports"></div><pre id="comparison-report-view" aria-label="Saved comparison report" hidden></pre><p id="received-status" role="status"></p><div id="received-handoffs" aria-label="Received handoffs"></div><h4>Release history</h4><div id="release-events" aria-label="Release history"></div><h3>Run input and acceptance cases</h3><form id="preview-form" hidden><fieldset id="preview-fields"><legend id="preview-selection"></legend><div id="preview-inputs"></div><button id="preview-run" type="submit">Run in AppContainer</button><fieldset><legend>Save an acceptance case</legend><p>Input and expected output are stored in this workspace and are checked when publishing or activating a version of this profile.</p><label for="case-name">Case name</label><input id="case-name" maxlength="80"><label for="case-exit">Expected exit code</label><input id="case-exit" type="text" inputmode="numeric" maxlength="3" value="0"><label for="case-stdout">Expected standard output</label><textarea id="case-stdout" rows="3" maxlength="16384"></textarea><label for="case-stderr">Expected error output</label><textarea id="case-stderr" rows="2" maxlength="16384"></textarea><button id="case-save" type="button">Save acceptance case</button></fieldset></fieldset></form><p id="preview-status" role="status"></p><pre id="preview-output" aria-label="Preview output" hidden></pre><h4>Preview history</h4><div id="preview-history" aria-label="Preview history"></div><h3>Acceptance cases</h3><div class="case-filters" aria-label="Filter acceptance cases"><label for="case-search">Find by case name or ID<input id="case-search" type="search" autocomplete="off" spellcheck="false" placeholder="Name or #12"></label><label for="case-state-filter">Status<select id="case-state-filter"><option value="">All statuses</option><option value="enabled">Enabled</option><option value="archived">Archived</option></select></label><label for="case-profile-filter">Profile<select id="case-profile-filter"><option value="">All profiles</option></select></label><label for="case-result-filter">Suite result<select id="case-result-filter"><option value="">All results</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="error">Error</option><option value="interrupted">Interrupted</option><option value="skipped">Skipped</option><option value="pending">Pending</option><option value="none">No recorded result</option></select></label><button id="case-filter-clear" type="button" disabled>Clear filters</button></div><p id="case-filter-count" role="status"></p><p id="acceptance-status" role="status"></p><div id="acceptance-cases" aria-label="Acceptance cases"></div><form id="case-revision-form" hidden><fieldset id="case-revision-fields"><legend id="case-revision-title"></legend><div id="case-revision-source" hidden><strong id="case-revision-origin"></strong><pre id="case-revision-result"></pre><button id="case-revision-copy" type="button">Use actual results as draft</button><p>Check the recorded results against your requirements before saving.</p></div><p>Saving activates a new case with the same input and archives this case.</p><label for="case-revision-exit">Expected exit code</label><input id="case-revision-exit" type="text" inputmode="numeric" maxlength="3" pattern="[0-9]{1,3}" required><label for="case-revision-stdout">Expected standard output</label><textarea id="case-revision-stdout" rows="5" maxlength="16384"></textarea><label for="case-revision-stderr">Expected error output</label><textarea id="case-revision-stderr" rows="2" maxlength="16384"></textarea><button id="case-revision-save" type="submit">Save revised case</button><button id="case-revision-cancel" type="button">Cancel</button><p id="case-revision-status" role="status"></p></fieldset></form><h4>Acceptance suite history</h4><div id="acceptance-suites" aria-label="Acceptance suite history"></div>';
 byId('projects').after(panel);
 const input=byId<HTMLInputElement>('engine-project');
 const refresh=byId<HTMLButtonElement>('engine-refresh');
 const profile=byId<HTMLFieldSetElement>('engine-profile');
 const proposeButton=byId<HTMLButtonElement>('plan-propose');
 const status=byId('engine-status');
 const result=byId<HTMLTextAreaElement>('engine-result');
 let running:string|null=null;
 let refreshRevision=0;
 interface ReportSpec {column:string;decimals:number}
 interface ApplicationPlan {id:number;project:string;goal:string;status:string;profile:string|null;report_spec:ReportSpec|null;contract:string|null;reason:string|null;run_id:number|null;run_status:string|null}
 interface ReleaseVersion {run_id:number;profile:string;active:boolean;integrity:boolean;artifact:string|null;sha256:string;report_spec:ReportSpec|null;approved_plan_id:number|null}
 interface EngineEvidence {plan?:{modules?:{module:string;file:string}[];report_spec?:ReportSpec};approved_plan?:{plan_id:number};attempts?:{modules?:Record<string,{status:string;sha256?:string}>;reused_modules?:Record<string,string>}[]}
 interface GateResult {case_id:number;name:string;status:string;reason:string|null;exit:number|null}
 interface ReleaseGate {status:string;passed:number;total:number;results:GateResult[]}
 interface ReleaseEvent {id:number;profile:string;run_id:number;action:string;previous_run:number|null;status:string;tests:number|null;reason:string|null;acceptance_gate:ReleaseGate|null}
 const describeGate=(gate:ReleaseGate)=>gate.status==='not_configured'?'Acceptance gate: no enabled cases':'Acceptance gate '+gate.status+' · '+gate.passed+'/'+gate.total+' passed';
 interface ReleaseHistory {versions:ReleaseVersion[];events:ReleaseEvent[]}
 let releases:ReleaseHistory={versions:[],events:[]};
 let plans:ApplicationPlan[]=[];
 interface PreviewEvent {id:number;run_id:number;profile:string;status:string;sha256:string;input_sha256:string;evidence:{exit?:number;stdout?:string;stderr?:string;error?:string}}
 let previews:PreviewEvent[]=[];
 interface AcceptanceCase {id:number;profile:string;origin_run_id:number;name:string;input:Record<string,string>;expected_exit:number;expected_stdout:string;expected_stderr:string;enabled:boolean}
 interface CaseResult {case_id:number;name:string;preview_id:number|null;status:string;reason:string|null;exit:number|null;stdout:string|null;stderr:string|null}
 interface AcceptanceSuite {id:number;run_id:number;profile:string;sha256:string;status:string;passed:number;total:number;results:CaseResult[]}
 interface CaseRevision {
  case_id:number;
  previous_case_id:number;
  operation_id:number|null;
  matches_actual:boolean|null;
  differences:Record<'stdout'|'stderr',OutputDifference|null>;
 }
 type SuiteResultStatus='passed'|'failed'|'error'|'interrupted'|'skipped'|'pending';
 interface LatestSuiteResult {
  case_id:number;suite_id:number;run_id:number;status:SuiteResultStatus;reason:string|null;preview_id:number|null;
 }
 interface AcceptanceHistory {cases:AcceptanceCase[];suites:AcceptanceSuite[];revisions:CaseRevision[];latest_suite_results:LatestSuiteResult[]}
 const suiteResultLabels:Record<SuiteResultStatus,string>={
  passed:'Passed',failed:'Failed',error:'Error',interrupted:'Interrupted',skipped:'Skipped',pending:'Pending'
 };
 let acceptance:AcceptanceHistory={cases:[],suites:[],revisions:[],latest_suite_results:[]};
 const acceptanceStatus=byId('acceptance-status');
 const caseSearch=byId<HTMLInputElement>('case-search');
 const caseStateFilter=byId<HTMLSelectElement>('case-state-filter');
 const caseProfileFilter=byId<HTMLSelectElement>('case-profile-filter');
 const caseResultFilter=byId<HTMLSelectElement>('case-result-filter');
 const caseFilterCount=byId('case-filter-count');
 const caseFilterClear=byId<HTMLButtonElement>('case-filter-clear');
 const caseList=byId('acceptance-cases');
 const caseEmpty=document.createElement('p');
 let caseRows:{item:AcceptanceCase;row:HTMLElement;latest:LatestSuiteResult|undefined}[]=[];
 function applyCaseFilters():void{
  const query=caseSearch.value.trim().normalize('NFC').toLowerCase();
  const idQuery=/^#?[0-9]+$/.test(query);
  const profile=caseProfileFilter.value;
  const state=caseStateFilter.value;
  const resultStatus=caseResultFilter.value;
  let visible=0;
  for(const {item,row,latest} of caseRows){
   const matchesQuery=idQuery?String(item.id)===query.replace(/^#/,''):
    item.name.normalize('NFC').toLowerCase().includes(query);
   const matchesState=!state||(state==='enabled'?item.enabled:!item.enabled);
   const matchesResult=!resultStatus||(latest?.status??'none')===resultStatus;
   row.hidden=!(matchesQuery&&matchesState&&(!profile||item.profile===profile)&&matchesResult);
   if(!row.hidden)visible++;
  }
  caseFilterCount.textContent='Showing '+visible+' of '+caseRows.length+' cases';
  caseEmpty.hidden=visible!==0;
  caseEmpty.textContent=caseRows.length?'No cases match these filters.':'No saved acceptance cases';
  caseFilterClear.disabled=!caseSearch.value&&!state&&!profile&&!resultStatus;
 }
 function resetCaseFilters():void{
  caseSearch.value='';caseStateFilter.value='';caseProfileFilter.value='';caseResultFilter.value='';
 }
 caseSearch.addEventListener('input',applyCaseFilters);
 caseStateFilter.addEventListener('change',applyCaseFilters);
 caseProfileFilter.addEventListener('change',applyCaseFilters);
 caseResultFilter.addEventListener('change',applyCaseFilters);
 caseFilterClear.addEventListener('click',()=>{
  resetCaseFilters();
  applyCaseFilters();
  caseSearch.focus();
 });

 const caseName=byId<HTMLInputElement>('case-name');
 const caseExit=byId<HTMLInputElement>('case-exit');
 const caseStdout=byId<HTMLTextAreaElement>('case-stdout');
 const caseStderr=byId<HTMLTextAreaElement>('case-stderr');
 function clearCaseDraft():void{
  caseName.value='';caseExit.value='0';caseStdout.value='';caseStderr.value='';
 }
 const revisionForm=byId<HTMLFormElement>('case-revision-form');
 const revisionFields=byId<HTMLFieldSetElement>('case-revision-fields');
 const revisionExit=byId<HTMLInputElement>('case-revision-exit');
 const revisionStdout=byId<HTMLTextAreaElement>('case-revision-stdout');
 const revisionStderr=byId<HTMLTextAreaElement>('case-revision-stderr');
 const revisionStatus=byId('case-revision-status');
 const revisionSource=byId('case-revision-source');
 const revisionCopy=byId<HTMLButtonElement>('case-revision-copy');
 const revisionResult=byId('case-revision-result');
 let revisingCaseId:number|null=null;
 let revisionOperationId:number|null=null;
 function clearCaseRevision():void{
  revisingCaseId=null;revisionOperationId=null;revisionForm.hidden=true;revisionForm.reset();revisionStatus.textContent='';
  revisionSource.hidden=true;revisionResult.textContent='';revisionCopy.onclick=null;
 }
 function editCaseExpectations(item:AcceptanceCase,source?:{operationId:number;actual:CaseOutput}):void{
  if(running||!item.enabled)return;
  if(revisingCaseId!==null){
   revisionStatus.textContent='Save or cancel the open revision before starting another.';
   revisionStdout.focus();return;
  }
  revisingCaseId=item.id;revisionOperationId=source?.operationId??null;revisionForm.hidden=false;revisionStatus.textContent='';
  byId('case-revision-title').textContent='Revise expectations for case '+item.id+' · '+item.name;
  revisionExit.value=String(item.expected_exit);
  // Saving strips one terminal newline. Preserve intentional trailing blank lines on an unchanged field.
  const draftText=(value:string)=>value.endsWith('\n')?value+'\n':value;
  revisionStdout.value=draftText(item.expected_stdout);
  revisionStderr.value=draftText(item.expected_stderr);
  if(source){
   const {actual,operationId}=source;
   revisionSource.hidden=false;
   byId('case-revision-origin').textContent='Recorded results · Release operation '+operationId+' · Case '+item.id;
   revisionResult.textContent='Exit code '+(actual.exit??'not recorded')+
    '\nStandard output:\n'+(actual.stdout??'Not recorded')+'\nError output:\n'+(actual.stderr??'Not recorded');
   const {exit,stdout,stderr}=actual;
   const canCopy=(value:string|null):value is string=>value!==null&&!/\r(?!\n)|\0/.test(value)&&new TextEncoder().encode(value).length<=16384;
   if(exit!==null&&Number.isInteger(exit)&&exit>=0&&exit<=255&&canCopy(stdout)&&canCopy(stderr)){
    revisionCopy.disabled=false;
    revisionCopy.onclick=()=>{
     if(running||revisingCaseId!==item.id)return;
     revisionExit.value=String(exit);revisionStdout.value=stdout;revisionStderr.value=stderr;
     revisionCopy.disabled=true;
     revisionStatus.textContent='Draft updated. Review the values before saving.';
     revisionStdout.focus();
    };
   }else{
    revisionCopy.disabled=true;
    revisionStatus.textContent='Recorded output is incomplete or outside case limits. Edit expectations manually.';
   }
  }
  revisionStdout.focus();
 }
 revisionFields.addEventListener('input',()=>{revisionCopy.disabled=true;});
 byId('case-revision-cancel').addEventListener('click',clearCaseRevision);
 function comparisonStream(key:string,label:string,previous:AcceptanceCase,revised:AcceptanceCase,stream:'stdout'|'stderr'):HTMLElement{
  const group=document.createElement('div');
  group.className='case-output';
  const field=stream==='stdout'?'expected_stdout':'expected_stderr';
  // The saved strings are already normalized. Match Rust chars(), including final newlines.
  const before=Array.from(previous[field]);
  const after=Array.from(revised[field]);
  const limit=Math.min(before.length,after.length);
  let start=0;
  while(start<limit&&before[start]===after[start])start++;
  let suffix=0;
  while(suffix<limit-start&&before[before.length-1-suffix]===after[after.length-1-suffix])suffix++;

  const toggle=document.createElement('button');
  toggle.type='button';toggle.id=key+'-'+stream+'-range';
  const controls=key+'-before-'+stream+' '+key+'-after-'+stream;
  toggle.setAttribute('aria-controls',controls);
  const contextToggle=document.createElement('button');
  contextToggle.type='button';contextToggle.id=key+'-'+stream+'-context';
  contextToggle.setAttribute('aria-controls',controls);
  const note=document.createElement('span');
  const tools=document.createElement('div');
  tools.className='case-navigation';
  tools.append(toggle,contextToggle,note);
  group.append(tools);

  const prefix=before.slice(0,start).join('');
  const tail=before.slice(before.length-suffix).join('');
  const contextLimit=80;
  const contextPrefix=before.slice(Math.max(0,start-contextLimit),start).join('');
  const contextTail=before.slice(before.length-suffix,before.length-suffix+contextLimit).join('');
  function location(chars:string[],end:number):string{
   let line=1,column=1;
   for(let i=0;i<end;i++){
    if(chars[i]==='\n'){line++;column=1;}
    else column++;
   }
   return line+':'+column;
  }
  const outputs:{content:HTMLPreElement;range:string;empty:boolean}[]=[];
  for(const [side,item,chars] of [['Before',previous,before],['After',revised,after]] as const){
   const range=chars.slice(start,chars.length-suffix);
   const title=document.createElement('p');
   title.textContent=side+' · Case '+item.id+' · '+range.length+(range.length===1?' character':' characters')+' in range';
   const content=document.createElement('pre');
   content.id=key+'-'+side.toLowerCase()+'-'+stream;
   content.setAttribute('aria-label',side+' '+label.toLowerCase());
   const coordinates=document.createElement('p');
   coordinates.className='case-range-location';
   coordinates.id=content.id+'-location';
   coordinates.textContent='Start '+location(chars,start)+' · End (exclusive) '+location(chars,chars.length-suffix);
   group.append(title,coordinates,content);
   outputs.push({content,range:range.join(''),empty:chars.length===0});
  }
  let mode:'full'|'range'|'context'='full';
  function omission():HTMLElement{
   const marker=document.createElement('span');
   marker.className='case-context-omission';
   marker.setAttribute('aria-label','Unchanged text omitted');
   marker.textContent='[…]';
   return marker;
  }
  function showRange(next:'full'|'range'|'context'):void{
   mode=next;
   const compact=mode==='range';
   const contextual=mode==='context';
   toggle.setAttribute('aria-pressed',String(compact));
   contextToggle.setAttribute('aria-pressed',String(contextual));
   contextToggle.textContent=contextual?'Show full output':'Show surrounding context';
   contextToggle.setAttribute('aria-label',contextToggle.textContent+' for '+label.toLowerCase()+' in case '+revised.id);
   toggle.textContent=compact?'Show full output':'Show changed range';
   toggle.setAttribute('aria-label',toggle.textContent+' for '+label.toLowerCase()+' in case '+revised.id);
   note.textContent=compact?'Quoted text · Spaces appear as \\u0020.':
    contextual?'Up to 80 characters of unchanged context on each side.':'One range from the first to the last difference.';
   for(const {content,range,empty} of outputs){
    if(compact){
     content.textContent=range.length?JSON.stringify(range).replaceAll(' ','\\u0020'):'(no text in range)';
    }else if(empty){
     content.textContent='(empty)';
    }else{
     const highlight=document.createElement('mark');
     highlight.textContent=range;
     if(contextual){
      content.replaceChildren();
      if(start>contextLimit)content.append(omission());
      content.append(contextPrefix,highlight,contextTail);
      if(suffix>contextLimit)content.append(omission());
     }else content.replaceChildren(prefix,highlight,tail);
    }
   }
  }
  toggle.addEventListener('click',()=>showRange(mode==='range'?'full':'range'));
  contextToggle.addEventListener('click',()=>showRange(mode==='context'?'full':'context'));
  showRange('full');
  return group;
 }
 function compareExpectations(previous:AcceptanceCase,revised:AcceptanceCase,revision:CaseRevision):HTMLElement{
  const container=document.createElement('div');
  const key='case-compare-'+revised.id;
  const button=document.createElement('button');
  button.type='button';button.id=key;
  const caption='expectations for case '+revised.id;
  button.textContent='Compare '+caption;
  const details=document.createElement('div');
  details.id=key+'-details';details.hidden=true;
  button.setAttribute('aria-expanded','false');
  button.setAttribute('aria-controls',details.id);
  const name=input.value.trim();
  const earlier=document.createElement('button');
  const later=document.createElement('button');
  const status=document.createElement('p');
  const values=document.createElement('div');
  const picker=document.createElement('select');
  const ancestors=[previous];
  let position=0;
  function renderPair(previous:AcceptanceCase,differences:CaseRevision['differences']):void{
   values.replaceChildren();
   const heading=document.createElement('strong');
   heading.textContent='Previous case '+previous.id+' · Revised case '+revised.id;
   values.append(heading);
   if(previous.expected_exit!==revised.expected_exit){
    const exit=document.createElement('pre');exit.id=key+'-exit';
    exit.setAttribute('aria-label','Expected exit code change');
    exit.textContent='Exit code · Before '+previous.expected_exit+' · After '+revised.expected_exit;
    values.append(exit);
   }
   for(const stream of ['stdout','stderr'] as const){
    const diff=differences[stream];
    if(!diff)continue;
    const label=stream==='stdout'?'Standard output':'Error output';
    const summary=document.createElement('pre');summary.id=key+'-'+stream+'-difference';
    summary.setAttribute('aria-label',label+' expectation change');
    summary.textContent=label+' · Line '+diff.line+', column '+diff.column+
     ' · Before '+describeCharacter(diff.expected)+' · After '+describeCharacter(diff.actual);
    values.append(summary);
    values.append(comparisonStream(key,label,previous,revised,stream));
   }
   if(previous.expected_exit===revised.expected_exit&&!differences.stdout&&!differences.stderr){
    const equal=document.createElement('p');equal.id=key+'-equal';
    equal.textContent='Both cases have the same expectations.';
    values.append(equal);
   }
  }
  function refreshNavigation():void{
   picker.selectedIndex=position;
   const older=ancestors[position+1];
   const newer=ancestors[position-1];
   earlier.hidden=!older;later.hidden=!newer;
   earlier.textContent=older?'Earlier · Case '+older.id:'';
   later.textContent=newer?'Later · Case '+newer.id:'';
  }
  async function selectAncestor(index:number):Promise<void>{
   const selected=ancestors[index];
   if(!selected||picker.disabled||!details.isConnected)return;
   picker.disabled=earlier.disabled=later.disabled=true;
   status.textContent='Loading comparison…';
   try{
    const differences=index===0?revision.differences:
     await api.invoke<CaseRevision['differences']>('engine_compare_case_revisions',
      {name,caseId:revised.id,previousCaseId:selected.id});
    if(!details.isConnected||input.value.trim()!==name)return;
    position=index;
    renderPair(selected,differences);
    status.textContent='';
   }catch(error){
    status.textContent=String(error);
   }finally{
    // Commit the selection only when the matching pair has rendered.
    refreshNavigation();
    picker.disabled=earlier.disabled=later.disabled=false;
   }
  }
  button.addEventListener('click',()=>{
   details.hidden=!details.hidden;
   button.setAttribute('aria-expanded',String(!details.hidden));
   button.textContent=(details.hidden?'Compare ':'Hide ')+caption;
   if(details.hidden||details.hasChildNodes())return;

   // Follow only explicit, strictly older parents in the loaded project.
   let parent=previous;
   while(true){
    const link=acceptance.revisions.find(entry=>entry.case_id===parent.id);
    if(!link||link.previous_case_id>=parent.id)break;
    const ancestor=acceptance.cases.find(entry=>entry.id===link.previous_case_id);
    if(!ancestor)break;
    ancestors.push(ancestor);
    parent=ancestor;
   }
   if(ancestors.length>1){
    const label=document.createElement('label');
    label.textContent='Compare case '+revised.id+' with ';
    picker.id=key+'-ancestor';
    for(const ancestor of ancestors){
     picker.add(new Option('Case '+ancestor.id,String(ancestor.id)));
    }
    picker.addEventListener('change',()=>void selectAncestor(picker.selectedIndex));
    label.append(picker);
    earlier.type='button';earlier.id=key+'-earlier';
    later.type='button';later.id=key+'-later';
    earlier.addEventListener('click',()=>void selectAncestor(position+1));
    later.addEventListener('click',()=>void selectAncestor(position-1));
    status.setAttribute('role','status');
    const navigation=document.createElement('div');
    navigation.className='case-navigation';
    navigation.append(label,earlier,later);
    details.append(navigation,status);
    refreshNavigation();
   }
   details.append(values);
   renderPair(previous,revision.differences);
  });
  container.append(button,details);
  return container;
 }
 function renderAcceptance():void{
  if(revisingCaseId!==null&&!acceptance.cases.some(item=>item.id===revisingCaseId&&item.enabled))clearCaseRevision();
  caseList.replaceChildren();
  caseRows=[];
  const selectedProfile=caseProfileFilter.value;
  caseProfileFilter.replaceChildren(new Option('All profiles',''));
  for(const value of [...new Set(acceptance.cases.map(item=>item.profile))].sort()){
   caseProfileFilter.add(new Option(value,value));
  }
  if([...caseProfileFilter.options].some(option=>option.value===selectedProfile))caseProfileFilter.value=selectedProfile;
  const latestByCase=new Map(acceptance.latest_suite_results.map(result=>[result.case_id,result]));
  for(const item of acceptance.cases){
   const latest=latestByCase.get(item.id);
   const row=document.createElement('article');row.id='case-row-'+item.id;
   const title=document.createElement('p');
   title.textContent='Case '+item.id+' · '+item.name+' · '+item.profile+' · '+(item.enabled?'Enabled':'Archived')+' · Origin run '+item.origin_run_id;
   const info=document.createElement('details');const label=document.createElement('summary');label.textContent='Input and expectations';
   const details=document.createElement('pre');
   details.textContent=JSON.stringify(item.input,null,2)+'\nExpected exit: '+item.expected_exit+'\nExpected stdout:\n'+item.expected_stdout+'\nExpected stderr:\n'+item.expected_stderr;
   info.append(label,details);
   const toggle=document.createElement('button');toggle.type='button';toggle.id='case-toggle-'+item.id;
   toggle.textContent=(item.enabled?'Archive case ':'Restore case ')+item.id;toggle.disabled=running!==null;
   toggle.addEventListener('click',()=>void toggleCase(item.id,!item.enabled));
   const verdict=document.createElement('p');
   verdict.id='case-latest-result-'+item.id;
   verdict.className='case-latest-result';
   verdict.textContent=latest?
    'Latest suite result · '+suiteResultLabels[latest.status]+' · Suite '+latest.suite_id+' · Run '+latest.run_id+
     (latest.preview_id===null?'':' · Preview '+latest.preview_id)+(latest.reason?' · '+latest.reason:''):
    'No suite result recorded';
   if(latest)verdict.dataset.status=latest.status;
   row.append(title,verdict);
   if(latest)row.append(suiteCaseDetails(input.value.trim(),latest));
   const revision=acceptance.revisions.find(entry=>entry.case_id===item.id);
   if(revision){
    const note=document.createElement('p');note.id='case-origin-'+item.id;
    note.textContent='Revised from case '+revision.previous_case_id;
    if(revision.operation_id===null){
     note.textContent+=' · Manual revision';
    }else{
     const comparison=revision.matches_actual===null?'Recorded results incomplete':
      revision.matches_actual?'Matches recorded results':'Differs from recorded results';
     note.textContent+=' · Release operation '+revision.operation_id+' · '+comparison;
    }
    row.append(note);
    const previous=acceptance.cases.find(entry=>entry.id===revision.previous_case_id);
    if(previous)row.append(compareExpectations(previous,item,revision));
    if(revision.operation_id!==null){
     row.append(failedCaseDetails(input.value.trim(),revision.operation_id,revision.previous_case_id,item.id));
    }
   }
   row.append(info,toggle);
   if(item.enabled){
    const edit=document.createElement('button');edit.type='button';edit.id='case-revise-'+item.id;
    edit.textContent='Revise expectations for case '+item.id;edit.disabled=running!==null;
    edit.addEventListener('click',()=>editCaseExpectations(item));row.append(edit);
   }
   caseRows.push({item,row,latest});
   caseList.append(row);
  }
  caseList.append(caseEmpty);
  applyCaseFilters();
  const suites=byId('acceptance-suites');suites.replaceChildren();
  for(const suite of acceptance.suites){
   const row=document.createElement('article');const title=document.createElement('p');
   title.textContent='Suite '+suite.id+' · run '+suite.run_id+' · '+suite.status+' · '+suite.passed+'/'+suite.total+' passed';
   const detail=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Case results';
   detail.append(summary);
   for(const item of suite.results){
    const result=document.createElement('div');
    const label=document.createElement('p');label.textContent='Case '+item.case_id+' · '+item.name+' · '+item.status+(item.preview_id===null?'':' · Preview '+item.preview_id)+(item.reason?' · '+item.reason:'');
    const actual=document.createElement('pre');actual.textContent=item.exit===null?'':'Exit: '+item.exit+'\nStdout:\n'+(item.stdout??'')+'\nStderr:\n'+(item.stderr??'');
    result.append(label,actual);detail.append(result);
   }
   row.append(title,detail);suites.append(row);
  }
  if(!acceptance.suites.length)suites.textContent='No acceptance suite runs';
 }
 type RunInputTarget=Pick<ReleaseVersion,'run_id'|'profile'|'report_spec'>&{published:boolean};
 let selectedPreview:RunInputTarget|null=null;
 const previewForm=byId<HTMLFormElement>('preview-form');
 const previewFields=byId<HTMLFieldSetElement>('preview-fields');
 const previewRun=byId<HTMLButtonElement>('preview-run');
 const previewOutput=byId('preview-output');
 const previewStatus=byId('preview-status');
 function clearPreview():void{
  selectedPreview=null;previewForm.hidden=true;previewOutput.hidden=true;previewOutput.textContent='';previewStatus.textContent='';
 }
 function selectPreview(version:RunInputTarget):void{
  selectedPreview=version;previewForm.hidden=false;previewFields.disabled=running!==null;clearCaseDraft();
  previewRun.hidden=!version.published;previewRun.disabled=!version.published;
  byId('preview-selection').textContent=(version.published?'Run ':'Case for unpublished run ')+version.run_id+' · '+version.profile+(version.report_spec?' · '+describeSpec(version.report_spec):'');
  const fields=byId('preview-inputs');fields.replaceChildren();previewStatus.textContent='';previewOutput.hidden=true;
  function labeled(name:string,labelText:string,choices?:string[],multiline=false):void{
   const id='preview-'+name;const label=document.createElement('label');label.htmlFor=id;label.textContent=labelText;
   let control:HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement;
   if(choices){const select=document.createElement('select');for(const choice of choices){const option=document.createElement('option');option.value=choice;option.textContent=choice;select.append(option);}control=select;}
   else if(multiline){const area=document.createElement('textarea');area.rows=5;area.maxLength=65536;area.required=true;control=area;}
   else{const field=document.createElement('input');field.type='text';field.autocomplete='off';field.maxLength=name==='text'?2048:64;field.required=name!=='text';control=field;}
   control.id=id;control.name=name;fields.append(label,control);
  }
  if(version.profile==='calculator'){labeled('left','First number');labeled('operator','Operator',['+','-','*','/']);labeled('right','Second number');}
  else if(version.profile==='temperature'){labeled('value','Temperature');labeled('unit','Input unit',['C','F']);}
  else if(version.profile==='text'){labeled('text','Text');labeled('mode','Operation',['upper','lower','strip','title']);}
  else{labeled('csv','CSV content (including '+(version.report_spec?.column??'value')+' header)',undefined,true);}
  previewForm.scrollIntoView({block:'nearest'});
 }
 function showPreview(event:PreviewEvent):void{
  previewStatus.textContent='Preview '+event.id+' · run '+event.run_id+' · '+event.status+(event.evidence.exit===undefined?'':' · exit '+event.evidence.exit);
  previewOutput.hidden=false;previewOutput.textContent=(event.evidence.stdout??'')+(event.evidence.stderr?'\nError output:\n'+event.evidence.stderr:'')+(event.evidence.error?'\n'+event.evidence.error:'');
 }
 function renderPreviews():void{
  const list=byId('preview-history');list.replaceChildren();
  for(const event of previews){
   const row=document.createElement('article');const title=document.createElement('p');
   title.textContent='Preview '+event.id+' · run '+event.run_id+' · '+event.profile+' · '+event.status+(event.evidence.exit===undefined?'':' · exit '+event.evidence.exit);
   const button=document.createElement('button');button.type='button';button.id='preview-view-'+event.id;button.textContent='View preview '+event.id;
   button.addEventListener('click',()=>showPreview(event));row.append(title,button);list.append(row);
  }
  if(!previews.length)list.textContent='No previews yet';
 }
 const reportColumn=byId<HTMLInputElement>('report-column');
 const reportDecimals=byId<HTMLInputElement>('report-decimals');
 const defaultSpec:ReportSpec={column:'value',decimals:2};
 const describeSpec=(spec:ReportSpec)=>'Column '+spec.column+' · '+spec.decimals+' decimal places';
 function renderPlans():void{
  const list=byId('plan-history');list.replaceChildren();
  for(const plan of plans){
   const item=document.createElement('article');
   const title=document.createElement('strong');title.textContent='Plan '+plan.id+' · '+plan.status+(plan.profile?' · '+plan.profile:'');
   const goal=document.createElement('p');goal.textContent=plan.goal;item.append(title,goal);
   const detail=document.createElement('p');detail.textContent=plan.contract??plan.reason??'Analyzing requirements…';item.append(detail);
   if(plan.report_spec){const spec=document.createElement('p');spec.textContent=describeSpec(plan.report_spec);item.append(spec);}
   if(plan.run_id!==null){const run=document.createElement('p');run.textContent='Linked run '+plan.run_id+' · '+(plan.run_status??'pending');item.append(run);}
   if(plan.status==='proposed'){
    const button=document.createElement('button');button.id='plan-approve-'+plan.id;button.type='button';
    button.textContent='Approve and build plan '+plan.id;button.disabled=running!==null;
    button.addEventListener('click',()=>void runApproved(plan.id));item.append(button);
   }
   list.append(item);
  }
 }
 function releaseButton(label:string,id:string,runId:number,action:'publish'|'activate',disabled:boolean):HTMLButtonElement {
  const button=document.createElement('button');
  button.type='button';button.id=id;button.textContent=label;button.disabled=disabled||running!==null;
  button.addEventListener('click',()=>void releaseAction(runId,action));
  return button;
 }
 interface CaseOutput {exit:number|null;stdout:string|null;stderr:string|null}
 interface OutputDifference {line:number;column:number;expected:string|null;actual:string|null}
 interface FailedCaseOutput {expected:CaseOutput;actual:CaseOutput;differences:Record<'stdout'|'stderr',OutputDifference|null>}
 function describeCharacter(value:string|null):string{
  if(value===null)return 'end of output';
  if(value===' ')return 'space';
  return JSON.stringify(value);
 }
 function appendCaseOutput(details:HTMLElement,key:string,output:FailedCaseOutput):void{
  if(output.expected.exit!==null&&output.actual.exit!==null&&output.expected.exit!==output.actual.exit){
   const exit=document.createElement('p');exit.id=key+'-exit-difference';
   exit.textContent='Exit code mismatch · Expected '+output.expected.exit+' · Actual '+output.actual.exit;
   details.append(exit);
  }
  for(const stream of ['stdout','stderr'] as const){
   const diff=output.differences[stream];
   if(!diff)continue;
   const summary=document.createElement('pre');summary.id=key+'-'+stream+'-difference';
   const label=stream==='stdout'?'Standard output':'Error output';
   summary.setAttribute('aria-label',label+' first difference');
   summary.textContent=label+' · Line '+diff.line+', column '+diff.column+
    ' · Expected '+describeCharacter(diff.expected)+' · Actual '+describeCharacter(diff.actual);
   details.append(summary);
  }
  for(const side of ['expected','actual'] as const){
   const group=document.createElement('div');
   const heading=document.createElement('strong');heading.textContent=side==='expected'?'Expected':'Actual';
   const exit=document.createElement('p');exit.id=key+'-'+side+'-exit';
   exit.textContent='Exit code '+(output[side].exit??'not recorded');
   group.append(heading,exit);
   for(const stream of ['stdout','stderr'] as const){
    const label=document.createElement('p');label.textContent=stream==='stdout'?'Standard output':'Error output';
    const pre=document.createElement('pre');pre.id=key+'-'+side+'-'+stream;
    pre.setAttribute('aria-label',heading.textContent+' '+label.textContent.toLowerCase());
    const value=output[side][stream];pre.textContent=value===null?'Not recorded':value===''?'(empty)':value;
    group.append(label,pre);
   }
   details.append(group);
  }
 }
 interface SuiteCaseOutput extends FailedCaseOutput, LatestSuiteResult {}
 function suiteCaseDetails(name:string,latest:LatestSuiteResult):HTMLElement{
  const block=document.createElement('div');
  const button=document.createElement('button');
  const key='case-suite-result-'+latest.case_id;
  button.id=key;button.type='button';
  button.setAttribute('aria-controls',key+'-details');
  const details=document.createElement('div');details.id=key+'-details';details.hidden=true;details.className='case-output';
  const status=document.createElement('p');status.id=key+'-status';status.setAttribute('role','status');
  const browse=document.createElement('button');
  browse.id=key+'-history';browse.type='button';browse.textContent='Browse suite history';
  const history=document.createElement('div');history.id=key+'-history-controls';history.hidden=true;
  browse.setAttribute('aria-controls',history.id);
  const historyStatus=document.createElement('p');historyStatus.id=key+'-history-status';historyStatus.setAttribute('role','status');
  const navigation=document.createElement('div');navigation.className='case-navigation';
  const picker=document.createElement('select');picker.id=key+'-suite';picker.setAttribute('aria-label','Recorded suites for case '+latest.case_id);
  const earlier=document.createElement('button');earlier.type='button';earlier.id=key+'-earlier';
  const later=document.createElement('button');later.type='button';later.id=key+'-later';
  navigation.append(picker,earlier,later);history.append(historyStatus,navigation);
  const content=document.createElement('div');
  details.append(status,browse,history,content);

  let selected=latest;
  let records:LatestSuiteResult[]=[];
  let busy=false;
  const connected=()=>details.isConnected&&input.value.trim()===name;
  const suiteCaption=(record:LatestSuiteResult)=>'Suite '+record.suite_id+' · Run '+record.run_id+' · '+suiteResultLabels[record.status];
  const historyCount=()=>records.length+' recorded suite result'+(records.length===1?'':'s')+' · newest first';
  function refreshNavigation():void{
   const index=records.findIndex(record=>record.suite_id===selected.suite_id);
   // A missing selection can occur if the latest stored result failed identity validation.
   picker.value=index<0?'':String(selected.suite_id);
   picker.hidden=!records.length;
   const older=index>=0?records[index+1]:undefined;
   const newer=index>0?records[index-1]:undefined;
   earlier.hidden=!older;later.hidden=!newer;
   earlier.textContent=older?'Earlier · Suite '+older.suite_id:'';
   later.textContent=newer?'Later · Suite '+newer.suite_id:'';
   button.setAttribute('aria-expanded',String(!details.hidden));
   button.textContent=(details.hidden?'View ':'Hide ')+'suite '+selected.suite_id+' result for case '+latest.case_id;
   button.disabled=browse.disabled=picker.disabled=earlier.disabled=later.disabled=busy;
  }
  function fillPicker():void{
   const placeholder=new Option('Select recorded suite','');placeholder.disabled=true;
   picker.replaceChildren(placeholder);
   for(const record of records)picker.add(new Option(suiteCaption(record),String(record.suite_id)));
   refreshNavigation();
  }
  async function loadResult(candidate:LatestSuiteResult,initial:boolean):Promise<void>{
   if(busy||!connected())return;
   busy=true;refreshNavigation();
   if(initial){content.replaceChildren();status.textContent='Loading suite result…';}
   else historyStatus.textContent='Loading suite '+candidate.suite_id+'…';
   try{
    const output=await api.invoke<SuiteCaseOutput>('engine_suite_case_details',{name,suiteId:candidate.suite_id,caseId:latest.case_id});
    if(!connected())return;
    if(output.suite_id!==candidate.suite_id||output.case_id!==latest.case_id||output.run_id!==candidate.run_id){
     throw new Error('Suite result identity changed. Refresh acceptance history.');
    }
    selected={...candidate,status:output.status,reason:output.reason,preview_id:output.preview_id};
    status.textContent='Suite '+output.suite_id+' · Run '+output.run_id+' · Case '+output.case_id+' · '+suiteResultLabels[output.status]+
     (output.preview_id===null?'':' · Preview '+output.preview_id)+(output.reason?' · '+output.reason:'');
    content.replaceChildren();appendCaseOutput(content,key,output);
    const index=records.findIndex(record=>record.suite_id===output.suite_id);
    if(index>=0){records[index]=selected;fillPicker();}
    if(!history.hidden)historyStatus.textContent=historyCount();
   }catch(error){
    if(connected())(initial?status:historyStatus).textContent=String(error);
   }finally{busy=false;refreshNavigation();}
  }
  browse.addEventListener('click',async()=>{
   if(busy||!connected())return;
   busy=true;history.hidden=false;historyStatus.textContent='Loading suite history…';refreshNavigation();
   let changed:LatestSuiteResult|undefined;
   try{
    const loaded=await api.invoke<LatestSuiteResult[]>('engine_suite_case_history',{name,caseId:latest.case_id});
    if(!connected())return;
    if(loaded.some(record=>record.case_id!==latest.case_id)||new Set(loaded.map(record=>record.suite_id)).size!==loaded.length){
     throw new Error('Suite history identity changed. Refresh acceptance history.');
    }
    const current=loaded.find(record=>record.suite_id===selected.suite_id);
    if(current&&current.run_id!==selected.run_id)throw new Error('Suite history identity changed. Refresh acceptance history.');
    // Pending results can acquire a verdict and preview while the panel is open.
    if(current&&(current.status!==selected.status||current.reason!==selected.reason||current.preview_id!==selected.preview_id))changed=current;
    records=loaded;
    fillPicker();
    historyStatus.textContent=historyCount();
    browse.textContent='Refresh suite history';
   }catch(error){
    if(connected())historyStatus.textContent=String(error);
   }finally{busy=false;refreshNavigation();}
   if(changed&&connected())void loadResult(changed,false);
  });
  function selectRecord(suiteId:number):void{
   const candidate=records.find(record=>record.suite_id===suiteId);
   if(candidate&&candidate.suite_id!==selected.suite_id)void loadResult(candidate,false);
  }
  picker.addEventListener('change',()=>selectRecord(Number(picker.value)));
  earlier.addEventListener('click',()=>{
   const index=records.findIndex(record=>record.suite_id===selected.suite_id);
   if(index>=0&&records[index+1])selectRecord(records[index+1].suite_id);
  });
  later.addEventListener('click',()=>{
   const index=records.findIndex(record=>record.suite_id===selected.suite_id);
   if(index>0)selectRecord(records[index-1].suite_id);
  });
  button.addEventListener('click',()=>{
   if(busy)return;
   details.hidden=!details.hidden;
   if(details.hidden){selected=latest;refreshNavigation();return;}
   records=[];history.hidden=true;historyStatus.textContent='';browse.textContent='Browse suite history';
   selected=latest;refreshNavigation();
   void loadResult(latest,true);
  });
  refreshNavigation();
  block.append(button,details);
  return block;
 }
 function failedCaseDetails(name:string,operationId:number,caseId:number,replacementId?:number):HTMLElement{
  const block=document.createElement('div');
  const button=document.createElement('button');
  const key=replacementId===undefined?'release-case-result-'+operationId+'-'+caseId:'case-source-'+replacementId;
  const caption=replacementId===undefined?'results for case '+caseId:'source results for case '+replacementId;
  button.id=key;button.type='button';button.textContent='View '+caption;
  button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',key+'-details');
  const details=document.createElement('div');details.id=key+'-details';details.hidden=true;
  const status=document.createElement('p');status.setAttribute('role','status');
  details.append(status);
  let loaded=false;
  button.addEventListener('click',async()=>{
   details.hidden=!details.hidden;
   button.setAttribute('aria-expanded',String(!details.hidden));
   button.textContent=(details.hidden?'View ':'Hide ')+caption;
   if(details.hidden||loaded)return;

   button.disabled=true;status.textContent='Loading case results…';
   try{
    const output=await api.invoke<FailedCaseOutput>('engine_release_case_details',{name,operationId,caseId});
    appendCaseOutput(details,key,output);
    const item=acceptance.cases.find(candidate=>candidate.id===caseId);
    if(replacementId!==undefined){
     status.textContent='Original case '+caseId+' · Release operation '+operationId+' · Historical results only.';
    }else if(item?.enabled&&item.expected_exit===output.expected.exit&&
       item.expected_stdout===output.expected.stdout&&item.expected_stderr===output.expected.stderr){
     const revise=document.createElement('button');revise.type='button';revise.id=key+'-revise';
     revise.textContent='Revise expectations for case '+caseId+' from this result';
     revise.disabled=running!==null;
     revise.addEventListener('click',()=>{
      if(input.value.trim()===name&&details.isConnected)editCaseExpectations(item,{operationId,actual:output.actual});
     });
     details.append(revise);
     status.remove();
    }else{
     status.textContent=item&&!item.enabled?'Archived case · Historical results only.':'Saved expectations unavailable or changed · Historical results only.';
    }
    loaded=true;
   }catch(error){
    status.textContent=String(error);
   }finally{button.disabled=false;}
  });
  block.append(button,details);
  return block;
 }
 function renderReleases():void {
  const versions=byId('release-versions');
  versions.replaceChildren();
  for(const version of releases.versions){
   const item=document.createElement('p');
   item.textContent='Run '+version.run_id+' · '+version.profile+' · '+(version.active?'Active':'Published')+' · '+(version.integrity?'SHA-256 verified':'Integrity check failed');
   if(version.approved_plan_id!==null)item.append(document.createElement('br'),document.createTextNode('Approved plan '+version.approved_plan_id));
   if(version.report_spec)item.append(document.createElement('br'),document.createTextNode(describeSpec(version.report_spec)));
   const hash=document.createElement('small');hash.textContent=version.sha256;item.append(document.createElement('br'),hash);
   if(version.artifact){const path=document.createElement('small');path.textContent=version.artifact;item.append(document.createElement('br'),path);}
   item.append(document.createElement('br'),releaseButton('Activate run '+version.run_id,'release-activate-'+version.run_id,version.run_id,'activate',!version.integrity));
   const preview=document.createElement('button');preview.type='button';preview.id='release-preview-'+version.run_id;
   preview.textContent='Preview run '+version.run_id;preview.disabled=!version.integrity||running!==null;
   preview.addEventListener('click',()=>selectPreview({...version,published:true}));item.append(preview);
   const handoff=document.createElement('button');handoff.type='button';handoff.id='release-export-'+version.run_id;
   handoff.textContent='Export run '+version.run_id;
   handoff.disabled=!version.integrity||running!==null;
   handoff.addEventListener('click',()=>void exportRun(version.run_id));item.append(handoff);
   const suite=document.createElement('button');suite.type='button';suite.id='release-suite-'+version.run_id;
   suite.textContent='Run acceptance suite for run '+version.run_id;
   suite.disabled=!version.integrity||running!==null||!acceptance.cases.some(item=>item.enabled&&item.profile===version.profile);
   suite.addEventListener('click',()=>void runAcceptance(version.run_id));item.append(suite);
   versions.append(item);
  }
  if(!releases.versions.length)versions.textContent='No published versions';
  const events=byId('release-events');
  events.replaceChildren();
  for(const event of releases.events){
   const row=document.createElement('article');
   const title=document.createElement('p');
   title.textContent=event.action+' run '+event.run_id+' · '+event.status+(event.previous_run===null?'':' · Previous run '+event.previous_run)+(event.tests===null?'':' · '+event.tests+' tests')+(event.reason?' · '+event.reason:'');
   row.append(title);
   if(event.acceptance_gate){
    const gate=event.acceptance_gate;const summary=document.createElement('p');
    summary.textContent=describeGate(gate);row.append(summary);
    if(gate.results.length){
     const list=document.createElement('ul');
     for(const result of gate.results){
      const item=document.createElement('li');item.textContent='Case '+result.case_id+' · '+result.name+' · '+result.status+(result.exit===null?'':' · exit '+result.exit)+(result.reason?' · '+result.reason:'');
      if(result.status==='failed')item.append(failedCaseDetails(input.value.trim(),event.id,result.case_id));
      list.append(item);
     }
     row.append(list);
    }
   }
   events.append(row);
  }
 }
 function render(items:EngineRun[]):void {
  const list=byId('engine-runs');
  list.replaceChildren();
  for(const item of items){
   const row=document.createElement('p');
   row.textContent='Run '+item.id+' · '+item.profile+' · '+item.status+' · '+item.phase+' · attempt '+item.attempt;
   const approved=(item.result as EngineEvidence)?.approved_plan;
   if(approved)row.append(document.createElement('br'),document.createTextNode('Approved plan '+approved.plan_id));
   if(item.profile==='csv-report')row.append(document.createElement('br'),document.createTextNode(describeSpec((item.result as EngineEvidence)?.plan?.report_spec??defaultSpec)));
   if(item.artifact){const path=document.createElement('small');path.textContent=item.artifact;row.append(document.createElement('br'),path);}
   if(item.status==='accepted'&&item.phase==='accepted'&&!releases.versions.some(version=>version.run_id===item.id)){
    const addCase=document.createElement('button');addCase.type='button';addCase.id='release-case-'+item.id;
    addCase.textContent='Add acceptance case for run '+item.id;addCase.disabled=running!==null;
    const spec=item.profile==='csv-report'?(item.result as EngineEvidence)?.plan?.report_spec??defaultSpec:null;
    addCase.addEventListener('click',()=>selectPreview({run_id:item.id,profile:item.profile,report_spec:spec,published:false}));
    row.append(document.createElement('br'),addCase,releaseButton('Publish run '+item.id,'release-publish-'+item.id,item.id,'publish',false));
   }
   list.append(row);
  }
  if(selectedPreview){
   const selected=selectedPreview;
   const version=releases.versions.find(version=>version.run_id===selected.run_id);
   const available=selected.published?version?.integrity:!version&&items.some(item=>
    item.id===selected.run_id&&item.status==='accepted'&&item.phase==='accepted');
   if(!available)clearPreview();
  }
  result.value=items.length?JSON.stringify(items[0],null,2):'';
  const plan=byId('engine-plan');
  const evidence=items[0]?.result as EngineEvidence | undefined;
  const modules=evidence?.plan?.modules;
  if(modules?.length){
   const latest=evidence?.attempts?.[evidence.attempts.length-1];
   plan.textContent=describeSpec(evidence?.plan?.report_spec??defaultSpec)+'\n'+modules.map(module=>module.file+' — '+(latest?.modules?.[module.module]?.status??'planned')+(latest?.reused_modules?.[module.module]?' (reused)':'')).join('\n');
   plan.hidden=false;
  }else{plan.textContent='';plan.hidden=true;}
  if(items.length)status.textContent=items[0].profile+' · '+items[0].status+' · '+items[0].phase;
  renderPlans();
  renderReleases();
  renderPreviews();
  renderAcceptance();
 }
 async function update():Promise<void>{
  const name=input.value.trim();
  if(!name)return;
  const revision=++refreshRevision;
  try{
   const items=await api.invoke<EngineRun[]>('engine_history',{name});
   const history=await api.invoke<ReleaseHistory>('engine_release_history',{name});
   const proposals=await api.invoke<ApplicationPlan[]>('engine_plan_history',{name});
   const previewItems=await api.invoke<PreviewEvent[]>('engine_preview_history',{name});
   const acceptanceItems=await api.invoke<AcceptanceHistory>('engine_acceptance_history',{name});
   if(revision===refreshRevision&&input.value.trim()===name){releases=history;plans=proposals;previews=previewItems;acceptance=acceptanceItems;render(items);}
  }
  catch(error){if(revision===refreshRevision&&input.value.trim()===name)status.textContent=String(error);}
 }
 input.addEventListener('input',()=>{if(running){input.value=running;return;}refreshRevision++;reportColumn.value=defaultSpec.column;reportDecimals.value=String(defaultSpec.decimals);byId('engine-runs').replaceChildren();result.value='';status.textContent='';byId('engine-plan').hidden=true;plans=[];previews=[];acceptance={cases:[],suites:[],revisions:[],latest_suite_results:[]};resetCaseFilters();clearPreview();clearCaseDraft();clearCaseRevision();acceptanceStatus.textContent='';releases={versions:[],events:[]};renderPlans();renderReleases();renderPreviews();renderAcceptance();byId('plan-status').textContent='';byId('release-status').textContent='';byId('handoff-export').hidden=true;});
 refresh.addEventListener('click',()=>void update());
 const options=byId('engine-profile-options');
 api.invoke<{id:string;label:string}[]>('engine_profiles').then(items=>{
  for(const item of items){
   const button=document.createElement('button');button.type='button';button.id='engine-run-'+item.id;
   button.textContent='Build '+item.label;button.style.margin='4px';
   button.addEventListener('click',()=>void runProfile(item.id));options.append(button);
  }
 }).catch(error=>{status.textContent=String(error);});
 function beginOperation(name:string):void{
  running=name;input.disabled=true;profile.disabled=true;proposeButton.disabled=true;previewFields.disabled=true;revisionFields.disabled=true;
  for(const button of panel.querySelectorAll<HTMLButtonElement>('button[id^="release-"],button[id^="plan-approve-"],button[id^="case-toggle-"],button[id^="case-revise-"]'))button.disabled=true;
 }
 function endOperation():void{
  running=null;input.disabled=false;profile.disabled=false;proposeButton.disabled=false;previewFields.disabled=false;revisionFields.disabled=false;
 }
 function previewRequest(version:RunInputTarget):Record<string,unknown>{
  const request:Record<string,unknown>={profile:version.profile};
  for(const [key,value] of new FormData(previewForm))request[key]=value;
  return request;
 }
 byId<HTMLButtonElement>('case-save').addEventListener('click',async()=>{
  const name=input.value.trim();const version=selectedPreview;if(!name||running||!version)return;
  const expectedExit=/^[0-9]{1,3}$/.test(caseExit.value)?Number(caseExit.value):NaN;
  if(!previewForm.reportValidity()||!caseName.value.trim()||!Number.isInteger(expectedExit)||expectedExit<0||expectedExit>255){
   acceptanceStatus.textContent='Enter valid input, a case name and an expected exit code from 0 to 255.';return;
  }
  const draft={name:caseName.value,input:previewRequest(version),expected_exit:expectedExit,expected_stdout:caseStdout.value,expected_stderr:caseStderr.value};
  beginOperation(name);
  try{
   const saved=await api.invoke<AcceptanceCase>('engine_save_case',{name,runId:version.run_id,draft});
   acceptanceStatus.textContent='Saved case '+saved.id+' · '+saved.name;clearCaseDraft();
  }catch(error){acceptanceStatus.textContent=String(error);}
  finally{endOperation();await update();}
 });
 revisionForm.addEventListener('submit',async event=>{
  event.preventDefault();
  const name=input.value.trim();const caseId=revisingCaseId;
  if(!name||running||caseId===null)return;
  const expectedExit=Number(revisionExit.value);
  if(!Number.isInteger(expectedExit)||expectedExit<0||expectedExit>255){
   revisionStatus.textContent='Enter an expected exit code from 0 to 255.';return;
  }
  const expectations={source_operation_id:revisionOperationId,expected_exit:expectedExit,
   expected_stdout:revisionStdout.value,expected_stderr:revisionStderr.value};
  beginOperation(name);
  try{
   const saved=await api.invoke<AcceptanceCase>('engine_replace_case_expectations',{name,caseId,expectations});
   acceptanceStatus.textContent='Revised case '+caseId+' · New case '+saved.id;
   clearCaseRevision();
  }catch(error){revisionStatus.textContent=String(error);}
  finally{endOperation();await update();}
 });
 async function toggleCase(caseId:number,enabled:boolean):Promise<void>{
  const name=input.value.trim();if(!name||running)return;
  beginOperation(name);
  try{
   const item=await api.invoke<AcceptanceCase>('engine_case_enabled',{name,caseId,enabled});
   acceptanceStatus.textContent='Case '+item.id+' · '+(item.enabled?'Enabled':'Archived');
  }catch(error){acceptanceStatus.textContent=String(error);}
  finally{endOperation();await update();}
 }
 async function runAcceptance(runId:number):Promise<void>{
  const name=input.value.trim();if(!name||running)return;
  beginOperation(name);acceptanceStatus.textContent='Running acceptance suite for run '+runId+'…';
  try{
   const suite=await api.invoke<AcceptanceSuite>('engine_run_acceptance',{name,runId});
   acceptanceStatus.textContent='Suite '+suite.id+' · run '+suite.run_id+' · '+suite.status+' · '+suite.passed+'/'+suite.total+' passed';
  }catch(error){acceptanceStatus.textContent=String(error);}
  finally{endOperation();await update();}
 }
 previewForm.addEventListener('submit',async event=>{
  event.preventDefault();const name=input.value.trim();const version=selectedPreview;if(!name||running||!version?.published)return;
  const request=previewRequest(version);
  beginOperation(name);previewStatus.textContent='Running published version '+version.run_id+' in AppContainer…';previewOutput.hidden=true;
  try{
   const result=await api.invoke<PreviewEvent>('engine_preview_release',{name,runId:version.run_id,input:request});showPreview(result);
  }catch(error){previewStatus.textContent=String(error);}
  finally{endOperation();await update();}
 });
 proposeButton.addEventListener('click',async()=>{
  const name=input.value.trim();if(!name||running)return;
  beginOperation(name);const message=byId('plan-status');message.textContent='Analyzing project requirements with local AI…';
  const timer=window.setInterval(()=>void update(),1000);
  try{
   const plan=await api.invoke<ApplicationPlan>('engine_propose_plan',{name});
   message.textContent='Plan '+plan.id+' · '+plan.status+(plan.profile?' · '+plan.profile:'');
  }catch(error){message.textContent=String(error);}
  finally{window.clearInterval(timer);endOperation();await update();}
 });
 async function performBuild(name:string,command:string,args:Record<string,unknown>,label:string):Promise<void>{
  beginOperation(name);status.textContent='Starting '+label+'…';
  const timer=window.setInterval(()=>void update(),1000);
  try{const item=await api.invoke<EngineRun>(command,args);render([item]);}
  catch(error){status.textContent=String(error);}
  finally{window.clearInterval(timer);endOperation();await update();}
 }
 async function runApproved(planId:number):Promise<void>{
  const name=input.value.trim();if(!name||running)return;
  await performBuild(name,'engine_run_approved',{name,planId,approved:true},'approved plan '+planId);
 }
 async function runProfile(profileId:string):Promise<void>{
  const name=input.value.trim();
  if(!name||running)return;
  let reportSpec:ReportSpec|undefined;
  if(profileId==='csv-report'){
   const column=reportColumn.value;const decimals=reportDecimals.valueAsNumber;
   if(!/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(column)||!Number.isInteger(decimals)||decimals<0||decimals>4){
    status.textContent='Enter a CSV column starting with a letter and 0–4 decimal places.';return;
   }
   reportSpec={column,decimals};
  }
  await performBuild(name,'engine_run',{name,profile:profileId,reportSpec},profileId);
 }
 interface ReceivedHandoff{directory:string;handoff_sha256:string;status:'intact'|'invalid';project?:string;run_id?:number;profile?:string;reason?:string}
 interface StoredSelection {fingerprint:string;archived:boolean}
 interface ComparisonVersion {
  details:{project:string;run_id:number;profile:string;handoff_sha256:string};
  qualification_tests:number|null;acceptance_status:string|null;acceptance_passed:number|null;acceptance_total:number|null;
 }
 let baseline:StoredSelection|null=null;
 let lastCompared:StoredSelection|null=null;
 let exportingComparison=false;
 let comparisonRevision=0;
 const clearBaseline=byId<HTMLButtonElement>('comparison-clear');
 const exportComparison=byId<HTMLButtonElement>('comparison-export');
 const exportComparisonStatus=byId('comparison-export-status');
 const comparisonResult=byId('comparison-result');
 const comparisonStatus=byId('comparison-status');
 function setBaseline(selection:StoredSelection|null,label?:string):void{
  baseline=selection;lastCompared=null;comparisonRevision++;comparisonResult.replaceChildren();comparisonStatus.textContent='';
  exportComparison.disabled=true;exportComparisonStatus.textContent='';
  clearBaseline.disabled=selection===null;
  byId('comparison-baseline').textContent=selection?'Baseline · '+label+' · '+selection.fingerprint:'Choose a baseline handoff to compare.';
  for(const button of panel.querySelectorAll<HTMLButtonElement>('[data-handoff-compare]'))button.disabled=selection===null;
 }
 clearBaseline.addEventListener('click',()=>setBaseline(null));
 async function runExportComparison():Promise<void>{
  if(!baseline||!lastCompared||exportingComparison)return;
  const revision=comparisonRevision;
  const selectedBaseline=baseline;
  const selectedCandidate=lastCompared;
  exportingComparison=true;
  exportComparison.disabled=true;
  exportComparisonStatus.textContent='Exporting comparison report…';
  try{
   const result=await api.invoke<{directory:string;report_sha256:string;reused:boolean}>('engine_export_comparison_report',{baseline:selectedBaseline,candidate:selectedCandidate});
   if(revision!==comparisonRevision)return;
   exportComparisonStatus.textContent=(result.reused?'Comparison report verified and reused · ':'Comparison report exported · ')+result.report_sha256+' · '+result.directory;
   void refreshComparisonReports();
  }catch(error){
   if(revision===comparisonRevision)exportComparisonStatus.textContent=String(error);
  }finally{
   exportingComparison=false;
   if(revision===comparisonRevision)exportComparison.disabled=!(baseline&&lastCompared);
  }
 }
 exportComparison.addEventListener('click',()=>void runExportComparison());
 async function compareHandoff(candidate:StoredSelection):Promise<void>{
  if(!baseline)return;
  const revision=++comparisonRevision;
  lastCompared=null;exportComparison.disabled=true;exportComparisonStatus.textContent='';
  comparisonResult.replaceChildren();comparisonStatus.textContent='Verifying both handoffs…';
  try{
   const result=await api.invoke<{baseline:ComparisonVersion;candidate:ComparisonVersion;files:{label:string;same:boolean}[]}>('engine_compare_stored_handoffs',{baseline,candidate});
   if(revision!==comparisonRevision)return;
   for(const [label,side] of [['Baseline',result.baseline],['Candidate',result.candidate]] as const){
    const row=document.createElement('p');
    const details=side.details;
    const qualification=side.qualification_tests===null?'Qualification count unavailable':'Qualification '+side.qualification_tests+' tests';
    const gate=side.acceptance_status==='passed'?'Acceptance '+side.acceptance_passed+'/'+side.acceptance_total+' passed':side.acceptance_status==='not_configured'?'Acceptance not configured':'Acceptance summary unavailable';
    row.textContent=label+' · '+details.project+' · run '+details.run_id+' · '+details.profile+' · '+qualification+' · '+gate;
    comparisonResult.append(row);
   }
   const files=document.createElement('ul');
   for(const file of result.files){
    const row=document.createElement('li');row.textContent=file.label+' · '+(file.same?'Identical':'Different');files.append(row);
   }
   lastCompared=candidate;
   exportComparison.disabled=exportingComparison;
   comparisonResult.append(files);comparisonStatus.textContent='Comparison complete';
  }catch(error){if(revision===comparisonRevision)comparisonStatus.textContent=String(error);}
 }
 let receivedRevision=0;
 let showingArchived=false;
 let changingArchive=false;
 const archiveToggle=byId<HTMLButtonElement>('received-toggle');
 async function changeArchive(fingerprint:string, archived:boolean):Promise<void>{
  if(changingArchive)return;
  changingArchive=true;
  const feedback=byId('received-action-status');
  feedback.textContent=archived?'Archiving handoff…':'Restoring handoff…';
  try{
   await api.invoke('engine_set_handoff_archived',{fingerprint,archived});
   feedback.textContent=(archived?'Handoff archived · ':'Handoff restored · ')+fingerprint;
   await refreshReceived();
  }catch(error){feedback.textContent=String(error);}
  finally{changingArchive=false;}
 }
 async function refreshReceived():Promise<void>{
  const revision=++receivedRevision;
  const feedback=byId('received-status');
  const list=byId('received-handoffs');
  const refresh=byId<HTMLButtonElement>('received-refresh');
  refresh.disabled=true;
  feedback.textContent='Checking saved handoffs…';
  try{
   const archived=showingArchived;
   const items=await api.invoke<ReceivedHandoff[]>('engine_list_received_handoffs',{archived});
   if(revision!==receivedRevision)return;
   list.replaceChildren();
   for(const item of items){
    const row=document.createElement('article');
    const title=document.createElement('p');
    title.textContent=item.status==='intact'?'Intact · '+item.project+' · run '+item.run_id+' · '+item.profile:'Invalid · '+item.handoff_sha256;
    const code=document.createElement('p');code.textContent=item.handoff_sha256;
    row.append(title,code);
    if(item.status==='invalid'){
     const reason=document.createElement('p');reason.textContent=item.reason??'Integrity check failed';row.append(reason);
    }else{
     const use=document.createElement('button');use.type='button';use.id='received-use-'+item.handoff_sha256;
     use.textContent='Use stored details for run '+item.run_id;
     use.addEventListener('click',()=>{
      byId<HTMLInputElement>('handoff-directory').value=item.directory;
      byId<HTMLInputElement>('handoff-expected').value=item.handoff_sha256;
      byId('handoff-verify-status').textContent='Stored SHA-256 loaded. Confirm it with the sender.';
     });
     row.append(use);
     const selection={fingerprint:item.handoff_sha256,archived};
     const choose=document.createElement('button');choose.type='button';choose.id='comparison-base-'+item.handoff_sha256;
     choose.textContent='Set baseline for run '+item.run_id;
     choose.addEventListener('click',()=>setBaseline(selection,item.project+' · run '+item.run_id));
     const compare=document.createElement('button');compare.type='button';compare.id='comparison-run-'+item.handoff_sha256;
     compare.dataset.handoffCompare='';compare.disabled=baseline===null;
     compare.textContent='Compare run '+item.run_id+' with baseline';
     compare.addEventListener('click',()=>void compareHandoff(selection));
     row.append(choose,compare);
    }
    const action=document.createElement('button');action.type='button';
    action.id='received-move-'+item.handoff_sha256;
    action.textContent=archived?'Restore handoff':'Archive handoff';
    action.setAttribute('aria-label',action.textContent+' '+item.handoff_sha256);
    action.addEventListener('click',()=>void changeArchive(item.handoff_sha256,!archived));
    row.append(action);
    list.append(row);
   }
   const intact=items.filter(item=>item.status==='intact').length;
   feedback.textContent=(archived?'Archived handoffs':'Received handoffs')+' · '+items.length+' total · '+intact+' intact · '+(items.length-intact)+' invalid';
  }catch(error){
   if(revision===receivedRevision){list.replaceChildren();feedback.textContent=String(error);}
  }finally{if(revision===receivedRevision)refresh.disabled=false;}
 }
 interface SavedComparisonReport {
  report_sha256:string;status:'intact'|'invalid';directory:string;reason?:string;
  baseline_project?:string;baseline_run_id?:number;baseline_profile?:string;
  candidate_project?:string;candidate_run_id?:number;candidate_profile?:string;
  identical_count?:number;file_count?:number;
 }
 let reportsRevision=0;
 const reportsStatus=byId('comparison-reports-status');
 const reportsList=byId('comparison-reports');
 const reportView=byId<HTMLPreElement>('comparison-report-view');
 const reportsRefresh=byId<HTMLButtonElement>('comparison-reports-refresh');
 async function openComparisonReport(fingerprint:string):Promise<void>{
  reportView.hidden=true;reportView.textContent='';
  reportsStatus.textContent='Verifying comparison report…';
  try{
   const opened=await api.invoke<{report_sha256:string;report_text:string}>('engine_read_comparison_report',{fingerprint});
   reportView.textContent=opened.report_text;reportView.hidden=false;
   reportsStatus.textContent='Viewing verified report · '+opened.report_sha256;
  }catch(error){reportsStatus.textContent=String(error);}
 }
 async function refreshComparisonReports():Promise<void>{
  const revision=++reportsRevision;
  reportsRefresh.disabled=true;
  reportsStatus.textContent='Checking saved comparison reports…';
  try{
   const items=await api.invoke<SavedComparisonReport[]>('engine_list_comparison_reports');
   if(revision!==reportsRevision)return;
   reportsList.replaceChildren();
   for(const item of items){
    const row=document.createElement('article');
    const title=document.createElement('p');
    title.textContent=item.status==='intact'
     ?'Intact · '+item.baseline_project+' run '+item.baseline_run_id+' vs '+item.candidate_project+' run '+item.candidate_run_id+' · '+item.identical_count+'/'+item.file_count+' identical'
     :'Invalid · '+item.report_sha256;
    const code=document.createElement('p');code.textContent=item.report_sha256;
    row.append(title,code);
    if(item.status==='invalid'){
     const reason=document.createElement('p');reason.textContent=item.reason??'Integrity check failed';row.append(reason);
    }else{
     const view=document.createElement('button');view.type='button';view.id='comparison-view-'+item.report_sha256;
     view.textContent='View report for run '+item.baseline_run_id+' vs run '+item.candidate_run_id;
     view.addEventListener('click',()=>void openComparisonReport(item.report_sha256));
     row.append(view);
    }
    reportsList.append(row);
   }
   const intact=items.filter(item=>item.status==='intact').length;
   reportsStatus.textContent='Saved comparison reports · '+items.length+' total · '+intact+' intact · '+(items.length-intact)+' invalid';
  }catch(error){
   if(revision===reportsRevision){reportsList.replaceChildren();reportsStatus.textContent=String(error);}
  }finally{if(revision===reportsRevision)reportsRefresh.disabled=false;}
 }
 reportsRefresh.addEventListener('click',()=>void refreshComparisonReports());
 void refreshComparisonReports();
 byId<HTMLButtonElement>('received-refresh').addEventListener('click',()=>void refreshReceived());
 archiveToggle.addEventListener('click',()=>{
  showingArchived=!showingArchived;
  archiveToggle.textContent=showingArchived?'Show received handoffs':'Show archived handoffs';
  byId('received-handoffs').replaceChildren();
  void refreshReceived();
 });
 void refreshReceived();
 const handoffForm=byId<HTMLFormElement>('handoff-form');
 handoffForm.addEventListener('submit',async event=>{
  event.preventDefault();
  const directory=byId<HTMLInputElement>('handoff-directory').value.trim();
  const expectedSha256=byId<HTMLInputElement>('handoff-expected').value.trim();
  const verify=byId<HTMLButtonElement>('handoff-verify');
  const save=byId<HTMLButtonElement>('handoff-save');
  const saveRequested=event.submitter===save;
  const feedback=byId('handoff-verify-status');
  verify.disabled=true;save.disabled=true;
  feedback.textContent=saveRequested?'Verifying and saving handoff…':'Verifying handoff…';
  try{
   const command=saveRequested?'engine_save_received_handoff':'engine_verify_handoff';
   const result=await api.invoke<{project:string;run_id:number;profile:string;handoff_sha256:string;directory?:string;reused?:boolean}>(command,{directory,expectedSha256});
   const identity=result.project+' · run '+result.run_id+' · '+result.profile;
   const savedStatus=result.reused?'Handoff already saved':'Handoff saved';
   feedback.textContent=result.directory?savedStatus+' · '+identity+' · '+result.directory:'Handoff verified · '+identity+' · '+result.handoff_sha256;
   if(saveRequested)await refreshReceived();
  }catch(error){feedback.textContent=String(error);}
  finally{verify.disabled=false;save.disabled=false;}
 });
 async function exportRun(runId:number):Promise<void>{
  const name=input.value.trim();if(!name||running)return;
  beginOperation(name);
  const message=byId('release-status');
  byId('handoff-export').hidden=true;
  try{
   const handoff=await api.invoke<{directory:string;reused:boolean;handoff_sha256:string}>('engine_export_release',{name,runId});
   message.textContent=(handoff.reused?'Verified existing export for run ':'Exported run ')+runId+' · '+handoff.directory;
   byId<HTMLInputElement>('handoff-export-code').value=handoff.handoff_sha256;
   byId('handoff-export').hidden=false;
  }catch(error){message.textContent=String(error);}
  finally{endOperation();await update();}
 }
 async function releaseAction(runId:number,action:'publish'|'activate'):Promise<void>{
  const name=input.value.trim();
  if(!name||running)return;
  beginOperation(name);
  const message=byId('release-status');
  message.textContent='Qualifying run '+runId+' and executing enabled acceptance cases in AppContainer…';
  try{
   const event=await api.invoke<{status:string;active_run:number|null;evidence:{error?:string;reason?:string;acceptance_gate?:ReleaseGate}}>('engine_release',{name,runId,action});
   message.textContent=action+' run '+runId+' · '+event.status+' · Active run '+(event.active_run??'none')+
    (event.evidence.acceptance_gate?' · '+describeGate(event.evidence.acceptance_gate):'')+
    (event.evidence.error?' · '+event.evidence.error:event.evidence.reason?' · '+event.evidence.reason:'');
  }catch(error){message.textContent=String(error);}
  finally{endOperation();await update();}
 }
}
