import {bindText,t} from './i18n.js';
import {mountProjectPanel} from './project-panel.js';
import {installFieldHelp} from './field-help.js';
import type {mountPromptWorkbench} from './prompt-workbench.js';

type Workbench = ReturnType<typeof mountPromptWorkbench>;
const paths = {
  pen:'M14 5l5 5M4 20l5-1L21 7l-5-5L4 14z',
  review:'M9 4H5v17h14V4h-4M9 2h6v4H9zM8 13l3 3 5-6',
  folder:'M2 6a2 2 0 012-2h5l2 3h9a2 2 0 012 2v10H2z',
  tools:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  copy:'M9 9h12v12H9zM5 15H3V3h12v2',
  save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M8 21v-7h8v7',
  plus:'M5 12h14M12 5v14',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  file:'M14 2H5v20h14V7zM14 2v6h5M9 12h6M9 16h5',
  tune:'M3 7h5m4 0h9M3 17h10m4 0h4M8 4h4v6H8zM13 14h4v6h-4z',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
};
function icon(key:keyof typeof paths){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',paths[key]);
  svg.append(path);
  return svg;
}
function node<K extends keyof HTMLElementTagNameMap>(tag:K,style:string,key?:string){
  const el=document.createElement(tag);
  el.className=style;
  if(key) bindText(el,()=>t(key));
  return el;
}
function action(key:string,symbol:keyof typeof paths,fn:()=>void){
  const el=node('button','action');
  el.type='button';
  el.append(icon(symbol),node('span','',key));
  el.addEventListener('click',fn);
  return el;
}

export function arrangeStudio(w:Workbench, desktop=true){
  const {section,fields,questions,answer,apply,output,status}=w;
  const header=document.querySelector<HTMLElement>('.app-header')!;
  const locale=document.getElementById('app-language-control')!;
  const language=document.getElementById('app-language')!;
  const labelFor=(field:HTMLElement)=>section.querySelector<HTMLLabelElement>('label[for="'+field.id+'"]')!;
  const group=(field:HTMLElement)=>{
    const wrap=node('div','control');
    wrap.append(labelFor(field),field);
    return wrap;
  };
  const acceptanceHint=fields.acceptance.nextElementSibling!;

  const tools=node('main','studio-tools');
  const pages=new Map<string,Element[]>();
  if(desktop){
    const projectList=document.getElementById('projects')!;
    const projectForm=document.getElementById('form')!.closest('section')!;
    const projectsTitle=section.previousElementSibling as HTMLElement;
    pages.set('projects',[projectForm,projectsTitle,projectList]);
    const panel=(id:string)=>document.getElementById(id)!.closest('section')!;
    pages.set('ai',[panel('ai-prompt')]);
    pages.set('workflow',[panel('wf-project')]);
    pages.set('system',[panel('installation-status'),panel('self-test-run'),panel('test-history-refresh')]);
    pages.set('development',[panel('engine-project')]);
    for(const items of pages.values()) tools.append(...items);
    section.after(tools);
  }
  const brand=node('div','studio-brand');
  brand.append(node('i','brand-mark'),node('strong','', 'Prompt Studio'));
  const nav=node('nav','studio-nav');
  const menu=node('select','tool-menu');
  for(const [value,key] of Object.entries({home:'Tools',projects:'Projects',ai:'Local AI',workflow:'Workflow Executor',system:'Studio runtime',development:'Automatic development'})){
    const option=node('option','',key);option.value=value;menu.append(option);
  }
  const toolLabel=node('label','tool-label');
  toolLabel.append(node('span','sr-only','Tools'),icon('tools'),menu);
  const languageLabel=locale.querySelector('label')!;
  languageLabel.className='sr-only';
  locale.prepend(icon('globe'));
  header.replaceChildren(brand,nav);
  if(desktop)header.append(toolLabel);
  header.append(locale);
  document.body.classList.add('studio');

  const intro=node('div','studio-intro');
  const introText=node('div','intro-text');
  const subtitle=node('p','subtitle');
  introText.append(w.heading,subtitle);
  const actions=node('div','record-actions');
  const fresh=action('New draft','plus',()=>{
    if(projectPanel.hasProject()&&!projectPanel.save())return;
    if(!w.clear())return;
    projectPanel.detach();
    details.open=false;
    show('compose');
    idea.focus();
  });
  const save=action('Save draft locally','save',()=>w.save.click());
  actions.append(fresh,save);
  intro.append(introText,actions);
  const grid=node('div','studio-grid');
  const editor=node('div','editor');
  const compose=node('div','compose');
  const review=node('div','review');
  const records=node('div','records');
  const preview=node('aside','preview');
  preview.setAttribute('aria-labelledby','preview-label');
  const previewHead=node('div','preview-head');
  const outputLabel=labelFor(output);
  outputLabel.id='preview-label';
  const charCount=node('span','count');
  previewHead.append(icon('file'),outputLabel,charCount);
  const empty=node('div','preview-blank');
  const art=node('div','sheet-art');
  art.setAttribute('aria-hidden','true');
  art.append(node('i','sheet-back'),node('i','sheet-front'),node('i','spark'));
  const emptyHeading=node('strong','');
  const emptyHint=node('p','');
  empty.append(art,emptyHeading,emptyHint);
  const previewBody=node('div','preview-body');
  previewBody.append(output,empty);
  const nextHint=node('p','workflow-hint');
  nextHint.id='workflow-next-hint';
  const copyBar=node('div','copy-bar');
  const copy=action('Copy prompt','copy',()=>w.copy.click());
  const next=action('Review AI result','arrow',()=>{show('review');w.result.focus();});
  copyBar.append(copy,next);
  const links=node('div','clarifications');
  links.append(...w.clarificationLinks);
  preview.append(previewHead,previewBody,links,nextHint,copyBar);
  const ideaWrap=node('div','idea-wrap');
  const idea=fields.idea;
  const ideaLabel=labelFor(idea);
  bindText(ideaLabel,()=>t('Your idea'));
  idea.dataset.i18nPlaceholder='Example: Write a friendly email inviting the team to a workshop this Friday. Keep it under 120 words.';
  const examples=node('div','examples');
  examples.append(node('span','','Try'));
  for(const [key,example] of [
    ['Email','Write an email inviting colleagues to a photography workshop this Friday at 3 pm. Use a warm tone and stay under 120 words.'],
    ['Study plan','Create a seven-day study plan for a beginner learning Chinese. Include 30 minutes of practice each day and a short quiz.'],
    ['Social post','Write a short Facebook post introducing cold brew coffee to office workers. Use two sentences and end with a question.']
  ]){
    const sample=node('button','sample',key);sample.type='button';
    sample.addEventListener('click',()=>{
      idea.value=t(example);
      idea.dispatchEvent(new Event('input',{bubbles:true}));
      idea.focus();
    });
    examples.append(sample);
  }
  const count=node('span','count');
  const composerFoot=node('div','composer-foot');
  composerFoot.append(examples,count);
  ideaWrap.append(idea,composerFoot);
  const followup=node('div','followup');
  followup.append(questions,answer,apply);
  const options=node('div','options');
  options.append(group(w.kind),group(w.language));
  const details=node('details','brief-details');
  const toggle=node('summary','');
  toggle.append(icon('tune'),node('span','','Customize brief'));
  const detailsBody=node('div','fields');
  const toolsRow=node('div','row');
  toolsRow.append(w.autoFill,w.clarify);
  detailsBody.append(toolsRow,group(w.access));
  for(const field of Object.values(fields)){
    if(field===idea)continue;
    const wrap=group(field);
    if(field===fields.acceptance)wrap.append(acceptanceHint);
    detailsBody.append(wrap);
  }
  details.append(toggle,detailsBody);
  const generate=node('div','generate-row');
  w.generate.className='primary';
  w.generate.setAttribute('aria-keyshortcuts','Control+Enter');
  const shortcut=node('kbd','');
  shortcut.textContent='Ctrl + Enter';
  generate.append(shortcut,w.generate);
  const composeHint=node('p','workflow-hint','Paste your task and any source facts here. Generate the prompt; extra settings are optional.');
  const reviewHint=node('p','workflow-hint','Paste the AI answer below. Check the automatic feedback, then write what needs fixing. Generate a repair prompt and paste it into the same AI chat.');
  const repairActions=node('div','row repair-actions');
  repairActions.append(w.recover);
  compose.append(composeHint,ideaLabel,ideaWrap,w.intakeStatus,followup,options,details,generate);
  review.append(reviewHint,group(w.result),w.automaticReview,group(w.evidence),repairActions,w.prepareReview,w.criteriaPanel,group(w.verdict),w.continuePrompt);
  w.continuePrompt.className='primary';
  const storage=node('div','row');
  storage.append(w.load,w.save);
  records.append(node('h3','','Local draft'),node('p','','Saving replaces the previous draft on this device.'),storage,
    group(w.transfer),w.exportRecord,w.importRecord);
  w.save.className='primary';
  const projectPanel=mountProjectPanel(w,show,sync);
  const plan=projectPanel.panel;
  editor.append(compose,review,records,plan);
  grid.append(editor,preview);
  section.replaceChildren(intro,grid,status);
  const tabs=[
    ['compose','Compose','pen','Compose prompt','Describe your idea. Prompt Studio will ask for any missing details.'],
    ['review','Evaluate','review','Review external result','Paste the AI response and compare it with your criteria.'],
    ['plan','Plan & context','file','Project plan and context','Save project decisions and resume sessions.'],
    ['records','Records','folder','Records','Open a saved draft or transfer it to another device.']
  ] as const;
  function show(mode:string){
    const tab=tabs.find(item=>item[0]===mode);
    tools.hidden=!!tab;
    section.hidden=!tab;
    for(const [key,items] of pages)for(const item of items)item.toggleAttribute('hidden',mode!==key);
    menu.value=tab?'home':mode;
    for(const button of Array.from(nav.querySelectorAll('button'))){
      button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
    }
    if(tab){
      bindText(w.heading,()=>t(tab[3]));
      bindText(subtitle,()=>t(tab[4]));
      bindText(emptyHeading,()=>t(mode==='review'?'Continuation prompt':'Your prompt will appear here'));
      bindText(emptyHint,()=>t(mode==='review'?'Review the result to create instructions for the next step.':'Describe your task, then generate a prompt to copy into your AI.'));
      compose.hidden=mode!=='compose';
      review.hidden=mode!=='review';
      records.hidden=mode!=='records';
      plan.hidden=mode!=='plan';
      actions.hidden=mode==='records'||mode==='plan';
      preview.hidden=mode==='records'||mode==='plan';
      next.hidden=mode!=='compose';
      grid.classList.toggle('single',mode==='records'||mode==='plan');
    }
    bindText(status,()=>'');
    sync();
    projectPanel.changeMode(mode);
    window.scrollTo(0,0);
  }
  for(const [mode,key,symbol] of tabs){
    const tab=action(key,symbol,()=>show(mode));
    tab.dataset.mode=mode;
    nav.append(tab);
  }
  menu.addEventListener('change',()=>show(menu.value==='home'?'compose':menu.value));
  function sync(){
    count.textContent=idea.value.length.toLocaleString('en-US')+' / 20,000';
    examples.hidden=!!idea.value;
    followup.hidden=answer.hidden;
    empty.hidden=!!output.value;
    output.hidden=!output.value;
    copy.disabled=!output.value;
    next.disabled=!output.value;
    nextHint.hidden=!output.value;
    bindText(nextHint,()=>t(review.hidden?'Copy this prompt, open your preferred AI chat and paste it there. Return here with the answer.':output.dataset.continuation?'Copy the repair or continuation prompt into the same AI chat. Paste its next answer on the left.':'The original prompt is shown here. Paste your AI answer on the left to review it.'));
    bindText(outputLabel,()=>t(output.value && output.dataset.continuation?'Continuation prompt':'Prompt preview'));
    charCount.textContent=output.value?t('{count} characters',{count:output.value.length}):'';
    w.intakeStatus.hidden=!!output.value;
  }
  function revealPreview(){
    if(output.value)output.scrollTop=0;
    if(output.value && matchMedia('(max-width:760px)').matches)preview.scrollIntoView({block:'start'});
  }
  w.continuePrompt.addEventListener('click',revealPreview);
  w.recover.addEventListener('click',revealPreview);
  w.generate.addEventListener('click',()=>{
    if(!output.value)focusQuestions();
    revealPreview();
  });
  apply.addEventListener('click',()=>{
    if(answer.hidden)w.generate.click();
    else answer.focus();
  });
  section.addEventListener('keydown',event=>{
    if(event.ctrlKey && event.key==='Enter' && !compose.hidden && !event.isComposing){
      event.preventDefault();
      if(!event.repeat)w.generate.click();
    }
  });
  section.addEventListener('input',sync);
  section.addEventListener('change',sync);
  section.addEventListener('click',sync);
  function focusQuestions(){
    if(!answer.hidden){
      followup.hidden=false;
      answer.focus();
    }
  }
  w.autoFill.addEventListener('click',focusQuestions);
  w.clarify.addEventListener('click',focusQuestions);
  language.addEventListener('change',sync);

  w.onRestore(()=>{
    details.open=false;
    show('compose');
    idea.focus();
  });
  for(const event of ['input','change','click']) section.addEventListener(event,()=>{if(projectPanel.hasProject())projectPanel.save();});
  window.addEventListener('pagehide',()=>{if(projectPanel.hasProject())projectPanel.save();});
  if(!projectPanel.resume())show('compose');
  sync();
  installFieldHelp();
}
