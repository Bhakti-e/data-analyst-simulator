import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const source=read('workday.js');
const slice=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)));
const work=vm.runInNewContext('const analyst=true;'+slice('const CSV=','\n]:[')+'\n]:[];({tasks,summary:SUPPORT_SUMMARY})');
test('initial analyst handoff is independent of presentation; second project stays behind completed retail work',()=>{
  const tasks=Array.from(work.tasks);
  assert.equal(tasks.length,9);
  const final=tasks.find(t=>t.id==='DA-106');
  assert.match(final.owner,/Analytics lead/);
  assert.match(final.brief,/deck is optional/i);
  assert(!final.steps.some(s=>s.kind==='conference'));
  assert.deepEqual(Array.from(tasks.slice(6),t=>t.id),['DA-201','DA-202','DA-203']);
  assert.equal(tasks[6].requires[0],'DA-106');
  assert.equal(tasks[7].requires[0],'DA-201');
  assert.equal(tasks[8].requires[0],'DA-202');
  assert(tasks.slice(6).every(t=>t.project==='support'&&t.due>510));
  assert.doesNotMatch(tasks.slice(6).flatMap(t=>[t.title,t.brief]).join(' '),/refund|finance/i);
  assert(source.includes('Support leadership owns staffing.'));
});
test('next project persists prior evidence, begins at next workday and cannot start before initial shift is complete',()=>{
 const data={started:true,finished:{'DA-101':{}},events:{manager:{done:true}},elapsed:300*60000,since:0,selected:'DA-106'};
 const ctx={state:data,tasks:work.tasks,analyst:true,activeTasks:()=>work.tasks.filter(t=>!t.project||data.nextProjectStarted),done:t=>!!data.finished[t.id],backgroundPaused:false,notice:'',noticeTarget:'',virtual:()=>300,addLog:()=>{},save:()=>{},render:()=>{}};
 vm.createContext(ctx);
 vm.runInContext(slice('function completedAll(){','const paused=')+';globalThis.api={startNextProject,nextProjectReady,completedAll}',ctx);
 ctx.api.startNextProject();assert.equal(data.nextProjectStarted,undefined);
 for(const t of work.tasks.slice(0,6))data.finished[t.id]={at:300,late:false};
 assert(ctx.api.nextProjectReady());ctx.api.startNextProject();
 assert.equal(data.nextProjectStarted,true);assert.equal(data.elapsed,510*60000);
 assert.equal(data.selected,'DA-201');assert.equal(Object.keys(data.finished).length,6);
 assert.equal(ctx.api.completedAll(),false);
});
test('saved support dashboard check requires correct source, rate, grouping, average, chart and no filter',async()=>{
 const good={name:'SLA report',csv:work.summary,group:'0',metric:'3',agg:'Average',chart:'bar',filter:'All'};
 let reports=[];
 const ctx={read:()=>reports,normalizeCsv:s=>String(s).trim().replace(/\r/g,''),SUPPORT_SUMMARY:work.summary,SUMMARY:'other',window:{}};
 vm.createContext(ctx);vm.runInContext(slice('async function checkNative(kind){','async function grade(')+';globalThis.check=checkNative;',ctx);
 for(const bad of [null,{...good,csv:'fake'},{...good,metric:'2'},{...good,agg:'Sum'},{...good,group:'1'},{...good,chart:'table'},{...good,filter:'Phone'}]){
  reports=bad?[bad]:[];await assert.rejects(ctx.check('support-dashboard'),/No saved chart/);
 }
 reports=[good];assert.match(await ctx.check('support-dashboard'),/SLA report/);
});
function fixture(mail){
 const data=new Map(),localStorage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
 const boot=()=>{const ctx={window:{AvighnaConferenceMailSource:()=>mail},localStorage};vm.runInNewContext(read('avighna-conference-deck.js'),ctx);return ctx.window.AvighnaConferenceDeck;};
 return {boot,data};
}
const message=(id,label='First')=>({id,subject:label,sender:'You',body:'Optional review',attachments:[{kind:'pptx',name:'Deck',deck:{slides:[{title:'SLA',body:'Analysis'}]}}]});
test('conference inbox hides duplicate/no-attachment mail, deletes only conference copies, and preserves room Downloads',()=>{
 const mail=[message('a'),message('b'),message('c','Other'),{id:'empty',subject:'No attachment',attachments:[]}];
 const f=fixture(mail),api=f.boot();assert.deepEqual(Array.from(api.inbox(),m=>m.id),['a','c']);
 const id=api.inbox()[0].attachments[0].id;assert.equal(api.download(id).saved,true);
 assert.equal(api.deleteMessage('a'),true);assert.deepEqual(Array.from(api.inbox(),m=>m.id),['c']);
 assert.equal(api.clearInbox(),1);assert.equal(f.boot().inbox().length,0);
 assert.equal(f.boot().downloaded().length,1);assert.equal(mail.length,4);
 mail.push(message('new','New'));assert.equal(f.boot().inbox()[0].id,'new');
});
