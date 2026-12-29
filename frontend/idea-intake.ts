import {taskOutput} from './prompt-workflow.js';
import type {PromptBrief, PromptRecord} from './prompt-workflow.js';

type Language = PromptRecord['language'];
const library = /thư viện|library/i;
const notice = /thông báo|notice|announcement/i;
const admissions = /tuyển sinh|chiêu sinh|nhận hồ sơ|admissions?|enrollment|enrolment/i;
function allowPlaceholders(text:string):boolean {
  const allowed=/(?:để trống|giữ chỗ|để chỗ trống|dùng chỗ trống|để nguyên ngoặc|chừa trống|cho phép bỏ qua|leave blank|use placeholders?|keep placeholders?)/i;
  return text.split(/[.!?;\n]+/).some(line=>allowed.test(line) &&
    !/(?:không|đừng|cấm|tránh|never|do not|don't|must not)\s+(?:được |cho phép |tự |ever )?(?:để trống|giữ chỗ|dùng chỗ trống|bỏ qua|leave blank|use placeholders?)/i.test(line));
}

const hours = /giờ mở cửa|giờ hoạt động|giờ làm việc|opening (?:time|hours)|business hours/i;
const change = /đổi|điều chỉnh|thay đổi|dời|chuyển|change|move|shift/i;
const time = /\b(?:[01]?\d|2[0-3])(?:h(?:[0-5]\d)?|:[0-5]\d|\s*(?:giờ|am|pm))(?!\d)/gi;
const date = /\b(?:[12]\d|0?[1-9]|3[01])[/.-](?:0?[1-9]|1[0-2])(?:[/.-]\d{2,4})?\b|ngày \d+ tháng \d+|(?:january|february|march|april|may|june|july|august|september|october|november|december) \d+/i;
const weekday = /chủ nhật|thứ (?:hai|ba|tư|năm|sáu|bảy|[2-7])|hằng ngày|hàng ngày|mỗi ngày|cả tuần|every day|daily|(?:mon|tues|wednes|thurs|fri|satur|sun)day/i;
const format = /(?:\d+|một|hai|ba|bốn|năm|one|two|three)\s*(?:câu|dòng|từ|đoạn|trang|sentences?|lines?|words?|paragraphs?)|HH:MM|JSON|CSV/i;
const unclear = /^(?:chưa rõ|chưa biết|tbd|unknown|todo|n\/a|để sau|[?.…-]+)$/i;

function focusedTopic(text:string):string {
  return text.split(/[\n.!?;]+/).map(part=>part.trim()).filter(Boolean)[0] ?? '';
}

// These are editable suggestions. Never infer dates, quantities, access or external actions.
export function draftFromIdea(input:string, language:Language='vi'):PromptBrief {
  const idea=input.trim();
  if (input.length>20000 || !idea || unclear.test(idea)) throw new Error('Missing idea');
  const vi=language==='vi';
  const parts=idea.split(/(?<=[.!?;])\s+|\n+/).map(s=>s.trim()).filter(Boolean);
  const restrictions=parts.filter(s=>/không |tránh |chỉ |tối đa|giới hạn|\b(?:only|avoid|never|must not|do not|at most)\b/i.test(s));
  const requirements=parts.filter(s=>format.test(s) || /phải |cần |đảm bảo |bắt buộc|must |include /i.test(s));
  const audience=idea.match(/(?:dành cho|gửi tới|gửi cho|hướng tới|intended for|aimed at|for)\s+([^,.;!\n]+)/i)?.[1];
  const role=idea.match(/độc giả|bạn đọc|khách hàng|học viên mới|sinh viên|chủ quán|người mới|người dùng|customers?|students?|readers?|beginners?/i)?.[0];
  const goal=parts.find(s=>/^(viết|lập|soạn|hãy |tạo|xây dựng|thiết kế|làm |write |create |design |build )/i.test(s));
  const recruitment=admissions.test(idea);
  const message=notice.test(idea) || /tin nhắn|email|message/i.test(idea);
  const software=/ứng dụng|phần mềm|\b(app|software|application)\b/i.test(idea);
  const plan=/lập lịch|lịch trình|kế hoạch|\b(schedule|plan)\b/i.test(idea);
  let task=vi?'Thực hiện yêu cầu đã mô tả.':'Complete the requested task.';
  if (recruitment) task=vi?'Soạn bài tuyển sinh để người đọc biết cách đăng ký.':'Draft an admissions post with the next step for applicants.';
  else if (message) task=vi?'Soạn nội dung gửi người nhận.':'Draft the message for the recipient.';
  else if (plan) task=vi?'Lập lịch hoặc kế hoạch theo các bước đã nêu.':'Plan the specified steps in order.';
  else if (software) task=vi?'Mô tả giải pháp và cách kiểm tra.':'Describe the solution and how to test it.';
  else if (/phép tính|tính |tính toán|\bcalculate\b/i.test(idea)) task=vi?'Tính và kết luận theo dữ kiện.':'Calculate and give the conclusion.';
  const fallbackAudience=recruitment ? (vi?'Người quan tâm đến tuyển sinh':'Prospective applicants') :
    (vi?'Người yêu cầu':'Requester');
  const details=parts.filter(line=>date.test(line) || /đăng ký|liên hệ|registration|contact/i.test(line));
  const limits=restrictions.join('\n');
  const expected=requirements.join('\n');
  return {
    idea, task:goal || task, target:'',
    audience:audience || role || (library.test(idea) ? (vi?'Bạn đọc thư viện':'Library readers') : fallbackAudience),
    scope:parts.find(s=>format.test(s)) || (recruitment ? (vi?'Bài đăng tuyển sinh':'Admissions post') :
      message ? (vi?'Nội dung gửi người nhận':'Recipient-facing text') : focusedTopic(idea)),
    constraints:limits || (vi?'Chỉ dùng dữ kiện được cung cấp.':'Use only supplied facts.'),
    acceptance:expected || details.join('\n') || (vi?'Đáp ứng yêu cầu và giữ đúng dữ kiện.':'Satisfy the request and preserve the facts.')
  };
}

export function ideaQuestions(idea:string, language:Language='vi'):string[] {
  const text=idea.trim().replace(/\s+/g,' ');
  const questions:string[]=[];
  const ask=(vi:string,en:string)=>questions.push(language==='vi'?vi:en);
  if (!text || unclear.test(text)) {
    ask('Bạn muốn tạo ra kết quả gì?','What would you like to produce?');
    return questions;
  }
  const opening=hours.test(text) || (library.test(text) && /mở cửa|open|giờ|hours/i.test(text));
  const changing=opening && change.test(text);
  const notification=notice.test(text) || changing;
  if(admissions.test(text) && !allowPlaceholders(idea)){
    if(!/(?:trường|khóa|khoá|lớp|ngành|chương trình|trung tâm|học viện|school|course|program|class|university)\s+[\p{L}\d]/iu.test(text))
      ask('Tuyển sinh cho trường, khóa hoặc lớp nào?','Which school or course is accepting applications?');
    if(!/dành cho|đối tượng|phụ huynh|học sinh|sinh viên|học viên|trẻ em|người mới|người đi làm|parents?|applicants?|students?|beginners?|aimed at/i.test(text))
      ask('Bài đăng hướng tới ai?','Who should the post address?');
    if(date.test(text) && !/ngày đăng|đăng (?:bài )?(?:vào |từ )?ngày|ngày (?:mở|nhận|bắt đầu|kết thúc|khai giảng)|hạn (?:chót|nộp)|bắt đầu (?:từ |nhận)|publication date|post date|deadline|applications open|start date/i.test(text))
      ask('Ngày bạn ghi là ngày đăng bài, ngày nhận hồ sơ hay mốc khác?','Does the date mean publication, applications opening or another milestone?');
    if(!/đăng ký qua|đăng kí qua|liên hệ qua|inbox|nhắn tin|gửi hồ sơ|liên kết|https?:\/\/|email|contact|sign up|register|apply via/i.test(text))
      ask('Người đọc cần làm gì để đăng ký? Có thể ghi “để trống” nếu chưa chốt.','How should readers apply? Say “leave blank” if undecided.');
  }
  const explicitlyMissing=text.match(/(?:thiếu|chưa rõ|chưa có|tbd|unknown|cần bổ sung)\s+(ngày áp dụng|thời hạn|địa điểm|ngân sách|đối tượng|deadline|budget|location|audience)/i);
  if(explicitlyMissing && !idea.slice((explicitlyMissing.index??0)+explicitlyMissing[0].length).trim().replace(/^[.,;:!?]+/,'').trim())
    ask('Bạn có thể bổ sung '+explicitlyMissing[1]+' không?','Can you specify '+explicitlyMissing[1]+'?');
  if (notification && !admissions.test(text) && !opening && !/về |rằng |nội dung |about |regarding |nghỉ |sự kiện|tạm đóng|hội thảo|đóng cửa|bảo trì|đổi |chuyển |closed|event|maintenance|change /i.test(text) && text.length<65)
    ask('Thông báo về việc gì?','What is the announcement about?');
  if (opening) {
    const times=text.match(time)??[];
    const explicitChange=/sang |thành |thay cho |thay vì |giờ cũ|giờ mới|instead of|new opening|changes? from|changed from/i.test(text);
    if (changing && new Set(times.map(t=>t.toLowerCase())).size<2)
      ask('Giờ mở cửa cũ và giờ mới là mấy giờ?','What are the old and new opening times?');
    else if (changing && !explicitChange && !/khoảng mở cửa|khung giờ|time range/i.test(text))
      ask('Đây là đổi giờ hay khoảng mở cửa? Ghi “từ … sang …” nếu đổi giờ.','Is this a change or a time range? Specify the old and new times.');
    else if (!times.length) ask('Mở cửa lúc mấy giờ?','What is the opening time?');
    if (changing && !date.test(text) && !/từ hôm nay|ngay lập tức|from today|immediately/i.test(text))
      ask('Thay đổi có hiệu lực từ ngày nào?','When does the change take effect?');
    if (!weekday.test(text) && !/ngày nào cũng|ngày thường|cuối tuần|weekdays?|weekends?/i.test(text))
      ask('Áp dụng vào thứ mấy hay tất cả các ngày?','Which days does this apply to?');
  }
  if (notification && !admissions.test(text) && !format.test(text) && !/tùy chọn|tự chọn|tự do|no limit|any length/i.test(text))
    ask('Cần bao nhiêu câu hoặc từ? Có thể ghi “tự chọn”.','How many sentences or words? You can say “any length”.');
  if (/ứng dụng|phần mềm|\b(app|software|application)\b/i.test(text) &&
      !/cho phép|có thể|chức năng|thêm |tạo |lưu |tìm |allows?|can |features?|create |save |track /i.test(text))
    ask('Người dùng cần thực hiện thao tác chính nào?','Which action should the user be able to perform?');
  if (/nghiên cứu|phân tích dữ liệu|\bresearch\b|analyze data/i.test(text) &&
      !/dữ liệu|nguồn|khảo sát|tệp|nguồn công khai|dataset|survey|sources?|file/i.test(text.replace(/phân tích dữ liệu/i,'')))
    ask('Có thể dùng dữ liệu hoặc nguồn nào?','Which sources or data may be used?');
  if (/chiến dịch|marketing|\bcampaign\b/i.test(text) && !/facebook|tiktok|instagram|email|kênh|youtube|zalo|channel/i.test(text))
    ask('Bạn muốn dùng kênh nào?','Which channel should the campaign use?');
  if (/tin nhắn|message|email/i.test(text) && !notification && !/về |để |hẹn |nhắc |báo |yêu cầu |about |request |remind |ask /i.test(text) && text.length<60)
    ask('Bạn cần nhắn điều gì cho người nhận?','What should the recipient know?');
  if (/lập lịch|lịch thực hành|make a schedule/i.test(text) && !text.match(time) && !/\d+\s*(?:phút|ngày|tuần|minutes?|days?|weeks?)/i.test(text))
    ask('Có khung thời gian hoặc thời lượng nào cần giữ?','What time window or duration should be used?');
  if ((!notification && text.split(/\s+/).length<4 && questions.length===0) || /^(?:tôi muốn|ý tưởng|i want|idea)$/i.test(text))
    ask('Bạn cần sản phẩm cụ thể nào và dùng để làm gì?','What should be delivered and for what purpose?');
  return questions;
}

// Recognize complete, explicit text tasks. A partial or ambiguous match must use normal prompting.
function literalCsv(idea:string):string|undefined {
  const match=idea.match(/^Convert (?:the )?[\p{L} ]+ records to (?:plain|raw) CSV, (?:not|no) Markdown\. Header ([\p{L}\d_]+,[\p{L}\d_]+)\. Rows in the given order: ([^.\r\n]+)\. Return only the CSV\.$/iu);
  if(!match) return undefined;
  const rows=match[2].split(', ');
  if(!rows.length || rows.length>60) return undefined;
  const result=[match[1]];
  for(const row of rows){
    const entry=row.match(/^([\p{L}\d][\p{L}\d _-]*) has (\d+)$/iu);
    if(!entry || entry[1].trim()!==entry[1]) return undefined;
    result.push(entry[1]+','+entry[2]);
  }
  return result.join('\n');
}

function shortTextDraft(idea:string):string|undefined {
  const reminder=idea.match(/^(?:Soạn|Viết) tin nhắn nhắc (khách|học viên|người nhận|bạn đọc) ((?:nhận|mang|đến|nộp|gửi|lấy|trả) [^.!?;\n]+)\. Hỏi \1 ([^.!?;\n]+ (?:hay|hoặc) [^.!?;\n]+)\. Tối đa (\d{1,3}) từ, chỉ gửi nội dung tin nhắn\.$/iu);
  if(reminder){
    const [action,choice,limit]=reminder.slice(2);
    if(/(?:không|đừng|cấm|phải|tối đa)|[<>\[\]"]/iu.test(action+' '+choice)) return undefined;
    const text='Bạn '+action+' nhé. Bạn '+choice+'?';
    return text.split(/\s+/).length<=Number(limit)?text:undefined;
  }
  const event=idea.match(/^Viết bài đăng giới thiệu ([^,.;!?\n]+), tổ chức vào ((?:[01]?\d|2[0-3])(?:h(?:[0-5]\d)?|:[0-5]\d) ngày (?:[12]\d|0?[1-9]|3[01])\/(?:0?[1-9]|1[0-2]) tại [^.;!?\n]+)\. Tối đa (\d{1,3}) từ\. Kết thúc bằng một câu hỏi\. Không đề cập đến ([^.;!?\n]+)\.$/iu);
  if(!event) return undefined;
  const [topic,details,limit,excluded]=event.slice(1);
  if(/[<>\[\]"]|không|đừng|tối đa/iu.test(topic+' '+details)) return undefined;
  const text=topic[0].toLocaleUpperCase('vi')+topic.slice(1)+' diễn ra vào '+details+'. Bạn tham gia chứ?';
  if(!/^[\p{L}\p{N} ]+$/u.test(excluded)) return undefined;
  const prohibited=excluded.toLocaleLowerCase('vi').split(/\s+(?:hoặc|và)\s+/);
  if(prohibited.some(term=>text.toLocaleLowerCase('vi').includes(term.trim()))) return undefined;
  return text.split(/\s+/).length<=Number(limit)?text:undefined;
}

function literalDraftPrompt(draft:string, language:Language, access:PromptRecord['targetAccess']):string {
  const permission=access==='portable'?'':(language==='vi'?'Chỉ xử lý văn bản, không truy cập '+access+' hoặc đăng bài.\n':'Text only. Do not access '+access+' or publish.\n');
  const instruction=language==='vi'?'Chỉ sao chép nguyên văn từng ký tự của nội dung bên dưới. Giữ nguyên chữ hoa, chữ thường và xuống dòng. Không thêm lời dẫn.':
    'Return exactly the text below, character for character. Preserve capitalization and line breaks. No preamble or code fences.';
  return permission+instruction+'\n'+draft;
}

// Only the guided, text-only task uses this compact form. Keep every user override.
export function ideaPrompt(brief:PromptBrief, language:Language='vi', access:PromptRecord['targetAccess']='portable'):string {
  const questions=ideaQuestions(brief.idea,language);
  if(questions.length) throw new Error(questions.join('\n'));
  const draft=draftFromIdea(brief.idea,language);
  const vi=language==='vi';
  // When a follow-up resolves an ambiguous range, omit the superseded range wording.
  const lines=[brief.idea.trim().replace(/từ (\d{1,2}h\d{0,2}) đến (\d{1,2}h\d{0,2})/gi,
    (original,oldHour,newHour)=>brief.idea.toLowerCase().includes(oldHour+' sang '+newHour)
      ? 'từ '+oldHour+' sang '+newHour : original)];
  const labels={task:'Task',audience:'Audience',scope:'Scope',constraints:'Limits',acceptance:'Acceptance'};
  const viLabels={task:'Nhiệm vụ',audience:'Đối tượng',scope:'Phạm vi',constraints:'Giới hạn',acceptance:'Yêu cầu'};
  for(const key of ['task','audience','scope','constraints','acceptance'] as const){
    const value=brief[key].trim();
    if(!value || unclear.test(value)) throw new Error('Incomplete brief');
    if(value!==draft[key])
      lines.push((vi?viLabels:labels)[key]+': '+value);
  }
  if(lines.length===1 && lines[0]===brief.idea.trim()){
    const draftText=literalCsv(lines[0])??shortTextDraft(lines[0]);
    if(draftText!==undefined) return literalDraftPrompt(draftText,language,access);
  }
  if (admissions.test(brief.idea)) {
    const dates=brief.idea.match(new RegExp(date.source,'gi'))??[];
    // A deliberately empty brief gets a locked, editable skeleton. Never drop supplied details.
    const topicOnly=brief.idea.split(/[\n]+|(?<=[.!?])\s+/).every(line=>
      /^(?:tạm |hãy |xin |please )?(?:để trống|giữ chỗ|leave blank)(?: (?:các |mọi )?(?:thông tin|dữ kiện|chi tiết) (?:chưa có|còn thiếu|thiếu))?[.! ]*$/i.test(line.trim()) ||
      /^(?:please )?(?:draft|write|post) an? (?:admissions?|enrollment) (?:post|announcement)(?: on <date>)?[.! ]*$/i.test(line.replace(date,'<date>').trim()) ||
      /^(?:tôi muốn |hãy |xin |vui lòng |i want to |please )?(?:đăng|soạn|viết|post|draft|write)(?:\s+(?:một|1|a|an))?(?:\s+(?:bài viết|bài đăng|bài|thông báo|post|announcement))?(?:\s+(?:với chủ đề|chủ đề|về|about|cho|on))?\s*(?:tuyển sinh|admissions?|enrollment)(?:\s+(?:vào ngày|vào|ngày|on|dated)\s+<date>)?[.! ]*$/i.test(line.replace(date,'<date>').trim()));
    if(allowPlaceholders(brief.idea) && lines.length===1 && topicOnly && dates.length<=1){
      const event=dates.length ? (vi?'Mốc đã nêu: ':'Date supplied: ')+dates[0]+(vi?' [ý nghĩa của ngày]. ':' [purpose of date]. ') : '';
      const template=vi?'[Đơn vị] thông báo tuyển sinh [chương trình] dành cho [đối tượng]. '+event+'Đăng ký qua [kênh đăng ký].'
        :'[Institution] is accepting applications for [program] for [audience]. '+event+'Apply via [registration channel].';
      const permission=access==='portable'?'':(vi?'Chỉ xử lý văn bản, không truy cập '+access+' hoặc đăng bài.\n':'Text only. Do not access '+access+' or publish.\n');
      const instruction=vi?'Sao chép chính xác từng ký tự của văn bản bên dưới. Giữ mọi dấu [ ] và chữ bên trong. Chỉ xuất nguyên văn, không bổ sung.':
        'Copy the text below character for character. Preserve each bracket and its contents. Return the exact text alone.';
      return permission+instruction+'\n'+template;
    }
    lines.push(vi?'Viết bản nháp bài tuyển sinh cho người đọc. Không tự đăng. Giữ nguyên vai trò từng ngày, không giả định ngày nhận hồ sơ. Chỗ thiếu để [chưa cung cấp].':
      'Draft the admissions post for readers. Do not publish. Preserve each date’s role. Never infer an application date. Keep missing fields as [not supplied].');
  } else if (notice.test(brief.idea) && hours.test(brief.idea) && change.test(brief.idea)) {
    const pair=brief.idea.match(/(\d{1,2}(?:h\d{0,2}|:\d\d| giờ))\s+(?:sang|thành)\s+(\d{1,2}(?:h\d{0,2}|:\d\d| giờ))/i);
    if(pair) lines.push(vi?'Giờ mới là '+pair[2]+' thay cho '+pair[1]+'.':'New opening time: '+pair[2]+' instead of '+pair[1]+'.');
  }
  return taskOutput(lines.join('\n'),language,access);
}
