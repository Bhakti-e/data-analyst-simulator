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
  function clear(x,z){
   return !stations.some(s=>{
    const localZ=(z-s.z)*(s.facing?-1:1);
    if(Math.abs(x-s.x)<1.39&&localZ>-.72&&localZ<.74)return true;
    return Math.abs(x-s.x)<.36&&localZ>.78&&localZ<1.5;
   });
  }
  const api={stations,seat,transform,adopt,clear,contributions,deskAnchors:stations.map(s=>({x:s.x,z:s.z,facing:s.facing}))};
  scene.userData.officePods=api;
  return api;
 }
 return {build,stations,seat,transform};
})();
