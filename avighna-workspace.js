/* Public-facing mark and workstation preferences; no content or telemetry collected. */
window.AvighnaWorkspace=(()=>{
 const art='./avighna-engraving.webp';
 function engrave(T,scene,analyst){
  const img=new Image();
  img.onload=()=>{
   const c=document.createElement('canvas');c.width=img.naturalWidth+4;c.height=img.naturalHeight+4;
   const ctx=c.getContext('2d');ctx.drawImage(img,2,2);ctx.globalCompositeOperation='source-in';ctx.fillStyle='#e8e5e0';ctx.fillRect(0,0,c.width,c.height);
   ctx.globalCompositeOperation='source-over';
   const make=(opacity,source)=>{const map=new T.Texture(source);map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
    return new T.MeshBasicMaterial({map,opacity,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});};
   const monitorShade=make(.72,img),monitorEdge=make(.26,c);
   const monitorGeometry=new T.PlaneGeometry(.117,.117*c.height/c.width);
   // Original furniture artwork and two tonal layers, at smaller dimensions.
   const ratio=c.height/c.width;
   const deskGeometry=new T.PlaneGeometry(.194,.194*ratio),chairGeometry=new T.PlaneGeometry(.126,.126*ratio);
   const deskLine=make(.72,img),chairLine=make(.69,img),deskEdge=make(.20,c),chairEdge=make(.28,c);
   function add(name,geometry,material,x,y,z,rx=0,ry=0,order=5,mapped=true){
    const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0);
    mesh.renderOrder=order;mesh.name=name;scene.add(mesh);if(mapped)scene.userData.officePods?.adopt(mesh);
   }
   function deskMark(x,y,z,mapped=true){
    add('AVIGHNA desk relief',deskGeometry,deskEdge,x+.003,y,z+.005,-Math.PI/2,0,4,mapped);
    add('AVIGHNA desk outline',deskGeometry,deskLine,x,y,z,-Math.PI/2,0,5,mapped);
   }
   function chairMark(x,y,z,yaw=0,mapped=true){
    add('AVIGHNA chair relief',chairGeometry,chairEdge,x+.003,y-.004,z,0,yaw,4,mapped);
    add('AVIGHNA chair outline',chairGeometry,chairLine,x,y,z,0,yaw,5,mapped);
   }
   for(const z of [-4,0,4])for(const x of [-5,1,5]){
    deskMark(x+.80,analyst?.915:.920,z+.353);
    chairMark(x,.96,z+1.302);
    chairMark(x,.96,z+1.264,Math.PI);
    for(const dx of [-.55,.55]){
     add('AVIGHNA engraving',monitorGeometry,monitorEdge,x+dx+.003,1.276,z-.281,0,Math.PI,4);
     add('AVIGHNA engraving',monitorGeometry,monitorShade,x+dx,1.28,z-.281,0,Math.PI);
    }
   }
   for(const {x,z,facing} of scene.userData.officePods?.extra||[]){
    const d=facing?-1:1;
    deskMark(x+d*.47,.902,z+d*.30,false);
    chairMark(x,.94,z+d*1.179,facing,false);
    chairMark(x,.94,z+d*1.101,Math.PI+facing,false);
   }
  };
  img.src=art;
 }
 function arrange(){
  const surface=document.querySelector('#workstationHome,#devDesktop');
  if(!surface)return;
  const group=surface.querySelector('.desktop-apps,#devDesktopIcons');
  if(!group)return;
  const key='avighna-icon-layout-'+surface.id;
  let map={},drag=null,suppress=null;
  try{map=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
  const icons=()=>Array.from(group.querySelectorAll('button[data-launch],button[data-app]'));
  const id=icon=>icon.dataset.launch||icon.dataset.app;
  const origin=icon=>{const a=surface.getBoundingClientRect(),b=icon.getBoundingClientRect(),m=icon.style;
   return {x:b.left-a.left+surface.scrollLeft-(parseFloat(m.getPropertyValue('--brand-x'))||0),y:b.top-a.top+surface.scrollTop-(parseFloat(m.getPropertyValue('--brand-y'))||0)};};
  function area(icon){return {w:Math.max(0,surface.clientWidth-icon.offsetWidth-12),h:Math.max(0,Math.max(surface.clientHeight,group.offsetTop+group.offsetHeight)-icon.offsetHeight-12)};}
  function place(icon,x,y){const o=origin(icon);
   icon.style.setProperty('--brand-x',x-o.x+'px');icon.style.setProperty('--brand-y',y-o.y+'px');}
  function restore(){
   if(!surface.getClientRects().length)return;
   for(const icon of icons()){
    icon.classList.add('brand-app-icon');
    const q=map[id(icon)];if(q&&Number.isFinite(q.x)&&Number.isFinite(q.y)){const a=area(icon);place(icon,6+q.x*a.w,6+q.y*a.h);}
   }
  }
  const ro=new ResizeObserver(restore);ro.observe(surface);
  new MutationObserver(restore).observe(group,{childList:true});
  restore();
  function position(icon,x,y,save){
   const a=area(icon);x=Math.min(a.w+6,Math.max(6,x));y=Math.min(a.h+6,Math.max(6,y));place(icon,x,y);
   if(save){map[id(icon)]={x:Math.min(1,(x-6)/(a.w||1)),y:Math.min(1,(y-6)/(a.h||1))};try{localStorage.setItem(key,JSON.stringify(map));}catch{}}
  }
  group.addEventListener('pointerdown',e=>{
   const icon=e.target.closest('button[data-app],button[data-launch]');
   if(!icon||e.button!==0||e.isPrimary===false)return;
   const a=surface.getBoundingClientRect(),b=icon.getBoundingClientRect();
   drag={icon,ptr:e.pointerId,sx:e.clientX,sy:e.clientY,x:b.left-a.left+surface.scrollLeft,y:b.top-a.top+surface.scrollTop,active:false};
  });
  window.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.ptr)return;
   const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
   if(!drag.active&&Math.hypot(dx,dy)<9)return;
   if(!drag.active){drag.active=true;drag.icon.classList.add('brand-moving');drag.icon.setPointerCapture(e.pointerId);}
   e.preventDefault();position(drag.icon,drag.x+dx,drag.y+dy,false);
  },{passive:false});
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
   if(!drag||e.pointerId!==drag.ptr)return;
   if(drag.active){
    if(type==='pointerup'){position(drag.icon,drag.x+e.clientX-drag.sx,drag.y+e.clientY-drag.sy,true);suppress={icon:drag.icon,t:performance.now()};}
    else {const a=area(drag.icon);place(drag.icon,Math.max(0,Math.min(a.w+6,drag.x)),Math.max(0,Math.min(a.h+6,drag.y)));}
    drag.icon.classList.remove('brand-moving');
   }
   drag=null;
  });
  group.addEventListener('click',e=>{
   if(suppress&&performance.now()-suppress.t<400&&suppress.icon.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();suppress=null;}
  },true);
  group.addEventListener('keydown',e=>{
   const direction={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];
   const icon=e.target.closest('button[data-app],button[data-launch]');
   if(!e.altKey||!direction||!icon)return;
   e.preventDefault();e.stopPropagation();
   const a=surface.getBoundingClientRect(),b=icon.getBoundingClientRect();
   position(icon,b.left-a.left+surface.scrollLeft+direction[0],b.top-a.top+surface.scrollTop+direction[1],true);
  });
 }
 document.addEventListener('DOMContentLoaded',arrange);
 return {engrave};
})();
