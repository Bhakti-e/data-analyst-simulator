import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../workplace-context.js', import.meta.url),'utf8');
function setup(conference=true){
 const data=new Map(),ctx={AvighnaWorkday:{context:()=>({conference,shiftId:'test'})},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}};
 vm.createContext(ctx);vm.runInContext(source,ctx);return ctx.AvighnaWorkplace;
}
test('executive questions interrupt distinct slides; no questions before assignment',()=>{
 const deck={slides:[{},{},{},{}]};
 const api=setup();
 assert.equal(api.presentationQuestions(deck).length,2);
 assert.equal(api.presentationQuestions(deck)[0].slide,0);
 assert.equal(api.presentationQuestions(deck)[1].slide,2);
 assert.equal(setup(false).presentationQuestions(deck).length,0);
});
test('local meeting response needs a meaningful sentence and provides feedback',()=>{
 const api=setup(),q=api.presentationQuestions({slides:[{},{}]})[0];
 assert.equal(api.reviewAnswer(q,'yes').ok,false);
 assert.equal(api.reviewAnswer(q,'I counted unique orders after removing duplicate records.').ok,true);
 assert.match(api.reviewAnswer(q,'I just looked at all rows.').feedback,/Revisit/);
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
