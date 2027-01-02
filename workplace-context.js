/* Local, context-aware fictional colleagues and current-assignment presentation evidence.
   No model, API key, personal data or external message transmission. */
((root)=>{
 const text=v=>String(v??'');
 const read=(key,fallback)=>{try{return JSON.parse(root.localStorage.getItem(key))??fallback}catch{return fallback}};
 const key='avighna-workplace-presentation-v2';
 function context(){return root.AvighnaWorkday?.context?.()||null;}
 // Optional presentation receipt; it is not a work-item completion condition.
 function receipt(deck,visited,answers=[]){
   const ctx=context();
   if(!ctx?.conference||!Array.isArray(deck?.slides)||!deck.slides.length||
      deck.slides.some((_,i)=>!visited.has(i)))return {ok:false,message:'Review every slide before finishing your optional presentation.'};
   const questions=presentationQuestions(deck);
   if(answers.length!==questions.length||questions.some(q=>!answers.some(a=>a.speaker===q.speaker&&a.question===q.question&&text(a.answer).trim().split(/\s+/).length>=5)))return {ok:false,message:'Answer the colleagues’ relevant questions or explain what needs checking.'};
   const proof={shiftId:ctx.shiftId,deckId:deck.id,slideCount:deck.slides.length,title:deck.title,answers,at:Date.now(),assignment:ctx.task?.id||null};
   try{root.localStorage.setItem(key,JSON.stringify(proof));}catch{return {ok:false,message:'Unable to record presentation evidence. Check browser storage.'}}
   return {ok:true,message:'Optional presentation recorded: '+deck.title+'. Your actual work items are assessed separately.'};
 }
 function currentReceipt(){const c=context(),p=read(key,null);return c?.conference&&p?.shiftId===c.shiftId?p:null;}
 function advice(name,question,ctx=context(),actual=''){
   if(!ctx?.started)return '';
   const q=text(question).toLowerCase(),role=text(name).toLowerCase(), task=ctx.task;
   if(!task)return '';
   const prefix=task.id+' · '+task.title+'. ';
   if(/\b(deadline|priority|urgent|late|time)\b/.test(q)){
      return prefix+(ctx.incidentPending?'The refresh incident is open. Check its impact and tell the manager if the original deadline is at risk. ':'No unresolved incident is blocking you right now. ')+
      'Your current deadline is '+task.deadline+'. Decide what you can safely commit to.';
   }
   if(/\b(present|conference|slides|ppt|deck)\b/.test(q)){
     return 'A presentation is optional. If your analytics lead requests one, use your assigned dataset, verified findings and limitations. You can share the saved dashboard and written handoff instead. Finance and Support leadership own their business decisions.';
   }
   if(/\b(forecast|budget|profit target|pricing|staffing|hire|recruit|financial decision)\b/.test(q))return prefix+'That decision belongs to the responsible business team. Share only your verified findings and caveats, ask the relevant owner for missing requirements, and do not invent a forecast or decision.';
   if(task.project==='support'&&/\b(sql|query|error|count|duplicate|join|sla|breach|response|ticket|missing|rate)\b/.test(q)){
      if(/syntax error|no such column|no such table|incomplete input/i.test(actual))return prefix+'Check the source and column names against the reported query error. Test a small read-only query first.';
      return prefix+'Use distinct ticket IDs and the provided first-response SLA definition. Closed tickets with recorded duration are eligible; open tickets and missing durations are out. Escalate missing timestamps to Support Operations rather than filling them with zero.';
   }
   if(/\b(sql|query|error|count|duplicate|join|refund)\b/.test(q)){
     if(/syntax error|no such column|no such table|incomplete input/i.test(actual)) return prefix+'Your last run reported: '+actual.slice(0,180)+'. Start by checking the table and column names against the source. Run a small read-only query before the full calculation.';
     if(/matched|verified|passed/i.test(actual)&&! /not |wrong|failed|did not match/i.test(actual))return prefix+'Your last result was verified. Now explain the result and what the evidence does not prove before you report it.';
     if(task.id==='DA-105')return prefix+'Compare the new export with the approved control total. Count a unique eligible order once. Do not assume the refresh is complete just because SQL runs.';
     if(task.id==='DA-103')return prefix+'Define eligible orders first. Count unique orders before calculating a rate, and separately calculate the amount refunded.';
     return prefix+'Check which field identifies an order; inspect a small sample before aggregating. Tell me what your result means, not just the number.';
   }
   if(/\b(mail|email|file|source|assignment|task|what|next)\b/.test(q))return prefix+'Open your workstation Mail and look for '+task.sender+'’s current assignment. '+(task.filename?'Download '+task.filename+' from the message, then choose the right app.':'Read the deliverable and decide what evidence you need.');
   if(/\b(report|chart|dashboard|power bi|visual)\b/.test(q))return prefix+'Choose a grouping and metric that answer the business question. Reconcile against the approved source, and label any limitation before sharing.';
   if(/\b(block|risk|issue|missing|help|stuck)\b/.test(q))return prefix+(role.includes('manager')||role==='dev'?'Tell me what is confirmed, what is uncertain, who owns the blocker and when you will update.':'Show me what you tried, which source you used and the result or error. I can guide you without doing the assignment.');
   return prefix+'Tell me what you have tried so far. '+(ctx.incidentPending?'The new refresh also needs investigation.':'Keep your work traceable to the source and ask a specific question.');
 }
 const slideText=s=>[s?.title,s?.notes,s?.body,s?.evidence,s?.action,...(s?.shapes||[]).map(o=>o.label)].join(' ');
 const titleCue=(deck,i)=>{const title=text(deck.slides[i]?.title).trim().slice(0,100);return title?'On your “'+title+'” slide: ':'';};
 function presentationQuestions(deck){
   if(!context()?.conference||!Array.isArray(deck?.slides)||!deck.slides.length)return [];
   const questions=[],used=new Set();
   function add(pattern,speaker,question,hint,check){
    if(questions.length>=2)return;
    const slide=deck.slides.findIndex((s,i)=>!used.has(i)&&pattern.test(slideText(s)));
    if(slide<0)return;
    used.add(slide);questions.push({slide,speaker,question:titleCue(deck,slide)+question,hint,check});
   }
   // Ask about content the player actually put on a slide, never force unrelated finance questions.
   add(/refund|eligible order|cohort/i,'Vikram','How did you define the eligible cohort and verify that repeated order IDs did not change the result?','Explain the source and unique eligible records, or identify what still needs checking.',/unique|distinct|deduplic|cohort|once|repeat|source/i);
   add(/sla|breach|first.response|support ticket/i,'Vikram','Which records were eligible for your service-response metric, and what did you exclude?','Explain your supplied service KPI and eligibility, including limitations.',/closed|eligible|response|missing|open|denominator|source/i);
   add(/refresh|reconcil|incomplete|quality|missing|duplicate|discrepancy/i,'Ananya','What did you verify in the source, and what needs confirmation from its owner before sharing the result?','Separate checked evidence from missing or unverified data; escalate any dependency.',/reconcil|verif|check|confirm|validat|owner|missing/i);
   add(/chart|dashboard|channel|region|visual|metric|report/i,'Aditi','Why did you choose this measure or grouping, and what limitation should a reader know?','Describe the metric, grouping, source and any limitation.',/group|metric|rate|source|limit|sample|compar|chart/i);
   // Other analyst-created decks remain useful without assuming facts or an assignment the player never received.
   if(!questions.length)add(/\S/,'Ananya','What source or assigned analysis supports this point? What is still unknown?','Use your available evidence, or say what you need to verify with your senior.',/source|data|evidence|analys|check|verify|unknown/i);
   return questions.sort((a,b)=>a.slide-b.slide);
 }
 function reviewAnswer(q,value){const answer=text(value).trim();if(answer.split(/\s+/).length<5)return {ok:false,feedback:'Please explain your reasoning or what information you need in a sentence.'};
   if(/not sure|don.t know|need to (?:check|confirm|ask|verify)|not (?:given|provided|available)|outside (?:my|the) role|ask (?:my|the) (?:lead|senior|owner)/i.test(answer))return {ok:true,feedback:q.speaker+': Good. Make the missing information explicit and follow up with the responsible owner before promising a result.'};
   return {ok:true,feedback:q.check.test(answer)?q.speaker+': Thanks. Let’s continue.':q.speaker+': I noted your answer. Revisit this point: '+q.hint};
 }
 const retroKey=()=> 'avighna-retro:'+ (context()?.shiftId||'practice')+':'+(root.AvighnaAgile?.now().release||1)+':'+(root.AvighnaAgile?.now().sprint||0);
 const snapshot=()=>{const v=read(retroKey(),{published:[],pending:[]});return Array.isArray(v)?{published:v,pending:[]}:v;};
 const saveRetro=value=>{try{root.localStorage.setItem(retroKey(),JSON.stringify(value));return true;}catch{return false;}};
 const retrospective={
   list:()=>snapshot().published,
   pending:()=>snapshot().pending.length,
   stage(column,value){const note=text(value).trim();if(!['well','wrong'].includes(column)||!note||note.length>220)return false;
     const state=snapshot();state.pending.push({id:root.crypto?.randomUUID?.()||Date.now()+':'+(state.pending.length+state.published.length),column,note,appreciated:false,action:''});return saveRetro(state);},
   collectTeam(){const state=snapshot();if(state.teamCollected)return true;
     const ctx=context(),examples=ctx?.task?.project==='support'?
       [['well','The service KPI has a written eligibility definition.'],['wrong','Missing response times need a quality alert.'],['well','Support Operations owns staffing; Analytics reports the measured trend.']]:ctx?.reviewAvailable?
       [['well','We reconciled the approved baseline before the review.'],['wrong','The incomplete refresh needs a data-quality alert.'],['well','The team kept stakeholders informed about the hold.']]:
       [['well','The assignment has a clear owner and deadline.'],['wrong','We should clarify ambiguous KPI definitions early.'],['well','The team has a shared scope for the work.']];
     for(const [column,note] of examples)state.pending.push({id:root.crypto?.randomUUID?.()||'team:'+state.pending.length,column,note,appreciated:false,action:''});
     state.teamCollected=true;return saveRetro(state);},
   publish(){const state=snapshot();if(!state.pending.length)return true;
     // Shuffle the batch; published notes contain no player or colleague identity.
     const batch=state.pending;for(let i=batch.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[batch[i],batch[j]]=[batch[j],batch[i]];}
     state.published.push(...batch);state.pending=[];return saveRetro(state);},
   respond(id,value=''){const state=snapshot(),note=state.published.find(n=>n.id===id);if(!note)return false;
     if(note.column==='well')note.appreciated=!note.appreciated;else{const action=text(value).trim();if(!action||action.length>220)return false;note.action=action;}return saveRetro(state);}
 };
 root.AvighnaWorkplace={context,receipt,currentReceipt,advice,presentationQuestions,reviewAnswer,retrospective};
})(typeof window==='undefined'?globalThis:window);
