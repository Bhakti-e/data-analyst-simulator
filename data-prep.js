(() => {
 const app=document.getElementById('app-prep');if(!app)return;
 const sample=[['Order','Region','Revenue'],['A-101',' West ','0120.50'],['A-101',' West ','0120.50'],['','',''],['A-102','North','89'],['A-103','South','invalid']];
 const labels={trim:'Trim text',number:'Change type to Number',blank:'Remove blank rows',dedupe:'Remove duplicate rows'};
 const key='avighna-data-prep-v1';let source=sample,steps=[],current=0,sourceName='Practice orders';
 try{const v=JSON.parse(localStorage.getItem(key));if(v?.source?.length&&Array.isArray(v.steps)){({source,steps}=v);sourceName=typeof v.sourceName==='string'?v.sourceName:JSON.stringify(source)===JSON.stringify(sample)?'Practice orders':'Saved CSV';current=steps.length;}}catch{}
 app.innerHTML=`<div class="dp-title"><strong>Data Prep Editor</strong><span>POWER QUERY PRACTICE</span><span class="dp-owner">AVIGHNA</span></div>
 <div class="dp-ribbon" aria-label="Data preparation tools">
  <div class="dp-group"><div><button type="button" id="dp-sample">Practice data</button><button type="button" id="dp-import-action">Import CSV</button><input id="dp-import" type="file" accept=".csv,text/csv" aria-label="Choose CSV file" hidden></div><small>Source</small></div>
  <div class="dp-group"><div><label for="dp-column">Column</label><select id="dp-column"></select><button type="button" data-dp="trim">Trim text</button><button type="button" data-dp="number">To number</button></div><small>Transform column</small></div>
  <div class="dp-group"><div><button type="button" data-dp="blank">Remove blanks</button><button type="button" data-dp="dedupe">Remove duplicates</button></div><small>Clean rows</small></div>
  <div class="dp-group dp-export"><div><button type="button" id="dp-export">Export CSV</button></div><small>Output</small></div>
 </div>
 <div class="dp-layout">
  <section class="dp-queries" aria-label="Current query"><div class="dp-panel-head"><h2>Queries</h2><span>1</span></div><div class="dp-query-name" id="dp-source-name"></div><p>Source data stays in your browser.</p></section>
  <section class="dp-preview" aria-label="Query preview"><div class="dp-preview-head"><div><h2>Data preview</h2><p id="dp-preview-step"></p></div><span id="dp-preview-count"></span></div><div class="dp-table" tabindex="0" aria-label="Scrollable data preview"><table aria-label="Data preview"></table></div><div class="dp-no-rows" id="dp-no-rows" hidden>No rows at this step.</div></section>
  <section class="dp-settings" aria-label="Query settings"><div class="dp-panel-head"><h2>Query settings</h2></div><div class="dp-step-header"><h3>Applied steps</h3><span id="dp-step-count"></span></div><ol id="dp-steps"></ol><button type="button" id="dp-undo">Remove last step</button></section>
 </div><p id="dp-status" role="status"></p>`;
 const $=id=>app.querySelector('#dp-'+id), table=app.querySelector('table');
 function save(){try{localStorage.setItem(key,JSON.stringify({source,steps,sourceName}));return true;}catch{return false;}}
 function parse(raw){
  const rows=[];let row=[],value='',quoted=false,closed=false;
  const cell=()=>{row.push(value);value='';closed=false;};
  const line=()=>{cell();rows.push(row);row=[];};
  for(let i=0;i<raw.length;i++){
   const c=raw[i];
   if(quoted){if(c==='"'){if(raw[i+1]==='"'){value+='"';i++;}else{quoted=false;closed=true;}}else value+=c;}
   else if(c===',')cell();
   else if(c==='\r'||c==='\n'){if(c==='\r'&&raw[i+1]==='\n')i++;line();}
   else if(c==='"'&&!value&&!closed)quoted=true;
   else if(closed||c==='"')throw Error('Invalid quoted field.');
   else value+=c;
  }
  if(quoted)throw Error('Unclosed quoted field.');
  if(value||row.length||closed)line();
  if(!rows[0]?.length||rows[0].length>60||rows.length>5001||rows[0].some(x=>!x.trim()))throw Error('Use a CSV with a header, up to 60 columns and 5,000 rows.');
  if(rows.slice(1).some(r=>r.length!==rows[0].length))throw Error('Each CSV row must have the same number of columns.');
  return rows;
 }
 function preview(until=current){
  let data=source.slice(1).map(row=>[...row]),warnings=0;
  for(const {op,col} of steps.slice(0,until)){
   if(op==='blank')data=data.filter(r=>r.some(c=>String(c).trim()!==''));
   if(op==='dedupe'){const seen=new Set();data=data.filter(r=>{const id=JSON.stringify(r);if(seen.has(id))return false;seen.add(id);return true;});}
   if(op==='trim')data.forEach(r=>{if(typeof r[col]==='string')r[col]=r[col].trim();});
   if(op==='number')data.forEach(r=>{const v=String(r[col]).trim();if(!v){r[col]='';return;}const n=Number(v);if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v)||!Number.isFinite(n)){warnings++;r[col]='';}else r[col]=n;});
  }return {data,warnings};
 }
 function render(message){
  const {data,warnings}=preview();table.replaceChildren();
  const col=$('column'),selected=col.value;
  col.replaceChildren(...source[0].map((name,i)=>new Option(name,i)));
  col.value=Number(selected)<source[0].length?selected||'0':'0';
  $('source-name').textContent=sourceName;
  $('preview-step').textContent=current===0?'Source':labels[steps[current-1]?.op]||'Transformation';
  $('preview-count').textContent=data.length+' rows · '+source[0].length+' columns';
  $('step-count').textContent=String(steps.length+1);
  $('no-rows').hidden=data.length!==0;
  const header=table.createTHead().insertRow();
  source[0].forEach((name,i)=>{
   const th=document.createElement('th'),button=document.createElement('button');th.scope='col';button.type='button';
   button.textContent=name;button.title='Select '+name+' column';button.setAttribute('aria-pressed',String(Number(col.value)===i));
   button.onclick=()=>{col.value=String(i);markColumn();};th.append(button);header.append(th);
  });
  const tbody=table.createTBody();for(const row of data.slice(0,100)){const tr=tbody.insertRow();for(const v of row){const td=tr.insertCell();td.textContent=v;if(v==='')td.dataset.empty='';}}
  markColumn();
  const list=$('steps');list.replaceChildren();['Source',...steps.map(({op,col})=>labels[op]+(op==='number'||op==='trim'?' · '+source[0][col]:''))].forEach((label,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-current',i===current?'step':'false');b.onclick=()=>{current=i;render();$('steps').querySelectorAll('button')[i].focus();};li.append(b);list.append(li);});
  $('undo').disabled=!steps.length;app.querySelectorAll('[data-dp]').forEach(b=>b.disabled=current!==steps.length||steps.length>=50);
  $('status').textContent=(message?message+' ':'')+data.length+' rows · '+source[0].length+' columns'+(data.length>100?' · preview first 100':'')+(warnings?' · '+warnings+' invalid numeric values converted to blank':'')+(current<steps.length?' · select the last step to add transformations':'');
 }
 function markColumn(){
  const selected=Number($('column').value);
  table.querySelectorAll('tr').forEach(row=>Array.from(row.cells).forEach((cell,i)=>{
   cell.classList.toggle('dp-selected-col',i===selected);
   cell.firstElementChild?.setAttribute('aria-pressed',String(i===selected));
  }));
 }
 $('column').onchange=markColumn;
 $('import-action').onclick=()=>$('import').click();
 function reset(rows,name){source=rows;sourceName=name;steps=[];current=0;render(save()?'Source loaded.':'Source loaded; not saved on this device.');}
 $('sample').onclick=()=>reset(sample,'Practice orders');
 $('import').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>1_000_000)throw Error('Choose a CSV smaller than 1 MB.');reset(parse((await file.text()).replace(/^\uFEFF/,'')),file.name);}catch(err){render(err.message);}finally{e.target.value='';}};
 app.querySelectorAll('[data-dp]').forEach(b=>{b.onclick=()=>{steps.push({op:b.dataset.dp,col:Number($('column').value)});current=steps.length;render(save()?'':'Step applied but could not be saved.');};});
 $('undo').onclick=()=>{steps.pop();current=steps.length;render(save()?'Last step removed.':'Step removed but could not be saved.');};
 $('export').onclick=()=>{const csv=[source[0],...preview().data].map(row=>row.map(v=>'"'+(typeof v==='number'?String(v):String(v).replace(/^[\s]*[=+@-]|^[\t\r\n]/,m=>"'"+m)).replaceAll('"','""')+'"').join(',')).join('\r\n');const filename='prepared-data.csv';const saved=window.AvighnaAnalystCsv?.save(csv,filename);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=saved||filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);render(saved?'Exported to Downloads and your browser.':'CSV downloaded in your browser.');};
 const nav=document.querySelector('#desk > nav');
 if(nav)new ResizeObserver(()=>{const h=nav.offsetHeight;if(h)app.style.setProperty('--dp-nav',h+'px');}).observe(nav);
 render();
})();
