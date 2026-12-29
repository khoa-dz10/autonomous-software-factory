import {t,bindText,bindValue,bindAriaLabel,rawText,rawValue,unbindValue,tForCurrentLanguage,initializeLanguage,applyTranslations} from './i18n.js';
import {arrangeStudio} from './studio-layout.js';
import {mountPromptWorkbench} from './prompt-workbench.js';
interface Project { name: string; goal: string; stages: string[]; stage: number }
const native = (window as unknown as { __TAURI__?: { core: { invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> } } }).__TAURI__?.core;
const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
initializeLanguage();
const workbench = native ? mountPromptWorkbench(byId('projects')) : null;
const uiText=(element:HTMLElement,key:string,parameters:Record<string,string|number>={})=>bindText(element,()=>t(key,parameters));
const phaseLabels: Record<string,string> = {
 design: 'Design',
 plan: 'Plan',
 implement: 'Implement',
 test: 'Test',
 debug: 'Debug',
 review: 'Review',
 verify: 'Verify',
};
function phaseName(phase:string):string {
 return Object.hasOwn(phaseLabels,phase) ? t(phaseLabels[phase]) : phase;
}

const knownErrors = new Set([
 'Unknown workflow phase',
 'Invalid complexity',
 'Workflow already complete',
 'Token cap must be 512–100000',
 'Local engine unavailable',
 'Workflow changed; reload task',
 'Workflow skill unavailable',
 'Invalid project',
 'Invalid project name',
 'Invalid workspace',
 'Project not found',
 'Project goal is required',
 'Test approval required',
 'Approval and bounded evidence required',
 'Invalid AI draft',
 'Local model unavailable',
 'Inference cancelled or timed out',
 'Invalid prompt length',
 'Invalid model identifier',
 'Configure a USD and token budget first',
 'Workspace token budget exceeded',
 'Workspace USD budget exceeded',
 'Invalid cloud prompt size',
 'Session token budget exceeded',
 'Empty model response',
 'Cloud quote expired',
 'Cloud quote already used',
 'Cloud quote changed; create a new quote',
 'Explicit cloud approval required',
 'Explicit plan approval required',
 'Explicit budget approval required',
 'Save a budget policy for this exact provider/model',
 'Enter a positive USD amount with at most six decimal places',
 'Suite result identity changed. Refresh acceptance history.',
 'Suite history identity changed. Refresh acceptance history.',
]);
function errorMessage(error: unknown): string {
 const message = error instanceof Error ? error.message : String(error);
 if (!knownErrors.has(message)) return String(error);
 return error instanceof Error ? t('Error: {message}', {message:t(message)}) : t(message);
}

function showError(element: HTMLElement, error: unknown): void {
 bindText(element, () => errorMessage(error));
}

function uiOption(key:string,value:string,parameters:Record<string,string|number>={}):HTMLOptionElement{
 const option=new Option('',value);uiText(option,key,parameters);return option;
}

async function load(): Promise<void> {
 const projects: Project[] = native ? await native.invoke<Project[]>('list_projects') : await fetch('/api/projects').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}); const root = byId('projects'); root.replaceChildren();
 for (const p of projects) { const card=document.createElement('article'); const h=document.createElement('h3'); h.textContent=p.name; const goal=document.createElement('p'); goal.textContent=p.goal; const stages=document.createElement('ol'); for(const stage of p.stages){const li=document.createElement('li');uiText(li,stage);stages.append(li);} const state=document.createElement('p');bindText(state,()=>t('Status: {status}',{status:t(['Design','Plan','Implement','Test','Review','Verify','Done'][p.stage]??'Unknown')}));card.append(h,goal,state,stages);if(native){const open=document.createElement('button');open.type='button';uiText(open,'Open project');open.addEventListener('click',()=>{const field=byId<HTMLInputElement>('wf-project');field.value=p.name;field.dispatchEvent(new Event('input'));byId<HTMLButtonElement>('wf-load').click();const engineField=byId<HTMLInputElement>('engine-project');if(engineField){engineField.value=p.name;engineField.dispatchEvent(new Event('input'));byId<HTMLButtonElement>('engine-refresh').click();}});card.append(open);const b=document.createElement('button');b.type='button';uiText(b,'Use project context');b.addEventListener('click',async()=>{try{const ctx=await native.invoke<Project>('project_context',{name:p.name});byId('ai-context').textContent=JSON.stringify(ctx);rawValue(byId<HTMLInputElement>('ai-context-name'),ctx.name);}catch(e){showError(byId('status'),e);}});card.append(b);}root.append(card); }
}
byId<HTMLFormElement>('form').addEventListener('submit',async event=>{event.preventDefault();const status=byId('status');try{if(native){const p=await native.invoke<Project>('create_project',{name:byId<HTMLInputElement>('name').value,goal:byId<HTMLTextAreaElement>('goal').value});uiText(status,'Created: {name}',{name:p.name});byId<HTMLFormElement>('form').reset();await load();return;}const response=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:byId<HTMLInputElement>('name').value,goal:byId<HTMLTextAreaElement>('goal').value})});const data=await response.json();if(response.ok)uiText(status,'Created: {name}',{name:data.name});else showError(status,data.error);if(response.ok){byId<HTMLFormElement>('form').reset();await load();}}catch(error){showError(status,error);}});
load().catch(()=>{uiText(byId('status'),'Connection error');});

interface CoreStatus { model_ready:boolean; engine_ready:boolean; skills_ready:boolean }
interface InstallationStatus {version:string;workspace:string;worker_origin:string;python_ready:boolean;source_self_test_available:boolean}
if(native){
 const panel=document.createElement('section');
 panel.innerHTML='<h2><span data-i18n="Studio runtime">Studio runtime</span></h2><p id="installation-status" role="status"><span data-i18n="Checking installation…">Checking installation…</span></p><p id="installation-workspace"></p>';
 byId('projects').before(panel);
 native.invoke<InstallationStatus>('installation_status').then(info=>{
  bindText(byId('installation-status'),()=>t('Version {version} · Embedded workers · Python {python}',{version:info.version,python:t(info.python_ready?'ready':'missing')}));
  uiText(byId('installation-workspace'),'Workspace {name}',{name:info.workspace});
  const sourceTest=byId<HTMLButtonElement>('self-test-run');
  if(sourceTest&&!info.source_self_test_available){
   sourceTest.disabled=true;
   bindValue(byId<HTMLTextAreaElement>('self-test-result'),()=>t('Source self-test requires the development workspace and local Cargo toolchain.'));
  }
 }).catch(error=>{showError(byId('installation-status'),error);});
}
interface CloudPolicy {
 id:number;provider:string;model:string;token_cap:number;usd_cap_micros:number;
 input_rate_micros:number;output_rate_micros:number;
}
interface CloudAccountingRecord {
 quote_id:number;provider:string;model:string;status:string;
 reserved_tokens:number;reserved_micros:number;accounted_tokens:number;accounted_micros:number;
 prompt_tokens:number|null;completion_tokens:number|null;total_tokens:number|null;
 reported_cost_micros:number|null;created_at:string;
}
interface CloudBudgetState {
 policy:CloudPolicy|null;used_tokens:number;used_micros:number;
 history:CloudAccountingRecord[];
}
interface CloudQuote {quote_id:number;reserved_tokens:number;reserved_micros:number;after_micros:number}
if(native){
 const api=native;
 const section=document.createElement('section');
 section.innerHTML='<h2><span data-i18n="Local AI">Local AI</span></h2><p id="core-state" role="status"><span data-i18n="Checking engine...">Checking engine...</span></p><p><span data-i18n="Project:">Project:</span> <input id="ai-context-name" aria-label="Selected project" data-i18n-aria-label="Selected project" value="None" readonly> <button id="ai-clear" type="button"><span data-i18n="Clear">Clear</span></button></p><pre id="ai-context" hidden></pre><label for="ai-phase"><span data-i18n="Workflow">Workflow</span></label><select id="ai-phase"><option value="" data-i18n="General">General</option></select><button id="skill-view" type="button"><span data-i18n="View original skill">View original skill</span></button><textarea id="skill-source" aria-label="Original skill source" data-i18n-aria-label="Original skill source" rows="12" readonly hidden></textarea><label for="ai-complexity"><span data-i18n="Complexity">Complexity</span></label><input id="ai-complexity" type="checkbox" aria-label="Complex task" data-i18n-aria-label="Complex task"> <span data-i18n="Complex task">Complex task</span><p id="ai-route" role="status"></p><fieldset><legend><span data-i18n="Cloud budget">Cloud budget</span></legend><label for="cloud-provider"><span data-i18n="Provider">Provider</span></label><select id="cloud-provider"><option value="openai" data-i18n="OpenAI">OpenAI</option><option value="openrouter" data-i18n="OpenRouter">OpenRouter</option></select><p id="cloud-status" role="status"><span data-i18n="Checking configuration...">Checking configuration...</span></p><label for="cloud-model"><span data-i18n="Model identifier">Model identifier</span></label><input id="cloud-model" placeholder="provider/model" data-i18n-placeholder="provider/model" maxlength="128"><label for="cloud-cap"><span data-i18n="Workspace token cap">Workspace token cap</span></label><input id="cloud-cap" type="number" min="512" max="100000" value="10000"><label for="cloud-usd-cap"><span data-i18n="Workspace USD cap">Workspace USD cap</span></label><input id="cloud-usd-cap" inputmode="decimal" value="0.10"><label for="cloud-input-rate"><span data-i18n="Input USD per million tokens">Input USD per million tokens</span></label><input id="cloud-input-rate" inputmode="decimal"><label for="cloud-output-rate"><span data-i18n="Output USD per million tokens">Output USD per million tokens</span></label><input id="cloud-output-rate" inputmode="decimal"><p><span data-i18n="Use verified model rates. Reservations are local estimates and provider billing may differ.">Use verified model rates. Reservations are local estimates and provider billing may differ.</span></p><button id="cloud-save-budget" type="button"><span data-i18n="Save budget policy">Save budget policy</span></button><p id="cloud-policy-result" role="status"></p><p id="cloud-budget-status" role="status"></p><h3 data-i18n="Cloud accounting history">Cloud accounting history</h3><button id="cloud-refresh-history" type="button"><span data-i18n="Refresh cloud accounting">Refresh cloud accounting</span></button><p id="cloud-history-status" role="status"></p><pre id="cloud-history" aria-label="Cloud accounting history" data-i18n-aria-label="Cloud accounting history" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><div id="cloud-history-details" hidden><label for="cloud-history-select" data-i18n="Accounting details">Accounting details</label><select id="cloud-history-select"><option value="" data-i18n="Select an accounting record">Select an accounting record</option></select><pre id="cloud-history-record" aria-label="Accounting details" data-i18n-aria-label="Accounting details" style="white-space:pre-wrap;overflow-wrap:anywhere" hidden></pre></div><label><input id="cloud-approval" type="checkbox"> <span data-i18n="Create offline quote">Create offline quote</span></label><label><input id="cloud-live" type="checkbox"> <span data-i18n="Request live API after confirmation">Request live API after confirmation</span></label></fieldset><details id="ai-help"><summary><span data-i18n="How Studio prepares a task">How Studio prepares a task</span></summary><p><span data-i18n="Choose a workflow to add its instructions. Review the prompt and selected project before running.">Choose a workflow to add its instructions. Review the prompt and selected project before running.</span></p><p><span data-i18n="Preview the prepared prompt, UTF-8 bytes and recommended route before running.">Preview the prepared prompt, UTF-8 bytes and recommended route before running.</span></p><p><span data-i18n="Clear the current project to omit its metadata.">Clear the current project to omit its metadata.</span></p><p><span data-i18n="The reply language adds a request to the prompt. The model decides how to respond.">The reply language adds a request to the prompt. The model decides how to respond.</span></p><p><span data-i18n="Review the full prompt in the confirmation dialog before sending it to a provider. Cancel to keep the quote offline.">Review the full prompt in the confirmation dialog before sending it to a provider. Cancel to keep the quote offline.</span></p></details><label for="ai-prompt"><span data-i18n="Prompt">Prompt</span></label><textarea id="ai-prompt" rows="5" maxlength="8000"></textarea><label for="ai-reply-language"><span data-i18n="Reply language">Reply language</span></label><select id="ai-reply-language"><option value="" data-i18n="Follow the prompt">Follow the prompt</option><option value="vi">Tiếng Việt</option><option value="en">English</option></select><button id="ai-preview" type="button" disabled><span data-i18n="Preview AI task">Preview AI task</span></button> <button id="ai-estimate" type="button" disabled><span data-i18n="Estimate cloud cost">Estimate cloud cost</span></button> <div id="ai-preview-panel" hidden><label for="ai-preview-prompt"><span data-i18n="Prepared prompt">Prepared prompt</span></label><textarea id="ai-preview-prompt" rows="8" readonly></textarea><p id="ai-preview-route" role="status"></p></div><p id="ai-preview-status" role="status"></p><p id="ai-estimate-status" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></p><fieldset id="ai-plan-budget" hidden><legend data-i18n="Plan similar runs">Plan similar runs</legend><p id="ai-capacity"></p><label for="ai-run-count" data-i18n="Planned runs (1–100000)">Planned runs (1–100000)</label><input id="ai-run-count" type="number" min="1" max="100000" step="1" value="1" aria-describedby="ai-plan-result"><p id="ai-plan-result" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></p><small data-i18n="Assumes the same prompt, model, rates and output limit. Planning does not reserve funds or start tasks.">Assumes the same prompt, model, rates and output limit. Planning does not reserve funds or start tasks.</small></fieldset><button id="ai-run" type="button" disabled><span data-i18n="Run task">Run task</span></button> <button id="ai-cancel" type="button" disabled><span data-i18n="Cancel">Cancel</span></button><pre id="ai-output" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>';
 byId('projects').after(section);
 const field=(id:string)=>byId<HTMLInputElement>(id);
 const promptField=byId<HTMLTextAreaElement>('ai-prompt');
 const replyLanguage=byId<HTMLSelectElement>('ai-reply-language');
 // A user edit takes ownership of the draft even if it matches the last suggestion.
 promptField.addEventListener('input',()=>unbindValue(promptField));
 const provider=byId<HTMLSelectElement>('cloud-provider');
 bindValue(field('ai-context-name'),()=>t('None'));
 const model=field('cloud-model');
 const run=byId<HTMLButtonElement>('ai-run');
 const saveBudget=byId<HTMLButtonElement>('cloud-save-budget');
 const preview=byId<HTMLButtonElement>('ai-preview');
 const estimate=byId<HTMLButtonElement>('ai-estimate');
 const estimateStatus=byId('ai-estimate-status');
 const budgetPlan=byId('ai-plan-budget');
 const runCount=byId<HTMLInputElement>('ai-run-count');
 type Estimate={
  policy_id:number;provider:string;model:string;input_byte_based_estimate:number;output_limit:number;
  estimated_tokens:number;estimated_micros:number;remaining_tokens:number;remaining_micros:number;
  affordable_runs:number;additional_runs:number;limiting_budget:'tokens'|'usd'|'both';
 };
 let activeEstimate:Estimate|null=null;
 function renderPlan():void {
  const cost=activeEstimate;
  if(!cost)return;
  const count=runCount.valueAsNumber;
  const result=byId('ai-plan-result');
  if(!Number.isSafeInteger(count)||count<1||count>100000){
   uiText(result,'Enter a whole number from 1 to 100000.');return;
  }
  const tokens=count*cost.estimated_tokens;
  const micros=count*cost.estimated_micros;
  const tokenGap=tokens-cost.estimated_tokens-cost.remaining_tokens;
  const usdGap=micros-cost.estimated_micros-cost.remaining_micros;
  const fits=count<=cost.affordable_runs;
  bindText(result,()=>t('Plan for {count} runs · {tokens} tokens · USD {amount}',{count,tokens,amount:usd(micros)})+'\n'+
   t(fits?'Within budget · Remaining tokens {tokens} · Remaining USD {amount}':'Over budget · Short by {tokens} tokens and USD {amount}',
    {tokens:fits?-tokenGap:Math.max(0,tokenGap),amount:usd(fits?-usdGap:Math.max(0,usdGap))}));
 }
 runCount.addEventListener('input',renderPlan);
 function showCapacity(cost:Estimate):void {
  activeEstimate=cost;
  const limitLabels={tokens:'Token budget',usd:'USD budget',both:'Both budgets'};
  bindText(byId('ai-capacity'),()=>t('Estimated runs including this one: {total} · Additional runs: {extra} · Limited by: {limit}',
   {total:cost.affordable_runs,extra:cost.additional_runs,limit:t(limitLabels[cost.limiting_budget])}));
  renderPlan();
  budgetPlan.hidden=false;
 }
 const previewPanel=byId('ai-preview-panel');
 const previewPrompt=byId<HTMLTextAreaElement>('ai-preview-prompt');
 const previewRoute=byId('ai-preview-route');
 const previewStatus=byId('ai-preview-status');
 const phaseField=byId<HTMLSelectElement>('ai-phase');
 const contextField=byId('ai-context');
 type Route={recommended:string;reason:string};
 type TaskInput={task:string;reply:string;context:string;phase:string;complexity:string;language:string};
 let ready=false;
 let busy=false;
 let savingBudget=false;
 let previewRevision=0;
 function updateTaskButtons():void {
  run.disabled=!ready||busy||savingBudget;
  preview.disabled=run.disabled;
  estimate.disabled=run.disabled;
 }
 function taskInput():TaskInput {
  return {task:promptField.value.trim(),reply:replyLanguage.value,context:contextField.textContent??'',
   phase:phaseField.value,complexity:field('ai-complexity').checked?'complex':'simple',language:document.documentElement.lang};
 }
 function sameInput(a:TaskInput,b:TaskInput):boolean {
  return JSON.stringify(a)===JSON.stringify(b);
 }
 function clearPreview():void {
  previewPanel.hidden=true;
  rawValue(previewPrompt,'');
  rawText(previewRoute,'');
  rawText(estimateStatus,'');
  activeEstimate=null;
  budgetPlan.hidden=true;
  rawText(byId('ai-capacity'),'');
  rawText(byId('ai-plan-result'),'');
 }
 function invalidatePreview():void {
  previewRevision++;
  if(!previewPanel.hidden||previewStatus.textContent||estimateStatus.textContent){
   clearPreview();
   uiText(previewStatus,'Task changed. Preview again.');
  }
 }
 for(const element of [promptField,replyLanguage,phaseField,field('ai-complexity'),provider,model]){
  element.addEventListener('input',invalidatePreview);
  element.addEventListener('change',invalidatePreview);
 }
 byId('app-language').addEventListener('change',invalidatePreview);
 new MutationObserver(invalidatePreview).observe(contextField,{childList:true,characterData:true,subtree:true});
 async function prepareTask(input:TaskInput,render:ReturnType<typeof tForCurrentLanguage>) {
  let prompt=input.context
   ? render('Project metadata (reference only): {context}',{context:input.context})+'\n'+render('Task: {task}',{task:input.task})
   : input.task;
  if(input.reply==='vi')prompt+='\n\nHãy trả lời bằng tiếng Việt.';
  if(input.reply==='en')prompt+='\n\nPlease respond in English.';
  if(input.phase){
   const guidance=await api.invoke<string>('workflow_guidance',{phase:input.phase});
   prompt=render('Workflow guidance: {guidance}',{guidance:render(guidance)})+'\n'+prompt;
  }
  const bytes=new TextEncoder().encode(prompt).length;
  const route=await api.invoke<Route>('route_task',{phase:input.phase,complexity:input.complexity,bytes});
  return {prompt,bytes,route};
 }
 function showPrepared(prepared:Awaited<ReturnType<typeof prepareTask>>,status:string):void {
  rawValue(previewPrompt,prepared.prompt);
  previewPanel.hidden=false;
  bindText(previewRoute,()=>t('{bytes} UTF-8 bytes · {target} · {reason}',{bytes:prepared.bytes,target:t(prepared.route.recommended),reason:t(prepared.route.reason)}));
  uiText(previewStatus,status);
 }
 async function previewTask(withEstimate:boolean):Promise<void>{
  const input=taskInput();
  clearPreview();
  if(!input.task){uiText(previewStatus,'Enter a prompt to preview.');return;}
  const revision=++previewRevision;
  const render=tForCurrentLanguage();
  const chosenProvider=provider.value;const chosenModel=model.value.trim();
  const stillCurrent=()=>revision===previewRevision&&sameInput(input,taskInput())&&chosenProvider===provider.value&&chosenModel===model.value.trim();
  busy=true;updateTaskButtons();saveBudget.disabled=true;uiText(previewStatus,'Preparing task preview...');
  try{
   const prepared=await prepareTask(input,render);
   if(!stillCurrent()){
    uiText(previewStatus,'Task changed. Preview again.');return;
   }
   showPrepared(prepared,'Task preview ready. No request sent.');
   if(!withEstimate)return;
   if(prepared.route.recommended!=='cloud'){uiText(estimateStatus,'Local route. No cloud cost estimated.');return;}
   uiText(estimateStatus,'Calculating cloud estimate...');
   try{
    const cost=await api.invoke<Estimate>('cloud_estimate',{provider:chosenProvider,model:chosenModel,prompt:prepared.prompt});
    if(!stillCurrent())return;
    showCapacity(cost);
    bindText(estimateStatus,()=>t('Estimate only (policy {id}, {model}). No quote or request created.',{id:cost.policy_id,model:cost.provider+'/'+cost.model})+'\n'+
     t('Input estimate {input} · Output limit {output} · Total {total} tokens',{input:cost.input_byte_based_estimate,output:cost.output_limit,total:cost.estimated_tokens})+'\n'+
     t('Estimated USD {amount} · Remaining USD {remaining} · Remaining tokens {tokens}',{amount:usd(cost.estimated_micros),remaining:usd(cost.remaining_micros),tokens:cost.remaining_tokens}));
   }catch(e){if(stillCurrent())showError(estimateStatus,e);}

  }catch(e){
   if(stillCurrent())showError(previewStatus,e);
   else uiText(previewStatus,'Task changed. Preview again.');
  }finally{busy=false;saveBudget.disabled=false;updateTaskButtons();}
 }
 preview.addEventListener('click',()=>void previewTask(false));
 estimate.addEventListener('click',()=>void previewTask(true));
 const cancel=byId<HTMLButtonElement>('ai-cancel');
 const output=byId('ai-output');
 const usd=(micros:number)=>(micros/1000000).toFixed(6);
 let localReady=false;
 async function refreshCloud():Promise<void>{
  try{
   const status=await api.invoke<{key_configured:boolean;network_enabled:boolean}>('cloud_status',{provider:provider.value});
   bindText(byId('cloud-status'),()=>t('API key: {key} | Network: {network}',{key:t(status.key_configured?'configured':'missing'),network:t(status.network_enabled?'enabled':'disabled')}));
  }catch(e){showError(byId('cloud-status'),e);}
 }
 const historyRefresh=byId<HTMLButtonElement>('cloud-refresh-history');
 const historySelect=byId<HTMLSelectElement>('cloud-history-select');
 const historyStatus=byId('cloud-history-status');
 const historyRecord=byId('cloud-history-record');
 const historyDetails=byId('cloud-history-details');
 let accountingRecords:CloudAccountingRecord[]=[];
 let budgetRevision=0;
 function showAccountingRecord():void {
  const row=accountingRecords.find(item=>String(item.quote_id)===historySelect.value);
  historyRecord.hidden=!row;
  if(!row){rawText(historyRecord,'');return;}
  bindText(historyRecord,()=>{
   const recordedTokens=(value:number|null)=>value==null?t('Not recorded'):String(value);
   const reported=row.reported_cost_micros;
   const digits=reported!=null&&Number.isSafeInteger(reported)?String(reported).padStart(7,'0'):null;
   const reportedAmount=reported==null?t('Not recorded'):
    digits?'USD '+digits.slice(0,-6)+'.'+digits.slice(-6):t('Outside exact display range');
   return [
    t('Quote {id} · {model} · {status}',{id:row.quote_id,model:row.provider+'/'+row.model,status:t(row.status)}),
    t('Created at (UTC): {time}',{time:row.created_at}),
    t('Reserved: {tokens} tokens · USD {amount}',{tokens:row.reserved_tokens,amount:usd(row.reserved_micros)}),
    t('Accounted: {tokens} tokens · USD {amount}',{tokens:row.accounted_tokens,amount:usd(row.accounted_micros)}),
    t('Reported tokens · Input {input} · Output {output} · Total {total}',{input:recordedTokens(row.prompt_tokens),output:recordedTokens(row.completion_tokens),total:recordedTokens(row.total_tokens)}),
    t('Provider-reported cost: {amount}',{amount:reportedAmount})
   ].join('\n');
  });
 }
 function showAccountingHistory(records:CloudAccountingRecord[]):void {
  const selected=historySelect.value;
  accountingRecords=records;
  historySelect.length=1;
  for(const row of records){
   const option=document.createElement('option');
   option.value=String(row.quote_id);
   option.textContent=`#${row.quote_id} · ${row.provider}/${row.model}`;
   historySelect.append(option);
  }
  historySelect.value=records.some(row=>String(row.quote_id)===selected)?selected:'';
  historyDetails.hidden=records.length===0;
  bindText(byId('cloud-history'),()=>records.map(row=>
   t('Quote {id} · {model} · {status} · USD {amount} · {tokens} tokens',{
    id:row.quote_id,model:row.provider+'/'+row.model,status:t(row.status),
    amount:usd(row.accounted_micros),tokens:row.accounted_tokens
   })).join('\n'));
  showAccountingRecord();
 }
 historySelect.addEventListener('change',showAccountingRecord);
 historyRefresh.addEventListener('click',()=>void readBudget());
 async function readBudget(hydrate=false):Promise<void>{
  const revision=++budgetRevision;
  historyRefresh.disabled=true;
  uiText(historyStatus,'Loading cloud accounting…');
  try{
   const state=await api.invoke<CloudBudgetState>('cloud_budget_state');
   if(revision!==budgetRevision)return;
   const policy=state.policy;
   if(hydrate&&policy){
    if(provider.value!==policy.provider||model.value!==policy.model)invalidatePreview();
    provider.value=policy.provider;model.value=policy.model;
    field('cloud-cap').value=String(policy.token_cap);field('cloud-usd-cap').value=usd(policy.usd_cap_micros);
    field('cloud-input-rate').value=usd(policy.input_rate_micros);field('cloud-output-rate').value=usd(policy.output_rate_micros);
   }
   bindText(byId('cloud-budget-status'),()=>policy
    ? t('Policy {id} · {model} · Accounted USD {used} / {cap} · Tokens {tokens} / {limit}',{
       id:policy.id,model:policy.provider+'/'+policy.model,used:usd(state.used_micros),
       cap:usd(policy.usd_cap_micros),tokens:state.used_tokens,limit:policy.token_cap
      })
    : t('Configure a workspace budget before creating a quote'));
   showAccountingHistory(state.history);
   uiText(historyStatus,state.history.length?'Recent accounting records: {count} (up to 20)':'No accounting records yet.',{count:state.history.length});
  }catch(e){
   if(revision!==budgetRevision)return;
   showAccountingHistory([]);
   showError(byId('cloud-budget-status'),e);
   showError(historyStatus,e);
  }finally{
   if(revision===budgetRevision)historyRefresh.disabled=false;
  }
 }
 provider.addEventListener('change',()=>void refreshCloud());
 void readBudget(true).then(refreshCloud);
 saveBudget.addEventListener('click',async()=>{
  savingBudget=true;updateTaskButtons();invalidatePreview();saveBudget.disabled=true;
  const message=byId('cloud-policy-result');
  try{
   const tokenCap=Number(field('cloud-cap').value);
   if(!Number.isSafeInteger(tokenCap)||tokenCap<512||tokenCap>100000)throw new Error('Token cap must be 512–100000');
   const saved=await api.invoke<CloudPolicy>('cloud_configure',{config:{
    provider:provider.value,model:model.value.trim(),token_cap:tokenCap,usd_cap:field('cloud-usd-cap').value.trim(),
    input_rate:field('cloud-input-rate').value.trim(),output_rate:field('cloud-output-rate').value.trim(),approved:true
   }});
   uiText(message,'Saved budget policy {id}',{id:saved.id});
   await readBudget();
  }catch(e){showError(message,e);}
  finally{savingBudget=false;saveBudget.disabled=false;updateTaskButtons();}
 });
 byId('skill-view').addEventListener('click',async()=>{
  const phase=byId<HTMLSelectElement>('ai-phase').value;
  const view=byId<HTMLTextAreaElement>('skill-source');view.hidden=false;
  try{if(phase)rawValue(view,await api.invoke<string>('workflow_source',{phase}));else bindValue(view,()=>t('Select a workflow first'));}
  catch(e){bindValue(view,()=>errorMessage(e));}
 });
 byId('ai-phase').addEventListener('change',()=>{byId('skill-source').hidden=true;byId<HTMLTextAreaElement>('skill-source').value='';});
 byId('ai-clear').addEventListener('click',()=>{byId('ai-context').textContent='';bindValue(field('ai-context-name'),()=>t('None'));});
 cancel.addEventListener('click',async()=>{cancel.disabled=true;uiText(output,'Cancelling local model...');try{await api.invoke('cancel_infer');}catch(e){showError(output,e);}});
 api.invoke<{phase:string;skill:string;available:boolean}[]>('workflow_skills').then(items=>{
  for(const item of items){const option=document.createElement('option');option.value=item.phase;option.title=item.skill;
   bindText(option,()=>Object.hasOwn(phaseLabels,item.phase)?phaseName(item.phase):item.skill);
   option.disabled=!item.available;byId<HTMLSelectElement>('ai-phase').append(option);}
 }).catch(e=>{showError(output,e);});
 api.invoke<CoreStatus>('core_status').then(s=>{
  bindText(byId('core-state'),()=>t('Model: {model} | Engine: {engine} | Skills: {skills}',{model:t(s.model_ready?'ready':'missing'),engine:t(s.engine_ready?'ready':'missing'),skills:t(s.skills_ready?'found':'missing')}));
  localReady=s.model_ready&&s.engine_ready;ready=true;updateTaskButtons();
 }).catch(e=>{showError(byId('core-state'),e);});
 run.addEventListener('click',async()=>{
  const input=taskInput();if(!input.task)return;
  const render=tForCurrentLanguage();
  const chosenProvider=provider.value;
  const chosenModel=model.value.trim();
  const quoteApproved=field('cloud-approval').checked;
  const liveApproved=field('cloud-live').checked;
  busy=true;updateTaskButtons();saveBudget.disabled=true;cancel.disabled=true;
  clearPreview();uiText(previewStatus,'Preparing task preview...');uiText(output,'Routing task...');
  try{
   const prepared=await prepareTask(input,render);
   const {prompt,route}=prepared;
   showPrepared(prepared,sameInput(input,taskInput())?'Routed task snapshot.':'Routed task snapshot. Draft has changed.');
   bindText(byId('ai-route'),()=>t('Recommended: {target} - {reason}',{target:t(route.recommended),reason:t(route.reason)}));
   if(route.recommended==='cloud'){
    if(!quoteApproved||!field('cloud-approval').checked){uiText(output,'Create an offline quote to inspect the workspace budget.');return;}
    const quote=await api.invoke<CloudQuote>('cloud_preview',{provider:chosenProvider,model:chosenModel,prompt,approved:true});
    const details=JSON.stringify(quote,null,2);
    const showQuote=(blocked:boolean)=>bindText(output,()=>t('Offline quote; no data sent.')+'\n'+details+
     (blocked?'\n'+t('Cloud disabled or key missing; no data sent.'):''));
    showQuote(false);
    if(liveApproved&&field('cloud-live').checked&&field('cloud-approval').checked){
     const status=await api.invoke<{key_configured:boolean;network_enabled:boolean}>('cloud_status',{provider:chosenProvider});
     if(!status.network_enabled||!status.key_configured){showQuote(true);return;}
     if(!field('cloud-live').checked||!field('cloud-approval').checked)return;
     if(window.confirm(t('Send this exact prompt to {provider}, model {model}? Local reservation USD {amount}. Provider charges may differ.',{provider:chosenProvider,model:chosenModel,amount:usd(quote.reserved_micros)})+'\n\n'+prompt)){
      uiText(output,'Sending approved request...');
      rawText(output,JSON.stringify(await api.invoke('cloud_send',{quoteId:quote.quote_id,provider:chosenProvider,model:chosenModel,prompt,approved:true}),null,2));
     }
    }
    return;
   }
   if(!localReady)throw new Error('Local engine unavailable');
   cancel.disabled=false;uiText(output,'Running local model...');
   rawText(output,await api.invoke<string>('local_infer',{prompt}));
  }catch(e){
   if(previewPanel.hidden)showError(previewStatus,e);
   showError(output,e);
  }
  finally{
   field('cloud-live').checked=false;field('cloud-approval').checked=false;
   cancel.disabled=true;await readBudget();saveBudget.disabled=false;busy=false;updateTaskButtons();
  }
 });
}















if(native){
 const api=native; const panel=document.createElement('section');panel.innerHTML='<h2><span data-i18n="Workflow Executor">Workflow Executor</span></h2><label for="wf-project"><span data-i18n="Project name">Project name</span></label><input id="wf-project"><button id="wf-load" type="button"><span data-i18n="Load workflow">Load workflow</span></button><input id="wf-stage" aria-label="Workflow stage" data-i18n-aria-label="Workflow stage" readonly><label for="wf-evidence"><span data-i18n="Evidence (user supplied)">Evidence (user supplied)</span></label><textarea id="wf-evidence" maxlength="2000"></textarea><label><input id="wf-approve" type="checkbox"> <span data-i18n="Approve current step">Approve current step</span></label><button id="wf-next" type="button" disabled><span data-i18n="Advance workflow">Advance workflow</span></button><button id="wf-prepare" type="button"><span data-i18n="Prepare AI task">Prepare AI task</span></button><p id="wf-task-status" role="status"></p><h3><span data-i18n="Unverified AI drafts">Unverified AI drafts</span></h3><textarea id="wf-draft" aria-label="Draft content" data-i18n-aria-label="Draft content" maxlength="16000"></textarea><button id="wf-save-draft" type="button"><span data-i18n="Save draft">Save draft</span></button><button id="wf-list-drafts" type="button"><span data-i18n="Refresh drafts">Refresh drafts</span></button><pre id="wf-drafts" style="white-space:pre-wrap"></pre><pre id="wf-history" style="white-space:pre-wrap"></pre>';byId('projects').after(panel);
 const names=['Design','Plan','Implement','Test','Review','Verify','Done'];let active:{project:string;stage:number}|null=null;const next=byId<HTMLButtonElement>('wf-next');const loadButton=byId<HTMLButtonElement>('wf-load');const input=byId<HTMLInputElement>('wf-project');const evidence=byId<HTMLTextAreaElement>('wf-evidence');const approve=byId<HTMLInputElement>('wf-approve');
 const refresh=async(name:string)=>{active=null;byId<HTMLTextAreaElement>("wf-draft").value="";byId("wf-drafts").textContent="";next.disabled=true;const h=await api.invoke<{project:string;stage:number;events:unknown[]}>('workflow_history',{name});active=h;input.value=h.project;bindValue(byId<HTMLInputElement>('wf-stage'),()=>t(names[h.stage]??'Unknown'));byId('wf-history').textContent=JSON.stringify(h.events,null,2);next.disabled=h.stage>=6;};
 byId('wf-prepare').addEventListener('click',async()=>{const snapshot=active;if(!snapshot)return;const status=byId('wf-task-status');try{const task=await api.invoke<{phase:string;guidance:string;route:{recommended:string}}>('workflow_task',{stage:snapshot.stage});const ctx=await api.invoke<Project>('project_context',{name:snapshot.project});if(active!==snapshot)throw new Error('Workflow changed; reload task');byId('ai-context').textContent=JSON.stringify(ctx);rawValue(byId<HTMLInputElement>('ai-context-name'),ctx.name);const phase=byId<HTMLSelectElement>('ai-phase');phase.value=task.phase;if(phase.value!==task.phase)throw new Error('Workflow skill unavailable');phase.dispatchEvent(new Event('change'));bindValue(byId<HTMLTextAreaElement>('ai-prompt'),()=>t(task.guidance));bindText(status,()=>t('Prepared {phase}; recommended {target}. Review task before running.',{phase:phaseName(task.phase),target:t(task.route.recommended)}));}catch(e){showError(status,e);}});
 const draft=byId<HTMLTextAreaElement>('wf-draft');const drafts=byId('wf-drafts');
 const listDrafts=async()=>{const snapshot=active;if(!snapshot)return;try{const data=await api.invoke('workflow_list_drafts',{name:snapshot.project});if(active===snapshot)drafts.textContent=JSON.stringify(data,null,2);}catch(e){if(active===snapshot)showError(drafts,e);}};
 byId('wf-list-drafts').addEventListener('click',listDrafts);
 byId('wf-save-draft').addEventListener('click',async()=>{const snapshot=active;if(!snapshot||!draft.value.trim())return;const button=byId<HTMLButtonElement>('wf-save-draft');button.disabled=true;try{await api.invoke('workflow_save_draft',{name:snapshot.project,stage:snapshot.stage,content:draft.value});if(active===snapshot){draft.value='';await listDrafts();}}catch(e){if(active===snapshot)showError(drafts,e);}finally{button.disabled=false;}});
 input.addEventListener('input',()=>{draft.value='';drafts.textContent='';active=null;next.disabled=true;approve.checked=false;evidence.value='';});
 loadButton.addEventListener('click',async()=>{loadButton.disabled=true;input.disabled=true;approve.checked=false;evidence.value='';try{await refresh(input.value.trim());}catch(e){bindValue(byId<HTMLInputElement>('wf-stage'),()=>errorMessage(e));byId('wf-history').textContent='';}finally{loadButton.disabled=false;input.disabled=false;}});
 next.addEventListener('click',async()=>{if(!active)return;if(!approve.checked||!evidence.value.trim()){const stage=names[active.stage];bindValue(byId<HTMLInputElement>('wf-stage'),()=>t('{stage} - approval and evidence required',{stage:t(stage)}));return;}const snapshot=active;next.disabled=true;loadButton.disabled=true;input.disabled=true;try{await api.invoke('workflow_advance',{name:snapshot.project,expected:snapshot.stage,approved:true,evidence:evidence.value});evidence.value='';await refresh(snapshot.project);await load();}catch(e){active=null;bindValue(byId<HTMLInputElement>('wf-stage'),()=>t('{error}; reload workflow',{error:errorMessage(e)}));}finally{approve.checked=false;loadButton.disabled=false;input.disabled=false;}});
}
if(native){
 const api=native;const panel=document.createElement('section');panel.innerHTML='<h2><span data-i18n="Prompt Studio self-test">Prompt Studio self-test</span></h2><p><span data-i18n="Runs only the Prompt Studio Rust test suite. Not evidence for other projects.">Runs only the Prompt Studio Rust test suite. Not evidence for other projects.</span></p><label><input id="self-test-approve" type="checkbox"> <span data-i18n="Approve offline self-test">Approve offline self-test</span></label><button id="self-test-run" type="button"><span data-i18n="Run Prompt Studio tests">Run Prompt Studio tests</span></button><textarea id="self-test-result" aria-label="Self-test result" data-i18n-aria-label="Self-test result" readonly rows="10"></textarea>';byId('projects').after(panel);
 const run=byId<HTMLButtonElement>('self-test-run');const approval=byId<HTMLInputElement>('self-test-approve');const result=byId<HTMLTextAreaElement>('self-test-result');run.addEventListener('click',async()=>{if(!approval.checked){bindValue(result,()=>t('Approval required'));return;}run.disabled=true;approval.checked=false;bindValue(result,()=>t('Running Prompt Studio tests...'));try{rawValue(result,JSON.stringify(await api.invoke('studio_self_test',{approved:true}),null,2));}catch(e){bindValue(result,()=>errorMessage(e));}finally{run.disabled=false;}});
}
if(native){
 const api=native;const panel=document.createElement('section');panel.innerHTML='<h2><span data-i18n="Prompt Studio test history">Prompt Studio test history</span></h2><button id="test-history-refresh" type="button"><span data-i18n="Refresh test history">Refresh test history</span></button><textarea id="test-history-output" aria-label="Prompt Studio test history" data-i18n-aria-label="Prompt Studio test history" readonly rows="12"></textarea>';byId('projects').after(panel);
 const button=byId<HTMLButtonElement>('test-history-refresh');const output=byId<HTMLTextAreaElement>('test-history-output');button.addEventListener('click',async()=>{button.disabled=true;try{rawValue(output,JSON.stringify(await api.invoke('studio_test_history',{}),null,2));}catch(e){bindValue(output,()=>errorMessage(e));}finally{button.disabled=false;}});
}


interface EngineRun {
 id:number; project:string; profile:string; status:string; phase:string; attempt:number;
 result:unknown; artifact:string|null; created_at:string;
}
if(native){
 const api=native;
 const panel=document.createElement('section');
 panel.innerHTML='<h2><span data-i18n="Automatic development">Automatic development</span></h2><p><span data-i18n="Local AI · AppContainer · Functional tests · Verified package">Local AI · AppContainer · Functional tests · Verified package</span></p><label for="engine-project"><span data-i18n="Engine project name">Engine project name</span></label><input id="engine-project" autocomplete="off"><h3><span data-i18n="Requirements plan">Requirements plan</span></h3><button id="plan-propose" type="button"><span data-i18n="Analyze project requirements">Analyze project requirements</span></button><p id="plan-status" role="status"></p><div id="plan-history" aria-label="Requirements plans" data-i18n-aria-label="Requirements plans"></div><fieldset id="engine-profile"><legend><span data-i18n="Manual build">Manual build</span></legend><div id="engine-profile-options"></div><label for="report-column"><span data-i18n="CSV numeric column">CSV numeric column</span></label><input id="report-column" value="value" maxlength="32" autocomplete="off"><label for="report-decimals"><span data-i18n="CSV decimal places">CSV decimal places</span></label><input id="report-decimals" type="number" value="2" min="0" max="4" step="1"></fieldset><button id="engine-refresh" type="button"><span data-i18n="Refresh engine history">Refresh engine history</span></button><p id="engine-status" role="status"></p><div id="engine-runs"></div><pre id="engine-plan" aria-label="Module plan and status" data-i18n-aria-label="Module plan and status" hidden></pre><textarea id="engine-result" aria-label="Engine run evidence" data-i18n-aria-label="Engine run evidence" readonly rows="12"></textarea><h3><span data-i18n="Published versions">Published versions</span></h3><p><span data-i18n="Publishing and activating a version runs qualification and all enabled acceptance cases for its profile before changing the active version.">Publishing and activating a version runs qualification and all enabled acceptance cases for its profile before changing the active version.</span></p><p id="release-status" role="status"></p><div id="release-versions" aria-label="Published versions" data-i18n-aria-label="Published versions"></div><div id="handoff-export" hidden><label for="handoff-export-code"><span data-i18n="Exported handoff SHA-256">Exported handoff SHA-256</span></label><input id="handoff-export-code" readonly></div><h4><span data-i18n="Verify a received handoff">Verify a received handoff</span></h4><form id="handoff-form"><label for="handoff-directory"><span data-i18n="Local handoff folder">Local handoff folder</span></label><input id="handoff-directory" required><label for="handoff-expected"><span data-i18n="Handoff SHA-256 from the sender">Handoff SHA-256 from the sender</span></label><input id="handoff-expected" required autocomplete="off" spellcheck="false"><button id="handoff-verify" type="submit"><span data-i18n="Verify handoff">Verify handoff</span></button><button id="handoff-save" type="submit"><span data-i18n="Verify and save handoff">Verify and save handoff</span></button></form><p id="handoff-verify-status" role="status"></p><h4><span data-i18n="Received handoffs">Received handoffs</span></h4><p><span data-i18n="Integrity is checked against the saved folder SHA-256. Confirm the code with the sender to establish its source.">Integrity is checked against the saved folder SHA-256. Confirm the code with the sender to establish its source.</span></p><button id="received-refresh" type="button"><span data-i18n="Refresh received handoffs">Refresh received handoffs</span></button><button id="received-toggle" type="button"><span data-i18n="Show archived handoffs">Show archived handoffs</span></button><p id="received-action-status" role="status"></p><p id="comparison-baseline"><span data-i18n="Choose a baseline handoff to compare.">Choose a baseline handoff to compare.</span></p><button id="comparison-clear" type="button" disabled><span data-i18n="Clear baseline">Clear baseline</span></button><p id="comparison-status" role="status"></p><div id="comparison-result" aria-label="Handoff comparison" data-i18n-aria-label="Handoff comparison"></div><button id="comparison-export" type="button" disabled><span data-i18n="Export comparison report">Export comparison report</span></button><p id="comparison-export-status" role="status"></p><h4><span data-i18n="Saved comparison reports">Saved comparison reports</span></h4><button id="comparison-reports-refresh" type="button"><span data-i18n="Refresh comparison reports">Refresh comparison reports</span></button><p id="comparison-reports-status" role="status"></p><div id="comparison-reports" aria-label="Saved comparison reports" data-i18n-aria-label="Saved comparison reports"></div><pre id="comparison-report-view" aria-label="Saved comparison report" data-i18n-aria-label="Saved comparison report" hidden></pre><p id="received-status" role="status"></p><div id="received-handoffs" aria-label="Received handoffs" data-i18n-aria-label="Received handoffs"></div><h4><span data-i18n="Release history">Release history</span></h4><div id="release-events" aria-label="Release history" data-i18n-aria-label="Release history"></div><h3><span data-i18n="Run input and acceptance cases">Run input and acceptance cases</span></h3><form id="preview-form" hidden><fieldset id="preview-fields"><legend id="preview-selection"></legend><div id="preview-inputs"></div><button id="preview-run" type="submit"><span data-i18n="Run in AppContainer">Run in AppContainer</span></button><fieldset><legend><span data-i18n="Save an acceptance case">Save an acceptance case</span></legend><p><span data-i18n="Input and expected output are stored in this workspace and are checked when publishing or activating a version of this profile.">Input and expected output are stored in this workspace and are checked when publishing or activating a version of this profile.</span></p><label for="case-name"><span data-i18n="Case name">Case name</span></label><input id="case-name" maxlength="80"><label for="case-exit"><span data-i18n="Expected exit code">Expected exit code</span></label><input id="case-exit" type="text" inputmode="numeric" maxlength="3" value="0"><label for="case-stdout"><span data-i18n="Expected standard output">Expected standard output</span></label><textarea id="case-stdout" rows="3" maxlength="16384"></textarea><label for="case-stderr"><span data-i18n="Expected error output">Expected error output</span></label><textarea id="case-stderr" rows="2" maxlength="16384"></textarea><button id="case-save" type="button"><span data-i18n="Save acceptance case">Save acceptance case</span></button></fieldset></fieldset></form><p id="preview-status" role="status"></p><pre id="preview-output" aria-label="Preview output" data-i18n-aria-label="Preview output" hidden></pre><h4><span data-i18n="Preview history">Preview history</span></h4><div id="preview-history" aria-label="Preview history" data-i18n-aria-label="Preview history"></div><h3><span data-i18n="Acceptance cases">Acceptance cases</span></h3><div class="case-filters" aria-label="Filter acceptance cases" data-i18n-aria-label="Filter acceptance cases"><label for="case-search"><span data-i18n="Find by case name or ID">Find by case name or ID</span><input id="case-search" type="search" autocomplete="off" spellcheck="false" placeholder="Name or #12" data-i18n-placeholder="Name or #12"></label><label for="case-state-filter"><span data-i18n="Status">Status</span><select id="case-state-filter"><option value="" data-i18n="All statuses">All statuses</option><option value="enabled" data-i18n="Enabled">Enabled</option><option value="archived" data-i18n="Archived">Archived</option></select></label><label for="case-profile-filter"><span data-i18n="Profile">Profile</span><select id="case-profile-filter"><option value="" data-i18n="All profiles">All profiles</option></select></label><label for="case-result-filter"><span data-i18n="Suite result">Suite result</span><select id="case-result-filter"><option value="" data-i18n="All results">All results</option><option value="passed" data-i18n="Passed">Passed</option><option value="failed" data-i18n="Failed">Failed</option><option value="error" data-i18n="Error">Error</option><option value="interrupted" data-i18n="Interrupted">Interrupted</option><option value="skipped" data-i18n="Skipped">Skipped</option><option value="pending" data-i18n="Pending">Pending</option><option value="none" data-i18n="No recorded result">No recorded result</option></select></label><button id="case-filter-clear" type="button" disabled><span data-i18n="Clear filters">Clear filters</span></button></div><p id="case-filter-count" role="status"></p><p id="acceptance-status" role="status"></p><div id="acceptance-cases" aria-label="Acceptance cases" data-i18n-aria-label="Acceptance cases"></div><form id="case-revision-form" hidden><fieldset id="case-revision-fields"><legend id="case-revision-title"></legend><div id="case-revision-source" hidden><strong id="case-revision-origin"></strong><pre id="case-revision-result"></pre><button id="case-revision-copy" type="button"><span data-i18n="Use actual results as draft">Use actual results as draft</span></button><p><span data-i18n="Check the recorded results against your requirements before saving.">Check the recorded results against your requirements before saving.</span></p></div><p><span data-i18n="Saving activates a new case with the same input and archives this case.">Saving activates a new case with the same input and archives this case.</span></p><label for="case-revision-exit"><span data-i18n="Expected exit code">Expected exit code</span></label><input id="case-revision-exit" type="text" inputmode="numeric" maxlength="3" pattern="[0-9]{1,3}" required><label for="case-revision-stdout"><span data-i18n="Expected standard output">Expected standard output</span></label><textarea id="case-revision-stdout" rows="5" maxlength="16384"></textarea><label for="case-revision-stderr"><span data-i18n="Expected error output">Expected error output</span></label><textarea id="case-revision-stderr" rows="2" maxlength="16384"></textarea><button id="case-revision-save" type="submit"><span data-i18n="Save revised case">Save revised case</span></button><button id="case-revision-cancel" type="button"><span data-i18n="Cancel">Cancel</span></button><p id="case-revision-status" role="status"></p></fieldset></form><h4><span data-i18n="Acceptance suite history">Acceptance suite history</span></h4><div id="acceptance-suites" aria-label="Acceptance suite history" data-i18n-aria-label="Acceptance suite history"></div>';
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
  uiText(caseFilterCount,'Showing {visible} of {total} cases',{visible,total:caseRows.length});
  caseEmpty.hidden=visible!==0;
  uiText(caseEmpty,caseRows.length?'No cases match these filters.':'No saved acceptance cases');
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
   uiText(revisionStatus,'Save or cancel the open revision before starting another.');
   revisionStdout.focus();return;
  }
  revisingCaseId=item.id;revisionOperationId=source?.operationId??null;revisionForm.hidden=false;revisionStatus.textContent='';
  uiText(byId('case-revision-title'),'Revise expectations for case {id} · {name}',{id:item.id,name:item.name});
  revisionExit.value=String(item.expected_exit);
  // Saving strips one terminal newline. Preserve intentional trailing blank lines on an unchanged field.
  const draftText=(value:string)=>value.endsWith('\n')?value+'\n':value;
  revisionStdout.value=draftText(item.expected_stdout);
  revisionStderr.value=draftText(item.expected_stderr);
  if(source){
   const {actual,operationId}=source;
   revisionSource.hidden=false;
   uiText(byId('case-revision-origin'),'Recorded results · Release operation {operation} · Case {id}',{operation:operationId,id:item.id});
   bindText(revisionResult,()=>[
    t('Exit code {code}',{code:actual.exit??t('not recorded')}),
    t('Standard output')+':',actual.stdout??t('Not recorded'),
    t('Error output')+':',actual.stderr??t('Not recorded')
   ].join('\n'));
   const {exit,stdout,stderr}=actual;
   const canCopy=(value:string|null):value is string=>value!==null&&!/\r(?!\n)|\0/.test(value)&&new TextEncoder().encode(value).length<=16384;
   if(exit!==null&&Number.isInteger(exit)&&exit>=0&&exit<=255&&canCopy(stdout)&&canCopy(stderr)){
    revisionCopy.disabled=false;
    revisionCopy.onclick=()=>{
     if(running||revisingCaseId!==item.id)return;
     revisionExit.value=String(exit);revisionStdout.value=stdout;revisionStderr.value=stderr;
     revisionCopy.disabled=true;
     uiText(revisionStatus,'Draft updated. Review the values before saving.');
     revisionStdout.focus();
    };
   }else{
    revisionCopy.disabled=true;
    uiText(revisionStatus,'Recorded output is incomplete or outside case limits. Edit expectations manually.');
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
   bindText(title,()=>t(range.length===1?'{side} · Case {id} · {count} character in range':'{side} · Case {id} · {count} characters in range',{side:t(side),id:item.id,count:range.length}));
   const content=document.createElement('pre');
   content.id=key+'-'+side.toLowerCase()+'-'+stream;
   bindAriaLabel(content,()=>t(side+' '+label.toLowerCase()));
   const coordinates=document.createElement('p');
   coordinates.className='case-range-location';
   coordinates.id=content.id+'-location';
   uiText(coordinates,'Start {start} · End (exclusive) {end}',{start:location(chars,start),end:location(chars,chars.length-suffix)});
   group.append(title,coordinates,content);
   outputs.push({content,range:range.join(''),empty:chars.length===0});
  }
  let mode:'full'|'range'|'context'='full';
  function omission():HTMLElement{
   const marker=document.createElement('span');
   marker.className='case-context-omission';
   bindAriaLabel(marker,()=>t('Unchanged text omitted'));
   marker.textContent='[…]';
   return marker;
  }
  function showRange(next:'full'|'range'|'context'):void{
   mode=next;
   const compact=mode==='range';
   const contextual=mode==='context';
   toggle.setAttribute('aria-pressed',String(compact));
   contextToggle.setAttribute('aria-pressed',String(contextual));
   const contextAction=contextual?'Show full output':'Show surrounding context';
   const rangeAction=compact?'Show full output':'Show changed range';
   uiText(contextToggle,contextAction);
   bindAriaLabel(contextToggle,()=>t('{action} for {stream} in case {id}',{action:t(contextAction),stream:t(label.toLowerCase()),id:revised.id}));
   uiText(toggle,rangeAction);
   bindAriaLabel(toggle,()=>t('{action} for {stream} in case {id}',{action:t(rangeAction),stream:t(label.toLowerCase()),id:revised.id}));
   uiText(note,compact?'Quoted text · Spaces appear as \\u0020.':
    contextual?'Up to 80 characters of unchanged context on each side.':'One range from the first to the last difference.');
   for(const {content,range,empty} of outputs){
    if(compact){
     if(range.length)rawText(content,JSON.stringify(range).replaceAll(' ','\\u0020'));else uiText(content,'(no text in range)');
    }else if(empty){
     uiText(content,'(empty)');
    }else{
     rawText(content,'');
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
  uiText(button,'Compare expectations for case {id}',{id:revised.id});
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
   uiText(heading,'Previous case {before} · Revised case {after}',{before:previous.id,after:revised.id});
   values.append(heading);
   if(previous.expected_exit!==revised.expected_exit){
    const exit=document.createElement('pre');exit.id=key+'-exit';
    bindAriaLabel(exit,()=>t('Expected exit code change'));
    uiText(exit,'Exit code · Before {before} · After {after}',{before:previous.expected_exit,after:revised.expected_exit});
    values.append(exit);
   }
   for(const stream of ['stdout','stderr'] as const){
    const diff=differences[stream];
    if(!diff)continue;
    const label=stream==='stdout'?'Standard output':'Error output';
    const summary=document.createElement('pre');summary.id=key+'-'+stream+'-difference';
    bindAriaLabel(summary,()=>t('{stream} expectation change',{stream:t(label)}));
    bindText(summary,()=>t('{stream} · Line {line}, column {column} · Before {before} · After {after}',{stream:t(label),line:diff.line,column:diff.column,before:describeCharacter(diff.expected),after:describeCharacter(diff.actual)}));
    values.append(summary);
    values.append(comparisonStream(key,label,previous,revised,stream));
   }
   if(previous.expected_exit===revised.expected_exit&&!differences.stdout&&!differences.stderr){
    const equal=document.createElement('p');equal.id=key+'-equal';
    uiText(equal,'Both cases have the same expectations.');
    values.append(equal);
   }
  }
  function refreshNavigation():void{
   picker.selectedIndex=position;
   const older=ancestors[position+1];
   const newer=ancestors[position-1];
   earlier.hidden=!older;later.hidden=!newer;
   if(older)uiText(earlier,'Earlier · Case {id}',{id:older.id});else rawText(earlier,'');
   if(newer)uiText(later,'Later · Case {id}',{id:newer.id});else rawText(later,'');
  }
  async function selectAncestor(index:number):Promise<void>{
   const selected=ancestors[index];
   if(!selected||picker.disabled||!details.isConnected)return;
   picker.disabled=earlier.disabled=later.disabled=true;
   uiText(status,'Loading comparison…');
   try{
    const differences=index===0?revision.differences:
     await api.invoke<CaseRevision['differences']>('engine_compare_case_revisions',
      {name,caseId:revised.id,previousCaseId:selected.id});
    if(!details.isConnected||input.value.trim()!==name)return;
    position=index;
    renderPair(selected,differences);
    status.textContent='';
   }catch(error){
    showError(status,error);
   }finally{
    // Commit the selection only when the matching pair has rendered.
    refreshNavigation();
    picker.disabled=earlier.disabled=later.disabled=false;
   }
  }
  button.addEventListener('click',()=>{
   details.hidden=!details.hidden;
   button.setAttribute('aria-expanded',String(!details.hidden));
   uiText(button,details.hidden?'Compare expectations for case {id}':'Hide expectations for case {id}',{id:revised.id});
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
    const labelText=document.createElement('span');uiText(labelText,'Compare case {id} with ',{id:revised.id});label.append(labelText);
    picker.id=key+'-ancestor';
    for(const ancestor of ancestors){
     picker.add(uiOption('Case {id}',String(ancestor.id),{id:ancestor.id}));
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
  caseProfileFilter.replaceChildren(uiOption('All profiles',''));
  for(const value of [...new Set(acceptance.cases.map(item=>item.profile))].sort()){
   caseProfileFilter.add(new Option(value,value));
  }
  if([...caseProfileFilter.options].some(option=>option.value===selectedProfile))caseProfileFilter.value=selectedProfile;
  const latestByCase=new Map(acceptance.latest_suite_results.map(result=>[result.case_id,result]));
  for(const item of acceptance.cases){
   const latest=latestByCase.get(item.id);
   const row=document.createElement('article');row.id='case-row-'+item.id;
   const title=document.createElement('p');
   bindText(title,()=>t('Case {id} · {name} · {profile} · {state} · Origin run {run}',{id:item.id,name:item.name,profile:item.profile,state:t(item.enabled?'Enabled':'Archived'),run:item.origin_run_id}));
   const info=document.createElement('details');const label=document.createElement('summary');uiText(label,'Input and expectations');
   const details=document.createElement('pre');
   bindText(details,()=>JSON.stringify(item.input,null,2)+'\n'+t('Expected exit: {value}',{value:item.expected_exit})+'\n'+t('Expected stdout:')+'\n'+item.expected_stdout+'\n'+t('Expected stderr:')+'\n'+item.expected_stderr);
   info.append(label,details);
   const toggle=document.createElement('button');toggle.type='button';toggle.id='case-toggle-'+item.id;
   uiText(toggle,item.enabled?'Archive case {id}':'Restore case {id}',{id:item.id});toggle.disabled=running!==null;
   toggle.addEventListener('click',()=>void toggleCase(item.id,!item.enabled));
   const verdict=document.createElement('p');
   verdict.id='case-latest-result-'+item.id;
   verdict.className='case-latest-result';
   bindText(verdict,()=>latest?
    t('Latest suite result · {status} · Suite {suite} · Run {run}',{status:t(suiteResultLabels[latest.status]),suite:latest.suite_id,run:latest.run_id})+
     (latest.preview_id===null?'':t(' · Preview {id}',{id:latest.preview_id}))+(latest.reason?' · '+latest.reason:''):
    t('No suite result recorded'));
   if(latest)verdict.dataset.status=latest.status;
   row.append(title,verdict);
   if(latest)row.append(suiteCaseDetails(input.value.trim(),latest));
   const revision=acceptance.revisions.find(entry=>entry.case_id===item.id);
   if(revision){
    const note=document.createElement('p');note.id='case-origin-'+item.id;
    bindText(note,()=>{
     const source=t('Revised from case {id}',{id:revision.previous_case_id});
     if(revision.operation_id===null)return source+t(' · Manual revision');
     const comparison=revision.matches_actual===null?'Recorded results incomplete':
      revision.matches_actual?'Matches recorded results':'Differs from recorded results';
     return source+t(' · Release operation {id} · {comparison}',{id:revision.operation_id,comparison:t(comparison)});
    });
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
    uiText(edit,'Revise expectations for case {id}',{id:item.id});edit.disabled=running!==null;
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
   bindText(title,()=>t('Suite {id} · run {run} · {status} · {passed}/{total} passed',{id:suite.id,run:suite.run_id,status:t(suite.status),passed:suite.passed,total:suite.total}));
   const detail=document.createElement('details');const summary=document.createElement('summary');uiText(summary,'Case results');
   detail.append(summary);
   for(const item of suite.results){
    const result=document.createElement('div');
    const label=document.createElement('p');bindText(label,()=>t('Case {id} · {name} · {status}',{id:item.case_id,name:item.name,status:t(item.status)})+(item.preview_id===null?'':t(' · Preview {id}',{id:item.preview_id}))+(item.reason?' · '+item.reason:''));
    const actual=document.createElement('pre');bindText(actual,()=>item.exit===null?'':t('Exit: {value}',{value:item.exit})+'\n'+t('Stdout:')+'\n'+(item.stdout??'')+'\n'+t('Stderr:')+'\n'+(item.stderr??''));
    result.append(label,actual);detail.append(result);
   }
   row.append(title,detail);suites.append(row);
  }
  if(!acceptance.suites.length)uiText(suites,'No acceptance suite runs');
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
  bindText(byId('preview-selection'),()=>t(version.published?'Run {id}':'Case for unpublished run {id}',{id:version.run_id})+
   ' · '+version.profile+(version.report_spec?' · '+describeSpec(version.report_spec):''));
  const fields=byId('preview-inputs');fields.replaceChildren();previewStatus.textContent='';previewOutput.hidden=true;
  function labeled(name:string,labelText:string,choices?:string[],multiline=false):void{
   const id='preview-'+name;const label=document.createElement('label');label.htmlFor=id;uiText(label,labelText);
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
  bindText(previewStatus,()=>t('Preview {id}',{id:event.id})+' · '+t('run {id}',{id:event.run_id})+' · '+t(event.status)+(event.evidence.exit===undefined?'':' · '+t('exit {code}',{code:event.evidence.exit})));
  previewOutput.hidden=false;previewOutput.textContent=(event.evidence.stdout??'')+(event.evidence.stderr?'\nError output:\n'+event.evidence.stderr:'')+(event.evidence.error?'\n'+event.evidence.error:'');
 }
 function renderPreviews():void{
  const list=byId('preview-history');list.replaceChildren();
  for(const event of previews){
   const row=document.createElement('article');const title=document.createElement('p');
   bindText(title,()=>t('Preview {id}',{id:event.id})+' · '+t('run {id}',{id:event.run_id})+' · '+event.profile+' · '+t(event.status)+(event.evidence.exit===undefined?'':' · '+t('exit {code}',{code:event.evidence.exit})));
   const button=document.createElement('button');button.type='button';button.id='preview-view-'+event.id;uiText(button,'View preview {id}',{id:event.id});
   button.addEventListener('click',()=>showPreview(event));row.append(title,button);list.append(row);
  }
  if(!previews.length)uiText(list,'No previews yet');
 }
 const reportColumn=byId<HTMLInputElement>('report-column');
 const reportDecimals=byId<HTMLInputElement>('report-decimals');
 const defaultSpec:ReportSpec={column:'value',decimals:2};
 const describeSpec=(spec:ReportSpec)=>'Column '+spec.column+' · '+spec.decimals+' decimal places';
 function renderPlans():void{
  const list=byId('plan-history');list.replaceChildren();
  for(const plan of plans){
   const item=document.createElement('article');
   const title=document.createElement('strong');bindText(title,()=>t('Plan {id} · {status}',{id:plan.id,status:t(plan.status)})+(plan.profile?' · '+plan.profile:''));
   const goal=document.createElement('p');goal.textContent=plan.goal;item.append(title,goal);
   const detail=document.createElement('p');bindText(detail,()=>plan.contract??plan.reason??t('Analyzing requirements…'));item.append(detail);
   if(plan.report_spec){const spec=document.createElement('p');spec.textContent=describeSpec(plan.report_spec);item.append(spec);}
   if(plan.run_id!==null){const run=document.createElement('p');bindText(run,()=>t('Linked run {id}',{id:plan.run_id!})+' · '+t(plan.run_status??'pending'));item.append(run);}
   if(plan.status==='proposed'){
    const button=document.createElement('button');button.id='plan-approve-'+plan.id;button.type='button';
    uiText(button,'Approve and build plan {id}',{id:plan.id});button.disabled=running!==null;
    button.addEventListener('click',()=>void runApproved(plan.id));item.append(button);
   }
   list.append(item);
  }
 }
 function releaseButton(id:string,runId:number,action:'publish'|'activate',disabled:boolean):HTMLButtonElement {
  const button=document.createElement('button');
  button.type='button';button.id=id;button.disabled=disabled||running!==null;
  uiText(button,action==='activate'?'Activate run {id}':'Publish run {id}',{id:runId});
  button.addEventListener('click',()=>void releaseAction(runId,action));
  return button;
 }
 interface CaseOutput {exit:number|null;stdout:string|null;stderr:string|null}
 interface OutputDifference {line:number;column:number;expected:string|null;actual:string|null}
 interface FailedCaseOutput {expected:CaseOutput;actual:CaseOutput;differences:Record<'stdout'|'stderr',OutputDifference|null>}
 function describeCharacter(value:string|null):string{
  if(value===null)return t('end of output');
  if(value===' ')return t('space');
  return JSON.stringify(value);
 }
 function appendCaseOutput(details:HTMLElement,key:string,output:FailedCaseOutput):void{
  if(output.expected.exit!==null&&output.actual.exit!==null&&output.expected.exit!==output.actual.exit){
   const exit=document.createElement('p');exit.id=key+'-exit-difference';
   uiText(exit,'Exit code mismatch · Expected {expected} · Actual {actual}',{expected:output.expected.exit,actual:output.actual.exit});
   details.append(exit);
  }
  for(const stream of ['stdout','stderr'] as const){
   const diff=output.differences[stream];
   if(!diff)continue;
   const summary=document.createElement('pre');summary.id=key+'-'+stream+'-difference';
   const label=stream==='stdout'?'Standard output':'Error output';
   bindAriaLabel(summary,()=>t('{stream} first difference',{stream:t(label)}));
   bindText(summary,()=>t('{stream} · Line {line}, column {column} · Expected {expected} · Actual {actual}',{stream:t(label),line:diff.line,column:diff.column,expected:describeCharacter(diff.expected),actual:describeCharacter(diff.actual)}));
   details.append(summary);
  }
  for(const side of ['expected','actual'] as const){
   const group=document.createElement('div');
   const heading=document.createElement('strong');const sideKey=side==='expected'?'Expected':'Actual';uiText(heading,sideKey);
   const exit=document.createElement('p');exit.id=key+'-'+side+'-exit';
   bindText(exit,()=>t('Exit code {value}',{value:output[side].exit??t('not recorded')}));
   group.append(heading,exit);
   for(const stream of ['stdout','stderr'] as const){
    const label=document.createElement('p');const streamKey=stream==='stdout'?'Standard output':'Error output';uiText(label,streamKey);
    const pre=document.createElement('pre');pre.id=key+'-'+side+'-'+stream;
    bindAriaLabel(pre,()=>t(sideKey+' '+streamKey.toLowerCase()));
    const value=output[side][stream];if(value===null)uiText(pre,'Not recorded');else if(value==='')uiText(pre,'(empty)');else rawText(pre,value);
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
  browse.id=key+'-history';browse.type='button';uiText(browse,'Browse suite history');
  const history=document.createElement('div');history.id=key+'-history-controls';history.hidden=true;
  browse.setAttribute('aria-controls',history.id);
  const historyStatus=document.createElement('p');historyStatus.id=key+'-history-status';historyStatus.setAttribute('role','status');
  const navigation=document.createElement('div');navigation.className='case-navigation';
  const picker=document.createElement('select');picker.id=key+'-suite';bindAriaLabel(picker,()=>t('Recorded suites for case {id}',{id:latest.case_id}));
  const earlier=document.createElement('button');earlier.type='button';earlier.id=key+'-earlier';
  const later=document.createElement('button');later.type='button';later.id=key+'-later';
  navigation.append(picker,earlier,later);history.append(historyStatus,navigation);
  const content=document.createElement('div');
  details.append(status,browse,history,content);

  let selected=latest;
  let records:LatestSuiteResult[]=[];
  let busy=false;
  const connected=()=>details.isConnected&&input.value.trim()===name;
  const suiteCaption=(record:LatestSuiteResult)=>t('Suite {suite} · Run {run} · {status}',{suite:record.suite_id,run:record.run_id,status:t(suiteResultLabels[record.status])});
  const historyCount=()=>t(records.length===1?'{count} recorded suite result · newest first':'{count} recorded suite results · newest first',{count:records.length});
  function refreshNavigation():void{
   const index=records.findIndex(record=>record.suite_id===selected.suite_id);
   // A missing selection can occur if the latest stored result failed identity validation.
   picker.value=index<0?'':String(selected.suite_id);
   picker.hidden=!records.length;
   const older=index>=0?records[index+1]:undefined;
   const newer=index>0?records[index-1]:undefined;
   earlier.hidden=!older;later.hidden=!newer;
   if(older)uiText(earlier,'Earlier · Suite {id}',{id:older.suite_id});else rawText(earlier,'');
   if(newer)uiText(later,'Later · Suite {id}',{id:newer.suite_id});else rawText(later,'');
   button.setAttribute('aria-expanded',String(!details.hidden));
   uiText(button,details.hidden?'View suite {suite} result for case {id}':'Hide suite {suite} result for case {id}',{suite:selected.suite_id,id:latest.case_id});
   button.disabled=browse.disabled=picker.disabled=earlier.disabled=later.disabled=busy;
  }
  function fillPicker():void{
   const placeholder=uiOption('Select recorded suite','');placeholder.disabled=true;
   picker.replaceChildren(placeholder);
   for(const record of records){const option=new Option('',String(record.suite_id));bindText(option,()=>suiteCaption(record));picker.add(option);}
   refreshNavigation();
  }
  async function loadResult(candidate:LatestSuiteResult,initial:boolean):Promise<void>{
   if(busy||!connected())return;
   busy=true;refreshNavigation();
   if(initial){content.replaceChildren();uiText(status,'Loading suite result…');}
   else uiText(historyStatus,'Loading suite {id}…',{id:candidate.suite_id});
   try{
    const output=await api.invoke<SuiteCaseOutput>('engine_suite_case_details',{name,suiteId:candidate.suite_id,caseId:latest.case_id});
    if(!connected())return;
    if(output.suite_id!==candidate.suite_id||output.case_id!==latest.case_id||output.run_id!==candidate.run_id){
     throw new Error('Suite result identity changed. Refresh acceptance history.');
    }
    selected={...candidate,status:output.status,reason:output.reason,preview_id:output.preview_id};
    bindText(status,()=>t('Suite {suite} · Run {run} · Case {id} · {status}',{suite:output.suite_id,run:output.run_id,id:output.case_id,status:t(suiteResultLabels[output.status])})+
     (output.preview_id===null?'':t(' · Preview {id}',{id:output.preview_id}))+(output.reason?' · '+output.reason:''));
    content.replaceChildren();appendCaseOutput(content,key,output);
    const index=records.findIndex(record=>record.suite_id===output.suite_id);
    if(index>=0){records[index]=selected;fillPicker();}
    if(!history.hidden)bindText(historyStatus,historyCount);
   }catch(error){
    if(connected())showError(initial?status:historyStatus,error);
   }finally{busy=false;refreshNavigation();}
  }
  browse.addEventListener('click',async()=>{
   if(busy||!connected())return;
   busy=true;history.hidden=false;uiText(historyStatus,'Loading suite history…');refreshNavigation();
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
    bindText(historyStatus,historyCount);
    uiText(browse,'Refresh suite history');
   }catch(error){
    if(connected())showError(historyStatus,error);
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
   records=[];history.hidden=true;historyStatus.textContent='';uiText(browse,'Browse suite history');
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
  const resultId=replacementId??caseId;
  button.id=key;button.type='button';uiText(button,replacementId===undefined?'View results for case {id}':'View source results for case {id}',{id:resultId});
  button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',key+'-details');
  const details=document.createElement('div');details.id=key+'-details';details.hidden=true;
  const status=document.createElement('p');status.setAttribute('role','status');
  details.append(status);
  let loaded=false;
  button.addEventListener('click',async()=>{
   details.hidden=!details.hidden;
   button.setAttribute('aria-expanded',String(!details.hidden));
   uiText(button,details.hidden?(replacementId===undefined?'View results for case {id}':'View source results for case {id}'):(replacementId===undefined?'Hide results for case {id}':'Hide source results for case {id}'),{id:resultId});
   if(details.hidden||loaded)return;

   button.disabled=true;uiText(status,'Loading case results…');
   try{
    const output=await api.invoke<FailedCaseOutput>('engine_release_case_details',{name,operationId,caseId});
    appendCaseOutput(details,key,output);
    const item=acceptance.cases.find(candidate=>candidate.id===caseId);
    if(replacementId!==undefined){
     uiText(status,'Original case {id} · Release operation {operation} · Historical results only.',{id:caseId,operation:operationId});
    }else if(item?.enabled&&item.expected_exit===output.expected.exit&&
       item.expected_stdout===output.expected.stdout&&item.expected_stderr===output.expected.stderr){
     const revise=document.createElement('button');revise.type='button';revise.id=key+'-revise';
     uiText(revise,'Revise expectations for case {id} from this result',{id:caseId});
     revise.disabled=running!==null;
     revise.addEventListener('click',()=>{
      if(input.value.trim()===name&&details.isConnected)editCaseExpectations(item,{operationId,actual:output.actual});
     });
     details.append(revise);
     status.remove();
    }else{
     uiText(status,item&&!item.enabled?'Archived case · Historical results only.':'Saved expectations unavailable or changed · Historical results only.');
    }
    loaded=true;
   }catch(error){
    showError(status,error);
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
   const heading=document.createElement('span');
   item.append(heading);
   bindText(heading,()=>[t('Run {id}',{id:version.run_id}),version.profile,t(version.active?'Active':'Published'),t(version.integrity?'SHA-256 verified':'Integrity check failed')].join(' · '));
   if(version.approved_plan_id!==null){
    const approval=document.createElement('span');
    uiText(approval,'Approved plan {id}',{id:version.approved_plan_id});
    item.append(document.createElement('br'),approval);
   }
   if(version.report_spec)item.append(document.createElement('br'),document.createTextNode(describeSpec(version.report_spec)));
   const hash=document.createElement('small');hash.textContent=version.sha256;item.append(document.createElement('br'),hash);
   if(version.artifact){const path=document.createElement('small');path.textContent=version.artifact;item.append(document.createElement('br'),path);}
   item.append(document.createElement('br'),releaseButton('release-activate-'+version.run_id,version.run_id,'activate',!version.integrity));
   const preview=document.createElement('button');preview.type='button';preview.id='release-preview-'+version.run_id;
   uiText(preview,'Preview run {id}',{id:version.run_id});preview.disabled=!version.integrity||running!==null;
   preview.addEventListener('click',()=>selectPreview({...version,published:true}));item.append(preview);
   const handoff=document.createElement('button');handoff.type='button';handoff.id='release-export-'+version.run_id;
   uiText(handoff,'Export run {id}',{id:version.run_id});
   handoff.disabled=!version.integrity||running!==null;
   handoff.addEventListener('click',()=>void exportRun(version.run_id));item.append(handoff);
   const suite=document.createElement('button');suite.type='button';suite.id='release-suite-'+version.run_id;
   uiText(suite,'Run acceptance suite for run {id}',{id:version.run_id});
   suite.disabled=!version.integrity||running!==null||!acceptance.cases.some(item=>item.enabled&&item.profile===version.profile);
   suite.addEventListener('click',()=>void runAcceptance(version.run_id));item.append(suite);
   versions.append(item);
  }
  if(!releases.versions.length)uiText(versions,'No published versions');
  const events=byId('release-events');
  events.replaceChildren();
  for(const event of releases.events){
   const row=document.createElement('article');
   const title=document.createElement('p');
   bindText(title,()=>[
    t(event.action)+' '+t('run {id}',{id:event.run_id}),t(event.status),
    event.previous_run===null?'':t('Previous run {id}',{id:event.previous_run}),
    event.tests===null?'':t('{count} tests',{count:event.tests}),event.reason
   ].filter(Boolean).join(' · '));
   row.append(title);
   if(event.acceptance_gate){
    const gate=event.acceptance_gate;const summary=document.createElement('p');
    summary.textContent=describeGate(gate);row.append(summary);
    if(gate.results.length){
     const list=document.createElement('ul');
     for(const result of gate.results){
      const item=document.createElement('li');bindText(item,()=>[
      t('Case {id}',{id:result.case_id}),result.name,t(result.status),
      result.exit===null?'':t('exit {code}',{code:result.exit}),result.reason
     ].filter(Boolean).join(' · '));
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
   const heading=document.createElement('span');
   row.append(heading);
   bindText(heading,()=>[t('Run {id}',{id:item.id}),item.profile,t(item.status),t(item.phase),t('attempt {count}',{count:item.attempt})].join(' · '));
   const approved=(item.result as EngineEvidence)?.approved_plan;
   if(approved){
    const approval=document.createElement('span');
    uiText(approval,'Approved plan {id}',{id:approved.plan_id});
    row.append(document.createElement('br'),approval);
   }
   if(item.profile==='csv-report')row.append(document.createElement('br'),document.createTextNode(describeSpec((item.result as EngineEvidence)?.plan?.report_spec??defaultSpec)));
   if(item.artifact){const path=document.createElement('small');path.textContent=item.artifact;row.append(document.createElement('br'),path);}
   if(item.status==='accepted'&&item.phase==='accepted'&&!releases.versions.some(version=>version.run_id===item.id)){
    const addCase=document.createElement('button');addCase.type='button';addCase.id='release-case-'+item.id;
    uiText(addCase,'Add acceptance case for run {id}',{id:item.id});addCase.disabled=running!==null;
    const spec=item.profile==='csv-report'?(item.result as EngineEvidence)?.plan?.report_spec??defaultSpec:null;
    addCase.addEventListener('click',()=>selectPreview({run_id:item.id,profile:item.profile,report_spec:spec,published:false}));
    row.append(document.createElement('br'),addCase,releaseButton('release-publish-'+item.id,item.id,'publish',false));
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
  rawValue(result,items.length?JSON.stringify(items[0],null,2):'');
  const plan=byId('engine-plan');
  const evidence=items[0]?.result as EngineEvidence | undefined;
  const modules=evidence?.plan?.modules;
  if(modules?.length){
   const latest=evidence?.attempts?.[evidence.attempts.length-1];
   plan.textContent=describeSpec(evidence?.plan?.report_spec??defaultSpec)+'\n'+modules.map(module=>module.file+' — '+(latest?.modules?.[module.module]?.status??'planned')+(latest?.reused_modules?.[module.module]?' (reused)':'')).join('\n');
   plan.hidden=false;
  }else{plan.textContent='';plan.hidden=true;}
  if(items.length)bindText(status,()=>[items[0].profile,t(items[0].status),t(items[0].phase)].join(' · '));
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
  catch(error){if(revision===refreshRevision&&input.value.trim()===name)showError(status,error);}
 }
 input.addEventListener('input',()=>{if(running){input.value=running;return;}refreshRevision++;reportColumn.value=defaultSpec.column;reportDecimals.value=String(defaultSpec.decimals);byId('engine-runs').replaceChildren();result.value='';status.textContent='';byId('engine-plan').hidden=true;plans=[];previews=[];acceptance={cases:[],suites:[],revisions:[],latest_suite_results:[]};resetCaseFilters();clearPreview();clearCaseDraft();clearCaseRevision();acceptanceStatus.textContent='';releases={versions:[],events:[]};renderPlans();renderReleases();renderPreviews();renderAcceptance();byId('plan-status').textContent='';byId('release-status').textContent='';byId('handoff-export').hidden=true;});
 refresh.addEventListener('click',()=>void update());
 const options=byId('engine-profile-options');
 api.invoke<{id:string;label:string}[]>('engine_profiles').then(items=>{
  for(const item of items){
   const button=document.createElement('button');button.type='button';button.id='engine-run-'+item.id;
   uiText(button,'Build {profile}',{profile:item.label});button.style.margin='4px';
   button.addEventListener('click',()=>void runProfile(item.id));options.append(button);
  }
 }).catch(error=>{showError(status,error);});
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
   uiText(acceptanceStatus,'Enter valid input, a case name and an expected exit code from 0 to 255.');return;
  }
  const draft={name:caseName.value,input:previewRequest(version),expected_exit:expectedExit,expected_stdout:caseStdout.value,expected_stderr:caseStderr.value};
  beginOperation(name);
  try{
   const saved=await api.invoke<AcceptanceCase>('engine_save_case',{name,runId:version.run_id,draft});
   uiText(acceptanceStatus,'Saved case {id} · {name}',{id:saved.id,name:saved.name});clearCaseDraft();
  }catch(error){showError(acceptanceStatus,error);}
  finally{endOperation();await update();}
 });
 revisionForm.addEventListener('submit',async event=>{
  event.preventDefault();
  const name=input.value.trim();const caseId=revisingCaseId;
  if(!name||running||caseId===null)return;
  const expectedExit=Number(revisionExit.value);
  if(!Number.isInteger(expectedExit)||expectedExit<0||expectedExit>255){
   uiText(revisionStatus,'Enter an expected exit code from 0 to 255.');return;
  }
  const expectations={source_operation_id:revisionOperationId,expected_exit:expectedExit,
   expected_stdout:revisionStdout.value,expected_stderr:revisionStderr.value};
  beginOperation(name);
  try{
   const saved=await api.invoke<AcceptanceCase>('engine_replace_case_expectations',{name,caseId,expectations});
   uiText(acceptanceStatus,'Revised case {id} · New case {newId}',{id:caseId,newId:saved.id});
   clearCaseRevision();
  }catch(error){showError(revisionStatus,error);}
  finally{endOperation();await update();}
 });
 async function toggleCase(caseId:number,enabled:boolean):Promise<void>{
  const name=input.value.trim();if(!name||running)return;
  beginOperation(name);
  try{
   const item=await api.invoke<AcceptanceCase>('engine_case_enabled',{name,caseId,enabled});
   bindText(acceptanceStatus,()=>t('Case {id} · {state}',{id:item.id,state:t(item.enabled?'Enabled':'Archived')}));
  }catch(error){showError(acceptanceStatus,error);}
  finally{endOperation();await update();}
 }
 async function runAcceptance(runId:number):Promise<void>{
  const name=input.value.trim();if(!name||running)return;
  beginOperation(name);uiText(acceptanceStatus,'Running acceptance suite for run {id}…',{id:runId});
  try{
   const suite=await api.invoke<AcceptanceSuite>('engine_run_acceptance',{name,runId});
   bindText(acceptanceStatus,()=>t('Suite {id} · run {run} · {status} · {passed}/{total} passed',{id:suite.id,run:suite.run_id,status:t(suite.status),passed:suite.passed,total:suite.total}));
  }catch(error){showError(acceptanceStatus,error);}
  finally{endOperation();await update();}
 }
 previewForm.addEventListener('submit',async event=>{
  event.preventDefault();const name=input.value.trim();const version=selectedPreview;if(!name||running||!version?.published)return;
  const request=previewRequest(version);
  beginOperation(name);uiText(previewStatus,'Running published version {id} in AppContainer…',{id:version.run_id});previewOutput.hidden=true;
  try{
   const result=await api.invoke<PreviewEvent>('engine_preview_release',{name,runId:version.run_id,input:request});showPreview(result);
  }catch(error){showError(previewStatus,error);}
  finally{endOperation();await update();}
 });
 proposeButton.addEventListener('click',async()=>{
  const name=input.value.trim();if(!name||running)return;
  beginOperation(name);const message=byId('plan-status');uiText(message,'Analyzing project requirements with local AI…');
  const timer=window.setInterval(()=>void update(),1000);
  try{
   const plan=await api.invoke<ApplicationPlan>('engine_propose_plan',{name});
   bindText(message,()=>t('Plan {id} · {status}',{id:plan.id,status:t(plan.status)})+(plan.profile?' · '+plan.profile:''));
  }catch(error){showError(message,error);}
  finally{window.clearInterval(timer);endOperation();await update();}
 });
 async function performBuild(name:string,command:string,args:Record<string,unknown>,label:()=>string):Promise<void>{
  beginOperation(name);bindText(status,()=>t('Starting {label}…',{label:label()}));
  const timer=window.setInterval(()=>void update(),1000);
  try{const item=await api.invoke<EngineRun>(command,args);render([item]);}
  catch(error){showError(status,error);}
  finally{window.clearInterval(timer);endOperation();await update();}
 }
 async function runApproved(planId:number):Promise<void>{
  const name=input.value.trim();if(!name||running)return;
  await performBuild(name,'engine_run_approved',{name,planId,approved:true},()=>t('approved plan {id}',{id:planId}));
 }
 async function runProfile(profileId:string):Promise<void>{
  const name=input.value.trim();
  if(!name||running)return;
  let reportSpec:ReportSpec|undefined;
  if(profileId==='csv-report'){
   const column=reportColumn.value;const decimals=reportDecimals.valueAsNumber;
   if(!/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(column)||!Number.isInteger(decimals)||decimals<0||decimals>4){
    uiText(status,'Enter a CSV column starting with a letter and 0–4 decimal places.');return;
   }
   reportSpec={column,decimals};
  }
  await performBuild(name,'engine_run',{name,profile:profileId,reportSpec},()=>profileId);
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
  if(selection)uiText(byId('comparison-baseline'),'Baseline · {label} · {hash}',{label:label??'',hash:selection.fingerprint});
  else uiText(byId('comparison-baseline'),'Choose a baseline handoff to compare.');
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
  uiText(exportComparisonStatus,'Exporting comparison report…');
  try{
   const result=await api.invoke<{directory:string;report_sha256:string;reused:boolean}>('engine_export_comparison_report',{baseline:selectedBaseline,candidate:selectedCandidate});
   if(revision!==comparisonRevision)return;
   bindText(exportComparisonStatus,()=>t(result.reused?'Comparison report verified and reused':'Comparison report exported')+' · '+result.report_sha256+' · '+result.directory);
   void refreshComparisonReports();
  }catch(error){
   if(revision===comparisonRevision)showError(exportComparisonStatus,error);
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
  comparisonResult.replaceChildren();uiText(comparisonStatus,'Verifying both handoffs…');
  try{
   const result=await api.invoke<{baseline:ComparisonVersion;candidate:ComparisonVersion;files:{label:string;same:boolean}[]}>('engine_compare_stored_handoffs',{baseline,candidate});
   if(revision!==comparisonRevision)return;
   for(const [label,side] of [['Baseline',result.baseline],['Candidate',result.candidate]] as const){
    const row=document.createElement('p');
    const details=side.details;
    const qualification=()=>side.qualification_tests===null?t('Qualification count unavailable'):t('Qualification {count} tests',{count:side.qualification_tests});
    const gate=()=>side.acceptance_status==='passed'?t('Acceptance {passed}/{total} passed',{passed:side.acceptance_passed??'—',total:side.acceptance_total??'—'}):t(side.acceptance_status==='not_configured'?'Acceptance not configured':'Acceptance summary unavailable');
    bindText(row,()=>[t(label),details.project,t('run {id}',{id:details.run_id}),details.profile,qualification(),gate()].join(' · '));
    comparisonResult.append(row);
   }
   const files=document.createElement('ul');
   for(const file of result.files){
    const row=document.createElement('li');bindText(row,()=>file.label+' · '+t(file.same?'Identical':'Different'));files.append(row);
   }
   lastCompared=candidate;
   exportComparison.disabled=exportingComparison;
   comparisonResult.append(files);uiText(comparisonStatus,'Comparison complete');
  }catch(error){if(revision===comparisonRevision)showError(comparisonStatus,error);}
 }
 let receivedRevision=0;
 let showingArchived=false;
 let changingArchive=false;
 const archiveToggle=byId<HTMLButtonElement>('received-toggle');
 async function changeArchive(fingerprint:string, archived:boolean):Promise<void>{
  if(changingArchive)return;
  changingArchive=true;
  const feedback=byId('received-action-status');
  uiText(feedback,archived?'Archiving handoff…':'Restoring handoff…');
  try{
   await api.invoke('engine_set_handoff_archived',{fingerprint,archived});
   bindText(feedback,()=>t(archived?'Handoff archived':'Handoff restored')+' · '+fingerprint);
   await refreshReceived();
  }catch(error){showError(feedback,error);}
  finally{changingArchive=false;}
 }
 async function refreshReceived():Promise<void>{
  const revision=++receivedRevision;
  const feedback=byId('received-status');
  const list=byId('received-handoffs');
  const refresh=byId<HTMLButtonElement>('received-refresh');
  refresh.disabled=true;
  uiText(feedback,'Checking saved handoffs…');
  try{
   const archived=showingArchived;
   const items=await api.invoke<ReceivedHandoff[]>('engine_list_received_handoffs',{archived});
   if(revision!==receivedRevision)return;
   list.replaceChildren();
   for(const item of items){
    const row=document.createElement('article');
    const title=document.createElement('p');
    bindText(title,()=>item.status==='intact'?t('Intact')+' · '+item.project+' · '+t('run {id}',{id:item.run_id??'—'})+' · '+item.profile:t('Invalid')+' · '+item.handoff_sha256);
    const code=document.createElement('p');code.textContent=item.handoff_sha256;
    row.append(title,code);
    if(item.status==='invalid'){
     const reason=document.createElement('p');if(item.reason!=null)rawText(reason,item.reason);else uiText(reason,'Integrity check failed');row.append(reason);
    }else{
     const use=document.createElement('button');use.type='button';use.id='received-use-'+item.handoff_sha256;
     uiText(use,'Use stored details for run {id}',{id:item.run_id??'—'});
     use.addEventListener('click',()=>{
      byId<HTMLInputElement>('handoff-directory').value=item.directory;
      byId<HTMLInputElement>('handoff-expected').value=item.handoff_sha256;
      uiText(byId('handoff-verify-status'),'Stored SHA-256 loaded. Confirm it with the sender.');
     });
     row.append(use);
     const selection={fingerprint:item.handoff_sha256,archived};
     const choose=document.createElement('button');choose.type='button';choose.id='comparison-base-'+item.handoff_sha256;
     uiText(choose,'Set baseline for run {id}',{id:item.run_id??'—'});
     choose.addEventListener('click',()=>setBaseline(selection,item.project+' · run '+item.run_id));
     const compare=document.createElement('button');compare.type='button';compare.id='comparison-run-'+item.handoff_sha256;
     compare.dataset.handoffCompare='';compare.disabled=baseline===null;
     uiText(compare,'Compare run {id} with baseline',{id:item.run_id??'—'});
     compare.addEventListener('click',()=>void compareHandoff(selection));
     row.append(choose,compare);
    }
    const action=document.createElement('button');action.type='button';
    action.id='received-move-'+item.handoff_sha256;
    uiText(action,archived?'Restore handoff':'Archive handoff');
    action.setAttribute('aria-label',action.textContent+' '+item.handoff_sha256);
    action.addEventListener('click',()=>void changeArchive(item.handoff_sha256,!archived));
    row.append(action);
    list.append(row);
   }
   const intact=items.filter(item=>item.status==='intact').length;
   bindText(feedback,()=>t('{title} · {total} total · {intact} intact · {invalid} invalid',{title:t(archived?'Archived handoffs':'Received handoffs'),total:items.length,intact,invalid:items.length-intact}));
  }catch(error){
   if(revision===receivedRevision){list.replaceChildren();showError(feedback,error);}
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
  uiText(reportsStatus,'Verifying comparison report…');
  try{
   const opened=await api.invoke<{report_sha256:string;report_text:string}>('engine_read_comparison_report',{fingerprint});
   reportView.textContent=opened.report_text;reportView.hidden=false;
   bindText(reportsStatus,()=>t('Viewing verified report')+' · '+opened.report_sha256);
  }catch(error){showError(reportsStatus,error);}
 }
 async function refreshComparisonReports():Promise<void>{
  const revision=++reportsRevision;
  reportsRefresh.disabled=true;
  uiText(reportsStatus,'Checking saved comparison reports…');
  try{
   const items=await api.invoke<SavedComparisonReport[]>('engine_list_comparison_reports');
   if(revision!==reportsRevision)return;
   reportsList.replaceChildren();
   for(const item of items){
    const row=document.createElement('article');
    const title=document.createElement('p');
    bindText(title,()=>item.status==='intact'
     ? t('Intact')+' · '+item.baseline_project+' '+t('run {id}',{id:item.baseline_run_id??'—'})+' '+t('vs')+' '+item.candidate_project+' '+t('run {id}',{id:item.candidate_run_id??'—'})+' · '+t('{count}/{total} identical',{count:item.identical_count??'—',total:item.file_count??'—'})
     : t('Invalid')+' · '+item.report_sha256);
    const code=document.createElement('p');code.textContent=item.report_sha256;
    row.append(title,code);
    if(item.status==='invalid'){
     const reason=document.createElement('p');if(item.reason!=null)rawText(reason,item.reason);else uiText(reason,'Integrity check failed');row.append(reason);
    }else{
     const view=document.createElement('button');view.type='button';view.id='comparison-view-'+item.report_sha256;
     uiText(view,'View report for run {baseline} vs run {candidate}',{baseline:item.baseline_run_id??'—',candidate:item.candidate_run_id??'—'});
     view.addEventListener('click',()=>void openComparisonReport(item.report_sha256));
     row.append(view);
    }
    reportsList.append(row);
   }
   const intact=items.filter(item=>item.status==='intact').length;
   bindText(reportsStatus,()=>t('{title} · {total} total · {intact} intact · {invalid} invalid',{title:t('Saved comparison reports'),total:items.length,intact,invalid:items.length-intact}));
  }catch(error){
   if(revision===reportsRevision){reportsList.replaceChildren();showError(reportsStatus,error);}
  }finally{if(revision===reportsRevision)reportsRefresh.disabled=false;}
 }
 reportsRefresh.addEventListener('click',()=>void refreshComparisonReports());
 void refreshComparisonReports();
 byId<HTMLButtonElement>('received-refresh').addEventListener('click',()=>void refreshReceived());
 archiveToggle.addEventListener('click',()=>{
  showingArchived=!showingArchived;
  uiText(archiveToggle,showingArchived?'Show received handoffs':'Show archived handoffs');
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
  uiText(feedback,saveRequested?'Verifying and saving handoff…':'Verifying handoff…');
  try{
   const command=saveRequested?'engine_save_received_handoff':'engine_verify_handoff';
   const result=await api.invoke<{project:string;run_id:number;profile:string;handoff_sha256:string;directory?:string;reused?:boolean}>(command,{directory,expectedSha256});
   const identity=()=>result.project+' · '+t('run {id}',{id:result.run_id})+' · '+result.profile;
   const savedStatus=result.reused?'Handoff already saved':'Handoff saved';
   bindText(feedback,()=>[t(result.directory?savedStatus:'Handoff verified'),identity(),result.directory||result.handoff_sha256].join(' · '));
   if(saveRequested)await refreshReceived();
  }catch(error){showError(feedback,error);}
  finally{verify.disabled=false;save.disabled=false;}
 });
 async function exportRun(runId:number):Promise<void>{
  const name=input.value.trim();if(!name||running)return;
  beginOperation(name);
  const message=byId('release-status');
  byId('handoff-export').hidden=true;
  try{
   const handoff=await api.invoke<{directory:string;reused:boolean;handoff_sha256:string}>('engine_export_release',{name,runId});
   bindText(message,()=>t(handoff.reused?'Verified existing export for run {id}':'Exported run {id}',{id:runId})+' · '+handoff.directory);
   byId<HTMLInputElement>('handoff-export-code').value=handoff.handoff_sha256;
   byId('handoff-export').hidden=false;
  }catch(error){showError(message,error);}
  finally{endOperation();await update();}
 }
 async function releaseAction(runId:number,action:'publish'|'activate'):Promise<void>{
  const name=input.value.trim();
  if(!name||running)return;
  beginOperation(name);
  const message=byId('release-status');
  uiText(message,'Qualifying run {id} and executing enabled acceptance cases in AppContainer…',{id:runId});
  try{
   const event=await api.invoke<{status:string;active_run:number|null;evidence:{error?:string;reason?:string;acceptance_gate?:ReleaseGate}}>('engine_release',{name,runId,action});
   bindText(message,()=>t(action)+' '+t('run {id}',{id:runId})+' · '+t(event.status)+' · '+t('Active run {id}',{id:event.active_run??t('none')})+
    (event.evidence.acceptance_gate?' · '+describeGate(event.evidence.acceptance_gate):'')+
    (event.evidence.error?' · '+event.evidence.error:event.evidence.reason?' · '+event.evidence.reason:''));
  }catch(error){showError(message,error);}
  finally{endOperation();await update();}
 }
}

if(workbench) arrangeStudio(workbench);
// Native sections are created synchronously; translate their marked controls once attached.
applyTranslations();
