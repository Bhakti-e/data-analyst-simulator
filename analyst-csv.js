/* Dashboard exports are virtual Downloads records, independent of the real download. */
(() => {
 'use strict';
 const key='avighna-da-summary-csv-v1', folder='Downloads', base='avighna-dashboard-summary.csv';
 let records=[];
 try{const value=JSON.parse(localStorage.getItem(key));if(Array.isArray(value))records=value;}catch{}
 const available=()=>records.filter(f=>!f.trashed);
 const changed=()=>document.dispatchEvent(new Event('avighna:csv-files-changed'));
 function persist(next){
  try{localStorage.setItem(key,JSON.stringify(next));}catch{return false;}
  records=next;changed();return true;
 }
 function save(body,requested=base){
  if(typeof body!=='string')return null;
  const clean=String(requested).replace(/[^\w .()-]/g,'_').slice(0,100).replace(/\.csv$/i,'').trim()||'summary';
  const nameExists=name=>available().some(f=>f.name.toLowerCase()===name.toLowerCase());
  let name=clean+'.csv',suffix=2;
  while(nameExists(name))name=clean+' ('+suffix+++').csv';
  const record={kind:'csv',id:crypto.randomUUID(),folder,name,body,trashed:false};
  return persist([...records,record])?name:null;
 }
 function preview(record){
  const d=document.createElement('dialog');d.className='sim-mail-picker sim-mail-preview';d.setAttribute('aria-label','CSV preview');
  const title=document.createElement('h2');title.textContent=record.name;
  const close=document.createElement('button');close.type='button';close.textContent='Close preview';close.onclick=()=>d.close();
  const pre=document.createElement('pre');pre.textContent=record.body;pre.style.overflow='auto';
  d.append(title,close,pre);document.querySelector('#app-files').append(d);
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 }
 function update(id,body){
  const f=available().find(r=>r.id===id);if(!f||typeof body!=='string')return false;
  return persist(records.map(r=>r===f?{...f,body}:r));
 }
 window.AVFileShelf.register('csv',{list:()=>records,purge:()=>persist(records.filter(f=>!f.trashed)),change(id,trashed){
  const f=records.find(v=>v.id===id);
  if(!f||(!trashed&&available().some(v=>v.id!==id&&v.name.toLowerCase()===f.name.toLowerCase())))return false;
  return persist(records.map(v=>v===f?{...v,trashed}:v));
 }});
 window.AvighnaAnalystCsv={save,update,preview,list:available,mailFiles:available,mailSave:a=>a?.kind==='csv'?save(a.body,a.name):null};
})();
