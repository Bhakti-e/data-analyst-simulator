/* AVIGHNA workspace finish based on the owner's cubicle photograph. */
window.AvighnaOfficePhotoFinish=(()=>{
 function mount(T,scene,{role,design,pods}={}){
  if(scene.userData.avighnaPhotoFinish)return scene.userData.avighnaPhotoFinish;
  pods=pods||scene.userData.officePods;
  if(!pods?.stations?.length)return null;
  const office=new T.Group();office.name='Photograph finish • acoustic ceiling + fitted desks';(design||scene).add(office);
  const std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.79,...o});
  // Warm-white overheads, not a tinted overlay; blue carpeting stays blue.
  for(const light of scene.children){
   if(light.isHemisphereLight){light.color.setHex(0xffedda);light.intensity*=.87;light.groundColor.lerp(new T.Color(0x68584a),.40);}
   else if(light.isDirectionalLight){light.color.setHex(0xffe2c4);light.intensity*=.81;}
  }
  const wallCream=std(0xeee2d1,{emissive:0x594632,emissiveIntensity:.075});
  const warmWhite=std(0xf1e8db),edgeWhite=std(0xd5c6b5),drawerWhite=std(0xf4f2eb),shadow=std(0x9b9ea2),
        chairFrame=std(0x1f2731),seat=std(0x202833),steel=std(0x798589,{metalness:.38,roughness:.43});
  const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,10),wheel=new T.CylinderGeometry(1,1,1,8);
  const batches=new Map(),matrix=new T.Matrix4(),t=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
  function queue(label,g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   if(!batches.has(label))batches.set(label,{g,m,list:[]});
   q.setFromEuler(e.set(rx,ry,rz));matrix.compose(t.set(x,y,z),q,s.set(w,h,d));
   batches.get(label).list.push(matrix.clone());
  }
  const qb=(...a)=>queue(a[0],box,...a.slice(1));
  function texture(w,h,draw){
   const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
  }
  const paleGrain=texture(256,112,(c,w,h)=>{
   c.fillStyle='#e2cba9';c.fillRect(0,0,w,h);
   for(let j=0;j<89;j++){
    const y=(Math.sin(j*36.21)*1000%1+1)%1*h;c.strokeStyle=j%3?'#98754731':'#fff6e467';c.lineWidth=j%5?.58:1.25;
    c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.31,y+(j%7)*.77,w*.68,y-(j%11)*.6,w,y+2);c.stroke();
   }
  });
  const oak=std(0xffffff,{map:paleGrain});
  const fabricMap=texture(96,96,(c,w,h)=>{
   c.fillStyle='#202a35';c.fillRect(0,0,w,h);
   for(let i=0;i<96;i+=4){
    c.fillStyle='#3c4650';c.fillRect(i,0,1,h);c.fillRect(0,i, w,1);
    c.fillStyle='#1b222b';c.fillRect(i+2,0,1,h);c.fillRect(0,i+2,w,1);
   }
  });
  fabricMap.wrapS=fabricMap.wrapT=T.RepeatWrapping;fabricMap.repeat.set(2,2);
  const fabric=std(0xffffff,{map:fabricMap,side:T.DoubleSide,roughness:1});
  const panelTex=texture(128,128,(c,w,h)=>{
   c.fillStyle='#eae2d3';c.fillRect(0,0,w,h);
   c.fillStyle='#d5c9b7';c.fillRect(0,0,w,3);c.fillRect(0,0,3,h);
   c.fillStyle='#f3ead9';c.fillRect(3,3,w-3,1);c.fillRect(3,3,1,h-3);
   let seed=7;for(let i=0;i<240;i++){seed=(1664525*seed+1013904223)>>>0;c.fillStyle=i%2?'#d2cec129':'#b0afa021';c.fillRect(seed%w,(seed>>>8)%h,1,1);}
  });
  panelTex.wrapS=panelTex.wrapT=T.RepeatWrapping;panelTex.repeat.set(16,14);
  const ceiling=new T.Mesh(new T.PlaneGeometry(18.22,15.91),new T.MeshBasicMaterial({map:panelTex,toneMapped:false}));
  ceiling.position.set(.14,3.433,0);ceiling.rotation.x=Math.PI/2;ceiling.name='White suspended acoustic ceiling grid';office.add(ceiling);
  const luminous=new T.MeshBasicMaterial({color:0xecd4ae,toneMapped:false});
  for(let i=0;i<16;i++)for(let j=0;j<14;j++){
   if(i%4!==1||j%3!==1)continue;
   const x=-8.97+(i+.5)*18.22/16,z=-7.955+(j+.5)*15.91/14;
   qb('Recessed light trim',edgeWhite,x,3.415,z,1.05,.038,1.04);
   qb('Recessed luminous panel',luminous,x,3.391,z,.95,.019,.94);
  }
  const ochre=std(0xcaa752), softGold=std(0xe6c473), mutedSage=std(0x7e9a84);
  // Restrained acoustic boards behind the aisle, not extra furniture in the walk path.
  qb('Mustard acoustic panel',ochre,7.72,1.88,-7.745,1.18,1.04,.067);
  qb('Sage acoustic panel',mutedSage,7.72,2.51,-7.742,1.18,.16,.061);
  qb('Woven yellow accent',softGold,7.72,1.28,-7.74,1.18,.14,.059);
  const pinTexture=texture(512,350,(c,w,h)=>{
   c.fillStyle='#c3a161';c.fillRect(0,0,w,h);
   c.strokeStyle='#8f7448';c.lineWidth=17;c.strokeRect(8,8,w-16,h-16);
   for(const [x,y,color] of [[48,44,'#f2e7bf'],[228,46,'#dce5d6'],[113,181,'#f4d889'],[310,161,'#eee6d7']]){
    c.fillStyle=color;c.fillRect(x,y,123,99);c.fillStyle='#886a45';c.beginPath();c.arc(x+59,y+7,4.4,0,Math.PI*2);c.fill();
    c.fillStyle='#746650';for(let j=0;j<3;j++)c.fillRect(x+17,y+30+j*15,81-j*11,2);
   }
  });
  const board=new T.Mesh(new T.PlaneGeometry(.98,.66),new T.MeshBasicMaterial({map:pinTexture}));
  board.position.set(7.72,1.85,-7.704);board.name='Team ideas pinboard';office.add(board);
  let tops=0,oldChairs=0,glassBands=0;
  const original=[...scene.children,...(design?.children||[])];
  for(const o of original){
   if(!o.isMesh||!o.visible||o===ceiling)continue;
   const p=o.position,g=o.geometry?.parameters||{},w=(g.width||0)*o.scale.x,h=(g.height||0)*o.scale.y,d=(g.depth||0)*o.scale.z;
   if(h>3&&((w>17&&d<.34&&Math.abs(p.z)>7.8)||(d>14&&w<.34&&p.x<-8.7)))o.material=wallCream;
   if(p.y>3.20&&p.y<3.50&&p.x<8.65&&(w>.14||d>.14)){o.visible=false;continue;}
   if(o.name.includes('desk pod divider')||o.name.includes('divider, same pod')){
    o.material=o.name.includes('cap')?softGold:warmWhite;continue;
   }
   const at=o.userData.officeSeat;
   if(at&&!o.name.includes('AVIGHNA')&&!o.name.includes('Desk nameplate')){
    const sign=at.facing?-1:1,dx=(p.x-at.x)*sign,dz=(p.z-at.z)*sign;
    if(w>2.35&&w<2.55&&h<=.16&&d>1.07&&d<1.22&&p.y>.80&&p.y<.94){o.material=oak;tops++;}
    if(o.isInstancedMesh)continue;
    if((Math.abs(dx)<.45&&dz>.76&&dz<1.45&&p.y>.04&&p.y<1.10&&w<.72&&d<.75)){o.visible=false;oldChairs++;}
    if(w<.08&&h>.14&&h<.35&&d>.25&&d<.65&&p.y>.91&&p.y<1.15)o.material=warmWhite;
   }
   if(o.renderOrder===8&&o.material.transparent&&Math.abs(p.x-9.32)<.11&&d>.25&&h>2){
    const frost=new T.Mesh(new T.PlaneGeometry(d,.75),new T.MeshStandardMaterial({color:0xe4e9e3,roughness:1,
     opacity:.64,transparent:true,depthWrite:false,side:T.DoubleSide}));
    frost.position.set(p.x-.04,.77,p.z);frost.rotation.y=-Math.PI/2;frost.renderOrder=9;frost.name='Frosted lower section of walkway glazing';office.add(frost);glassBands++;
   }
  }
  function localProto(z0=.0){
   const outline=new T.Shape();outline.moveTo(-.23,0);outline.quadraticCurveTo(-.26,.21,-.239,.37);
   outline.quadraticCurveTo(-.217,.52,-.125,.53);outline.lineTo(.125,.53);
   outline.quadraticCurveTo(.217,.52,.239,.37);outline.quadraticCurveTo(.26,.21,.23,0);
   outline.quadraticCurveTo(0,-.03,-.23,0);
   if(z0){
    const inset=new T.Path();inset.moveTo(-.19,.034);inset.quadraticCurveTo(-.217,.21,-.198,.37);
    inset.quadraticCurveTo(-.18,.475,-.118,.483);inset.lineTo(.118,.483);
    inset.quadraticCurveTo(.18,.475,.198,.37);inset.quadraticCurveTo(.217,.21,.19,.034);inset.lineTo(-.19,.034);
    outline.holes.push(inset);
   }
   return outline;
  }
  const backGeo=new T.ExtrudeGeometry(localProto(1),{depth:.020,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:.006,bevelThickness:.006,curveSegments:6});
  const meshGeo=new T.ShapeGeometry(localProto(),6),pos=meshGeo.getAttribute('position'),uv=meshGeo.getAttribute('uv');
  for(let p=0;p<pos.count;p++)uv.setXY(p,(pos.getX(p)+.26)/.52,pos.getY(p)/.55);
  const sq=new T.Shape();sq.moveTo(-.24,-.19);sq.lineTo(.22,-.19);sq.quadraticCurveTo(.25,-.19,.25,-.14);
  sq.lineTo(.25,.15);sq.quadraticCurveTo(.25,.20,.20,.20);sq.lineTo(-.20,.20);sq.quadraticCurveTo(-.25,.20,-.25,.15);
  sq.lineTo(-.25,-.14);sq.quadraticCurveTo(-.25,-.19,-.24,-.19);
  const seatGeo=new T.ExtrudeGeometry(sq,{depth:.047,bevelEnabled:true,bevelThickness:.018,bevelSize:.014,bevelSegments:2,curveSegments:5});
  function buildChair(a){
   const d=Math.cos(a.facing),k=Math.sin(a.facing);
   const pos=(x,z)=>[a.x+x*d+z*k,a.z-x*k+z*d];
   const emit=(label,g,m,x,y,z,w,h,depth,rx=0,ry=0,rz=0)=>{
    const [xx,zz]=pos(x,z);queue(label,g,m,xx,y,zz,w,h,depth,rx,a.facing+ry,rz);
   };
   const meshAt=(name,geo,m,x,y,z)=>{
    const [xx,zz]=pos(x,z);const item=new T.Mesh(geo,m);item.position.set(xx,y,zz);item.rotation.y=a.facing;item.name=name;office.add(item);return item;
   };
   meshAt('Black curved mesh chair frame',backGeo,chairFrame,0,.515,1.272);
   meshAt('Charcoal woven chair back',meshGeo,fabric,0,.522,1.267);
   emit('Upholstered chair seats',seatGeo,seat,0,.465,1.035,1,1,1,-Math.PI/2);
   emit('Chair seat brackets',box,chairFrame,0,.434,1.08,.20,.078,.30);
   emit('Chair gas lifts',cyl,steel,0,.266,1.10,.047,.34,.047);
   for(const x of [-.255,.255]){
    emit('Chair arm supports',box,chairFrame,x,.540,1.09,.041,.17,.04);
    emit('Chair arms',box,chairFrame,x,.620,1.015,.061,.052,.29);
   }
   for(let i=0;i<5;i++){
    const theta=i*Math.PI*2/5,xx=Math.sin(theta),zz=Math.cos(theta);
    emit('Chair star bases',box,chairFrame,xx*.114,.107,1.10+zz*.114,.061,.048,.23,0,theta);
    emit('Office chair casters',wheel,chairFrame,xx*.237,.068,1.10+zz*.237,.038,.049,.038,Math.PI/2,theta);
   }
  }
  function fittedDrawer(a,i){
   const dir=a.facing?-1:1,xloc=i%2===0?.85:-.85,zloc=.055;
   const piece=(label,m,x,y,z,w,h,d)=>qb(label,m,a.x+x*dir,y,a.z+z*dir,w,h,d,0,a.facing);
   piece('Fitted white drawer pedestals',drawerWhite,xloc,.375,zloc,.42,.66,.61);
   piece('Toe gap',shadow,xloc,.08,zloc,.35,.08,.54);
   for(const y of [.225,.419,.609]){
    piece('Flush white drawer faces',drawerWhite,xloc,y,zloc+.316,.386,.181,.023);
    piece('Distinct recessed drawer handles',steel,xloc,y+.048,zloc+.332,.115,.022,.014);
   }
   for(const y of [.322,.516])piece('Narrow drawer gaps',shadow,xloc,y,zloc+.335,.372,.007,.007);
  }
  for(const [i,a] of pods.stations.entries()){buildChair(a);fittedDrawer(a,i);}
  for(const [name,{g,m,list}] of batches){
   const batch=new T.InstancedMesh(g,m,list.length);for(let i=0;i<list.length;i++)batch.setMatrixAt(i,list[i]);
   batch.name=name;batch.instanceMatrix.needsUpdate=true;batch.receiveShadow=true;office.add(batch);
  }
  const result={office,stats:{tops,oldChairs,glassBands,seats:pods.stations.length,luminousPanels:batches.get('Recessed luminous panel')?.list.length||0}};
  scene.userData.avighnaPhotoFinish=result;return result;
 }
 return {mount};
})();
