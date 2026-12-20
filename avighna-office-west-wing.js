/* Original AVIGHNA facilities wing. Runs inside the existing Three.js office. */
window.AvighnaOfficeWestWing=(()=>{
 const minX=-25.20, cafeWest=-22.92, landingWest=-25.48, west=-17.92, office=-9, spine=-11.84, north=-7.94, south=7.94, r=.21;
 const officeDoor=[1.44,2.81];
 function mount(T,{scene,design,camera,canvas,active=()=>true}={}){
  if(!scene)return null;
  const wing=new T.Group();wing.name='AVIGHNA • West wing';scene.add(wing);
  const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.82,...opts});
  const pine=mat(0xb09067),paint=mat(0xa8b79a),deep=mat(0x486a54),stone=mat(0xd9dfd0),frame=mat(0x344442),ivory=mat(0xeee5ce);
  const teal=mat(0x487e76),wood=mat(0xe2c69e),ceramic=mat(0xe8edeb),vinyl=mat(0x738788);
  const cafeTone=mat(0x638573),cafeWall=mat(0xc5d1bf),blueTone=mat(0x4e708a),blueWall=mat(0xbccbd4);
  const roseTone=mat(0x9d6775),roseWall=mat(0xdcc2c7),metal=mat(0xa9916e,{metalness:.42,roughness:.37});
  const light=new T.MeshBasicMaterial({color:0xece0cc});
  const solids=[],doors=[],targets=[],geos=new Map();
  function box(w,h,d,x,y,z,m,group=wing){
   const k=[w,h,d].join('/');if(!geos.has(k))geos.set(k,new T.BoxGeometry(w,h,d));
   const o=new T.Mesh(geos.get(k),m);o.position.set(x,y,z);o.receiveShadow=true;group.add(o);return o;
  }
  function solid(x0,x1,z0,z1){solids.push({x0,x1,z0,z1});}
  function alongX(x0,x1,z,m=paint,h=3.42){box(x1-x0,h,.13,(x0+x1)/2,h/2,z,m);solid(x0,x1,z-.065,z+.065);}
  function alongZ(x,z0,z1,m=paint,h=3.42){if(z1-z0<.02)return;box(.14,h,z1-z0,x,h/2,(z0+z1)/2,m);solid(x-.07,x+.07,z0,z1);}
  function texture(w,h,draw){
   const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
  }
  function sign(title,sub,x,y,z,turn,width=1.22,palette=['#294238','#d5e4ce']){
   const map=texture(540,152,(c,w,h)=>{
    c.fillStyle=palette[0];c.fillRect(0,0,w,h);
    c.fillStyle=palette[1];c.fillRect(19,20,5,111);
    c.textBaseline='middle';c.fillStyle='#fff7e5';c.font='bold 40px sans-serif';c.fillText(title,43,53,480);
    c.fillStyle='#dcdfce';c.font='24px sans-serif';c.fillText(sub,43,108,480);
   });
   const o=new T.Mesh(new T.PlaneGeometry(width,width*.28),new T.MeshBasicMaterial({map}));
   o.position.set(x,y,z);o.rotation.y=turn;wing.add(o);return o;
  }
  function ceiling(x,z,w,d){
   for(const i of [-1,1]){box(.09,.06,d,x+i*w/2,3.322,z,light);box(w,.06,.09,x,3.322,z+i*d/2,light);}
  }
  function fl(x0,x1,z0,z1,m,y=-.005){box(x1-x0,.081,z1-z0,(x0+x1)/2,y,(z0+z1)/2,m);}
  // Remove just the original west exterior wall; retain its other floor edges and fixtures.
  for(const o of scene.children){
   if(!o.isMesh||o.parent===wing)continue;
   const p=o.position,g=o.geometry?.parameters||{};
   if(Math.abs(p.x-office)<.15&&(g.width||0)*o.scale.x<.6&&(g.height||0)*o.scale.y>2.5&&(g.depth||0)*o.scale.z>10){o.visible=false;o.castShadow=false;}
  }
  alongZ(office,north,officeDoor[0],stone);alongZ(office,officeDoor[1],south,stone);
  // Main corridor, with continuous crossing at the floor seam.
  fl(west-.03,office+.09,north,south,vinyl,-.052);
  fl(spine-.05,office+.045,north,south,ivory);
  box(office-west,.14,south-north,(office+west)/2,3.56,0,stone);
  const cafeSouth=-.78,serviceDoor=[-4.82,-3.29],landingNorth=-5.53,landingSouth=-2.65;
  alongZ(west,cafeSouth,south);
  alongX(cafeWest,office,north);alongX(west,office,south);
  for(const z of [-6.5,-3.75,-1.0,1.76,4.48,6.98])ceiling(-10.47,z,1.16,1.35);
  // Baseboard ends against the jambs: the office crossing has no green strip or raised sill.
  for(const [lo,hi] of [[north+.08,officeDoor[0]-.074],[officeDoor[1]+.074,south-.08]]){
   box(.10,.16,hi-lo,office-.105,.119,(lo+hi)/2,deep);
  }
  // Keep architectural strips strictly on solid wall segments, never across an opening.
  for(const z of [-6.64,-2.0,.15,3.73,5.94,7.78])box(.115,2.8,.044,spine+.08,1.43,z,deep);
  function door(title,sub,x,lo,hi,dir=1,palette){
   const w=hi-lo,thickness=.082,gap=.024,bottom=.028,head=2.58,leafW=w-2*gap,leafH=head-bottom-.025;
   const pivot=new T.Group(),z0=lo+gap;pivot.position.set(x,0,z0);wing.add(pivot);
   const panel=box(thickness,leafH,leafW,0,bottom+leafH/2,leafW/2,pine,pivot);
   panel.name=title+' door leaf';
   const pullA=box(.108,.047,.139,.078,1.08,leafW-.18,metal,pivot),pullB=box(.108,.047,.139,-.078,1.08,leafW-.18,metal,pivot);
   for(const z of [lo-.036,hi+.036])box(.180,head+.092,.072,x,(head+.092)/2,z,frame);
   box(.180,.087,w+.144,x,head+.0435,(hi+lo)/2,frame);
   // Solid infill starts above the lintel; the full-height opening contains only the swing leaf.
   box(.14,3.42-head-.087,w+.144,x,(head+.087+3.42)/2,(hi+lo)/2,deep);
   if(x!==office)box(.26,.015,w,x,.036,(hi+lo)/2,metal);
   const label=sign(title,sub,x+.103,2.82,(hi+lo)/2,Math.PI/2,Math.max(w,1.18),palette);
   const item={kind:'door',title,lo,hi,z0,x,pivot,w:leafW,z:(hi+lo)/2,dir,goal:0,queue:false,meshes:[panel,pullA,pullB,label]};
   for(const m of item.meshes)m.userData.westAction=item;
   doors.push(item);targets.push(item);return item;
  }
  // Swing the main door toward its north edge on the office side; corridor doors swing into rooms.
  door('West Wing','Café  /  Amenities',office,...officeDoor,+1);
  sign('Office','Return to the work floor',office-.091,2.82,(officeDoor[0]+officeDoor[1])/2,-Math.PI/2,1.4);
  const cafeDoor=[-4.78,-3.33],menDoor=[4.42,5.55],womenDoor=[6.40,7.53];
  alongZ(spine,north,cafeDoor[0]);alongZ(spine,cafeDoor[1],menDoor[0]);alongZ(spine,menDoor[1],womenDoor[0]);alongZ(spine,womenDoor[1],south);
  door('Cafeteria','Break area',spine,...cafeDoor,-1,['#315747','#b4d1b1']);
  door('Men','Restroom',spine,...menDoor,-1,['#3b576c','#bbd5e8']);
  door('Women','Restroom',spine,...womenDoor,-1,['#724b58','#ebcad2']);
  // The café doubles in usable frontage without altering the office, WC and hallway footprints.
  alongX(cafeWest,spine,cafeSouth);
  alongZ(cafeWest,north,serviceDoor[0]);alongZ(cafeWest,serviceDoor[1],cafeSouth);
  const service=door('Service entrance','Café staff access',cafeWest,...serviceDoor,-1,['#344a48','#d5ddd6']);
  const outsideSign=sign('Staff entrance','Cafeteria delivery access',cafeWest-.104,2.82,service.z,-Math.PI/2,1.53);
  outsideSign.userData.westAction=service;service.meshes.push(outsideSign);
  const landingTile=mat(0x899a98),rail=mat(0x445350,{metalness:.44,roughness:.54});
  fl(landingWest,cafeWest+.04,landingNorth,landingSouth,landingTile,.003);
  for(const edgeZ of [landingNorth,landingSouth]){
   box(cafeWest-landingWest,.065,.062,(cafeWest+landingWest)/2,1.02,edgeZ,rail);
   for(const q of [landingWest+.045,landingWest+.80,cafeWest-.07])box(.075,1.08,.08,q,.55,edgeZ,rail);
  }
  box(.065,.065,landingSouth-landingNorth,landingWest,1.02,(landingNorth+landingSouth)/2,rail);
  for(const q of [landingNorth+.03,landingSouth-.03])box(.075,1.08,.08,landingWest,.55,q,rail);
  box(west-cafeWest,.14,cafeSouth-north,(west+cafeWest)/2,3.56,(cafeSouth+north)/2,stone);
  for(const z of [-6,-2.04])ceiling(-20.74,z,1.40,1.55);alongX(west,spine,3.94);
  alongX(west,spine,5.98);
  // Photo spot: bevel, smoked glass and soft light communicate a mirror panel without simulating reflection.
  const mirror=texture(512,640,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#4f696b');g.addColorStop(.35,'#acbfc1');g.addColorStop(.68,'#798e91');g.addColorStop(1,'#c5d2ca');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   c.strokeStyle='#e7f7ee66';c.lineWidth=7;c.strokeRect(6,6,w-12,h-12);
   c.strokeStyle='#f1ffe928';c.lineWidth=26;c.beginPath();c.moveTo(-70,h*.72);c.lineTo(w*.71,-55);c.stroke();
  });
  box(.11,2.36,2.12,spine+.086,1.52,2.10,frame);
  const lookingGlass=new T.Mesh(new T.PlaneGeometry(1.99,2.21),new T.MeshBasicMaterial({map:mirror}));
  lookingGlass.position.set(spine+.147,1.52,2.10);lookingGlass.rotation.y=Math.PI/2;lookingGlass.name='West wing • Mirror-style photo backdrop';wing.add(lookingGlass);
  box(.05,.045,1.94,spine+.174,2.65,2.10,light);
  sign('Photo corner','West wing',spine+.10,2.88,2.10,Math.PI/2,1.34);
  function cylinder(top,bottom,h,x,y,z,m){
   const o=new T.Mesh(new T.CylinderGeometry(top,bottom,h,14),m);o.position.set(x,y,z);wing.add(o);return o;
  }
  const foliage=[0x284c37,0x3a6347,0x527a50,0x6b915a].map(c=>mat(c,{side:T.DoubleSide,roughness:.56}));
  const twig=mat(0x577448),terracotta=mat(0xa47663),soil=mat(0x574738);
  const leaf=new T.BufferGeometry(),p=[],index=[];
  // A curved, pointed leaf with a raised midrib rather than an oval ball.
  for(let i=0;i<=10;i++){
   const u=i/10,w=.29*Math.pow(Math.sin(Math.PI*u),.90);
   for(const v of [-1,0,1])p.push(u,-.22*u*u+.082*(1-Math.abs(v))*Math.sin(Math.PI*u),w*v);
   if(i)for(let j=0;j<2;j++){const a=(i-1)*3+j,b=i*3+j;index.push(a,a+1,b,b,a+1,b+1);}
  }
  leaf.setAttribute('position',new T.Float32BufferAttribute(p,3));leaf.setIndex(index);leaf.computeVertexNormals();
  function stem(a,b,width,m=twig){
   const delta=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(width*.55,width,delta.length(),6),m);
   o.position.copy(a.clone().lerp(b,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());wing.add(o);return o;
  }
  function plant(x,z,size){
   cylinder(size*.68,size*.49,size*1.34,x,size*.67,z,terracotta);
   const rim=new T.Mesh(new T.TorusGeometry(size*.646,size*.046,6,18),terracotta);
   rim.position.set(x,size*1.31,z);rim.rotation.x=-Math.PI/2;wing.add(rim);
   cylinder(size*.59,size*.59,.021,x,size*1.331,z,soil);
   const root=new T.Vector3(x,size*1.31,z),tip=new T.Vector3(x+.11*size,size*3.94,z+.13*size);
   stem(root,tip,size*.086);
   for(let i=0;i<12;i++){
    const a=i*2.399+z*.85,u=i/11,height=size*(2.18+u*1.75),length=size*(.98+((i*7)%5)*.11);
    const origin=new T.Vector3(x+u*.09*size,height,z+u*.11*size);
    const b=new T.Vector3(x+Math.cos(a)*size*.43,height+size*(.22+.16*Math.sin(i*1.48)),z+Math.sin(a)*size*.43);
    stem(origin,b,size*.027);
    const m=new T.Mesh(leaf,foliage[i%4]);m.position.copy(b);m.rotation.order='YXZ';
    m.rotation.set((i%5-2)*.24,-a,.24-.28*Math.cos(i*1.09));m.scale.set(length,length,length*.84);wing.add(m);
   }
   solid(x-size*.66,x+size*.66,z-size*.66,z+size*.66);
  }
  plant(spine+.43,.73,.23);plant(spine+.43,3.46,.24);
  // Cafeteria: open circulation, rounded bistro tables, bar, trays and warm timber.
  fl(cafeWest,spine,north,-.82,wood);
  // Room palettes sit on the interior faces only, with a restrained colored base and pale upper wall.
  function zoneWalls(z0,z1,tone,pale){
   const mid=(z0+z1)/2,d=z1-z0;
   box(.023,2.14,d,west+.069,2.35,mid,pale);box(.024,1.20,d,west+.069,.665,mid,tone);
   box(spine-west-.22,2.14,.029,(west+spine)/2,2.35,z0+.073,pale);box(spine-west-.22,1.2,.029,(west+spine)/2,.665,z0+.073,tone);
   box(spine-west-.22,2.14,.029,(west+spine)/2,2.35,z1-.073,pale);box(spine-west-.22,1.2,.029,(west+spine)/2,.665,z1-.073,tone);
  }
  const floorTiles=(base,grout)=>mat(0xffffff,{map:texture(160,160,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h);c.strokeStyle=grout;c.lineWidth=2;
   for(let i=0;i<7;i++){c.beginPath();c.moveTo(i*w/6,0);c.lineTo(i*w/6,h);c.stroke();c.beginPath();c.moveTo(0,i*h/6);c.lineTo(w,i*h/6);c.stroke();}
  })});
  const blueTile=floorTiles('#c6d3d9','#9daeb4'),roseTile=floorTiles('#e5d2d4','#bba2a6');
  // Keep the exterior door opening clear even in the decorative wall layers.
  for(const [lo,hi] of [[north,serviceDoor[0]],[serviceDoor[1],cafeSouth]]){
   box(.023,2.14,hi-lo,cafeWest+.078,2.35,(lo+hi)/2,cafeWall);
   box(.024,1.20,hi-lo,cafeWest+.078,.665,(lo+hi)/2,cafeTone);
  }
  for(const z of [north+.073,cafeSouth-.073]){
   box(spine-cafeWest-.19,2.14,.029,(cafeWest+spine)/2,2.35,z,cafeWall);
   box(spine-cafeWest-.19,1.20,.029,(cafeWest+spine)/2,.665,z,cafeTone);
  }
  const darkCafe=mat(0x293c38),chromeCafe=mat(0x92a3a1,{metalness:.36,roughness:.35}),
        boothFabric=mat(0x647e71),cafeGlass=new T.MeshPhysicalMaterial({color:0xc9e2db,roughness:.12,opacity:.22,transparent:true,depthWrite:false,side:T.DoubleSide});
  // Large glazed daylight view expressed in the same in-game style as the office.
  const vista=texture(1024,480,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#b6d5dc');grad.addColorStop(.62,'#ecf2dc');grad.addColorStop(1,'#bacc99');c.fillStyle=grad;c.fillRect(0,0,w,h);
    for(let i=0;i<21;i++){const x=i*54,y=155+(i*37)%126;c.fillStyle=['#b0c3be','#9caead','#d2dbcd'][i%3];c.fillRect(x,y,28+i%3*12,370-y);for(let r=y+12;r<352;r+=16){c.fillStyle='#e0e9df';c.fillRect(x+5,r,12,3);}}
    for(let i=0;i<28;i++){const x=i*40,y=347+Math.sin(i*.84)*29;c.fillStyle=['#90ab7a','#779e70','#a2b989'][i%3];c.beginPath();c.ellipse(x,y,44,40+i%4*4,0,0,Math.PI*2);c.fill();}
    c.fillStyle='#aac38d';c.fillRect(0,400,w,80);c.fillStyle='#d9dab1';c.beginPath();c.moveTo(430,h);c.lineTo(646,392);c.lineTo(684,392);c.lineTo(538,h);c.fill();
  });
  // A wide picture window sits on the new north wall. Nothing overlays the outside door.
  const cafeWindow=new T.Mesh(new T.PlaneGeometry(6.92,2.39),new T.MeshBasicMaterial({map:vista}));
  cafeWindow.position.set(-18.90,1.98,north+.103);cafeWindow.name='Cafeteria picture window';wing.add(cafeWindow);
  for(let i=0;i<6;i++)box(.066,2.45,.12,-22.38+i*1.392,1.98,north+.142,darkCafe);
  for(const y of [.77,3.19])box(7.02,.059,.18,-18.9,y,north+.18,darkCafe);

  // Glass sneeze guard, steel food pans, timber facing and a free queue aisle.
  const buffetX=-16.32,buffetZ=-4.00,buffetW=.91,buffetD=3.60;
  box(buffetW,1.00,buffetD,buffetX,.544,buffetZ,cafeTone).name='Buffet base';
  box(buffetW+.09,.08,buffetD+.08,buffetX,1.085,buffetZ,darkCafe);
  box(.023,.85,buffetD-.07,buffetX+.466,.566,buffetZ,wood);
  for(let i=0;i<25;i++)box(.015,.85,.025,buffetX+.482,.566,buffetZ-1.66+i*.138,deep);
  solid(buffetX-.47,buffetX+.48,buffetZ-1.83,buffetZ+1.83);
  const frontGlass=box(.028,.40,buffetD-.12,buffetX+.42,1.345,buffetZ,cafeGlass);frontGlass.name='Glass buffet sneeze guard';
  frontGlass.renderOrder=8;
  box(.68,.026,buffetD-.11,buffetX+.075,1.558,buffetZ,cafeGlass).renderOrder=8;
  for(const zz of [buffetZ-1.72,buffetZ,buffetZ+1.72]){
   box(.038,.46,.048,buffetX+.405,1.331,zz,chromeCafe);box(.73,.033,.045,buffetX+.065,1.55,zz,chromeCafe);
  }
  const food=[0x6b954d,0xd7a95b,0x87704a,0xb86d48,0x6e8c52,0xb49b70];
  for(let i=0;i<6;i++){
   const zz=buffetZ-1.40+i*.555;
   box(.53,.060,.47,buffetX+.035,1.147,zz,chromeCafe).name='Buffet tray '+(i+1);
   box(.43,.025,.38,buffetX+.035,1.180,zz,mat(food[i]));
   for(let j=0;j<9;j++){
    const px=buffetX+.038+((j%3)-1)*.116+(i%2?.012:0),pz=zz+(Math.floor(j/3)-1)*.105;
    box(.060+(j%4)*.015,.027,.065+(j%2)*.018,px,1.198,pz,mat(food[(i+(j%5===0?1:0))%food.length]));
   }
  }
  sign('CAFETERIA','Lunch and coffee',buffetX-.13,2.66,buffetZ,Math.PI/2,1.65);
  // Photo two: upholstered booth plus an informal table with loose chairs.
  function cafeTable(x,z,w,d){
   const top=box(w,.083,d,x,.793,z,wood);top.name='Shared cafeteria table';
   for(const dx of [-1,1])for(const dz of [-1,1])box(.043,.73,.043,x+dx*(w/2-.08),.394,z+dz*(d/2-.08),darkCafe);
   for(const q of [-.38,.38]){cylinder(.16,.16,.024,x+q,.849,z,ceramic);cylinder(.052,.046,.106,x+q+.15,.906,z-.22,teal);}
   solid(x-w/2,x+w/2,z-d/2,z+d/2);
  }
  function booth(x,z,dir){
   const base=box(2.60,.47,.62,x,.253,z,wood);base.name='Cafeteria booth';
   box(2.53,.105,.60,x,.519,z,boothFabric);
   box(2.60,.63,.12,x,.88,z+dir*.30,wood);
   box(2.49,.51,.072,x,.845,z+dir*.223,boothFabric);
   solid(x-1.30,x+1.30,z-.32,z+.32);
  }
  function cafeChair(x,z,dir){
   box(.49,.069,.47,x,.476,z,teal);
   box(.49,.39,.076,x,.706,z+dir*.201,boothFabric);
   for(const dx of [-1,1])for(const dz of [-1,1])box(.035,.46,.035,x+dx*.18,.254,z+dz*.176,darkCafe);
   solid(x-.24,x+.24,z-.24,z+.24);
  }
  cafeTable(-13.47,-6.16,2.14,1.02);booth(-13.47,-7.20,-1);booth(-13.47,-5.18,1);
  cafeTable(-13.28,-1.99,2.18,.91);
  for(const x of [-13.75,-12.76]){cafeChair(x,-2.77,-1);cafeChair(x,-1.17,1);}
  cafeTable(-20.48,-6.12,2.12,1.02);booth(-20.48,-7.15,-1);booth(-20.48,-5.14,1);
  cafeTable(-19.94,-1.98,2.54,.87);
  for(const x of [-20.78,-19.96,-19.12]){cafeChair(x,-2.76,-1);cafeChair(x,-1.20,1);}
  const shadeGeo=new T.CylinderGeometry(.12,.28,.23,24),bulb=mat(0xfff6d5,{emissive:0xffdf9c,emissiveIntensity:.73});
  for(const [x,z] of [[-13.5,-6.22],[-13.30,-2.02],[-16.0,-2.88],[-16.0,-5.26],[-20.50,-6.12],[-20.0,-2.0]]){
   box(.022,.79,.022,x,2.96,z,darkCafe);
   const shade=new T.Mesh(shadeGeo,darkCafe);shade.position.set(x,2.47,z);shade.name='Café pendant';wing.add(shade);
   cylinder(.118,.128,.070,x,2.36,z,bulb);
  }
  plant(cafeWest+.59,-1.38,.29);plant(cafeWest+.59,-7.23,.27);plant(spine-.46,-.99,.20);
  const cafePeople=window.AvighnaCafeteriaPeople?.mount(T,{parent:wing,active,staff:{x:-17.19,z:-4.10,facing:-Math.PI/2},seats:[
    {x:-13.74,z:-7.16,facing:Math.PI},{x:-13.75,z:-2.77,facing:Math.PI},{x:-12.76,z:-1.17,facing:0}
  ]});
  // The cook enters from the service landing and never traverses the work floor.
  const cookRoute=[[-24.82,service.z],[-23.75,service.z],[-21.90,service.z],[-18.09,service.z],[-17.58,-4.69]];
  const cook=window.AvighnaOfficePeople?.createActor?.(T,{name:'Arun',role:'Café Cook',shirt:0xe6e7de,seated:false});
  let cookTarget=1,cookWait=0;
  if(cook){cook.name='Café Cook • service arrival';cook.position.set(cookRoute[0][0],.04,cookRoute[0][1]);cook.rotation.y=-Math.PI/2;wing.add(cook);}
  function updateCook(dt){
   if(!cook||!active())return;
   if(cookTarget===1&&camera?.position.x < spine+.25&&camera.position.z<cafeSouth)cookWait+=dt;
   if(cookWait>2.2&&cookTarget<cookRoute.length){
    const [x,z]=cookRoute[cookTarget],dx=x-cook.position.x,dz=z-cook.position.z,d=Math.hypot(dx,dz);
    if(cookTarget===2&&Math.abs(service.pivot.rotation.y)<1.34){if(!service.goal)use(service);}
    else if(d<.03){cookTarget++;if(cookTarget===cookRoute.length)cook.rotation.y=-Math.PI/2;}
    else{const step=Math.min(d,dt*1.20);cook.position.x+=step*dx/d;cook.position.z+=step*dz/d;cook.rotation.y=Math.atan2(-dx,-dz);}
   }
   cook.userData.update?.(dt);
  }
  // Two small private restrooms, each with sink, vanity mirror and its own cubicle.
  function restroom(z0,z1,palette){
   const z=(z0+z1)/2;
   fl(west,spine,z0,z1,palette.tile);
   zoneWalls(z0,z1,palette.tone,palette.pale);
   box(1.30,.77,.55,spine-1.46,.405,z0+.36,palette.tone);
   box(1.30,.079,.59,spine-1.46,.87,z0+.36,ivory);
   const sink=box(.55,.10,.35,spine-1.46,.92,z0+.36,ceramic);
   box(.055,.21,.055,spine-1.46,1.069,z0+.19,frame);box(.119,.042,.06,spine-1.46,1.16,z0+.235,frame);
   box(.86,.76,.042,spine-1.46,1.61,z0+.091,frame);
   const vanity=new T.Mesh(new T.PlaneGeometry(.80,.69),new T.MeshBasicMaterial({map:mirror}));
   vanity.position.set(spine-1.46,1.61,z0+.115);wing.add(vanity);
   solid(spine-2.11,spine-.81,z0+.06,z0+.65);
   const x=west+.81;
   box(.44,.69,.26,x,.36,z1-.20,ceramic);
   const bowl=new T.Mesh(new T.SphereGeometry(1,15,9),ceramic);bowl.scale.set(.27,.17,.37);bowl.position.set(x,.42,z1-.56);wing.add(bowl);
   const seat=new T.Mesh(new T.TorusGeometry(.18,.029,6,19),ceramic);seat.scale.set(1,1.44,1);seat.rotation.x=-Math.PI/2;seat.position.set(x,.548,z1-.57);wing.add(seat);
   box(.32,.31,.34,x,.172,z1-.61,ceramic);
   solid(x-.30,x+.30,z1-.96,z1-.06);
   box(.055,2.31,.61,west+1.52,1.18,z1-.33,frame);
   solid(west+1.47,west+1.56,z1-.65,z1-.02);
   ceiling((west+spine)/2,z,2.2,1.03);
  }
  restroom(3.98,5.91,{tone:blueTone,pale:blueWall,tile:blueTile});restroom(6.05,7.87,{tone:roseTone,pale:roseWall,tile:roseTile});
  const word=d=>d.queue?'Step clear to close door':(d.goal?'Close ':'Open ')+d.title+(d.title==='Men'||d.title==='Women'?' restroom':'')+' door';
  const busy=d=>!!camera&&Math.abs(camera.position.x-d.x)<.3&&camera.position.z>d.lo-.18&&camera.position.z<d.hi+.18;
  const use=d=>{
   if(d.goal&&busy(d)){d.queue=true;return false;}
   d.queue=false;d.goal=d.goal?0:d.dir*1.43;return true;
  };
  const nearest=()=>{
   if(!camera)return null;let best=null,dist=2.12;
   for(const d of targets){
    const p=camera.position,j=Math.hypot(p.x-d.x,p.z-d.z);
    if(j<dist){best=d;dist=j;}
   }
   return best;
  };
  let control;
  if(canvas&&camera&&typeof document!=='undefined'){
   control=document.createElement('button');control.type='button';control.className='av-office-west-control';control.hidden=true;
   Object.assign(control.style,{position:'fixed',left:'clamp(12px,2vw,32px)',top:'max(110px,23vh)',zIndex:'23',color:'#f5f7ed',background:'#264940',border:'1px solid #82ab93',borderRadius:'6px',padding:'8px 12px',font:'600 13px system-ui',minHeight:'44px',maxWidth:'70vw'});
   control.onclick=()=>{const d=nearest();if(active()&&d)use(d);};document.body.append(control);
   const ray=new T.Raycaster(),pointer=new T.Vector2(),meshes=targets.flatMap(d=>d.meshes);let start=null;
   const down=e=>{start={x:e.clientX,y:e.clientY,id:e.pointerId};};
   const up=e=>{
    const a=start;start=null;if(!active()||a?.id!==e.pointerId||Math.hypot(a.x-e.clientX,a.y-e.clientY)>9)return;
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(meshes,false).find(h=>h.distance<=2.85);
    const d=hit?.object.userData.westAction;if(d&&Math.hypot(camera.position.x-d.x,camera.position.z-d.z)<2.35)use(d);
   };
   canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);
   wing.userData.unbind=()=>{canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);control.remove();};
  }
  function clear(x,z){
   if(x>=office+.35)return true;
   if(x<minX||z<north+r+.10||z>south-r-.10)return false;
   if(x<cafeWest-.10 && (z<landingNorth+r||z>landingSouth-r))return false;
   if(x<west-.10&&z>cafeSouth-r)return false;
   if(solids.some(a=>x>a.x0-r&&x<a.x1+r&&z>a.z0-r&&z<a.z1+r))return false;
   for(const d of doors){
    const t=d.pivot.rotation.y,a=x-d.x,b=z-d.z0,s=Math.sin(t),c=Math.cos(t);
    const n=Math.max(0,Math.min(d.w,a*s+b*c));
    if(Math.hypot(a-n*s,b-n*c)<r+.036)return false;
   }
   return true;
  }
  function update(dt){
   const tick=Math.max(0,Math.min(.06,Number(dt)||0));
   cafePeople?.(tick);updateCook(tick);
   for(const d of doors){
    if(d.queue&&!busy(d)){d.queue=false;d.goal=0;}
    d.pivot.rotation.y+= (d.goal-d.pivot.rotation.y)*Math.min(1,tick*10);
   }
   if(control){
    const d=active()?nearest():null;
    control.hidden=!d;control.style.display=d?'block':'none';
    if(d&&control.textContent!==word(d))control.textContent=word(d);
   }
  }
  const fixtures=Object.freeze(doors.map(d=>Object.freeze({title:d.title,x:d.x,z:d.z,lo:d.lo,hi:d.hi,angle:()=>d.pivot.rotation.y})));
  return {clear,update,minX,wing,fixtures,cafePeople};
 }
 return {mount};
})();
