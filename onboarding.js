/* First-run guidance: next step, one path through the three curricula, fewer apps and readable run results. */
(() => {
'use strict';
const CAREER_CASES=17, MAX_ROWS=20, MAX_COLUMNS=8;

/* ---------- Pure logic (tested with node --test) ---------- */
function nextStep(s){
 const make=(id,path,text,label)=>({id,path,text,label});
 if(!s.complete){
  const day=s.day, where='Foundation, day '+day+' of 3. ';
  const f=(id,text,label)=>make(id,1,where+text,label);
  if(day===1){
   if(s.replyUnread)return f('readReply','Vikram replied. Read his message.','Open his reply');
   if(s.approved)return f('startNext','Your audit is approved. Start day 2.','Start day 2');
   if(s.evidence)return s.replied
    ?f('reviseEmail','Vikram asked for a revision. Fix what his reply lists and send it again.','Revise email')
    :f('emailVikram','Email Vikram your count and choose what should happen next.','Write email');
   if(!s.met&&!s.briefRead&&!s.replied)return f('readBrief','Talk to Ananya to get your brief.','Talk to Ananya');
   return f('writeQuery','Write a SQL query that counts the extra rows.','Open {analysis}');
  }
  if(s.passed)return day<3
   ?f('startNext','Day '+day+' passed. Start day '+(day+1)+'.','Start day '+(day+1))
   :f('startNext','Day 3 passed. Finish the foundation to open the career month.','Finish foundation');
  if(!s.briefRead)return f('readBrief','Read today’s brief.','Read brief');
  return f('writeQuery',day===2?'Work out the refund loss for each category, in Python or SQL.':'Total the refund loss with SQL, counting each order once.','Open {analysis}');
 }
 const done=Math.min(s.careerDone||0,CAREER_CASES);
 if(done<CAREER_CASES)return make('career',2,'Step 2 of 3, career month: '+done+' of '+CAREER_CASES+' cases done.','Continue career month');
 if(!s.workdayDone)return make('workday',3,'Step 3 of 3: try the workday shift.','Try the workday');
 return make('done',3,'All three steps are complete. Your reports are in {dashboard}.','Open {dashboard}');
}

function pathSteps(s){
 const done=Math.min(s.careerDone||0,CAREER_CASES), at=nextStep(s);
 const rows=[
  {title:'Foundation, 3 days',state:s.complete?'Done':'Day '+s.day+' of 3'},
  {title:'Career month, '+CAREER_CASES+' cases',state:done>=CAREER_CASES?'Done':s.complete?done+' of '+CAREER_CASES+' done':'After the foundation'},
  {title:'Workday shift',state:s.workdayDone?'Done':s.complete?'Ready when you are':'Best after the foundation'}
 ];
 return rows.map((row,i)=>({...row,current:at.id!=='done'&&at.path===i+1}));
}

const unique=rows=>[...new Map(rows.map(r=>[r.order_id,r])).values()];
const total=(rows,value)=>rows.reduce((n,r)=>n+value(r),0);
const refund=r=>r.amount*r.refunded;
const amount=r=>r.amount;
const byCategory=(rows,value)=>rows.reduce((out,r)=>{out[r.category]=(out[r.category]||0)+value(r);return out;},Object.create(null));
const same=(a,b)=>typeof a==='number'&&Math.abs(a-b)<1e-9;
const plural=(n,word)=>n+' '+word+(n===1?'':'s');
const TWICE='This counts repeated orders twice. Keep each order_id once before you add up refunds.';
const NOT_REFUNDED='This looks like order value that includes orders which were not refunded. Only refunded orders are a loss.';

/* Returns '' when the result is right. day is 0, 1 or 2; ledger is the live data the query ran on. */
function runHint({day,mode,rows,actual,ledger}){
 if(day!==1&&mode==='python')return 'This task is checked with SQL. Switch to the SQL tab and run your query there.';
 const once=unique(ledger);
 if(day!==1){
  if(!rows?.length)return 'The query returned no rows. Return one row holding one number.';
  if(rows.length>1||rows[0].length>1)return 'Your result has '+plural(rows.length,'row')+' and '+plural(rows[0].length,'column')+'. This task needs one number: one row and one column.';
  const value=rows[0][0];
  if(typeof value!=='number')return 'The result is not a number. Return a count or a total, not text or an empty value.';
  if(day===0){
   if(same(value,ledger.length-once.length))return '';
   if(same(value,ledger.length))return 'That is the total number of rows. The question asks only for the extra rows created by repeats.';
   if(same(value,once.length))return 'That is the number of distinct order IDs. The question asks how many rows are left over beyond those.';
   return 'The count does not match. Think about how many rows are left over if each order_id is kept once.';
  }
  if(same(value,total(once,refund)))return '';
  if(same(value,total(ledger,refund)))return TWICE;
  if(same(value,total(once,amount))||same(value,total(ledger,amount)))return NOT_REFUNDED;
  return 'The total does not match. Check which rows are refunded and that each order counts once.';
 }
 if(mode==='sql'){
  if(!rows?.length)return 'The query returned no rows. Return one row for each category.';
  if(rows[0].length!==2)return 'In SQL this task needs two columns: category, then total refunded amount.';
  if(!actual)return 'Each row needs a category name and a number, with one row per category.';
 }else{
  if(actual===null||actual===undefined)return 'result is still empty. Assign a dictionary of category to refunded amount to result.';
  if(typeof actual!=='object'||Array.isArray(actual))return 'result is not a dictionary. It should map each category to its refunded amount.';
 }
 const expected=byCategory(once,refund), keys=Object.keys(actual);
 if(keys.some(k=>!(k in expected)))return 'Your keys are not the product categories. Group by the category column.';
 if(Object.keys(expected).some(k=>!Object.hasOwn(actual,k)))return 'A category is missing. Include every category, even if its refund total is zero.';
 if(keys.some(k=>typeof actual[k]!=='number'))return 'Each category needs a number as its value.';
 if(keys.every(k=>same(actual[k],expected[k])))return '';
 const raw=byCategory(ledger,refund);
 if(keys.some(k=>!same(actual[k],expected[k])&&same(actual[k],raw[k])))return TWICE;
 const all=byCategory(ledger,amount), allOnce=byCategory(once,amount);
 if(keys.some(k=>!same(actual[k],expected[k])&&(same(actual[k],all[k])||same(actual[k],allOnce[k]))))return NOT_REFUNDED;
 return 'The totals do not match. Check which rows are refunded and that each order counts once.';
}

function errorHint(message,{mode,columns=[]}={}){
 const text=String(message);
 let hit;
 if(mode==='python'){
  if(/timed out/i.test(text))return 'Python took too long. Check for an endless loop, or check your connection and try again.';
  if(/not JSON serializable|array of size 1/i.test(text))return 'result must be a plain dictionary. A pandas Series can be converted with .to_dict().';
  if((hit=text.match(/KeyError: ['"]?([^'"\n]+)/)))return 'There is no column or key called '+hit[1]+'. Check the spelling against df.columns.';
  if((hit=text.match(/NameError: name ['"]([^'"]+)/)))return 'Python does not know the name '+hit[1]+'. Define it first, or fix the spelling.';
  if(/SyntaxError|IndentationError/.test(text))return 'Python could not read the code. Check brackets, quotes, colons and indentation.';
  return 'The Python code stopped with an error. The original message is below.';
 }
 if((hit=text.match(/no such table: (\S+)/i)))return 'There is no table called '+hit[1]+'. The table is orders.';
 if((hit=text.match(/no such column: (\S+)/i)))return 'There is no column called '+hit[1]+'.'+(columns.length?' The columns are '+columns.join(', ')+'.':'');
 if((hit=text.match(/no such function: (\S+)/i)))return 'SQLite has no function called '+hit[1]+'.';
 if((hit=text.match(/near "([^"]*)": syntax error/i)))return 'SQLite could not read the query near "'+hit[1]+'". Check commas, brackets and the order of keywords.';
 if(/incomplete input/i.test(text))return 'The query stops early. Finish the statement and close any brackets or quotes.';
 if(/unrecognized token|syntax error/i.test(text))return 'SQLite could not read the query. Check quotes, commas and brackets.';
 if(/misuse of aggregate/i.test(text))return 'COUNT or SUM is used where SQLite cannot work it out. Move it to SELECT or HAVING.';
 return 'The query did not run. The original message is below.';
}

/* Everything the run panel shows, worked out from one run. */
function runReport({pass,day,mode,ledger,run,error,note,earlier}){
 const kept=day===0&&earlier!==undefined?'Your earlier verified result of '+earlier+' extra rows still counts.':'';
 if(error!==undefined){
  let hint=errorHint(error,{mode,columns:Object.keys(ledger[0]||{})});
  if(day===1&&mode==='python')hint+=' You can also use the SQL tab and return category and total refund loss.';
  return {pass:false,kept,headline:'Not run. The '+(mode==='python'?'code':'query')+' failed.',hint,error:String(error),columns:[],rows:[],raw:String(error)};
 }
 let columns=run.columns||[], rows=run.rows||[];
 const actual=run.actual;
 if(mode==='python'&&actual!==null&&actual!==undefined){
  if(Array.isArray(actual)){columns=['value'];rows=actual.map(v=>[v]);}
  else if(typeof actual==='object'){columns=['category','value'];rows=Object.entries(actual);}
  else{columns=['result'];rows=[[actual]];}
 }
 const headline=pass?(day===0?'Pass. Your SQL count is verified.':'Pass. Manager accepted the analysis.'):'Not yet. This result does not pass.';
 const hint=pass
  ?(day===0?'Open Mail and choose Audit handoff. Tell Vikram how many extra rows repeated order IDs add, and choose what should happen next. Attachments are optional.':'Use Next working day to continue.')
  :note||runHint({day,mode,rows:run.rows,actual,ledger});
 const raw=mode==='python'?((run.log?run.log+'\n':'')+'result = '+JSON.stringify(actual)):(run.log||'');
 return {pass,headline,hint,columns,rows,raw,kept:pass?'':kept};
}

const tuckApp=(app,day,past,allApps,workplace)=>!workplace&&!past&&!allApps&&!["dashboard","analysis","files","mail","notepad",...(day>=2?["notebook"]:[])].includes(app);
const api=window.AvighnaOnboarding={nextStep,pathSteps,runHint,errorHint,runReport,tuckApp};
if(typeof document==='undefined')return;

/* ---------- Page wiring ---------- */
const $=id=>document.getElementById(id);
const key='avighna-da-onboarding-v1';
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,action,cls)=>{const b=node('button',text,cls);b.type='button';b.onclick=action;return b;};
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
let store={brief:{},hidden:false,allApps:false};
{const saved=read(key,null);if(saved&&typeof saved==='object')store={brief:saved.brief&&typeof saved.brief==='object'?saved.brief:{},hidden:!!saved.hidden,allApps:!!saved.allApps};}
function save(){try{localStorage.setItem(key,JSON.stringify(store));}catch{}}
const core=()=>window.AvighnaCareerCore?.()||{complete:false,day:1,validated:0};

function snapshot(){
 const c=core(), audit=window.DaAuditState?.get()||{}, reply=window.AvighnaMail?.reply();
 const career=read('avighna-analyst-career-month-v1',null)?.records;
 const shift=read('avighna-workday-analyst',null);
 return {
  complete:c.complete,day:c.day,met:!!c.met,passed:!!c.passed,briefRead:!!store.brief[c.day],
  evidence:typeof audit.evidence==='number',approved:!!audit.approved,replied:!!reply,replyUnread:!!reply?.unread,
  careerDone:career&&typeof career==='object'?Object.keys(career).filter(d=>Number(d)>=4&&Number(d)<=20).length:0,
  workdayDone:!!shift?.events?.manager?.done&&Object.keys(shift.finished||{}).length>=6
 };
}

const appName=app=>document.querySelector('[data-launch="'+app+'"] > span:last-child')?.textContent.trim()||app;
const named=text=>text.replace(/\{(\w+)\}/g,(_,app)=>appName(app));
const openApp=app=>document.dispatchEvent(new CustomEvent('avighna:open-coached-app',{detail:app}));
function markBrief(){const c=core();if(!c.complete&&!store.brief[c.day]){store.brief[c.day]=true;save();}}

function openPractice(){
 openApp('analysis');
 const mode=window.AvighnaAnalystCode?.draftMode?.()??(core().day===2?'py':'sql');
 const tab=$(mode==='py'?'pyTab':'sqlTab');
 if(tab.classList.contains('subtle'))tab.click();else $('daCodePractice').click();
 (document.querySelector('#daCodeMount .cm-content')||$('run')).focus({preventScroll:true});
 $('daCodeMount').scrollIntoView({block:'nearest'});
}
// A new working day starts at the top of the dashboard, with focus on its heading.
function landOnDashboard(){
 openApp('dashboard');
 const heading=$('dashboardTitle');heading.tabIndex=-1;heading.focus({preventScroll:true});$('desk').scrollTop=0;
}
function act(id){
 if(id==='readBrief'){if(core().day===1){talk();return;}landOnDashboard();}
 else if(id==='writeQuery')openPractice();
 else if(id==='emailVikram'||id==='reviseEmail')window.AvighnaMail?.openAudit();
 else if(id==='readReply')window.AvighnaMail?.openReply();
 else if(id==='startNext'){window.AvighnaFoundation?.advance();if(core().complete){act('career');return;}landOnDashboard();}
 else if(id==='career'){openApp('dashboard');const section=$('analystCareer'), heading=section.querySelector('h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}section.scrollIntoView({block:'start'});}
 else if(id==='workday')document.querySelector('.av-shift-entry')?.click();
 else openApp('dashboard');
 refresh();
}

/* Ananya's conversation, in the shared coach dialog. */
const dialog=$('coachDialog'), go=$('coachGo');
function talk(){
 window.AvighnaFoundation?.meet();markBrief();
 const c=core(), s=snapshot();
 const lines=['I’m Ananya, your team lead. You have joined as a junior data analyst on the Business Intelligence team.'];
 if(c.complete)lines.push('Your manager now needs steady work on real cases: check the evidence, then recommend what to do.','Done looks like an answer you can show your working for, with its limits stated.');
 else if(c.day===1)lines.push('The manager thinks repeated transactions inflated the monthly report, and needs to know how many extra rows the sales ledger holds before anyone corrects it.','Done looks like this: a SQL query that counts the extra rows, then a short email to Vikram with your number and your choice of what should happen next. Vikram checks the number and the choice; you check your own wording. Leave the source data unchanged.');
 else if(c.day===2)lines.push('The manager wants to know which product category loses the most to refunds, so quality work goes to the right place.','Done looks like this: each category and its refunded amount, counting each order once. Use Python (a dictionary) or SQL (two columns); the editor opens on Python.');
 else lines.push('Quality controls are now in place. The manager needs to know the refund loss in the new ledger to compare with the last period.','Done looks like this: one SQL total of refunded amount, counting each order once.');
 $('coachName').textContent='Ananya · Team lead';
 $('coachDialogue').textContent=lines.join('\n\n');
 $('coachForm').hidden=true;$('coachNextTools').hidden=true;
 const step=nextStep(s);
 go.textContent=named(step.label);go.hidden=false;go.onclick=()=>{dialog.close();act(step.id);};
 if(!dialog.open)dialog.showModal();
 go.focus();refresh();
}
dialog.addEventListener('close',()=>{go.hidden=true;});
dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});

/* Next step strip, one copy on the desktop and one above apps. */
const strips=[$('daNextDesk'),$('daNextApp')].filter(Boolean).map(host=>{
 const text=node('p',undefined,'da-next-text');text.setAttribute('role','status');
 const main=button('',()=>act(main.dataset.step),'da-next-act');
 const hide=button('Hide',()=>{store.hidden=true;save();refresh();show.focus();},'da-next-hide');
 hide.setAttribute('aria-label','Hide next step');
 const show=button('Show next step',()=>{store.hidden=false;save();refresh();main.focus();},'da-next-show');
 host.append(text,main,hide,show);
 return {host,text,main,hide,show};
});
const put=(element,text)=>{if(element.textContent!==text)element.textContent=text;};
// True when the learner is already where the step's button would take them.
function there(id){
 const shown=element=>!!element&&!element.closest('[hidden]');
 if($('desk').hidden)return false;
 if(id==='writeQuery')return shown($('daCodeEditor'))&&!$('daCodeExercise').hidden;
 if(id==='emailVikram'||id==='reviseEmail')return shown($('officeCompose'))&&$('simMailComposeTitle').textContent==='Audit handoff';
 if(id==='career'||id==='done'||id==='readBrief'&&core().day!==1)return shown($('app-dashboard'));
 return false;
}
function renderStrips(step){
 for(const strip of strips){
  strip.host.hidden=false;strip.host.classList.toggle('da-next-closed',store.hidden);
  strip.text.hidden=strip.hide.hidden=store.hidden;strip.show.hidden=!store.hidden;
  strip.main.hidden=store.hidden||there(step.id);
  put(strip.text,named(step.text));put(strip.main,named(step.label));strip.main.dataset.step=step.id;
 }
}

/* Only guided practice may simplify the launcher. Real jobs retain every original app. */
const toggle=$('daAllApps');
if(toggle)toggle.onclick=()=>{store.allApps=!store.allApps;save();refresh();};
function renderApps(s){
 const past=s.complete||s.careerDone>0||(read('avighna-analyst-v1',null)?.history||[]).some?.(r=>r?.complete);
 const workplace=new URLSearchParams(location.search).has('workplace');
 for(const icon of document.querySelectorAll('#workstationHome .desktop-apps [data-launch]'))icon.toggleAttribute('data-da-tucked',tuckApp(icon.dataset.launch,s.day,past,store.allApps,workplace));
 if(toggle){toggle.hidden=workplace||past;put(toggle,store.allApps?'Show fewer apps':'Show all apps');toggle.setAttribute('aria-expanded',String(store.allApps));}
 // Saved icon positions are recalculated when the icon group reports a child change.
 const group=document.querySelector('#workstationHome .desktop-apps'), marker=document.createTextNode('');
 group?.append(marker);marker.remove();
}

/* One visible order: foundation, career month, workday. */
const shiftButtons=[...document.querySelectorAll('.av-shift-entry')];
const briefShift=shiftButtons.find(b=>b.closest('#brief')), dashboardShift=shiftButtons.find(b=>b.closest('#app-dashboard'));
if(briefShift)$('open').after(briefShift);
for(const b of shiftButtons)b.append(node('small','Best after foundation','da-later-label'));
function renderPath(s){
 const list=$('daPath');
 if(list){
  const rows=pathSteps(s), signature=JSON.stringify(rows);
  if(list.dataset.signature!==signature){
   list.dataset.signature=signature;list.replaceChildren();
   for(const row of rows){
    const item=node('li');if(row.current)item.setAttribute('aria-current','step');
    item.append(node('strong',row.title),node('span',row.state+(row.current?' · You are here':'')));list.append(item);
   }
  }
 }
 for(const b of shiftButtons){b.classList.toggle('da-later',!s.complete);b.querySelector('.da-later-label').hidden=s.complete;}
 const dashboard=$('app-dashboard');
 if(dashboardShift&&dashboard){
  if(!s.complete){if(dashboard.lastElementChild!==dashboardShift)dashboard.append(dashboardShift);}
  else if(dashboard.firstElementChild!==dashboardShift)dashboard.prepend(dashboardShift);
 }
}

function refresh(){
 const s=snapshot();
 renderStrips(nextStep(s));renderPath(s);renderApps(s);
}

/* Readable run results inside the existing output pane. */
const output=$('output'), announce=node('p',undefined,'da-sr');
announce.setAttribute('role','status');$('daCodeOutput').append(announce);
// Other writers put plain text here; give them their live region back.
new MutationObserver(()=>{if(!output.querySelector('.da-result')){output.setAttribute('aria-live','polite');announce.textContent='';}}).observe(output,{childList:true});
const cell=value=>value===null||value===undefined?'NULL':typeof value==='object'?JSON.stringify(value):String(value);
api.showRun=(target,details)=>{
 const report=runReport(details);
 const box=node('div',undefined,'da-result');box.dataset.pass=String(report.pass);
 box.append(node('p',report.headline,'da-verdict'),node('p',report.hint,'da-hint'));
 if(report.kept)box.append(node('p',report.kept,'da-hint'));
 if(report.error)box.append(node('p','Original error: '+report.error,'da-error'));
 if(report.rows.length){
  const scroller=node('div',undefined,'da-table'), table=node('table'), head=table.createTHead().insertRow(), body=table.createTBody();
  scroller.tabIndex=0;scroller.setAttribute('role','region');scroller.setAttribute('aria-label','Result table');
  for(const name of report.columns.slice(0,MAX_COLUMNS)){const th=node('th',String(name));th.scope='col';head.append(th);}
  for(const row of report.rows.slice(0,MAX_ROWS)){const tr=body.insertRow();for(const value of row.slice(0,MAX_COLUMNS))tr.insertCell().textContent=cell(value);}
  scroller.append(table);box.append(scroller);
  if(report.rows.length>MAX_ROWS||report.columns.length>MAX_COLUMNS)box.append(node('p','Showing the first '+Math.min(MAX_ROWS,report.rows.length)+' of '+report.rows.length+' rows and up to '+MAX_COLUMNS+' columns.','da-capped'));
 }
 if(report.raw){const raw=node('details');raw.append(node('summary','Raw output'),node('div',report.raw.slice(0,20000),'da-raw'));box.append(raw);}
 target.setAttribute('aria-live','off');target.replaceChildren(box);target.scrollTop=0;
 announce.textContent=report.headline+' '+report.hint+(report.kept?' '+report.kept:'');
 $('daCodeOutput').hidden=false;$('daCodeOutput').scrollIntoView({block:'nearest'});
 refresh();
};
api.talk=talk;

$('run').addEventListener('click',()=>{markBrief();refresh();});
document.addEventListener('avighna:dashboard-open',()=>{markBrief();refresh();});
document.addEventListener('avighna:foundation-reset',()=>{store.brief={};save();refresh();});
for(const name of ['avighna:mail-updated','avighna:mail-read'])document.addEventListener(name,refresh);
if($('analystCareer'))new MutationObserver(refresh).observe($('analystCareer'),{childList:true});
$('avighnaWorkday')?.addEventListener('close',refresh);
// Re-check the strip whenever the app or editor view changes.
for(const id of ['desk','app-dashboard','app-mail','officeCompose','daCodeEditor','daCodeExercise'])if($(id))new MutationObserver(refresh).observe($(id),{attributes:true,attributeFilter:['hidden']});
const work=document.querySelector('.work');
if(work)new MutationObserver(refresh).observe(work,{attributes:true,attributeFilter:['hidden']});
// The editor's own "Next working day" button lands on the new brief too.
$('next').addEventListener('click',()=>{landOnDashboard();refresh();});
refresh();
})();
