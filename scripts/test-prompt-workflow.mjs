import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// The desktop build emits ES modules for WebView while package.json uses CommonJS.
const source=readFileSync(new URL('../dist/prompt-workflow.js',import.meta.url),'utf8');
const m=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const empty=m.emptyRecord();
assert.deepEqual(m.missingFields(empty.brief),m.briefKeys.filter(key=>key!=='target'));
assert.throws(()=>m.buildPrompt(empty.brief));
assert.match(m.buildClarification(empty.brief,'vi'),/Bạn muốn/);
const partial={...empty.brief,idea:'Ứng dụng quản lý sách',audience:'Thủ thư'};
const viQuestions=m.buildClarification(partial,'vi');
assert.match(viQuestions,/chức năng/);
assert.match(viQuestions,/kết quả mong đợi/);
assert.doesNotMatch(viQuestions,/Ai sẽ sử dụng/);
assert.match(m.buildClarification({...partial,idea:'Marketing campaign'},'en'),/channels/);
assert.match(m.buildClarification({...partial,idea:'Nghiên cứu trải nghiệm'},'vi'),/nguồn dữ liệu/);
assert.match(m.buildClarification({...partial,idea:'Research software'},'en'),/What should this task include/);
assert.equal(m.buildClarification(Object.fromEntries(m.briefKeys.map(key=>[key,'filled'])),'en'),'');
const placeholders=Object.fromEntries(m.briefKeys.map(key=>[key,'filled']));
for(const language of ['vi','en']){
  const unnamed={...placeholders,target:''};
  assert.deepEqual(m.clarificationFields(unnamed),[]);
  assert.equal(m.buildClarification(unnamed,language),'');
  assert.doesNotThrow(()=>m.buildPrompt(unnamed,language));
  const record={...m.emptyRecord(),language,brief:unnamed,
    review:{result:'Answer',verdict:'revise',evidence:'Needs detail'}};
  assert.match(m.buildContinuation(record),/Answer/);
  assert.equal(m.parseRecord(JSON.parse(JSON.stringify(record))).brief.target,'');
  record.brief={...unnamed,target:'Selected AI'};
  assert.equal(m.parseRecord(JSON.parse(JSON.stringify(record))).brief.target,'Selected AI');
  assert.ok(!m.buildPrompt(record.brief,language).includes('Selected AI'));
}
placeholders.acceptance=' Chưa rõ ';
assert.deepEqual(m.clarificationFields(placeholders),['acceptance']);
assert.throws(()=>m.buildPrompt(placeholders));
assert.match(m.buildClarification(placeholders,'vi'),/bằng chứng/);
placeholders.acceptance='Tìm được sách theo tên';
assert.doesNotThrow(()=>m.buildPrompt(placeholders));

for(const [idea,task] of [
  ['Ứng dụng quản lý sách','Lập kế hoạch triển khai'],
  ['Chiến dịch giới thiệu sản phẩm','Viết kế hoạch nội dung'],
  ['Nghiên cứu trải nghiệm học tập','Đề xuất phương pháp khảo sát']
]){
  const record=m.emptyRecord();
  record.brief={idea,audience:'Người dùng mới',scope:'Bản thử nghiệm',
    constraints:'Không gọi API trả phí',acceptance:'Có kế hoạch và bằng chứng',
    target:'AI bên ngoài',task};
  const prompt=m.buildPrompt(record.brief);
  for(const key of m.briefKeys.filter(key=>key!=='target')) assert.ok(prompt.includes(record.brief[key]));
  assert.ok(!prompt.includes(record.brief.target));
  for(const kind of m.promptKinds){
    record.kind=kind;
    assert.ok(m.buildPrompt(record.brief,'vi',kind).length>prompt.length/2);
    assert.equal(m.parseRecord(record).kind,kind);
  }
  record.kind='task';
  assert.deepEqual(m.parseRecord(JSON.parse(JSON.stringify(record))),record);
  assert.throws(()=>m.buildContinuation(record));
  record.review={result:'Bản nháp',verdict:'revise',evidence:'Thiếu tiêu chí đo'};
  assert.match(m.buildContinuation(record),/Thiếu tiêu chí đo/);
  record.review.verdict='accepted';
  assert.throws(()=>m.buildContinuation(record));
  record.review.criteria=m.reviewCriteria(record.brief.acceptance);
  record.review.criteria[0].verdict='pass';
  assert.throws(()=>m.buildContinuation(record));
  record.review.criteria[0].evidence='Verified against the answer';
  assert.match(m.buildContinuation(record),/Đề xuất nhiệm vụ tiếp theo/);
  record.language='en';
  assert.match(m.buildContinuation(record),/Propose the next task/);
  record.review.evidence='  ';
  assert.throws(()=>m.buildContinuation(record));
}
const criteriaRecord=m.emptyRecord();
criteriaRecord.brief={...Object.fromEntries(m.briefKeys.map(key=>[key,'filled'])),acceptance:'First\nSecond'};
criteriaRecord.review={result:'Answer',verdict:'accepted',evidence:'Reviewed',criteria:m.reviewCriteria(criteriaRecord.brief.acceptance)};
assert.equal(criteriaRecord.review.criteria.length,2);
criteriaRecord.review.criteria.forEach(c=>{c.verdict='pass';c.evidence='Observed';});
assert.equal(m.criteriaReady(criteriaRecord),true);
criteriaRecord.brief.acceptance='First\nChanged';
assert.equal(m.criteriaReady(criteriaRecord),false);
assert.throws(()=>m.buildContinuation(criteriaRecord));
assert.throws(()=>m.parseRecord({...criteriaRecord,review:{...criteriaRecord.review,criteria:[{criterion:'x',verdict:'invented',evidence:''}]}}));
const accessRecord=m.emptyRecord();
accessRecord.brief=Object.fromEntries(m.briefKeys.map(key=>[key,'filled']));
for(const language of ['vi','en']){
  const portable=m.buildPrompt(accessRecord.brief,language);
  const web=m.buildPrompt(accessRecord.brief,language,'task','web');
  const workspace=m.buildPrompt(accessRecord.brief,language,'task','workspace');
  assert.notEqual(web,portable);
  assert.notEqual(workspace,portable);
  assert.notEqual(web,workspace);
  assert.match(web,language==='vi'?/Nếu có công cụ tra cứu/:/If browsing is available/);
  assert.match(workspace,language==='vi'?/Nếu có quyền truy cập workspace/:/If workspace access is available/);
  accessRecord.targetAccess='workspace';
  accessRecord.language=language;
  accessRecord.review={result:'Answer',verdict:'revise',evidence:'Missing detail'};
  assert.equal(JSON.parse(m.buildContinuation(accessRecord).split('\n')[1]).originalPrompt,workspace);
  assert.equal(m.parseRecord(JSON.parse(JSON.stringify(accessRecord))).targetAccess,'workspace');
}
const oldAccess={...accessRecord};delete oldAccess.targetAccess;
assert.equal(m.parseRecord(oldAccess).targetAccess,'portable');
assert.throws(()=>m.parseRecord({...accessRecord,targetAccess:'admin'}));
assert.throws(()=>m.parseRecord({version:2}));
assert.throws(()=>m.parseRecord({...empty,brief:{...empty.brief,idea:42}}));
assert.throws(()=>m.parseRecord({...empty,review:{...empty.review,verdict:'unknown'}}));
assert.throws(()=>m.parseRecord({...empty,language:'unknown'}));
assert.throws(()=>m.parseRecord({...empty,kind:'unknown'}));
const legacy={...empty};delete legacy.language;
assert.equal(m.parseRecord(legacy).language,'vi');
assert.throws(()=>m.parseRecord({...empty,review:{...empty.review,result:'x'.repeat(100001)}}));
console.log('Prompt workflow checks passed for software, marketing and research.');

const {taskOutput}=m;
const mathCase='Kho có 79 chai, bán 17 chai rồi nhận thêm 3 chai. Có đủ cho đơn 70 chai không?';
assert.match(taskOutput(mathCase,'vi','portable'),/79 - 17 \+ 3 = 65 chai.*thiếu 5/);
for(const bad of [mathCase.replace('3 chai','3 hộp'),mathCase.replace('79','7,9'),mathCase+' Hỏng 4 chai.',mathCase.replace('79','9007199254740993')])
  assert.doesNotMatch(taskOutput(bad,'vi','portable'),/Dữ kiện tính được/);
const timeline='Lập lịch 09:45 đến 10:20, xem 15 phút, làm 20 phút.';
assert.match(taskOutput(timeline,'vi','portable'),/09:45–10:00\n10:00–10:20/);
for(const bad of [timeline.replace('10:20','11:00'),timeline+' Song song.',timeline.replace('15 phút','15,5 phút')])
  assert.doesNotMatch(taskOutput(bad,'vi','portable'),/Mỗi dòng ghi khoảng giờ/);
assert.match(taskOutput('Write the email','en','portable'),/finished deliverable/);
assert.doesNotMatch(taskOutput('Make a table','en','portable'),/State assumptions/);

const twoRows=mathCase.replace('Có đủ','Viết một dòng tính, một dòng kết luận có đủ');
assert.match(taskOutput(twoRows,'vi','portable'),/65 chai\nKhông đủ, thiếu 5 chai/);
assert.match(taskOutput(twoRows.replace('70 chai','60 chai'),'vi','portable'),/Đủ, thừa 5 chai/);
assert.match(taskOutput(twoRows.replace('70 chai','65 chai'),'vi','portable'),/Vừa đủ/);
assert.doesNotMatch(taskOutput(twoRows.replace('79 chai','2 chai'),'vi','portable'),/dòng dưới đây/);
const manualTask={...empty.brief,idea:'Soạn tin nhắn',audience:'Cư dân',scope:'Một tin nhắn',constraints:'Không thêm giá',acceptance:'Đúng dữ kiện',task:'Nhắc lịch họp'};
const manualPrompt=m.buildPrompt(manualTask,'vi','task','workspace');
for(const field of ['idea','task','scope','constraints','acceptance','audience'])assert.ok(manualPrompt.includes(manualTask[field]));
assert.ok(manualPrompt.includes('workspace') && !manualPrompt.includes('Nêu giả định'));
assert.match(m.buildPrompt(manualTask,'vi','plan'),/giả định/);
console.log('Task formatting, numeric boundaries, permissions and manual brief PASS');

// ASF-PROMPT-QUALITY-001: keep recipient roles, permission and exact output constraints.
const messageRequest='Soạn tin nhắn nhắc khách nhận ảnh lúc 16h ngày 18/7. Hỏi khách chọn màu ấm hay lạnh. Tối đa 30 từ.';
const viMessage=m.taskOutput(messageRequest,'vi','portable');
assert.ok(viMessage.includes(messageRequest));
assert.match(viMessage,/Giữ đúng hành động, người thực hiện và mốc hẹn/);
assert.match(viMessage,/Tự kiểm tra giới hạn độ dài/);
assert.doesNotMatch(viMessage,/workspace/);
const enMessage='Write a text message to the recipient. Keep it under 20 words.';
const enOutput=m.taskOutput(enMessage,'en','workspace');
assert.ok(enOutput.includes(enMessage));
assert.match(enOutput,/who does what and when/);
assert.match(enOutput,/Silently check any stated length limit/);
assert.match(enOutput,/If workspace access is available/);
assert.match(enOutput,/Never claim verification/);
assert.match(m.taskOutput('Write an announcement. Leave blank.','en','portable'),/Preserve the requested blanks/);
console.log('Prompt quality guidance and existing access constraints PASS');

for(const language of ['vi','en']){
  const record={...m.emptyRecord(),kind:'audit',language,brief:{...placeholders,target:''}};
  const restored=m.parseRecord(JSON.parse(JSON.stringify(record)));
  assert.equal(restored.kind,'audit');
  const prompt=m.buildPrompt(restored.brief,language,restored.kind,'workspace');
  assert.match(prompt,language==='vi'?/chưa đủ bằng chứng/:/insufficient evidence/);
  assert.match(prompt,language==='vi'?/Chỉ đọc, dừng khi thiếu quyền/:/Read only and stop if access is missing/);
  assert.ok(prompt.includes(restored.brief.constraints.trim()));
}

const contract={idea:'Delivery audit',audience:'Owner',scope:'JSON with keys owner and state.',
  constraints:'Use provided evidence only. Output JSON only. Never send or edit files.',
  acceptance:'Use the requested keys. No extra fields.',task:'Read the dispatch state.',target:''};
const slim=m.buildPrompt(contract,'en','task','workspace');
for(const item of Object.values(contract))if(item)assert.ok(slim.includes(item));
assert.match(slim,/workspace access/);
assert.ok(slim.includes('JSON only: "owner","state"'));
assert.doesNotMatch(m.buildPrompt({...contract,scope:'JSON with keys owner and state and date.'},'en'),/JSON only: "/);
assert.doesNotMatch(m.buildPrompt({...contract,scope:'CSV or JSON with keys a and b.'},'en'),/JSON only: "/);

assert.deepEqual(m.jsonFieldPair('JSON gồm price và units.'),['price','units']);
assert.deepEqual(m.jsonFieldPair('JSON gồm price và units và total.'),[]);
assert.deepEqual(m.jsonFieldPair('JSON keys Name and name.'),[]);
assert.deepEqual(m.jsonFieldPair('JSON fields a and b, plus c.'),[]);
assert.deepEqual(m.jsonFieldPair('CSV keys name and amount.'),[]);
const statusBrief={...contract,scope:'JSON keys ready and pending. Keep status words.'};
assert.match(m.buildPrompt(statusBrief,'en'),/Extract exact facts. Keys: "ready","pending"/);
assert.match(m.buildPrompt({...contract,scope:'JSON gồm x và y dạng chuỗi.'},'vi'),/nghĩa từng khóa/);

const simple={...contract,constraints:'Use supplied evidence only. Output JSON without Markdown. Do not edit files.'};
const quick=m.buildPrompt(simple,'en','task','portable');
assert.equal(quick.split('\n').length,6);
for(const field of Object.values(simple))assert.ok(quick.includes(field));
assert.match(m.buildPrompt(simple,'en','task','workspace'),/workspace access/);
assert.ok(!m.isSimpleExtraction({...simple,scope:'JSON array with keys alpha and beta.'}));
assert.ok(!m.isSimpleExtraction({...simple,scope:'JSON keys owner and state. Keep status words.'}));
assert.ok(!m.isSimpleExtraction({...simple,constraints:'Output JSON without Markdown.'}));
assert.ok(!m.isSimpleExtraction({...simple,task:'Line 1\nLine 2'}));
assert.match(m.buildPrompt(simple,'en','audit'),/audit/i);
