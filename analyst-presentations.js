/* Local PowerPoint simulation. Documents stay virtual unless the player explicitly downloads a copy. */
window.AvighnaAnalystSlides=(()=>{
 const $=id=>document.getElementById(id), app=$('app-slides');
 if(!app)return;
 const folders=['Desktop','Documents','Downloads'], key='avighna-da-powerpoint-v1', layouts={summary:'Executive summary',evidence:'Evidence board',action:'Decision brief'};
 const actionNames={verify:'Verify duplicate IDs before correcting the report',publish:'Publish the monthly report unchanged',delete:'Delete matching rows from the source ledger'};
 const canvas=$('slidePreview'), title=$('slideTitle'), text=$('slideNotes'), action=$('slideAction'), layout=$('slideLayout'), dialog=$('dapBackstage'), form=$('dapSaveForm');
 const el=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e;};
 const button=(txt,fn)=>{const e=el('button',txt);e.type='button';e.onclick=fn;return e;};
 const copy=v=>JSON.parse(JSON.stringify(v));
 const nodeText=(v,max)=>String(v??'').slice(0,max);
 const safeLayout=v=>Object.hasOwn(layouts,v)?v:'summary';
 const makeSlide=()=>({title:'',body:'',layout:'summary'});
 const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36);
 function auditNative(){
  const a=window.DaAuditState.get();let preset='summary';
  try{preset=safeLayout(localStorage.getItem('avighna-analyst-slide-template-v1'));}catch{}
  return {audit:true,title:nodeText(a.title,100),body:nodeText(a.body,1400),layout:preset,actionCode:Object.hasOwn(actionNames,a.actionCode)?a.actionCode:''};
 }
 function safeSlide(s,allowAudit){
   return {title:nodeText(s?.title,100),body:nodeText(s?.body,1400),layout:safeLayout(s?.layout),evidence:nodeText(s?.evidence,160),action:nodeText(s?.action,160),...(allowAudit&&s?.audit?{audit:true,actionCode:Object.hasOwn(actionNames,s.actionCode)?s.actionCode:''}:{})};
 }
 function safeDeck(d,allowAudit=false){
  return {title:nodeText(d?.title,85)||'Untitled presentation',slides:Array.isArray(d?.slides)&&d.slides.length?d.slides.slice(0,20).map(s=>safeSlide(s,allowAudit)):[makeSlide()]};
 }
 const initial=()=>({title:'Analyst briefing',slides:[auditNative()]});
 let fileList=[],drafts={},session='audit',deck=initial(),index=0,showing=0;
 try{
  const found=JSON.parse(localStorage.getItem(key)||'{}');
  if(Array.isArray(found.files))fileList=found.files.filter(f=>f&&typeof f.id==='string'&&typeof f.name==='string'&&folders.includes(f.folder)).map(f=>({...f,deck:safeDeck(f.deck)}));
  if(found.drafts&&typeof found.drafts==='object')drafts=Object.fromEntries(Object.entries(found.drafts).filter(([k,d])=>/^[a-z0-9-]{1,60}$/i.test(k)&&d?.deck).slice(-12).map(([k,d])=>[k,{deck:safeDeck(d.deck,k==='audit'),i:d.i}]));
  if(typeof found.session==='string'&&Object.hasOwn(drafts,found.session)){session=found.session;deck=drafts[session].deck;index=Math.min(Math.max(0,Number(drafts[session].i)||0),deck.slides.length-1);}
 }catch{}
 const active=()=>deck.slides[index];
 const selectedThumb=()=>app.querySelector('.dap-thumbs [aria-current="page"]');
 function updateThumb(){
  const b=selectedThumb(), title=active().title;
  b.setAttribute('aria-label','Slide '+(index+1)+': '+(title||'Untitled'));
  b.lastElementChild.textContent=title||'Untitled slide';
 }
 function revealSlide(){selectedThumb()?.scrollIntoView({block:'nearest',inline:'nearest'});}

 const curFile=()=>fileList.find(f=>f.id===session&&!f.trashed);
 function status(s){$('dapStatus').textContent=s;}
 function storage(){
  drafts[session]={deck:copy(deck),i:index};
  if(Object.keys(drafts).length>12){const candidates=Object.keys(drafts).filter(k=>k!=='audit'&&k!==session);if(candidates.length)delete drafts[candidates[0]];}
  try{localStorage.setItem(key,JSON.stringify({files:fileList,drafts,session}));return true;}
  catch{status('Storage full. Download a copy to keep your changes.');return false;}
 }
 function resolved(slide){
  if(!slide.audit)return {...slide};
  const a=window.DaAuditState.get();return {...slide,evidence:typeof a.evidence==='number'?'Verified extra rows: '+a.evidence:'Evidence not yet verified',action:actionNames[slide.actionCode]||'Choose a recommendation'};
 }
 function auditSnapshot(){
  const a=window.DaAuditState.get(), draftAudit=(session==='audit'?deck:drafts.audit?.deck)?.slides.find(s=>s.audit);
  if(!a.title.trim())return null;
  const slide=resolved({...auditNative(),layout:draftAudit?.layout||auditNative().layout});
  return {kind:'slide',id:'audit-slide',folder:'Work files',name:a.title+'.slide',title:a.title,body:a.body,evidence:slide.evidence,action:slide.action,actionCode:a.actionCode};
 }
 function retitle(){
  $('dapName').textContent=curFile()?.name||deck.title;
  $('dapCount').value='Slide '+(index+1)+' of '+deck.slides.length;
  $('dapAdd').disabled=$('dapInsert').disabled=$('dapDuplicate').disabled=deck.slides.length>=20;
  $('dapDelete').disabled=deck.slides.length===1||active().audit;
  $('dapMoveUp').disabled=index===0||active().audit||deck.slides[index-1]?.audit;
  $('dapMoveDown').disabled=index===deck.slides.length-1||active().audit;
 }
 function thumbnails(){
  const host=app.querySelector('.dap-thumbs');host.replaceChildren();
  deck.slides.forEach((s,i)=>{
   const b=button('',()=>{index=i;render();storage();});b.dataset.layout=s.layout;b.setAttribute('aria-current',i===index?'page':'false');b.setAttribute('aria-label','Slide '+(i+1)+': '+(s.title||'Untitled'));
   const number=el('small',String(i+1)),label=el('span',s.title||'Untitled slide');b.append(number,label);host.append(b);
  });
 }
 function render(){
  const s=resolved(active());
  if(title.value!==s.title)title.value=s.title;
  if(text.value!==s.body)text.value=s.body;
  action.value=s.actionCode||'';
  layout.value=s.layout;
  canvas.dataset.slideLayout=s.layout;
  const e=$('slidePreviewEvidence'),a=$('slidePreviewAction');
  e.textContent=s.evidence||'';e.hidden=!s.evidence;
  a.textContent=s.action||'';a.hidden=!s.action;
  $('dapActionLabel').hidden=!s.audit;
  $('dapSlideKicker').textContent=s.audit?'AVIGHNA · BUSINESS INTELLIGENCE':layouts[s.layout];
  for(const b of app.querySelectorAll('[data-ppt-layout]'))b.setAttribute('aria-pressed',String(b.dataset.pptLayout===s.layout));
  thumbnails();retitle();
 }
 function changed(source){
  const s=active();
  s.title=nodeText(source===title?title.value:s.title,100);
  s.body=nodeText(source===text?text.value:s.body,1400);
  if(source===layout)s.layout=safeLayout(layout.value);
  if(s.audit){
   if(source===action)s.actionCode=action.value;
   window.DaAuditState.set(s);
   try{localStorage.setItem('avighna-analyst-slide-template-v1',s.layout);}catch{}
  }
  if(source===title||source===text){
   if(source===title)updateThumb();
  }else render();
  if(storage())status('Draft saved in this game.');
 }
 function add(dupe=false){
  if(deck.slides.length>=20)return;
  const value=dupe?safeSlide(resolved(active()),false):makeSlide();
  deck.slides.splice(index+1,0,value);index++;render();storage();revealSlide();title.focus({preventScroll:true});
 }
 function move(delta){
  const target=index+delta;if(target<0||target>=deck.slides.length||active().audit||deck.slides[target].audit)return;
  [deck.slides[index],deck.slides[target]]=[deck.slides[target],deck.slides[index]];
  index=target;render();storage();
 }
 function openAudit(){
  storage();session='audit';deck=drafts.audit?.deck||initial();const pos=deck.slides.findIndex(s=>s.audit);
  if(pos<0){deck.slides=[auditNative(),...deck.slides.slice(0,19)];index=0;}
  else{index=pos;deck.slides[pos]={...auditNative(),layout:deck.slides[pos].layout};}
  render();storage();
 }
 function snapshotDeck(){return safeDeck({title:deck.title,slides:deck.slides.map(resolved)});}
 function currentDisplayName(){return curFile()?.name||deck.title;}
 const slug=s=>String(s||'').trim().replace(/\.pptx$/i,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().slice(0,85);
 function uniqueName(title,folder){
  let name=slug(title)||'Presentation',copyNumber=2;
  const base=name;
  while(fileList.some(f=>!f.trashed&&f.folder===folder&&f.name.toLowerCase()===name.toLowerCase()))name=base+' ('+(copyNumber++)+')';
  return name;
 }
 function write(folder,name){
  const base=slug(name);if(!base){$('dapSaveError').textContent='Enter a presentation name.';return false;}
  const prior=fileList.find(f=>!f.trashed&&f.folder===folder&&f.name.toLowerCase()===base.toLowerCase());
  if(prior&&prior.id!==session&&!confirm('Replace '+prior.name+'.pptx in '+folder+'?'))return false;
  const oldFiles=fileList,oldSession=session,oldDeck=deck;
  // Save an immutable copy. The audit worksheet retains its authored mission content.
  const snapshot=snapshotDeck();snapshot.title=base;
  const fresh={id:prior?.id||id(),name:base,folder,deck:snapshot,updated:Date.now()};
  if(session==='audit')drafts.audit={deck:copy(deck),i:index};
  fileList=[...fileList.filter(f=>f.id!==fresh.id),fresh];
  session=fresh.id;deck=copy(snapshot);
  if(!storage()){fileList=oldFiles;session=oldSession;deck=oldDeck;$('dapSaveError').textContent='Could not save. You can explicitly download a copy.';return false;}
  filesUI();render();status('Saved '+base+'.pptx in '+folder+'.');return true;
 }
 function startSave(){form.hidden=false;$('dapFolder').value=curFile()?.folder||'Documents';$('dapFilename').value=currentDisplayName()+'.pptx';$('dapSaveError').textContent='';$('dapFilename').focus();$('dapFilename').select();}
 function save(){
  const f=curFile();
  if(!f){openFileMenu();startSave();return;}
  if(write(f.folder,f.name)&&dialog.open)dialog.close();
 }
 function openFileMenu(){form.hidden=true;filesUI();if(!dialog.open)dialog.showModal();}
 function openSaved(file){
  storage();session=file.id;deck=drafts[session]?.deck||safeDeck(file.deck);
  index=Math.min(Math.max(0,drafts[session]?.i||0),deck.slides.length-1);
  if(dialog.open)dialog.close();
  if(app.hidden)document.querySelector('[data-launch="slides"]').click();
  render();storage();
 }
 function fileButton(file,sub=false){
  const b=button('',()=>openSaved(file));b.className='da-ppt-file';b.dataset.fileName=file.name+'.pptx';b.dataset.folder=file.folder;
  const icon=el('i');icon.innerHTML='<svg viewBox="0 0 16 16" width="80%" height="80%" aria-hidden="true" focusable="false"><path d="M2.5 3h11v7.5h-11zM8 10.5v3M5 13.5h6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';icon.className='dap-file-icon';icon.setAttribute('aria-hidden','true');
  b.append(icon,el('span',b.dataset.fileName));if(sub)b.append(el('small',file.folder));
  window.AVFileShelf.source(b,'presentations',{id:file.id,name:b.dataset.fileName});return b;
 }
 function filesUI(){
  const all=fileList.filter(f=>!f.trashed), desk=$('dapDesktop'), exp=$('dapExplorer'), rec=$('dapRecent');
  desk.replaceChildren(...all.filter(f=>f.folder==='Desktop').map(f=>window.AVFileShelf.wrap(fileButton(f))));desk.hidden=!desk.children.length;
  exp.replaceChildren(...all.map(f=>fileButton(f,true)));
  rec.replaceChildren(...all.slice().sort((a,b)=>b.updated-a.updated).map(f=>fileButton(f,true)));if(!rec.children.length)rec.append(el('p','No saved presentations in this game.'));
 }
 function showSlide(){
  const s=resolved(deck.slides[showing]), area=$('dapShowSlide');
  area.dataset.slideLayout=s.layout;area.replaceChildren(el('small',layouts[s.layout]),el('h2',s.title),el('p',s.evidence),el('p',s.action),el('p',s.body));
  $('dapShowCount').value='Slide '+(showing+1)+' of '+deck.slides.length;
  $('dapShowPrev').disabled=showing===0;$('dapShowNext').disabled=showing>=deck.slides.length-1;
 }
 function play(){showing=index;showSlide();$('dapShow').showModal();}
 for(const field of [title,text,action,layout])field.addEventListener('input',()=>changed(field));
 const onTab=name=>{
  for(const b of app.querySelectorAll('[data-ppt-tab]'))b.setAttribute('aria-pressed',String(b.dataset.pptTab===name));
  for(const p of app.querySelectorAll('[data-ppt-pane]'))p.hidden=p.dataset.pptPane!==name;
 };
 for(const b of app.querySelectorAll('[data-ppt-tab]'))b.onclick=()=>onTab(b.dataset.pptTab);
 for(const b of app.querySelectorAll('[data-ppt-layout]'))b.onclick=()=>{layout.value=b.dataset.pptLayout;changed(layout);};
 $('dapAdd').onclick=$('dapInsert').onclick=()=>add();
 $('dapDuplicate').onclick=()=>add(true);
 $('dapDelete').onclick=()=>{if(deck.slides.length===1||active().audit)return;if(confirm('Delete this slide from the current presentation?')){deck.slides.splice(index,1);index=Math.min(index,deck.slides.length-1);render();storage();}};
 $('dapMoveUp').onclick=()=>move(-1);$('dapMoveDown').onclick=()=>move(1);
 $('dapAudit').onclick=openAudit;
 $('workspaceSlide').onclick=()=>{document.querySelector('[data-launch="slides"]').click();openAudit();};
 $('dapFile').onclick=openFileMenu;$('dapFileClose').onclick=()=>dialog.close();
 $('dapSave').onclick=$('dapFileSave').onclick=save;$('dapSaveAs').onclick=startSave;
 form.onsubmit=e=>{e.preventDefault();if(write($('dapFolder').value,$('dapFilename').value))dialog.close();};
 $('dapNewDeck').onclick=()=>{storage();session='draft-'+id();deck={title:'Untitled presentation',slides:[makeSlide()]};index=0;dialog.close();render();storage();};
 $('slideExport').onclick=()=>{
  if(!window.AvighnaPptx){status('Slide export is unavailable. Your in-game file is unchanged.');return;}
  window.AvighnaPptx.download(snapshotDeck(),currentDisplayName());
 };
 $('dapPlay').onclick=$('dapFooterPlay').onclick=play;
 $('dapShowPrev').onclick=()=>{showing--;showSlide();};
 $('dapShowNext').onclick=()=>{showing++;showSlide();};
 $('dapShowClose').onclick=()=>$('dapShow').close();
 $('dapZoom').onclick=()=>{app.classList.toggle('dap-large');$('dapZoom').setAttribute('aria-pressed',String(app.classList.contains('dap-large')));};
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&!app.hidden&&!$('desk').hidden&&!document.querySelector('dialog[open]')){e.preventDefault();if(e.shiftKey){openFileMenu();startSave();}else save();}});
 for(const d of [dialog,$('dapShow')])d.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
 new MutationObserver(()=>{if(!app.hidden)render();}).observe(app,{attributes:true,attributeFilter:['hidden']});
 window.AVFileShelf.register('presentations',{list:()=>fileList.map(f=>({...f,name:f.name+'.pptx'})),purge(){
  const prior={fileList,drafts,session,deck,index}, removed=new Set(fileList.filter(f=>f.trashed).map(f=>f.id));
  fileList=fileList.filter(f=>!removed.has(f.id));drafts=Object.fromEntries(Object.entries(drafts).filter(([k])=>!removed.has(k)));
  if(removed.has(session)){session='audit';deck=drafts.audit?.deck||initial();index=0;}
  if(!storage()){({fileList,drafts,session,deck,index}=prior);return false;}filesUI();render();return true;
 },change(fileId,trashed){
  const f=fileList.find(x=>x.id===fileId);if(!f||(!trashed&&fileList.some(g=>g.id!==fileId&&!g.trashed&&g.folder===f.folder&&g.name.toLowerCase()===f.name.toLowerCase())))return false;
  const old=fileList;fileList=fileList.map(x=>x.id===fileId?{...x,trashed}:x);if(!storage()){fileList=old;return false;}filesUI();return true;
 }});
 filesUI();render();
 return {refreshEvidence(){if(active().audit)render();},auditSnapshot,
  mailFiles:()=>fileList.filter(f=>!f.trashed).map(f=>({kind:'pptx',id:f.id,name:f.name+'.pptx',folder:f.folder,deck:f.deck})),
  mailSave(a){if(a?.kind!=='pptx'||!Array.isArray(a.deck?.slides)||!a.deck.slides.length)return null;
   const name=uniqueName(a.name,'Downloads'), old=fileList;fileList=[...fileList,{id:id(),name,folder:'Downloads',deck:safeDeck(a.deck),updated:Date.now()}];
   if(!storage()){fileList=old;return null;}filesUI();return name+'.pptx';
  }
 };
})();
