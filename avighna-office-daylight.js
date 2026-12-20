/* AVIGHNA conference window shade. Independent of corridor privacy blinds. */
window.AvighnaOfficeDaylight=(()=>{
 function mount(T,{scene,design,camera,canvas,active=()=>true,front=9.32,east=19.34,mid=1.03,deckSlide=null}={}){
  const root=new T.Group();root.name='Conference exterior shade';(design||scene).add(root);
  const west=east-.19,top=3.24,sill=.57,switchZ=mid-.52;
  const near=()=>!!camera&&active()&&camera.position.x>front+.24&&camera.position.x<east&&camera.position.z<mid-.06&&
    Math.hypot(camera.position.x-(west-.21),camera.position.z-switchZ)<2.1;
  const std=(color,rest={})=>new T.MeshStandardMaterial({color,roughness:.78,...rest});
  const frame=std(0x29403e),casing=std(0xe0d3bf),paint=std(0xe9ddcc),switchMat=new T.MeshBasicMaterial({color:0xc4e6db});
  const unit=new T.BoxGeometry(1,1,1);
  const box=(w,h,d,x,y,z,m)=>{const mesh=new T.Mesh(unit,m);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);root.add(mesh);return mesh;};
  function tex(w,h,draw){
   const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
  }
  const shadeMap=tex(64,512,(c,w,h)=>{
   c.fillStyle='#f4ead9';c.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=14){
    c.fillStyle='#fff6e7';c.fillRect(0,y,w,3);c.fillStyle='#eae0d0';c.fillRect(0,y+8,w,3);c.fillStyle='#b3a291';c.fillRect(0,y+12,w,2);
   }
  });
  // Scale texture UV instead of crushing all slats into the retracting rail.
  shadeMap.wrapT=T.RepeatWrapping;
  const shadeMaterial=std(0xffffff,{map:shadeMap,side:T.DoubleSide});
  const rails=[],shadeMeshes=[];
  const lo=-7.70,hi=mid-.09;
  const step=(hi-lo)/4;
  for(let n=0;n<4;n++){
   const z=lo+(n+.5)*step;
   box(.19,.095,step-.025,west,top+.047,z,frame);
   box(.16,.055,step-.025,west+.025,sill-.035,z,casing);
   if(n>0)box(.06,top-sill,.045,west+.032,(top+sill)/2,z-step/2,frame);
   const shade=new T.Mesh(new T.PlaneGeometry(1,1),shadeMaterial);shade.rotation.y=-Math.PI/2;
   shade.scale.set(step-.055,.045,1);shade.position.set(west,top-.022,z);root.add(shade);shadeMeshes.push(shade);
   rails.push(box(.039,.044,step-.04,west-.015,top-.045,z,frame));
  }
  // Cover the small end strips only; leave the exterior view and original glazing visible.
  box(.16,2.74,.20,west+.01,1.89,hi+.10,paint);
  box(.16,2.74,.20,west+.01,1.89,lo-.10,paint);
  box(.10,.24,.26,west-.04,1.18,switchZ,frame);
  const face=box(.04,.145,.186,west-.108,1.18,switchZ,switchMat);
  const rock=box(.04,.105,.037,west-.139,1.18,switchZ,frame);
  const labelMap=tex(512,164,(c,w,h)=>{
   c.fillStyle='#244448';c.fillRect(0,0,w,h);c.fillStyle='#edf5ef';c.font='700 55px system-ui';c.fillText('WINDOW SHADES',24,72);c.fillStyle='#d9e9df';c.font='400 31px system-ui';c.fillText('Daylight control',25,120);
  });
  const label=new T.Mesh(new T.PlaneGeometry(.78,.25),new T.MeshBasicMaterial({map:labelMap}));label.rotation.y=-Math.PI/2;label.position.set(west-.08,1.47,switchZ);root.add(label);
  // Local light pool. Blinds do not change the office ambient or corridor privacy system.
  const sunMat=new T.MeshBasicMaterial({color:0xffd5a4,transparent:true,opacity:.33,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
  const beamMat=new T.MeshBasicMaterial({color:0xffe6bb,transparent:true,opacity:.10,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
  function patch(points,y,m){
   const geo=new T.BufferGeometry(), order=[0,1,2,0,2,3],arr=order.flatMap(i=>[points[i][0],y,points[i][1]]);
   geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));
   const mesh=new T.Mesh(geo,m);mesh.renderOrder=2;root.add(mesh);
  }
  for(let i=0;i<4;i++){
   const z=lo+i*step+.17;
   patch([[west+.03,z],[west+.03,z+step-.34],[east-5.45,z+step+.17],[east-5.45,z+.58]],.049,sunMat);
   patch([[west-.35,z+.38],[west-.35,z+step-.42],[east-4.50,z+step+.01],[east-4.50,z+.76]],.051,beamMat);
  }
  const daylight=new T.PointLight(0xffdeb2,20,6.4,2);daylight.position.set(west-.55,2.44,-3.55);root.add(daylight);
  let reflection=null;
  if(deckSlide){
   const material=new T.MeshBasicMaterial({color:0xffe5ba,transparent:true,opacity:.20,depthWrite:false});
   reflection=new T.Mesh(deckSlide.geometry,material);reflection.position.copy(deckSlide.position);
   reflection.quaternion.copy(deckSlide.quaternion);reflection.translateZ(.009);reflection.renderOrder=7;root.add(reflection);
  }
  let target=0,amount=0,wasNear=false,start=null;
  const toggle=()=>{if(!near())return false;target=target?0:1;return true;};
  const hud=document.createElement('button');hud.type='button';hud.hidden=true;hud.setAttribute('aria-pressed','false');
  Object.assign(hud.style,{position:'fixed',right:'clamp(12px,3vw,34px)',top:'max(100px,14vh)',zIndex:'22',background:'#163642',color:'#eef6f3',border:'1px solid #698d8c',borderRadius:'5px',padding:'9px 12px',font:'600 13px system-ui',minHeight:'44px'});
  hud.onclick=toggle;document.body.append(hud);
  const pick=new T.Raycaster(),point=new T.Vector2();
  const down=e=>{start={id:e.pointerId,x:e.clientX,y:e.clientY};};
  const up=e=>{
   const before=start;start=null;
   if(!near()||before?.id!==e.pointerId||Math.hypot(before.x-e.clientX,before.y-e.clientY)>9)return;
   const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
   point.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);pick.setFromCamera(point,camera);
   if(pick.intersectObjects([face,rock,label],false).some(hit=>hit.distance<2.7))toggle();
  };
  canvas?.addEventListener('pointerdown',down);canvas?.addEventListener('pointerup',up);
  function update(dt=.016){
   amount+=(target-amount)*Math.min(1,Math.max(0,dt)*6);
   const height=.045+(top-sill-.045)*amount;
   shadeMap.repeat.y=height/(top-sill);shadeMap.offset.y=1-shadeMap.repeat.y;
   for(let i=0;i<shadeMeshes.length;i++){
    shadeMeshes[i].scale.y=height;shadeMeshes[i].position.y=top-height/2;rails[i].position.y=top-height;
   }
   sunMat.opacity=.33*(1-amount*.97);beamMat.opacity=.10*(1-amount*.96);daylight.intensity=20-17*amount;
   if(reflection)reflection.material.opacity=.20*(1-amount*.96);
   switchMat.color.setHex(target?0xf4c27b:0xc4e6db);
   const reachable=near();if(wasNear!==reachable){hud.hidden=!reachable;wasNear=reachable;}
   if(reachable){const title=target?'Raise window blinds':'Lower window blinds';if(hud.textContent!==title)hud.textContent=title;hud.setAttribute('aria-pressed',String(!!target));}
  }
  return {update,toggle,setActive(activeNow){if(!activeNow){hud.hidden=true;wasNear=false;}},get amount(){return amount;},dispose(){
   canvas?.removeEventListener('pointerdown',down);canvas?.removeEventListener('pointerup',up);hud.remove();root.removeFromParent();
  }};
 }
 return {mount};
})();
