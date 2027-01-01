/* Local dialogue for fictional coworkers. No network, account, or saved player text. */
window.AvighnaOfficeDialogue=(()=>{
 const work={
  'arvind rao':['Office Manager','I’m checking how the team is tracking against the sprint goals.','Start with what’s done, what’s blocked, and what you’ll do next. If you need a decision, bring one clear question.'],
  sana:['Product Designer','I’m checking whether the ticket form is clear before we hand it to QA.','I look for unclear labels and confusing error messages before handing the design back to the developers.'],
  ajay:['Backend Engineer','I’m reviewing the API responses we send for invalid tickets.','A clear validation error helps the frontend show the right message without guessing.'],
  rohan:['Technical Lead','I’m reviewing the sprint tickets and what we can realistically finish.','AV-101 is the title validation bug. AV-102 is the status filter. Ask Meera to retest both when your changes are ready.'],
  meera:['QA Engineer','I’m checking what happens when a ticket is submitted with a blank title.','I expect a 400 response and no new ticket. If either is different, I log exactly what happened so you can reproduce it.'],
  nisha:['Frontend Developer','I’m checking how the status menu refreshes the ticket list.','I’m making sure the dropdown sends the selected status and that the list updates without losing newly created tickets.'],
  kabir:['DevOps Engineer','I’m looking at the service health and release checklist.','I own the deployment. For your sprint, keep the app changes small and hand over a build that QA has checked.'],
  ananya:['Team Lead','I’m comparing the close-of-month report with the order ledger.','Start by checking whether repeated order IDs are duplicate entries or actual orders before reporting the effect.'],
  vikram:['Senior Analyst','I’m checking the refund totals against the cleaned order ledger.','Count repeated order IDs and compare the affected rows. A repeated ID is a lead, not proof that every row is a duplicate.'],
  rohit:['Analyst','I’m checking which columns need consistent formats before we summarize the ledger.','I compare row counts before and after cleaning. I also check whether blanks came from the source or a conversion.'],
  priya:['Analyst','I’m checking category totals before the report goes out.','I match the totals to a source query and check that the report is using the same date range.']
 };
 function reply(name,role,value){
  const dynamic=window.AvighnaWorkplace?.advice(name,value,undefined,window.AvighnaWorkday?.currentFeedback()||document.getElementById('output')?.textContent||'');if(dynamic)return dynamic;
  const q=value.toLowerCase(), profile=work[name.toLowerCase()]||[role||'Teammate','I’m working on my team assignment and checking the results before I hand it over.','I can explain the work I’m doing. Ask what I’m working on or why I’m checking it.'];
  if(/\b(hi|hey|hello|morning)\b/.test(q)&&q.split(/\s+/).length<4)return 'Hey. '+profile[1];
  if(/\b(thanks|thank you)\b/.test(q))return 'No problem.';
  if(/\b(who|role|name)\b/.test(q))return 'I’m '+name+', '+profile[0]+'. '+profile[1];
  if(/\b(why|how|help|test|explain|check|suspicious)\b/.test(q))return profile[2];
  if(/\b(what|doing|working|screen|task|assignment)\b/.test(q))return profile[1];
  return 'I’m focused on my current task. Ask me what’s on my screen or why I’m checking it.';
 }
 function mount(T,scene,camera,canvas,active){
  const el=(tag,txt)=>Object.assign(document.createElement(tag),txt==null?{}:{textContent:txt});
  const panel=el('dialog');panel.className='av-office-dialogue';
  panel.style.cssText='box-sizing:border-box;width:min(470px,calc(100vw - 24px));max-height:74dvh;overflow:auto;border:1px solid #577367;border-radius:14px;background:#13272a;color:#e6f5ef;padding:16px;font:15px/1.45 system-ui;box-shadow:0 16px 44px #0008';
  const head=el('div');head.style.cssText='display:flex;justify-content:space-between;gap:10px;align-items:center';
  const title=el('strong'),close=el('button','Close');close.type='button';head.append(title,close);
  const messages=el('div');messages.setAttribute('role','log');messages.setAttribute('aria-live','polite');messages.style.cssText='max-height:38dvh;overflow:auto;margin:12px 0;color:#edf8f2;overflow-wrap:anywhere';
  const form=el('form'),field=el('input'),send=el('button','Send');field.maxLength=230;field.placeholder='Ask what they’re working on…';field.setAttribute('aria-label','Your question');send.type='submit';field.style.cssText='width:min(100%,290px);padding:8px';
  form.append(field,send);panel.append(head,messages,form);document.body.append(panel);
  let selected=null,start=null;const ray=new T.Raycaster(),pointer=new T.Vector2();
  function line(name,content){const p=el('p'),who=el('b',name+': ');p.append(who,document.createTextNode(content));messages.append(p);messages.scrollTop=messages.scrollHeight;}
  function show(actor){const {name,role}=actor.userData.avighnaCoworker;if(!name)return;selected={name,role};title.textContent=name+(role?' · '+role:'');panel.setAttribute('aria-label','Talk to '+name);messages.replaceChildren();field.value='';line(name,'Hey. What’s up?');panel.showModal();field.focus();}
  close.onclick=()=>panel.close();
  form.onsubmit=e=>{e.preventDefault();if(!selected)return;const q=field.value.trim();if(!q)return;line('You',q);line(selected.name,reply(selected.name,selected.role,q));field.value='';field.focus();};
  canvas.addEventListener('pointerdown',e=>{if(active()&&e.button===0)start=[e.clientX,e.clientY];});
  canvas.addEventListener('pointercancel',()=>{start=null;});
  canvas.addEventListener('pointerup',e=>{
   const prev=start;start=null;if(!prev||!active()||panel.open||Math.hypot(e.clientX-prev[0],e.clientY-prev[1])>7)return;
   const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.x)/rect.width*2-1,-(e.clientY-rect.y)/rect.height*2+1);ray.setFromCamera(pointer,camera);
   const visible=obj=>{for(let n=obj;n;n=n.parent)if(!n.visible)return false;return true;};
   const hit=ray.intersectObjects(scene.children,true).find(h=>h.distance<3.15&&visible(h.object)&&!(h.object.material?.transparent&&h.object.material.opacity<.85));
   let o=hit?.object;while(o&&!o.userData.avighnaCoworker){if(!o.visible)return;o=o.parent;}if(o?.visible)show(o);
  });
  return {reply};
 }
 return {mount,reply};
})();
