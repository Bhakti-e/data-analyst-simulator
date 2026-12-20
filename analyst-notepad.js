window.AvighnaAnalystNotes=(()=>{
 const key='avighna-da-notepad-files-v1', folders=['Desktop','Documents','Downloads'];
 const $=id=>document.getElementById(id);
 let files=[], current=null, home=null, box=null, tabs=[], selected=null;
 try {const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved))files=saved.filter(f=>f&&typeof f.id==='string'&&typeof f.name==='string'&&typeof f.body==='string'&&folders.includes(f.folder));}catch{}
 const make=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
 const tabName=(tab,i)=>tab.file?.name||('Untitled'+(i===0?'':' '+(i+1))+'.txt');
 function status(){
  const text=box.value.slice(0,box.selectionStart), lines=text.split('\n');
  $('daNoteStats').textContent='Ln '+lines.length+', Col '+(lines.at(-1).length+1)+' · '+[...box.value].length+' characters';
 }
 function drawTabs(){
  const host=$('daNoteTabs');host.replaceChildren();
  tabs.forEach((tab,i)=>{
   const row=make('span'), name=tabName(tab,i), b=make('button',name), x=make('button','×');
   row.className='da-note-tab';b.type=x.type='button';b.setAttribute('aria-pressed',String(tab===selected));b.onclick=()=>select(tab);
   x.className='da-note-tab-close';x.setAttribute('aria-label','Close '+name);x.onclick=()=>{
    if(tab.text!==(tab.file?.body||'')&&!confirm('Close this tab and discard its unsaved changes?'))return;
    closeTabs(v=>v===tab);box.focus();
   };row.append(b,x);host.append(row);
  });
 }
 function select(tab){selected=tab;current=tab.file;box.value=tab.text;drawTabs();status();}
 function openTab(file=null){
  let tab=file&&tabs.find(t=>t.file?.id===file.id);
  if(!tab){tab={file,text:file?.body||''};tabs.push(tab);}
  select(tab);
 }
 function closeTabs(test){
  const index=tabs.indexOf(selected), closing=test(selected);
  tabs=tabs.filter(t=>!test(t));if(!tabs.length){openTab();return;}
  if(closing)select(tabs[Math.min(tabs.length-1,index)]);else drawTabs();
 }
 function lists(){
  for(const [id,filter] of [['daNoteDesktop','Desktop'],['daNoteFiles',null]]) {
   const host=$(id);host.replaceChildren();
   for(const f of files.filter(f=>!f.trashed&&(!filter||f.folder===filter))){
    const b=make('button');b.type='button';b.className='da-note-file';b.title='Open '+f.folder+'/'+f.name;
    let icon=make('span');icon.className='da-paper';icon.setAttribute('aria-hidden','true');
    b.append(icon,make('span',f.name));if(!filter)b.append(make('small',f.folder));
    b.onclick=()=>{openTab(f);home('notepad');};const shelf=window.AVFileShelf;shelf.source(b,'notes',f);host.append(shelf.wrap(b,!!filter,!!filter));
   }
   host.hidden=!host.children.length;
  }
 }
 function commit(folder,name){
  const clean=name.trim().replace(/\.txt$/i,'');
  if(!clean||/[\\/:*?"<>|\u0000-\u001f]/.test(clean)){ $('daNoteError').textContent='Enter a valid file name.';return false; }
  const final=clean+'.txt';
  const existing=files.find(f=>!f.trashed&&f.folder===folder&&f.name.toLowerCase()===final.toLowerCase());
  if(existing&&existing.id!==current?.id&&!confirm('Replace '+existing.name+' in '+folder+'?'))return false;
  const f={id:existing?.id||globalThis.crypto?.randomUUID?.()||Date.now().toString(36),folder,name:final,body:box.value};
  const next=[...files.filter(x=>x.id!==f.id),f].sort((a,b)=>a.name.localeCompare(b.name));
  try{localStorage.setItem(key,JSON.stringify(next));}catch{const msg='Could not save. This browser may have run out of storage.';$('daNoteError').textContent=msg;$('daNoteMessage').textContent=msg;return false;}
  files=next;const active=selected;closeTabs(tab=>tab!==active&&tab.file?.id===f.id);
  active.file=f;active.text=f.body;select(active);lists();$('daNoteMessage').textContent='Saved to '+folder+'.';return true;
 }
 function save(as=false){
  if(current&&!current.trashed&&!as){commit(current.folder,current.name);return;}
  $('daNoteFolder').value=current?.folder||'Desktop';$('daNoteName').value=current?.name||'Untitled.txt';$('daNoteError').textContent='';
  $('daNoteSave').showModal();$('daNoteName').select();
 }
 function mount(open){
  home=open;box=$('daNoteBody');
  if(!box)return;
  const panel=$('app-notepad');
  panel.addEventListener('click',e=>{const b=e.target.closest('[data-note-action]');if(!b)return;const m=b.closest('details');if(m)m.open=false;
   switch(b.dataset.noteAction){
    case 'new':openTab();$('daNoteMessage').textContent='';box.focus();break;
    case 'save':save();break;
    case 'save-as':save(true);break;
    case 'all':box.focus();box.select();break;
    case 'wrap':box.wrap=box.wrap==='off'?'soft':'off';box.classList.toggle('no-wrap',box.wrap==='off');b.setAttribute('aria-pressed',String(box.wrap!=='off'));break;
    case 'theme':panel.classList.toggle('note-light');b.setAttribute('aria-pressed',String(panel.classList.contains('note-light')));break;
   }
  });
  document.addEventListener('keydown',e=>{if(!panel.hidden&&!$('desk').hidden&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(!$('daNoteSave').open)save(e.shiftKey);}});
  box.addEventListener('input',()=>{selected.text=box.value;status();});for(const name of ['select','keyup','pointerup','focus'])box.addEventListener(name,status);
  $('daNoteForm').onsubmit=e=>{e.preventDefault();if(commit($('daNoteFolder').value,$('daNoteName').value))$('daNoteSave').close();};
  $('daNoteCancel').onclick=()=>$('daNoteSave').close();
  window.AVFileShelf.register('notes',{list:()=>files,purge(){
   const next=files.filter(f=>!f.trashed);try{localStorage.setItem(key,JSON.stringify(next));}catch{return false;}
   const removed=new Set(files.filter(f=>f.trashed).map(f=>f.id));files=next;closeTabs(t=>removed.has(t.file?.id));lists();return true;
  },change(id,trashed){
   const f=files.find(f=>f.id===id);if(!f||(!trashed&&files.some(g=>g.id!==id&&!g.trashed&&g.folder===f.folder&&g.name.toLowerCase()===f.name.toLowerCase())))return false;
   if(trashed&&tabs.some(t=>t.file?.id===id&&t.text!==f.body)&&!confirm('Move this file to Recycle Bin and discard its unsaved tab changes?'))return false;
   const next=files.map(g=>g.id===id?{...g,trashed}:g);try{localStorage.setItem(key,JSON.stringify(next));}catch{return false;}
   files=next;if(trashed)closeTabs(t=>t.file?.id===id);lists();return true;
  }});
  openTab();lists();status();
 }
 function mailSave(attachment){
  if(typeof attachment?.body!=='string')return null;
  const title=String(attachment.name||'Office note.txt').replace(/\.txt$/i,'').replace(/[\\/:*?"<>|]/g,'_').slice(0,75)||'Office note';let name=title+'.txt',n=2;
  while(files.some(f=>!f.trashed&&f.folder==='Downloads'&&f.name.toLowerCase()===name.toLowerCase())) name=title+' ('+n+++').txt';
  const f={id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36),folder:'Downloads',name,body:attachment.body.slice(0,50000)};
  const next=[...files,f];try{localStorage.setItem(key,JSON.stringify(next));}catch{return null;}
  files=next;lists();return name;
 }
 return {mount,mailFiles:()=>files.filter(f=>!f.trashed).map(f=>({kind:'txt',id:f.id,name:f.name,folder:f.folder,body:f.body})),mailSave};
})();
