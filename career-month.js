(() => {
 'use strict';
 const host=document.getElementById('analystCareer');
 if(!host)return;
 const key='avighna-analyst-career-month-v1';
 const weeks=[
  ['Foundation and data quality','Understand the request and establish a trustworthy baseline.'],
  ['Metrics and reporting','Build numbers stakeholders can agree on and reuse.'],
  ['Investigate and recommend','Separate real changes from measurement issues and test explanations.'],
  ['Measure and hand over','Check impact, communicate caveats, and leave reproducible work.']
 ];
 const foundation=['Audit the sales ledger','Diagnose refund losses','Verify the intervention'];
 const stateShape=()=>({selected:4,records:{},drafts:{},files:{}});
 let state=stateShape(),cases=[],failed=false,warning='',opened=false,loaded=false;
 const reviews=new Map(); // open self-review panels; memory only, so a reload returns to the form
 try{const x=JSON.parse(localStorage.getItem(key));if(x&&typeof x==='object'){
   state={selected:Number.isInteger(x.selected)?x.selected:4,records:x.records&&typeof x.records==='object'?x.records:{},drafts:x.drafts&&typeof x.drafts==='object'?x.drafts:{},files:x.files&&typeof x.files==='object'?x.files:{}};
 }}catch{}
 const compose=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const button=(text,fn,cls)=>{const n=compose('button',text,cls);n.type='button';n.onclick=fn;return n;};
 const core=()=>window.AvighnaCareerCore?.()||{complete:false,day:1,validated:0};
 const next=()=>cases.find(job=>!state.records[job.day])?.day??21;
 const count=()=>cases.filter(job=>state.records[job.day]).length;
 function persist(){
  try{localStorage.setItem(key,JSON.stringify(state));warning='';return true;}
  catch{warning='Browser storage is unavailable. Keep this tab open or download your completed case log.';return false;}
 }
 function openApp(to){document.dispatchEvent(new CustomEvent('avighna:open-coached-app',{detail:to}));}
 const label=day=>'Week '+(Math.floor((day-1)/5)+1)+', Day '+((day-1)%5+1);
 const typeFor=tool=>/bi|dashboard|chart|visual/i.test(tool)?'reporting':/excel|sheet|spreadsheet/i.test(tool)?'sheets':/powerpoint|presentation|slide/i.test(tool)?'slides':/word|document|memo/i.test(tool)?'docs':/mail/i.test(tool)?'mail':/explorer|file/i.test(tool)?'files':'analysis';
 const draftFor=day=>state.drafts[day]||(state.drafts[day]={choice:null,note:'',measure:'',feedback:''});
 const sqlKey=day=>'sql:'+day;
 // The optional SQL check re-runs the learner's saved query on the case and a changed fixture.
 // It checks a numeric result, not authorship, every possible input, or other app activity.
 const sqlCrosschecks={
  5:{data:'order_id,ticket_id\nO101,T1\nO101,T2\nO102,T3\nO103,\nO104,',answer:4},
  6:{data:'match_status,event_count\nExact,186\nUnique after normalization,9\nUnmatched or ambiguous,8',answer:8},
  12:{data:'line,amount,status\nFinance control total,10200,Included\nProcessed total,10117,Included\nPending A,45,Pending\nPending B,38,Pending',answer:83},
  18:{data:'cohort,refunded_orders\nComplete over 48h,12\nComplete within 48h,36\nMissing settled timestamps,9',answer:25},
 };
 const crosschecked=(job,draft)=>sqlCrosschecks[job.day]&&draft.sqlCheck&&draft.sqlCheck.query===state.drafts[sqlKey(job.day)]?draft.sqlCheck:null;
 function queryForEvidence(csv,sql){
  return new Promise((resolve,reject)=>{
   let worker,timer;
   const close=()=>{clearTimeout(timer);worker?.terminate();};
   try{
    worker=new Worker('./career-sql-worker.js?v=1');
    timer=setTimeout(()=>{close();reject(Error('The practice query timed out.'));},7000);
    worker.onmessage=({data:r})=>{
     close();if(r?.error){reject(Error(r.error));return;}
     const value=r?.rows?.[0]?.[0];
     if(r?.rows?.length!==1||r?.columns?.length!==1||typeof value!=='number'||!Number.isFinite(value)){reject(Error('Return one numeric value in one row and one column.'));return;}
     resolve(value);
    };
    worker.onerror=()=>{close();reject(Error('The local SQLite runner did not load.'));};
    worker.postMessage({csv,sql});
   }catch{close();reject(Error('The local SQLite runner is unavailable.'));}
  });
 }
 async function verifySql(job,draft,control,verifyStatus,submit){
  const sql=state.drafts[sqlKey(job.day)];
  if(!sql?.trim()){say(verifyStatus,'Open case SQL in the Code Editor, write a query, then return here. The SQL draft saves as you type.',true);return;}
  const secondary=sqlCrosschecks[job.day],tolerance=job.measure.tolerance??0.0001;
  control.disabled=true;submit.disabled=true;say(verifyStatus,'Running the saved query on both practice samples…');delete draft.sqlCheck;persist();
  try{
   const base=await queryForEvidence(job.csv,sql);
   if(Math.abs(base-job.measure.answer)>tolerance)throw Error('The query did not return the expected result for '+job.measure.label+'. Check the calculation and filters.');
   const second=await queryForEvidence(secondary.data,sql);
   if(Math.abs(second-secondary.answer)>tolerance)throw Error('The case result matched, but the result did not follow the changed sample. Use the case_source rows rather than a hard-coded answer.');
   if(state.drafts[sqlKey(job.day)]!==sql)throw Error('Your query changed. Check the new draft again.');
   draft.sqlCheck={query:sql,value:base,checkedAt:new Date().toISOString()};
   say(verifyStatus,'SQL checked: returned the expected result on the case and changed sample. Your SQL evidence is ready for review.');
   persist();
  }catch(err){say(verifyStatus,'SQL not verified. '+err.message,true);}
  finally{control.disabled=false;submit.disabled=false;}
 }
 window.AvighnaCareerMonth={
  getSqlDraft:day=>state.drafts[sqlKey(day)],
  // Returns false when the draft was too long to keep whole.
  setSqlDraft(day,body){if(Number.isInteger(day)&&day>=4&&day<=20&&typeof body==='string'){state.drafts[sqlKey(day)]=body.slice(0,8000);persist();return body.length<=8000;}},
 };
 // Errors differ from success in colour, border and wording.
 function say(element,text,problem){
  element.textContent=(problem&&text?'⚠ Needs another look: ':'')+text;
  element.classList.toggle('career-error',!!problem&&!!text);
 }
 // A new task starts at its top, with focus on its heading.
 function land(){
  const detail=host.querySelector('.career-detail'), heading=detail?.querySelector('h3');
  if(!heading)return;
  heading.tabIndex=-1;heading.focus({preventScroll:true});detail.scrollIntoView({block:'start'});
 }
 function stagePowerBi(csv){
  openApp('reporting');
  const root=document.getElementById('dashboardStudio')?.shadowRoot;
  if(!root)return;
  const welcome=root.getElementById('biWelcome'), source=root.getElementById('dataSource');
  if(welcome&&!welcome.hidden)root.getElementById('biWelcomeNew')?.click();
  if(source?.hidden)root.getElementById('getData')?.click();
  const input=root.getElementById('csv');
  if(input){input.value=csv;input.focus();input.dispatchEvent(new Event('input',{bubbles:true}));}
 }

 function noteStatus(el){
  if(warning){el.textContent=warning;el.classList.add('career-warning');}
  else{el.textContent='Saved in this browser · no calendar waiting';el.classList.remove('career-warning');}
 }
 function exportCaseLog(){
  const c=core(), total=Math.min(c.validated,3)+count();
  const lines=['AVIGHNA · Data Analyst performance report','Fictional training · not a certificate',new Date().toISOString(),'Workdays completed: '+total+'/20','Foundation days validated: '+c.validated+'/3','Applied assignments completed: '+count()+'/17','', 'FOUNDATION EVIDENCE'];
  let foundationRecords=[];
  try{const saved=JSON.parse(localStorage.getItem('avighna-analyst-v1')||'{}');if(Array.isArray(saved.records))foundationRecords=saved.records;}catch{}
  for(const [i,title] of foundation.entries()){
   const item=foundationRecords.find(entry=>entry?.day===i);
   lines.push('Day '+(i+1)+' · '+title+' · '+(item?'Validated':'No saved evidence in this browser'));
   if(item)lines.push('Tool: '+(item.tool||'Unrecorded'), 'Result: '+JSON.stringify(item.actual??null).slice(0,4000),'Verified at: '+(item.at||'Unrecorded'));
   if(item?.review)lines.push('Deliverable: '+(item.review.format==='email'?'Audit email':'Presentation'),'Reviewer: '+(item.review.feedback||'Unrecorded'),'Decision: '+(item.review.manager||'Unrecorded'));
    if(item?.review?.selfReviewed)lines.push('Chosen next step: '+(item.review.action||'Unrecorded'), 'Email wording: self-reviewed, not graded', 'Ticked checklist: '+(item.review.ticked?.join('; ')||'nothing ticked'));
  }
  lines.push('', 'APPLIED CASE EVIDENCE');
  for(const job of cases){
   const r=state.records[job.day];if(!r)continue;
   lines.push(label(job.day)+' · '+job.title,'Stakeholder: '+job.from,'Decision: '+job.options[r.choice].label);
   if(job.measure)lines.push(job.measure.label+': '+r.measure+(job.measure.unit?' '+job.measure.unit:''));
   lines.push('Analyst note: '+r.note);
   const self=r.reviewVersion===3;
   if(self){
    const ticked=Array.isArray(r.ticked)?r.ticked:[],unticked=job.rubric.criteria.map(([item])=>item).filter(item=>!ticked.includes(item));
    if(r.firstNote&&r.firstNote!==r.note)lines.push('First note (before revision): '+r.firstNote);
    lines.push('Review basis: Self-reviewed. The decision and any numeric or SQL result were checked automatically; the written note was not graded.','Ticked by learner: '+(ticked.join(' | ')||'None'),'Not ticked: '+(unticked.join(' | ')||'None'));
   }
   else lines.push('Review basis: '+(r.reviewVersion===2?'Case-specific decision, typed note and numeric result when requested.':'Earlier version: decision/numeric check; note not assessed by the current rubric.'));
   lines.push(r.sqlEvidence?'SQL evidence: one numeric result matched both supplied and changed practice datasets on '+r.sqlEvidence.checkedAt+'.':'Tool evidence: no independently checked tool submission.');
   lines.push((self?'Feedback: ':'Reviewer: ')+r.feedback,'Attempts recorded: '+(Number.isInteger(r.attempts)?r.attempts:'Not recorded in this save'),'');
  }
  lines.push('NEXT STEP',c.validated<3?'Continue the foundation work and save evidence from your next assignment.':next()<=20?'Resume '+label(next())+' and use your saved feedback to guide your next submission.':'Review your findings and explain how you verified them to a trainer.');
  lines.push('Only completed work and available saved evidence are shown. Self-reviewed notes are not graded; drafts and older untracked attempts are omitted.');
  const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='AVIGHNA-analyst-career-log.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function choose(day){state.selected=day;persist();opened=true;draw();land();}
 function draw(){
  const intro=compose('div',undefined,'career-head');
  intro.append(compose('p','AVIGHNA RETAIL · ANALYST CAREER MONTH','career-kicker'),compose('h2','Your first four weeks'));
  const status=compose('p',undefined,'career-save');noteStatus(status);
  const c=core(),n=next(),total=Math.min(c.validated,3)+count();
  const first=!c.complete;
  const summary=first?'Start with the three foundation workdays. Then follow the project through data quality, dashboards, analysis, and a stakeholder handoff.':n>20?'Career month complete. Revisit your decisions or export your case log.':'Continue from '+label(n)+'. Work ahead at your own pace, then resume here on the same browser.';
  intro.append(compose('p',summary,'career-intro'),compose('p',total+' / 20 workdays completed','career-meter-label'));
  const meter=compose('progress');meter.max=20;meter.value=total;meter.setAttribute('aria-label','Workdays completed');intro.append(meter,status);
  if(failed){intro.append(compose('p','The career cases did not load. Your saved work hasn’t changed.'),button('Retry loading cases',load));host.replaceChildren(intro);return;}
  if(!loaded){intro.append(compose('p','Loading assignments…'));host.replaceChildren(intro);return;}
  const g=compose('div',undefined,'career-grid'),list=compose('div',undefined,'career-schedule'),detail=compose('div',undefined,'career-detail');
  const current=state.selected===21?null:cases.find(x=>x.day===state.selected);
  const currentWeek=current?Math.floor((current.day-1)/5):3;
  const nav=compose('nav',undefined,'career-actions');nav.setAttribute('aria-label','Career progress');
  if(first)nav.append(button('Open foundation work',()=>openApp('analysis'),'career-primary'));
  else if(n<=20)nav.append(button('Resume '+label(n),()=>choose(n),'career-primary'));
  if(total)nav.append(button('Download performance report',exportCaseLog));
  intro.append(nav);
  for(let i=0;i<weeks.length;i++){
   const section=compose('details',undefined,'career-week');section.open=i===currentWeek||first&&i===0;
   const tag=compose('summary','Week '+(i+1)+' · '+weeks[i][0]);
   section.append(tag,compose('p',weeks[i][1],'career-week-desc'));
   for(let j=0;j<5;j++){
    const d=i*5+j+1,job=cases.find(x=>x.day===d);
    if(d<=3){
      const old=button('Day '+(j+1)+' · '+foundation[d-1]+(d<=c.validated?' ✓':''),()=>openApp('analysis'));
      old.disabled=d!==c.day||c.complete;old.title=old.disabled?'Foundation work is preserved in your assignment report.':'Open the current foundation exercise.';section.append(old);continue;
    }
    if(!job)continue;
    const done=!!state.records[d],enabled=c.complete&&(done||d===n),item=button('Day '+(j+1)+' · '+job.title+(done?' ✓':''),()=>choose(d));
    item.disabled=!enabled;item.setAttribute('aria-current',String(opened&&state.selected===d));if(!enabled)item.title='Complete the earlier workday first.';section.append(item);
   }
   list.append(section);
  }
  g.append(list,detail);host.replaceChildren(intro,g);
  if(first){detail.append(compose('h3','Start with the foundation'),compose('p','Days 1–3 cover the ledger audit, refund losses and checking an intervention. Your existing progress carries forward.'));return;}
  if(!opened){opened=true;state.selected=n;draw();return;}
  if(!current){detail.append(compose('h3','Month complete'),compose('p','Your findings, decisions, and analyst notes are saved. Review a completed workday or export your case log.'));return;}
  if(current.day>n&&!state.records[current.day]){state.selected=n;persist();draw();return;}
  const job=current,record=state.records[job.day],draft=draftFor(job.day);
  detail.append(compose('p',label(job.day),'career-kicker'),compose('h3',job.title),compose('p','From: '+job.from,'career-from'),compose('p',job.problem,'career-problem'),compose('h4','Your deliverable'),compose('p',job.deliverable));
  const work=compose('div',undefined,'career-actions');
  const artifact=typeof job.csv==='string'?job.csv:typeof job.artefact?.csv==='string'?job.artefact.csv:null;
  if(typeof job.tool==='string'&&job.tool){
   if(job.tool==='SQL'&&artifact&&window.AvighnaAnalystCode?.openCaseSql)work.append(button('Open case SQL in the Code Editor',()=>window.AvighnaAnalystCode.openCaseSql({day:job.day,csv:artifact})));
   else if(job.tool==='Power BI'&&artifact)work.append(button('Open sample in Dashboard Studio',()=>stagePowerBi(artifact)));
   else work.append(button('Open '+({'Power BI':'Dashboard Studio',PowerPoint:'Slides',Word:'Documents'}[job.tool]||job.tool),()=>openApp(typeFor(job.tool))));
  }
  if(artifact){
   const bounds=compose('details',undefined,'career-evidence');bounds.append(compose('summary','View source sample'),compose('pre',artifact));
   detail.append(bounds);
   if(navigator.clipboard?.writeText)work.append(button('Copy source CSV',async()=>{
    try{await navigator.clipboard.writeText(artifact);say(feedback,'Source copied. Paste it into the local CSV import for your tool.');}
    catch{say(feedback,'Clipboard unavailable. Open the source sample and select the text to copy it.',true);}
   }));
   work.append(button('Save source CSV to virtual Downloads',()=>{
    const old=state.files[job.day], exists=old&&window.AvighnaAnalystCsv?.list().some(f=>f.name===old);
    if(exists){draft.feedback='Already in File Explorer → Downloads: '+old;draft.problem=false;say(feedback,draft.feedback);return;}
    const saved=window.AvighnaAnalystCsv?.save(artifact,'analyst-case-day-'+job.day+'.csv');
    if(saved)state.files[job.day]=saved;
    draft.feedback=saved?'Saved to File Explorer → Downloads: '+saved:'The CSV could not be saved. You can still read the source sample.';draft.problem=!saved;
    persist();say(feedback,draft.feedback,draft.problem);noteStatus(status);
   }));
  }
  if(work.childElementCount)detail.append(work);
  // Everything that gates a submission; run again when self-review is finished.
  const gate=()=>{
   const opt=job.options[draft.choice];let measure=null;
   if(!opt)return {reason:'Choose how you would respond.'};
   if(job.measure){
    const raw=draft.measure.trim().replace(/[₹,%\s]/g,'');
    measure=/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw)?Number(raw):NaN;
    if(!Number.isFinite(measure)||Math.abs(measure-job.measure.answer)>(job.measure.tolerance??0.0001))return {reason:'Recheck '+job.measure.label+' against the supplied evidence'+(job.measure.unit?' and enter it in '+job.measure.unit:'')+'.'};
   }
   if(!opt.correct)return {reason:opt.feedback};
   if(sqlCrosschecks[job.day]&&!crosschecked(job,draft))return {reason:'Check your saved SQL as evidence before submitting. The query must return the requested measure on both practice samples.'};
   const assessment=window.AvighnaNoteReview.assess(draft.note,job.rubric);
   if(!assessment.ready)return {reason:assessment.message};
   return {opt,measure,assessment};
  };
  let pending=record?null:reviews.get(job.day),checked=null;
  if(pending){
   checked=gate();
   if(checked.reason){reviews.delete(job.day);pending=null;draft.feedback=checked.reason;draft.problem=true;persist();}
  }
  const locked=!!record||!!pending;
  const form=compose('form',undefined,'career-form'),prompt=compose('fieldset'),legend=compose('legend',job.prompt||'What would you recommend?');
  prompt.append(legend);
  job.options.forEach((opt,i)=>{
    const l=compose('label',undefined,'career-option'),r=compose('input');r.type='radio';r.name='career-decision';r.value=String(i);r.checked=(record?.choice??draft.choice)===i;r.disabled=locked;
    r.onchange=()=>{draft.choice=i;persist();noteStatus(status);};
    l.append(r,compose('span',opt.label));prompt.append(l);
  });
  form.append(prompt);
  if(job.measure){
   const l=compose('label',job.measure.label+(job.measure.unit?' ('+job.measure.unit+')':'')),input=compose('input');
   input.type='text';input.inputMode='decimal';input.value=record?.measure??draft.measure;input.disabled=locked;input.autocomplete='off';input.placeholder='Enter the calculated value';
   input.oninput=()=>{draft.measure=input.value.slice(0,45);persist();noteStatus(status);};
   l.append(input);form.append(l);
  }
  const l=compose('label','Analyst note'),area=compose('textarea');area.rows=4;area.maxLength=1000;area.value=record?.note??draft.note;area.readOnly=locked;area.placeholder='Write what you checked, what it means, and your next step.';
  area.oninput=()=>{draft.note=area.value;persist();noteStatus(status);};
  const basis=record&&record.reviewVersion!==3?(record.reviewVersion===2?'Review checks the decision, any numeric result, and specific reasoning in your own words. This is a rule-based practice review, not verification of a separate file or tool session.':'This approval predates the evidence rubric. It is kept in your progress; its note was not checked under the new rubric.'):'The decision, any numeric result and any required SQL check are checked automatically. You then review your own note against a checklist and model answer. The note is not graded.';
  l.append(area);form.append(l,compose('small',basis));
  const feedback=compose('p',undefined,'career-feedback');feedback.setAttribute('role','status');
  say(feedback,record?.feedback??draft.feedback??'',!record&&draft.problem);
  if(record){
   const self=record.reviewVersion===3;
   form.append(compose('p',self?'Self-reviewed · saved in case log':'Approved · saved in case log','career-approved'));
   if(self)form.append(compose('small','You ticked '+(record.ticked?.length??0)+' of '+job.rubric.criteria.length+' checklist points.'));
   if(record.sqlEvidence)form.append(compose('small','Supporting evidence: your saved SQL result matched two practice samples.'));
   form.append(button(n>20?'View month summary':'Continue to '+label(n),()=>choose(n),'career-primary'));
  }
  else if(!pending){
   const submit=compose('button','Submit for self-review','career-primary');submit.type='submit';
   if(sqlCrosschecks[job.day]){
    const verifyStatus=compose('small',crosschecked(job,draft)?'SQL checked: the saved query matched both practice samples.':'Required: check your saved SQL before submitting. Opening the tool or copying source data alone is not evidence.');
    verifyStatus.setAttribute('role','status');
    const control=button('Check saved SQL as evidence',()=>verifySql(job,draft,control,verifyStatus,submit));
    form.append(control,verifyStatus);
   }
   form.append(submit);
  }
  form.onsubmit=e=>{
   e.preventDefault();
   if(record||reviews.has(job.day))return;
   const {reason}=gate();
   draft.attempts=(Number.isInteger(draft.attempts)?draft.attempts:0)+1;
   if(reason){draft.feedback=reason;draft.problem=true;persist();say(feedback,reason,true);noteStatus(status);return;}
   // Saved before the model answer is shown, so a reload cannot replace the first submission.
   draft.firstNote??=draft.note.trim();draft.feedback='';draft.problem=false;persist();
   reviews.set(job.day,{ticked:new Set(),focus:true});draw();
  };
  detail.append(form,feedback);
  if(!pending)return;
  const review=window.AvighnaNoteReview.panel({
   assessment:checked.assessment,model:job.rubric.model,ticked:pending.ticked,finishClass:'career-primary',
   onRevise:()=>{reviews.delete(job.day);draw();host.querySelector('.career-form textarea')?.focus();},
   onFinish:()=>{
    const result=gate();
    if(result.reason){reviews.delete(job.day);draft.feedback=result.reason;draft.problem=true;persist();draw();return;}
    const verified=crosschecked(job,draft),note=draft.note.trim();
    state.records[job.day]={choice:draft.choice,note,firstNote:draft.firstNote??note,ticked:job.rubric.criteria.map(([item])=>item).filter(item=>pending.ticked.has(item)),measure:result.measure,feedback:result.opt.feedback+' Your self-reviewed note is saved.',attempts:draft.attempts,at:new Date().toISOString(),reviewVersion:3,sqlEvidence:verified?{value:verified.value,checkedAt:verified.checkedAt}:null};
    reviews.delete(job.day);delete state.drafts[job.day];persist();draw();
    host.querySelector('.career-form .career-primary')?.focus({preventScroll:true});
    host.querySelector('.career-feedback')?.scrollIntoView({block:'nearest'});
   }
  });
  detail.append(review);
  if(pending.focus){pending.focus=false;review.focus();}
 }
 async function load(){
  failed=false;loaded=false;draw();
  try{
   const res=await fetch('./career-cases.json?v=review3',{credentials:'same-origin'});if(!res.ok)throw new Error('Could not load cases');
   const data=await res.json();if(!Array.isArray(data)||data.length!==17||data.some((j,i)=>j.day!==i+4||!j.title||!Array.isArray(j.options)||j.options.length!==3||j.options.filter(o=>o.correct).length!==1))throw new Error('Invalid case catalog');
   for(const job of data){
    if(!Array.isArray(job.rubric?.criteria)||!job.rubric.criteria.length||!Array.isArray(job.rubric.contradictions)||typeof job.rubric.model!=='string'||!job.rubric.model.trim())throw Error('Missing case rubric');
    for(const [hint,pattern] of [...job.rubric.criteria,...job.rubric.contradictions]){
     if(typeof hint!=='string'||typeof pattern!=='string')throw Error('Invalid rubric rule');
     new RegExp(pattern,'i');
    }
   }
   cases=data;loaded=true;if(state.selected<4||state.selected>21)state.selected=next();
   if(state.selected===4&&state.records[4]&&!opened)state.selected=next();draw();
  }catch{failed=true;draw();}
 }
 document.addEventListener('avighna:dashboard-open',()=>{opened=false;draw();});
 document.addEventListener('avighna:mail-updated',()=>{if(!document.getElementById('app-dashboard').hidden)draw();});
 load();
})();
