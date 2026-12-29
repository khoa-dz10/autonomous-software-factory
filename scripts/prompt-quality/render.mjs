import fs from 'node:fs';
import path from 'node:path';
const folder=process.argv[2];
const workflow='data:text/javascript;base64,'+Buffer.from(fs.readFileSync(path.join(folder,'prompt-workflow.js'))).toString('base64');
const intake=fs.readFileSync(path.join(folder,'idea-intake.js'),'utf8').replace("'./prompt-workflow.js'",JSON.stringify(workflow));
const {draftFromIdea,ideaPrompt,ideaQuestions}=await import('data:text/javascript;base64,'+Buffer.from(intake).toString('base64'));
const cases=JSON.parse(fs.readFileSync(0,'utf8'));
process.stdout.write(JSON.stringify(cases.map(c=>{
  const questions=ideaQuestions(c.request,c.language);
  if(questions.length)throw new Error(c.id+': '+questions.join('; '));
  return {id:c.id,prompt:ideaPrompt(draftFromIdea(c.request,c.language),c.language,'portable')};
})));
