/* Same scoped Writer controls and DOCX export as the Full Stack simulator, with Analyst virtual files. */
window.AvighnaAnalystWord=(()=>{
 const q=id=>document.getElementById(id), panel=q('app-docs'), key='avighna-da-word-';
 const get=k=>{try{return localStorage.getItem(key+k)||''}catch{return ''}};
 function set(k,v){try{localStorage.setItem(key+k,v);return true}catch{return false}}
 const folders=['Desktop','Documents','Downloads'], types={docx:'Word document'};
 const knownName=v=>String(v||'').trim().replace(/\.docx$/i,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().slice(0,85);
 const filename=(v,fallback)=>knownName(v)||fallback;
 const fileLabel=f=>f.name+'.docx';
 let virtualOpen=()=>{};
 function allVirtualFiles(){try{const data=JSON.parse(get('files')||'[]');return Array.isArray(data)?data.filter(f=>f&&typeof f.id==='string'&&typeof f.name==='string'&&typeof f.body==='string'&&folders.includes(f.folder)&&f.format==='docx'):[];}catch{return [];}}
 const virtualFiles=()=>allVirtualFiles().filter(f=>!f.trashed);
 const writeVirtual=file=>set('files',JSON.stringify([file,...allVirtualFiles().filter(f=>f.id!==file.id)]));
 function folderNav(nav,current,choose){nav.replaceChildren();for(const folder of folders){const b=document.createElement('button');b.type='button';b.textContent=folder;b.setAttribute('aria-pressed',String(current===folder));b.onclick=()=>choose(folder);nav.append(b);}}
 function allFolderItems(folder){
  const others=[...(window.AvighnaAnalystNotes?.mailFiles()||[]),...(window.AvighnaWorkbook?.mailFiles()||[])].filter(f=>f.folder===folder).map(f=>({name:f.name,format:f.kind,externalType:true}));
  return [...virtualFiles().filter(f=>f.folder===folder),...others];
 }
 function fileList(el,folder,choose){
  el.replaceChildren();const entries=allFolderItems(folder);
  if(!entries.length){const empty=document.createElement('p');empty.textContent='This in-game folder is empty.';el.append(empty);return;}
  for(const f of entries){const b=document.createElement('button'), name=document.createElement('span'),type=document.createElement('small');b.type='button';name.textContent=f.externalType?f.name:fileLabel(f);type.textContent=f.format==='docx'?'Word document':f.format==='txt'?'Text document':'Excel workbook';b.append(name,type);b.disabled=!!f.externalType;b.onclick=()=>choose(f);el.append(b);}
 }
 function fileButton(f){
  const b=document.createElement('button'),icon=document.createElement('i'),label=document.createElement('span');b.type='button';b.className='da-word-file';icon.className='da-word-file-icon';icon.textContent='W';icon.setAttribute('aria-hidden','true');label.textContent=fileLabel(f);b.dataset.fileName=fileLabel(f);b.dataset.folder=f.folder;
  b.append(icon,label);b.onclick=()=>{document.querySelector('[data-launch="docs"]').click();virtualOpen(f);};window.AVFileShelf.source(b,'word', {...f,name:fileLabel(f)});return b;
 }
 function filesUI(){const desk=q('daWordDesktop'),list=q('daWordExplorer'),files=virtualFiles();desk.replaceChildren(...files.filter(f=>f.folder==='Desktop').map(f=>window.AVFileShelf.wrap(fileButton(f))));desk.hidden=!desk.children.length;list.replaceChildren(...files.map(fileButton));}
 function clean(raw){
  const parsed=document.createElement('template'), result=document.createElement('div'), tags=new Set(['P','DIV','BR','H1','H2','H3','B','STRONG','I','EM','U','UL','OL','LI','BLOCKQUOTE','HR']);
  function copy(node,parent){if(node.nodeType===3){parent.append(document.createTextNode(node.textContent));return;}if(node.nodeType!==1||['SCRIPT','STYLE','IFRAME','OBJECT','SVG','MATH'].includes(node.tagName))return;
    const el=tags.has(node.tagName)?document.createElement(node.tagName.toLowerCase()):parent;
    if(el!==parent){if(['left','center','right'].includes(node.style.textAlign))el.style.textAlign=node.style.textAlign;parent.append(el);}
    for(const child of node.childNodes)copy(child,el);
  }
  parsed.innerHTML=String(raw||'').slice(0,150000);
  for(const child of parsed.content.childNodes)copy(child,result);
  return result.innerHTML;
 }
 function writer(){
  const edit=q('devWriterEdit'), title=q('devWriterName'), status=q('devWriterStatus');
  const commands={bold:['bold'],italic:['italic'],underline:['underline'],bullet:['insertUnorderedList'],ordered:['insertOrderedList'],left:['justifyLeft'],center:['justifyCenter'],right:['justifyRight'],undo:['undo'],redo:['redo']};
  const margin=q('devWriterMargin'),paper=q('devWriterPaper'),zoom=q('devWriterZoom');
  const archiveName='writer-library';
  let range=null,timer,id=get('writer-id'),virtualId=get('writer-virtual-id'),library=[];
  try{const parsed=JSON.parse(get(archiveName)||'[]');if(Array.isArray(parsed))library=parsed.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&typeof x.body==='string').slice(0,12);}catch{}
  const control=(input,value,fallback)=>{input.value=Array.from(input.options).some(x=>x.value===value)?value:fallback;};
  title.value=get('writer-name');edit.innerHTML=clean(get('writer-draft'));
  if(!get('migrated-legacy')){
   try{const previous=JSON.parse(localStorage.getItem('avighna-analyst-doc-draft-v1')||'{}');if(!title.value&&typeof previous.title==='string')title.value=previous.title.slice(0,100);if(!edit.innerHTML&&typeof previous.body==='string'){const div=document.createElement('div');for(const line of previous.body.slice(0,50000).split('\n')){const p=document.createElement('p');p.textContent=line;if(!line)p.append(document.createElement('br'));div.append(p);}edit.innerHTML=clean(div.innerHTML);}}catch{}
   if(set('writer-name',title.value)&&set('writer-draft',clean(edit.innerHTML)))set('migrated-legacy','1');
  }
  control(margin,get('writer-margin'),'normal');control(paper,get('writer-paper'),'a4');control(zoom,get('writer-zoom'),'1');
  function count(){const words=edit.innerText.trim().split(/\s+/).filter(Boolean).length;q('devWriterWords').textContent=words+(words===1?' word':' words');}
  function layout(){edit.dataset.margin=margin.value;edit.dataset.paper=paper.value;edit.style.setProperty('--document-zoom',zoom.value);}
  function persist(){
   clearTimeout(timer);const cleanBody=clean(edit.innerHTML);const records=title.value.trim()||edit.textContent.trim()||edit.querySelector('hr');
   if(records){id=id||crypto.randomUUID();library=[{id,virtualId,title:title.value,body:cleanBody,margin:margin.value,paper:paper.value},...library.filter(x=>x.id!==id)].slice(0,12);}
   const saved=[set('writer-name',title.value),set('writer-draft',cleanBody),set('writer-id',id),set('writer-virtual-id',virtualId),set('writer-margin',margin.value),set('writer-paper',paper.value),set('writer-zoom',zoom.value),set(archiveName,JSON.stringify(library))].every(Boolean);
   status.textContent=saved?'Draft saved in this game':'Could not save locally; export a copy';
  }
  function tab(name){const file=name==='file';q('devWriterFileRibbon').hidden=!file;q('devWriterCanvas').hidden=file;q('devWriterFooter').hidden=file;for(const b of document.querySelectorAll('[data-writer-ribbon]'))b.setAttribute('aria-pressed',String(b.dataset.writerRibbon===name));for(const p of document.querySelectorAll('[data-writer-pane]'))p.hidden=p.dataset.writerPane!==name;if(file)backstage('recent');}
  function backstage(view){
    q('devWriterExportPanel').hidden=view!=='export';q('devWriterRecentPanel').hidden=view!=='recent';
    q('devWriterRecent').setAttribute('aria-pressed',String(view==='recent'));q('devWriterDownloadCopy').setAttribute('aria-pressed',String(view==='export'));
    const list=q('devWriterRecentList');list.replaceChildren();
    for(const file of virtualFiles()){const b=document.createElement('button');b.type='button';b.textContent=fileLabel(file);b.onclick=()=>virtualOpen(file);list.append(b);}
    if(!list.children.length)list.textContent='No saved Word files. Use Save As to create an in-game .docx.';
  }
  const debounce=()=>{clearTimeout(timer);count();status.textContent='Editing…';timer=setTimeout(persist,250);};
  for(const target of [title,edit]){target.addEventListener('input',debounce);target.addEventListener('blur',persist);}
  for(const control of [paper,margin,zoom])control.onchange=()=>{layout();persist();};
  for(const b of document.querySelectorAll('[data-writer-ribbon]'))b.onclick=()=>{persist();tab(b.dataset.writerRibbon);};
  q('devWriterBack').onclick=()=>tab('home');q('devWriterRecent').onclick=()=>backstage('recent');q('devWriterDownloadCopy').onclick=()=>backstage('export');q('devWriterSaveAs').onclick=pickerOpen;q('devWriterFileSave').onclick=()=>{if(quickSave())tab('home');};
  layout();count();
  document.addEventListener('selectionchange',()=>{const s=getSelection();if(s.rangeCount&&edit.contains(s.anchorNode)&&edit.contains(s.focusNode))range=s.getRangeAt(0).cloneRange();});
  function doFormat(command,value){
   edit.focus();if(range&&edit.contains(range.startContainer)){const s=getSelection();s.removeAllRanges();s.addRange(range);}
   document.execCommand(command,false,value);debounce();
  }
  q('devWriterTools').querySelectorAll('[data-format]').forEach(b=>{b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>doFormat(...commands[b.dataset.format]);});
  q('devWriterBlock').onchange=e=>doFormat('formatBlock',e.target.value);
  edit.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));debounce();});
  edit.addEventListener('drop',e=>e.preventDefault());
  q('devWriterSave').onclick=quickSave;
  const dialog=q('devWriterPicker'), pickerName=q('devPickerFilename'), pickerFormat=q('devPickerFormat'), pickerStatus=q('devPickerStatus');
  let pickerFolder='Documents';
  function pickerRender(){
    q('devPickerFolder').textContent=pickerFolder;pickerStatus.textContent='';
    folderNav(q('devPickerFolders'),pickerFolder,f=>{pickerFolder=f;pickerRender();});
    fileList(q('devPickerEntries'),pickerFolder,f=>{pickerName.value=f.name;pickerFormat.value=f.format;pickerName.focus();pickerName.select();});
  }
  function pickerOpen(){
    persist();const saved=virtualFiles().find(x=>x.id===virtualId&&x.kind!=='note');pickerFolder=saved?.folder||'Documents';pickerName.value=knownName(title.value)||'Untitled document';pickerFormat.value=saved?.format||'docx';pickerRender();dialog.showModal();pickerName.focus();pickerName.select();
  }
  function payload(){return {body:clean(edit.innerHTML),plain:edit.innerText||'',paper:paper.value,margin:margin.value};}
  function quickSave(){
    const items=virtualFiles(),file=items.find(x=>x.id===virtualId&&x.kind!=='note');
    if(!file){pickerOpen();return false;}
    const ok=writeVirtual({...file,...payload()});persist();
    if(ok)filesUI();
    status.textContent=ok?'Saved in '+file.folder+' as '+fileLabel(file):'Could not update the saved file; download a copy.';
    return ok;
  }
  q('devPickerClose').onclick=q('devPickerCancel').onclick=()=>dialog.close();
  q('devPickerForm').onsubmit=e=>{
    e.preventDefault();const name=knownName(pickerName.value),format=pickerFormat.value;
    if(!name||format!=='docx'){pickerStatus.textContent='Enter a valid name and choose a format.';return;}
    const files=virtualFiles(),exists=files.find(x=>x.folder===pickerFolder&&x.format===format&&x.name.toLowerCase()===name.toLowerCase());
    if(exists&&exists.id!==virtualId&&!confirm('Replace '+fileLabel(exists)+' in '+pickerFolder+'?')){pickerStatus.textContent='No file was replaced.';return;}
    const file={id:exists?.id||crypto.randomUUID(),name,format,folder:pickerFolder,...payload()};
    if(!writeVirtual(file)){pickerStatus.textContent='Storage is full or unavailable. Download a copy instead.';return;}
    virtualId=file.id;title.value=name;persist();filesUI();dialog.close();tab('home');status.textContent='Saved in '+pickerFolder+' as '+fileLabel(file);
  };
  virtualOpen=f=>{
    persist();virtualId=f.id;const held=library.find(x=>x.virtualId===f.id);id=held?.id||'file-'+f.id;title.value=f.name;edit.innerHTML=clean(held?.body??f.body);control(margin,held?.margin??f.margin,'normal');control(paper,held?.paper??f.paper,'a4');range=null;layout();persist();tab('home');count();
  };
  q('devWriterDivider').onclick=()=>{if(range)range.collapse(false);doFormat('insertHorizontalRule');};
  q('devWriterNew').onclick=()=>{persist();id='';virtualId='';title.value='';edit.replaceChildren();range=null;persist();tab('home');count();edit.focus();};
  q('devWriterDocx').onclick=()=>{persist();const safe=document.createElement('div');safe.innerHTML=clean(edit.innerHTML);window.AvighnaDocx.download(safe,filename(title.value,'document'),{paper:paper.value==='letter'?'Letter':'A4',margins:margin.value});};
  document.addEventListener('keydown',e=>{
   if(e.key.toLowerCase()!=='s'||!(e.ctrlKey||e.metaKey)||panel.hidden||q('desk').hidden)return;
   e.preventDefault();if(!dialog.open&&!document.querySelector('dialog[open]')){if(e.shiftKey)pickerOpen();else if(quickSave())tab('home');}
  });
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
  window.addEventListener('pagehide',persist);
  new MutationObserver(()=>{if(panel.hidden)persist();}).observe(panel,{attributes:true,attributeFilter:['hidden']});
  filesUI();
 }
 function mailFiles(){return virtualFiles().map(f=>({kind:'docx',id:f.id,name:fileLabel(f),folder:f.folder,body:clean(f.body),plain:f.plain||'',margin:f.margin,paper:f.paper}));}
 function mailSave(a){
  if(a?.kind!=='docx'||typeof a.body!=='string')return null;
  const title=knownName(a.name)||'Word attachment';let name=title,n=2;
  while(virtualFiles().some(f=>f.folder==='Downloads'&&f.name.toLowerCase()===name.toLowerCase()))name=title+' ('+(n++)+')';
  const file={id:crypto.randomUUID(),name,format:'docx',folder:'Downloads',body:clean(a.body),plain:String(a.plain||'').slice(0,150000),margin:a.margin,paper:a.paper};
  if(!writeVirtual(file))return null;filesUI();return fileLabel(file);
 }
 if(panel){
  window.AVFileShelf.register('word',{list:()=>allVirtualFiles().map(f=>({...f,name:fileLabel(f)})),change(id,trashed){
   const file=allVirtualFiles().find(f=>f.id===id);
   if(!file||(!trashed&&virtualFiles().some(f=>f.id!==id&&f.folder===file.folder&&f.name.toLowerCase()===file.name.toLowerCase())))return false;
   if(!writeVirtual({...file,trashed}))return false;filesUI();return true;
  }});
  writer();
 }
 return {mailFiles,mailSave};
})();
