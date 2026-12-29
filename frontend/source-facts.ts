/** Reconstruct only complete, unambiguous contracts from the original user text.
 * Never extract source facts from the external answer, benchmark rubric or inferred brief fields.
 */
type Scalar=string|boolean|number;
type SourceData =
  | {kind:'json'; entries:Map<string,Scalar>}
  | {kind:'array'; values:(Scalar|null)[]}
  | {kind:'post'; product:string; audience:string; banned:string[]; limit:number}
  | {kind:'csv'; rows:string[][]}
  | {kind:'schedule'; slots:{from:string;to:string;activity:string}[]};

export interface FactContract {
  source:SourceData;
  proposal:string;
}

function typedScalar(text:string):Scalar|undefined {
  const boolean=/^(true|false) \((?:a boolean|boolean)\)$/i.exec(text);
  if(boolean)return boolean[1].toLowerCase()==='true';
  const integer=/^(-?(?:0|[1-9]\d*)) \((?:an integer|số nguyên)\)$/i.exec(text);
  if(integer && Number.isSafeInteger(Number(integer[1])))return Number(integer[1]);
  if(/^"[\p{L}\d _-]+"$/u.test(text))return text.slice(1,-1);
  // Preserve case for compact codes and labels; skip ambiguous, negated or unknown values.
  if(/^[A-Za-z][A-Za-z0-9_-]*$/.test(text) && !/^(?:true|false|null|unknown|none|tbd|todo|missing|unspecified|optional|not|undefined)$/i.test(text))return text;
}

// A list of explicit key=value pairs provides both field names and their values.
// Quotes disambiguate strings such as "005" and "false". Reject partial parses.
function fieldList(idea:string):string[]|undefined {
  const text=idea.match(/^(?:Return only (?:raw )?JSON\. (?:Exact fields|Fields)|Chỉ (?:trả|xuất) JSON(?: thuần)?\. (?:Dữ liệu|Các trường)): ([^.;\n]+(?:; [^.;\n]+)*)\.?$/iu)?.[1];
  if(!text)return;
  const assignments=text.split('; ');
  const keys:string[]=[];
  const statements:string[]=[];
  for(const item of assignments){
    const pair=item.match(/^([A-Za-z_][\w-]*) *= *(.+)$/u);
    if(!pair)return;
    const raw=pair[2];
    const value=/^-?(?:0|[1-9]\d*)$/.test(raw)?raw+' (an integer)':
      /^(?:true|false)$/.test(raw)?raw+' (a boolean)':/^"[\p{L}\d _-]+"$/u.test(raw)?raw:undefined;
    if(value===undefined)return;
    keys.push(pair[1]);
    statements.push(pair[1]+' is '+value);
  }
  return [text,keys.join(', '),statements.join(', ')];
}

function objectContract(idea:string):FactContract|undefined {
  const match=idea.match(/^Convert (?:these|the) [\p{L} -]{1,70} (?:details|records) to a raw JSON object, no Markdown\. Use exactly these keys: ([\w-]+(?:, *[\w-]+)*)\. ([^.\n]+)\. Return only JSON\.$/iu)
    ??idea.match(/^Chỉ xuất JSON thuần\. Dùng đúng các khóa: ([\w-]+(?:, *[\w-]+)*)\. ([^.\n]+)\. Chỉ trả JSON\.$/iu)
    ??fieldList(idea);
  if(!match)return;
  const keys=match[1].split(/, */);
  const names=new Map(keys.map(key=>[key.toLowerCase(),key]));
  if(names.size!==keys.length || keys.length>60)return;
  const values=new Map<string,Scalar>();
  for(const statement of match[2].split(/, */)){
    const part=statement.match(/^([\w-]+) (?:is|là) (.+)$/iu);
    if(!part)return;
    const key=names.get(part[1].toLowerCase());
    const value=typedScalar(part[2]);
    if(!key || values.has(key) || value===undefined)return;
    values.set(key,value);
  }
  if(values.size!==keys.length || keys.some(k=>['__proto__','prototype','constructor'].includes(k.toLowerCase())))return;
  const entries=new Map(keys.map(key=>[key,values.get(key)!]));
  return {source:{kind:'json',entries},proposal:JSON.stringify(Object.fromEntries(entries),null,2)};
}

function tableContract(idea:string):FactContract|undefined {
  const match=idea.match(/^(?:Make|Produce|Write) (?:raw|plain) CSV, (?:not|no) Markdown\. Header ([\p{L}0-9_]+,[\p{L}0-9_]+)\. Include rows in (?:the given )?order: ([^.\n]+)\. Return only CSV\.$/iu)
    ??idea.match(/^Chỉ xuất CSV thuần\. Tiêu đề ([\p{L}0-9_]+,[\p{L}0-9_]+)\. Các hàng theo thứ tự: ([^.\n]+)\. Chỉ trả CSV\.$/iu)
    ??idea.match(/^(?:Return only (?:raw )?CSV|Chỉ (?:trả|xuất) CSV(?: thuần)?)\. (?:Header|Tiêu đề): ([\p{L}0-9_]+,[\p{L}0-9_]+)\. (?:Rows in order|Các dòng theo thứ tự): ([^.\n]+)\.?$/iu);
  if(!match)return;
  const header=match[1].split(',');
  if(header[0].toLowerCase()===header[1].toLowerCase())return;
  const rows=[header];
  const names=new Set<string>();
  for(const entry of match[2].split(/, */)){
    const pair=entry.match(/^([\p{L}\d][\p{L}\d _-]*): (\d+)$/u);
    if(!pair || pair[1]!==pair[1].trim() || rows.length>60 || /^(?:unknown|tbd|missing|chưa rõ)$/iu.test(pair[1]))return;
    if(names.has(pair[1]))return;
    names.add(pair[1]);
    rows.push([pair[1],pair[2]]);
  }
  return {source:{kind:'csv',rows},proposal:rows.map(row=>row.join(',')).join('\n')};
}

function timeText(minutes:number):string {
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}

function scheduleContract(idea:string):FactContract|undefined {
  const plan=idea.match(/^Lập lịch (?:học|làm việc|thực hành) ((?:[01]\d|2[0-3]):[0-5]\d) đến ((?:[01]\d|2[0-3]):[0-5]\d), ([^.\n]+)\. Mỗi hoạt động một dòng, ghi khoảng giờ HH:MM (?:rồi|sau đó) tên hoạt động\. Chỉ có (\d{1,2}|một|hai|ba|bốn|năm|sáu) dòng\.$/iu);
  if(!plan)return;
  const quantity=['','một','hai','ba','bốn','năm','sáu'].indexOf(plan[4].toLowerCase());
  const tasks=plan[3].split(/, */);
  if(tasks.length!==(quantity>0?quantity:Number(plan[4])) || tasks.length>40)return;
  const minutes=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3));
  let cursor=minutes(plan[1]);
  const end=minutes(plan[2]);
  const slots=[];
  for(const task of tasks){
    const step=task.match(/^([\p{L}]+(?: [\p{L}]+){0,9}) ([1-9]\d{0,3}) phút$/iu);
    if(!step || /(?:^| )(?:khoảng|tầm|hơn|gần|chừng|dưới|trên|hoặc|tối đa|tối thiểu|ít nhất|song song|đồng thời|dự kiến|không|bỏ qua|xấp xỉ|thêm|ít hơn|nhiều hơn|gần đúng)(?: |$)/iu.test(step[1]))return;
    const next=cursor+Number(step[2]);
    if(next>end)return;
    slots.push({from:timeText(cursor),to:timeText(next),activity:step[1]});
    cursor=next;
  }
  if(cursor!==end)return;
  return {source:{kind:'schedule',slots},proposal:slots.map(s=>s.from+'–'+s.to+' '+s.activity).join('\n')};
}

// Parse the whole list, never a set of numbers scraped from explanatory text.
function arrayContract(text:string):FactContract|undefined {
  const en=/^(?:Return|Output) only (?:a |the )?(?:raw |plain )?JSON array\. (.+?)\. (?:No Markdown|No code fences)\.$/iu.exec(text);
  const vi=/^Chỉ (?:trả|xuất)(?: về)? mảng JSON(?: thuần)?\. (.+?)\. Không dùng Markdown\.$/iu.exec(text);
  const body=(en??vi)?.[1];
  const simple=text.match(/^(?:Return only (?:a |the )?(?:raw )?JSON array|Chỉ (?:trả|xuất) mảng JSON)[:.] (?:Values in order|Các phần tử theo thứ tự): (\[.*\])\.?$/iu);
  if(simple)return arrayFromLiteral(simple[1]);
  if(!body)return;
  const numbers=body.match(/^(?:Use (?:the )?numbers:? (.+) in (?:that|the given) order|Giữ nguyên thứ tự các số: (.+))$/iu);
  if(numbers){
    const items=(numbers[1]??numbers[2]).split(/, */);
    if(items.length>128 || !items.every(v=>/^-?(?:0|[1-9]\d*)$/.test(v)))return;
    return flatArray(items.map(Number));
  }
  const list=body.match(/^(?:Preserve these values in order|Giữ nguyên các giá trị theo thứ tự): (\[.*\])$/iu);
  if(list)return arrayFromLiteral(list[1]);
  if(/^(?:Use an empty array|Dùng mảng rỗng)$/iu.test(body))return flatArray([]);
}

function arrayFromLiteral(text:string):FactContract|undefined {
  // The contract covers only safe integers, booleans, nulls and quoted strings.
  const bare=text.replace(/"(?:\\.|[^"\\])*"/g,'').replace(/true|false/g,'');
  if(/[.eE]/.test(bare))return;
  try{return flatArray(JSON.parse(text));}catch{return;}
}

function flatArray(values:unknown):FactContract|undefined {
  if(!Array.isArray(values)||values.length>128)return;
  for(const item of values){
    if(item===null||typeof item==='boolean')continue;
    if(typeof item==='number' && Number.isSafeInteger(item) && !Object.is(item,-0))continue;
    if(typeof item==='string' && item.length<=180 && !/[\p{C}]/u.test(item))continue;
    return;
  }
  return {source:{kind:'array',values},proposal:JSON.stringify(values)};
}

function shortPostContract(text:string):FactContract|undefined {
  // Only plain product/audience pairs. Extra instructions, unsupported exclusions and impossible
  // lengths must remain available for a manual review rather than a fabricated copy proposal.
  const match=text.match(/^(?:Viết|Soạn) (?:một )?bài (?:đăng|viết) giới thiệu ([\p{L}\d -]+?) (?:dành )?cho ([\p{L}\d -]+)\. (?:Tối đa|Không quá) ([1-9]\d{0,2}) từ\. Kết thúc bằng (?:một )?câu hỏi\. Không (?:thêm|nhắc đến|đề cập đến) ([\p{L} ]+)\.$/iu);
  if(!match)return;
  const [,product,audience,max,exclusions]=match;
  const banned=exclusions.toLowerCase().split(/ (?:hoặc|và|hay) /u);
  if(!banned.every(term=>['giá','giá bán','ưu đãi','khuyến mãi','khuyến mại','giảm giá','quà tặng','phí giao hàng'].includes(term)))return;
  // Stay within the short product-copy pattern; other exclusions require manual interpretation.
  if(!banned.some(term=>term==='giá'||term==='giá bán'))return;
  const phrase=product+' cho '+audience;
  if(!/^[\p{L}\d]+(?:[ -][\p{L}\d]+)*$/u.test(phrase) || phrase.length>180)return;
  // Identify forbidden instructions as phrases. In Vietnamese, "từ" is also part of
  // everyday nouns, so it cannot establish a new constraint on its own.
  const ambiguous=/(?:^| )(?:không|chưa|đừng|hoặc|và|chỉ|cho|thêm|bỏ qua|tối đa|dành cho|tránh|hãy|phải|kèm theo|đính kèm|giới hạn|cấm|yêu cầu|dưới \d+|từ \d+|bắt buộc|ngoại trừ|thay vì)(?: |$)/iu;
  if(ambiguous.test(product)||ambiguous.test(audience))return;
  const limit=Number(max);
  const options=['Bạn đang tìm '+phrase+'?', 'Bạn cần '+phrase+'?', 'Chọn '+phrase+'?'];
  const proposal=options.find(option=>option.split(' ').length<=limit);
  // Match whole terms, so a prohibited word cannot match a prefix of another word.
  const words=' '+phrase.toLowerCase()+' ';
  if(!proposal || banned.some(term=>words.includes(' '+term+' ')))return;
  return {source:{kind:'post',product,audience,banned,limit},proposal};
}

export function factContract(idea:string):FactContract|undefined {
  const text=idea.trim();
  if(text.length>20000 || /[\r\n]/.test(text))return;
  // Do not normalize whitespace inside data fields.
  if(/[ \t]{2}|\t/.test(text))return;
  return arrayContract(text)??shortPostContract(text)??objectContract(text)??tableContract(text)??scheduleContract(text);
}
