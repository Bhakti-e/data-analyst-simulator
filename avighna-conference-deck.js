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
 return {list,open:(id,role)=>list(role).find(deck=>deck.id===id)||null};
})();
