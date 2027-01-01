/* Fictional conference computer and presentation screen; no real email or file transfers. */
window.AvighnaConferenceTV=(()=>{
 const make=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:text});
 function mount(T,{screen,terminal,camera,active,front,roomMaxZ,canvas,presenter,audience=[]}){
  const source=document.createElement('canvas');source.width=960;source.height=540;
  const pen=source.getContext('2d'), texture=new T.CanvasTexture(source);texture.colorSpace=T.SRGBColorSpace;
  screen.material=new T.MeshBasicMaterial({map:texture});screen.name='Conference presentation TV';
  const terminalIdle=terminal?.material, terminalLive=new T.MeshBasicMaterial({map:texture});
  const hud=make('section');hud.className='av-conference-tv';hud.setAttribute('aria-label','Conference TV controls');
  hud.style.cssText='position:fixed;z-index:23;right:clamp(10px,2vw,26px);bottom:clamp(12px,3vh,28px);width:min(333px,calc(100vw - 20px));background:#153039f5;color:#eef6f2;border:1px solid #6f9c91;border-radius:10px;padding:10px;font:14px/1.35 system-ui;box-shadow:0 8px 25px #0006';
  const controls=make('div');controls.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap';const summary=make('p');summary.style.cssText='margin:4px 0 8px;overflow-wrap:anywhere';summary.setAttribute('role','status');
  const create=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;b.style.cssText='margin:0;padding:7px 9px;min-height:38px;background:#264852;color:#fff;border:1px solid #749488;border-radius:5px;font:600 13px system-ui';return b;};
  const computer=create('Conference TV computer',openInbox),pick=create('Open PowerPoint',openPicker),before=create('Previous',()=>go(-1)),next=create('Next',()=>go(1)),read=create('Read slide',openReader),stop=create('Stop presenting',stopPresentation);
  const finish=create('Finish presentation',()=>{const result=window.AvighnaWorkplace?.receipt(deck,visited);if(!result)return;summary.textContent=result.message;if(result.ok){finish.disabled=true;openQuestions();}});
  controls.append(computer,pick,before,next,read,finish,stop);hud.append(summary,controls);document.body.append(hud);hud.hidden=true;
  const style=make('style');style.textContent='body.av-presenting #brief,body.av-presenting .office-brief,body.av-presenting #deskInteraction,body.av-presenting .office-move,body.av-presenting .av-shift-entry{display:none!important} body.av-presenting .av-conference-tv{left:10px!important;right:auto!important;bottom:10px!important;width:min(360px,calc(100vw - 20px))!important;padding:8px!important} body.av-presenting .av-conference-tv [role=status]{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0 0 6px!important;font-size:13px} body.av-presenting .av-conference-tv button{font-size:12px!important;padding:5px 7px!important;min-height:34px!important} @media(max-width:800px),(max-height:550px){body.av-presenting .av-conference-tv{bottom:6px!important;padding:6px!important;width:min(345px,calc(100vw - 20px))!important}}';document.head.append(style);
  const dialog=make('dialog');dialog.setAttribute('aria-label','Conference presentation');
  dialog.style.cssText='width:min(510px,calc(100vw - 20px));max-height:80dvh;overflow:auto;background:#13272a;color:#e6f5ef;border:1px solid #6f9c91;border-radius:14px;padding:16px;font:15px/1.5 system-ui';
  document.body.append(dialog);
  let deck=null,index=0,near=false,terminalNear=false,reading=false,presenting=false,beforePose=null,visited=new Set();
  function pose(){if(!presenting||!presenter)return;const portrait=innerWidth<innerHeight;camera.position.set(...(portrait?[9.66,1.56,-3.52]:presenter.position));camera.lookAt(...(portrait?[14.55,1.32,-4.72]:presenter.target));const wanted=portrait?117:68;if(camera.fov!==wanted){camera.fov=wanted;camera.updateProjectionMatrix();}}
  function startPresentation(){if(!presenter)return;beforePose={position:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov,pointer:canvas?.style.pointerEvents};presenting=true;document.body.classList.add('av-presenting');if(canvas)canvas.style.pointerEvents='none';for(const actor of audience)actor.visible=true;if(terminal)terminal.material=terminalLive;pose();}
  function stopPresentation(){deck=null;index=0;if(presenting){presenting=false;document.body.classList.remove('av-presenting');if(terminal)terminal.material=terminalIdle;if(canvas)canvas.style.pointerEvents=beforePose?.pointer||'';for(const actor of audience)actor.visible=false;if(beforePose){camera.position.copy(beforePose.position);camera.quaternion.copy(beforePose.rotation);camera.fov=beforePose.fov;camera.updateProjectionMatrix();beforePose=null;}}if(dialog.open)dialog.close();draw();}
  window.addEventListener('keydown',e=>{if(!presenting||dialog.open)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stopPresentation();}else if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e','f'].includes(e.key.toLowerCase())){e.preventDefault();e.stopImmediatePropagation();}},true);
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
  function formattedText(text,x,y,w,h,style){if(!text)return;const size=style.size*1.25, font=(style.italic?'italic ':'')+(style.bold?'700 ':'400 ')+size+'px '+JSON.stringify(style.font)+', Arial, sans-serif',lineHeight=size*Number(style.lineHeight||1.2);pen.save();pen.beginPath();pen.rect(x,y,w,h);pen.clip();pen.font=font;pen.fillStyle=style.color;pen.textBaseline='top';const left=x+style.indent*15;const lines=widthLines(text,w-style.indent*15,font);for(const [i,line] of lines.entries()){const py=y+i*lineHeight;if(py+size>y+h)break;const measure=pen.measureText(line).width;let px=left;if(style.align==='center')px=x+(w-measure)/2;else if(style.align==='right')px=x+w-measure;pen.fillText(line,px,py,w);if(style.underline||style.strike){pen.strokeStyle=style.color;pen.lineWidth=1.5;for(const ty of [style.underline?py+size*.94:null,style.strike?py+size*.52:null].filter(v=>v!==null)){pen.beginPath();pen.moveTo(px,ty);pen.lineTo(Math.min(x+w,px+measure),ty);pen.stroke();}}}pen.restore();}
  const conferenceImages=new Map();
  function formattedShape(o){const x=o.x*9.6,y=o.y*5.4,w=o.w*9.6,h=o.h*5.4;if(o.type==='picture'&&o.src){let img=conferenceImages.get(o.src);if(!img){img=new Image();img.onload=()=>{if(deck)draw();};img.src=o.src;conferenceImages.set(o.src,img);}if(img.complete&&img.naturalWidth)pen.drawImage(img,x,y,w,h);return;}if(o.type==='ink'){if(!o.points?.length)return;pen.save();pen.strokeStyle=o.outline;pen.lineWidth=3;pen.beginPath();o.points.forEach((pt,i)=>i?pen.lineTo(pt[0]*9.6,pt[1]*5.4):pen.moveTo(pt[0]*9.6,pt[1]*5.4));pen.stroke();pen.restore();return;}pen.save();pen.fillStyle=o.fill;pen.strokeStyle=o.outline;pen.lineWidth=2;if(o.shadow){pen.shadowColor='#0005';pen.shadowBlur=8;pen.shadowOffsetX=5;pen.shadowOffsetY=5;}pen.beginPath();if(o.type==='ellipse')pen.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);else if(o.type==='triangle'){pen.moveTo(x+w/2,y);pen.lineTo(x+w,y+h);pen.lineTo(x,y+h);pen.closePath();}else if(o.type==='line'){pen.moveTo(x,y);pen.lineTo(x+w,y);}else pen.rect(x,y,w,h);if(o.type!=='text'&&o.type!=='line')pen.fill();if(o.type!=='text')pen.stroke();pen.shadowColor='transparent';formattedText(o.label,x+6,y+6,w-12,h-12,{font:'Arial',size:14,color:'#242424',bold:true,italic:false,align:'center',lineHeight:'1.2',indent:0});pen.restore();}
  function draw(){
   pen.fillStyle='#f5f4eb';pen.fillRect(0,0,960,540);
   pen.fillStyle='#184138';pen.fillRect(0,0,960,69);
   pen.fillStyle='#daeee3';pen.font='700 22px system-ui';pen.fillText('AVIGHNA  /  CONFERENCE',42,43);
   if(!deck){
    fillLines('Conference TV',42,171,876,62,2,'700 62px system-ui','#163a30');
    fillLines('Open the conference inbox (conf@avighna.com) and present a downloaded PowerPoint.',44,249,820,39,5,'30px system-ui','#39594c');
   }else{
    const slide=deck.slides[index];
    if(slide.titleStyle||slide.bodyStyle||slide.background||slide.shapes?.length){
      pen.fillStyle=slide.background||'#ffffff';pen.fillRect(0,0,960,540);
      const def=(isTitle)=>({font:'Aptos',size:isTitle?36:20,color:'#242424',bold:isTitle,italic:false,align:'left',lineHeight:'1.2',indent:0});
      formattedText(slide.title,58,65,844,130,slide.titleStyle||def(true));
      formattedText([slide.evidence,slide.notes,slide.action].filter(Boolean).join('\n\n'),58,204,844,287,slide.bodyStyle||def(false));
      for(const shape of slide.shapes||[])formattedShape(shape);const footer=[slide.footer,slide.showDate?new Date().toLocaleDateString():'',slide.showNumber?String(index+1):''].filter(Boolean).join(' · ');if(footer){pen.fillStyle='#777';pen.font='16px Arial';pen.fillText(footer,60,516,760);}
      pen.fillStyle='#777';pen.font='18px Arial';pen.fillText(index+1+' / '+deck.slides.length,870,516);
    }else{
    fillLines(slide.title||'Untitled slide',42,140,880,51,2,'700 47px system-ui','#163a30');
    const body=[slide.evidence,slide.notes,slide.action].filter(Boolean).join('\n\n');
    fillLines(body,44,245,874,36,7,'29px system-ui','#263f36');
    pen.fillStyle='#527163';pen.fillRect(44,477,872,2);pen.font='22px system-ui';pen.fillText(index+1+' / '+deck.slides.length,45,511);
    }
   }
   if(glare>0){
    const g=pen.createLinearGradient(960,20,225,535);
    g.addColorStop(0,'rgba(255,253,227,'+glare+')');g.addColorStop(.65,'rgba(255,253,227,0)');
    pen.fillStyle=g;pen.fillRect(0,0,960,540);
   }
   texture.needsUpdate=true;if(deck)visited.add(index);
   summary.textContent=deck?(presenting?'Presenter view · ':'')+deck.title+' · Slide '+(index+1)+' of '+deck.slides.length:'Conference TV';
   before.disabled=!deck||index===0;next.disabled=!deck||index===deck.slides.length-1;read.disabled=!deck;
   before.hidden=next.hidden=read.hidden=stop.hidden=finish.hidden=!deck;finish.disabled=!deck||visited.size!==deck.slides.length;computer.hidden=pick.hidden=!terminalNear||presenting;hud.hidden=!(near&&(terminalNear||deck));
  }
  function showDialog(title){
   reading=false;dialog.replaceChildren(make('h2',title));
   if(!dialog.open)dialog.showModal();
  }
  function openInbox(){
   if(!terminalNear)return;
   showDialog('Conference TV · conf@avighna.com');
   dialog.append(make('p','This is the simulated conference computer inbox (conf@avighna.com). Send your saved PowerPoint here from Mail at your desk.'));
   const messages=window.AvighnaConferenceDeck?.inbox()||[];
   if(!messages.length)dialog.append(make('p','No messages addressed to the conference computer yet.'));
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
   dialog.append(status,openFiles,create('Back to conference inbox',openInbox),create('Close',()=>dialog.close()));
  }
  function openPicker(){
   if(!terminalNear)return;
   showDialog('Conference TV · Room Downloads');
   const saved=window.AvighnaConferenceDeck?.downloaded()||[];
   if(!saved.length)dialog.append(make('p','Nothing downloaded yet. Open the conference inbox, then download a PowerPoint attachment.'));
   for(const item of saved){
    const row=make('p');
    row.append(create('Present '+item.title,()=>{deck=item;index=0;visited=new Set();dialog.close();startPresentation();draw();next.disabled?read.focus():next.focus();}));dialog.append(row);
   }
   dialog.append(create('Back to conference inbox',openInbox),create('Close',()=>dialog.close()));
  }
  function renderReader(){
    dialog.replaceChildren(make('h2',deck.slides[index].title||'Untitled slide'));
    const slide=deck.slides[index],body=[slide.evidence,slide.notes,slide.action,...(slide.shapes||[]).map(o=>o.label)].filter(Boolean);
    for(const section of body){const p=make('p',section);p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';dialog.append(p);}
    dialog.append(make('p','Slide '+(index+1)+' of '+deck.slides.length));
    const back=create('Previous',()=>go(-1)),forward=create('Next',()=>go(1));back.disabled=index===0;forward.disabled=index===deck.slides.length-1;
    dialog.append(back,forward,create('Close',()=>dialog.close()));
  }
  function openQuestions(){showDialog('Team questions · Executive review');const q=make('p','Dev: Finance wants to know when we can publish the new figures. What should happen first?');const input=make('textarea');input.rows=3;input.maxLength=1000;input.setAttribute('aria-label','Answer to the team');const feedback=make('p');feedback.setAttribute('role','status');dialog.append(q,input,create('Answer Dev',()=>{feedback.textContent=/reconcil|verif|check|confirm/i.test(input.value)&&/source|extract|refresh|finance|control/i.test(input.value)?'Dev: Good checkpoint. Confirm the source before updating the report.':'Dev: What evidence do you need from Finance or the source owner?';}),feedback,create('Return to presentation',()=>dialog.close()));}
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
   if(presenting){if(!active()){stopPresentation();return;}pose();for(const actor of audience)actor.userData.update?.(.016);}
   const pos=camera.position;
   const here=active()&&pos.x>front+.26&&pos.z<roomMaxZ-.10;
   const atComputer=here&&terminal&&Math.hypot(pos.x-terminal.position.x,pos.z-terminal.position.z)<2.05;
   if(near!==here||terminalNear!==!!atComputer){near=here;terminalNear=!!atComputer;
    if((!here||!terminalNear&&!reading)&&dialog.open)dialog.close();draw();}

  },setGlare(value){const v=Math.max(0,Math.min(.52,Number(value)||0));if(Math.abs(v-glare)>.045){glare=v;draw();}}};
 }
 return {mount};
})();
