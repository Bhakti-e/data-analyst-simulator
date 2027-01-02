/* Original procedural coworkers; no downloaded models, textures or personal data. */
window.AvighnaOfficePeople=(()=>{
 const people={
  rohan:{name:'Rohan',role:'Technical Lead',skin:0x925e48,hair:0x29262b,shirt:0x456d64,style:'part',jaw:.021,faceWidth:1.07,beard:true},
  meera:{name:'Meera',role:'QA Engineer',skin:0xdba27f,hair:0x2c2326,shirt:0x70568c,style:'waves',jaw:.026,faceWidth:.94,glassesFrame:0x7b3f58,iris:0x4a3630,glasses:true,slim:true},
  nisha:{name:'Nisha',role:'Frontend Developer',skin:0xf3c5ab,shirt:0x2c7373,style:'bob',jaw:.018,faceWidth:.93,hair:0x49322e,iris:0x50342b,slim:true},
  kabir:{name:'Kabir',role:'DevOps Engineer',skin:0x6d4038,hair:0x302927,shirt:0x596988,style:'curls',jaw:.010,faceWidth:1.09,beard:true},
  ananya:{name:'Ananya',role:'Team Lead',skin:0x975c43,shirt:0x527481,style:'bun',jaw:.028,faceWidth:.92,glasses:true,glassesFrame:0x453743,hair:0x30282a,slim:true},
  vikram:{name:'Vikram',role:'Senior Analyst',skin:0xd3a382,shirt:0x6d6080,style:'silver',jaw:.008,faceWidth:1.02,glassesFrame:0x404a52,hair:0x595458,glasses:true,beard:true},
  isha:{name:'Isha',role:'QA / Test Engineer',skin:0x764130,shirt:0x9a5680,style:'coilPuff',jaw:.022,faceWidth:1.04,hair:0x1f2028,slim:true},
  dev:{name:'Dev',role:'Manager',skin:0xc99674,hair:0x302c2a,shirt:0x4d6a68,style:'silver',faceWidth:1.10,glasses:true},
  sana:{name:'Sana',role:'Product Designer',skin:0xa86d55,shirt:0x9c6f46,style:'ponytail',jaw:.025,faceWidth:1.00,hair:0x382925,slim:true},
  ajay:{name:'Ajay',role:'Backend Engineer',skin:0xe5b897,hair:0x292a2c,shirt:0x576a7a,style:'crop',jaw:.019,faceWidth:.93,glasses:true},
  priya:{name:'Priya',role:'BI Analyst',skin:0xe5af9a,shirt:0xa55d46,style:'braid',jaw:.026,faceWidth:.97,hair:0x2b2129,slim:true},
  rohit:{name:'Rohit',role:'Data Analyst',skin:0x7b503d,hair:0x24252b,shirt:0x7a7954,style:'curls',jaw:.010,faceWidth:1.03,beard:true},
  'arvind rao':{name:'Arvind Rao',role:'Office Manager',skin:0xad7457,hair:0x211e20,shirt:0x252830,style:'part'},
  arjun:{name:'Arjun',role:'Developer',skin:0xf1c8a5,hair:0x2e2927,shirt:0x466979,style:'side',jaw:.010,faceWidth:.96},
 };
 const desks={
  engineering:[['meera',-5,-4],['nisha',5,-4],['kabir',5,4],['rohan',-5,0],['sana',1,-4],['ajay',1,0]],
  analyst:[['arjun',5,4],['isha',1,0],['dev',-5,-4],['vikram',5,-4],['priya',1,-4],['rohit',5,0]],
 };
 const matCache=new WeakMap(),texCache=new WeakMap();
 function material(T,color){
  if(!matCache.has(T))matCache.set(T,new Map());
  const cache=matCache.get(T);
  if(!cache.has(color))cache.set(color,new T.MeshStandardMaterial({color,roughness:.78}));
  return cache.get(color);
 }
 function mesh(T,p,geo,m,x,y,z){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o;
 }
 const group=(T,p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);if(p)p.add(g);return g;};
 function oval(T,p,color,x,y,z,a,b,c,detail=1){
  const m=mesh(T,p,new T.SphereGeometry(1,detail?12:8,detail?8:6),material(T,color),x,y,z);
  m.scale.set(a,b,c);return m;
 }
 function block(T,p,color,x,y,z,a,b,c){return mesh(T,p,new T.BoxGeometry(a,b,c),material(T,color),x,y,z);}
 function limb(T,p,color,a,b,top,bottom){
  const v=new T.Vector3(...a),u=new T.Vector3(...b),center=v.clone().add(u).multiplyScalar(.5),length=v.distanceTo(u);
  if(!length)return null;
  const o=mesh(T,p,new T.CylinderGeometry(top,bottom,length,10),material(T,color),center.x,center.y,center.z);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.sub(v).normalize());return o;
 }
 function label(T,name,role,badge){
  if(!texCache.has(T))texCache.set(T,new Map());
  const key=[name,role,badge].join('|'),cache=texCache.get(T);if(cache.has(key))return cache.get(key);
  const c=document.createElement('canvas');c.width=badge?240:560;c.height=badge?320:148;const g=c.getContext('2d');
  g.fillStyle=badge?'#f2f7f7':'#234341';g.fillRect(0,0,c.width,c.height);
  g.fillStyle=badge?'#286858':'#ba9364';g.fillRect(0,0,c.width,badge?60:9);
  if(badge){
   g.fillStyle='#fff';g.font='bold 25px sans-serif';g.textAlign='center';g.fillText('AVIGHNA',120,39);
   g.fillStyle='#d2e2de';g.fillRect(78,82,84,75);
   g.fillStyle='#526e68';g.beginPath();g.arc(120,110,15,0,Math.PI*2);g.fill();
   g.beginPath();g.ellipse(120,141,23,14,0,Math.PI,2*Math.PI);g.fill();
   g.fillStyle='#143731';g.font='bold 36px sans-serif';g.fillText(name,120,212,218);
   g.fillStyle='#3f5954';g.font='20px sans-serif';g.fillText(role,120,257,218);
   g.fillStyle='#81a398';g.fillRect(43,284,154,4);
  }else{
   g.fillStyle='#fff9e9';g.font='bold 52px sans-serif';g.fillText(name,25,65,510);
   g.fillStyle='#ecdec4';g.font='30px sans-serif';g.fillText(role,27,115,510);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshBasicMaterial({map});cache.set(key,m);return m;
 }
 function profile(name,role,shirt){
  const parts=String(name||'Coworker').split(/\s*·\s*/);
  return people[parts[0].toLowerCase()]||{name:parts[0],role:role||parts[1]||'Coworker',shirt:shirt??0x52746f,skin:0xb17d5c,hair:0x2b2423,style:'crop'};
 }
 function createActor(T,{name,role,shirt,seated=false,executive=false}={}){
  const p=profile(name,role,shirt),g=group(T),body=group(T,g);
  const y=seated?.99:1.23,shoulder=p.slim?.182+((p.faceWidth??1)-1)*.105:.204+((p.faceWidth??1)-1)*.14,cloth=executive?0x252830:p.shirt,skin=p.skin,hair=p.hair,trousers=executive?0x24262c:0x283540,shoe=0x27272a;
  g.name='AVIGHNA coworker: '+p.name;
  g.userData.coworker={name:p.name,role:p.role,seated};
  // Body faces toward -Z, matching the existing desk, lead turning and senior walking code.
  oval(T,body,cloth,0,y-.035,0,shoulder+.003,.247,.121);
  oval(T,body,cloth,0,y+.105,.015,shoulder+.021,.112,.112);
  oval(T,body,trousers,0,y-.213,.014,.165,.09,.102);
  limb(T,body,skin,[0,y+.181,0],[0,y+.278,-.015],.046,.048);
  if(executive){
   function panel(color,outline,title){const shape=new T.Shape();outline.forEach(([x,v],i)=>i?shape.lineTo(x,v):shape.moveTo(x,v));shape.closePath();const fabric=material(T,color).clone();fabric.side=T.DoubleSide;const o=mesh(T,body,new T.ShapeGeometry(shape),fabric,0,y,0);const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i),v=a.getY(i);a.setZ(i,-(.121+.007*Math.cos(u*9))*(1-.10*Math.abs(v)));}o.geometry.computeVertexNormals();o.name=title;return o;}
   panel(0xf0eeeb,[[-.062,.174],[.062,.174],[.041,.060],[0,-.074],[-.041,.060]],'White dress shirt');
   for(const side of [-1,1]){
    const lapel=[ [.073,.188],[.032,.143],[.057,.104],[.045,.074],[.065,.098],[.102,.122],[.092,.139] ].map(([x,v])=>[side*x,v]);
    const flap=panel(0x3d414c,lapel,'Notched suit lapel');flap.position.z=-.011;
   }
   const tie=panel(0x0e1015,[[0,.166],[.018,.152],[.012,.133],[.020,.025],[0,-.021],[-.020,.025],[-.012,.133],[-.018,.152]],'Black silk tie');tie.position.z=-.015;
   const button=oval(T,body,0x111317,0,y-.106,-.124,.008,.008,.004,0);button.name='Jacket button';
  }
  const legs=[];
  for(const s of [-1,1]){
   const collar=block(T,body,cloth,s*.046,y+.174,-.092,.035,.080,.016);
   collar.rotation.z=s*.38;collar.visible=!executive;
   const hip=[s*.093,y-.225,.015],root=group(T,body,...hip);legs.push(root);
   const local=(x,dy,z)=>[x-hip[0],dy-hip[1],z-hip[2]];
   const knee=seated?local(s*.097,.49,-.27):local(s*.096,.51,.011);
   const ankle=seated?local(s*.095,.109,-.30):local(s*.096,.102,.023);
   limb(T,root,trousers,[0,0,0],knee,.068,.086);oval(T,root,trousers,knee[0],knee[1],knee[2],.070,.061,.063,0);
   limb(T,root,trousers,knee,ankle,.048,.066);oval(T,root,shoe,ankle[0],.049-hip[1],ankle[2]-.039,.060,.045,.116);
  }
  const arms=[];
  for(const s of [-1,1]){
   const pivot=group(T,body,s*shoulder,y+.105,0);arms.push(pivot);
   const start=[0,0,0], elbow=seated?[s*.023,-.202,-.09]:[s*.04,-.226,-.022],wrist=seated?(executive?[-s*.13,-.195,-.265]:[-s*.075,-.145,-.294]):[s*.026,-.43,-.036];
   limb(T,pivot,cloth,start,elbow,.053,.067);oval(T,pivot,cloth,elbow[0],elbow[1],elbow[2],.05,.054,.052,0);
   limb(T,pivot,cloth,elbow,wrist,.032,.050);
   const hand=oval(T,pivot,skin,wrist[0],wrist[1]-(seated?0:.036),wrist[2]-(seated?.039:0),.043,.058,.032,1);
   if(seated)hand.rotation.x=-Math.PI/2;
  }
  const head=group(T,body,0,y+.354,-.017);
  // One continuous contour avoids layered cheek and jaw seams at close range.
  const face=new T.SphereGeometry(1,24,18),pts=face.attributes.position;
  for(let i=0;i<pts.count;i++){
   const height=pts.getY(i),t=Math.max(0,-height);
   pts.setXYZ(i,pts.getX(i)*(.104-(p.jaw??.017)*t)*(p.faceWidth??1),height*.139,pts.getZ(i)*(.101+.017*t)-.020*t);
  }
  face.computeVertexNormals();mesh(T,head,face,material(T,skin),0,.016,0);
  const darker=new T.Color(skin).multiplyScalar(.81).getHex();
  const lip=new T.Color(skin).multiplyScalar(.6).getHex();
  for(const s of [-1,1]){
   oval(T,head,skin,s*.101,.001,.004,.020,.031,.019);
   oval(T,head,darker,s*.111,.001,-.007,.008,.017,.008,0);
   oval(T,head,0xe9dfd6,s*.039,.022,-.091,.021,.010,.013);
   oval(T,head,p.iris??0x3a3028,s*.040,.021,-.102,.008,.009,.005,0);
   const brow=oval(T,head,hair,s*.040,.043,-.091,.023,.0047,.009,0);
   brow.rotation.z=s*.08;
  }
  oval(T,head,skin,0,-.006,-.096,.017,.037,.016);
  oval(T,head,skin,0,-.024,-.113,.019,.014,.014);
  oval(T,head,lip,0,-.058,-.099,.027,.005,.008);
  if(p.beard){
   // Shading beneath the chin instead of a hard, floating line across the mouth.
   oval(T,head,darker,0,-.075,-.045,.074,.035,.055);
  }
  const hairRig=group(T,head);hairRig.name='Hair: '+p.style;
  const cap=mesh(T,hairRig,new T.SphereGeometry(1,20,10,0,Math.PI*2,0,Math.PI*.49),material(T,hair),0,.052,.011);
  cap.scale.set(.113,.105,.113);
  const volume=(x,v,z,a,b,c,tilt=0)=>{const o=oval(T,hairRig,hair,x,v,z,a,b,c);o.rotation.z=tilt;return o;};
  if(p.style==='part') volume(-.026,.107,-.042,.084,.044,.069,.24);
  if(p.style==='side') volume(.032,.119,-.042,.074,.047,.077,-.29);
  if(p.style==='silver'){
   volume(-.024,.119,-.046,.081,.043,.064,.28);
   for(const side of [-1,1])oval(T,hairRig,0x7e797b,side*.100,.057,.024,.016,.038,.050);
  }
  if(p.style==='bun'){
   volume(0,.113,.112,.068,.076,.071);volume(.011,.060,.077,.099,.065,.064);
   volume(-.023,.103,-.035,.075,.027,.055,.25);
  }
  if(p.style==='bob'){
   for(const side of [-1,1])volume(side*.101,-.030,.031,.041,.100,.073,-side*.11);
   volume(0,-.024,.079,.111,.109,.043);
   volume(.039,.092,-.064,.059,.035,.045,-.30);
  }
  if(p.style==='waves'){
   for(const side of [-1,1])for(let i=0;i<4;i++)volume(side*(.096+.007*Math.sin(i*1.8)),-.023-i*.045,.033+i*.012,.046,.052,.067,side*(i%2?.4:-.4));
   volume(0,-.062,.084,.098,.139,.047);
   volume(-.035,.095,-.053,.075,.030,.053,.28);
  }
  if(p.style==='ponytail'){
   volume(-.029,.094,-.048,.083,.037,.061,.29);
   oval(T,hairRig,0x755735,.025,.063,.119,.034,.031,.023);
   volume(.067,-.062,.119,.045,.118,.045,.35);
   volume(.098,-.146,.106,.032,.070,.040,.28);
  }
  if(p.style==='braid'){
   volume(.021,.089,-.059,.085,.027,.056,-.28);
   for(let i=0;i<7;i++)volume(.107+(i%2)*.013,-.035-i*.033,.067-i*.012,.034-i*.0013,.033,.034,i%2?.63:-.63);
   oval(T,hairRig,0x8c7156,.123,-.251,-.001,.022,.009,.021);
  }
  if(p.style==='curls'||p.style==='coilPuff'){
   for(let i=0;i<10;i++){
    const angle=i*2*Math.PI/10;
    volume(Math.cos(angle)*.085,.102+.009*Math.sin(i*7),.008+Math.sin(angle)*.082,.046,.044,.044);
   }
   if(p.style==='coilPuff'){
    for(let i=0;i<7;i++){
     const a=i*2*Math.PI/7;
     volume(.057*Math.cos(a),.173+.037*Math.sin(a),.095+.026*Math.sin(i*4),.055,.062,.053);
    }
   }else volume(0,.134,.008,.071,.052,.083);
  }
  if(p.glasses){
   for(const s of [-1,1]){
    const ring=mesh(T,head,new T.TorusGeometry(.022,.0022,5,14),material(T,p.glassesFrame??0x342b2c),s*.037,.023,-.111);
    ring.scale.set(1.14,.78,1);
   }
   block(T,head,p.glassesFrame??0x342b2c,0,.024,-.111,.026,.004,.003);
  }
  const badgeCenter=executive?[.115,y+.049,-.120]:[.080,y+.004,-.120];
  if(!executive)for(const s of [-1,1])limb(T,body,0x244d49,[s*.035,y+.193,-.079],[badgeCenter[0],y+.036,-.131],.004,.004);
  block(T,body,0x2c5b56,badgeCenter[0],badgeCenter[1],-.129,.063,.084,.009);
  const badge=mesh(T,body,new T.PlaneGeometry(.055,.074),label(T,p.name,p.role,true),badgeCenter[0],badgeCenter[1],-.135);badge.rotation.y=Math.PI;badge.name='Chest ID: '+p.name;if(executive)badge.scale.set(.7,.7,1);
  let elapsed=(p.name.charCodeAt(0)%7)*.51,firstMovement=true,lastX=0,lastZ=0,pace=0;
  g.userData.update=dt=>{
   dt=Math.max(0,Math.min(.06,Number(dt)||0));elapsed+=dt;
   const speed=firstMovement||dt<.00001?0:Math.hypot(g.position.x-lastX,g.position.z-lastZ)/dt;
   firstMovement=false;lastX=g.position.x;lastZ=g.position.z;
   pace+=(Math.min(1,speed*.6)-pace)*Math.min(1,dt*7);
   body.position.y=Math.sin(elapsed*2.1)*.007;head.rotation.y=Math.sin(elapsed*.59)*.065;
   if(seated){for(let i=0;i<2;i++)arms[i].rotation.x=g.userData.meetingSpeaker&&i===1?-1.85+Math.sin(elapsed*3)*.08:Math.sin(elapsed*(executive?1.7:8+i)+i*.6)*(executive?.01:.025);}
   else{for(let i=0;i<2;i++){
    const swing=Math.sin(elapsed*11+i*Math.PI)*pace;
    arms[i].rotation.x=swing*.30;legs[i].rotation.x=-swing*.24;
   }}
  };
  return g;
 }
 function addDeskPlates(T,scene,{role='analyst',positions}={}){
  return (desks[role]||desks.analyst).map(([id,cx,cz])=>{
   const p=people[id],spot=positions?.[id]||{},x=spot.x??cx,z=spot.z??cz,y=spot.y??(role==='engineering'?.919:.914);
   const target=scene.userData.officePods?.seat(cx,cz);
   const top=target?scene.userData.officePods.transform(cx-.91,cz+.31,target):{x:x-.91,z:z+.31,facing:spot.facing??0};
   const plate=group(T,scene,top.x,y,top.z);plate.rotation.y=top.facing;plate.name='Desk nameplate: '+p.name;
   block(T,plate,0x745941,0,.012,0,.410,.024,.095);
   const panel=group(T,plate,0,.078,-.008);panel.rotation.x=-.23;
   block(T,panel,0x3f544c,0,0,0,.392,.134,.023);
   mesh(T,panel,new T.PlaneGeometry(.378,.121),label(T,p.name,p.role,false),0,0,.0121);
   return plate;
  });
 }
 function populateSpareSeats(T,scene,{role,pods}={}){
  const specs=role==='engineering'?[['sana',1,-4],['ajay',1,0]]:[['priya',1,-4],['rohit',5,0]];
  const actors=[];
  for(const [id,x,z] of specs){
   const desk=pods?.seat(x,z);
   const source=people[id],p=desk?pods.transform(x,z+1,desk):{x,z:z+1,facing:0};
   const actor=createActor(T,{name:source.name,role:source.role,seated:true});
   actor.position.set(p.x,0,p.z);actor.rotation.y=p.facing||0;
   actor.userData.avighnaCoworker={name:source.name,role:source.role};scene.add(actor);actors.push(actor);
  }
  return {actors,update(dt){for(const actor of actors)actor.userData.update?.(dt);}};
 }
 return {createActor,addDeskPlates,profile,populateSpareSeats};
})();
