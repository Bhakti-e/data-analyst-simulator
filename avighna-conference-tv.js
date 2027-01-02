/* Fictional conference computer and presentation screen; no real email or file transfers. */
window.AvighnaConferenceTV=(()=>{
 const make=(tag,text)=>Object.assign(document.createElement(tag),text===undefined?{}:{textContent:text});
 function mount(T,{screen,terminal,camera,active,front,roomMaxZ,canvas,presenter,audience=[],retroBoard,facilitator,standingTeam=[],seatedTeam=[]}){
  const source=document.createElement('canvas');source.width=960;source.height=540;
  const pen=source.getContext('2d'), texture=new T.CanvasTexture(source);texture.colorSpace=T.SRGBColorSpace;
  screen.material=new T.MeshBasicMaterial({map:texture});screen.name='Conference presentation TV';
  const laptopCanvas=document.createElement('canvas');laptopCanvas.width=640;laptopCanvas.height=360;
  const laptopPen=laptopCanvas.getContext('2d'),laptopMap=new T.CanvasTexture(laptopCanvas);laptopMap.colorSpace=T.SRGBColorSpace;
  const terminalIdle=new T.MeshBasicMaterial({map:laptopMap}), terminalLive=new T.MeshBasicMaterial({map:texture});
  if(terminal)terminal.material=terminalIdle;
  function paintLaptop(app='Desktop'){const c=laptopPen;c.fillStyle='#dbe8e8';c.fillRect(0,0,640,360);c.fillStyle='#15566a';c.fillRect(0,0,640,47);c.font='bold 21px system-ui';c.fillStyle='#fff';c.fillText('AVIGHNA OS · CONFERENCE',16,31);c.fillStyle='#173844';c.font='600 21px system-ui';c.fillText(app,18,84);
   const icons=[['Mail','#397d8d','✉'],['Files','#d9a83e','▰'],['PowerPoint','#ce493d','P'],['Notepad','#278ca8','≡']];
   for(const [i,[name,color,glyph]] of icons.entries()){const x=19+i*148;c.fillStyle=color;c.fillRect(x,114,76,76);c.fillStyle='#fff';c.font='bold 44px system-ui';c.fillText(glyph,x+14,167);c.fillStyle='#173844';c.font='600 17px system-ui';c.fillText(name,x,217);}
   c.fillStyle='#15566a';c.fillRect(0,323,640,37);c.fillStyle='#fff';c.font='17px system-ui';c.fillText('Conference laptop • connected to room TV',18,347);laptopMap.needsUpdate=true;
  }
  paintLaptop();
  const hud=make('section');hud.className='av-conference-tv';hud.setAttribute('aria-label','Conference TV controls');
  hud.style.cssText='position:fixed;z-index:23;right:clamp(10px,2vw,26px);bottom:clamp(12px,3vh,28px);width:min(333px,calc(100vw - 20px));background:#153039f5;color:#eef6f2;border:1px solid #6f9c91;border-radius:10px;padding:10px;font:14px/1.35 system-ui;box-shadow:0 8px 25px #0006';
  const controls=make('div');controls.style.cssText='display:flex;align-items:center;gap:6px;flex-wrap:wrap';const summary=make('p');summary.style.cssText='margin:4px 0 8px;overflow-wrap:anywhere';summary.setAttribute('role','status');
  const create=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;b.style.cssText='margin:0;padding:7px 9px;min-height:38px;background:#264852;color:#fff;border:1px solid #749488;border-radius:5px;font:600 13px system-ui';return b;};
  const meetingButton=create('Join meeting',joinMeeting),calendarButton=create('Meeting timetable',openCalendar);
  const draftNote=create('Write sticky note',writeNote),retro=create('Retrospective board',openRetro),computer=create('Conference TV computer',openComputer),pick=create('Open PowerPoint',()=>openPowerPoint()),before=create('Previous',()=>go(-1)),next=create('Next',()=>go(1)),read=create('Read slide',openReader),stop=create('Stop presenting',stopPresentation);
  const finish=create('Finish presentation',()=>{if(pendingQuestion()||questions.some(q=>!answers.has(q)))return;const result=window.AvighnaWorkplace?.receipt(deck,visited,[...answers].map(([q,answer])=>({speaker:q.speaker,question:q.question,answer})));if(!result)return;summary.textContent=result.message;if(result.ok){finished=true;finish.disabled=true;savePresentation();}});
  const questionPanel=make('div');questionPanel.hidden=true;questionPanel.style.cssText='margin:8px 0 0;border-top:1px solid #749488;padding-top:7px';questionPanel.setAttribute('aria-label','Audience question');
  const questionText=make('p');questionText.style.cssText='margin:0 0 5px;font-weight:600';
  const answer=make('textarea');answer.rows=2;answer.maxLength=1000;answer.placeholder='Explain your answer…';answer.setAttribute('aria-label','Answer the audience');answer.style.cssText='width:100%;box-sizing:border-box;color:#162f30;background:#fff;border:1px solid #749488;border-radius:4px;padding:6px';
  const response=make('p');response.setAttribute('role','status');response.style.cssText='margin:5px 0;font-size:12px';
  const submitAnswer=create('Reply to colleague',()=>{const q=pendingQuestion(),review=q&&window.AvighnaWorkplace?.reviewAnswer(q,answer.value);if(!review)return;if(review.ok){answers.set(q,answer.value.trim());answer.value='';syncQuestions();draw();(next.disabled?finish:next).focus();}response.textContent=review.feedback;});
  questionPanel.append(questionText,create('Hear question again',()=>{const q=pendingQuestion();if(q)speak(q.question);}),answer,submitAnswer);controls.append(computer,pick,calendarButton,meetingButton,draftNote,retro,before,next,read,finish,stop);hud.append(summary,controls,questionPanel,response);document.body.append(hud);hud.hidden=true;
  const style=make('style');style.textContent='dialog.av-conference-computer{width:min(740px,calc(100vw - 24px))!important;background:#f5f7fa!important;color:#17333d!important;border:1px solid #8ea9b4!important} .av-conference-computer h2{margin:8px 0 12px;font:600 22px system-ui} .av-conference-computer .room-chrome{background:#15566a;color:white;border-radius:7px;padding:9px 12px;font:600 12px system-ui;letter-spacing:.04em} .av-conference-computer p{margin:9px 0}  .av-conference-computer button{margin:4px 5px 4px 0!important} .av-room-apps{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-start!important;background:#eaf2f3!important;color:#173844!important;box-shadow:none!important;position:static!important;border-radius:5px;border-bottom:1px solid #c8d4da;margin:12px 0;padding:8px 10px!important} .av-room-apps .room-app-icon{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:100px;min-height:68px;background:transparent!important;border:1px solid transparent!important;color:#173844!important;font:600 12px system-ui!important} .av-room-apps .room-app-icon:hover,.av-room-apps .room-app-icon[aria-current=true]{border-color:#97b8c0!important;background:#e3eff2!important} .av-room-apps .room-app-icon .app-icon,.av-room-apps .room-app-icon .desktop-art{width:36px!important;height:36px!important;min-width:36px!important;min-height:36px!important;margin:0!important;display:grid!important;place-items:center} .av-room-apps .room-app-icon span:last-child{background:transparent!important;color:#173844!important} .av-conference-computer input,.av-conference-computer textarea{display:block;width:100%;max-width:100%;box-sizing:border-box;background:#fff;color:#173844;border:1px solid #9cb2bd;border-radius:4px;padding:8px;margin:8px 0} .av-conference-computer textarea.room-notepad{min-height:180px;font:14px monospace} .av-room-file{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #d7e1e5;padding:8px 0} .av-room-slide-preview{background:white;color:#173844;border:1px solid #b9c9cf;border-radius:5px;padding:24px;margin:14px 0;min-height:120px;white-space:pre-wrap} body.av-presenting #brief,body.av-presenting .office-brief,body.av-presenting #deskInteraction,body.av-presenting .office-move,body.av-presenting .av-shift-entry{display:none!important} body.av-presenting .av-conference-tv{left:auto!important;right:10px!important;bottom:10px!important;width:min(360px,calc(100vw - 20px))!important;padding:8px!important} body.av-presenting .av-conference-tv [role=status]{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0 0 6px!important;font-size:13px} body.av-presenting .av-conference-tv textarea{min-height:68px!important;height:78px!important;max-height:110px!important;resize:vertical} body.av-presenting .av-conference-tv button{font-size:12px!important;padding:5px 7px!important;min-height:34px!important} @media(max-width:800px),(max-height:550px){body.av-presenting .av-conference-tv{bottom:6px!important;padding:6px!important;width:min(345px,calc(100vw - 20px))!important}}';document.head.append(style);
  const dialog=make('dialog');dialog.setAttribute('aria-label','Conference presentation');
  dialog.style.cssText='width:min(510px,calc(100vw - 20px));max-height:80dvh;overflow:auto;background:#13272a;color:#e6f5ef;border:1px solid #6f9c91;border-radius:14px;padding:16px;font:15px/1.5 system-ui';
  document.body.append(dialog);
  let deck=null,index=0,near=false,terminalNear=false,boardNear=false,reading=false,presenting=false,beforePose=null,visited=new Set(),questions=[],answers=new Map(),finished=false;
  const checkpointKey='avighna-conference-presentation-checkpoint';
  let resumeSaved=null;try{resumeSaved=JSON.parse(localStorage.getItem(checkpointKey)||'null');}catch{}
  function savePresentation(){if(!deck||!presenting)return;try{localStorage.setItem(checkpointKey,JSON.stringify({id:deck.id,index,visited:[...visited],responses:[...answers].map(([q,value])=>({speaker:q.speaker,question:q.question,value})),draft:answer.value,finished}));}catch{}}
  answer.addEventListener('input',savePresentation);
  function clearPresentation(){try{localStorage.removeItem(checkpointKey);}catch{}}
  function present(item,saved=null){exitLaptop();deck=item;index=Math.min(deck.slides.length-1,Math.max(0,Number(saved?.index)||0));visited=new Set(saved?.visited||[]);questions=window.AvighnaWorkplace?.presentationQuestions(deck)||[];answers=new Map();
   for(const q of questions){const old=saved?.responses?.find(a=>a.speaker===q.speaker&&a.question===q.question);if(old)answers.set(q,old.value);}
   finished=!!saved?.finished;if(dialog.open)dialog.close();startPresentation();syncQuestions();if(saved?.draft&&pendingQuestion())answer.value=saved.draft;draw();pendingQuestion()?answer.focus():next.disabled?read.focus():next.focus();}

  const pendingQuestion=()=>questions.find(q=>q.slide===index&&!answers.has(q));
  let lastSpoken=null;function speak(text){try{if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-IN';u.rate=.95;window.speechSynthesis.speak(u);}catch{}}
  function syncQuestions(){const q=pendingQuestion();questionPanel.hidden=!q;for(const actor of audience)actor.userData.meetingSpeaker=!!q&&actor.userData.coworker?.name===q.speaker;if(q){questionText.textContent=q.speaker+': '+q.question;response.textContent='';if(q!==lastSpoken){lastSpoken=q;speak(q.question);}}else answer.value='';}
  function pose(){if(!presenting||!presenter)return;const portrait=innerWidth<innerHeight;camera.position.set(...(portrait?presenter.portrait||presenter.position:presenter.position));camera.lookAt(...presenter.target);const wanted=portrait?105:76;if(camera.fov!==wanted){camera.fov=wanted;camera.updateProjectionMatrix();}}
  function startPresentation(){if(!presenter)return;beforePose={position:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov,pointer:canvas?.style.pointerEvents};presenting=true;document.body.classList.add('av-presenting');if(canvas)canvas.style.pointerEvents='none';for(const actor of audience)actor.visible=true;if(terminal)terminal.material=terminalLive;pose();}
  function stopPresentation(){window.speechSynthesis?.cancel();lastSpoken=null;clearPresentation();finished=false;deck=null;index=0;questions=[];answers.clear();response.textContent='';syncQuestions();if(presenting){presenting=false;document.body.classList.remove('av-presenting');if(terminal)terminal.material=terminalIdle;if(canvas)canvas.style.pointerEvents=beforePose?.pointer||'';for(const actor of audience)actor.visible=false;if(beforePose){camera.position.copy(beforePose.position);camera.quaternion.copy(beforePose.rotation);camera.fov=beforePose.fov;camera.updateProjectionMatrix();beforePose=null;}}if(dialog.open)dialog.close();draw();}
  window.addEventListener('keydown',e=>{if(laptopPose&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dialog.close();exitLaptop();return;}if(!presenting||dialog.open||e.target?.matches?.('input,textarea,select,[contenteditable]'))return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stopPresentation();}else if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e','f'].includes(e.key.toLowerCase())){e.preventDefault();e.stopImmediatePropagation();}},true);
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
    fillLines('Open the conference inbox (conf@avighna.com) for an optional review or team presentation.',44,249,820,39,5,'30px system-ui','#39594c');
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
   before.disabled=!deck||index===0;next.disabled=!deck||index===deck.slides.length-1||!!pendingQuestion();read.disabled=!deck;
   before.hidden=next.hidden=read.hidden=stop.hidden=finish.hidden=!deck;finish.disabled=finished||!deck||visited.size!==deck.slides.length||questions.some(q=>!answers.has(q));computer.hidden=pick.hidden=!terminalNear||presenting;calendarButton.hidden=!boardNear||presenting;meetingButton.hidden=!near||presenting||!window.AvighnaAgile?.current();draftNote.hidden=!terminalNear||presenting||!retroApi();retro.hidden=!boardNear||presenting||!retroApi();hud.hidden=!(near&&(terminalNear||boardNear||deck||window.AvighnaAgile?.current()));savePresentation();
  }
  let laptopPose=null;
  function laptopFrame(){if(!laptopPose||!terminal)return;const center=terminal.getWorldPosition(new T.Vector3()),normal=new T.Vector3(0,0,1).applyQuaternion(terminal.getWorldQuaternion(new T.Quaternion()));const aspect=camera.aspect,angle=50*Math.PI/180/2,dist=Math.max(.342/(2*Math.tan(angle)*.76),.633/(2*Math.tan(angle)*aspect*.86));camera.position.copy(center).addScaledVector(normal,dist);camera.lookAt(center);camera.fov=50;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);terminal.updateWorldMatrix(true,false);const rect=canvas.getBoundingClientRect(),corners=[[-.3165,.171],[.3165,-.171]].map(([x,y])=>terminal.localToWorld(new T.Vector3(x,y,0)).project(camera));const xs=corners.map(v=>rect.left+(v.x+1)*rect.width/2),ys=corners.map(v=>rect.top+(1-v.y)*rect.height/2);for(const [key,value] of Object.entries({left:Math.min(...xs),top:Math.min(...ys),width:Math.abs(xs[1]-xs[0]),height:Math.abs(ys[1]-ys[0])}))dialog.style.setProperty(key,Math.round(value)+'px','important');}
  function enterLaptop(){if(!terminal||!canvas||laptopPose)return;laptopPose={position:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov,pointer:canvas.style.pointerEvents};dialog.classList.add('av-laptop-surface');document.body.classList.add('av-room-in-use');canvas.style.pointerEvents='none';laptopFrame();}
  function exitLaptop(){if(!laptopPose)return;camera.position.copy(laptopPose.position);camera.quaternion.copy(laptopPose.rotation);camera.fov=laptopPose.fov;camera.updateProjectionMatrix();canvas.style.pointerEvents=laptopPose.pointer||'';laptopPose=null;dialog.classList.remove('av-laptop-surface');document.body.classList.remove('av-room-in-use');for(const key of ['left','top','width','height'])dialog.style.removeProperty(key);}
  function showDialog(title,computer=false,app=''){
   reading=false;if(computer)enterLaptop();else exitLaptop();dialog.classList.toggle('av-conference-computer',computer);dialog.replaceChildren();
   if(computer){const chrome=make('div','AVIGHNA OS · CONFERENCE LAPTOP');chrome.className='room-chrome';const leave=create('Stand up · Esc',()=>{dialog.close();exitLaptop();});leave.style.cssText='float:right;margin:-5px 0!important;min-height:24px;padding:2px 6px';chrome.append(leave);dialog.append(chrome);const nav=make('nav');nav.className='av-room-apps';nav.setAttribute('aria-label','Conference laptop apps');
    const apps=[['Mail','mail','mail','✉',openInbox],['File Explorer','files','files','▰',openPicker],['PowerPoint','slides','powerpoint','P',()=>openPowerPoint()],['Notepad','notepad','notepad','≡',()=>openNotepad()]];
    for(const [name,da,dev,fallback,open] of apps){const b=create('',open);b.className='room-app-icon';b.setAttribute('aria-label',name);b.setAttribute('aria-current',String(app===name));const original=document.querySelector('[data-launch="'+da+'"] .app-icon,[data-app="'+dev+'"] .desktop-art');const icon=original?original.cloneNode(true):make('span',fallback);icon.removeAttribute('id');icon.setAttribute('aria-hidden','true');icon.style.cssText+=';width:36px;height:36px;display:grid;place-items:center;font-size:28px;';b.append(icon,make('span',name));nav.append(b);}
    dialog.append(nav);paintLaptop(app||'Desktop');
   }dialog.append(make('h2',title));
   if(!dialog.open){if(computer)dialog.show();else dialog.showModal();}if(computer)laptopFrame();
  }
  const boardCanvas=document.createElement('canvas');boardCanvas.width=1720;boardCanvas.height=560;
  const boardPen=boardCanvas.getContext('2d'),boardMap=new T.CanvasTexture(boardCanvas);boardMap.colorSpace=T.SRGBColorSpace;
  if(retroBoard)retroBoard.material=new T.MeshBasicMaterial({map:boardMap});
  const retroApi=()=>window.AvighnaWorkplace?.retrospective;
  function drawRetro(){
   if(!retroBoard)return;const c=boardPen;c.fillStyle='#faf9f4';c.fillRect(0,0,1720,560);
   const agile=window.AvighnaAgile;if(agile){const n=agile.now(),days=agile.calendar();c.fillStyle='#1f4147';c.font='bold 27px system-ui';c.fillText('RELEASE '+n.release+'  /  '+(n.sprint?'SPRINT '+n.sprint:'SPRINT ZERO')+'   ·   MEETING TIMETABLE',20,38,810);c.font='bold 18px system-ui';c.fillText('Working days '+n.start+'–'+n.end+'  ·  Today: '+n.day,20,68);const cols=Math.min(5,days.length),w=810/cols;for(const [i,d] of days.entries()){const x=20+(i%cols)*w,y=88+Math.floor(i/cols)*196;c.strokeStyle=d.day===n.day?'#164d61':'#b3c5bd';c.lineWidth=d.day===n.day?3:1;c.strokeRect(x,y,w-5,188);c.fillStyle='#243b43';c.font='bold 17px system-ui';c.fillText('DAY '+d.day,x+8,y+22,w-15);for(const [j,m] of d.meetings.entries()){c.fillStyle=m.color;c.fillRect(x+7,y+32+j*25,w-19,23);c.fillStyle='#fff';c.font='bold 13px system-ui';c.fillText(m.time+' '+m.title,x+11,y+49+j*25,w-27);}}c.fillStyle='#d0d7d2';c.fillRect(844,12,3,535);}
   c.save();c.translate(850,0);c.scale(.95,1);
   c.fillStyle='#253e42';c.font='bold 29px system-ui';c.fillText('TEAM RETROSPECTIVE  /  AGILE',24,39);
   c.fillStyle='#ccd2cc';c.fillRect(449,62,2,480);
   for(const [i,column] of ['well','wrong'].entries()){
     const x=i*450+20;c.fillStyle='#273e42';c.font='bold 26px system-ui';c.fillText(i?'What went wrong':'What went well',x,84);
     const notes=(retroApi()?.list()||[]).filter(n=>n.column===column);
     for(const [j,n] of notes.slice(-6).entries()){
       const px=x+(j%2)*209,py=111+Math.floor(j/2)*141;c.fillStyle=i?'#ffc3ad':'#d8e9a0';c.fillRect(px,py,197,125);
       c.fillStyle='#25352b';c.font='18px system-ui';let row=0;for(const line of n.note.match(/.{1,20}(?:\s|$)|.{1,20}/g)?.slice(0,5)||[])c.fillText(line.trim(),px+8,py+23+19*row++,181);
       if(n.appreciated||n.action){c.font='bold 13px system-ui';c.fillText(n.appreciated?'Appreciated':'Action agreed',px+8,py+116);}
     }
   }c.restore();boardMap.needsUpdate=true;
  }
  const route=[[12.30,-3.52],[12.30,-.25],[14.33,.10]];
  let collection=null;
  function startCollection(){if(collection||!retroApi()?.pending())return;retroApi().collectTeam();collection={started:performance.now(),published:false};if(facilitator){facilitator.visible=true;facilitator.position.set(route[0][0],0,route[0][1]);}}
  function updateCollection(){
   if(!collection||!active())return;const elapsed=(performance.now()-collection.started)/1000;
   if(facilitator){const going=elapsed<3.2,progress=Math.min(1,going?elapsed/3.2:Math.max(0,(elapsed-4.1)/3.2));const scaled=(going?progress:1-progress)*(route.length-1),i=Math.min(route.length-2,Math.floor(scaled)),part=scaled-i;
     const a=route[i],b=route[i+1];facilitator.position.set(a[0]+(b[0]-a[0])*part,0,a[1]+(b[1]-a[1])*part);
     facilitator.rotation.y=Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))+(going?0:Math.PI);facilitator.userData.update?.(.016);}
   if(elapsed>=3.2&&!collection.published){collection.published=retroApi()?.publish();drawRetro();if(dialog.open&&boardNear)openRetro();}
   if(elapsed>=7.3){if(facilitator)facilitator.visible=false;collection=null;}
  }
  function writeNote(){
   if(!terminalNear)return;showDialog('Write an anonymous sticky note');
   const input=make('textarea');input.rows=4;input.maxLength=220;input.setAttribute('aria-label','Write sticky note');
   const status=make('p');status.setAttribute('role','status');
   dialog.append(make('p','The facilitator collects everyone’s notes and places them on the board without names. Choose the category for your note.'),input);
   for(const [column,label] of [['well','Hand in · What went well'],['wrong','Hand in · What went wrong']])dialog.append(create(label,()=>{if(!retroApi()?.stage(column,input.value)){status.textContent='Write a note first, or check browser storage.';return;}dialog.close();startCollection();summary.textContent='The facilitator is collecting anonymous notes.';}));
   dialog.append(status,create('Cancel',()=>dialog.close()));
  }
  function openRetro(){
   if(!boardNear||!retroApi())return;showDialog('Team retrospective · Anonymous sticky notes');
   const api=retroApi();dialog.append(make('p','Celebrate what worked, raise problems without naming individuals, and agree on an improvement.'));
   for(const column of ['well','wrong']){
     const section=make('section');section.append(make('h3',column==='well'?'What went well':'What went wrong'));
     for(const n of api.list().filter(n=>n.column===column)){
       const card=make('article');card.style.cssText='margin:6px 0;padding:8px;border-radius:5px;color:#25352b;background:'+(column==='well'?'#d8e9a0':'#ffc3ad');
       card.append(make('p',n.note));
       if(column==='well')card.append(create(n.appreciated?'Remove appreciation':'Appreciate',()=>{api.respond(n.id);drawRetro();openRetro();}));
       else{const action=make('input');action.maxLength=220;action.value=n.action||'';action.placeholder='Agreed improvement action';action.setAttribute('aria-label','Improvement action');card.append(action,create('Save action',()=>{if(api.respond(n.id,action.value)){drawRetro();openRetro();}}));}
       section.append(card);
     }
     dialog.append(section);
   }dialog.append(create('Close',()=>dialog.close()));
  }
  const meetingPanel=make('section');meetingPanel.className='av-agile-meeting';meetingPanel.hidden=true;meetingPanel.setAttribute('aria-label','Agile meeting discussion');document.body.append(meetingPanel);
  let joined=null,meetingSpeech='',lastMeetingId='';
  function openCalendar(){if(!boardNear)return;const agile=window.AvighnaAgile;if(!agile)return;showDialog('Conference whiteboard · Sprint timetable');const n=agile.now();dialog.append(make('p','Release '+n.release+' · '+(n.sprint?'Sprint '+n.sprint:'Sprint Zero')+' · Working day '+n.day));const grid=make('div');grid.className='av-agile-calendar';for(const d of agile.calendar()){const cell=make('div');cell.className='av-agile-day';cell.append(make('strong','Day '+d.day+(d.day===n.day?' · Today':'')));for(const m of d.meetings){const span=make('span',m.time+' · '+m.title);span.style.background=m.color;cell.append(span);}grid.append(cell);}dialog.append(grid,create('Close',()=>dialog.close()));}
  function joinMeeting(){const agile=window.AvighnaAgile,m=agile?.current();if(!near||presenting||!m)return;joined=m;meetingSpeech='';renderMeeting();}
  function renderMeeting(){if(!joined)return;const agile=window.AvighnaAgile,m=joined,d=agile.dialogue(m),a=agile.attendance(m),q=d.prompts[a.answers.length];meetingPanel.replaceChildren(make('h3',m.title+' · '+m.time),make('p','Samira · Scrum Master · '+(m.type==='stand'?'15 minutes · standing':'Team discussion')));const people=make('details');people.append(make('summary','Team updates'),...d.team.map(x=>make('p',x.name+' · '+x.role+': '+x.line)));meetingPanel.append(people);
   if(m.type==='triage'||m.type==='review'){const list=make('details');list.open=true;list.append(make('summary',m.type==='triage'?'Open and pending defects':'Current stories and work items'));const rows=m.type==='triage'?agile.bucket():agile.progress().items;for(const x of rows){const row=make('p',x.key+' · '+x.title+' · '+(x.state||x.status||''));const select=make('select');select.setAttribute('aria-label','Priority decision for '+x.key);for(const value of ['Choose outcome','Current sprint','Next sprint'])select.append(new Option(value,value));select.value=x.decision||'Choose outcome';if(x.done||x.verified)select.disabled=true;select.onchange=()=>{if(!agile.decision(m,x.key,select.value)){select.value='Current sprint';agile.decision(m,x.key,'Current sprint');row.append(make('small',' Blockers cannot be deferred.'));}};row.append(select);list.append(row);}meetingPanel.append(list);}
   if(q){meetingPanel.append(make('strong',q.speaker),make('p',q.question),create('Hear question again',()=>speak(q.question)));const input=make('textarea');input.placeholder='Type your contribution…';input.setAttribute('aria-label','Meeting contribution');meetingPanel.append(input,create('Reply',()=>{if(agile.answer(m,input.value))renderMeeting();}));if(meetingSpeech!==q.question){meetingSpeech=q.question;speak(q.question);}for(const actor of [...standingTeam,...seatedTeam])actor.userData.meetingSpeaker=q.speaker.includes(actor.userData.coworker?.name||'__no');}
   else{const isRetro=m.type==='retro'||m.type==='release';meetingPanel.append(make('p','Your discussion responses are recorded.'));if(m.type==='plan'&&!a.estimateSaved){const h=make('input'),l=make('input');h.type=l.type='number';h.min=l.min='0';h.placeholder='Estimated work hours (SWAG)';l.placeholder='Planned leave days';h.setAttribute('aria-label','Estimated work hours');l.setAttribute('aria-label','Planned leave days');const r=make('p');meetingPanel.append(make('p','Allocate hours without exceeding your sprint capacity.'),h,l,create('Save sprint estimate',()=>{if(agile.planEstimate(m,h.value,l.value)){a.estimateSaved=true;agile.persist();renderMeeting();}else r.textContent='Check available capacity and split work larger than 13 points.';}),r);}else if(isRetro&&!a.notesSubmitted){const good=make('textarea'),bad=make('textarea');good.placeholder='What went well?';bad.placeholder='What didn’t go well?';good.setAttribute('aria-label','What went well');bad.setAttribute('aria-label','What went wrong');const msg=make('p');meetingPanel.append(good,bad,create('Hand both notes to facilitator',()=>{if(!good.value.trim()||!bad.value.trim()||good.value.length>220||bad.value.length>220){msg.textContent='Enter one short note in each category.';return;}if(retroApi()?.stage('well',good.value)&&retroApi()?.stage('wrong',bad.value)){a.notesSubmitted=true;agile.persist();startCollection();renderMeeting();}}),msg);}else{meetingPanel.append(create('End meeting',()=>{if(agile.finish(m)){joined=null;meetingPanel.hidden=true;drawRetro();draw();}}));}}
   meetingPanel.append(create('Leave discussion',()=>{joined=null;meetingPanel.hidden=true;}));meetingPanel.hidden=false;
  }
  function updateMeeting(){const agile=window.AvighnaAgile,m=agile?.current(),id=m?.id||'';if(id!==lastMeetingId){lastMeetingId=id;draw();drawRetro();}if(joined&&(!near||!m||m.id!==joined.id)){joined=null;meetingPanel.hidden=true;}const stand=!!m&&m.type==='stand',sit=!!m&&!stand;for(const [team,visible] of [[standingTeam,stand],[seatedTeam,sit]])for(const actor of team){actor.visible=visible&&!presenting; if(actor.visible)actor.userData.update?.(.016);}}
  function openComputer(){if(!terminalNear)return;showDialog('Conference laptop',true);dialog.append(make('p','Select Mail, File Explorer, PowerPoint or Notepad.'),create('Close',()=>dialog.close()));}
  function openInbox(){
   if(!terminalNear)return;
   showDialog('Mail · Conference inbox',true,'Mail');
   dialog.append(make('p','This is the simulated conference inbox (conf@avighna.com). Send a saved presentation only when it is useful for a team review. Clearing this inbox does not remove your desk files, sent mail or room Downloads.'));
   const messages=window.AvighnaConferenceDeck?.inbox()||[];
   if(!messages.length)dialog.append(make('p','No messages addressed to the conference computer yet.'));
   for(const item of messages){
    const row=make('p');row.append(create(item.subject,()=>openMessage(item)),create('Delete',()=>{window.AvighnaConferenceDeck?.deleteMessage(item.id);openInbox();}));dialog.append(row);
   }
   if(messages.length)dialog.append(create('Clear conference inbox',()=>{window.AvighnaConferenceDeck?.clearInbox();openInbox();}));
   dialog.append(create('Room Downloads',openPicker),create('Close',()=>dialog.close()));
  }
  function openMessage(item){
   if(!terminalNear)return;
   showDialog(item.subject,true,'Mail');
   dialog.append(make('p','From: '+item.sender),make('p','To: Conference room <conf@avighna.com>'));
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
  const notesKey='avighna-room-notepad-v1';
  function roomNotes(){try{const notes=JSON.parse(localStorage.getItem(notesKey)||'[]');return Array.isArray(notes)?notes:[];}catch{return [];}}
  function openNotepad(note=null){
   if(!terminalNear)return;showDialog('Notepad',true,'Notepad');
   const name=make('input');name.placeholder='File name';name.value=note?.name||'Meeting notes.txt';name.maxLength=80;name.setAttribute('aria-label','Room note file name');
   const body=make('textarea');body.className='room-notepad';body.value=note?.body||'';body.maxLength=12000;body.placeholder='Type your meeting notes here…';body.setAttribute('aria-label','Room Notepad text');
   const status=make('p');status.setAttribute('role','status');
   dialog.append(name,body,create('Save note',()=>{const title=name.value.trim().replace(/\.txt$/i,'')+'.txt';if(!name.value.trim()){status.textContent='Enter a file name.';return;}const notes=roomNotes().filter(n=>n.name!==title);notes.push({name:title,body:body.value});try{localStorage.setItem(notesKey,JSON.stringify(notes.slice(-40)));status.textContent='Saved '+title+' in room Downloads.';}catch{status.textContent='Unable to save. Check browser storage.';}}),status,create('Close',()=>dialog.close()));
  }
  function openPicker(){
   if(!terminalNear)return;showDialog('File Explorer · Room Downloads',true,'File Explorer');
   const saved=window.AvighnaConferenceDeck?.downloaded()||[],notes=roomNotes();
   if(!saved.length&&!notes.length)dialog.append(make('p','Nothing downloaded yet. Open Mail and download the attachment.'));
   for(const item of saved){const row=make('div');row.className='av-room-file';row.append(make('strong',item.title+'.pptx'),create('Open '+item.title+'.pptx',()=>openPowerPoint(item)));dialog.append(row);}
   for(const note of notes){const row=make('div');row.className='av-room-file';row.append(make('strong',note.name),create('Open '+note.name,()=>openNotepad(note)));dialog.append(row);}
   dialog.append(create('Back to conference inbox',openInbox),create('Close',()=>dialog.close()));
  }
  function openPowerPoint(item=null){
   if(!terminalNear)return;showDialog('PowerPoint',true,'PowerPoint');
   if(!item){const files=window.AvighnaConferenceDeck?.downloaded()||[];if(!files.length)dialog.append(make('p','No presentations in room Downloads. Download the email attachment first.'));for(const file of files)dialog.append(create('Open '+file.title+'.pptx',()=>openPowerPoint(file)));dialog.append(create('Close',()=>dialog.close()));return;}
   let slideIndex=0;const preview=make('div');preview.className='av-room-slide-preview';const caption=make('p');
   const back=create('Previous',()=>{slideIndex=Math.max(0,slideIndex-1);displaySlide();}),forward=create('Next',()=>{slideIndex=Math.min(item.slides.length-1,slideIndex+1);displaySlide();});
   function displaySlide(){const slide=item.slides[slideIndex];preview.replaceChildren(make('h3',slide.title||'Untitled slide'),make('p',[slide.evidence,slide.notes,slide.action,...(slide.shapes||[]).map(o=>o.label)].filter(Boolean).join('\n\n')));caption.textContent='Slide '+(slideIndex+1)+' of '+item.slides.length;back.disabled=slideIndex===0;forward.disabled=slideIndex===item.slides.length-1;}
   dialog.append(make('h3',item.title+'.pptx'),preview,caption,back,forward,create('Present '+item.title,()=>present(item)),create('Close',()=>dialog.close()));displaySlide();
  }
  function renderReader(){
    dialog.replaceChildren(make('h2',deck.slides[index].title||'Untitled slide'));
    const slide=deck.slides[index],body=[slide.evidence,slide.notes,slide.action,...(slide.shapes||[]).map(o=>o.label)].filter(Boolean);
    for(const section of body){const p=make('p',section);p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';dialog.append(p);}
    dialog.append(make('p','Slide '+(index+1)+' of '+deck.slides.length));
    const back=create('Previous',()=>go(-1)),forward=create('Next',()=>go(1));back.disabled=index===0;forward.disabled=index===deck.slides.length-1||!!pendingQuestion();
    dialog.append(back,forward,create('Close',()=>dialog.close()));
  }
  function openReader(){if(!deck||!near)return;exitLaptop();dialog.classList.remove('av-conference-computer');reading=true;renderReader();if(!dialog.open)dialog.showModal();}
  function go(delta){if(!deck||!near||delta>0&&pendingQuestion())return;index=Math.max(0,Math.min(deck.slides.length-1,index+delta));syncQuestions();draw();if(reading&&dialog.open)renderReader();}
  dialog.addEventListener('close',()=>{reading=false;if(!dialog.open)exitLaptop();});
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
   if(retroBoard&&boardNear&&ray.intersectObject(retroBoard,false).length){const hit=ray.intersectObject(retroBoard,false)[0];if(hit.uv?.x<.49)openCalendar();else openRetro();}
   else if(terminal&&terminalNear&&ray.intersectObject(terminal,false).length)openComputer();
   else if(deck&&ray.intersectObject(screen,false).length)openReader();
  });
  draw();drawRetro();document.addEventListener('avighna:workday-updated',drawRetro);document.addEventListener('avighna:agile-updated',()=>{drawRetro();draw();});
  return {screen,update(){
   if(resumeSaved&&active()){const saved=resumeSaved;resumeSaved=null;const item=window.AvighnaConferenceDeck?.downloaded().find(d=>d.id===saved.id);if(item)present(item,saved);else clearPresentation();}
   if(laptopPose){if(!active()){dialog.close();exitLaptop();return;}laptopFrame();return;}if(near&&!presenting)startCollection();updateCollection();updateMeeting();
   if(presenting){if(!active()){stopPresentation();return;}pose();for(const actor of audience)actor.userData.update?.(.016);}
   const pos=camera.position;
   const here=active()&&pos.x>front+.26&&pos.z<roomMaxZ-.10;
   const atComputer=here&&terminal&&Math.hypot(pos.x-terminal.position.x,pos.z-terminal.position.z)<2.05;
   const atBoard=here&&retroBoard&&Math.hypot(pos.x-retroBoard.position.x,pos.z-retroBoard.position.z)<3.3;
   if(near!==here||terminalNear!==!!atComputer||boardNear!==!!atBoard){near=here;terminalNear=!!atComputer;boardNear=!!atBoard;
    if((!here||!terminalNear&&!boardNear&&!reading)&&dialog.open)dialog.close();draw();}

  },setGlare(value){const v=Math.max(0,Math.min(.52,Number(value)||0));if(Math.abs(v-glare)>.045){glare=v;draw();}}};
 }
 return {mount};
})();
