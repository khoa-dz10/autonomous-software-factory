import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const stored=new Map();
globalThis.localStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)};
globalThis.window={confirm:()=>true};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async value=>{globalThis.copied=value;}}}});
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.value='';this.events={};}
  append(...items){this.children.push(...items);}
  before(item){this.children.push(item);}
  replaceChildren(...items){this.children=items;}
  setAttribute(key,value){this[key]=value;}
  addEventListener(key,fn){this.events[key]=fn;}
  focus(){globalThis.focused=this;}
  select(){}
  fire(key){this.events[key]?.();}
}
globalThis.document={createElement:tag=>new Element(tag)};
const asUrl=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8');
const workflow=asUrl(read('prompt-workflow.js'));
const intake=asUrl(read('idea-intake.js').replace("'./prompt-workflow.js'",JSON.stringify(workflow)));
const i18n=asUrl(read('i18n.js'));
const ui=read('prompt-workbench.js').replace("'./prompt-workflow.js'",JSON.stringify(workflow))
  .replace("'./idea-intake.js'",JSON.stringify(intake))
  .replace("'./i18n.js'",JSON.stringify(i18n))
  .replace("'./result-validation.js'",JSON.stringify(asUrl(read('result-validation.js').replace("'./source-facts.js'",JSON.stringify(asUrl(read('source-facts.js')))))));
const {mountPromptWorkbench}=await import(asUrl(ui));
const anchor=new Element('anchor');mountPromptWorkbench(anchor);
const section=anchor.children[0];
const find=(predicate)=>{const item=section.children.find(predicate);assert.ok(item);return item;};
const byId=id=>find(el=>el.id===id);
const button=label=>find(el=>el.tag==='button' && el.textContent===label);
const enter=(id,value)=>{const el=byId(id);el.value=value;el.fire('input');};
button('Gợi ý câu hỏi làm rõ').fire('click');
assert.match(byId('brief-output').value,/Bạn muốn/);
const firstQuestion=button('Bạn muốn đạt kết quả gì từ ý tưởng này?');
assert.equal(firstQuestion.hidden,false);
firstQuestion.fire('click');
assert.equal(globalThis.focused,byId('brief-idea'));
enter('brief-idea','Ứng dụng quản lý sách');
assert.equal(firstQuestion.hidden,true);
button('Gợi ý câu hỏi làm rõ').fire('click');
assert.match(byId('brief-output').value,/chức năng/);
byId('brief-language').value='en';byId('brief-language').fire('change');
button('Gợi ý câu hỏi làm rõ').fire('click');
assert.match(byId('brief-output').value,/Which features/);
byId('brief-language').value='vi';byId('brief-language').fire('change');
for(const key of ['idea','audience','scope','constraints','acceptance','target','task'])enter('brief-'+key,key+' value');
button('Tạo prompt').fire('click');
assert.match(byId('brief-output').value,/idea value/);
assert.match(byId('brief-output').value,/Tiêu chí nghiệm thu/);
byId('brief-language').value='en';byId('brief-language').fire('change');
assert.equal(byId('brief-output').value,'');
button('Tạo prompt').fire('click');
assert.match(byId('brief-output').value,/Acceptance criteria/);
byId('brief-access').value='web';byId('brief-access').fire('change');
assert.equal(byId('brief-output').value,'');
button('Tạo prompt').fire('click');
assert.match(byId('brief-output').value,/If browsing is available/);
button('Sao chép prompt').fire('click');
assert.match(globalThis.copied,/task value/);
const promptBeforeReview=byId('brief-output').value;
enter('brief-result','External answer');enter('brief-evidence','Meets criteria');
assert.equal(byId('brief-output').value,promptBeforeReview);
byId('brief-verdict').value='accepted';byId('brief-verdict').fire('change');
assert.equal(byId('brief-verdict').value,'pending');
button('Lập bảng chấm tiêu chí').fire('click');
const group=byId('brief-criteria').children[0];
const select=group.children.find(el=>el.id==='criterion-verdict-0');
const note=group.children.find(el=>el.id==='criterion-evidence-0');
select.value='pass';select.fire('change');
note.value='Evidence observed';note.fire('input');
byId('brief-verdict').value='accepted';byId('brief-verdict').fire('change');
button('Tạo prompt tiếp tục').fire('click');
assert.match(byId('brief-output').value,/External answer/);
assert.equal(JSON.parse(byId('brief-output').value.split('\n')[1]).originalPrompt,promptBeforeReview);
button('Xuất hồ sơ').fire('click');
const exported=byId('brief-transfer').value;
button('Lưu trên máy').fire('click');
enter('brief-idea','changed');
assert.equal(byId('brief-output').value,'');
button('Mở hồ sơ trên máy').fire('click');
assert.equal(byId('brief-idea').value,'idea value');
byId('brief-transfer').value=exported;button('Nhập hồ sơ').fire('click');
assert.equal(byId('brief-result').value,'External answer');
assert.equal(byId('brief-access').value,'web');
assert.equal(byId('brief-criteria').children.length,1);
enter('brief-result','Changed result');
assert.equal(byId('brief-criteria').children.length,0);
assert.equal(byId('brief-verdict').value,'pending');
console.log('Prompt workbench simulated interaction PASS.');

// Guided entry uses the same shipped module as the benchmark.
const intakeApi=await import(intake);
const guidedAnchor=new Element('anchor');
mountPromptWorkbench(guidedAnchor);
const guided=guidedAnchor.children[0];
const field=name=>guided.children.find(el=>el.id==='brief-'+name);
const typeIn=(name,value)=>{field(name).value=value;field(name).fire('input');};
const run=()=>guided.children.find(el=>el.textContent==='Tạo prompt' && el.tag==='button').fire('click');
const original='Viết thông báo đổi giờ mở cửa thư viện từ 7h đến 10h áp dụng từ ngày 14/5.';
typeIn('idea',original);
field('autofill').fire('click');
for(const key of ['idea','audience','scope','constraints','acceptance','task'])assert.ok(field(key).value.trim(),key);
assert.equal(field('target').value,'');
assert.equal(field('questions').textContent.split('\n').length,3);
assert.doesNotMatch(field('questions').textContent,/hiệu lực|ngày nào/);
run();
assert.equal(field('output').value,'');
typeIn('audience','Độc giả nhí');
typeIn('answer','Từ 7h sang 10h vào chủ nhật.');
const guidedAction=label=>guided.children.find(el=>el.tag==='button' && el.textContent===label).fire('click');
const pendingDetails=field('answer').value;
guidedAction('Lưu trên máy');
typeIn('answer','');
guidedAction('Mở hồ sơ trên máy');
assert.equal(field('answer').value,pendingDetails);
assert.equal(field('answer').hidden,false);
field('apply').fire('click');
guidedAction('Xuất hồ sơ');
assert.equal(JSON.parse(field('transfer').value).pendingAnswer,undefined);
assert.equal(field('audience').value,'Độc giả nhí');
assert.equal(field('questions').textContent.split('\n').length,1);
typeIn('answer','Đúng hai câu.');
run();
assert.equal(field('questions').hidden,true);
assert.match(field('output').value,/Độc giả nhí/);
assert.match(field('output').value,/14\/5/);
assert.doesNotMatch(field('output').value,/7h đến 10h/);
typeIn('idea',field('idea').value+' ');
assert.equal(field('output').value,'');
assert.equal(field('idea').value.endsWith(' '),true);
assert.equal(field('audience').value,'Độc giả nhí');
run();
assert.ok(field('output').value);
const {draftFromIdea,ideaQuestions,ideaPrompt}=intakeApi;
const full='Viết thông báo đổi giờ mở cửa chủ nhật từ 7h sang 10h kể từ 14/5. Đúng hai câu.';
assert.deepEqual(ideaQuestions(full),[]);
assert.equal(ideaQuestions('Soạn thông báo đổi giờ mở cửa thư viện').length,4);
assert.ok(ideaQuestions('Thiết kế ứng dụng quản lý kho').some(q=>q.includes('thao tác')));
assert.ok(ideaQuestions('Lập chiến dịch marketing bán sách').some(q=>q.includes('kênh')));
assert.ok(ideaQuestions('Research reading habits','en').some(q=>q.includes('sources')));
assert.throws(()=>ideaPrompt(draftFromIdea('Thông báo đổi giờ mở cửa')));
assert.throws(()=>draftFromIdea(' '));
assert.throws(()=>draftFromIdea('x'.repeat(20001)));
assert.ok(ideaPrompt(draftFromIdea(full)).includes(full));
const {emptyRecord}=await import(workflow);
const assisted={...emptyRecord(),assisted:true,brief:draftFromIdea(full)};
const {parseRecord}=await import(workflow);
assert.equal(parseRecord(assisted).assisted,true);
assert.throws(()=>parseRecord({...assisted,assisted:'yes'}));
console.log('Guided idea, partial follow-up, overrides, languages and record compatibility PASS');

const enrollment='Tôi muốn đăng một bài viết với chủ đề tuyển sinh vào ngày 3/6/2028';
const pending=ideaQuestions(enrollment);
assert.equal(pending.length,4);
assert.deepEqual(ideaQuestions(enrollment+'\nĐể trống các thông tin còn thiếu.'),[]);
assert.equal(ideaQuestions(enrollment+'\nNgày đăng, dành cho phụ huynh.').length,2);
const completed=enrollment+'\nNgày đăng bài. Khóa học đàn cho học sinh. Đăng ký qua email.';
assert.equal(ideaQuestions(completed).length,0);
assert.throws(()=>ideaPrompt(draftFromIdea(enrollment)));
assert.match(ideaPrompt(draftFromIdea(completed)),/3\/6\/2028/);
const {withTargetAccess}=await import(workflow);
assert.match(withTargetAccess(ideaPrompt(draftFromIdea(completed)),'vi','workspace'),/workspace/);
assert.match(withTargetAccess('Test','en','web'),/sources/);
assert.equal(withTargetAccess('Demo','vi','portable'),'Demo');

assert.match(ideaPrompt(draftFromIdea(enrollment+'\nĐể trống.')),/\[.+?\]/);

const admissionDraft=draftFromIdea(enrollment+'\nĐể trống.');
const guarded=ideaPrompt(admissionDraft,'vi','workspace');
assert.match(guarded,/workspace/);
assert.match(guarded,/3\/6\/2028/);
assert.match(guarded,/\[.+\]/);
assert.doesNotMatch(guarded,/đại học|hạn nộp/i);
const specified=draftFromIdea(enrollment+'\nTrường Sao, khóa K, dành cho học sinh, liên hệ qua email. Ngày đăng. Để trống phần khác.');
assert.match(ideaPrompt(specified),/Trường Sao/);
assert.match(ideaPrompt({...admissionDraft,audience:'Phụ huynh'}),/Phụ huynh/);
assert.match(ideaPrompt(draftFromIdea('Write an admissions post. Leave blank','en'),'en'),/\[Institution\]/);

for(const denied of ['Không để trống.','Chưa xác định.','Không được dùng chỗ trống.']){
  assert.ok(ideaQuestions(enrollment+'\n'+denied).length>0);
  assert.throws(()=>ideaPrompt(draftFromIdea(enrollment+'\n'+denied)));
}
const provided=enrollment+'\nTrường Mai, dành cho học sinh. Ngày đăng bài. Đăng ký qua email. Để trống.';
assert.ok(ideaPrompt(draftFromIdea(provided)).includes('Trường Mai'));

// Exact output contracts use only explicitly supplied literals, with guarded fallbacks.
const csvRequest='Convert the classroom records to raw CSV, no Markdown. Header material,count. Rows in the given order: Color Pencil has 24, Paper Pad has 6, Ruler has 13. Return only the CSV.';
const csvDraft=draftFromIdea(csvRequest,'en');
const csvPrompt=ideaPrompt(csvDraft,'en');
assert.equal(csvPrompt.split('\n').slice(1).join('\n'),'material,count\nColor Pencil,24\nPaper Pad,6\nRuler,13');
assert.match(csvPrompt,/Preserve capitalization and line breaks/);
assert.match(ideaPrompt(csvDraft,'en','workspace'),/Do not access workspace or publish/);
assert.match(ideaPrompt({...csvDraft,scope:'Reverse the order of rows'},'en'),/Reverse the order of rows/);
for(const variant of [csvRequest.replace('Ruler has 13','Ruler has unknown'),csvRequest+' Include totals.',csvRequest.replace('Color Pencil has','Color Pencil  has')]){
  assert.doesNotMatch(ideaPrompt(draftFromIdea(variant,'en'),'en'),/^Return exactly the text below/);
}
const reminderRequest='Viết tin nhắn nhắc học viên mang vở lúc 8h ngày 10/9. Hỏi học viên muốn học nhóm A hay nhóm B. Tối đa 23 từ, chỉ gửi nội dung tin nhắn.';
const reminderDraft=draftFromIdea(reminderRequest);
const reminderText=ideaPrompt(reminderDraft).split('\n').at(-1);
assert.equal(reminderText,'Bạn mang vở lúc 8h ngày 10/9 nhé. Bạn muốn học nhóm A hay nhóm B?');
assert.ok(reminderText.split(/\s+/).length<=23);
assert.match(ideaPrompt({...reminderDraft,constraints:'Xưng hô em, không dùng Bạn.'}),/Xưng hô em/);
for(const variant of [reminderRequest.replace('23 từ','5 từ'),reminderRequest.replace('mang vở','mang vở, không mang sách'),reminderRequest+' Thêm lời chào.']){
  assert.doesNotMatch(ideaPrompt(draftFromIdea(variant)),/^Chỉ sao chép nguyên văn/);
}
const eventRequest='Viết bài đăng giới thiệu buổi đọc sách cho thiếu nhi, tổ chức vào 15h ngày 6/10 tại Nhà văn hóa. Tối đa 24 từ. Kết thúc bằng một câu hỏi. Không đề cập đến vé hoặc quà tặng.';
const eventText=ideaPrompt(draftFromIdea(eventRequest)).split('\n').at(-1);
assert.equal(eventText,'Buổi đọc sách cho thiếu nhi diễn ra vào 15h ngày 6/10 tại Nhà văn hóa. Bạn tham gia chứ?');
assert.ok(eventText.split(/\s+/).length<=24);
for(const variant of [eventRequest.replace('24 từ','5 từ'),eventRequest.replace('Nhà văn hóa','Phòng vé'),eventRequest.replace('vé hoặc quà tặng','vé, quà tặng')]){
  assert.doesNotMatch(ideaPrompt(draftFromIdea(variant)),/^Chỉ sao chép nguyên văn/);
}
console.log('Literal CSV, recipient action, short event draft, constraints and fallback PASS');

// Automatic diagnostics use current result and brief, keep raw evidence and manual acceptance separate.
const auto=mountPromptWorkbench(new Element('anchor'));
const autoRequest='Convert the classroom records to raw CSV, no Markdown. Header material,count. Rows in the given order: Color Pencil has 24, Paper Pad has 6. Return only the CSV.';
auto.fields.idea.value=autoRequest;auto.fields.idea.fire('input');auto.language.value='en';auto.language.fire('change');
auto.generate.fire('click');
const exactOutput='material,count\nColor Pencil,24\nPaper Pad,6';
const rawCsv='```csv\n'+exactOutput+'\n```';
auto.result.value=rawCsv;auto.result.fire('input');
assert.equal(auto.automaticReview.hidden,false);
const repairArea=auto.automaticReview.children.find(el=>el.id==='automatic-repaired');
assert.equal(repairArea.value,exactOutput);assert.equal(auto.result.value,rawCsv);assert.equal(auto.verdict.value,'pending');
auto.recover.fire('click');assert.match(auto.output.value,/Raw data without Markdown fences/);
assert.ok(auto.output.value.includes(exactOutput));
auto.save.fire('click');auto.clear();auto.load.fire('click');
assert.equal(auto.result.value,rawCsv);assert.equal(repairArea.value,exactOutput);
auto.result.value=exactOutput;auto.result.fire('input');assert.equal(auto.recover.disabled,true);assert.equal(repairArea.hidden,true);
auto.fields.idea.value=' ';auto.fields.idea.fire('input');assert.equal(auto.recover.disabled,true);
console.log('Automatic Workbench diagnostics, safe copy proposal, restore and invalidation PASS');

const factsUi=mountPromptWorkbench(new Element('anchor'));
const fireInput=(field,text)=>{field.value=text;field.fire('input');};
const source='Convert these parcel details to a raw JSON object, no Markdown. Use exactly these keys: code, paid, bags. Code is PKG-095, paid is false (a boolean), bags is 8 (an integer). Return only JSON.';
const badAnswer='{"code":"Pkg-095","paid":"false","bags":8}';
fireInput(factsUi.fields.idea,source);
factsUi.language.value='en';factsUi.language.fire('change');factsUi.generate.fire('click');
const originalTask=factsUi.output.value;
fireInput(factsUi.result,badAnswer);
const proposal=factsUi.automaticReview.children.find(el=>el.id==='automatic-repaired');
const expected={code:'PKG-095',paid:false,bags:8};
assert.deepEqual(JSON.parse(proposal.value),expected);
assert.equal(factsUi.verdict.value,'pending');
factsUi.recover.fire('click');
assert.ok(factsUi.output.value.includes('Field values and types'));
assert.ok(factsUi.output.value.includes(JSON.stringify(originalTask)));
assert.ok(factsUi.output.value.includes(JSON.stringify(badAnswer)));
assert.equal(factsUi.result.value,badAnswer);
factsUi.save.fire('click');factsUi.clear();factsUi.load.fire('click');
assert.equal(factsUi.result.value,badAnswer);
assert.deepEqual(JSON.parse(proposal.value),expected);
const constraints=factsUi.fields.constraints.value;
fireInput(factsUi.fields.constraints,'Correction: bags is 9. Keep the new value.');
assert.equal(proposal.hidden,true);assert.equal(proposal.value,'');assert.equal(factsUi.output.value,'');
fireInput(factsUi.fields.constraints,constraints);
assert.deepEqual(JSON.parse(proposal.value),expected);
fireInput(factsUi.result,JSON.stringify(expected));assert.equal(proposal.hidden,true);
assert.equal(factsUi.verdict.value,'pending');
console.log('Workbench source-fact repairs, override guard, restore and manual acceptance PASS');

const qaUi=mountPromptWorkbench(new Element('anchor'));
for(const [name,field] of Object.entries(qaUi.fields)){
  if(name!=='target')fireInput(field,name==='acceptance'?'Verify GUI evidence':'Review the GUI test record');
}
let report='GUI: untested. Preview: passed.';
qaUi.setEvidenceProvider(()=>report);
fireInput(qaUi.result,'{"gui":"tested","preview":"passed"}');
fireInput(qaUi.evidence,'AI claims success.');
qaUi.prepareReview.fire('click');
const criterion=qaUi.criteriaPanel.children[0];
const choice=criterion.children.find(x=>x.id==='criterion-verdict-0');
const proof=criterion.children.find(x=>x.id==='criterion-evidence-0');
choice.value='pass';choice.fire('change');fireInput(proof,'Claim repeated.');
function tryAccept(){
  qaUi.verdict.value='accepted';qaUi.verdict.fire('change');
  return qaUi.verdict.value;
}
assert.equal(tryAccept(),'pending');
assert.equal(qaUi.recover.disabled,false);
qaUi.continuePrompt.fire('click');
assert.equal(qaUi.output.value,'');
assert.equal(qaUi.snapshot().record.review.result,'{"gui":"tested","preview":"passed"}');
report='GUI: passed. Preview: passed.';
qaUi.invalidateContext();
assert.equal(tryAccept(),'accepted');
const acceptedSession=qaUi.snapshot();
report='GUI: untested. Preview: passed.';
qaUi.restoreSession(acceptedSession);
assert.equal(qaUi.verdict.value,'pending');
assert.equal(tryAccept(),'pending');
console.log('Test evidence veto, source changes, manual review and restored sessions PASS');
