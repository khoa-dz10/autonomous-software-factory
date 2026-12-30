import {bindText} from './i18n.js';
import {draftPlan,newProject,parseProject,parseVault,projectContext,maxPinnedEvidence,vaultKey,statuses,type ProjectVault,type SessionMode,type WorkspaceProject,type PlanStep,type StepStatus} from './project-session.js';
import type {mountPromptWorkbench} from './prompt-workbench.js';

type Workbench=ReturnType<typeof mountPromptWorkbench>;
const tr=(vi:string,en:string)=>document.documentElement.lang!=='en'?vi:en;
function element<K extends keyof HTMLElementTagNameMap>(tag:K,vi?:string,en?:string){const e=document.createElement(tag);if(vi&&en)bindText(e,()=>tr(vi,en));return e;}
function button(vi:string,en:string,fn:()=>void){const e=element('button',vi,en);e.type='button';e.addEventListener('click',fn);return e;}
export function mountProjectPanel(w:Workbench,show:(mode:SessionMode)=>void,sync:()=>void) {
  let vault:ProjectVault={version:1,active:null,projects:[]};
  let storageError=false;
  let storedValue:string|null=null;
  try{storedValue=localStorage.getItem(vaultKey);if(storedValue)vault=parseVault(JSON.parse(storedValue));}catch{storageError=true;}
  let mode:SessionMode='compose';
  const panel=element('div');panel.className='project-panel';
  const status=element('p');status.setAttribute('role','status');
  const notice=(vi:string,en:string)=>bindText(status,()=>tr(vi,en));
  const active=()=>vault.projects.find(p=>p.id===vault.active);
  const select=element('select');select.id='project-session-select';
  const name=element('input');name.id='project-session-name';name.maxLength=120;
  const body=element('div');body.className='project-body';
  const steps=element('div');steps.id='project-plan-steps';
  const checkpointPicker=element('select');checkpointPicker.id='project-checkpoint-select';
  const transfer=element('textarea');transfer.id='project-session-transfer';transfer.rows=4;
  const field=(id:string,vi:string,en:string,control:HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement)=>{const wrap=element('div');wrap.className='project-field';const label=element('label',vi,en);label.htmlFor=id;control.id=id;wrap.append(label,control);return wrap;};
  const save=()=>{
    if(storageError){notice('Không thể đọc dữ liệu dự án. Xuất dữ liệu trước khi khắc phục.','Project storage is unreadable. Export data before recovery.');return false;}
    const p=active();if(p){p.session={...w.snapshot(),mode};p.updated=new Date().toISOString();}
    try{if(localStorage.getItem(vaultKey)!==storedValue){notice('Dữ liệu đã thay đổi ở cửa sổ khác. Hãy xuất bản nháp và mở lại ứng dụng.','Project data changed in another window. Export your draft and reopen the app.');return false;}const updated=JSON.stringify(vault);localStorage.setItem(vaultKey,updated);storedValue=updated;return true;}catch{notice('Không đủ bộ nhớ. Hãy xuất dự án để tránh mất dữ liệu.','Storage is full or unavailable. Export the project to preserve your data.');return false;}
  };
  function contextChanged(){w.invalidateContext();save();sync();}
  function renderPicker(){select.replaceChildren();const none=element('option','Chưa chọn dự án','No project selected');none.value='';select.append(none);for(const p of vault.projects){const o=element('option');o.value=p.id;o.textContent=p.name;select.append(o);}select.value=vault.active??'';}
  function textArea(id:string,vi:string,en:string,get:(p:WorkspaceProject)=>string,set:(p:WorkspaceProject,v:string)=>void){const input=element('textarea');input.rows=3;input.maxLength=12000;input.addEventListener('input',()=>{const p=active();if(p){set(p,input.value);contextChanged();}});return {wrap:field(id,vi,en,input),render:()=>{input.value=active()?get(active()!):'';}};}
  const summary=textArea('project-summary','Tóm tắt dự án','Project summary',p=>p.summary,(p,v)=>p.summary=v);
  const decisions=textArea('project-decisions','Quyết định và dữ kiện đã xác nhận','Confirmed decisions and facts',p=>p.decisions,(p,v)=>p.decisions=v);
  const next=textArea('project-next','Việc tiếp theo và vướng mắc','Next action and blockers',p=>p.next,(p,v)=>p.next=v);
  const emptyStep=():PlanStep=>({title:'',deliverable:'',criteria:'',evidence:'',status:'todo'});
  function renderSteps(){steps.replaceChildren();const p=active();if(!p)return;
    p.steps.forEach((step,index)=>{const card=element('fieldset');card.className='plan-step';const legend=element('legend');bindText(legend,()=>tr('Bước ','Step ')+String(index+1));card.append(legend);
      const pin=element('input');pin.type='checkbox';pin.checked=step.pinned===true;pin.disabled=step.status!=='done';
      pin.addEventListener('change',()=>{if(pin.checked&&p.steps.filter(s=>s.pinned).length>=maxPinnedEvidence){pin.checked=false;notice('Chỉ ghim tối đa 5 bằng chứng quan trọng.','Pin up to 5 critical evidence entries.');return;}step.pinned=pin.checked;contextChanged();});
      const stepField=(key:'title'|'deliverable'|'criteria'|'evidence',vi:string,en:string,max:number)=>{const input=element('textarea');input.rows=key==='title'?1:2;input.maxLength=max;input.value=step[key];input.addEventListener('input',()=>{step[key]=input.value;if(step.status==='done'&&!step.evidence.trim()){step.status='todo';state.value='todo';pin.disabled=true;pin.checked=false;delete step.pinned;}contextChanged();});return field(`plan-${key}-${index}`,vi,en,input);};
      const state=element('select');for(const [value,vi,en] of [['todo','Chờ thực hiện','To do'],['doing','Đang thực hiện','In progress'],['blocked','Vướng mắc','Blocked'],['done','Đã đạt','Done']]){const o=element('option',vi,en);o.value=value;state.append(o);}state.value=step.status;state.addEventListener('change',()=>{const value=state.value as StepStatus;if(value==='done'&&!step.evidence.trim()){state.value=step.status;notice('Cần ghi bằng chứng trước khi đánh dấu đạt.','Enter evidence before marking the step done.');return;}step.status=value;pin.disabled=value!=='done';if(pin.disabled){pin.checked=false;delete step.pinned;}contextChanged();});
      card.append(stepField('title','Tên nhiệm vụ','Task title',500),stepField('deliverable','Đầu ra cần có','Deliverable',4000),stepField('criteria','Tiêu chí nghiệm thu','Acceptance criteria',4000),field(`plan-status-${index}`,'Trạng thái','Status',state),stepField('evidence','Bằng chứng / tiến độ','Evidence / progress',12000));
      card.append(field(`plan-pin-${index}`,'Ghim toàn bộ bằng chứng đã đạt vào prompt','Pin full completed evidence in prompt',pin));
      const use=button('Soạn prompt cho bước này','Compose prompt for this step',()=>{if(!step.title.trim()||!step.criteria.trim()){notice('Điền tên và tiêu chí của bước trước.','Enter the step title and criteria first.');return;}if(step.status==='done'){notice('Bước đã đạt. Chọn bước chưa hoàn tất.','This step is complete. Select an unfinished step.');return;}if(!window.confirm(tr('Chuyển nhiệm vụ hiện tại sang bước này? Hãy ghi bằng chứng của nhiệm vụ trước vào kế hoạch.','Switch to this step? Record the previous task evidence in the plan first.')))return;if(!checkpoint(w.snapshot().record.brief.task))return;step.status='doing';w.usePlanStep(step.title,step.deliverable,step.criteria);show('compose');save();sync();});
      const remove=button('Xóa bước','Remove step',()=>{if(window.confirm(tr('Xóa bước này khỏi kế hoạch?','Remove this step from the plan?'))){p.steps.splice(index,1);contextChanged();renderSteps();}});
      const row=element('div');row.className='row';row.append(use,remove);card.append(row);steps.append(card);
    });
  }
  const pinsOnly=element('input');
  pinsOnly.type='checkbox';
  pinsOnly.addEventListener('change',()=>{
    const p=active();
    if(!p)return;
    p.pinnedOnly=pinsOnly.checked;
    contextChanged();
  });
  function render(){pinsOnly.checked=active()?.pinnedOnly===true;renderPicker();body.hidden=!active();summary.render();decisions.render();next.render();renderSteps();renderCheckpoints();}
  function renderCheckpoints(){checkpointPicker.replaceChildren();const p=active();for(const [index,c] of (p?.checkpoints??[]).entries()){const option=element('option');option.value=String(index);option.textContent=c.label+' · '+c.created;checkpointPicker.append(option);}}
  function checkpoint(label:string){const p=active();if(!p)return false;if(p.checkpoints.length>=20){notice('Đã đủ 20 mốc. Hãy xuất dự án rồi xóa mốc cũ nếu cần.','20 checkpoints saved. Export the project and remove an old checkpoint if needed.');return false;}p.checkpoints.push({label:label.slice(0,500)||tr('Mốc công việc','Work checkpoint'),created:new Date().toISOString(),session:{...w.snapshot(),mode}});if(!save()){p.checkpoints.pop();return false;}renderCheckpoints();return true;}
  function open(p:WorkspaceProject){vault.active=p.id;w.restoreSession(p.session);mode=p.session.mode;render();show(mode);sync();save();}
  select.addEventListener('change',()=>{const target=select.value;if(!save()){renderPicker();return;}if(!target){vault.active=null;w.invalidateContext();save();render();sync();return;}const p=vault.projects.find(item=>item.id===target);if(p)open(p);});
  const create=button('Tạo dự án từ bản nháp hiện tại','Create project from current draft',()=>{if(!name.value.trim()||vault.projects.length>=100){notice('Nhập tên dự án (tối đa 100 dự án).','Enter a project name (up to 100 projects).');return;}if(!save())return;const previous=vault.active;const p=newProject(name.value,{...w.snapshot(),mode:'plan'});vault.projects.push(p);vault.active=p.id;w.invalidateContext();if(!save()){vault.projects.pop();vault.active=previous;return;}name.value='';render();notice('Đã tạo và lưu dự án.','Project created and saved.');});
  const add=button('Thêm bước','Add step',()=>{const p=active();if(p&&p.steps.length<100){p.steps.push(emptyStep());contextChanged();renderSteps();}});
  const suggest=button('Gợi ý khung kế hoạch','Suggest plan outline',()=>{const p=active();if(!p)return;if(p.steps.length&&!window.confirm(tr('Thay thế kế hoạch hiện tại bằng khung mới?','Replace the existing plan with a new outline?')))return;p.steps=draftPlan(w.snapshot().record);contextChanged();renderSteps();});
  const exportProject=button('Xuất dự án','Export project',()=>{const p=active();if(!p)return;p.session={...w.snapshot(),mode};transfer.value=JSON.stringify({version:1,project:p},null,2);transfer.focus();transfer.select();});
  const importProject=button('Nhập dự án thành bản riêng','Import project as a separate copy',()=>{try{const raw=JSON.parse(transfer.value);if(raw.version!==1||vault.projects.length>=100)throw Error();const p=parseProject(raw.project);if(!save())return;p.id=crypto.randomUUID();vault.projects.push(p);if(!save()){vault.projects.pop();return;}open(p);transfer.value='';notice('Đã nhập bản sao dự án.','Project copy imported.');}catch{notice('Dữ liệu dự án không hợp lệ.','Invalid project data.');}});
  const projectHeading=element('h3','Dự án và phiên làm việc','Projects and sessions');
  const projectHint=element('p','Chọn dự án để tự động lưu và tiếp tục phiên gần nhất. Mỗi dự án giữ bản nháp, kết quả, ngữ cảnh và kế hoạch riêng.','Select a project to autosave and resume the latest session. Each project keeps its own draft, results, context and plan.');
  const buttons=element('div');buttons.className='row';buttons.append(suggest,add);
  const checkpointActions=element('div');checkpointActions.className='row';checkpointActions.append(button('Lưu mốc phiên hiện tại','Save current checkpoint',()=>{if(checkpoint(w.snapshot().record.brief.task))notice('Đã lưu mốc phiên.','Checkpoint saved.');}),button('Khôi phục mốc','Restore checkpoint',()=>{const p=active(),c=p?.checkpoints[Number(checkpointPicker.value)];if(!c||!window.confirm(tr('Khôi phục bản nháp và kết quả tại mốc này?','Restore draft and result at this checkpoint?')))return;if(!checkpoint(w.snapshot().record.brief.task))return;w.restoreSession(c.session);show(c.session.mode);sync();save();}),button('Xóa mốc đã chọn','Remove selected checkpoint',()=>{const p=active(),i=Number(checkpointPicker.value);if(p?.checkpoints[i]&&window.confirm(tr('Xóa mốc này?','Remove this checkpoint?'))){p.checkpoints.splice(i,1);save();renderCheckpoints();}}));
  const historyChoice=field('project-pins-only','Chỉ đưa các bước đã ghim vào lịch sử trong prompt','Include only pinned steps in prompt history',pinsOnly);
  body.append(summary.wrap,decisions.wrap,next.wrap,historyChoice,element('h3','Các mốc phiên','Session checkpoints'),field(checkpointPicker.id,'Mốc đã lưu','Saved checkpoint',checkpointPicker),checkpointActions,element('h3','Kế hoạch theo bước','Step-by-step plan'),buttons,steps);
  panel.append(projectHeading,projectHint,field(select.id,'Dự án đang làm','Active project',select),field(name.id,'Tên dự án mới','New project name',name),create,body,field(transfer.id,'Dữ liệu dự án (JSON)','Project data (JSON)',transfer),exportProject,importProject,status);
  w.setEvidenceProvider(()=>{
    const p=active();
    if(!p)return '';
    // A shortened preview may omit a later qualification. Check full recorded evidence.
    return [p.decisions,...p.steps.filter(s=>s.status==='done').map(s=>s.evidence)].join('\n');
  });
  w.setContextProvider(()=>{
    const p=active();
    if(!p)return '';
    const {record}=w.snapshot();
    return projectContext(p,record.language,record.assisted?undefined:record.brief);
  });
  render();if(storageError)notice('Không đọc được dữ liệu dự án đã lưu.','Stored project data could not be read.');
  return {panel,save,changeMode:(value:string)=>{if(['compose','review','records','plan'].includes(value)){mode=value as SessionMode;if(active())save();}},resume:()=>{const p=active();if(p){w.restoreSession(p.session);mode=p.session.mode;show(mode);sync();return true;}return false;},detach:()=>{if(active()){vault.active=null;save();render();}},hasProject:()=>!!active()};
}
