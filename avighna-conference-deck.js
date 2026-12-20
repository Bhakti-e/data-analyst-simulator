/* Read-only bridge from the existing in-game PowerPoint file APIs to the conference display.
   Does not read drafts, upload files, use real email, or mutate virtual storage. */
window.AvighnaConferenceDeck=(()=>{
 'use strict';
 const layouts=new Set(['summary','evidence','action']),folders=new Set(['Desktop','Documents','Downloads']);
 const text=(value,max)=>typeof value==='string'?value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').slice(0,max):'';
 function normalize(file,deck){
  if(!file||typeof file.id!=='string'||!file.id||file.id.length>120||!folders.has(file.folder)
     ||!Array.isArray(deck?.slides)||!deck.slides.length)return null;
  return {
   id:file.id,
   title:text(file.name,90).replace(/\.pptx$/i,'').trim()||text(deck.title,85).trim()||'Untitled presentation',
   folder:file.folder,
   slides:deck.slides.slice(0,20).map(slide=>({
    title:text(slide?.title,100),
    notes:text(slide?.body,1400),
    layout:layouts.has(slide?.layout)?slide.layout:'summary',
    evidence:text(slide?.evidence,160),
    action:text(slide?.action,160),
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
 const roomKey='avighna-conference-downloads-v1';
 function inbox(){
  const messages=window.AvighnaConferenceMailSource?.()||[];
  return messages.slice(0,20).map(m=>({id:text(m.id,110),sender:text(m.sender,90)||'You',subject:text(m.subject,120)||'(No subject)',body:text(m.body,1800),
   attachments:(m.attachments||[]).slice(0,12).flatMap((f,i)=>{
    const body=f.kind==='pptx'?f.deck:f.format==='pptx'&&typeof f.body==='string'&&f.body.length<=160000?parse(f.body):null;
    const id=text(m.id,85)+':'+i;
    const deck=body&&normalize({id,name:f.name,folder:'Downloads'},body);
    return deck?[deck]:[];
   })})).filter(m=>m.id);
 }
 function parse(value){try{return JSON.parse(value);}catch{return null;}}
 const memory=new Map();
 function downloaded(){
  try{
   const files=parse(localStorage.getItem(roomKey)||'[]');
   if(Array.isArray(files))for(const file of files){
    if(!file||typeof file.id!=='string'||typeof file.title!=='string'||!Array.isArray(file.slides))continue;
    const original=file.slides.map(s=>({...s,body:s?.notes}));
    const safe=normalize({id:file.id,name:file.title,folder:'Downloads'},{slides:original});
    if(safe&&!memory.has(safe.id))memory.set(safe.id,safe);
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
 return {list,inbox,download,downloaded,open:(id,role)=>list(role).find(deck=>deck.id===id)||null};
})();
