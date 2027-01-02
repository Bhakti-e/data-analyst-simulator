import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../workplace-context.js', import.meta.url),'utf8');
function setup(conference=true){
 const data=new Map(),ctx={AvighnaWorkday:{context:()=>({conference,shiftId:'test'})},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}};
 vm.createContext(ctx);vm.runInContext(source,ctx);return ctx.AvighnaWorkplace;
}
test('questions use actual slide content and leave empty slides alone',()=>{
 const deck={slides:[{title:'Refund metric',notes:'Unique eligible orders'},{title:'Project logo'},{title:'Incomplete refresh',notes:'Missing data'}]};
 const api=setup();
 assert.equal(api.presentationQuestions(deck).length,2);
 assert.equal(api.presentationQuestions(deck)[0].slide,0);
 assert.equal(api.presentationQuestions(deck)[1].slide,2);
 assert.equal(setup(false).presentationQuestions(deck).length,0);
 assert.equal(api.presentationQuestions({slides:[{},{}]}).length,0);
});
test('local meeting response needs a meaningful sentence, allows escalation and provides feedback',()=>{
 const api=setup(),q=api.presentationQuestions({slides:[{title:'Refund metric'}]})[0];
 assert.equal(api.reviewAnswer(q,'yes').ok,false);
 assert.equal(api.reviewAnswer(q,'I counted unique orders after removing duplicate records.').ok,true);
 assert.match(api.reviewAnswer(q,'I just looked at all rows.').feedback,/Revisit/);
 assert.match(api.reviewAnswer(q,'I need to check with the data owner.').feedback,/missing information/);
});
test('a support SLA deck never asks about unrelated finance decisions',()=>{
 const api=setup(),deck={id:'test2',title:'Support SLA',slides:[{title:'First response breach rate',notes:'Eligible closed ticket IDs'},{title:'Channel comparison',notes:'Missing response timestamps'}]};
 const questions=api.presentationQuestions(deck);
 assert.equal(questions.length,2);assert.match(questions[0].question,/service-response metric/);
 assert.doesNotMatch(questions.map(q=>q.question).join(' '),/refund|finance|revenue|forecast/i);
 const answers=questions.map(q=>({speaker:q.speaker,question:q.question,answer:'I will check missing data with the owner.'}));
 assert.equal(api.receipt(deck,new Set([0,1]),answers).ok,true);
 assert.match(api.currentReceipt().title,/Support SLA/);
});
test('a single job entry retains practice in the virtual browser',()=>{
 const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
 assert.match(read('index.html'),/id="landingMonth" hidden/);
 assert.match(read('index.html'),/id="workplaceEntry">Start Your Job/);
 assert.match(read('analyst-browser.js'),/frame\.src='\.\/index\.html\?reference=1#month'/);
 assert.match(read('avighna-conference-tv.js'),/delta>0&&pendingQuestion\(\)/);
 assert.match(read('avighna-conference-tv.js'),/questions\.some\(q=>!answers\.has\(q\)\)/);
});

test('retrospective notes are anonymous and distinguish appreciation and improvement',()=>{
 const {retrospective:r}=setup();
 assert.equal(r.stage('unknown','No'),false);assert.equal(r.stage('well','We checked the source first.'),true);assert.equal(r.stage('wrong','The refresh was incomplete.'),true);
 assert.equal(r.list().length,0);assert.equal(r.pending(),2);assert.equal(r.publish(),true);assert.equal(r.pending(),0);
 const good=r.list().find(n=>n.column==='well'),bad=r.list().find(n=>n.column==='wrong');assert.equal('author' in good,false);assert.equal(r.respond(good.id),true);assert.equal(r.respond(bad.id,''),false);assert.equal(r.respond(bad.id,'Add a reconciliation alert before publication.'),true);
 const updated=r.list().find(n=>n.column==='well'),issue=r.list().find(n=>n.column==='wrong');assert.equal(updated.appreciated,true);assert.match(issue.action,/reconciliation/);
});

test('facilitator publishes the player and anonymous scripted group notes in one batch',()=>{
 const {retrospective:r}=setup();assert.equal(r.stage('well','My note is not displayed before collection.'),true);
 assert.equal(r.collectTeam(),true);assert.equal(r.pending(),4);assert.equal(r.list().length,0);
 assert.equal(r.collectTeam(),true);assert.equal(r.pending(),4);assert.equal(r.publish(),true);
 assert.equal(r.list().length,4);assert.ok(r.list().every(n=>!('author' in n)));
});

test('workday clock does not shadow assignment status while rendering',()=>{
 const source=fs.readFileSync(new URL('../workday.js',import.meta.url),'utf8');
 const body=source.slice(source.indexOf('function updateClock(){'),source.indexOf('function selfReviewLines('));
 let called=0;
 const clockNode={},statusNode={dataset:{}},card={querySelector:()=>null};
 const floating={};
 const sample=[{id:'DA-101',steps:[]}];
 const ctx={tasks:sample,activeTasks:()=>sample,done:()=>false,workplaceMode:true,state:{started:true,selected:'DA-101',since:1},dialog:{open:false,querySelector:()=>statusNode},floating,notice:'',clock:()=> '09:00',virtual:()=>0,completedAll:()=>false,paused:()=>false,status:()=>{called++;return 'Assigned';},deadline:()=>30,$:id=>id==='workplaceClock'?clockNode:null};
 vm.createContext(ctx);vm.runInContext(body+'\nupdateClock()',ctx);
 assert.equal(statusNode.textContent,'Assigned');assert.equal(called,2);assert.match(clockNode.textContent,/09:00/);
});
test('private work items include explicit recipient and attachments, team announcements stay separate',()=>{
 const source=fs.readFileSync(new URL('../workday.js',import.meta.url),'utf8');
 const block=source.slice(source.indexOf(' mail(){if(!state.started)'),source.indexOf(' source(){const t='));
 const first={id:'DA-101',title:'Morning stand-up & scope',owner:'Ananya',brief:'Prepare scope'},second={id:'DA-102',title:'Audit source',owner:'Vikram',brief:'Inspect rows',source:'id,amount\nA,10',filename:'orders.csv'};
 const tasks=[first,second,{},{},{},{}],ctx={tasks,state:{started:true,since:1,shiftId:'demo',events:{}},available:t=>t===first,done:()=>false,clock:()=> '09:30',deadline:()=>30,Date};
 vm.createContext(ctx);const api=vm.runInContext('({'+block+'})',ctx);
 const inbox=api.mail();
 assert.equal(inbox.length,1);assert.equal(inbox[0].recipient,'player');
 assert.match(inbox[0].to,/Junior Data Analyst/);assert.equal(inbox[0].attachments[0].kind,'txt');
 assert.match(inbox[0].attachments[0].body,/Prepare scope/);
 assert.equal(api.announcements()[0].channel,'general');
 ctx.available=t=>t===first||t===second;
 assert.equal(api.mail()[1].attachments[0].body,second.source);
 const mail=fs.readFileSync(new URL('../analyst-mail.js',import.meta.url),'utf8');
 assert.match(mail,/filter\(m=>m.recipient==='player'\)/);
 assert.match(mail,/button\('Open attachment'/);
 assert.match(mail,/function updateUnread\(/);
});

test('presentation questions use actual slide topics and receipt retains typed responses',()=>{
 const api=setup(),deck={id:'demo',assignment:'test',title:'Executive evidence',slides:[{title:'Revenue',notes:'7,050 net paid'},{title:'Refund metric',notes:'30% unique eligible orders and 1,900 refunded'},{title:'Incomplete refresh',notes:'1,150 gap; hold publishing'}]};
 const questions=api.presentationQuestions(deck);assert.equal(questions[0].slide,1);assert.match(questions[0].question,/Refund metric/);assert.equal(questions[1].slide,2);
 const visited=new Set([0,1,2]);assert.equal(api.receipt(deck,visited,[]).ok,false);
 const answers=JSON.parse(JSON.stringify(questions.map(q=>({speaker:q.speaker,question:q.question,answer:'Verify the unique order IDs and reconcile the refresh.'}))));
 assert.equal(api.receipt(deck,visited,answers).ok,true);assert.equal(api.currentReceipt().answers.length,2);
});

test('conference laptop exposes real room app entry points and mirrors presenting slides to both displays',()=>{
 const source=fs.readFileSync(new URL('../avighna-conference-tv.js',import.meta.url),'utf8');
 for(const label of ['Mail','File Explorer','PowerPoint','Notepad'])assert.ok(source.includes("['"+label+"',"));
 assert.match(source,/Room Notepad text/);assert.match(source,/localStorage.setItem\(notesKey/);
 assert.match(source,/terminalLive=new T.MeshBasicMaterial\(\{map:texture\}\)/);
 assert.match(source,/screen.material=new T.MeshBasicMaterial\(\{map:texture\}\)/);
});
