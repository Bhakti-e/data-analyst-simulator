(() => {
 const app=document.getElementById('app-prep');if(!app)return;
 const sample=[['Order','Region','Revenue'],['A-101',' West ','0120.50'],['A-101',' West ','0120.50'],['','',''],['A-102','North','89'],['A-103','South','invalid']];
 const labels={trim:'Trim text',number:'Change type to Number',blank:'Remove blank rows',dedupe:'Remove duplicate rows'};
 const key='avighna-data-prep-v1';let source=sample,steps=[],current=0;
 try{const v=JSON.parse(localStorage.getItem(key));if(v?.source?.length&&Array.isArray(v.steps)){({source,steps}=v);current=steps.length;}}catch{}
 app.innerHTML='<div class="dp-title"><strong>Data Prep</strong><span>Power Query-style practice · in-game only</span></div><div class="dp-ribbon"><button type="button" id="dp-sample">Load practice data</button><label>Import CSV <input id="dp-import" type="file" accept=".csv,text/csv"></label><label>Column <select id="dp-column"></select></label><button type="button" data-dp="trim">Trim text</button><button type="button" data-dp="number">Number</button><button type="button" data-dp="blank">Remove blanks</button><button type="button" data-dp="dedupe">Remove duplicates</button><button type="button" id="dp-export">Export CSV</button></div><div class="dp-layout"><div class="dp-table" tabindex="0"><table aria-label="Data preview"></table></div><aside><h3>Applied steps</h3><ol id="dp-steps"></ol><button type="button" id="dp-undo">Remove last step</button></aside></div><p id="dp-status" role="status"></p>';
 const $=id=>app.querySelector('#dp-'+id), table=app.querySelector('table');
 function save(){try{localStorage.setItem(key,JSON.stringify({source,steps}));return true;}catch{return false;}}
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
  const header=table.createTHead().insertRow();for(const name of source[0]){const th=document.createElement('th');th.scope='col';th.textContent=name;header.append(th);}
  const tbody=table.createTBody();for(const row of data.slice(0,100)){const tr=tbody.insertRow();for(const v of row){const td=tr.insertCell();td.textContent=v;}}
  const col=$('column'),selected=col.value;col.replaceChildren(...source[0].map((name,i)=>new Option(name,i)));if(Number(selected)<source[0].length)col.value=selected||'0';
  const list=$('steps');list.replaceChildren();['Source',...steps.map(({op,col})=>labels[op]+(op==='number'||op==='trim'?' · '+source[0][col]:''))].forEach((label,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-current',i===current?'step':'false');b.onclick=()=>{current=i;render();$('steps').querySelectorAll('button')[i].focus();};li.append(b);list.append(li);});
  $('undo').disabled=!steps.length;app.querySelectorAll('[data-dp]').forEach(b=>b.disabled=current!==steps.length||steps.length>=50);
  $('status').textContent=(message?message+' ':'')+data.length+' rows · '+source[0].length+' columns'+(data.length>100?' · preview first 100':'')+(warnings?' · '+warnings+' invalid numeric values converted to blank':'')+(current<steps.length?' · select the last step to add transformations':'');
 }
 function reset(rows){source=rows;steps=[];current=0;render(save()?'Source loaded.':'Source loaded; not saved on this device.');}
 $('sample').onclick=()=>reset(sample);
 $('import').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>1_000_000)throw Error('Choose a CSV smaller than 1 MB.');reset(parse((await file.text()).replace(/^\uFEFF/,'')));}catch(err){render(err.message);}finally{e.target.value='';}};
 app.querySelectorAll('[data-dp]').forEach(b=>{b.onclick=()=>{steps.push({op:b.dataset.dp,col:Number($('column').value)});current=steps.length;render(save()?'':'Step applied but could not be saved.');};});
 $('undo').onclick=()=>{steps.pop();current=steps.length;render(save()?'Last step removed.':'Step removed but could not be saved.');};
 $('export').onclick=()=>{const csv=[source[0],...preview().data].map(row=>row.map(v=>'"'+(typeof v==='number'?String(v):String(v).replace(/^[\s]*[=+@-]|^[\t\r\n]/,m=>"'"+m)).replaceAll('"','""')+'"').join(',')).join('\r\n');const filename='prepared-data.csv';const saved=window.AvighnaAnalystCsv?.save(csv,filename);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=saved||filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);render(saved?'Exported to Downloads and your browser.':'CSV downloaded in your browser.');};
 render();
})();
