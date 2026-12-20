/* AVIGHNA communal seating. Independent of work pods, people, and doors. */
window.AvighnaOfficeLounge=(()=>{
 function mount(T,scene,{role,design,pods}={}){
  if(scene.userData.avighnaOfficeLounge)return scene.userData.avighnaOfficeLounge;
  const lodge=new T.Group();lodge.name='AVIGHNA shared lounge and quiet bench';(design||scene).add(lodge);
  const mats=new Map(),shapes=new Map(),solids=[];
  let ox=4.08,oz=-.4;
  function paint(name,color,roughness=.86){if(!mats.has(name))mats.set(name,new T.MeshStandardMaterial({color,roughness}));return mats.get(name);}
  const oat=paint('Oat',0xe1d5bd),saffron=paint('Muted ochre',0xad7e49),ochre=paint('Ochre edge',0x98704a),
   moss=paint('Sage green',0x72836a),softMoss=paint('Sage seat',0x879784),ash=paint('Pale oak',0xc59d70),
   legs=paint('Dark hardware',0x39423f,.56),sand=paint('Sand border',0xbaa98c),brick=paint('Quiet muted rust',0xa9725c),
   cream=paint('Cream planter',0xdfd6ca),earth=paint('Potting soil',0x52443c),leaf1=paint('Leaf light',0x638059),leaf2=paint('Leaf dark',0x425f48);
  function roundShape(w,h,d,r){
   const code=[w,h,d,r].join('/');if(shapes.has(code))return shapes.get(code);
   const box=new T.BoxGeometry(w,h,d,r?4:1,r?4:1,r?4:1);
   if(r){
    const p=box.getAttribute('position'),hx=w/2-r,hy=h/2-r,hz=d/2-r;
    for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.min(hx,Math.max(-hx,x)),b=Math.min(hy,Math.max(-hy,y)),c=Math.min(hz,Math.max(-hz,z));
     const u=x-a,v=y-b,q=z-c,k=r/(Math.hypot(u,v,q)||1);p.setXYZ(i,a+u*k,b+v*k,c+q*k);
    }
    box.computeVertexNormals();
   }
   shapes.set(code,box);return box;
  }
  function model(g,m,x,y,z,parent=lodge){
   const p=new T.Mesh(g,m);p.position.set(x+(parent===lodge?ox:0),y,z+(parent===lodge?oz:0));p.receiveShadow=true;parent.add(p);return p;
  }
  function box(w,h,d,x,y,z,m,parent=lodge,r=0){return model(roundShape(w,h,d,r),m,x,y,z,parent);}
  function disc(r0,r1,h,x,y,z,m,parent=lodge,n=24){
   const key=[r0,r1,h,n].join('/'),g=shapes.get(key)||new T.CylinderGeometry(r0,r1,h,n);shapes.set(key,g);return model(g,m,x,y,z,parent);
  }
  function blocker(x,z,w,d,yaw=0){solids.push(Object.freeze({x:x+ox,z:z+oz,w,d,yaw}));}
  function clear(x,z){
   const walkRadius=.20;
   return solids.every(s=>{
    const u=x-s.x,v=z-s.z,c=Math.cos(s.yaw),n=Math.sin(s.yaw);
    return Math.abs(u*c-v*n)>=s.w/2+walkRadius||Math.abs(u*n+v*c)>=s.d/2+walkRadius;
   });
  }
  function softSeat({x,z,w,d,yaw,cover,trim,slots=1}){
   const team=new T.Group();team.position.set(x+ox,0,z+oz);team.rotation.y=yaw;lodge.add(team);
   const seatZ=-.071,span=(w-.25)/slots;
   box(w-.095,.192,d-.095,0,.305,0,trim,team,.056);
   box(w-.042,.46,.158,0,.658,d*.40,cover,team,.063);
   for(let i=0;i<slots;i++){
    const a=(i-(slots-1)/2)*span;
    box(span-.015,.132,d-.205,a,.395,seatZ,cover,team,.057);
    const cushion=box(span-.058,.34,.104,a,.646,d*.302,cover,team,.047);cushion.rotation.x=-.11;
   }
   for(const s of [-1,1]){
    box(.138,.265,d-.08,s*(w/2-.08),.493,-.013,trim,team,.046);
    for(const t of [-1,1]){const leg=box(.048,.195,.053,s*(w/2-.145),.136,t*(d/2-.132),legs,team,.01);leg.rotation.z=s*.11;}
   }
   blocker(x,z,w,d,yaw);
   return {team,span};
  }
  function pillow(parent,x,z,w,m,yaw){
   const p=box(w,.267,.058,x,.583,z,m,parent,.027);p.rotation.z=yaw;p.rotation.x=-.20;
  }
  const seats=[];
  function register(name,x,z,yaw,w,d,count,span){
   for(let i=0;i<count;i++){
    const u=(i-(count-1)/2)*span,v=-.068,s=Math.sin(yaw),c=Math.cos(yaw);
    seats.push(Object.freeze({name:name+(count>1?' '+(i+1):''),x:x+ox+c*u+s*v,z:z+oz-s*u+c*v,y:0,facing:yaw}));
   }
  }
  function lampPlant(x,y,z,size){
   disc(size,size*.73,size*1.27,x,y+size*.63,z,cream,lodge,12);
   disc(size*.88,size*.88,.009,x,y+size*1.277,z,earth,lodge,14);
   const blade=new T.SphereGeometry(1,9,6),leaf=[];
   for(let i=0;i<6;i++){
    const a=i*2.40,k=.5+(i%3)*.21;
    const stem=box(size*.08,size*1.13,size*.08,x+Math.sin(a)*size*.34,y+size*1.77,z+Math.cos(a)*size*.34,leaf2,lodge);
    stem.rotation.z=-Math.sin(a)*.35;stem.rotation.x=Math.cos(a)*.35;
    const o=model(blade,i%2?leaf2:leaf1,x+Math.sin(a)*size*k,y+size*(2.12+i%3*.32),z+Math.cos(a)*size*k);
    o.scale.set(size*.34,size*.12,size*.61);o.rotation.y=a;o.rotation.x=-.43;leaf.push(o);
   }
   if(y<.05)blocker(x,z,size*2,size*2);
  }
  function carpet(x,z,w,d,c1,c2){
   const surface=document.createElement('canvas');surface.width=192;surface.height=128;const ctx=surface.getContext('2d');
   ctx.fillStyle=c1;ctx.fillRect(0,0,192,128);let seed=579;
   for(let i=0;i<1600;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ctx.fillStyle=i%3?'rgba(255,255,255,.13)':'rgba(10,8,8,.12)';ctx.fillRect(seed%192,(seed>>>12)%128,1.6,.49);}
   ctx.strokeStyle=c2;ctx.lineWidth=3;ctx.roundRect(4,4,184,120,8);ctx.stroke();
   const tex=new T.CanvasTexture(surface);tex.colorSpace=T.SRGBColorSpace;
   const profile=new T.MeshStandardMaterial({map:tex,color:0xffffff,roughness:1});
   const top=model(new T.PlaneGeometry(w,d),profile,x,.040,z);top.rotation.x=-Math.PI/2;top.name='Lounge woven rug';
  }
  carpet(2.70,-5.66,4.15,3.05,'#b4a88e','#d1c4a8');
  const sofa=softSeat({x:2.72,z:-6.84,w:2.48,d:.90,yaw:Math.PI,cover:saffron,trim:ochre,slots:3});
  sofa.team.name='Three-seat ochre collaboration sofa';
  pillow(sofa.team,-.785,.208,.33,oat,.10);pillow(sofa.team,.787,.218,.31,moss,-.10);
  register('Collaboration sofa',2.72,-6.84,Math.PI,2.48,.90,3,sofa.span);
  for(const [x,yaw] of [[1.40,-.52],[4.03,.52]]){
   const a=softSeat({x,z:-4.80,w:.87,d:.81,yaw,cover:softMoss,trim:moss});
   a.team.name='Sage collaboration armchair';register('Collaboration chair',x,-4.80,yaw,.87,.81,1,a.span);
  }
  const coffee=disc(.58,.55,.085,2.72,.455,-5.59,ash);coffee.name='Round oak collaboration table';
  disc(.073,.099,.37,2.72,.234,-5.59,legs);
  disc(.339,.356,.035,2.72,.061,-5.59,legs);
  blocker(2.72,-5.59,1.16,1.16);
  lampPlant(2.86,.50,-5.70,.12);lampPlant(4.69,0,-6.91,.235);
  box(.25,.025,.155,2.53,.510,-5.52,brick,lodge,.007).rotation.y=.17;
  box(.22,.011,.128,2.53,.527,-5.52,oat,lodge,.004).rotation.y=.17;

  ox=0;oz=0;
  carpet(-2.28,6.82,2.43,1.63,'#947d6d','#bd9f81');
  const quiet=softSeat({x:-2.36,z:7.09,w:1.70,d:.79,yaw:0,cover:brick,trim:ochre,slots:2});
  quiet.team.name='Quiet two-seat reading bench';pillow(quiet.team,-.55,.215,.29,oat,.17);
  register('Quiet bench',-2.36,7.09,0,1.70,.79,2,quiet.span);
  disc(.21,.20,.046,-1.20,.457,6.94,ash);disc(.034,.049,.405,-1.20,.23,6.94,legs);
  disc(.13,.16,.037,-1.20,.045,6.94,legs);blocker(-1.20,6.94,.43,.43);
  lampPlant(-3.44,0,7.16,.19);
  const result={group:lodge,clear,seats:Object.freeze(seats),solidBounds:Object.freeze(solids),areas:[
   {name:'Conference common area',minX:4.71,maxX:9.02,minZ:-7.71,maxZ:-4.41},
   {name:'Quiet seating',minX:-3.65,maxX:-.95,minZ:6.68,maxZ:7.49}
  ]};
  scene.userData.avighnaOfficeLounge=result;return result;
 }
 return {mount};
})();
