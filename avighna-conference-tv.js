/* Fictional conference computer and presentation screen; no real email or file transfers. */
window.AvighnaConferenceTV=(()=>{
 const make=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:text});
 function mount(T,{screen,terminal,camera,active,front,roomMaxZ,canvas}){
  const source=document.createElement('canvas');source.width=960;source.height=540;
  const pen=source.getContext('2d'), texture=new T.CanvasTexture(source);texture.colorSpace=T.SRGBColorSpace;
  screen.material=new T.MeshBasicMaterial({map:texture});screen.name='Conference presentation TV';
  const hud=make('section');hud.className='av-conference-tv';hud.setAttribute('aria-label','Conference TV controls');
  hud.style.cssText='position:fixed;z-index:23;right:clamp(10px,2vw,26px);bottom:clamp(12px,3vh,28px);width:min(333px,calc(100vw - 20px));background:#153039f5;color:#eef6f2;border:1px solid #6f9c91;border-radius:10px;padding:10px;font:14px/1.35 system-ui;box-shadow:0 8px 25px #0006';
  const controls=make('div');controls.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap';const summary=make('p');summary.style.cssText='margin:4px 0 8px;overflow-wrap:anywhere';summary.setAttribute('role','status');
  const create=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;b.style.cssText='margin:0;padding:7px 9px;min-height:38px;background:#264852;color:#fff;border:1px solid #749488;border-radius:5px;font:600 13px system-ui';return b;};
  const computer=create('Conference TV computer',openInbox),pick=create('Open PowerPoint',openPicker),before=create('Previous',()=>go(-1)),next=create('Next',()=>go(1)),read=create('Read slide',openReader),stop=create('Stop presenting',()=>{deck=null;index=0;draw();});
  controls.append(computer,pick,before,next,read,stop);hud.append(summary,controls);document.body.append(hud);hud.hidden=true;
  const dialog=make('dialog');dialog.setAttribute('aria-label','Conference presentation');
  dialog.style.cssText='width:min(510px,calc(100vw - 20px));max-height:80dvh;overflow:auto;background:#13272a;color:#e6f5ef;border:1px solid #6f9c91;border-radius:14px;padding:16px;font:15px/1.5 system-ui';
  document.body.append(dialog);
  let deck=null,index=0,near=false,terminalNear=false,reading=false;
  let glare=.10;
  function widthLines(text,limit,font){
   pen.font=font;const lines=[];for(const p of String(text??'').split(/\r?\n/)){
    let line='';for(const word of p.split(/\s+/)){
     const v=line?line+' '+word:word;
     if(line&&pen.measureText(v).width>limit){lines.push(line);line=word;}else line=v;
    }lines.push(line);
   }return lines;
  }
  function fillLines(text,x,y,w,lineHeight,cap,font,color){
   const lines=widthLines(text,w,font);pen.fillStyle=color;
   for(let j=0;j<Math.min(lines.length,cap);j++){
    const line=lines.length>cap&&j===cap-1?lines[j].replace(/[.!?]$/,'')+'…':lines[j];
    pen.fillText(line,x,y+j*lineHeight,w);
   }
  }
  function draw(){
   pen.fillStyle='#f5f4eb';pen.fillRect(0,0,960,540);
   pen.fillStyle='#184138';pen.fillRect(0,0,960,69);
   pen.fillStyle='#daeee3';pen.font='700 22px system-ui';pen.fillText('AVIGHNA  /  CONFERENCE',42,43);
   if(!deck){
    fillLines('Conference TV',42,171,876,62,2,'700 62px system-ui','#163a30');
    fillLines('Use the Conference TV computer to open your in-game inbox and present a downloaded PowerPoint.',44,249,820,39,5,'30px system-ui','#39594c');
   }else{
    const slide=deck.slides[index];
    fillLines(slide.title||'Untitled slide',42,140,880,51,2,'700 47px system-ui','#163a30');
    const body=[slide.evidence,slide.notes,slide.action].filter(Boolean).join('\n\n');
    fillLines(body,44,245,874,36,7,'29px system-ui','#263f36');
    pen.fillStyle='#527163';pen.fillRect(44,477,872,2);pen.font='22px system-ui';pen.fillText(index+1+' / '+deck.slides.length,45,511);
   }
   if(glare>0){
    const g=pen.createLinearGradient(960,20,225,535);
    g.addColorStop(0,'rgba(255,253,227,'+glare+')');g.addColorStop(.65,'rgba(255,253,227,0)');
    pen.fillStyle=g;pen.fillRect(0,0,960,540);
   }
   texture.needsUpdate=true;
   summary.textContent=deck?deck.title+' · Slide '+(index+1)+' of '+deck.slides.length:'Conference TV';
   before.disabled=!deck||index===0;next.disabled=!deck||index===deck.slides.length-1;read.disabled=!deck;
   before.hidden=next.hidden=read.hidden=stop.hidden=!deck;computer.hidden=pick.hidden=!terminalNear;hud.hidden=!(near&&(terminalNear||deck));
  }
  function showDialog(title){
   reading=false;dialog.replaceChildren(make('h2',title));
   if(!dialog.open)dialog.showModal();
  }
  function openInbox(){
   if(!terminalNear)return;
   showDialog('Conference TV · My inbox');
   dialog.append(make('p','This is your in-game inbox. Send yourself a PowerPoint attachment from Mail at your desk.'));
   const messages=window.AvighnaConferenceDeck?.inbox()||[];
   if(!messages.length)dialog.append(make('p','No messages to yourself yet.'));
   for(const item of messages){
    const row=make('p');row.append(create(item.subject,()=>openMessage(item)));dialog.append(row);
   }
   dialog.append(create('Room Downloads',openPicker),create('Close',()=>dialog.close()));
  }
  function openMessage(item){
   if(!terminalNear)return;
   showDialog(item.subject);
   dialog.append(make('p','From: '+item.sender));
   const message=make('p',item.body);message.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';dialog.append(message);
   const status=make('p');status.setAttribute('role','status');
   if(!item.attachments.length)dialog.append(make('p','No PowerPoint attachments in this message.'));
   for(const file of item.attachments){
    const row=make('p');row.append(create('Download '+file.title+'.pptx',()=>{
     const result=window.AvighnaConferenceDeck?.download(file.id);
     status.textContent=result?.saved?(result.persistent?'Saved to room Downloads.':'Available in room Downloads until this tab closes.'):'This attachment is no longer available.';
     if(result?.saved)openFiles.disabled=false;
    }));dialog.append(row);
   }
   const openFiles=create('Open room Downloads',openPicker);
   openFiles.disabled=!(window.AvighnaConferenceDeck?.downloaded()?.length);
   dialog.append(status,openFiles,create('Back to My inbox',openInbox),create('Close',()=>dialog.close()));
  }
  function openPicker(){
   if(!terminalNear)return;
   showDialog('Conference TV · Room Downloads');
   const saved=window.AvighnaConferenceDeck?.downloaded()||[];
   if(!saved.length)dialog.append(make('p','Nothing downloaded yet. Open My inbox, then download a PowerPoint attachment.'));
   for(const item of saved){
    const row=make('p');
    row.append(create('Present '+item.title,()=>{deck=item;index=0;dialog.close();draw();next.disabled?read.focus():next.focus();}));dialog.append(row);
   }
   dialog.append(create('Back to My inbox',openInbox),create('Close',()=>dialog.close()));
  }
  function renderReader(){
    dialog.replaceChildren(make('h2',deck.slides[index].title||'Untitled slide'));
    const slide=deck.slides[index],body=[slide.evidence,slide.notes,slide.action].filter(Boolean);
    for(const section of body){const p=make('p',section);p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';dialog.append(p);}
    dialog.append(make('p','Slide '+(index+1)+' of '+deck.slides.length));
    const back=create('Previous',()=>go(-1)),forward=create('Next',()=>go(1));back.disabled=index===0;forward.disabled=index===deck.slides.length-1;
    dialog.append(back,forward,create('Close',()=>dialog.close()));
  }
  function openReader(){if(!deck||!near)return;reading=true;renderReader();if(!dialog.open)dialog.showModal();}
  function go(delta){if(!deck||!near)return;index=Math.max(0,Math.min(deck.slides.length-1,index+delta));draw();if(reading&&dialog.open)renderReader();}
  dialog.addEventListener('close',()=>{reading=false;});
  window.addEventListener('keydown',e=>{
   if(!near||!deck||dialog.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.matches?.('input,textarea,select,[contenteditable]'))return;
   if(e.key.toLowerCase()==='n')go(1);if(e.key.toLowerCase()==='p')go(-1);
  });
  let start=null;const ray=new T.Raycaster(),pointer=new T.Vector2();
  canvas?.addEventListener('pointerdown',e=>{if(e.button===0)start=[e.clientX,e.clientY];});
  canvas?.addEventListener('pointercancel',()=>{start=null;});
  canvas?.addEventListener('pointerup',e=>{
   const prev=start;start=null;if(!near||!prev||dialog.open||Math.hypot(e.clientX-prev[0],e.clientY-prev[1])>8)return;
   const bounds=canvas.getBoundingClientRect();
   pointer.set((e.clientX-bounds.x)/bounds.width*2-1,-(e.clientY-bounds.y)/bounds.height*2+1);ray.setFromCamera(pointer,camera);
   if(terminal&&terminalNear&&ray.intersectObject(terminal,false).length)openInbox();
   else if(deck&&ray.intersectObject(screen,false).length)openReader();
  });
  draw();
  return {screen,update(){
   const pos=camera.position;
   const here=active()&&pos.x>front+.26&&pos.z<roomMaxZ-.10;
   const atComputer=here&&terminal&&Math.hypot(pos.x-terminal.position.x,pos.z-terminal.position.z)<2.05;
   if(near!==here||terminalNear!==!!atComputer){near=here;terminalNear=!!atComputer;
    if((!here||!terminalNear&&!reading)&&dialog.open)dialog.close();draw();}

  },setGlare(value){const v=Math.max(0,Math.min(.52,Number(value)||0));if(Math.abs(v-glare)>.045){glare=v;draw();}}};
 }
 return {mount};
})();
