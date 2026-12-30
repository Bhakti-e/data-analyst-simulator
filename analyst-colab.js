(() => {
 'use strict';
 const root=document.getElementById('app-colab');if(!root)return;
 const dbKey='avighna-analyst-colab-v2',oldKey='avighna-analyst-colab-v1',maxCells=60,maxCode=50000,limit=100;
 const $=id=>document.getElementById(id),el=(tag,label,cls)=>{const n=document.createElement(tag);if(label!==undefined)n.textContent=label;if(cls)n.className=cls;return n;};
 const btn=(label,fn,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;return b;};
 const cell=(kind='code',source='')=>({id:crypto.randomUUID(),kind,source,count:null,output:null});
 const examples=[
  ['▤','Sales ledger analysis','Check refunds and compare product categories.',[
   ['markdown','# Sales ledger quick analysis\nCompare refunds by category with the practice ledger.'],['code','print("Ledger rows:", len(df))\ndf.head(3)'],['code','refunds = df[df["refunded"] == 1]\nrefunds.groupby("category")["amount"].sum().sort_values(ascending=False)']]],
  ['◈','Python warm-up','Run a cell and reuse a variable in the next one.',[
   ['markdown','# Welcome to the notebook\nPress Shift + Enter to run Python.'],['code','amounts = [120, 250, 180]\nsum(amounts)'],['code','average = sum(amounts) / len(amounts)\nprint("Average:", round(average, 2))']]],
  ['▥','Visualize the ledger','Chart totals with pandas and Matplotlib.',[
   ['markdown','# Sales by category\nRun the code cell to plot the category totals.'],['code','import matplotlib.pyplot as plt\n(df.groupby("category")["amount"].sum()).plot.bar(color="#82b3f4", title="Sales by category")\nplt.ylabel("Amount")\nplt.tight_layout()\nplt.show()']]],
  ['≋','Clean a dataset','Find duplicate IDs and inspect the original rows.',[
   ['markdown','# Duplicate-entry review\nLook for rows whose order ID appears more than once.'],['code','print(df.columns.tolist())\ndf[df.duplicated(keep=False)].head(10)']]]
 ];
 let notebooks=[],doc=null,selected=null,side='',bottom='',searchTerm='',variables=[],worker=null,pending=null,sequence=0,runs=0,runAll=false,connected=false,importing=false,storageTrouble=false,initialized=false;
 try{const raw=JSON.parse(localStorage.getItem(dbKey)||'null');if(Array.isArray(raw)){initialized=true;notebooks=raw.filter(d=>d&&typeof d.id==='string'&&typeof d.name==='string'&&Array.isArray(d.cells)&&d.cells.length>0);}}
 catch{}
 if(!initialized){
  let legacy;
  try{const raw=JSON.parse(localStorage.getItem(oldKey)||'null');if(Array.isArray(raw)&&raw.length&&raw.every(c=>['code','markdown'].includes(c.kind)&&typeof c.source==='string'))legacy=raw.slice(0,maxCells).map(c=>cell(c.kind,c.source.slice(0,maxCode)));}catch{}
  notebooks=[build('sales-ledger.ipynb',legacy||fromExample(examples[0]))];
 }
 function fromExample(x){return x[3].map(([kind,source])=>cell(kind,source));}
 function build(name,cells){return {id:crypto.randomUUID(),name,updated:Date.now(),star:false,cells};}
 function status(value){const target=$('cbStatus');if(target)target.textContent=storageTrouble?'Browser storage is full. Download a copy before closing. '+value:value;}
 function store(touch=true){
  if(doc&&touch)doc.updated=Date.now();
  try{localStorage.setItem(dbKey,JSON.stringify(notebooks));storageTrouble=false;}
  catch{
   try{localStorage.setItem(dbKey,JSON.stringify(notebooks,(_k,v)=>v&&typeof v==='object'&&Array.isArray(v.images)?{...v,images:[]}:v));storageTrouble=false;status('Chart images are not saved on this device. Download the notebook to keep them.');}
   catch{storageTrouble=true;status('Browser storage is full. Download a copy before closing this tab.');}
  }
 }
 function active(){return !!pending||runAll;}
 function lock(){root.querySelectorAll('[data-cb-lock]').forEach(e=>e.disabled=active());if($('cbConnect')){$('cbConnect').textContent=connected?'● Runtime connected':pending?.type==='connect'?'Connecting…':'Connect';$('cbConnect').disabled=connected||active();}}
 function trip(el){el.dataset.cbLock='';return el;}
 function confirmNavigation(){return !active()||window.confirm('Stop running Python and switch notebooks?');}
 function open(d){if(!confirmNavigation())return;kill();doc=d;for(const c of d.cells)if(c.kind==='markdown'&&c.source.trim())c.preview=true;selected=d.cells[0]?.id;side=bottom='';store();showEditor();}
 function home(){if(!confirmNavigation())return;kill();doc=null;side=bottom='';showHome();}
 function nextName(){
  const used=new Set(notebooks.map(n=>n.name.toLowerCase()));let i=0;
  while(used.has(('Untitled'+i+'.ipynb').toLowerCase()))i++;
  return 'Untitled'+i+'.ipynb';
 }
 function create(name=nextName(),cells=[cell()]){
  if(notebooks.length>=limit){status('This browser can manage up to '+limit+' notebooks. Download and remove a notebook first.');return;}
  if(!confirmNavigation())return;
  if(active())kill();
  const d=build(name,cells);notebooks.unshift(d);open(d);return d;
 }
 const filename=value=>{
  const name=(String(value||'').trim().replace(/[\\/:*?"<>|\x00-\x1F]/g,'-')||'Untitled').slice(0,120);
  return /\.ipynb$/i.test(name)?name:name+'.ipynb';
 };
 function listHome(){
  const raw=searchTerm.trim().toLowerCase();
  const rec=$('cbRecentList'), cards=$('cbExamples');rec.replaceChildren();cards.replaceChildren();
  for(const example of examples.filter(x=>!raw||(x[1]+' '+x[2]).toLowerCase().includes(raw))){
   const b=btn('',()=>create(filename(example[1]),fromExample(example)),'cb-example');
   b.append(el('span',example[0],'cb-example-mark'),el('strong',example[1]),el('span',example[2]));cards.append(b);
  }
  for(const d of [...notebooks].sort((a,b)=>Number(b.star)-Number(a.star)||b.updated-a.updated).filter(d=>!raw||d.name.toLowerCase().includes(raw))){
   const row=el('div',undefined,'cb-recent');
   const when=new Date(d.updated);const time=el('time',Number.isNaN(+when)?'':when.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}));
   const b=btn('',()=>open(d),'cb-open');const icon=el('span',d.star?'★':'▧','cb-file-icon');icon.setAttribute('aria-hidden','true');b.append(icon,el('span',d.name));b.setAttribute('aria-label','Open '+d.name);
   const del=btn('×',()=>{if(!confirm('Remove '+d.name+' from this browser?'))return;notebooks=notebooks.filter(n=>n!==d);store(false);listHome();},'cb-remove');del.setAttribute('aria-label','Remove '+d.name);
   row.append(b,time,del);rec.append(row);
  }
  if(!cards.childElementCount)cards.append(el('p','No examples match.'));
  if(!rec.childElementCount)rec.append(el('p',raw?'No recent notebooks match.':'New and uploaded notebooks will appear here.'));
 }
 function uploader(){
  const input=$('cbUploadInput');if(importing||!input)return;input.value='';input.click();
 }
 function validImage(b){return typeof b==='string'&&b.length<=1800000&&/^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(b);}
 function clip(value,n=16000){return String(value??'').slice(0,n);}
 function asText(v){return Array.isArray(v)?v.join(''):typeof v==='string'?v:'';}
 async function importNotebook(e){
  const file=e.target.files[0];if(!file||importing)return;importing=true;
  try{
   if(!/\.ipynb$/i.test(file.name)||file.size>6000000)throw Error('Select an .ipynb notebook under 6 MB.');
   const data=JSON.parse(await file.text());
   if(data.nbformat!==4||!Array.isArray(data.cells)||data.cells.length>maxCells)throw Error('Choose a format 4 .ipynb notebook with at most '+maxCells+' cells.');
   const source=data.cells.filter(c=>c&&['code','markdown','raw'].includes(c.cell_type));
   if(data.cells.length&&!source.length)throw Error('No supported code or text cells were found.');
   if(source.some(c=>asText(c.source).length>maxCode))throw Error('One of the cells exceeds the 50,000-character limit.');
   const imported=source.map(c=>{
    const incoming=cell(c.cell_type==='code'?'code':'markdown',asText(c.source));if(incoming.kind!=='code')return incoming;
    incoming.count=Number.isInteger(c.execution_count)?c.execution_count:null;
    const out={text:'',error:'',images:[]};
    for(const o of (Array.isArray(c.outputs)?c.outputs.slice(0,80):[])){
     if(o.output_type==='stream')out.text=clip(out.text+asText(o.text));
     if(o.output_type==='error')out.error=clip(asText(Array.isArray(o.traceback)?o.traceback.join('\n'):o.traceback)||[o.ename,o.evalue].join(': '));
     const plain=asText(o?.data?.['text/plain']);if(plain)out.text=clip(out.text+(out.text?'\n':'')+plain);
     const png=asText(o?.data?.['image/png']).replace(/\s/g,'');if(out.images.length<3&&validImage(png))out.images.push(png);
    }
    if(out.text||out.error||out.images.length)incoming.output=out;
    return incoming;
   });
   if(create(filename(file.name),imported.length?imported:[cell()]))status('Imported. Review notebook code before running it.');
  }catch(err){status(err instanceof SyntaxError?'This file is not a valid notebook JSON document.':err.message);}
  finally{importing=false;}
 }
 function exportNotebook(){
  if(!doc)return;
  const cells=doc.cells.map(c=>{
   const base={id:c.id,cell_type:c.kind,metadata:{},source:c.source};if(c.kind!=='code')return base;
   const outputs=[];const o=c.output;
   if(o?.text)outputs.push({output_type:'stream',name:'stdout',text:o.text});
   if(o?.table?.columns?.length){const table=[o.table.columns,...o.table.rows].map(row=>row.map(v=>v==null?'—':String(v)).join('  |  ')).join('\n');outputs.push({output_type:'display_data',metadata:{},data:{'text/plain':table}});}
   if(o?.error)outputs.push({output_type:'error',ename:'PythonError',evalue:o.error,traceback:o.error.split('\n')});
   for(const img of o?.images||[])if(validImage(img))outputs.push({output_type:'display_data',metadata:{},data:{'image/png':img}});
   return {...base,execution_count:c.count,outputs};
  });
  download(JSON.stringify({nbformat:4,nbformat_minor:5,metadata:{kernelspec:{display_name:'Python 3',language:'python',name:'python3'},language_info:{name:'python'}},cells},null,2),filename(doc.name),'application/x-ipynb+json');
  status('Notebook downloaded with its saved cell output. The practice dataset is not embedded.');
 }
 function download(content,name,mime){
  const url=URL.createObjectURL(new Blob([content],{type:mime}));
  const link=el('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function resetDesk(){const desk=$('desk');if(desk)desk.scrollTop=0;}
 function showHome(){
  root.innerHTML=`<div class="cb-homebar" role="banner"><span class="cb-brand" role="img" aria-label="Cloud Notebook"><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false"><rect x="3" y="3" width="34" height="34" rx="9" fill="#4b55a8"/><path d="M14 29h13a6 6 0 0 0 1-12 8 8 0 0 0-15-1 6.5 6.5 0 0 0 1 13zM18 18l6 4-6 4z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><input id="cbSearch" type="search" placeholder="Search notebooks" aria-label="Search notebooks"><span class="cb-avighna">AVIGHNA PRACTICE</span></div>
  <div class="cb-home"><div class="cb-actions"><button id="cbNew" type="button" class="cb-primary">＋ New notebook</button><button id="cbUpload" type="button">↑ Upload notebook</button></div>
  <input id="cbUploadInput" type="file" accept=".ipynb,application/x-ipynb+json" hidden>
  <p id="cbStatus" role="status">Saved in this browser. No sign-in or cloud connection.</p>
  <h2>Example notebooks</h2><div id="cbExamples"></div>
  <div class="cb-home-grid"><section><h2>Recents</h2><div id="cbRecentList"></div></section>
  <section class="cb-notes" aria-label="Practice guide"><h2>Practice guide</h2><dl><dt>Run Python</dt><dd>Code cells share variables until you restart the runtime.</dd><dt>Keep a copy</dt><dd>Download a standard .ipynb to open it in other notebook tools.</dd><dt>Skills transfer</dt><dd>Cloud Notebook is similar to Google Colab.</dd><dt>Practice data</dt><dd>Each connected runtime starts with the fictional orders ledger in <code>df</code>.</dd></dl></section></div></div>`;
  $('cbSearch').value=searchTerm;
  $('cbSearch').oninput=e=>{searchTerm=e.target.value;listHome();};$('cbNew').onclick=()=>create();
  $('cbUpload').onclick=uploader;$('cbUploadInput').onchange=importNotebook;
  listHome();resetDesk();
 }
 function viewCell(){return doc?.cells.find(c=>c.id===selected)||doc?.cells[0];}
 function focus(c){root.querySelector('[data-cb-cell="'+c?.id+'"] textarea')?.focus();}
 function add(kind){
  if(doc.cells.length>=maxCells)return status('Maximum '+maxCells+' cells per notebook.');
  const c=cell(kind),idx=doc.cells.indexOf(viewCell());doc.cells.splice(idx+1,0,c);selected=c.id;store();renderCells();focus(c);
 }
 function remove(c){const idx=doc.cells.indexOf(c);doc.cells.splice(idx,1);if(!doc.cells.length)doc.cells.push(cell());selected=doc.cells[Math.max(0,idx-1)].id;store();renderCells();focus(viewCell());}
 function move(c,delta){const i=doc.cells.indexOf(c),j=i+delta;if(j<0||j>=doc.cells.length)return;[doc.cells[i],doc.cells[j]]=[doc.cells[j],doc.cells[i]];selected=c.id;store();renderCells();focus(c);}
 function renameName(e){doc.name=filename(e.target.value);e.target.value=doc.name;store();}
 function renderMarkdown(out,source){
  const lines=source.split('\n');let code=null;
  for(const line of lines){
   if(line.startsWith('```')){if(code){out.append(el('pre',code.join('\n')));code=null;}else code=[];continue;}
   if(code){code.push(line);continue;}
   if(!line.trim())continue;
   const m=line.match(/^(#{1,5})\s+(.*)$/);if(m)out.append(el('h'+Math.min(6,m[1].length+1),m[2]));
   else out.append(el('p',line.replace(/^[-*]\s+/,'• ')));
  }
  if(code)out.append(el('pre',code.join('\n')));
 }
 function renderOutput(div,c){
  div.replaceChildren();if(c.kind==='markdown'){if(c.preview)renderMarkdown(div,c.source);return;}
  const o=c.output;if(!o)return;
  if(o.text)div.append(el('pre',o.text));
  if(o.error)div.append(el('pre',o.error,'cb-error'));
  if(o.table?.columns?.length&&Array.isArray(o.table.rows)){
   const table=el('table',undefined,'cb-output-table'),head=table.createTHead(),h=head.insertRow();
   for(const v of o.table.columns){const th=el('th',String(v));th.scope='col';h.append(th);}
   const body=table.createTBody();for(const row of o.table.rows){const r=body.insertRow();for(const v of row)r.insertCell().textContent=v==null?'—':String(v);}
   const scroller=el('div',undefined,'cb-table-scroll');scroller.append(table);div.append(scroller);
  }
  for(const img of o.images||[])if(validImage(img)){const picture=el('img');picture.alt='Python chart output';picture.src='data:image/png;base64,'+img;div.append(picture);}
  if(!div.childElementCount)div.append(el('p','Cell completed with no output.'));
 }
 function renderCells(){
  const box=$('cbCells');let keepScroll=box.scrollTop;box.replaceChildren();
  doc.cells.forEach((c,i)=>{
   const item=el('article',undefined,'cb-cell');item.dataset.cbCell=c.id;item.dataset.selected=String(c.id===selected);
   const rail=el('div',undefined,'cb-cell-rail');
   const glyph=btn(c.kind==='code'?'▶':c.preview?'✎':'▷',()=>c.kind==='code'?execute(c):togglePreview(c));
   glyph.setAttribute('aria-label',c.kind==='code'?'Run cell '+(i+1):c.preview?'Edit text cell '+(i+1):'Preview text cell '+(i+1));
   const count=el('span',c.kind==='code'?'['+(c.count??' ')+']':'MD');rail.append(count,trip(glyph));
   const body=el('div',undefined,'cb-cell-body');
   const tools=el('div',undefined,'cb-cell-tools');
   for(const [label,action,short] of [['Move cell up',()=>move(c,-1),'↑'],['Move cell down',()=>move(c,1),'↓'],['Delete cell',()=>remove(c),'⌫']]){
    const b=trip(btn(short,action));b.title=label;b.setAttribute('aria-label',label+' '+(i+1));tools.append(b);
   }
   const to=trip(btn(c.kind==='code'?'Text':'Code',()=>{c.kind=c.kind==='code'?'markdown':'code';c.count=null;c.output=null;c.preview=false;selected=c.id;store();renderCells();focus(c);}));
   to.setAttribute('aria-label','Convert cell '+(i+1));tools.append(to);body.append(tools);
   if(!c.preview||c.kind==='code'){
    const editor=el('textarea');editor.value=c.source;editor.rows=Math.max(1,Math.min(15,c.source.split('\n').length));editor.maxLength=maxCode;editor.spellcheck=false;editor.placeholder=c.kind==='code'?'Start coding…':'Write Markdown…';
    editor.setAttribute('aria-label',(c.kind==='code'?'Code':'Text')+' cell '+(i+1));
    editor.onfocus=()=>{selected=c.id;box.querySelectorAll('.cb-cell').forEach(n=>n.dataset.selected=String(n===item));};editor.oninput=()=>{c.source=editor.value;editor.rows=Math.max(1,Math.min(15,c.source.split('\n').length));store();};
    editor.onkeydown=e=>{
     if(e.key==='Enter'&&e.shiftKey){e.preventDefault();if(c.kind==='markdown')togglePreview(c);else execute(c);}
     if(e.key==='Tab'&&!e.shiftKey&&c.kind==='code'){e.preventDefault();editor.setRangeText('    ',editor.selectionStart,editor.selectionEnd,'end');c.source=editor.value;store();}
    };
    body.append(trip(editor));
   }
   const out=el('div',undefined,'cb-output');out.setAttribute('aria-live','polite');renderOutput(out,c);if(c.kind==='markdown'&&c.preview)out.ondblclick=()=>togglePreview(c);body.append(out);item.append(rail,body);box.append(item);
  });
  box.scrollTop=keepScroll;lock();renderSide();
 }
 function togglePreview(c){c.preview=!c.preview;selected=c.id;store(false);renderCells();if(!c.preview)focus(c);}
 function renderSide(){
  const pane=$('cbSide');if(!pane)return;pane.replaceChildren();pane.hidden=!side;
  root.querySelectorAll('.cb-rail button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.side===side)));
  if(!side)return;
  const head=el('div',undefined,'cb-side-head');head.append(el('h2',side),btn('×',()=>{side='';renderSide();}));head.lastChild.setAttribute('aria-label','Close panel');pane.append(head);
  if(side==='Commands'){
   const needle=el('input');needle.type='search';needle.placeholder='Search commands';needle.setAttribute('aria-label','Search notebook commands');const matches=el('div');
   const actions=[['Add code cell',()=>!active()&&add('code')],['Add text cell',()=>!active()&&add('markdown')],['Connect runtime',connect],['Run all cells',executeAll],['Download notebook',exportNotebook],['Find text in notebook',()=>setSide('Find')],['Notebook home',home]];
   const draw=()=>{matches.replaceChildren();const q=needle.value.trim().toLowerCase();for(const [name,action] of actions.filter(([name])=>name.toLowerCase().includes(q)))matches.append(btn(name,action,'cb-side-link'));if(!matches.childElementCount)matches.append(el('p','No commands match.'));};needle.oninput=draw;pane.append(needle,matches);draw();
  }
  if(side==='Contents'){
   let headings=0;
   for(const c of doc.cells)if(c.kind==='markdown')for(const line of c.source.split('\n')){
    const match=line.match(/^#{1,6}\s+(.+)$/);if(match){headings++;pane.append(btn(match[1],()=>root.querySelector('[data-cb-cell="'+c.id+'"]')?.scrollIntoView({block:'nearest'}),'cb-side-link'));}
   }
   if(!headings)pane.append(el('p','Add a heading in a text cell to see it here.'));
  }
  if(side==='Find'){
   const needle=el('input');needle.type='search';needle.placeholder='Find in this notebook';needle.setAttribute('aria-label','Find in notebook');const results=el('div');
   needle.oninput=()=>{results.replaceChildren();const q=needle.value.trim().toLowerCase();if(!q)return;doc.cells.forEach((c,i)=>{const line=c.source.split('\n').find(l=>l.toLowerCase().includes(q));if(line)results.append(btn('Cell '+(i+1)+': '+line.slice(0,65),()=>{if(c.preview){c.preview=false;renderCells();}focus(c);},'cb-side-link'));});if(!results.childElementCount)results.append(el('p','No matches.'));};pane.append(needle,results);
  }
  if(side==='Snippets')for(const [name,code] of [['Inspect the ledger','df.head()'],['Column types','df.dtypes'],['Category totals','df.groupby("category")["amount"].sum()']])pane.append(btn(name,()=>{if(active()||doc.cells.length>=maxCells)return;const c=cell('code',code);doc.cells.splice(doc.cells.indexOf(viewCell())+1,0,c);selected=c.id;store();renderCells();focus(c);},'cb-side-link'));
  if(side==='Files'){pane.append(el('p','Practice ledger available as df after Connect.'),btn('Upload a notebook',uploader,'cb-side-link'),btn('Download this notebook',exportNotebook,'cb-side-link'));}
  if(side==='Variables'){
   if(!connected)pane.append(el('p','Connect and run a cell to inspect variables.'));
   else if(!variables.length)pane.append(el('p','No variables in this runtime.'));
   else for(const v of variables.slice(0,36))pane.append(el('p',v[0]+'  ·  '+v[1],'cb-variable'));
  }
  if(side==='Guide')pane.append(el('p','AVIGHNA runs notebooks locally. Connect to start the browser Python runtime, then use ▶ or Shift + Enter. Outputs stay with your notebook; variables reset when you switch notebooks.'));
 }
 function renderBottom(){
  const pane=$('cbBottom');pane.replaceChildren();pane.hidden=!bottom;
  if(bottom==='Variables'){pane.append(el('p',connected?(variables.map(v=>v.join(' · ')).join('  |  ')||'No variables yet.'):'Connect and run a cell to inspect variables.'));return;}
  if(bottom==='Console'){
   pane.append(el('p','Notebook console. This is not a system terminal. Run Python in code cells.'));
   const output=el('div',undefined,'cb-console-output');for(const c of doc.cells)if(c.output?.error||c.output?.text)output.append(el('pre',clip(c.output.error||c.output.text,1000)));pane.append(output);
  }
 }
 function menus(){
  const map={
   File:[['Notebook home',home],['New notebook',()=>create()],['Upload notebook',uploader],['Save locally',()=>{store();if(!storageTrouble)status('Saved on this device.');}],['Download .ipynb',exportNotebook]],
   Edit:[['Move selected cell up',()=>!active()&&move(viewCell(),-1)],['Move selected cell down',()=>!active()&&move(viewCell(),1)],['Delete selected cell',()=>!active()&&remove(viewCell())]],
   View:[['Contents',()=>setSide('Contents')],['Find in notebook',()=>setSide('Find')],['Notebook console',()=>setBottom('Console')]],
   Insert:[['Code cell',()=>!active()&&add('code')],['Text cell',()=>!active()&&add('markdown')]],
   Runtime:[['Connect',connect],['Run all',executeAll],['Stop / restart runtime',()=>kill('Runtime disconnected. Saved outputs are still available.')],['Clear all outputs',()=>{if(active())return;for(const c of doc.cells){c.output=null;c.count=null;}store();renderCells();renderBottom();}]],
   Tools:[['Code snippets',()=>setSide('Snippets')],['Files',()=>setSide('Files')],['Variables',()=>setSide('Variables')]],
   Help:[['Practice guide',()=>setSide('Guide')]]
  };
  return Object.entries(map).map(([label,actions])=>{
   const det=el('details',undefined,'cb-menu'),summary=el('summary',label),pop=el('div',undefined,'cb-menu-pop');
   summary.onclick=()=>root.querySelectorAll('details[open]').forEach(other=>{if(other!==det)other.open=false;});
   for(const [label,action] of actions)pop.append(btn(label,()=>{det.open=false;action();}));det.append(summary,pop);return det;
  });
 }
 function setSide(name){side=side===name?'':name;renderSide();if(side==='Find'||side==='Commands')$('cbSide').querySelector('input')?.focus();}
 function setBottom(name){bottom=bottom===name?'':name;renderBottom();}
 function showEditor(){
  root.innerHTML=`<div class="cb-editor"><div class="cb-editor-head" role="banner"><button type="button" id="cbHome" class="cb-brand" aria-label="Notebook home"><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false"><rect x="3" y="3" width="34" height="34" rx="9" fill="#4b55a8"/><path d="M14 29h13a6 6 0 0 0 1-12 8 8 0 0 0-15-1 6.5 6.5 0 0 0 1 13zM18 18l6 4-6 4z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="cb-file-head"><div class="cb-titlebar"><input id="cbTitle" aria-label="Notebook name" maxlength="120"><button type="button" id="cbStar" aria-label="Star notebook">☆</button><span class="cb-avighna">AVIGHNA PRACTICE</span></div><div class="cb-menubar" id="cbMenus" aria-label="Notebook menus"></div></div><button type="button" id="cbExport" title="Download a copy" aria-label="Download a copy">↓ <span>Download</span></button></div>
  <div class="cb-toolbar"><button type="button" id="cbCommands">⌕ Commands</button><button type="button" id="cbAddCode" data-cb-lock>＋ Code</button><button type="button" id="cbAddText" data-cb-lock>＋ Text</button><button type="button" id="cbRunAll" data-cb-lock>▷ Run all</button><button type="button" id="cbConnect">Connect</button></div>
  <input id="cbUploadInput" type="file" accept=".ipynb,application/x-ipynb+json" hidden>
  <p id="cbStatus" role="status">Run Python here in your browser. The first connection downloads the runtime.</p>
  <div class="cb-work"><div class="cb-rail" aria-label="Notebook panels"></div><div id="cbCells" class="cb-cells" aria-label="Notebook cells"></div><div id="cbSide" class="cb-side" role="region" aria-label="Notebook sidebar" hidden></div></div>
  <div class="cb-footer"><button type="button" id="cbVariables">{} Variables</button><button type="button" id="cbConsole">▣ Console</button><span>Local Python runtime</span></div><div id="cbBottom" class="cb-bottom" hidden></div></div>`;
  $('cbTitle').value=doc.name;$('cbTitle').onchange=renameName;$('cbTitle').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur();}};
  function star(){const b=$('cbStar');b.textContent=doc.star?'★':'☆';b.setAttribute('aria-pressed',String(doc.star));}
  star();$('cbStar').onclick=()=>{doc.star=!doc.star;store();star();};
  $('cbMenus').append(...menus());
  $('cbHome').onclick=home;$('cbExport').onclick=exportNotebook;$('cbUploadInput').onchange=importNotebook;
  $('cbAddCode').onclick=()=>add('code');$('cbAddText').onclick=()=>add('markdown');$('cbRunAll').onclick=executeAll;$('cbConnect').onclick=connect;
  $('cbCommands').onclick=()=>setSide('Commands');$('cbVariables').onclick=()=>setBottom('Variables');$('cbConsole').onclick=()=>setBottom('Console');
  const rail=root.querySelector('.cb-rail');
  for(const [glyph,name] of [['☷','Contents'],['⌕','Find'],['‹›','Snippets'],['▱','Files'],['{}','Variables'],['?','Guide']]){
   const b=btn(glyph,()=>setSide(name));b.title=name;b.dataset.side=name;b.setAttribute('aria-label',name);rail.append(b);
  }
  renderCells();resetDesk();
 }
 function kill(message){
  const job=pending;pending=null;if(job){clearTimeout(job.timer);job.resolve(false);}
  worker?.terminate();worker=null;connected=false;variables=[];runs=0;runAll=false;
  if(message){status(message);lock();renderSide();renderBottom();}
 }
 function ensure(){
  if(worker)return worker;
  const kernel=new Worker('./analyst-colab-worker.js?v=2');
  worker=kernel;
  kernel.onmessage=({data})=>{
   if(worker!==kernel||!pending||data?.id!==pending.id)return;
   const job=pending;pending=null;clearTimeout(job.timer);
   if(!data.ready){const message='Python could not finish starting. Check your connection, then connect or run the cell again. Your notebook cells are saved.';kill();status(message);lock();job.resolve(false);return;}
   connected=true;variables=Array.isArray(data.variables)?data.variables:[];
   if(job.c){job.c.output={text:data.text,error:data.error,images:data.images,table:data.table};store(false);renderCells();}
   status(data.error?'Cell failed. See the output for the traceback.':job.c?'Cell '+job.c.count+' finished.':'Runtime connected. Ready to run Python.');
   lock();renderSide();renderBottom();job.resolve(!data.error);
  };
  kernel.onerror=()=>{if(worker===kernel)kill('Python could not start. Check your connection and try Connect again.');};
  return kernel;
 }
 function initiate(type,c){
  if(pending)return Promise.resolve(false);
  if(!window.avighnaDashboardRows){status('Practice data is still loading. Try again in a moment.');return Promise.resolve(false);}
  let kernel;try{kernel=ensure();}catch{status('This browser could not start the local Python runtime.');return Promise.resolve(false);}
  return new Promise(resolve=>{
   const id=++sequence;
   if(c)c.count=++runs;
   pending={id,type,c,resolve,timer:setTimeout(()=>kill('The runtime timed out. Reconnect and retry the cell.'),120000)};
   status(connected?'Running cell '+c?.count+'…':'Starting Python. The first connection downloads its runtime and packages.');lock();
   try{kernel.postMessage({kind:type,id,code:c?.source,rows:connected?undefined:window.avighnaDashboardRows()});}
   catch{kill('This browser could not send the job. Try reconnecting.');}
  });
 }
 function connect(){if(!active()&&!connected)return initiate('connect');}
 function execute(c){if(!c?.source.trim()){status('Type Python in this cell first.');return Promise.resolve(true);}return initiate('run',c);}
 async function executeAll(){
  if(active()||!doc)return;runAll=true;lock();let complete=true;
  for(const c of doc.cells){if(!runAll)return;if(c.kind==='markdown'){c.preview=true;continue;}if(!await execute(c)){complete=false;break;}}
  if(!runAll)return;runAll=false;renderCells();if(complete)status('Ran all notebook cells.');
 }
 store(false);showHome();
})();
