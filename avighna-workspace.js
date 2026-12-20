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
   // A short, open line drawing. The original surface shows between every stroke.
   function outline(color){
    const tile=document.createElement('canvas');tile.width=448;tile.height=490;
    const pen=tile.getContext('2d');pen.scale(2,2);pen.lineWidth=3.65;pen.lineCap='round';pen.lineJoin='round';pen.strokeStyle=color;
    const lines=new Path2D('M111 3l9 12c10 1 17 5 22 16l6 8 6-3 4 24c15-12 29-6 41 5l19 13-10 5c-1 20-10 34-24 41-3 9-2 18 2 27l-17-7-14-11c-3 9-7 16-13 22 M82 155c-6-6-10-13-13-22l-13 11-17 7c4-9 5-18 2-27-14-7-23-21-24-41L6 78l20-13c13-11 26-17 41-5l5-24 7 3 7-9c5-10 13-14 23-15 M73 68c14-18 28-19 39-16 11-3 25-2 39 16m-56-19c0-9 4-17 17-28 12 11 17 19 17 28 M74 86c12 2 18 9 21 19l1 20m53-39c-12 2-18 9-21 19l-1 20 M88 119c1 17-7 31-25 43 13 1 25-1 35-12m38-31c-1 17 7 31 25 43-13 1-25-1-35-12 M105 122c-1 17-6 26 1 44 9 23 29 28 49 19 14-6 23-7 30 1 6 6 4 16-2 19-7 5-14 1-18-4l-6 4c6 13 22 18 34 10 10-7 12-21 6-33-8-15-22-17-38-11-17 6-27 1-33-9-6-10-5-23-7-40 M74 186l17 19 3 18 18 18 18-18 3-18 13-11 M31 182c-2-11 0-14 4-14 4 0 4 7 5 13l1-21c0-4 7-4 8 0l1 20 2-17c1-4 7-3 7 1l1 21c11 4 12 16 7 26-4 15-21 21-32 11-8-7-8-21-4-40z M66 70C48 58 34 63 25 77c-6 11-4 25 3 34 7 10 17 13 29 11 M158 70c18-12 32-7 41 7 6 11 4 25-3 34-7 10-17 13-29 11 M103 73l9-7 9 7-9 10z');
    pen.stroke(lines);return tile;
   }
   const deskGeometry=new T.PlaneGeometry(.219,.239),chairGeometry=new T.PlaneGeometry(.097,.106);
   const deskLine=make(.79,outline('#634323')),chairLine=make(.82,outline('#60798b'));
   function add(name,geometry,material,x,y,z,rx=0,ry=0,order=5){
    const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0);
    mesh.renderOrder=order;mesh.name=name;scene.add(mesh);scene.userData.officePods?.adopt(mesh);
   }
   for(const z of [-4,0,4])for(const x of [-5,1,5]){
    add('AVIGHNA desk outline',deskGeometry,deskLine,x+.80,analyst?.913:.891,z+.38,-Math.PI/2);
    add('AVIGHNA chair outline',chairGeometry,chairLine,x,.96,z+1.326);
    add('AVIGHNA chair outline',chairGeometry,chairLine,x,.96,z+1.214,0,Math.PI);
    for(const dx of [-.55,.55]){
     add('AVIGHNA engraving',monitorGeometry,monitorEdge,x+dx+.003,1.276,z-.281,0,Math.PI,4);
     add('AVIGHNA engraving',monitorGeometry,monitorShade,x+dx,1.28,z-.281,0,Math.PI);
    }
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
