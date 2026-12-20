/* Virtual user-created files only. Providers atomically toggle a browser-local trash flag. */
window.AVFileShelf=(()=>{
 const providers=new Map();
 const tags=['#daNoteDesktop','#daCodeDesktop','#xlDesktopFiles','.dax-results'];
 const bin=document.querySelector('#app-bin'), list=document.querySelector('#daBinFiles'), notice=document.querySelector('#daBinStatus');
 const drop=document.querySelector('[data-launch="bin"]');
 const emptyBin=document.querySelector('#daBinEmpty');
 let selected=null;
 function element(name,text){const e=document.createElement(name);if(text)e.textContent=text;return e;}
 function render(){
  list.replaceChildren();
  let total=0;
  for(const [kind,api] of providers)for(const f of api.list().filter(f=>f.trashed)){
   total++;
   const row=element('div');row.className='da-bin-row';
   const title=element('div');title.append(element('strong',f.name),element('small',f.folder));
   const restore=element('button','Restore');restore.type='button';
   restore.onclick=()=>{if(api.change(f.id,false)){notice.textContent=f.name+' restored to '+f.folder+'.';render();}else notice.textContent='Could not restore this file. A file with that name may already be in the original folder.';};
   row.append(title,restore);list.append(row);
  }
  emptyBin.disabled=!total;
  if(!total)list.append(element('p','Recycle Bin is empty.'));
 }
 emptyBin.onclick=()=>{
  const affected=[...providers.values()].filter(api=>api.list().some(f=>f.trashed));
  const total=affected.reduce((count,api)=>count+api.list().filter(f=>f.trashed).length,0);
  if(!total||!confirm('Permanently delete '+total+' file(s) from this simulator’s Recycle Bin?'))return;
  let success=true;for(const api of affected)if(!api.purge?.())success=false;
  notice.textContent=success?'Recycle Bin emptied.':'Some files could not be removed and are still listed.';
  select(null);render();
 };
 function select(record){
  selected=record;
  for(const input of document.querySelectorAll('.da-file-select input')){
   const checked=input.dataset.vkind===record?.kind&&input.dataset.vid===record?.id;input.checked=checked;
  }
  for(const button of document.querySelectorAll('.da-bin-context'))button.hidden=button.dataset.vkind!==record?.kind||button.dataset.vid!==record?.id;
 }
 function trash(record=selected){
  if(!record)return;
  const api=providers.get(record.kind), f=api?.list().find(v=>v.id===record.id&&!v.trashed);
  if(!f)return;
  if(api.change(f.id,true)){
   select(null);notice.textContent=f.name+' moved to Recycle Bin.';render();
   const live=document.querySelector('#daFileLive');if(live)live.textContent=f.name+' moved to Recycle Bin.';
  }
 }
 function source(b,kind,f){
  b.dataset.vkind=kind;b.dataset.vid=f.id;b.dataset.vname=f.name;
  return b;
 }
 function wrap(button,visible=true,contextual=false){
  if(!visible)return button;
  const {vkind:kind,vid:id,vname:name}=button.dataset; if(!kind||!id)return button;
  const record={kind,id};
  const holder=element('div');holder.className='da-file-select';holder.draggable=true;
  const selectLabel=element('label');selectLabel.title='Select '+name;
  const checkbox=element('input');checkbox.type='checkbox';checkbox.dataset.vkind=kind;checkbox.dataset.vid=id;
  checkbox.setAttribute('aria-label','Select '+name);
  checkbox.checked=selected?.id===id&&selected?.kind===kind;
  checkbox.onchange=()=>select(checkbox.checked?record:null);
  button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))select(record);});
  holder.addEventListener('dragstart',e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-avighna-virtual-file',JSON.stringify(record));select(record);});
  selectLabel.append(checkbox);holder.append(button,selectLabel);
  if(contextual){const action=element('button','Move to Recycle Bin');action.type='button';action.className='da-bin-context';action.dataset.vkind=kind;action.dataset.vid=id;action.hidden=!checkbox.checked;action.setAttribute('aria-label','Move '+name+' to Recycle Bin');action.onclick=()=>trash(record);holder.append(action);}
  return holder;
 }
 document.addEventListener('keydown',e=>{
  if(e.key!=='Delete'||!selected||document.querySelector('dialog[open]')||e.target?.matches('textarea,input:not([type="checkbox"]),[contenteditable]'))return;
  if(!e.target?.closest(tags.join(',')))return;
  e.preventDefault();trash();
 });
 const types=e=>Array.from(e.dataTransfer?.types||[]).includes('application/x-avighna-virtual-file');
 drop.addEventListener('dragover',e=>{if(types(e)){e.preventDefault();e.dataTransfer.dropEffect='move';drop.classList.add('da-bin-drop');}});
 drop.addEventListener('dragleave',()=>drop.classList.remove('da-bin-drop'));
 drop.addEventListener('drop',e=>{drop.classList.remove('da-bin-drop');if(!types(e))return;e.preventDefault();try{const data=JSON.parse(e.dataTransfer.getData('application/x-avighna-virtual-file'));const exists=providers.get(data.kind)?.list().some(f=>f.id===data.id&&!f.trashed);if(exists)trash(data);}catch{}});
 const register=(kind,api)=>{providers.set(kind,api);render();};
 const resetSelection=()=>select(null);
 new MutationObserver(()=>{if(!bin.hidden)render();}).observe(bin,{attributes:true,attributeFilter:['hidden']});
 return {register,source,wrap,resetSelection};
})();
