/* Offline range operations for the analyst workbook. No shell, formulas eval, or network. */
((global)=>{
'use strict';
const MAX=100,LIMIT=160;
const formats=new Set(['general','number','currency','percent']);
const alignments=new Set(['left','center','right']);
const fonts=new Set(['Aptos','Calibri','Arial','Georgia','Times New Roman','Courier New','Verdana','sans-serif','serif','monospace']);
const address=(r,c)=>{let s='';for(let n=c+1;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s+(r+1);};
const safe=(v)=>String(v??'').slice(0,LIMIT);
function goodRange(r){return r&&[r.r1,r.r2,r.c1,r.c2].every(n=>Number.isInteger(n)&&n>=0&&n<MAX)&&r.r1<=r.r2&&r.c1<=r.c2;}
function each(r,fn){for(let row=r.r1;row<=r.r2;row++)for(let c=r.c1;c<=r.c2;c++)fn(row,c);}
function sameRange(a,b){return a&&b&&a.r1===b.r1&&a.r2===b.r2&&a.c1===b.c1&&a.c2===b.c2;}
function rich(sheet){return sheet.meta.rich??(sheet.meta.rich={});}
function write(map,key,value){if(value===undefined||value==='')delete map[key];else map[key]=value;}
function parseCSV(raw){
 const text=String(raw??'').replace(/^\uFEFF/,'');if(text.length>500000)throw Error('Choose a CSV under 500,000 characters.');
 const rows=[]; let row=[],field='',quoted=false,afterQuote=false,started=false;
 function endField(){row.push(safe(field));if(row.length>MAX)throw Error('The CSV has more than 100 columns.');field='';afterQuote=false;started=false;}
 function endRow(){endField();rows.push(row);if(rows.length>MAX)throw Error('The CSV has more than 100 rows.');row=[];}
 for(let i=0;i<text.length;i++){const ch=text[i];
   if(quoted){if(ch==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;afterQuote=true;}}else field+=ch;continue;}
   if(ch===','){endField();continue;}
   if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;endRow();continue;}
   if(afterQuote)throw Error('Unexpected content after a quoted CSV field.');
   if(ch==='"'){if(started)throw Error('Wrap fields containing quotes in double quotes.');quoted=true;started=true;continue;}
   started=true;field+=ch;
 }
 if(quoted)throw Error('A quoted CSV field was not closed.');
 if(started||afterQuote||row.length)endRow();
 return rows;
}
function capture(sheet,r,key=address){
 const extras=sheet.meta.rich??{},data=[];
 for(let y=r.r1;y<=r.r2;y++){const cells=[];for(let x=r.c1;x<=r.c2;x++){const a=key(y,x),s=extras.styles?.[a];
  cells.push({value:sheet.cells[a]??'',style:s?{...s}:undefined,note:extras.notes?.[a]});}data.push(cells);}
 return data;
}
function place(sheet,rows,y,x,key=address){
 const extra=rich(sheet),styles=extra.styles??(extra.styles={}),notes=extra.notes??(extra.notes={});
 for(let r=0;r<rows.length;r++)for(let c=0;c<rows[r].length;c++){
  if(y+r>=MAX||x+c>=MAX)continue;const a=key(y+r,x+c),item=rows[r][c];
  write(sheet.cells,a,item.value);write(styles,a,item.style?{...item.style}:undefined);write(notes,a,item.note);
 }
}
function applyFormat(sheet,r,patch,key=address){
 const ex=rich(sheet),styles=ex.styles??(ex.styles={});
 each(r,(y,x)=>{const a=key(y,x);styles[a]={...(styles[a]||{}),...patch};});
}
function transformData(sheet,r,action,key=address){
 if(r.r2<=r.r1)throw Error('Select a header row and at least one data row.');
 const all=capture(sheet,r,key),header=all.shift();
 if(all.some(row=>row.some(item=>item.value.startsWith('='))))throw Error('This tool reorders values only. Select a range without formulas.');
 const num=v=>v.trim()!==''&&Number.isFinite(Number(v));
 const sign=action==='sort-desc'?-1:1;
 let changed=0,data=all;
 if(action==='remove-duplicates'){
  const seen=new Set();
  data=all.filter(row=>{const raw=row.map(c=>c.value.trim().toLocaleLowerCase());if(raw.every(v=>!v))return false;const hash=JSON.stringify(raw);if(seen.has(hash)){changed++;return false;}seen.add(hash);return true;});
  while(data.length<all.length)data.push(header.map(()=>({value:''})));
 }else{
  data=all.slice().sort((a,b)=>{const x=a[0].value,y=b[0].value;
   if(!x.trim()||!y.trim())return x.trim()===y.trim()?0:x.trim()?-1:1;
   return sign*(num(x)&&num(y)?Number(x)-Number(y):x.localeCompare(y,undefined,{numeric:true,sensitivity:'base'}));
  });
 }
 place(sheet,[header,...data],r.r1,r.c1,key);return changed;
}
const pure={address,parseCSV,capture,place,applyFormat,transformData};
if(typeof module!=='undefined'&&module.exports)module.exports=pure;
if(!global.document)return;
function attach(root,api){
 if(!root||!api||root.dataset.wbRibbonReady)return;root.dataset.wbRibbonReady='true';
 const d=global.document,$=id=>d.getElementById(id),key=(r,c)=>api.address(r,c);
 const tools='[data-wb-action]';
 const allowed=new Set(['bold','italic','underline','font','font-size','fill','color','align','align-left','align-center','align-right','number','copy','cut','paste','clear','undo','table','chart','sort-asc','sort-desc','filter','clear-filter','remove-duplicates','import-csv','note','find']);
 let clipboard=null,dialog=null,lastFind='';
 const setStatus=m=>{const node=$('workbook-ribbon-status')||$('sheetStatus');if(node)node.textContent=m;};
 const controlStatus=m=>{if(m)setStatus(m);};
 const chosen=()=>{const r=api.range();if(!goodRange(r))throw Error('Select a range first.');return r;};
 const display=(r,c)=>String(api.display?.(r,c)??api.read(r,c)??'');
 function validColor(v){return /^#[\da-f]{6}$/i.test(v||'');}
 function namedPatch(code,control,start){
  const value=control.value;
  if(['bold','italic','underline'].includes(code))return {[code]:!start[code]};
  if(code==='font'&&fonts.has(value))return {font:value};
  if(code==='font-size'){const n=Number(value);if(Number.isInteger(n)&&n>=8&&n<=48)return {size:n};}
  if(code==='fill'||code==='color'){const color=control.dataset.color||value;if(validColor(color))return {[code]:color};if(!color&&code==='fill')return {fill:start.fill?'':'#fff0b3'};}
  if(code==='number'&&formats.has(value))return {number:value};
  const align=code==='align'?value:code.startsWith('align-')?code.slice(6):'';
  if(alignments.has(align))return {align};
  return null;
 }
 function showDialog(title,label,value,multiple,callback){
  if(!dialog){
   dialog=d.createElement('dialog');dialog.className='wb-dialog';dialog.setAttribute('aria-label','Workbook operation');root.append(dialog);
  }
  if(dialog.open)dialog.close();dialog.replaceChildren();
  const f=d.createElement('form'),h=d.createElement('h3'),l=d.createElement('label'),entry=d.createElement(multiple?'textarea':'input'),notice=d.createElement('p'),buttons=d.createElement('div'),cancel=d.createElement('button'),apply=d.createElement('button');
  f.className='wb-dialog-form';h.textContent=title;l.textContent=label;entry.value=value||'';entry.maxLength=multiple?500000:250;entry.spellcheck=false;entry.rows=7;l.append(entry);notice.setAttribute('role','status');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>dialog.close();apply.type='submit';apply.textContent=title==='Find in sheet'?'Find next':'Apply';buttons.append(cancel,apply);f.append(h,l,notice,buttons);dialog.append(f);
  f.onsubmit=e=>{e.preventDefault();try{const ok=callback(entry.value);if(ok!==false)dialog.close();else notice.textContent='No matching cell. Try another term.';}catch(err){notice.textContent=err.message;}};
  dialog.showModal();entry.focus();entry.select();
 }
 function run(action,control){
  if(!allowed.has(action))return;
  const r=chosen();
  const start=api.sheet().meta.rich?.styles?.[key(r.r1,r.c1)]??{};
  const patch=namedPatch(action,control,start);
  if(patch){api.mutate('Format range',sheet=>applyFormat(sheet,r,patch,key));controlStatus('Formatted '+key(r.r1,r.c1)+(r.r1===r.r2&&r.c1===r.c2?'':':'+key(r.r2,r.c2))+'.');return;}
  if(action==='undo'){api.undo();return;}
  if(action==='copy'||action==='cut'){
    clipboard=capture(api.sheet(),r,key);
    if(action==='cut')api.mutate('Cut range',s=>place(s,clipboard.map(row=>row.map(()=>({value:''}))),r.r1,r.c1,key));
    controlStatus((action==='cut'?'Cut':'Copied')+' to the in-game clipboard.');return;
  }
  if(action==='paste'){
    if(!clipboard){controlStatus('Nothing in the in-game clipboard yet.');return;}
    if(r.r1+clipboard.length>MAX||r.c1+Math.max(...clipboard.map(row=>row.length))>MAX){controlStatus('The pasted range would extend beyond the sheet.');return;}
    api.mutate('Paste range',s=>place(s,clipboard,r.r1,r.c1,key));controlStatus('Pasted in the workbook.');return;
  }
  if(action==='clear'){api.mutate('Clear contents',s=>each(r,(y,x)=>delete s.cells[key(y,x)]));controlStatus('Cleared values. Formatting and notes are kept.');return;}
  if(action==='table'||action==='chart'){
    if(r.r2<=r.r1||r.c2<=r.c1){controlStatus('Select a header row and at least two columns of data.');return;}
    const kind=control.dataset.kind==='line'?'line':'column';
    if(action==='chart'&&!chartData(r,display).length){controlStatus('The second selected column must contain numeric values.');return;}
    api.mutate(action==='table'?'Insert table':'Insert chart',s=>{const m=rich(s),group=action==='table'?'tables':'charts';m[group]=[...(m[group]||[]).filter(x=>!sameRange(x.range,r)||(action==='chart'&&x.kind!==kind)),{range:{...r},...(action==='chart'?{kind}:{})}].slice(-12);});
    controlStatus(action==='table'?'Styled the selected range as a table.':'Inserted a '+kind+' chart using the first two columns.');return;
  }
  if(['sort-asc','sort-desc','remove-duplicates'].includes(action)){
    let removed=0;api.mutate(action==='remove-duplicates'?'Remove duplicates':'Sort range',s=>{removed=transformData(s,r,action,key);});
    controlStatus(action==='remove-duplicates'?removed+' duplicate data rows removed.':'Sorted data by the leftmost selected column; kept the first row as a header.');return;
  }
  if(action==='filter'||action==='clear-filter'){
    const existing=api.sheet().meta.rich?.filter;
    if(action==='clear-filter'){api.mutate('Clear filter',s=>{delete rich(s).filter;});controlStatus('Cleared the filter.');return;}
    if(r.r2<=r.r1){controlStatus('Select a header and at least one data row first.');return;}
    showDialog('Filter rows','Keep data rows containing this text in any selected column. Leave blank to clear.',existing?.query||'',false,query=>{
     const q=query.trim().slice(0,100);api.mutate('Filter rows',s=>{if(q)rich(s).filter={range:{...r},query:q};else delete rich(s).filter;});controlStatus(q?'Showing rows matching “'+q+'”.':'Cleared the filter.');
    });return;
  }
  if(action==='import-csv'){
    const load=raw=>{const parsed=parseCSV(raw);if(!parsed.length)throw Error('Enter or choose CSV data first.');
      if(r.r1+parsed.length>MAX||r.c1+Math.max(...parsed.map(row=>row.length))>MAX)throw Error('This import would extend beyond the 100×100 grid.');
      api.mutate('Import CSV',s=>{parsed.forEach((row,i)=>row.forEach((v,j)=>write(s.cells,key(r.r1+i,r.c1+j),/^[=+\-@\t\r]/.test(v)&&!/^-\d+(\.\d+)?$/.test(v)?safe("'"+v):v)));});controlStatus('Imported '+parsed.length+' rows into the selected area. CSV formulas are treated as text.');
    };
    if(control.type==='file'){const file=control.files?.[0];if(file)file.text().then(load).catch(e=>controlStatus(e.message));control.value='';}
    else showDialog('Import CSV','Paste comma-separated data. It replaces cells starting at '+key(r.r1,r.c1)+'.','',true,load);return;
  }
  if(action==='note'){
    const a=key(r.r1,r.c1);showDialog('Cell note','Note for '+a+'. Leave blank to remove it.',api.sheet().meta.rich?.notes?.[a]||'',true,text=>{api.mutate('Cell note',s=>{const m=rich(s);write(m.notes??(m.notes={}),a,text.trim().slice(0,250));});controlStatus(text.trim()?'Note saved on '+a+'.':'Note removed from '+a+'.');});return;
  }
  if(action==='find'){
    showDialog('Find in sheet','Find the next cell containing this text.',lastFind,false,phrase=>{
     const q=phrase.trim().toLocaleLowerCase();if(!q)return false;lastFind=phrase;const start=r.r1*MAX+r.c1;
     for(let i=1;i<=MAX*MAX;i++){const n=(start+i)%(MAX*MAX),y=Math.floor(n/MAX),x=n%MAX;if(display(y,x).toLocaleLowerCase().includes(q)){api.select(y,x);controlStatus('Found in '+key(y,x)+'.');return true;}}return false;
    });
  }
 }
 function chartData(r,read){const points=[];for(let y=r.r1+1;y<=r.r2&&points.length<20;y++){const label=read(y,r.c1).trim(),raw=read(y,r.c1+1).trim().replace(/[$,]/g,'');if(raw&&Number.isFinite(Number(raw)))points.push([label||'Row '+(y+1),Number(raw)]);}return points;}
 const svgNS='http://www.w3.org/2000/svg';
 const svg=(name,attrs,parent)=>{const node=d.createElementNS(svgNS,name);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));parent?.append(node);return node;};
 function chartWidget(item,index){
   const points=chartData(item.range,display);if(!points.length)return null;
   const card=d.createElement('article'),h=d.createElement('h3'),info=d.createElement('p'),remove=d.createElement('button'),table=d.createElement('details'),summary=d.createElement('summary'),counts=d.createElement('ul');
   card.className='wb-chart-card';h.textContent=(item.kind==='line'?'Line':'Column')+' chart · '+(display(item.range.r1,item.range.c1+1)||'Values');
   remove.type='button';remove.textContent='Remove chart';remove.onclick=()=>api.mutate('Remove chart',s=>rich(s).charts.splice(index,1));
   const art=svg('svg',{viewBox:'0 0 490 190',role:'img','aria-label':h.textContent},null);
   const min=Math.min(0,...points.map(p=>p[1])),max=Math.max(0,...points.map(p=>p[1])),height=137;
   const x=i=>45+(i+.5)*425/points.length,y=v=>12+(max-v)*height/(max-min||1);
   svg('line',{x1:39,x2:470,y1:y(0),y2:y(0),stroke:'#6a8198'},art);
   if(item.kind==='line')svg('polyline',{points:points.map((p,i)=>x(i)+','+y(p[1])).join(' '),fill:'none',stroke:'#1267ab','stroke-width':3},art);
   points.forEach(([label,v],i)=>{
    const xx=x(i),yy=y(v),bw=Math.min(35,390/points.length);
    if(item.kind==='line')svg('circle',{cx:xx,cy:yy,r:3.7,fill:'#1267ab'},art);
    else svg('rect',{x:xx-bw/2,y:Math.min(yy,y(0)),width:bw,height:Math.max(1,Math.abs(y(0)-yy)),rx:2,fill:'#2186aa'},art);
    if(points.length<=8){const t=svg('text',{x:xx,y:172,'text-anchor':'middle',fill:'#263e56','font-size':11},art);t.textContent=label.slice(0,12);}
    const li=d.createElement('li');li.textContent=label+': '+v;counts.append(li);
   });
   summary.textContent='Chart data';table.append(summary,counts);
   info.textContent=points.length+' plotted rows · first 20 numeric rows selected';
   card.append(h,art,info,table,remove);return card;
 }
 function render(){
  const extras=api.sheet().meta.rich??{},tbody=$('sheetBody');if(!tbody)return;
  const rows=[...tbody.children];
  rows.forEach(row=>{if(row.dataset.wbFilterHidden==='true'){row.hidden=false;delete row.dataset.wbFilterHidden;}});
  const filter=extras.filter;
  if(filter&&goodRange(filter.range)&&typeof filter.query==='string'&&filter.query){
   const r=filter.range,q=filter.query.toLocaleLowerCase();
   for(let y=r.r1+1;y<=r.r2;y++){let match=false;for(let x=r.c1;x<=r.c2;x++)if(display(y,x).toLocaleLowerCase().includes(q)){match=true;break;}
    if(!match&&rows[y]){rows[y].hidden=true;rows[y].dataset.wbFilterHidden='true';}}
  }
  for(const td of tbody.querySelectorAll('.wb-table-head,.wb-table-band'))td.classList.remove('wb-table-head','wb-table-band');
  for(const t of extras.tables||[])if(goodRange(t.range))each(t.range,(y,x)=>{const td=rows[y]?.querySelector('input[aria-label="Cell '+key(y,x)+'"]')?.closest('td');if(td)td.classList.add(y===t.range.r1?'wb-table-head':'wb-table-band');});
  const out=$('workbook-ribbon-output');if(out){out.replaceChildren();(extras.charts||[]).forEach((t,i)=>{if(goodRange(t.range)){const widget=chartWidget(t,i);if(widget)out.append(widget);}});out.hidden=!out.childElementCount;}
 }
 function dispatch(control){try{run(control.dataset.wbAction,control);}catch(e){controlStatus(e.message);}}
 root.addEventListener('click',e=>{const control=e.target.closest(tools);if(control&&root.contains(control)&&control.tagName==='BUTTON')dispatch(control);});
 root.addEventListener('change',e=>{const control=e.target.closest(tools);if(control&&root.contains(control))dispatch(control);});
 d.addEventListener('avighna:sheet-change',render);render();
}
global.AvighnaWorkbookRibbon={attach,...pure};
const mount=()=>attach(global.document.querySelector('#app-sheets'),global.AvighnaWorkbook);
if(global.document.readyState==='loading')global.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
global.document.addEventListener('avighna:workbook-ready',mount);
})(typeof window==='undefined'?globalThis:window);
