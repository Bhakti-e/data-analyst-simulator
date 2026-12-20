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
   const dark=[make(.72,img),make(.69,img),make(.72,img)],light=[make(.20,c),make(.28,c),make(.26,c)];
   const sizes=[.24,.165,.117],geo=sizes.map(w=>new T.PlaneGeometry(w,w*c.height/c.width));
   function mark(i,x,y,z,rx=0,ry=0){
    const a=new T.Mesh(geo[i],light[i]),b=new T.Mesh(geo[i],dark[i]);
    a.position.set(x+.003,y-(rx===0?.004:0),z+(rx!==0?.005:0));
    b.position.set(x,y,z);
    a.rotation.set(rx,ry,0);b.rotation.copy(a.rotation);
    a.renderOrder=4;b.renderOrder=5;
    for(const o of [a,b]){o.name='AVIGHNA engraving';scene.add(o);}
   }
   for(const z of [-4,0,4])for(const x of [-5,1,5]){
    mark(0,x+.80,analyst?.913:.891,z+.38,-Math.PI/2);
    mark(1,x,.96,z+1.326);mark(1,x,.96,z+1.214,0,Math.PI);
    for(const dx of [-.55,.55])mark(2,x+dx,1.28,z-.281,0,Math.PI);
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
