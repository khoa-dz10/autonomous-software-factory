import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const folder=process.argv[2];
const load=name=>fs.readFileSync(path.join(folder,name),'utf8');
const url=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const workflow=url(load('prompt-workflow.js'));
const {emptyRecord,buildPrompt}=await import(workflow);
const {newProject,parseProject,parseVault,projectContext}=await import(url(load('project-session.js').replace("'./prompt-workflow.js'",JSON.stringify(workflow))));
const pinEvidence=process.argv[3]==='--pin-evidence';
const cases=JSON.parse(fs.readFileSync(0,'utf8'));
const rows=cases.map(c=>{
  const record=emptyRecord();
  record.language=c.language;
  record.brief={idea:c.project,audience:c.audience,scope:c.scope,constraints:c.constraints,acceptance:c.acceptance,target:'',task:c.task};
  const snapshot={record,output:'',continuation:false,mode:'compose'};
  let project=newProject(c.project,snapshot);
  if(process.argv.includes('--pins-only'))project.pinnedOnly=true;
  project.summary=c.summary;
  project.decisions=c.decisions;
  project.next=c.task;
  const other=newProject('Unrelated project',snapshot);
  other.summary='PRIVATE-OTHER-PROJECT';
  for(let i=0;i<12;i++){
    project.steps.push({...(i===0&&pinEvidence?{pinned:true}:{}),title:`Historical step ${i+1}`,deliverable:'Verified notes',criteria:'Owner verified',status:'done',evidence:i===0?c.earlyEvidence:`Verified intermediate record ${i+1}.`});
    project.checkpoints.push({label:`Session ${i+1}`,created:new Date(2020,0,i+1).toISOString(),session:structuredClone(snapshot)});
    project=parseVault(JSON.parse(JSON.stringify({version:1,active:project.id,projects:[project,other]}))).projects[0];
    assert.equal(project.steps.length,i+1);
    assert.equal(project.checkpoints.length,i+1);
    assert.equal(project.steps[0].evidence,c.earlyEvidence);
    assert.equal(project.decisions,c.decisions);
  }
  project.steps.push({title:c.task,deliverable:c.scope,criteria:c.acceptance,status:'doing',evidence:''});
  project=parseProject(JSON.parse(JSON.stringify(project)));
  const context=projectContext(project,c.language,record.brief);
  const base=buildPrompt(record.brief,c.language,record.kind,record.targetAccess);
  const prompt=process.argv.includes('--baseline')?base+context:context+'\n\n'+base;
  for(const field of [c.task,c.constraints,c.acceptance,c.scope,c.summary])assert.ok(prompt.includes(field));
  assert.ok(prompt.includes(c.decisions));
  assert.ok(!prompt.includes(other.summary));
  if(pinEvidence){
    assert.ok(context.includes(c.earlyEvidence));
    const tooMany=structuredClone(project);
    for(const step of tooMany.steps.slice(0,6))step.pinned=true;
    assert.throws(()=>parseProject(tooMany),/Too many pinned/);
    const malformed=structuredClone(project);
    malformed.steps[0].pinned='true';
    assert.throws(()=>parseProject(malformed),/Invalid evidence pin/);
    assert.equal(context.split(c.earlyEvidence).length,2);
    assert.equal(context.includes(project.steps[11].evidence),!project.pinnedOnly);
    assert.equal(project.steps[0].pinned,true);
    const longEvidence='Dữ kiện ' + 'x'.repeat(1000) + ' END-CHECK';
    project.steps[0].evidence=longEvidence;
    const restored=parseProject(JSON.parse(JSON.stringify(project)));
    assert.ok(projectContext(restored,c.language).includes(longEvidence));
    restored.steps[0].status='todo';
    assert.ok(!projectContext(restored,c.language).includes(longEvidence));
    project.steps[0].evidence=c.earlyEvidence;
  }
  if(!process.argv.includes('--baseline')){
    const ordered=structuredClone(project);
    ordered.pinnedOnly=true;
    ordered.decisions='Length 9';
    ordered.steps[0].evidence='Width 4';
    const render=scope=>projectContext(ordered,'en',{...record.brief,scope});
    const contract='JSON keys width and length.';
    const result=render(contract);
    assert.ok(result.includes('Width 4') && result.indexOf('Width 4')<result.indexOf('Length 9'));
    for(const scope of ['JSON keys width and length. Keep status words.', 'JSON keys width and length and depth.', 'Plain text']){
      const unchanged=render(scope);
      assert.ok(unchanged.indexOf('Length 9')<unchanged.indexOf('Width 4'));
    }
    ordered.decisions='Length 9, width unknown';
    assert.ok(render(contract).indexOf('Length 9')<render(contract).indexOf('Width 4'));
  }
  if(!process.argv.includes('--baseline')){
    const counters=structuredClone(project);
    counters.pinnedOnly=true;
    counters.decisions='Suite had 2 failures and 8 skipped tests.';
    counters.steps[0].evidence='Archive recorded 41 passing tests.';
    const counts=scope=>projectContext(counters,'en',{...record.brief,scope});
    const request='JSON integer keys passed and skipped.';
    const output=counts(request);
    assert.ok(output.includes('Counts: "2 failures; 8 skipped tests; 41 passing tests"'));
    assert.ok(output.includes(counters.decisions)&&output.includes(counters.steps[0].evidence));
    assert.ok(!counts('JSON keys passed and skipped. Keep status words.').includes('Counts:'));
    counters.decisions='The unit suite passed 12 tests.';
    counters.steps[0].evidence='Browser passed 14 scenarios.';
    const aligned=counts('JSON integer keys browser and units.');
    assert.ok(aligned.indexOf('Browser passed')<aligned.indexOf('The unit suite'));
  }
  const custom=structuredClone(project);
  custom.steps.at(-1).criteria='Preserve extra approval';
  custom.steps.push({title:'Blocked access',deliverable:'',criteria:'',status:'blocked',evidence:''});
  const extra=projectContext(custom,c.language,record.brief);
  assert.ok(extra.includes('Preserve extra approval')&&extra.includes('Blocked access'));
  if(!process.argv.includes('--baseline')){
    assert.ok(!context.includes(c.task));
    const legacy=structuredClone(project);
    delete legacy.pinnedOnly;
    assert.ok(projectContext(parseProject(legacy),c.language).includes(project.steps[11].evidence));
    const malformedMode={...legacy,pinnedOnly:'false'};
    assert.throws(()=>parseProject(malformedMode),/history preference/);
  }
  const ordinary=[c.project,c.audience,c.scope,c.constraints,c.acceptance,c.task,c.summary,c.decisions,c.earlyEvidence,...(process.argv.includes("--focused-ordinary")?[]:project.steps.slice(1,-1).map(s=>s.evidence))].join('\n');
  return {id:c.id,ordinary,studio:prompt,restorationCycles:12,earlyEvidenceStored:project.steps[0].evidence===c.earlyEvidence,earlyEvidenceInPrompt:context.includes(c.earlyEvidence),contextChars:context.length};
});
process.stdout.write(JSON.stringify(rows));
