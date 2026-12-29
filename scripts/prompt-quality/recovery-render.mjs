import fs from 'node:fs';
import path from 'node:path';
const dist=process.argv[2];
const url=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const workflow=url(fs.readFileSync(path.join(dist,'prompt-workflow.js'),'utf8'));
const {briefKeys}=await import(workflow);
const intakeSource=fs.readFileSync(path.join(dist,'idea-intake.js'),'utf8').replace("'./prompt-workflow.js'",JSON.stringify(workflow));
const {draftFromIdea,ideaPrompt}=await import(url(intakeSource));
const file=path.join(dist,'source-facts.js');
const validator=fs.readFileSync(path.join(dist,'result-validation.js'),'utf8');
const {validateResult,buildRecoveryPrompt}=await import(url(fs.existsSync(file)
  ?validator.replace("'./source-facts.js'",JSON.stringify(url(fs.readFileSync(file,'utf8')))):validator));
const rows=JSON.parse(fs.readFileSync(0,'utf8'));
process.stdout.write(JSON.stringify(rows.map(row=>{
 const brief=draftFromIdea(row.request,row.language);
 const originalPrompt=ideaPrompt(brief,row.language,'portable');
 if(row.originalPrompt!==undefined&&row.originalPrompt!==originalPrompt)throw new Error('Prompt differs from evidence: '+row.id);
 const request=[...new Set(briefKeys.filter(k=>k!=='target').map(k=>brief[k].trim()))].join('\n');
 const result=row.answer===undefined?undefined:validateResult(request,originalPrompt,row.answer,row.language,brief.idea);
 const recoveryPrompt=result?.checks.some(c=>!c.passed)&&result.repaired===undefined?buildRecoveryPrompt(originalPrompt,row.answer,result,row.language):undefined;
 return {id:row.id,originalPrompt,result,recoveryPrompt};
})));
