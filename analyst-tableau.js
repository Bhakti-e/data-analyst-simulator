(() => {
 const app=document.querySelector('#app-tableau');if(!app)return;
 const fields={category:['Category','dimension'],region:['Region','dimension'],order_id:['Order ID','dimension'],refunded:['Refund status','dimension'],amount:['Amount','measure'],rows:['Row count','measure']};
 const format=new Intl.NumberFormat('en',{maximumFractionDigits:2});
 const key='avighna-tableau-sheet1';
 let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
 const nav=document.querySelector('#desk > nav');
 if(nav)new ResizeObserver(()=>{const h=nav.offsetHeight;if(h)app.style.setProperty('--tableau-nav-height',h+'px');}).observe(nav);
 app.innerHTML='<div class="at-toolbar"><strong>Tableau Practice</strong><span>AVIGHNA training workspace · not Tableau Desktop</span></div><div class="at-layout"><section class="at-data" aria-label="Data pane"><h3>Data</h3><p>Current orders ledger</p><div id="at-fields"></div></section><section aria-label="Worksheet" class="at-work"><div class="at-shelves"></div><div class="at-view-options"><label>Marks <select id="at-mark"><option value="bar">Bar</option><option value="text">Text table</option></select></label><label>Measure <select id="at-aggregate"><option value="sum">Sum</option><option value="avg">Average</option><option value="count">Count</option></select></label><label>Refund filter <select id="at-filter"><option value="all">All orders</option><option value="refunded">Refunded</option><option value="kept">Not refunded</option></select></label><label>Sort <select id="at-sort"><option value="label">By label</option><option value="desc">Largest first</option><option value="asc">Smallest first</option></select></label></div><h2>Sheet 1</h2><div id="at-output" class="at-output"></div><p id="at-status" role="status"></p></section></div><div class="at-footer">Sheet 1 · Saved on this device</div>';
 const $=id=>app.querySelector('#at-'+id), sel={};
 for(const pair of [['col','Columns','category'],['row','Rows','amount']]){
  const [id,title,defaultValue]=pair;const label=document.createElement('label');label.className='at-shelf';label.textContent=title;
  const box=document.createElement('select');box.setAttribute('aria-label',title+' shelf');box.id='at-'+id;box.append(new Option('None',''));for(const [k,[name]] of Object.entries(fields))box.append(new Option(name,k));box.value=Object.hasOwn(fields,saved[id])||saved[id]===''?saved[id]:defaultValue;
  label.append(box);app.querySelector('.at-shelves').append(label);sel[id]=box;
  label.ondragover=e=>{e.preventDefault();label.classList.add('at-over');};label.ondragleave=()=>label.classList.remove('at-over');
  label.ondrop=e=>{e.preventDefault();label.classList.remove('at-over');const k=e.dataTransfer.getData('text/plain');if(Object.hasOwn(fields,k)){box.value=k;render();}};
 }
 for(const kind of ['dimension','measure']){
  const h=document.createElement('h4');h.textContent=kind==='dimension'?'Dimensions':'Measures';$('fields').append(h);
  for(const [k,[name,type]] of Object.entries(fields)){if(type!==kind)continue;const b=document.createElement('button');b.type='button';b.textContent=name;b.draggable=true;b.dataset.field=k;b.dataset.type=type;b.title='Drag to a shelf, or select to place on '+(type==='dimension'?'Columns':'Rows');b.ondragstart=e=>{e.dataTransfer.setData('text/plain',k);e.dataTransfer.effectAllowed='copy';};b.onclick=()=>{sel[type==='dimension'?'col':'row'].value=k;render();};$('fields').append(b);}
 }
 for(const k of ['mark','aggregate','filter','sort']){const el=$(k);if([...el.options].some(o=>o.value===saved[k]))el.value=saved[k];}
 for(const el of app.querySelectorAll('select'))el.onchange=render;
 function render(){
  const col=sel.col.value,row=sel.row.value,mode=$('mark').value,aggregate=$('aggregate').value,filter=$('filter').value,sort=$('sort').value;
  try{localStorage.setItem(key,JSON.stringify({col,row,mark:mode,aggregate,filter,sort}));}catch{}
  const output=$('output');output.replaceChildren();const status=$('status');
  const chosen=[col,row].filter(Boolean),dimensions=chosen.filter(k=>fields[k][1]==='dimension'),measures=chosen.filter(k=>fields[k][1]==='measure');
  if(measures.length!==1||dimensions.length>1){status.textContent='Choose one measure and, optionally, one dimension. Use either shelf for each.';return;}
  const dim=dimensions[0],metric=measures[0],operation=metric==='rows'?'count':aggregate;
  const source=window.avighnaDashboardRows?.()||[];const rows=source.filter(r=>filter==='all'||(filter==='refunded'?(Number(r.refunded)===1):(Number(r.refunded)===0)));
  const grouped=new Map();
  for(const r of rows){const v=metric==='rows'?1:Number(r[metric]);if(!Number.isFinite(v))continue;const name=dim==='refunded'?(Number(r.refunded)===1?'Refunded':'Not refunded'):dim?String(r[dim]??'(Missing)'):'All orders';const g=grouped.get(name)||[0,0];g[0]+=v;g[1]++;grouped.set(name,g);}
  const points=[...grouped].map(([name,[sum,count]])=>[name,operation==='avg'?sum/count:operation==='count'?count:sum]).sort((a,b)=>sort==='label'?a[0].localeCompare(b[0]):sort==='desc'?b[1]-a[1]:a[1]-b[1]);
  if(!points.length){status.textContent='No matching rows in the current ledger.';return;}
  const cap=points.slice(0,60);const title=document.createElement('h3');title.textContent=operation.toUpperCase()+'('+fields[metric][0]+')'+(dim?' by '+fields[dim][0]:'');output.append(title);
  if(mode==='text'){
   const table=document.createElement('table'),header=table.createTHead().insertRow();for(const label of [dim?fields[dim][0]:'Group',fields[metric][0]]){const th=document.createElement('th');th.scope='col';th.textContent=label;header.append(th);}
   const body=table.createTBody();for(const [name,value] of cap){const tr=body.insertRow();tr.insertCell().textContent=name;tr.insertCell().textContent=format.format(value);}output.append(table);
  }else{
   const bars=document.createElement('ul');bars.className='at-bars'+(col===dim?' at-vertical':'');bars.setAttribute('aria-label',title.textContent);const max=Math.max(...cap.map(([,v])=>Math.abs(v)),1);
   for(const [name,value] of cap){const item=document.createElement('li'),label=document.createElement('span'),track=document.createElement('div'),mark=document.createElement('i'),val=document.createElement('strong');label.textContent=name;track.className='at-track';mark.style.setProperty('--at-level',Math.abs(value)/max*100+'%');mark.setAttribute('aria-hidden','true');if(value<0)mark.className='at-negative';val.textContent=format.format(value);track.append(mark);item.append(label,track,val);bars.append(item);}output.append(bars);
  }
  status.textContent=rows.length+' source rows after filter · '+points.length+' mark'+(points.length===1?'':'s')+(points.length>60?' · first 60 shown':'');
 }
 new MutationObserver(()=>{if(!app.hidden)render();}).observe(app,{attributes:true,attributeFilter:['hidden']});
 render();
})();
