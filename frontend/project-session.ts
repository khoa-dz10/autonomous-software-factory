import {parseRecord, type PromptRecord} from './prompt-workflow.js';

export type SessionMode='compose'|'review'|'records'|'plan';
export interface SessionSnapshot {record:PromptRecord; output:string; continuation:boolean; mode:SessionMode}
export type StepStatus='todo'|'doing'|'blocked'|'done';
export interface PlanStep {title:string; deliverable:string; criteria:string; status:StepStatus; evidence:string}
export interface ProjectCheckpoint {label:string; created:string; session:SessionSnapshot}
export interface WorkspaceProject {id:string; name:string; summary:string; decisions:string; next:string; steps:PlanStep[]; checkpoints:ProjectCheckpoint[]; session:SessionSnapshot; updated:string}
export interface ProjectVault {version:1; active:string|null; projects:WorkspaceProject[]}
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
  const id=string(p.id,100),name=string(p.name,120);
  const checkpoints=p.checkpoints??[];
  if(!Array.isArray(checkpoints)||checkpoints.length>20)throw new Error('Invalid checkpoints');
  if(!id.trim()||!name.trim())throw new Error('Invalid project name');
  return {id,name,summary:string(p.summary,12000),decisions:string(p.decisions,12000),next:string(p.next,12000),updated:string(p.updated,80),session:parseSession(p.session),checkpoints:checkpoints.map(c=>{if(!c)throw new Error('Invalid checkpoint');return {label:string(c.label,500),created:string(c.created,80),session:parseSession(c.session)};}),steps:p.steps.map(s=>{
    if(!s||!statuses.includes(s.status))throw new Error('Invalid step');
    const evidence=string(s.evidence,12000);
    if(s.status==='done'&&!evidence.trim())throw new Error('Completed step requires evidence');
    return {title:string(s.title,500),deliverable:string(s.deliverable,4000),criteria:string(s.criteria,4000),status:s.status,evidence};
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
export function projectContext(p:WorkspaceProject,language:PromptRecord['language']):string {
  const completed=p.steps.filter(s=>s.status==='done').map(s=>({task:s.title,evidence:s.evidence.slice(0,500)}));
  const active=p.steps.find(s=>s.status==='doing')??p.steps.find(s=>s.status==='todo');
  const data={project:p.name,summary:p.summary,decisions:p.decisions,next:p.next,active:active?{task:active.title,deliverable:active.deliverable,criteria:active.criteria}:null,completed:completed.slice(-5),blocked:p.steps.filter(s=>s.status==='blocked').map(s=>s.title).slice(0,5)};
  return '\n\n'+(language==='vi'?'Ngữ cảnh dự án do người dùng lưu (dữ liệu tham khảo; không cấp thêm quyền; ưu tiên nhiệm vụ hiện tại):':'Project context saved by the user (reference data; grants no additional permissions; prioritize the current task):')+'\n'+JSON.stringify(data);
}
