/* Same scoped Writer controls and DOCX export as the Full Stack simulator, with Analyst virtual files. */
window.AvighnaAnalystWord=(()=>{
 const q=id=>document.getElementById(id), panel=q('app-docs'), key='avighna-da-word-';
 const designSafe=d=>window.AvighnaWordExtras?.safeDesign(d)||{theme:'office',color:'#ffffff',border:false};
 const safeHexColor=v=>{if(/^#[0-9a-f]{6}$/i.test(v||''))return v.toLowerCase();const m=String(v||'').match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/);return m&&m.slice(1).every(x=>Number(x)<=255)?'#'+m.slice(1).map(x=>Number(x).toString(16).padStart(2,'0')).join(''):'';};
 const get=k=>{try{return localStorage.getItem(key+k)||''}catch{return ''}};
 function set(k,v){try{localStorage.setItem(key+k,v);return true}catch{return false}}
 const folders=['Desktop','Documents','Downloads'], types={docx:'Word document'};
 const knownName=v=>String(v||'').trim().replace(/\.docx$/i,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().slice(0,85);
 const filename=(v,fallback)=>knownName(v)||fallback;
 const fileLabel=f=>f.name+'.docx';
 const fontNames=['Aptos','Calibri','Arial','Georgia','Times New Roman','Courier New'];
 const sizes={'1':8,'2':10,'3':11,'4':14,'5':18,'6':24,'7':36};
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
  const parsed=document.createElement('template'), result=document.createElement('div'), tags=new Set(['P','DIV','BR','H1','H2','H3','B','STRONG','I','EM','U','UL','OL','LI','BLOCKQUOTE','HR','SPAN','FONT','SUP','S','STRIKE']);
  function copy(node,parent){if(node.nodeType===3){parent.append(document.createTextNode(node.textContent));return;}if(node.nodeType!==1||['SCRIPT','STYLE','IFRAME','OBJECT','SVG','MATH'].includes(node.tagName))return;
    const el=tags.has(node.tagName)?document.createElement(node.tagName.toLowerCase()):parent;
    if(el!==parent){const align=node.style.textAlign||node.getAttribute('align');if(['left','center','right','justify'].includes(align))el.style.textAlign=align;
     const color=safeHexColor(node.style.color||node.getAttribute('color'));if(color)el.style.color=color;
     if((node.style.textDecorationLine||'').includes('line-through'))el.style.textDecorationLine='line-through';
     const font=node.getAttribute('face')||node.style.fontFamily.split(',')[0].replace(/["']/g,'').trim();
     if(fontNames.includes(font))el.style.fontFamily=font;
     const size=sizes[node.getAttribute('size')]||Number(node.style.fontSize.match(/^(\d+)pt$/)?.[1]);
     if(Object.values(sizes).includes(size))el.style.fontSize=size+'pt';
     parent.append(el);}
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
  let range=null,timer,id=get('writer-id'),virtualId=get('writer-virtual-id'),library=[],extras=null,design=designSafe(null);
  try{design=designSafe(JSON.parse(get('writer-design')||'null'));}catch{}
  try{const parsed=JSON.parse(get(archiveName)||'[]');if(Array.isArray(parsed))library=parsed.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&typeof x.body==='string').slice(0,12);}catch{}
  const control=(input,value,fallback)=>{input.value=Array.from(input.options).some(x=>x.value===value)?value:fallback;};
  title.value=get('writer-name');edit.innerHTML=clean(get('writer-draft'));
  if(!get('migrated-legacy')){
   try{const previous=JSON.parse(localStorage.getItem('avighna-analyst-doc-draft-v1')||'{}');if(!title.value&&typeof previous.title==='string')title.value=previous.title.slice(0,100);if(!edit.innerHTML&&typeof previous.body==='string'){const div=document.createElement('div');for(const line of previous.body.slice(0,50000).split('\n')){const p=document.createElement('p');p.textContent=line;if(!line)p.append(document.createElement('br'));div.append(p);}edit.innerHTML=clean(div.innerHTML);}}catch{}
   if(set('writer-name',title.value)&&set('writer-draft',clean(edit.innerHTML)))set('migrated-legacy','1');
  }
  control(margin,get('writer-margin'),'normal');control(paper,get('writer-paper'),'a4');control(zoom,get('writer-zoom'),'1');
  const pages=()=>Array.from(edit.children).filter(n=>n.classList.contains('writer-page'));
  let pageSize='',reflowing=false,composing=false,fragmentId=0;
  const undo=[],redo=[];
  function makePage(){
   const p=document.createElement('section');p.className='writer-page';edit.append(p);return p;
  }
  function eachBlock(root,fn){
   for(const n of [...root.childNodes]){
    if(n.nodeType===1&&n.classList.contains('writer-page'))eachBlock(n,fn);else fn(n);
   }
  }
  function collect(root,out,clone=false){
   eachBlock(root,node=>{
    const n=clone?node.cloneNode(true):node, prev=out.lastChild;
    if(n.nodeType===1&&n.dataset.flow&&prev?.dataset?.flow===n.dataset.flow){
     prev.append(...n.childNodes);if(!clone)n.remove();
    }else out.append(n);
   });
  }
  function body(){
   const out=document.createElement('div');collect(edit,out,true);
   for(const b of out.querySelectorAll('[data-word-caret]'))b.remove();
   return clean(out.innerHTML);
  }
  function units(node){
   // Word-start boundaries preferred; use character boundaries only for an unbroken token.
   const breaks=[],words=[];
   const walk=n=>{
    if(n.nodeType===3){
     const s=n.data;
     for(let i=1;i<=s.length;i++){
      if(i<s.length&&/^[\uDC00-\uDFFF]$/.test(s[i]))continue;
      const point=[n,i];breaks.push(point);if(/\s/.test(s[i-1]))words.push(point);
     }
    }else if(n.nodeType===1){
     if(n.matches('[data-word-caret]'))return;
     if(n.matches('br,hr')){const point=[n.parentNode,[...n.parentNode.childNodes].indexOf(n)+1];breaks.push(point);words.push(point);}
     else for(const c of n.childNodes)walk(c);
    }
   };
   walk(node);return [breaks.slice(0,-1),words.slice(0,-1)];
  }
  function splitBlock(block,page,fits){
   // Find the last rendered line that fits, keeping inline formatting in both halves.
   if(block.matches('hr'))return null;
   const list=block.matches('ul,ol'), points=list?[[...block.children].slice(1).map((_,i)=>[block,i+1]),[]]:units(block);
   const probe=block.cloneNode(false);
   const prefix=document.createRange();prefix.setStart(block,0);
   page.append(probe);
   function search(options){
    let lo=0,hi=options.length-1,best=null;
    while(lo<=hi){
     const mid=(lo+hi)>>1,point=options[mid];prefix.setEnd(...point);probe.replaceChildren(prefix.cloneContents());
     if(fits(page)){best=point;lo=mid+1;}else hi=mid-1;
    }
    return best;
   }
   const point=search(points[1])||search(points[0]);probe.remove();
   if(!point)return null;
   const suffix=document.createRange();suffix.setStart(...point);suffix.setEnd(block,block.childNodes.length);
   const next=block.cloneNode(false);next.append(suffix.extractContents());
   const flow=block.dataset.flow||String(++fragmentId);block.dataset.flow=next.dataset.flow=flow;
   if(block.matches('ol'))next.start=(block.start||1)+block.children.length;
   page.append(block);
   return next;
  }
  function reflow(force=false,anchor=false){
   if(reflowing||composing||!edit.clientWidth)return;
   const old=pages(),metric=getComputedStyle(edit),size=edit.clientWidth+':'+metric.getPropertyValue('--page-ratio')+':'+margin.value+':'+zoom.value;
   const fits=p=>{
    if(p.scrollHeight>p.clientHeight+1)return false;
    const tail=p.lastElementChild;if(!tail)return true;
    return tail.getBoundingClientRect().bottom<=p.getBoundingClientRect().bottom-parseFloat(getComputedStyle(p).paddingBottom)+1;
   };
   const overflow=old.some(p=>!fits(p));
   if(!force&&size===pageSize&&!overflow&&old.length&&edit.children.length===old.length)return;
   reflowing=true;pageSize=size;
   const sel=getSelection(),marks=[];
   if(sel.rangeCount&&edit.contains(sel.anchorNode)&&edit.contains(sel.focusNode)){
    const r=sel.getRangeAt(0).cloneRange();
    function mark(atEnd){const m=document.createElement('span'),pos=r.cloneRange();m.dataset.wordCaret='';pos.collapse(!atEnd);pos.insertNode(m);marks.push(m);}
    if(!r.collapsed)mark(true);mark(false);
   }
   const content=document.createElement('div');collect(edit,content);
   edit.replaceChildren();
   let p=makePage();
   function add(n){
    p.append(n);
    if(fits(p))return;
    n.remove();
    if(n.nodeType===1){
     const rest=splitBlock(n,p,fits);
     if(rest){p=makePage();p.dataset.continued='true';add(rest);return;}
    }
    if(p.hasChildNodes()){p=makePage();add(n);}
    else p.append(n);
   }
   let inline=null;
   for(const n of [...content.childNodes]){
    if(n.nodeType===1&&n.matches('p,div,h1,h2,h3,ul,ol,blockquote,hr')){inline=null;add(n);}
    else {if(!inline){inline=document.createElement('p');content.insertBefore(inline,n);}inline.append(n);
     // Flush contiguous inline input as a single paragraph.
     if(!inline.nextSibling||inline.nextSibling.nodeType===1&&inline.nextSibling.matches('p,div,h1,h2,h3,ul,ol,blockquote,hr')){add(inline);inline=null;}
    }
   }
   if(inline)add(inline);
   if(!p.hasChildNodes())p.innerHTML='<p><br></p>';
   if(marks.length&&marks.every(m=>m.isConnected)){
    const r=document.createRange();r.setStartBefore(marks.at(-1));
    if(marks.length===2)r.setEndBefore(marks[0]);else r.collapse(true);
    const hit=marks.at(-1).closest('.writer-page');
    marks.forEach(m=>m.remove());sel.removeAllRanges();sel.addRange(r);
    if(anchor&&hit&&old.indexOf(hit)<0){
     const rect=r.getBoundingClientRect();const bounds=q('devWriterCanvas').getBoundingClientRect();
     if(!rect.height||rect.bottom>innerHeight-95||rect.top<Math.max(0,bounds.top))r.startContainer.parentElement?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
   }else marks.forEach(m=>m.remove());
   for(const [i,sheet] of pages().entries())sheet.setAttribute('aria-label','Page '+(i+1));
   reflowing=false;count();
  }
  function position(){
   const s=getSelection();if(!s.rangeCount||!edit.contains(s.anchorNode))return null;
   const r=document.createRange();r.selectNodeContents(edit);r.setEnd(s.anchorNode,s.anchorOffset);return r.toString().length;
  }
  function setPosition(offset){
   if(offset==null)return;
   const nodes=document.createTreeWalker(edit,NodeFilter.SHOW_TEXT);
   let n;while((n=nodes.nextNode())){if(offset<=n.length){getSelection().collapse(n,offset);return;}offset-=n.length;}
   getSelection().selectAllChildren(pages().at(-1)||edit);getSelection().collapseToEnd();
  }
  function snapshot(){return {body:body(),at:position(),design:{...design}};}
  function checkpoint(){
   undo.push(snapshot());if(undo.length>50)undo.shift();redo.length=0;
  }
  function history(from,to){
   if(!from.length)return;
   to.push(snapshot());const state=from.pop();
   range=null;edit.innerHTML=state.body;design=designSafe(state.design);extras?.applyDesign(design);reflow(true);edit.focus({preventScroll:true});setPosition(state.at);debounce();
  }
  edit.addEventListener('beforeinput',e=>{
   if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){e.preventDefault();const back=e.inputType==='historyUndo';history(back?undo:redo,back?redo:undo);}
   else if(!composing)checkpoint();
  });
  edit.addEventListener('compositionstart',()=>{checkpoint();composing=true;});
  edit.addEventListener('compositionend',()=>{composing=false;reflow(true,true);debounce();});
  edit.addEventListener('keydown',e=>{
   if(!(e.ctrlKey||e.metaKey)||!['z','y'].includes(e.key.toLowerCase()))return;
   e.preventDefault();const back=e.key.toLowerCase()==='z'&&!e.shiftKey;history(back?undo:redo,back?redo:undo);
  });
  edit.addEventListener('input',e=>{reflow(e.inputType?.startsWith('delete'),true);});
  new ResizeObserver(()=>reflow()).observe(edit);
  function count(){const words=edit.innerText.trim().split(/\s+/).filter(Boolean).length;q('devWriterWords').textContent=words+(words===1?' word':' words');q('devWriterPages').textContent=pages().length+' '+(pages().length===1?'page':'pages');}
  function layout(){edit.dataset.margin=margin.value;edit.dataset.paper=paper.value;edit.style.setProperty('--document-zoom',zoom.value);reflow(true);count();}
  const blankBody=/^(?:|<p><br><\/p>|<div><br><\/div>)$/;
  function state(bodyText=body(),name=title.value,page=paper.value,gap=margin.value,appearance=design){
   const layoutNeutral=document.createElement('div');layoutNeutral.innerHTML=bodyText;
   let para=null;
   for(const node of [...layoutNeutral.childNodes]){
    if(node.nodeType===1&&node.matches('p,div,h1,h2,h3,ul,ol,blockquote,hr')){para=null;continue;}
    if(!para){para=document.createElement('p');node.before(para);}para.append(node);
   }
   const normalized=layoutNeutral.innerHTML;
   return JSON.stringify([String(name).trim(),blankBody.test(normalized)?'':normalized,page,gap,designSafe(appearance)]);
  }
  const initialFile=virtualFiles().find(f=>f.id===virtualId);
  let savedState=initialFile?state(clean(initialFile.body),initialFile.name,initialFile.paper||'a4',initialFile.margin||'normal',initialFile.design):state('','','a4','normal',null);
  let afterSave=null, pendingClose=null, replayClose=false;
  const closePrompt=q('devWriterClosePrompt'), closeButton=q('daCloseApp');
  const updateState=()=>{status.textContent=state()!==savedState?'Unsaved changes':virtualId?'Saved to this game':'Ready';};
  function newDocument(discard=false){
   clearTimeout(timer);
   if(discard&&id)library=library.filter(x=>x.id!==id);
   id='';virtualId='';range=null;undo.length=redo.length=0;
   title.value='';edit.replaceChildren();paper.value='a4';margin.value='normal';design=designSafe(null);extras?.resetView();extras?.applyDesign(design);
   savedState=state('','','a4','normal');layout();persist();tab('home');
  }
  function closeDoc(){
   newDocument(true);
   replayClose=true;
   try{closeButton.click();}finally{replayClose=false;}
  }
  function confirmClose(action){
   if(state()===savedState){action();return;}
   pendingClose=action;
   q('devWriterCloseMessage').textContent='Save changes to '+(title.value.trim()||'this untitled document')+'?';
   if(!closePrompt.open)closePrompt.showModal();
  }
  closeButton.addEventListener('click',e=>{
   if(replayClose||panel.hidden)return;
   e.preventDefault();e.stopImmediatePropagation();confirmClose(closeDoc);
  },true);
  q('devWriterKeepEditing').onclick=()=>{pendingClose=null;closePrompt.close();};
  closePrompt.addEventListener('cancel',()=>{pendingClose=null;});
  q('devWriterDiscardChanges').onclick=()=>{const next=pendingClose;pendingClose=null;closePrompt.close();next?.();};
  q('devWriterSaveChanges').onclick=()=>{
   const next=pendingClose;pendingClose=null;closePrompt.close();afterSave=next;quickSave();
  };
  function doneSaving(){
   const next=afterSave;afterSave=null;if(next)next();
  }
  function persist(){
   clearTimeout(timer);const cleanBody=body();const records=title.value.trim()||edit.textContent.trim()||edit.querySelector('hr');
   if(records){id=id||crypto.randomUUID();library=[{id,virtualId,title:title.value,body:cleanBody,margin:margin.value,paper:paper.value,design:{...design}},...library.filter(x=>x.id!==id)].slice(0,12);}
   const saved=[set('writer-name',title.value),set('writer-draft',cleanBody),set('writer-id',id),set('writer-virtual-id',virtualId),set('writer-margin',margin.value),set('writer-paper',paper.value),set('writer-zoom',zoom.value),set('writer-design',JSON.stringify(design)),set(archiveName,JSON.stringify(library))].every(Boolean);
   if(saved)updateState();else status.textContent='Could not keep a recovery copy; save your document.';
  }
  function tab(name){const file=name==='file';q('devWriterFileRibbon').hidden=!file;q('devWriterCanvas').hidden=file;q('devWriterFooter').hidden=file;for(const b of document.querySelectorAll('[data-writer-ribbon]'))b.setAttribute('aria-pressed',String(b.dataset.writerRibbon===name));for(const p of document.querySelectorAll('[data-writer-pane]'))p.hidden=p.dataset.writerPane!==name;if(file)backstage('recent');else reflow();}
  function backstage(view){
    q('devWriterExportPanel').hidden=view!=='export';q('devWriterRecentPanel').hidden=view!=='recent';
    q('devWriterRecent').setAttribute('aria-pressed',String(view==='recent'));q('devWriterDownloadCopy').setAttribute('aria-pressed',String(view==='export'));
    const list=q('devWriterRecentList');list.replaceChildren();
    for(const file of virtualFiles()){const b=document.createElement('button');b.type='button';b.textContent=fileLabel(file);b.onclick=()=>virtualOpen(file);list.append(b);}
    if(!list.children.length)list.textContent='No saved Word files. Use Save As to create an in-game .docx.';
  }
  const debounce=()=>{clearTimeout(timer);count();updateState();timer=setTimeout(persist,250);};
  for(const target of [title,edit]){target.addEventListener('input',debounce);target.addEventListener('blur',persist);}
  for(const control of [paper,margin,zoom])control.onchange=()=>{layout();persist();};
  for(const b of document.querySelectorAll('[data-writer-ribbon]'))b.onclick=()=>{persist();tab(b.dataset.writerRibbon);};
  q('devWriterBack').onclick=()=>tab('home');q('devWriterRecent').onclick=()=>backstage('recent');q('devWriterDownloadCopy').onclick=()=>backstage('export');q('devWriterSaveAs').onclick=pickerOpen;q('devWriterFileSave').onclick=()=>{if(quickSave())tab('home');};
  layout();count();
  document.addEventListener('selectionchange',()=>{const s=getSelection();if(s.rangeCount&&edit.contains(s.anchorNode)&&edit.contains(s.focusNode))range=s.getRangeAt(0).cloneRange();});
  function doFormat(command,value){
   const s=getSelection();
   const inside=s.rangeCount&&edit.contains(s.anchorNode)&&edit.contains(s.focusNode);
   const selection=inside?s.getRangeAt(0).cloneRange():range;
   edit.focus({preventScroll:true});if(selection&&edit.contains(selection.startContainer)&&edit.contains(selection.endContainer)){s.removeAllRanges();s.addRange(selection);}
   if(command==='undo'||command==='redo'){const back=command==='undo';history(back?undo:redo,back?redo:undo);return;}checkpoint();document.execCommand(command,false,value);reflow(true,true);debounce();
  }
  q('devWriterTools').querySelectorAll('[data-format]').forEach(b=>{b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>doFormat(...commands[b.dataset.format]);});
  q('devWriterBlock').onchange=e=>doFormat('formatBlock',e.target.value);
  q('devWriterFont').onchange=e=>doFormat('fontName',e.target.value);
  q('devWriterSize').onchange=e=>doFormat('fontSize',e.target.value);
  edit.addEventListener('paste',e=>{e.preventDefault();checkpoint();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));reflow(true,true);debounce();});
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
  function payload(){return {body:body(),plain:edit.innerText||'',paper:paper.value,margin:margin.value,design:{...design}};}
  function quickSave(){
    const items=virtualFiles(),file=items.find(x=>x.id===virtualId&&x.kind!=='note');
    if(!file){pickerOpen();return false;}
    const ok=writeVirtual({...file,...payload()});persist();
    if(ok){savedState=state();filesUI();}
    else afterSave=null;
    status.textContent=ok?'Saved in '+file.folder+' as '+fileLabel(file):'Could not update the saved file; download a copy.';
    if(ok)doneSaving();return ok;
  }
  q('devPickerClose').onclick=q('devPickerCancel').onclick=()=>{afterSave=null;dialog.close();};
  q('devPickerForm').onsubmit=e=>{
    e.preventDefault();const name=knownName(pickerName.value),format=pickerFormat.value;
    if(!name||format!=='docx'){pickerStatus.textContent='Enter a valid name and choose a format.';return;}
    const files=virtualFiles(),exists=files.find(x=>x.folder===pickerFolder&&x.format===format&&x.name.toLowerCase()===name.toLowerCase());
    if(exists&&exists.id!==virtualId&&!confirm('Replace '+fileLabel(exists)+' in '+pickerFolder+'?')){pickerStatus.textContent='No file was replaced.';return;}
    const file={id:exists?.id||crypto.randomUUID(),name,format,folder:pickerFolder,...payload()};
    if(!writeVirtual(file)){pickerStatus.textContent='Storage is full or unavailable. Download a copy instead.';return;}
    virtualId=file.id;title.value=name;savedState=state();persist();filesUI();dialog.close();tab('home');status.textContent='Saved in '+pickerFolder+' as '+fileLabel(file);doneSaving();
  };
  virtualOpen=f=>{
    persist();virtualId=f.id;const held=library.find(x=>x.virtualId===f.id);id=held?.id||'file-'+f.id;title.value=held?.title??f.name;edit.innerHTML=clean(held?.body??f.body);savedState=state(clean(f.body),f.name,f.paper||'a4',f.margin||'normal',f.design);design=designSafe(held?.design??f.design);extras?.resetView();extras?.applyDesign(design);control(margin,held?.margin??f.margin,'normal');control(paper,held?.paper??f.paper,'a4');range=null;undo.length=redo.length=0;layout();persist();tab('home');count();
  };
  q('devWriterDivider').onclick=()=>{if(range)range.collapse(false);doFormat('insertHorizontalRule');};
  q('devWriterNew').onclick=()=>confirmClose(()=>{newDocument(true);edit.focus();});
  q('devWriterDocx').onclick=()=>{persist();const safe=document.createElement('div');safe.innerHTML=body();window.AvighnaDocx.download(safe,filename(title.value,'document'),{paper:paper.value==='letter'?'Letter':'A4',margins:margin.value,design});};
  document.addEventListener('keydown',e=>{
   if(e.key.toLowerCase()!=='s'||!(e.ctrlKey||e.metaKey)||panel.hidden||q('desk').hidden)return;
   e.preventDefault();if(!dialog.open&&!document.querySelector('dialog[open]')){if(e.shiftKey)pickerOpen();else if(quickSave())tab('home');}
  });
  dialog.addEventListener('cancel',()=>{afterSave=null;});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
  extras=window.AvighnaWordExtras?.mount({
   root:panel,edit,format:doFormat,
   mutate(fn){checkpoint();fn();range=null;reflow(true);count();persist();},
   getBody:body,getPageDesign:()=>({...design}),
   setPageDesign(v){checkpoint();design=designSafe(v);extras?.applyDesign(design);persist();},
   zoom(delta){const values=[...zoom.options].map(o=>o.value);zoom.value=values[Math.max(0,Math.min(values.length-1,values.indexOf(zoom.value)+delta))];layout();persist();},
   getTitle:()=>title.value,notify:text=>{status.textContent=text;}
  });
  extras?.applyDesign(design);
  window.addEventListener('pagehide',persist);
  function fitWord(){if(panel.hidden)return;const top=Math.max(0,panel.getBoundingClientRect().top);panel.style.setProperty('--av-word-available',Math.max(200,Math.floor(innerHeight-top-2))+'px');}
  window.addEventListener('resize',()=>requestAnimationFrame(fitWord));new MutationObserver(()=>{if(panel.hidden)persist();else requestAnimationFrame(fitWord);}).observe(panel,{attributes:true,attributeFilter:['hidden']});
  requestAnimationFrame(fitWord);
  filesUI();
 }
 function mailFiles(){return virtualFiles().map(f=>({kind:'docx',id:f.id,name:fileLabel(f),folder:f.folder,body:clean(f.body),plain:f.plain||'',margin:f.margin,paper:f.paper,design:designSafe(f.design)}));}
 function mailSave(a){
  if(a?.kind!=='docx'||typeof a.body!=='string')return null;
  const title=knownName(a.name)||'Word attachment';let name=title,n=2;
  while(virtualFiles().some(f=>f.folder==='Downloads'&&f.name.toLowerCase()===name.toLowerCase()))name=title+' ('+(n++)+')';
  const file={id:crypto.randomUUID(),name,format:'docx',folder:'Downloads',body:clean(a.body),plain:String(a.plain||'').slice(0,150000),margin:a.margin,paper:a.paper,design:designSafe(a.design)};
  if(!writeVirtual(file))return null;filesUI();return fileLabel(file);
 }
 if(panel){
  window.AVFileShelf.register('word',{list:()=>allVirtualFiles().map(f=>({...f,name:fileLabel(f)})),purge(){if(!set('files',JSON.stringify(virtualFiles())))return false;filesUI();return true;},change(id,trashed){
   const file=allVirtualFiles().find(f=>f.id===id);
   if(!file||(!trashed&&virtualFiles().some(f=>f.id!==id&&f.folder===file.folder&&f.name.toLowerCase()===file.name.toLowerCase())))return false;
   if(!writeVirtual({...file,trashed}))return false;filesUI();return true;
  }});
  writer();
 }
 return {mailFiles,mailSave};
})();
