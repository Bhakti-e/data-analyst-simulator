/* Local, context-aware fictional colleagues and current-assignment presentation evidence.
   No model, API key, personal data or external message transmission. */
((root)=>{
 const text=v=>String(v??'');
 const read=(key,fallback)=>{try{return JSON.parse(root.localStorage.getItem(key))??fallback}catch{return fallback}};
 const key='avighna-workplace-presentation-v2';
 function context(){return root.AvighnaWorkday?.context?.()||null;}
 function receipt(deck,visited,answers=[]){
   const ctx=context();
   if(!ctx?.conference||deck?.assignment!==ctx.shiftId||!Array.isArray(deck.slides)||deck.slides.length<2||
      deck.slides.some((_,i)=>!visited.has(i))||answers.length!==presentationQuestions(deck).length)return {ok:false,message:'Present every slide in a deck emailed for this shift’s executive assignment (at least two slides).'};
   const body=deck.slides.map(s=>[s.title,s.notes,s.evidence,s.action].join(' ')).join(' ');
   const missing=[[/30\s*(%|percent)/i,'refund rate'],[/\b1,?900\b/,'refund amount'],[/\b7,?050\b/,'net paid'],[/\b1,?150\b/,'refresh gap'],[/\b(hold|incomplete|stale|not final)\b/i,'freshness warning']].filter(([re])=>!re.test(body)).map(([,name])=>name);
   if(missing.length)return {ok:false,message:'Bring an executive deck with the required evidence: '+missing.join(', ')+'. Revise and send a new deck.'};
   const proof={shiftId:ctx.shiftId,deckId:deck.id,slideCount:deck.slides.length,title:deck.title,answers,at:Date.now()};
   try{root.localStorage.setItem(key,JSON.stringify(proof));}catch{return {ok:false,message:'Unable to record presentation evidence. Check browser storage.'}}
   return {ok:true,message:'Presentation recorded: '+deck.title+'. The team can now review your evidence.'};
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
     return ctx.conference?'Devika is waiting for your executive handoff. Build a new deck from the approved baseline, explicitly mark the incomplete refresh, then send it to conf@avighna.com. Present the whole deck in the conference room.':'The conference is not ready yet. Complete reporting and incident reconciliation before preparing the executive handoff.';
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
 function slideQuestion(deck,pattern,fallback,excluded=-1){
   const i=deck.slides.findIndex((s,n)=>n!==excluded&&pattern.test(slideText(s)));
   if(i>=0)return i;
   return Math.min(deck.slides.length-1,Math.max(0,fallback===excluded?excluded+1:fallback));
 }
 const titleCue=(deck,i)=>{const title=text(deck.slides[i]?.title).trim().slice(0,100);return title?'On your “'+title+'” slide: ':'';};
 function presentationQuestions(deck){
   if(!context()?.conference||!deck?.slides?.length)return [];
   const first=slideQuestion(deck,/refund|eligible|duplicate|cohort/i,0),second=slideQuestion(deck,/refresh|reconcil|gap|hold|incomplete/i,Math.max(1,Math.floor(deck.slides.length/2)),first);
   return [
    {slide:first,speaker:'Vikram',question:titleCue(deck,first)+'How did you establish that the refund metric uses unique eligible orders?',hint:'Explain how you verified the eligible cohort and handled duplicates.',check:/unique|distinct|deduplic|once|repeat/i},
    {slide:second,speaker:'Ananya',question:titleCue(deck,second)+'Finance needs the new figures. What must happen before we publish them?',hint:'Explain the incomplete refresh, reconciliation and the next action.',check:/reconcil|verif|check|confirm|validat/i}
   ].filter(q=>q.slide<deck.slides.length).sort((a,b)=>a.slide-b.slide);
 }
 function reviewAnswer(q,value){const answer=text(value).trim();if(answer.split(/\s+/).length<5)return {ok:false,feedback:'Please explain your reasoning in an actual sentence.'};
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
     const examples=context()?.conference?
       [['well','We reconciled the approved baseline before the review.'],['wrong','The incomplete refresh needs a data-quality alert.'],['well','The team kept Finance informed about the hold.']]:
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
