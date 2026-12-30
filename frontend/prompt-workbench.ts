import {draftFromIdea, ideaQuestions, ideaPrompt} from './idea-intake.js';
import {briefKeys, promptKinds, targetAccessOptions, reviewCriteria, criteriaReady, buildClarification, buildContinuation, buildPrompt, clarificationFields, emptyRecord, parseRecord,
  type BriefKey, type PromptRecord} from './prompt-workflow.js';
import {bindText, t} from './i18n.js';
import {buildRecoveryPrompt, validateResult, testEvidenceIssue, type ResultValidation} from './result-validation.js';

const storageKey = 'asf.prompt-workbench.v1';
const labels: Record<BriefKey,string> = {
  idea:'Idea and goal', audience:'Audience', scope:'Scope', constraints:'Constraints and permissions',
  acceptance:'Acceptance criteria', target:'Target AI (optional)', task:'Current task'
};
export function mountPromptWorkbench(anchor: HTMLElement) {
  const section = document.createElement('section');
  section.className='prompt-workbench';
  section.setAttribute('aria-labelledby','prompt-workbench-title');
  const heading = document.createElement('h2');
  heading.id='prompt-workbench-title';
  bindText(heading,()=>t('Prompt workbench'));
  section.append(heading);
  let record: PromptRecord = emptyRecord();
  const fields = {} as Record<BriefKey,HTMLTextAreaElement>;
  const guidedKeys=briefKeys.filter(k=>k!=='target' && k!=='idea');
  const autoFill=document.createElement('button');
  autoFill.type='button';autoFill.id='brief-autofill';
  bindText(autoFill,()=>t('Fill six fields from my idea'));
  const questions=document.createElement('p');
  questions.id='brief-questions';questions.setAttribute('aria-live','polite');
  const answer=document.createElement('textarea');
  answer.rows=2;answer.id='brief-answer';answer.maxLength=20000;
  answer.setAttribute('aria-labelledby',questions.id);
  const apply=document.createElement('button');
  apply.type='button';apply.id='brief-apply';
  bindText(apply,()=>t('Add details and check again'));
  const intakeStatus=document.createElement('p');
  intakeStatus.setAttribute('role','status');
  function showQuestions():boolean {
    const pending=record.assisted ? ideaQuestions(record.brief.idea,record.language) : [];
    questions.textContent=pending.join('\n');
    if(record.assisted && !pending.length && answer.value.trim()){
      // Keep a pending answer visible if the user also edits the original idea.
      questions.textContent=t('Review your extra details before applying them.');
      questions.hidden=answer.hidden=apply.hidden=false;
      return true;
    }
    questions.hidden=answer.hidden=apply.hidden=!pending.length;
    return !!pending.length;
  }
  function canDraft(idea:string):boolean {
    return !!idea.trim() && idea.trim().length<=20000 &&
      !clarificationFields({...record.brief,idea}).includes('idea') && !/^[?.…-]+$/.test(idea.trim());
  }
  function refreshSuggestions(value:string,language:PromptRecord['language']):void {
    const before=record.brief.idea;
    const previous=canDraft(before) ? draftFromIdea(before,record.language) : undefined;
    const next=canDraft(value) ? draftFromIdea(value,language) : undefined;
    for(const key of guidedKeys){
      if(!record.brief[key].trim() || record.brief[key]===previous?.[key]){
        fields[key].value=record.brief[key]=next?.[key]??'';
      }
    }
  }
  function fillIdea(value:string):boolean {
    if(value.trim().length>20000){
      bindText(intakeStatus,()=>t('Shorten the idea and details to 20,000 characters.'));
      return false;
    }
    if(!canDraft(value)){
      bindText(intakeStatus,()=>t('Enter a concrete idea first.'));fields.idea.focus();return false;
    }
    refreshSuggestions(value,record.language);
    fields.idea.value=record.brief.idea=value.trim();
    record.assisted=true;
    answer.value='';
    delete record.pendingAnswer;
    resetCriteria();invalidate();
    const pending=showQuestions();
    bindText(intakeStatus,()=>t(pending?'Add the missing details below.':'Review the six editable suggestions.'));
    if(pending) answer.focus();
    return !pending;
  }
  function addDetails():boolean {
    const extra=answer.value.trim();
    if(!canDraft(extra)){answer.focus();message('Answer the questions below to continue.');return false;}
    return fillIdea(record.brief.idea.trim()+'\n'+extra);
  }
  autoFill.addEventListener('click',()=>answer.value.trim()?addDetails():fillIdea(fields.idea.value));
  apply.addEventListener('click',addDetails);
  answer.addEventListener('input',()=>{
    if(answer.value)record.pendingAnswer=answer.value;
    else delete record.pendingAnswer;
    invalidate();refreshAutomaticReview();
  });
  showQuestions();
  for (const key of briefKeys) {
    const label=document.createElement('label');
    label.htmlFor='brief-'+key;
    bindText(label,()=>t(labels[key]));
    const field=document.createElement('textarea');
    field.id=label.htmlFor; field.rows=2; field.maxLength=20000;
    fields[key]=field;
    field.addEventListener('input',()=>{
      if(key==='idea' && record.assisted) refreshSuggestions(field.value,record.language);
      record.brief[key]=field.value;
      if(key==='idea' && record.assisted){
        showQuestions();
        bindText(intakeStatus,()=>'');
      }
      resetCriteria();
      invalidate();
    });
    section.append(label,field);
    if(key==='idea'){
      field.rows=4;
      bindText(label,()=>t('Describe your goal once. Include dates, quantities and format if known.'));
      section.append(autoFill,intakeStatus,questions,answer,apply);
    }
    if(key==='acceptance'){
      const hint=document.createElement('small');
      bindText(hint,()=>t('Enter one acceptance criterion per line for the review checklist.'));
      section.append(hint);
    }
  }
  const languageLabel=document.createElement('label');languageLabel.htmlFor='brief-language';
  bindText(languageLabel,()=>t('Prompt language'));
  const language=document.createElement('select');language.id='brief-language';
  for(const [value,label] of [['vi','Tiếng Việt'],['en','English']]){
    const option=document.createElement('option');option.value=value;option.textContent=label;language.append(option);
  }
  language.value=record.language;
  language.addEventListener('change',()=>{
    if(record.assisted) refreshSuggestions(record.brief.idea,language.value as PromptRecord['language']);
    record.language=language.value as PromptRecord['language'];invalidate();resetCriteria();showQuestions();
  });
  section.append(languageLabel,language);
  const kindLabel=document.createElement('label');kindLabel.htmlFor='brief-kind';
  bindText(kindLabel,()=>t('Prompt type'));
  const kind=document.createElement('select');kind.id='brief-kind';
  const kindLabels:Record<PromptRecord['kind'],string>={
    task:'Task instructions',master:'Master prompt',research:'Research prompt',plan:'Planning prompt',
    review:'Review prompt',audit:'Audit prompt',debug:'Debug prompt',recovery:'Recovery prompt',handoff:'Handoff prompt',
    optimize:'Optimization prompt',acceptance:'Acceptance prompt'
  };
  for(const value of promptKinds){
    const option=document.createElement('option');option.value=value;bindText(option,()=>t(kindLabels[value]));kind.append(option);
  }
  kind.value=record.kind;
  kind.addEventListener('change',()=>{
    record.kind=kind.value as PromptRecord['kind'];invalidate();resetCriteria();
  });
  section.append(kindLabel,kind);
  const accessLabel=document.createElement('label');accessLabel.htmlFor='brief-access';
  bindText(accessLabel,()=>t('Confirmed target access'));
  const access=document.createElement('select');access.id='brief-access';
  const accessLabels={portable:'Text only or unknown',web:'Web research available',workspace:'Workspace access available'};
  for(const value of targetAccessOptions){
    const option=document.createElement('option');option.value=value;
    bindText(option,()=>t(accessLabels[value]));access.append(option);
  }
  access.value=record.targetAccess;
  access.addEventListener('change',()=>{
    record.targetAccess=access.value as PromptRecord['targetAccess'];invalidate();resetCriteria();
  });
  section.append(accessLabel,access);
  const status=document.createElement('p'); status.setAttribute('role','status');
  const output=document.createElement('textarea'); output.rows=10; output.readOnly=true;
  output.id='brief-output';
  const outputLabel=document.createElement('label'); outputLabel.htmlFor=output.id;
  bindText(outputLabel,()=>t('Prepared prompt'));
  const button=(key:string,action:()=>void):HTMLButtonElement=>{
    const b=document.createElement('button'); b.type='button'; bindText(b,()=>t(key));
    b.addEventListener('click',action); return b;
  };
  const message=(key:string)=>bindText(status,()=>t(key));
  function invalidate():void {
    output.value='';
    for(const item of clarificationLinks) item.hidden=true;
    message('');
  }
  let contextProvider:()=>string=()=>'';
  let evidenceProvider:()=>string=()=>'';
  function testConflict(){
    const request=[record.brief.idea,record.brief.constraints].join('\n');
    return testEvidenceIssue(evidenceProvider(),record.review.result,record.language,request);
  }
  function basePrompt():string {
    return record.assisted && record.kind==='task'
      ? ideaPrompt(record.brief,record.language,record.targetAccess)
      : buildPrompt(record.brief,record.language,record.kind,record.targetAccess);
  }
  function originalPrompt():string {
    const context=contextProvider();
    return context?context+'\n\n'+basePrompt():basePrompt();
  }
  const generate=button('Generate prompt',()=>{
    if(!record.brief.idea.trim()){
      message('Enter your idea before generating a prompt.');
      fields.idea.focus();
      return;
    }
    output.value='';
    if(!record.assisted && record.brief.idea.trim() && guidedKeys.every(k=>!record.brief[k].trim())){
      if(!fillIdea(record.brief.idea)) return;
    }
    if(record.assisted && !canDraft(record.brief.idea)){
      fields.idea.focus();message('Enter a concrete idea first.');return;
    }
    if(record.assisted && showQuestions() && !addDetails())return;
    const missing=clarificationFields(record.brief);
    if(missing.length){
      output.value='';
      bindText(status,()=>t('Fields needing clarification')+': '+missing.map(k=>t(labels[k])).join(', '));
      reveal(missing[0]); return;
    }
    delete output.dataset.continuation;
    output.value=originalPrompt();
    message('Prompt ready to copy.');
  });
  const clarify=button('Suggest clarification questions',()=>{
    if(showQuestions()){output.value='';answer.focus();return;}
    const missing=clarificationFields(record.brief);
    const questions=buildClarification(record.brief,record.language).split('\n');
    clarificationLinks.forEach((item,index)=>{
      const questionIndex=missing.indexOf(briefKeys[index]);
      item.hidden=questionIndex<0;
      item.textContent=questionIndex<0 ? '' : questions[questionIndex];
    });
    if(!missing.length){output.value='';message('All brief fields are filled. Review them for accuracy.');return;}
    delete output.dataset.continuation;
    output.value=buildClarification(record.brief,record.language);
    message('Questions prepared from missing fields.');
  });
  function reveal(key:BriefKey){
    const container=fields[key].closest?.('details');
    if(container) container.open=true;
    fields[key].focus();
  }
  const clarificationLinks=briefKeys.map(key=>{
    const link=document.createElement('button');
    link.type='button';
    link.addEventListener('click',()=>reveal(key));
    link.hidden=true;
    return link;
  });
  const copy=button('Copy prompt',()=>{
    if(!output.value){message('Review the fields and prepare the prompt.');return;}
    output.focus(); output.select();
    if(navigator.clipboard?.writeText){
      void navigator.clipboard.writeText(output.value).then(()=>message('Copied.')).catch(()=>message('Text selected. Use Ctrl+C to copy.'));
    }else message('Text selected. Use Ctrl+C to copy.');
  });
  section.append(clarify,generate,outputLabel,output,copy,...clarificationLinks);
  // Editing review evidence only invalidates a continuation, not the original task prompt.
  function reviewChanged(){
    if(output.dataset.continuation)output.value='';
    message('');
  }
  const addArea=(key:string,id:string,max:number,change:(value:string)=>void)=>{
    const label=document.createElement('label'); label.htmlFor=id; bindText(label,()=>t(key));
    const field=document.createElement('textarea'); field.id=id; field.rows=4; field.maxLength=max;
    field.addEventListener('input',()=>{change(field.value);reviewChanged();}); section.append(label,field); return field;
  };
  const result=addArea('External AI result','brief-result',100000,v=>{record.review.result=v;resetCriteria();});
  const verdictLabel=document.createElement('label'); verdictLabel.htmlFor='brief-verdict'; bindText(verdictLabel,()=>t('Review verdict'));
  const verdict=document.createElement('select'); verdict.id='brief-verdict';
  for(const [value,key] of [['pending','Pending review'],['accepted','Accepted'],['revise','Needs revision']]){
    const option=document.createElement('option');option.value=value;bindText(option,()=>t(key));verdict.append(option);
  }
  verdict.addEventListener('change',()=>{
    if(verdict.value==='accepted' && testConflict()){
      verdict.value='pending';record.review.verdict='pending';
      refreshAutomaticReview();
      message('Resolve the unsupported test claim first.');
    }else if(verdict.value==='accepted' && !criteriaReady(record)){
      verdict.value='pending';record.review.verdict='pending';
      message('Verify every criterion with evidence first.');
    }else record.review.verdict=verdict.value as PromptRecord['review']['verdict'];
    if(output.dataset.continuation)output.value='';
  });
  section.append(verdictLabel,verdict);
  const evidence=addArea('Review evidence and feedback','brief-evidence',20000,v=>{record.review.evidence=v;record.review.verdict='pending';verdict.value='pending';});
  const automaticReview=document.createElement('fieldset');automaticReview.id='automatic-review';
  const automaticTitle=document.createElement('legend');bindText(automaticTitle,()=>t('Automatic result validation'));
  const automaticSummary=document.createElement('p');automaticSummary.id='automatic-summary';automaticSummary.setAttribute('aria-live','polite');
  const automaticChecks=document.createElement('ul');automaticChecks.id='automatic-checks';
  const coverage=document.createElement('small');coverage.id='automatic-coverage';
  bindText(coverage,()=>t('Only format checks are available for this data. Compare the values with your source.'));
  let validation:ResultValidation={checks:[]};
  const proposalLabel=()=>t(validation.repairKind==='source-facts'?'Proposed reconstruction from the supplied facts':
    validation.repairKind==='exact-draft'?'Proposed restoration from the prepared source draft':'Proposed local format repair');
  const repairLabel=document.createElement('label');repairLabel.htmlFor='automatic-repaired';bindText(repairLabel,proposalLabel);
  const repairText=document.createElement('textarea');repairText.id=repairLabel.htmlFor;repairText.rows=4;repairText.readOnly=true;
  const copyRepair=button('Copy repaired result',()=>{
    if(validation.repaired===undefined)return;
    repairText.focus();repairText.select();
    if(navigator.clipboard?.writeText)void navigator.clipboard.writeText(repairText.value).then(()=>message('Copied.')).catch(()=>message('Text selected. Use Ctrl+C to copy.'));
    else message('Text selected. Use Ctrl+C to copy.');
  });
  const recover=button('Generate targeted recovery prompt',()=>{
    refreshAutomaticReview();
    try{output.value=buildRecoveryPrompt(originalPrompt(),record.review.result,validation,record.language,record.review.evidence);
      output.dataset.continuation='true';message('Targeted recovery ready to copy.');output.focus();}
    catch{output.value='';message('No automatic issue detected for recovery.');}
  });
  recover.id='automatic-recover';
  automaticReview.append(automaticTitle,automaticSummary,automaticChecks,coverage,repairLabel,repairText,copyRepair,recover);
  function refreshAutomaticReview():void {
    validation={checks:[]};
    automaticReview.hidden=!record.review.result.trim();
    const available=record.kind==='task' && !record.pendingAnswer?.trim() && !clarificationFields(record.brief).length &&
      (!record.assisted || !ideaQuestions(record.brief.idea,record.language).length);
    if(available && !automaticReview.hidden){
      try{
        const request=[...new Set(briefKeys.filter(key=>key!=='target').map(key=>record.brief[key].trim()))].join('\n');
        // An edited brief can override the idea. Never silently restore superseded data.
        const draft=record.assisted?draftFromIdea(record.brief.idea,record.language):undefined;
        const sourceIdea=draft && briefKeys.every(k=>k==='target'||draft[k]===record.brief[k])?record.brief.idea:undefined;
        validation=validateResult(request,basePrompt(),record.review.result,record.language,sourceIdea);
      }catch{/* Incomplete or unsupported brief: retain manual review. */}
    }
    const issue=testConflict();
    if(issue){
      validation={checks:[...validation.checks,issue],rawFormat:validation.rawFormat};
      if(record.review.verdict==='accepted')record.review.verdict=verdict.value='pending';
    }
    coverage.hidden=!validation.rawFormat || validation.checks.some(c=>c.id==='exact' || c.id.endsWith('-facts'));
    automaticChecks.replaceChildren();
    const failed=validation.checks.filter(check=>!check.passed);
    bindText(automaticSummary,()=>t(!validation.checks.length?'No supported automatic checks. Review manually.':
      failed.length?'Issues detected. Review each check and the suggested repair.':'Automatic checks passed. Verify meaning and evidence manually.'));
    for(const check of validation.checks){
      const item=document.createElement('li');
      bindText(item,()=>t(check.passed?'Pass':'Fail')+' · '+check.label+' — '+check.detail);
      item.className=check.passed?'check-pass':'check-fail';automaticChecks.append(item);
    }
    bindText(repairLabel,proposalLabel);
    repairText.value=validation.repaired??'';
    repairLabel.hidden=repairText.hidden=copyRepair.hidden=validation.repaired===undefined;
    recover.disabled=!record.review.result.trim() || (!failed.length&&!record.review.evidence.trim());
  }
  section.append(automaticReview);
  const criteriaPanel=document.createElement('div');
  criteriaPanel.id='brief-criteria';
  function resetCriteria():void {
    delete record.review.criteria;
    record.review.verdict='pending';verdict.value='pending';
    renderCriteria();refreshAutomaticReview();
  }
  function renderCriteria():void {
    criteriaPanel.replaceChildren();
    for(const [index,item] of (record.review.criteria??[]).entries()){
      const group=document.createElement('fieldset');
      const legend=document.createElement('legend');legend.textContent=item.criterion;group.append(legend);
      const label=document.createElement('label');label.htmlFor='criterion-verdict-'+index;
      bindText(label,()=>t('Criterion verdict'));
      const select=document.createElement('select');select.id=label.htmlFor;
      for(const [value,key] of [['pending','Pending review'],['pass','Pass'],['partial','Partial'],['fail','Fail']]){
        const option=document.createElement('option');option.value=value;bindText(option,()=>t(key));select.append(option);
      }
      select.value=item.verdict;
      const evidenceLabel=document.createElement('label');evidenceLabel.htmlFor='criterion-evidence-'+index;
      bindText(evidenceLabel,()=>t('Criterion evidence'));
      const note=document.createElement('textarea');note.id=evidenceLabel.htmlFor;note.maxLength=20000;note.value=item.evidence;
      const invalidateVerdict=()=>{record.review.verdict='pending';verdict.value='pending';reviewChanged();};
      select.addEventListener('change',()=>{item.verdict=select.value as typeof item.verdict;invalidateVerdict();});
      note.addEventListener('input',()=>{item.evidence=note.value;invalidateVerdict();});
      group.append(label,select,evidenceLabel,note);criteriaPanel.append(group);
    }
  }
  const prepareReview=button('Prepare criterion review',()=>{
    if(!record.review.result.trim() || !record.brief.acceptance.trim()){
      message('Enter acceptance criteria and an external result first.');return;
    }
    const expected=reviewCriteria(record.brief.acceptance);
    const existing=record.review.criteria??[];
    if(existing.length!==expected.length || existing.some((c,i)=>c.criterion!==expected[i].criterion)){
      record.review.criteria=expected;record.review.verdict='pending';verdict.value='pending';
    }
    renderCriteria();reviewChanged();
    message('Review each criterion and record evidence.');
  });
  section.append(prepareReview,criteriaPanel);
  const continuePrompt=button('Generate continuation',()=>{
    if(showQuestions()){output.value='';message('Finish the questions in Compose first.');return;}
    refreshAutomaticReview();
    if(record.review.verdict!=='revise' && testConflict()){
      output.value='';message('Resolve the unsupported test claim first.');return;
    }
    try{output.value=buildContinuation(record,originalPrompt());output.dataset.continuation='true';message('Continuation ready to copy.');output.focus();}
    catch{output.value='';message('Complete the brief, result, verdict and evidence first.');}
  });
  section.append(continuePrompt);
  const transferLabel=document.createElement('label');transferLabel.htmlFor='brief-transfer';
  bindText(transferLabel,()=>t('Portable record JSON'));
  const transfer=document.createElement('textarea');transfer.id='brief-transfer';transfer.rows=4;
  function renderRecord():void{
    answer.value=record.pendingAnswer??'';
    bindText(intakeStatus,()=>'');
    showQuestions();
    for(const key of briefKeys) fields[key].value=record.brief[key];
    language.value=record.language;
    kind.value=record.kind;
    access.value=record.targetAccess;
    result.value=record.review.result;verdict.value=record.review.verdict;evidence.value=record.review.evidence;
    if(record.review.verdict==='accepted' && !criteriaReady(record)){
      record.review.verdict='pending';verdict.value='pending';
    }
    renderCriteria();refreshAutomaticReview();
    output.value='';
    for(const item of clarificationLinks) item.hidden=true;
  }
  const serialize=(indent?:number)=>JSON.stringify(record,null,indent);
  let afterLoad: (()=>void) | undefined;
  function restore(next:PromptRecord){
    if(!window.confirm(t('Replace the current brief with this record?')))return;
    record=next;
    renderRecord();
    afterLoad?.();
    message('Record imported.');
  }
  const recordButtons=[
    button('Export record',()=>{transfer.value=serialize(2);transfer.focus();transfer.select();message('Record ready to copy.');}),
    button('Import record',()=>{
      try{restore(parseRecord(JSON.parse(transfer.value)));}
      catch{message('Invalid prompt record.');}
    }),
    button('Save locally',()=>{
      try{localStorage.setItem(storageKey,serialize());message('Record saved locally.');}
      catch{message('Local storage unavailable. Export the record instead.');}
    }),
    button('Load local record',()=>{
      try{const stored=localStorage.getItem(storageKey);if(!stored){message('No local record found.');return;}
        restore(parseRecord(JSON.parse(stored)));}
      catch{message('Invalid prompt record.');}
    })];
  const [exportRecord,importRecord,save,load]=recordButtons;
  section.append(transferLabel,transfer,...recordButtons,status);
  refreshAutomaticReview();
  anchor.before(section);
  return {section,heading,fields,autoFill,intakeStatus,questions,answer,apply,language,kind,access,
    generate,clarify,clarificationLinks,output,copy,status,result,verdict,evidence,criteriaPanel,
    transfer,exportRecord,importRecord,save,load,prepareReview,continuePrompt,automaticReview,recover,
    snapshot:()=>({record:parseRecord(record),output:output.value,continuation:!!output.dataset.continuation}),
    restoreSession:(next:{record:PromptRecord;output:string;continuation:boolean})=>{record=parseRecord(next.record);renderRecord();output.value=next.continuation&&testConflict()?'':next.output;if(next.continuation&&output.value)output.dataset.continuation='true';else delete output.dataset.continuation;},
    setContextProvider:(provider:()=>string)=>{contextProvider=provider;},
    setEvidenceProvider:(provider:()=>string)=>{evidenceProvider=provider;},
    invalidateContext:()=>{invalidate();refreshAutomaticReview();},
    usePlanStep:(title:string,deliverable:string,checks:string)=>{record.assisted=false;delete record.pendingAnswer;answer.value='';record.brief.task=[title,deliverable].filter(Boolean).join('\n');fields.task.value=record.brief.task;record.brief.acceptance=checks;fields.acceptance.value=checks;record.review={result:'',verdict:'pending',evidence:''};result.value=evidence.value='';resetCriteria();showQuestions();invalidate();},
    onRestore:(action:()=>void)=>{afterLoad=action;},
    clear:()=>{
      if(!window.confirm(t('Clear this draft? Your saved record will stay on this device.')))return;
      record=emptyRecord();
      renderRecord();
      transfer.value='';
      message('');
      return true;
    }};
}
