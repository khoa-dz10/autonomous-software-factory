import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source = readFileSync(new URL('../dist/i18n.js', import.meta.url), 'utf8');
const stored = new Map();
globalThis.localStorage = {getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value)};
function element(text='') {
  const attributes = new Map();
  return {textContent:text,value:'',dataset:{},hidden:true, listeners:{},
    getAttribute:key=>attributes.get(key),setAttribute:(key,value)=>attributes.set(key,value),
    addEventListener(type,callback){this.listeners[type]=callback;}};
}
const selector=element(), control=element(), label=element(), status=element(), raw=element(), field=element();
label.dataset.i18n='Language';
const elements=[label,status,raw,field];
globalThis.document={documentElement:{lang:''},getElementById:id=>({'app-language':selector,'app-language-control':control}[id]),
  querySelectorAll:query=>elements.filter(el=>query==='[data-i18n]' ? el.dataset.i18n : query==='[data-i18n-bound]' ? 'i18nBound' in el.dataset : false)};
let serial=0;
const load=()=>import('data:text/javascript;base64,'+Buffer.from(source+'\n// '+serial++).toString('base64'));
const m=await load();
m.initializeLanguage();
assert.equal(selector.value,'vi');
assert.equal(document.documentElement.lang,'vi');
assert.equal(label.textContent,'Ngôn ngữ');
assert.equal(control.hidden,false);
m.bindText(status,()=>m.t('Created: {name}',{name:'Passed'}));
m.bindText(raw,()=>m.t('Passed'));
m.rawText(raw,'Passed');
m.bindValue(field,()=>m.t('None'));
m.rawValue(field,'None');
selector.value='en';selector.listeners.change();
assert.equal(label.textContent,'Language');
assert.equal(status.textContent,'Created: Passed');
assert.equal(raw.textContent,'Passed');
assert.equal(field.value,'None');
assert.equal(stored.get('asf.studio.locale'),'en');
assert.equal((await load()).t('Create scaffold'),'Create scaffold');
selector.value='vi';selector.listeners.change();
assert.equal(status.textContent,'Đã tạo: Passed');
assert.equal(raw.textContent,'Passed');
assert.equal(field.value,'None');
assert.equal(document.documentElement.lang,'vi');
stored.set('asf.studio.locale','invalid');
assert.equal((await load()).t('Create scaffold'),'Tạo bộ khung');
// A raw result removes the marker. The next status must rejoin live updates.
m.bindText(raw,()=>m.t('Language'));
m.bindValue(field,()=>m.t('Language'));
assert.equal(raw.textContent,'Ngôn ngữ');
assert.equal(field.value,'Ngôn ngữ');
selector.value='en';
selector.listeners.change();
assert.equal(raw.textContent,'Language');
assert.equal(field.value,'Language');
// Translation bindings on a workflow suggestion end at the first user edit.
const snapshot=m.tForCurrentLanguage();
const typed='Passed {task} $& 🧾';
m.bindValue(field,()=>m.t('Design'));
m.unbindValue(field);
selector.value='vi';
selector.listeners.change();
assert.equal(field.value,'Design');
assert.equal(snapshot('Task: {task}',{task:typed}),'Task: '+typed);
assert.equal(m.t('Task: {task}',{task:typed}),'Tác vụ: '+typed);
assert.equal(m.t('Unknown {literal} $&'),'Unknown {literal} $&');

globalThis.localStorage={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
const restricted=await load();restricted.initializeLanguage();
assert.equal(selector.value,'vi');selector.value='en';selector.listeners.change();
assert.equal(restricted.t('Create scaffold'),'Create scaffold');
console.log('M39 locale defaults, live labels, user edits, stable prompt language, raw output and storage PASS');
