/* Fictional manager, drawn with the same procedural materials as the office. */
window.AvighnaManagerCabin=(()=>{
 const name='Arvind Rao',role='Office Manager';
 function mount(T,{parent,x,z,wallZ=7.84,enabled,camera,canvas,front=9.32,roomMinZ=1.03}){
  const scene=new T.Group();scene.name='Manager cabin details';parent.add(scene);
  const std=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:.76,...o});
  const timber=std(0x694937),edge=std(0x342b28),leather=std(0x252d32,{roughness:.57}),metal=std(0x62676a,{metalness:.24});
  const unit=new T.BoxGeometry(1,1,1);
  function box(label,w,h,d,xx,y,zz,mat,group=scene){const m=new T.Mesh(unit,mat);m.name=label;m.position.set(xx,y,zz);m.scale.set(w,h,d);m.receiveShadow=true;group.add(m);return m;}
  const c=document.createElement('canvas');c.width=1536;c.height=600;
  const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,0,590);
  sky.addColorStop(0,'#56647b');sky.addColorStop(.38,'#ae7f7d');sky.addColorStop(.64,'#efbe96');sky.addColorStop(1,'#6d7487');
  g.fillStyle=sky;g.fillRect(0,0,1536,600);
  let seed=394;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  let ribbon=0;
  for(let i=0;i<9;i++){
   const yy=45+i*24;g.fillStyle=['#f7d4ba30','#645c7733','#483e592c'][i%3];g.beginPath();g.moveTo(0,yy);
   ribbon=56+rand()*80;g.bezierCurveTo(430,yy-12,650,yy+20,1080+ribbon,yy+3);g.lineTo(1536,yy+6);g.lineTo(1536,yy+11);g.bezierCurveTo(680,yy+27,360,yy-3,0,yy+9);g.fill();
  }
  for(let layer=0;layer<3;layer++){
   const cols=['#6a6270','#555664','#3c454e'];
   for(let at=0;at<1536;){
    const w=15+rand()*(25+layer*14),h=25+rand()*(84+layer*35),bottom=418+layer*62,yy=bottom-h;
    g.fillStyle=cols[layer];g.fillRect(at,yy,w,bottom===542?600-yy:bottom-yy+30);
    if(rand()>.76)g.fillRect(at+w*.48,yy-19,w*.06,19);
    for(let y=yy+7;y<bottom;y+=9)for(let x=at+5;x<at+w-4;x+=8)if(rand()>.54){
     g.fillStyle=rand()>.85?'#ffe2a5':'#dfb89166';g.fillRect(x,y,2.5,3);
    }
    at+=w+1+rand()*6;
   }
  }
  const skyline=new T.CanvasTexture(c);skyline.colorSpace=T.SRGBColorSpace;
  const width=7.65,height=2.12,centerX=14.45,centerY=2.02;
  // A framed, softly lit in-world backdrop, never a photographic overlay.
  box('Dark window frame',width+.13,height+.14,.11,centerX,centerY,wallZ+.018,edge);
  const pane=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:skyline}));
  pane.position.set(centerX,centerY,wallZ-.044);pane.rotation.y=Math.PI;pane.name='Manager cabin dusk skyline';scene.add(pane);
  for(const f of [-.5,-1/6,1/6,.5])box('Window mullion',.073,height,.062,centerX+width*f,centerY,wallZ-.083,edge);
  box('Window sill',width+.12,.094,.22,centerX,.912,wallZ-.15,timber);
  // Three window shades match the cabin mullions and do not affect corridor privacy.
  const shadeCanvas=document.createElement('canvas');shadeCanvas.width=24;shadeCanvas.height=480;
  const shadeInk=shadeCanvas.getContext('2d');shadeInk.fillStyle='#dfd1b9';shadeInk.fillRect(0,0,24,480);
  for(let y=0;y<480;y+=12){shadeInk.fillStyle='#ebe0cb';shadeInk.fillRect(0,y,24,2);shadeInk.fillStyle='#bcae95';shadeInk.fillRect(0,y+10,24,1);}
  const shadeMap=new T.CanvasTexture(shadeCanvas);shadeMap.colorSpace=T.SRGBColorSpace;
  const shadeMaterial=std(0xffffff,{map:shadeMap,side:T.DoubleSide});
  const shadeTop=centerY+height*.5,shadeSpan=width/3;
  const windowShades=[];
  for(let i=0;i<3;i++){
   const xx=centerX+(i-1)*shadeSpan;
   box('Cabin blind header',shadeSpan-.025,.063,.10,xx,shadeTop+.021,wallZ-.128,timber);
   const strip=box('Cabin window blind',shadeSpan-.042,.045,.018,xx,shadeTop-.0225,wallZ-.143,shadeMaterial);
   const rail=box('Cabin blind footrail',shadeSpan-.045,.032,.027,xx,shadeTop-.045,wallZ-.145,edge);
   windowShades.push({strip,rail});
  }
  const switchX=centerX-width*.5-.22,switchZ=wallZ-.16;
  box('Cabin window switch plate',.17,.24,.05,switchX,1.18,switchZ,edge);
  const switchFace=box('Cabin window switch',.093,.122,.03,switchX,1.18,switchZ-.035,metal);
  const tagCanvas=document.createElement('canvas');tagCanvas.width=384;tagCanvas.height=105;
  const tagInk=tagCanvas.getContext('2d');tagInk.fillStyle='#263c35';tagInk.fillRect(0,0,384,105);
  tagInk.fillStyle='#f5ecd6';tagInk.font='700 32px system-ui';tagInk.fillText('WINDOW BLINDS',20,64);
  const tagMap=new T.CanvasTexture(tagCanvas);tagMap.colorSpace=T.SRGBColorSpace;
  const switchTag=new T.Mesh(new T.PlaneGeometry(.71,.20),new T.MeshBasicMaterial({map:tagMap}));
  switchTag.rotation.y=Math.PI;switchTag.position.set(switchX+.24,1.47,switchZ-.012);scene.add(switchTag);
  let shadeGoal=0,shadeAmount=0,hud=null;
  const reachable=()=>!!camera&&(!enabled||enabled())&&camera.position.x>front+.26&&camera.position.z>roomMinZ+.08
    &&Math.hypot(camera.position.x-switchX,camera.position.z-switchZ)<3.1;
  const switchShades=()=>{if(!reachable())return false;shadeGoal=shadeGoal?0:1;return true;};
  if(camera&&canvas){
   hud=document.createElement('button');hud.type='button';hud.hidden=true;hud.className='av-cabin-window-blinds';
   hud.style.cssText='position:fixed;right:clamp(12px,3vw,34px);top:max(100px,14vh);z-index:22;padding:9px 12px;min-height:44px;background:#25463c;color:#f6f6e8;border:1px solid #789887;border-radius:6px;font:600 13px system-ui';
   hud.onclick=switchShades;document.body.append(hud);
   const ray=new T.Raycaster(),point=new T.Vector2();let start=null;
   canvas.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY,e.pointerId];});
   canvas.addEventListener('pointercancel',()=>{start=null;});
   canvas.addEventListener('pointerup',e=>{
    const prev=start;start=null;if(!prev||!reachable()||prev[2]!==e.pointerId||Math.hypot(prev[0]-e.clientX,prev[1]-e.clientY)>8)return;
    const b=canvas.getBoundingClientRect();point.set((e.clientX-b.x)/b.width*2-1,-(e.clientY-b.y)/b.height*2+1);ray.setFromCamera(point,camera);
    if(ray.intersectObjects([switchFace,switchTag],false).some(h=>h.distance<3.15))switchShades();
   });
  }


  const cabinetZ=wallZ-.43;
  for(const xx of [11.72,17.17]){
   box('Low wood cabinet',1.88,.60,.46,xx,.338,cabinetZ,timber);
   box('Cabinet countertop',1.94,.06,.53,xx,.66,cabinetZ,timber);
   for(const dz of [-.13,.12]){const yy=.35+dz;box('Cabinet seam',1.67,.009,.01,xx,yy,cabinetZ-.236,edge);box('Brushed metal pull',.24,.026,.037,xx,yy+.076,cabinetZ-.247,metal);}
  }
  box('Desk lamp foot',.24,.027,.18,11.3,.70,cabinetZ-.07,edge);
  box('Desk lamp stem',.034,.40,.034,11.3,.91,cabinetZ-.07,metal);
  box('Desk lamp warm shade',.34,.12,.23,11.3,1.12,cabinetZ-.07,std(0xe7ce9a,{emissive:0xb3823d,emissiveIntensity:.24}));
  const chair=new T.Group();chair.position.set(x,0,z);scene.add(chair);
  box('Executive chair pad',.60,.095,.58,0,.50,0,leather,chair);
  box('Executive high back',.62,.88,.14,0,1.00,.30,leather,chair);
  for(const a of [-1,1]){
    box('Chair arm support',.047,.27,.045,a*.34,.61,.09,metal,chair);
    box('Padded armrest',.085,.071,.49,a*.34,.76,.01,leather,chair);
  }
  box('Chair column',.095,.40,.095,0,.24,0,metal,chair);
  for(let k=0;k<5;k++){
   const a=k*Math.PI*2/5;const foot=box('Executive chair base',.044,.047,.41,Math.sin(a)*.162,.074,Math.cos(a)*.162,metal,chair);foot.rotation.y=a;
   box('Chair caster',.07,.07,.07,Math.sin(a)*.35,.041,Math.cos(a)*.35,edge,chair);
  }
  const actor=window.AvighnaOfficePeople?.createActor(T,{name,role,executive:true,seated:true});
  if(actor){actor.position.set(x,0,z);actor.userData.avighnaCoworker={name,role};scene.add(actor);}
  const label=document.createElement('canvas');label.width=512;label.height=150;
  const p=label.getContext('2d');p.fillStyle='#293e37';p.fillRect(0,0,512,150);p.strokeStyle='#b59066';p.lineWidth=7;p.strokeRect(5,5,502,140);
  p.fillStyle='#f6eecc';p.font='700 55px system-ui';p.fillText(name,26,61);p.font='32px system-ui';p.fillText(role,28,113);
  const badge=new T.CanvasTexture(label);badge.colorSpace=T.SRGBColorSpace;
  const board=new T.Mesh(new T.PlaneGeometry(.62,.18),new T.MeshBasicMaterial({map:badge}));
  board.position.set(x-.83,.953,z-1.53);board.rotation.y=Math.PI;board.rotation.x=.10;board.name='Desk nameplate: '+name;scene.add(board);
  return {actor,chair,scene,windowShades,get shadeAmount(){return shadeAmount;},update(dt){
   if(!enabled||enabled())actor?.userData?.update?.(dt);
   shadeAmount+=(shadeGoal-shadeAmount)*Math.min(1,Math.max(0,dt)*7);
   const draw=.045+(height-.045)*shadeAmount;shadeMap.repeat.y=draw/height;shadeMap.offset.y=1-shadeMap.repeat.y;
   for(const {strip,rail} of windowShades){strip.scale.y=draw;strip.position.y=shadeTop-draw/2;rail.position.y=shadeTop-draw;}
   if(hud){const show=reachable();hud.hidden=!show;if(show){const txt=shadeGoal?'Raise cabin window blinds':'Lower cabin window blinds';if(hud.textContent!==txt)hud.textContent=txt;hud.setAttribute('aria-pressed',String(!!shadeGoal));}}
  }};
 }
 return {mount};
})();
