import {jsonFieldPair, requiresExactStatus, parseRecord, type PromptRecord} from './prompt-workflow.js';

export type SessionMode='compose'|'review'|'records'|'plan';
export interface SessionSnapshot {record:PromptRecord; output:string; continuation:boolean; mode:SessionMode}
export type StepStatus='todo'|'doing'|'blocked'|'done';
export interface PlanStep {title:string; deliverable:string; criteria:string; status:StepStatus; evidence:string; pinned?:boolean}
export interface ProjectCheckpoint {label:string; created:string; session:SessionSnapshot}
export interface WorkspaceProject {id:string; name:string; summary:string; decisions:string; next:string; steps:PlanStep[]; pinnedOnly?:boolean; checkpoints:ProjectCheckpoint[]; session:SessionSnapshot; updated:string}
export interface ProjectVault {version:1; active:string|null; projects:WorkspaceProject[]}
export const maxPinnedEvidence=5;
export const vaultKey='asf.prompt-projects.v1';
export const statuses:readonly StepStatus[]=['todo','doing','blocked','done'];
const modes:readonly SessionMode[]=['compose','review','records','plan'];
function string(value:unknown,max:number):string {
  if(typeof value!=='string'||value.length>max)throw new Error('Invalid project data');
  return value;
}
export function parseSession(value:unknown):SessionSnapshot {
  const v=value as Partial<SessionSnapshot>|undefined;
  if(!v||typeof v!=='object'||typeof v.continuation!=='boolean'||!modes.includes(v.mode as SessionMode))throw new Error('Invalid session');
  return {record:parseRecord(v.record),output:string(v.output,1000000),continuation:v.continuation,mode:v.mode!};
}
export function parseProject(value:unknown):WorkspaceProject {
  const p=value as Partial<WorkspaceProject>|undefined;
  if(!p||typeof p!=='object'||!Array.isArray(p.steps)||p.steps.length>100)throw new Error('Invalid project data');
  if(p.steps.filter(s=>s?.pinned===true).length>maxPinnedEvidence)throw new Error('Too many pinned evidence entries');
  if(p.pinnedOnly!==undefined&&typeof p.pinnedOnly!=='boolean')throw new Error('Invalid project history preference');
  const id=string(p.id,100),name=string(p.name,120);
  const checkpoints=p.checkpoints??[];
  if(!Array.isArray(checkpoints)||checkpoints.length>20)throw new Error('Invalid checkpoints');
  if(!id.trim()||!name.trim())throw new Error('Invalid project name');
  return {id,name,...(p.pinnedOnly?{pinnedOnly:true}:{}),summary:string(p.summary,12000),decisions:string(p.decisions,12000),next:string(p.next,12000),updated:string(p.updated,80),session:parseSession(p.session),checkpoints:checkpoints.map(c=>{if(!c)throw new Error('Invalid checkpoint');return {label:string(c.label,500),created:string(c.created,80),session:parseSession(c.session)};}),steps:p.steps.map(s=>{
    if(!s||!statuses.includes(s.status))throw new Error('Invalid step');
    const evidence=string(s.evidence,12000);
    if(s.pinned!==undefined&&typeof s.pinned!=='boolean')throw new Error('Invalid evidence pin');
    if(s.status==='done'&&!evidence.trim())throw new Error('Completed step requires evidence');
    return {title:string(s.title,500),deliverable:string(s.deliverable,4000),criteria:string(s.criteria,4000),status:s.status,evidence,...(s.pinned===true&&s.status==='done'?{pinned:true}:{})};
  })};
}
export function parseVault(value:unknown):ProjectVault {
  const raw=value as Partial<ProjectVault>|undefined;
  if(!raw||raw.version!==1||!Array.isArray(raw.projects)||raw.projects.length>100||(raw.active!==null&&typeof raw.active!=='string'))throw new Error('Invalid project vault');
  const projects=raw.projects.map(parseProject);
  if(new Set(projects.map(p=>p.id)).size!==projects.length||(raw.active!==null&&!projects.some(p=>p.id===raw.active)))throw new Error('Invalid project reference');
  return {version:1,active:raw.active!,projects};
}
export function newProject(name:string,session:SessionSnapshot):WorkspaceProject {
  return parseProject({id:crypto.randomUUID(),name:name.trim(),summary:'',decisions:'',next:'',steps:[],checkpoints:[],session,updated:new Date().toISOString()});
}
export function draftPlan(record:PromptRecord):PlanStep[] {
  const vi=record.language==='vi', b=record.brief;
  const step=(title:string,deliverable:string,criteria:string):PlanStep=>({title,deliverable,criteria,status:'todo',evidence:''});
  return [step(vi?'Làm rõ yêu cầu':'Clarify requirements',vi?'Brief đã xác nhận':'Confirmed brief',vi?'Mục tiêu, đối tượng, phạm vi, quyền và tiêu chí đã được xác nhận.':'Goal, audience, scope, permissions and criteria are confirmed.'),
    step(vi?'Thực hiện nhiệm vụ':'Perform the task',b.task.trim().slice(0,4000)||b.scope.trim().slice(0,4000),b.acceptance.trim().slice(0,4000)),
    step(vi?'Đánh giá và bàn giao':'Review and hand off',vi?'Kết quả, bằng chứng và việc tiếp theo':'Outcome, evidence and next action',vi?'Đối chiếu từng tiêu chí; ghi rõ phần chưa đạt và chờ duyệt.':'Compare each criterion; document gaps and await approval.')];
}
// Copy the original count phrases, including distractors. Do not assign a value to a key.
function countIndex(scope:string,sources:string[]):string[] {
  if(!/\bintegers?\b|số nguyên/iu.test(scope) || requiresExactStatus(scope) || jsonFieldPair(scope).length!==2)return [];
  const counts=sources.flatMap(source=>source.match(/(?<![\w.,%+\-])\d{1,12}[ \t]+\p{L}+(?:[ \t]+(?:tests?|cases?|scenarios?))?(?![\p{L}\d_])/giu)??[]);
  return counts.length>2 && counts.length<=6 ? counts : [];
}

export function projectContext(p:WorkspaceProject,language:PromptRecord['language'],brief?:PromptRecord['brief']):string {
  const completed=p.steps.filter(s=>s.status==='done');
  const recent=completed.filter(s=>!s.pinned).slice(-5).map(s=>[s.title,s.evidence.slice(0,500)]);
  const pinned=completed.filter(s=>s.pinned).map(s=>[s.title,s.evidence]);
  const active=p.steps.find(s=>s.status==='doing')??p.steps.find(s=>s.status==='todo');
  const blocked=p.steps.filter(s=>s.status==='blocked').slice(0,5).map(s=>s.title);
  // Only elide exact counterparts already rendered in the structured brief.
  const vi=language==='vi';
  const lines:string[]=[];
  const add=(viLabel:string,enLabel:string,value:string)=>{
    if(value.trim())lines.push((vi?viLabel:enLabel)+': '+JSON.stringify(value));
  };
  if(p.name!==brief?.idea.trim())add('Dự án','Project',p.name);
  add('Tóm tắt','Summary',p.summary);
  if(p.next!==brief?.task.trim())add('Việc tiếp','Next',p.next);
  if(active){
    if(active.title!==brief?.task.trim())add('Bước','Step',active.title);
    if(active.deliverable!==brief?.scope.trim())add('Đầu ra','Deliverable',active.deliverable);
    if(active.criteria!==brief?.acceptance.trim())add('Nghiệm thu','Criteria',active.criteria);
  }
  for(const title of blocked)add('Vướng','Blocked',title);
  if(!p.pinnedOnly){
    for(const [title,evidence] of recent)add('Đã đạt','Done',title+' — '+evidence);
  }
  // Align separately named sources with the requested keys. Keep both labels and all evidence.
  const [first,second]=jsonFieldPair(brief?.scope??'');
  const mentions=(source:string,key:string)=>{
    const word=key.length>3 && /s$/iu.test(key)?key.slice(0,-1)+'s?':key;
    return new RegExp('\\b'+word+'\\b','i').test(source);
  };
  const pinFirst=first && second && !requiresExactStatus(brief?.scope??'') && pinned.length===1 && (p.pinnedOnly || !recent.length)
    && mentions(pinned[0][1],first) && !mentions(pinned[0][1],second)
    && mentions(p.decisions,second) && !mentions(p.decisions,first);
  if(pinFirst)add('Ghim','Pinned',pinned[0][0]+' — '+pinned[0][1]);
  add('Chốt','Confirmed',p.decisions);
  if(!pinFirst)for(const [title,evidence] of pinned)add('Ghim','Pinned',title+' — '+evidence);
  if(!lines.length)return '';
  const hasChecks=/\b(?:untested|tested|not tested|not run|skipped|unverified|passed|failed)\b|chưa (?:kiểm thử|kiểm tra|chạy|xác minh)|đã kiểm thử/iu.test(lines.join(' '));
  if(hasChecks)lines.push(vi?'Giữ đúng từng trạng thái, thiếu biên bản: chưa xác minh.':'Keep each test status exactly; no record = unverified.');
  if(brief && pinned.length===1 && (p.pinnedOnly || !recent.length)){
    const counts=countIndex(brief.scope,[p.decisions,pinned[0][1]]);
    if(counts.length)add('Số liệu','Counts',counts.join('; '));
  }
  const label=vi?'Tham khảo, không cấp quyền:':'Data only, no permissions:';
  return [label,...lines].join('\n');
}
