/* Read-only bridge from the existing in-game PowerPoint file APIs to the conference display.
   Does not read drafts, upload files or use real email. Room downloads and inbox deletions are local only. */
window.AvighnaConferenceDeck=(()=>{
 'use strict';
 const layouts=new Set(['summary','evidence','action','blank']),folders=new Set(['Desktop','Documents','Downloads']);
 const text=(value,max)=>typeof value==='string'?value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').slice(0,max):'';
 const color=(s,f)=>/^#[0-9a-f]{6}$/i.test(s||'')?s:f;
 const num=(n,d,min,max)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):d;
 function safeStyle(s,title=false){if(!s||typeof s!=='object')return null;return {font:['Aptos','Arial','Calibri','Times New Roman','Georgia','Verdana'].includes(s.font)?s.font:'Aptos',size:num(s.size,title?36:20,8,72),color:color(s.color,'#242424'),bold:!!s.bold,italic:!!s.italic,underline:!!s.underline,strike:!!s.strike,align:['left','center','right','justify'].includes(s.align)?s.align:'left',lineHeight:['1','1.2','1.5','2'].includes(s.lineHeight)?s.lineHeight:'1.2',indent:num(s.indent,0,0,4)};}
 function safeShape(o){return {type:['rect','ellipse','triangle','text','line','table','picture','ink'].includes(o?.type)?o.type:'rect',label:text(o?.label,500),x:num(o?.x,10,0,92),y:num(o?.y,45,0,95),w:o?.type==='ink'?100:num(o?.w,25,8,60),h:o?.type==='ink'?100:num(o?.h,17,5,60),fill:color(o?.fill,'#d9e7f5'),outline:color(o?.outline,'#4979a8'),shadow:!!o?.shadow,src:typeof o?.src==='string'&&o.src.length<=18000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(o.src)?o.src:'',points:Array.isArray(o?.points)?o.points.slice(0,180).map(p=>[num(p?.[0],0,0,100),num(p?.[1],0,0,100)]):[]};}
 function normalize(file,deck){
  if(!file||typeof file.id!=='string'||!file.id||file.id.length>120||!folders.has(file.folder)
     ||!Array.isArray(deck?.slides)||!deck.slides.length)return null;
  return {
   id:file.id,
   title:text(file.name,90).replace(/\.pptx$/i,'').trim()||text(deck.title,85).trim()||'Untitled presentation',
   folder:file.folder,slideSize:deck.slideSize==='standard'?'standard':'wide',
   slides:deck.slides.slice(0,20).map(slide=>({
    title:text(slide?.title,100),
    notes:text(slide?.body,1400),
    layout:layouts.has(slide?.layout)?slide.layout:'summary',
    evidence:text(slide?.evidence,160),
    action:text(slide?.action,160),titleStyle:safeStyle(slide?.titleStyle,true),bodyStyle:safeStyle(slide?.bodyStyle),background:color(slide?.background,''),footer:text(slide?.footer,150),showDate:!!slide?.showDate,showNumber:!!slide?.showNumber,hidden:!!slide?.hidden,shapes:Array.isArray(slide?.shapes)?slide.shapes.slice(0,12).map(safeShape):[],
   }))
  };
 }
 function list(role){
  const analyst=window.AvighnaAnalystSlides,engineering=window.AvighnaWritingApps;
  try{
   const useEngineering=role==='engineering'||role==='full-stack'||(!analyst&&role==null);
   const files=useEngineering?engineering?.presentationFiles?.():analyst?.mailFiles?.();
   if(!Array.isArray(files))return [];
   const decks=[];
   for(const file of files.slice(0,120)){
    if(useEngineering){
     if(file?.kind!=='presentation'||file?.format!=='pptx'||file.recycled||typeof file.body!=='string'||file.body.length>50000)continue;
     try{const normalized=normalize(file,JSON.parse(file.body));if(normalized)decks.push(normalized);}catch{/* Ignore malformed file record. */}
    }else{
     if(file?.kind!=='pptx'||file.trashed)continue;
     const normalized=normalize(file,file.deck);if(normalized)decks.push(normalized);
    }
   }
   return decks;
  }catch{return [];}
 }
 // Room Downloads are separate from the workstation's File Explorer.
 const roomKey='avighna-conference-downloads-v1',deletedKey='avighna-conference-inbox-deleted-v1';
 const deleted=new Set();
 try{const stored=parse(localStorage.getItem(deletedKey)||'[]');if(Array.isArray(stored))stored.forEach(id=>deleted.add(id));}catch{}
 function rawInbox(){
  const messages=window.AvighnaConferenceMailSource?.()||[];
  return messages.slice(0,20).map(m=>({id:text(m.id,110),sender:text(m.sender,90)||'You',subject:text(m.subject,120)||'(No subject)',body:text(m.body,1800),
   attachments:(m.attachments||[]).slice(0,12).flatMap((f,i)=>{
    const body=f.kind==='pptx'?f.deck:f.format==='pptx'&&typeof f.body==='string'&&f.body.length<=160000?parse(f.body):null;
    const id=text(m.id,85)+':'+i;
    const deck=body&&normalize({id,name:f.name,folder:'Downloads'},body);
    return deck?[{...deck,assignment:text(m.assignment,110)}]:[];
   })})).filter(m=>m.id);
 }
 const signature=m=>JSON.stringify([m.subject,m.body,m.sender,m.attachments.map(a=>[a.title,a.slides])]);
 function inbox(){const seen=new Set();return rawInbox().filter(m=>{if(deleted.has(m.id)||!m.attachments.length)return false;const k=signature(m);if(seen.has(k))return false;seen.add(k);return true;});}
 function saveDeleted(){try{localStorage.setItem(deletedKey,JSON.stringify([...deleted]));return true;}catch{return false;}}
 function deleteMessage(id){const raw=rawInbox(),target=raw.find(m=>m.id===id);if(!target)return false;const key=signature(target);raw.filter(m=>m.id===id||signature(m)===key).forEach(m=>deleted.add(m.id));saveDeleted();return true;}
 function clearInbox(){const count=inbox().length;rawInbox().forEach(m=>deleted.add(m.id));saveDeleted();return count;}
 function parse(value){try{return JSON.parse(value);}catch{return null;}}
 const memory=new Map();
 function downloaded(){
  try{
   const files=parse(localStorage.getItem(roomKey)||'[]');
   if(Array.isArray(files))for(const file of files){
    if(!file||typeof file.id!=='string'||typeof file.title!=='string'||!Array.isArray(file.slides))continue;
    const original=file.slides.map(s=>({...s,body:s?.notes}));
    const safe=normalize({id:file.id,name:file.title,folder:'Downloads'},{slides:original,slideSize:file.slideSize});
    if(safe&&!memory.has(safe.id))memory.set(safe.id,{...safe,assignment:text(file.assignment,110)});
   }
  }catch{/* Storage may be unavailable in private mode. */}
  return [...memory.values()].slice(0,10);
 }
 function download(id){
  const attached=inbox().flatMap(m=>m.attachments).find(a=>a.id===id);
  if(!attached)return {saved:false,persistent:false};
  downloaded();
  if(!memory.has(id)&&memory.size>=10)memory.delete(memory.keys().next().value);
  memory.set(id,attached);
  try{localStorage.setItem(roomKey,JSON.stringify([...memory.values()]));return {saved:true,persistent:true};}
  catch{return {saved:true,persistent:false};}
 }
 return {list,inbox,deleteMessage,clearInbox,download,downloaded,open:(id,role)=>list(role).find(deck=>deck.id===id)||null};
})();
