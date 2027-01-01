/* Mobile-friendly physical desk interaction. Existing app launches and workday state are unchanged. */
window.AvighnaAnalystOfficeControls=(()=>{
 let controller;
 const $=id=>document.getElementById(id);
 function mount(T,scene,camera,canvas,active){
  const owner=scene.userData.officePods?.seat(1,4);
  const x=owner?.x??1,z=owner?.z??4,yaw=owner?.facing??0,d=yaw?-1:1;
  const center=new T.Vector3(x,1.25,z+1.01*d);
  let sitting=false,near=false,before,beforeFov=camera.fov,start=null;
  const hud=document.createElement('div');hud.id='deskInteraction';hud.hidden=true;hud.setAttribute('aria-label','Your workstation');
  const button=(id,label,fn)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;b.onclick=fn;hud.append(b);return b;};
  const sit=button('sitAtDesk','Sit at desk',seat);
  const open=button('openComputer','Open computer',()=>{if(sitting&&active())$('open').click();});
  const stand=button('standFromDesk','Stand up',leave);
  document.body.append(hud);
  const prompt=document.createElement('p');prompt.id='mobileTaskPrompt';prompt.textContent='Walk to your team lead or your desk.';$('missionTitle').after(prompt);
  const small=matchMedia('(max-width: 950px) and (max-height: 550px), (max-width: 800px), (pointer:coarse)');
  function setCompact(){const b=$('brief');if(small.matches)b.classList.add('collapsed');else b.classList.remove('collapsed');$('briefToggle').textContent=b.classList.contains('collapsed')?'Details':'Hide briefing';$('briefToggle').setAttribute('aria-expanded',String(!b.classList.contains('collapsed')));}
  setCompact();small.addEventListener('change',setCompact);
  $('briefToggle').addEventListener('click',()=>{$('briefToggle').textContent=$('brief').classList.contains('collapsed')?'Details':'Hide briefing';});
  const badge=document.createElement('canvas');badge.width=320;badge.height=80;const ctx=badge.getContext('2d');
  ctx.fillStyle='#0e2d3b';ctx.fillRect(0,0,320,80);ctx.fillStyle='#a7f4df';ctx.font='700 28px system-ui';ctx.textAlign='center';ctx.fillText('YOUR DESK',160,50);
  const tex=new T.CanvasTexture(badge);tex.colorSpace=T.SRGBColorSpace;
  const plate=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true}));plate.position.set(x,1.78,z-.14*d);plate.scale.set(.92,.23,1);scene.add(plate);
  const ray=new T.Raycaster(),pointer=new T.Vector2();
  // Only actual screens on the assigned workstation (the paired monitors) are targets.
  const screens=[];
  scene.traverse(o=>{if(!o.isMesh||!o.visible)return;const p=o.position,k=o.geometry?.parameters||{};
   if(owner&&o.userData.officeSeat!==owner)return;
   if(!owner&&(Math.abs(p.x-x)>1.1||Math.abs(p.z-z)>.5))return;
   const w=(k.width||0)*o.scale.x,h=(k.height||0)*o.scale.y;
   if(Math.abs(p.y-1.23)<.14&&Math.abs(p.z-(z-.22*d))<.17&&w>=.65&&w<=1.0&&h>=.32&&h<=.66)screens.push(o);
  });
  // Subtle in-world affordance only on the two assigned, already-raycastable monitor surfaces.
  const hintCanvas=document.createElement('canvas');hintCanvas.width=640;hintCanvas.height=360;
  const hintCtx=hintCanvas.getContext('2d');hintCtx.clearRect(0,0,640,360);
  hintCtx.strokeStyle='#8bffe2';hintCtx.lineWidth=8;hintCtx.strokeRect(7,7,626,346);
  hintCtx.fillStyle='#092e35e6';hintCtx.fillRect(61,115,518,133);
  hintCtx.strokeStyle='#92eccc';hintCtx.lineWidth=3;hintCtx.strokeRect(61,115,518,133);
  hintCtx.textAlign='center';hintCtx.fillStyle='#d1fff0';hintCtx.font='700 35px system-ui';hintCtx.fillText('Click / Tap to',320,168);hintCtx.font='700 38px system-ui';hintCtx.fillText('open computer',320,214);
  const hintTexture=new T.CanvasTexture(hintCanvas);hintTexture.colorSpace=T.SRGBColorSpace;
  const hintMaterial=new T.MeshBasicMaterial({map:hintTexture,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const monitorHints=screens.map(screen=>{const size=screen.geometry.parameters;const marker=new T.Mesh(new T.PlaneGeometry(size.width,size.height),hintMaterial);marker.position.z=.004;marker.name='Assigned monitor: Click / Tap to open computer';marker.visible=false;marker.renderOrder=5;screen.add(marker);return marker;});
  const cursorBefore=canvas.style.cursor;let monitorHover=false;
  function syncMonitorHint(show){for(const marker of monitorHints)marker.visible=show;if(!show&&monitorHover){canvas.style.cursor=cursorBefore;monitorHover=false;}}
  function pose(){const portrait=innerWidth<innerHeight;const fov=portrait?75:beforeFov;if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}camera.position.copy(center);camera.rotation.set(-.025,yaw+(portrait?.42:0),0,'YXZ');}
  function seat(){if(!active()||!near||sitting)return;before=camera.position.clone();beforeFov=camera.fov;sitting=true;pose();update();}
  function leave(){if(!active()||!sitting)return;sitting=false;camera.fov=beforeFov;camera.updateProjectionMatrix();if(before)camera.position.copy(before);update();}
  function update(){
   if(!active()||document.querySelector('dialog[open]')){hud.hidden=true;syncMonitorHint(false);return;}
   if(sitting)pose();syncMonitorHint(sitting);
   near=Math.hypot(camera.position.x-center.x,camera.position.z-center.z)<1.76;
   hud.hidden=!sitting&&!near;sit.hidden=sitting;open.hidden=stand.hidden=!sitting;
   plate.visible=!sitting&&Math.hypot(camera.position.x-x,camera.position.z-z)<5.8;
   document.body.classList.toggle('analyst-seated',sitting);document.body.classList.toggle('analyst-desk-near',near||sitting);
   const message=sitting?'Tap your monitor to open the computer.':near?'Your workstation is nearby. Sit to begin.':'Walk to your team lead or your desk.';
   if(prompt.textContent!==message)prompt.textContent=message;
  }
  canvas.addEventListener('pointermove',e=>{
   if(!sitting||!active()||document.querySelector('dialog[open]')){syncMonitorHint(false);return;}
   const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);
   const over=!!ray.intersectObjects(screens,false).length;if(over!==monitorHover){monitorHover=over;canvas.style.cursor=over?'pointer':cursorBefore;}
  });
  canvas.addEventListener('pointerleave',()=>{if(monitorHover){monitorHover=false;canvas.style.cursor=cursorBefore;}});
  canvas.addEventListener('pointerdown',e=>{if(active()&&sitting&&e.button===0)start={x:e.clientX,y:e.clientY,id:e.pointerId};});
  canvas.addEventListener('pointercancel',()=>{start=null;});
  canvas.addEventListener('pointerup',e=>{
   const p=start;start=null;if(!p||!sitting||!active()||p.id!==e.pointerId||Math.hypot(p.x-e.clientX,p.y-e.clientY)>8)return;
   const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);
   if(ray.intersectObjects(screens,false).length)open.click();
  });
  new MutationObserver(update).observe($('desk'),{attributes:true,attributeFilter:['hidden']});
  controller={update,seated:()=>sitting,interact(){if(!active())return false;if(sitting){open.click();return true;}if(near){seat();return true;}return false;}};
  update();return controller;
 }
 return {mount,interact:()=>controller?.interact()||false};
})();
