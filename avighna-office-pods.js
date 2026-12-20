/* Preserve the existing workstation objects while arranging real facing four-seat pods. */
window.AvighnaOfficePods=(()=>{
 const stations=[
  [-5,-4,-5.55,-3.90,Math.PI,'north'],
  [1,-4,-2.96,-3.90,Math.PI,'north'],
  [-5,0,-5.55,-2.72,0,'north'],
  [1,0,-2.96,-2.72,0,'north'],
  [5,-4,.58,1.18,Math.PI,'south'],
  [5,0,3.17,1.18,Math.PI,'south'],
  [1,4,.58,2.36,0,'south'],
  [5,4,3.17,2.36,0,'south'],
  [-5,4,-5.55,4.90,0,'touchdown']
 ].map(([oldX,oldZ,x,z,facing,pod])=>Object.freeze({oldX,oldZ,x,z,facing,pod}));
 const pick=(x,z)=>stations.reduce((a,b)=>((x-b.oldX)**2+(z-b.oldZ)**2<(x-a.oldX)**2+(z-a.oldZ)**2?b:a),stations[0]);
 const seat=(x,z)=>stations.find(s=>Math.abs(s.oldX-x)<.01&&Math.abs(s.oldZ-z)<.01)||null;
 function transform(x,z,target=pick(x,z)){
  const u=x-target.oldX,v=z-target.oldZ,c=Math.cos(target.facing),s=Math.sin(target.facing);
  return {x:target.x+u*c+v*s,z:target.z-u*s+v*c,facing:target.facing};
 }
 function build(T,scene,{role,design}={}){
  if(scene.userData.officePods)return scene.userData.officePods;
  const moved=new WeakSet(),axis=new T.Vector3(0,1,0),shift=new T.Quaternion();
  const unit=new T.BoxGeometry(1,1,1);
  const officeRoot=new T.Group();officeRoot.name='Paired workstation pods';(design||scene).add(officeRoot);
  const ivory=new T.MeshStandardMaterial({color:0xeaddcc,roughness:.83});
  const top=new T.MeshStandardMaterial({color:0xc4ad93,roughness:.65});
  const base=new T.MeshStandardMaterial({color:0x8c9b9a,roughness:.78});
  function fixture(name,w,h,d,x,y,z,m){
   const mesh=new T.Mesh(unit,m);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.name=name;
   mesh.receiveShadow=true;officeRoot.add(mesh);return mesh;
  }
  const adopt=(mesh,target)=>{
   if(!mesh||moved.has(mesh))return mesh;
   target=target||pick(mesh.position.x,mesh.position.z);
   const next=transform(mesh.position.x,mesh.position.z,target);
   mesh.position.x=next.x;mesh.position.z=next.z;
   if(target.facing){shift.setFromAxisAngle(axis,target.facing);mesh.quaternion.premultiply(shift);}
   moved.add(mesh);mesh.userData.officeSeat=target;
   return mesh;
  };
  const classify=(o)=>{
   if(!o?.isMesh||o===officeRoot||!o.visible||moved.has(o))return null;
   let ref=o.position;
   if(o.isInstancedMesh){
    // Analyst uses one instanced keyboard per desk, with keys in world-relative coordinates.
    if(o.count!==44)return null;
    const m=new T.Matrix4();o.getMatrixAt(0,m);ref=new T.Vector3().setFromMatrixPosition(m);
    if(ref.y<.87||ref.y>1.01)return null;
   }
   const q=pick(ref.x,ref.z),dx=ref.x-q.oldX,dz=ref.z-q.oldZ;
   if(Math.abs(dx)>1.27||dz<-.591||dz>1.61||ref.y<.042||ref.y>1.53)return null;
   const data=o.geometry?.parameters||{};
   const w=(data.width||0)*o.scale.x,h=(data.height||0)*o.scale.y,d=(data.depth||0)*o.scale.z;
   if(w>2.57||d>1.62||h>1.49)return null;
   // Ignore room art and person meshes; staff are placed at mapped anchors by the people module.
   if(o.userData.coworker||o.name.startsWith('Conference')||o.name.startsWith('Desk nameplate:'))return null;
   // Suppress duplicate old rear panels inside the central pod spine.
   if(q.pod!=='touchdown'&&w>2.19&&d>=.04&&d<.10&&dz<-.42&&ref.y>.98){o.visible=false;return null;}
   return q;
  };
  const contributions=Object.fromEntries(stations.map(s=>[[s.oldX,s.oldZ].join(':'),0]));
  for(const list of [scene.children,design?.children||[]])for(const o of [...list]){
   const target=classify(o);if(target){adopt(o,target);contributions[[target.oldX,target.oldZ].join(':')]++;}
  }
  for(const name of ['north','south']){
   const s=stations.filter(a=>a.pod===name);
   const left=s[0].x,right=s[1].x,mid=(s[0].z+s[2].z)/2,xmid=(left+right)/2;
   const stationTop=role==='engineering'?.89:.913;
   const bar=stationTop+.137;
   fixture('Continuous low desk pod divider',5.02,.28,.078,xmid,bar,mid,ivory);
   fixture('Pale wood cap on desk pod divider',5.055,.024,.09,xmid,bar+.151,mid,top);
   fixture('Low side-to-side divider, same pod',.072,.23,2.26,xmid,stationTop+.111,mid,ivory);
   fixture('Desktop cable raceway below central panel',4.85,.07,.12,xmid,stationTop-.12,mid,base);
  }
  // Keep additional four-seat pods in empty bays, away from the door approaches.
  const extraPods=[{x:2.54,z:-5.655},{x:-4.46,z:1.88}];
  const extra=extraPods.flatMap(({x,z})=>[-1.06,1.06].flatMap(dx=>[
   {x:x+dx,z:z-.545,facing:Math.PI},{x:x+dx,z:z+.545,facing:0}
  ]));
  const wood=new T.MeshStandardMaterial({color:0xe3c4a1,roughness:.73});
  const metal=new T.MeshStandardMaterial({color:0xcbd1d0,roughness:.83});
  const dark=new T.MeshStandardMaterial({color:0x263b4d,roughness:.87});
  const bez=new T.MeshStandardMaterial({color:0x28333a,roughness:.59});
  const panel=document.createElement('canvas');panel.width=180;panel.height=110;
  const ctx=panel.getContext('2d');ctx.fillStyle='#283744';ctx.fillRect(0,0,180,110);
  ctx.fillStyle='#3b5466';ctx.fillRect(0,0,180,13);ctx.fillStyle='#dfebee';ctx.font='9px system-ui';
  ctx.fillText(role==='engineering'?'Project workspace':'Dataset workspace',8,10);
  for(let i=0;i<6;i++){ctx.fillStyle=['#81c7c4','#cbd8e2','#ddba7e'][i%3];ctx.fillRect(14,23+i*11,[64,98,82,56,104,75][i],3);}
  const tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace;
  const screen=new T.MeshBasicMaterial({map:tex});
  const face=(name,w,h,d,x,y,z,m,s)=>fixture(name,w,h,d,x,y,s.z+z*(s.facing?-1:1),m);
  for(const s of extra){
   face('Additional workstation · pale oak top',2.10,.08,1.02,s.x,.86,0,wood,s);
   for(const x of [s.x-.99,s.x+.99])face('Workstation support',.052,.82,.81,x,.41,0,metal,s);
   face('Monitor mount',.055,.20,.066,s.x,.99,-.28,bez,s);
   face('Monitor bezel',.58,.337,.046,s.x,1.194,-.31,bez,s);
   face('Project monitor',.544,.303,.008,s.x,1.194,-.282,screen,s);
   face('Keyboard',.36,.021,.13,s.x,.912,.01,bez,s);
   face('Mouse',.063,.029,.091,s.x+.27,.914,.013,bez,s);
   face('Swivel chair seat',.51,.083,.48,s.x,.443,.91,dark,s);
   face('Swivel chair back',.52,.486,.07,s.x,.73,1.14,dark,s);
   face('Swivel chair post',.08,.36,.08,s.x,.225,.91,bez,s);
   face('Swivel chair base',.505,.045,.32,s.x,.065,.91,bez,s);
  }
  for(const {x,z} of extraPods){
   fixture('Additional workstation low central divider',4.23,.24,.07,x,1.018,z,ivory);
   fixture('Additional workstation low side divider',.046,.244,2.10,x,1.018,z,ivory);
  }
  function clear(x,z){
   if(extra.some(s=>{const dz=(z-s.z)*(s.facing?-1:1);return Math.abs(x-s.x)<1.24&&Math.abs(z-s.z)<.68||Math.abs(x-s.x)<.41&&dz>.64&&dz<1.34;}))return false;
   return !stations.some(s=>{
    const localZ=(z-s.z)*(s.facing?-1:1);
    if(Math.abs(x-s.x)<1.39&&localZ>-.72&&localZ<.74)return true;
    return Math.abs(x-s.x)<.36&&localZ>.78&&localZ<1.5;
   });
  }
  const api={stations,extra,seat,transform,adopt,clear,contributions,deskAnchors:stations.map(s=>({x:s.x,z:s.z,facing:s.facing}))};
  scene.userData.officePods=api;
  return api;
 }
 return {build,stations,seat,transform};
})();
