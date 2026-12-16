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
 window.AvighnaCareerMonth={
  getSqlDraft:day=>state.drafts[sqlKey(day)],
  setSqlDraft(day,body){if(Number.isInteger(day)&&day>=4&&day<=20&&typeof body==='string'){state.drafts[sqlKey(day)]=body.slice(0,3200);persist();}},
 };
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
  const lines=['AVIGHNA · Data Analyst performance report','Fictional training · not a certificate',new Date().toISOString(),'Workdays validated: '+total+'/20','Foundation days validated: '+c.validated+'/3','Applied assignments validated: '+count()+'/17','', 'FOUNDATION EVIDENCE'];
  let foundationRecords=[];
  try{const saved=JSON.parse(localStorage.getItem('avighna-analyst-v1')||'{}');if(Array.isArray(saved.records))foundationRecords=saved.records;}catch{}
  for(const [i,title] of foundation.entries()){
   const item=foundationRecords.find(entry=>entry?.day===i);
   lines.push('Day '+(i+1)+' · '+title+' · '+(item?'Validated':'No saved evidence in this browser'));
   if(item)lines.push('Tool: '+(item.tool||'Unrecorded'), 'Result: '+JSON.stringify(item.actual??null).slice(0,4000),'Verified at: '+(item.at||'Unrecorded'));
   if(item?.review)lines.push('Deliverable: '+(item.review.format==='email'?'Audit email':'Presentation'),'Reviewer: '+(item.review.feedback||'Unrecorded'),'Decision: '+(item.review.manager||'Unrecorded'));
  }
  lines.push('', 'APPLIED CASE EVIDENCE');
  for(const job of cases){
   const r=state.records[job.day];if(!r)continue;
   lines.push(label(job.day)+' · '+job.title,'Stakeholder: '+job.from,'Decision: '+job.options[r.choice].label);
   if(job.measure)lines.push(job.measure.label+': '+r.measure+(job.measure.unit?' '+job.measure.unit:''));
   lines.push('Analyst note: '+r.note,'Reviewer: '+r.feedback,'Attempts recorded: '+(Number.isInteger(r.attempts)?r.attempts:'Not recorded in this save'),'');
  }
  lines.push('NEXT STEP',c.validated<3?'Continue the foundation work and save evidence from your next assignment.':next()<=20?'Resume '+label(next())+' and use the reviewer feedback to guide your next submission.':'Review your findings and explain how you verified them to a trainer.');
  lines.push('Only assessed work and available saved evidence are shown. Drafts and older untracked attempts are not graded.');
  const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='AVIGHNA-analyst-career-log.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function choose(day){state.selected=day;persist();opened=true;draw();}
 function draw(){
  const intro=compose('div',undefined,'career-head');
  intro.append(compose('p','AVIGHNA RETAIL · ANALYST CAREER MONTH','career-kicker'),compose('h2','Your first four weeks'));
  const status=compose('p',undefined,'career-save');noteStatus(status);
  const c=core(),n=next(),total=Math.min(c.validated,3)+count();
  const first=!c.complete;
  const summary=first?'Start with the three foundation workdays. Then follow the project through data quality, dashboards, analysis, and a stakeholder handoff.':n>20?'Career month complete. Revisit your decisions or export your case log.':'Continue from '+label(n)+'. Work ahead at your own pace, then resume here on the same browser.';
  intro.append(compose('p',summary,'career-intro'),compose('p',total+' / 20 workdays validated','career-meter-label'));
  const meter=compose('progress');meter.max=20;meter.value=total;meter.setAttribute('aria-label','Workdays validated');intro.append(meter,status);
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
  if(!current){detail.append(compose('h3','Month complete'),compose('p','Your findings, decisions, and reviewer notes are saved. Review a completed workday or export your case log.'));return;}
  if(current.day>n&&!state.records[current.day]){state.selected=n;persist();draw();return;}
  const job=current,record=state.records[job.day],draft=draftFor(job.day);
  detail.append(compose('p',label(job.day),'career-kicker'),compose('h3',job.title),compose('p','From: '+job.from,'career-from'),compose('p',job.problem,'career-problem'),compose('h4','Your deliverable'),compose('p',job.deliverable));
  const work=compose('div',undefined,'career-actions');
  const artifact=typeof job.csv==='string'?job.csv:typeof job.artefact?.csv==='string'?job.artefact.csv:null;
  if(typeof job.tool==='string'&&job.tool){
   if(job.tool==='SQL'&&artifact&&window.AvighnaAnalystCode?.openCaseSql)work.append(button('Open case SQL in VS Code',()=>window.AvighnaAnalystCode.openCaseSql({day:job.day,csv:artifact})));
   else if(job.tool==='Power BI'&&artifact)work.append(button('Open sample in Power BI’s Get Data',()=>stagePowerBi(artifact)));
   else work.append(button('Open '+job.tool,()=>openApp(typeFor(job.tool))));
  }
  if(artifact){
   const bounds=compose('details',undefined,'career-evidence');bounds.append(compose('summary','View source sample'),compose('pre',artifact));
   detail.append(bounds);
   if(navigator.clipboard?.writeText)work.append(button('Copy source CSV',async()=>{
    try{await navigator.clipboard.writeText(artifact);feedback.textContent='Source copied. Paste it into the local CSV import for your tool.';}
    catch{feedback.textContent='Clipboard unavailable. Open the source sample and select the text to copy it.';}
   }));
   work.append(button('Save source CSV to virtual Downloads',()=>{
    const old=state.files[job.day], exists=old&&window.AvighnaAnalystCsv?.list().some(f=>f.name===old);
    if(exists){draft.feedback='Already in File Explorer → Downloads: '+old;feedback.textContent=draft.feedback;return;}
    const saved=window.AvighnaAnalystCsv?.save(artifact,'analyst-case-day-'+job.day+'.csv');
    if(saved)state.files[job.day]=saved;
    draft.feedback=saved?'Saved to File Explorer → Downloads: '+saved:'The CSV could not be saved. You can still read the source sample.';
    persist();feedback.textContent=draft.feedback;noteStatus(status);
   }));
  }
  if(work.childElementCount)detail.append(work);
  const form=compose('form',undefined,'career-form'),prompt=compose('fieldset'),legend=compose('legend',job.prompt||'What would you recommend?');
  prompt.append(legend);
  job.options.forEach((opt,i)=>{
    const l=compose('label',undefined,'career-option'),r=compose('input');r.type='radio';r.name='career-decision';r.value=String(i);r.checked=(record?.choice??draft.choice)===i;r.disabled=!!record;
    r.onchange=()=>{draft.choice=i;persist();noteStatus(status);};
    l.append(r,compose('span',opt.label));prompt.append(l);
  });
  form.append(prompt);
  if(job.measure){
   const l=compose('label',job.measure.label+(job.measure.unit?' ('+job.measure.unit+')':'')),input=compose('input');
   input.type='text';input.inputMode='decimal';input.value=record?.measure??draft.measure;input.disabled=!!record;input.autocomplete='off';input.placeholder='Enter the calculated value';
   input.oninput=()=>{draft.measure=input.value.slice(0,45);persist();noteStatus(status);};
   l.append(input);form.append(l);
  }
  const l=compose('label','Analyst note'),area=compose('textarea');area.rows=4;area.maxLength=1000;area.value=record?.note??draft.note;area.readOnly=!!record;area.placeholder='Write what you checked, what it means, and your next step.';
  area.oninput=()=>{draft.note=area.value;persist();noteStatus(status);};
  l.append(area);form.append(l,compose('small','Review checks the decision and numeric result, if requested. Your note is saved as your work record.'));
  const feedback=compose('p',record?.feedback??draft.feedback,'career-feedback');feedback.setAttribute('role','status');
  if(record)form.append(compose('p','Approved · saved in case log','career-approved'),button(n>20?'View month summary':'Continue to '+label(n),()=>choose(n),'career-primary'));
  else{
   const submit=compose('button','Submit for simulated review','career-primary');submit.type='submit';form.append(submit);
   form.onsubmit=e=>{
    e.preventDefault();let reason='',measure=null;
    const opt=job.options[draft.choice];
    if(!opt)reason='Choose how you would respond.';
    else if(draft.note.trim().length<18)reason='Write a short analyst note explaining your reasoning before sending it for review.';
    else if(job.measure){
     const raw=draft.measure.trim().replace(/[₹,%\s]/g,'');
     measure=/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw)?Number(raw):NaN;
     if(!Number.isFinite(measure)||Math.abs(measure-job.measure.answer)>(job.measure.tolerance??0.0001)){
      reason='Recheck '+job.measure.label.toLowerCase()+' against the supplied evidence'+(job.measure.unit?' and enter it in '+job.measure.unit:'')+'.';
     }
    }
    if(!reason&&!opt.correct)reason=opt.feedback;
    draft.attempts=(Number.isInteger(draft.attempts)?draft.attempts:0)+1;
    if(reason){draft.feedback=reason;persist();feedback.textContent=reason;noteStatus(status);return;}
    state.records[job.day]={choice:draft.choice,note:draft.note.trim(),measure,feedback:opt.feedback,attempts:draft.attempts,at:new Date().toISOString()};
    delete state.drafts[job.day];persist();draw();host.querySelector('.career-feedback')?.scrollIntoView({block:'nearest'});
   };
  }
  detail.append(form,feedback);
 }
 async function load(){
  failed=false;loaded=false;draw();
  try{
   const res=await fetch('./career-cases.json?v=1',{credentials:'same-origin'});if(!res.ok)throw new Error('Could not load cases');
   const data=await res.json();if(!Array.isArray(data)||data.length!==17||data.some((j,i)=>j.day!==i+4||!j.title||!Array.isArray(j.options)||j.options.length!==3||j.options.filter(o=>o.correct).length!==1))throw new Error('Invalid case catalog');
   cases=data;loaded=true;if(state.selected<4||state.selected>21)state.selected=next();
   if(state.selected===4&&state.records[4]&&!opened)state.selected=next();draw();
  }catch{failed=true;draw();}
 }
 document.addEventListener('avighna:dashboard-open',()=>{opened=false;draw();});
 document.addEventListener('avighna:mail-updated',()=>{if(!document.getElementById('app-dashboard').hidden)draw();});
 load();
})();
