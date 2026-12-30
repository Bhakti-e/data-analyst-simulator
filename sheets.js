(() => {
  'use strict';
  const root = document.querySelector('#app-sheets');
  const by = id => document.getElementById(id);
  const column=n=>{let a='';for(n++;n>0;n=Math.floor((n-1)/26))a=String.fromCharCode(65+(n-1)%26)+a;return a;};
  const count=100, cols=Array.from({length:100},(_,i)=>column(i));
  const colIndex=new Map(cols.map((c,i)=>[c,i])); const key = 'avighna-sheets-v1';
  const sample = {A1:'Region',B1:'Orders',C1:'Refunds',D1:'Net orders',A2:'South',B2:'38',C2:'3',D2:'=B2-C2',A3:'West',B3:'31',C3:'7',D3:'=B3-C3',A4:'North',B4:'23',C4:'1',D4:'=B4-C4',A5:'Total',D5:'=SUM(D2:D4)'};
  const addresses = Array.from({length:count}, (_, i) => [...cols].map(c => c+(i+1))).flat();
  const valid = new Set(addresses);
  const parts=a=>{const m=String(a).match(/^([A-Z]+)([1-9]\d*)$/);return m?[m[1],+m[2]]:['',0];};
  const rc=a=>{const [c,r]=parts(a);return [r,colIndex.get(c)??-1];};
  function bounds(a,b){const [r,c]=rc(a),[y,x]=rc(b);return [Math.min(r,y),Math.min(c,x),Math.max(r,y),Math.max(c,x)];}
  function range(a,b){const [r,c,y,x]=bounds(a,b),out=[];for(let j=r;j<=y;j++)for(let i=c;i<=x;i++)out.push(cols[i]+j);return out;}
  let rangeEnd=null,resizeUndo=null;

  const folders=['Desktop','Documents','Downloads'], draftKey='avighna-analyst-workbook-draft-v2', fileKey='avighna-analyst-workbooks-v2';
  let book=[{}], names=['Sheet1'], meta=[{}], files=[], currentId=null, tab=0, active='A1', dirty=false, openedSample=false;
  const copy=v=>JSON.parse(JSON.stringify(v));
  function clean(cells) {return Object.fromEntries(Object.entries(cells||{}).filter(([a,v])=>valid.has(a)&&typeof v==='string').map(([a,v])=>[a,v.slice(0,160)]));}
  function cleanMeta(m){
    const format={},widths={},heights={},merge={};
    const covered=new Set();
    for(const [a,v] of Object.entries(m?.format||{}))if(valid.has(a)&&[1,2,3].includes(v))format[a]=v;
    for(const a of Object.keys(m?.merge||{}).filter(a=>valid.has(a)).sort((a,b)=>addresses.indexOf(a)-addresses.indexOf(b))){
      const end=m?.merge?.[a];if(!valid.has(end)||end===a)continue;
      const [r,c]=rc(a),[y,x]=rc(end);if(y<r||x<c)continue;
      const selection=range(a,end);if(selection.some(v=>covered.has(v)))continue;
      merge[a]=end;selection.forEach(v=>covered.add(v));
    }
    for(const a of cols)if(Number.isFinite(m?.widths?.[a]))widths[a]=Math.max(64,Math.min(260,m.widths[a]));
    for(let r=1;r<=count;r++)if(Number.isFinite(m?.heights?.[r]))heights[r]=Math.max(24,Math.min(85,m.heights[r]));
    const rich=m?.rich&&typeof m.rich==='object'&&!Array.isArray(m.rich)?copy(m.rich):{};
    return {format,widths,heights,merge,rich,grid:m?.grid!==false};
  }
  function read(model){
    if(!Array.isArray(model?.cells)||!model.cells.length)return false;
    book=model.cells.slice(0,12).map(clean);
    names=book.map((_,i)=>typeof model.names?.[i]==='string'?model.names[i].slice(0,28):'Sheet'+(i+1));
    meta=book.map((_,i)=>cleanMeta(model.meta?.[i]));
    return true;
  }
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved)&&saved.length)book=saved.slice(0,2).map(clean);
    meta=book.map(()=>cleanMeta({}));
    const library=JSON.parse(localStorage.getItem(fileKey));
    if(Array.isArray(library))files=library.filter(f=>f&&typeof f.id==='string'&&typeof f.name==='string'&&folders.includes(f.folder)&&Array.isArray(f.workbook?.cells));
    const draft=JSON.parse(localStorage.getItem(draftKey));
    if(read(draft?.workbook)){openedSample=draft.sample===true;currentId=files.some(f=>f.id===draft.id)?draft.id:null;dirty=!!draft.dirty;tab=Math.max(0,Math.min(Number(draft.tab)||0,book.length-1));}
  }catch{}
  // Older builds silently saved an untouched starter. Only replace that exact
  // anonymous fixture; never scrub a saved file, edited draft, or chosen sample.
  const sameStarter=Object.keys(book[0]).length===Object.keys(sample).length&&Object.keys(sample).every(a=>book[0][a]===sample[a]);
  const pristine=meta.every(m=>m.grid!==false&&['format','widths','heights','merge','rich'].every(k=>!Object.keys(m[k]||{}).length));
  if(!currentId&&!dirty&&!openedSample&&book.length===2&&names.join('|')==='Refunds|Notes'&&sameStarter&&!Object.keys(book[1]).length&&pristine){
    book=[{}];names=['Sheet1'];meta=[{}];tab=0;
  }
  meta=book.map((_,i)=>cleanMeta(meta[i]));
  const nodes = new Map(), cells=new Map();
  const bar = by('sheetFormula'), status = by('sheetStatus');
  const wb=()=>({cells:book,names,meta});
  const current=()=>files.find(f=>f.id===currentId&&!f.trashed);
  let saveTimer;
  function flush(){
    clearTimeout(saveTimer);
    try{localStorage.setItem(draftKey,JSON.stringify({workbook:wb(),id:currentId,tab,dirty,sample:openedSample}));}
    catch{status.textContent='Local storage unavailable. Download a copy to keep your work.';}
  }
  function save(changed=true){
    if(changed)dirty=true;
    clearTimeout(saveTimer);if(changed)saveTimer=setTimeout(flush,140);else flush();
    status.textContent=dirty?'Draft saved on this device':'Ready';
    by('xlTitle').textContent=(current()?.name||'Book1').replace(/\.xlsx$/i,'');
  }
  window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
  const errors=['#FORMULA!','#VALUE!','#DIV/0!','#CYCLE!','#REF!'];
  const fail=(code='#FORMULA!')=>{throw new Error(code);};
  const grammar=new Set(['SUM','AVERAGE','MIN','MAX','COUNT','IF','IFERROR','COUNTIF','SUMIF','ROUND','CONCAT','LEFT','RIGHT','AND','OR','NOT']);
  const numStr=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  const numeric=x=>x===''?0:typeof x==='number'?x:typeof x==='boolean'?+x:numStr.test(String(x))?Number(x):fail('#VALUE!');
  const lit=x=>typeof x==='boolean'?(x?'TRUE':'FALSE'):String(x);
  const isNumeric=x=>typeof x==='number'||(typeof x==='string'&&numStr.test(x));
  function parse(source){
    const expr=source.slice(1), scan=/\s+|"(?:[^"]|"")*"|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|\$?[A-Za-z]+\$?\d+|[A-Za-z]+|<>|<=|>=|[=<>+*/^&(),:\-]/gy;
    const tokens=[];
    for(let i=0;i<expr.length;){scan.lastIndex=i;const m=scan.exec(expr);if(!m||tokens.length>120)fail();if(m[0].trim())tokens.push(m[0]);i=scan.lastIndex;}
    let i=0;
    const at=()=>tokens[i];const take=t=>at()===t?(++i,true):false;const need=t=>{if(!take(t))fail();};
    function atom(){
      if(take('(')){const v=comparison();need(')');return v;}
      const raw=tokens[i++];if(!raw)fail();
      if(raw.startsWith('"'))return ['literal',raw.slice(1,-1).replace(/""/g,'"')];
      if(numStr.test(raw))return ['literal',numeric(raw)];
      const t=raw.toUpperCase().replace(/\$/g,'');
      if(t==='TRUE'||t==='FALSE')return ['literal',t==='TRUE'];
      if(/^[A-Z]+\d+$/.test(t)){
        if(!valid.has(t))fail('#REF!');
        if(!take(':'))return ['ref',t];
        const end=(tokens[i++]||'').toUpperCase().replace(/\$/g,'');if(!valid.has(end))fail('#REF!');
        return ['range',t,end];
      }
      if(!grammar.has(t))fail();
      need('(');const args=[];
      if(!take(')')){do{args.push(comparison());}while(take(','));need(')');}
      return ['call',t,args];
    }
    function unary(){if(take('+'))return ['unary','+',unary()];if(take('-'))return ['unary','-',unary()];return power();}
    function power(){const a=atom();return take('^')?['op','^',a,unary()]:a;}
    function chain(next,ops){let a=next();while(ops.includes(at())){const op=tokens[i++];a=['op',op,a,next()];}return a;}
    const product=()=>chain(unary,['*','/']), sum=()=>chain(product,['+','-']), join=()=>chain(sum,['&']);
    const comparison=()=>chain(join,['=','<>','<','>','<=','>=']);
    const ast=comparison();if(i!==tokens.length)fail();return ast;
  }
  const compiled=new Map();
  function compare(a,b,op){
    if(a===''&&isNumeric(b))a=0;if(b===''&&isNumeric(a))b=0;
    const nums=isNumeric(a)&&isNumeric(b), x=nums?numeric(a):lit(a).toLowerCase(),y=nums?numeric(b):lit(b).toLowerCase();
    if(op==='=')return x===y;if(op==='<>')return x!==y;if(op==='<')return x<y;if(op==='>')return x>y;if(op==='<=')return x<=y;return x>=y;
  }
  const truth=x=>typeof x==='boolean'?x:isNumeric(x)?Number(x)!==0:typeof x==='string'&&x.toLowerCase()==='true';
  function criterion(v,expression){
    const text=lit(expression), found=text.match(/^(<=|>=|<>|=|<|>)(.*)$/), op=found?found[1]:'=', query=found?found[2]:text;
    return compare(v,query,op);
  }
  function value(a, seen=new Set(), cache=new Map()){
    if(seen.has(a))return fail('#CYCLE!');
    if(cache.has(a))return cache.get(a);
    if(seen.size>=140)return fail('#REF!');
    const raw=book[tab][a]||'';if(!raw.startsWith('='))return raw;
    const path=new Set([...seen,a]);
    const v=x=>value(x,path,cache);
    const argsValues=n=>n[0]==='range'?range(n[1],n[2]).map(v):[evaluate(n)];
    function evaluate(ast){
      const [kind,x,y,z]=ast;
      if(kind==='literal')return x;
      if(kind==='ref')return v(x);
      if(kind==='range')return fail('#VALUE!');
      if(kind==='unary')return (x==='-'?-1:1)*numeric(evaluate(y));
      if(kind==='op'){
        const a=evaluate(y),b=evaluate(z);
        if(x==='&')return (lit(a)+lit(b)).slice(0,1000);
        if(['=','<>','<','>','<=','>='].includes(x))return compare(a,b,x);
        const l=numeric(a),r=numeric(b);
        if(x==='+')return l+r;if(x==='-')return l-r;if(x==='*')return l*r;if(x==='^')return l**r;
        if(r===0)return fail('#DIV/0!');return l/r;
      }
      if(x==='IF'){if(y.length<2||y.length>3)return fail();return truth(evaluate(y[0]))?evaluate(y[1]):y[2]?evaluate(y[2]):false;}
      if(x==='IFERROR'){if(y.length!==2)return fail();try{return evaluate(y[0]);}catch{return evaluate(y[1]);}}
      if(x==='COUNTIF'||x==='SUMIF'){
        if(y.length<2||y.length>(x==='COUNTIF'?2:3)||y[0][0]!=='range')return fail();
        const values=argsValues(y[0]), test=evaluate(y[1]), source=y[2]?argsValues(y[2]):values;
        if(source.length!==values.length)return fail('#VALUE!');
        return values.reduce((a,b,i)=>criterion(b,test)?a+(x==='COUNTIF'?1:isNumeric(source[i])?numeric(source[i]):0):a,0);
      }
      if(x==='AND'||x==='OR'){const v=y.flatMap(argsValues);return x==='AND'?v.every(truth):v.some(truth);}
      if(x==='NOT'){if(y.length!==1)return fail();return !truth(evaluate(y[0]));}
      if(x==='LEFT'||x==='RIGHT'){
        if(!y.length||y.length>2)return fail();
        const v=lit(evaluate(y[0])), n=y[1]?Math.trunc(numeric(evaluate(y[1]))):1;
        if(n<0)return fail('#VALUE!');return !n?'':x==='LEFT'?v.slice(0,n):v.slice(-n);
      }
      if(x==='ROUND'){
        if(y.length!==2)return fail();const num=numeric(evaluate(y[0])), digits=Math.trunc(numeric(evaluate(y[1])));
        if(Math.abs(digits)>12)return fail('#VALUE!');const p=10**digits;return Math.sign(num)*Math.round((Math.abs(num)+Number.EPSILON)*p)/p;
      }
      const vals=y.flatMap(argsValues);
      if(x==='CONCAT')return vals.map(lit).join('').slice(0,1000);
      const numbers=vals.filter(isNumeric).map(numeric);
      if(x==='COUNT')return numbers.length;if(x==='MIN')return numbers.length?Math.min(...numbers):0;if(x==='MAX')return numbers.length?Math.max(...numbers):0;
      const sum=numbers.reduce((acc,n)=>acc+n,0);
      if(x==='AVERAGE'&&!numbers.length)return fail('#DIV/0!');
      return x==='AVERAGE'?sum/numbers.length:sum;
    }
    if(compiled.size>4096)compiled.clear();
    if(!compiled.has(raw))compiled.set(raw,parse(raw));
    const result=evaluate(compiled.get(raw));
    if(typeof result==='number'&&!Number.isFinite(result))return fail('#VALUE!');
    cache.set(a,result);return result;
  }
  function show(a, cache){
    try{const v=value(a,undefined,cache);return typeof v==='number'?String(Number(v.toPrecision(12))):lit(v);}
    catch(e){return errors.includes(e.message)?e.message:'#FORMULA!';}
  }

  let rendered=new Set(), previousSpans=new Set(), oldResizeRows=new Set(), oldResizeCols=new Set();
  const allRows=[], colNodes=new Map(), history=[];
  function snapshot(){return {tab,cells:copy(book[tab]),meta:copy(meta[tab])};}
  function remember(){history.push(snapshot());if(history.length>35)history.shift();}
  function undoSheet(){
    const i=history.findLastIndex(e=>e.tab===tab);if(i<0)return false;
    const prev=history.splice(i,1)[0];book[tab]=prev.cells;meta[tab]=cleanMeta(prev.meta);layout();paint();save();return true;
  }
  function event(){document.dispatchEvent(new CustomEvent('avighna:sheet-change',{detail:{sheet:tab+1}}));}
  function formatDisplay(raw,sty){
    if(!isNumeric(raw)||!sty?.number||sty.number==='general')return raw;
    const n=Number(raw);if(sty.number==='currency')return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n);
    if(sty.number==='percent')return (Number((n*100).toPrecision(10)))+'%';
    if(sty.number==='number')return new Intl.NumberFormat('en-IN',{maximumFractionDigits:2,minimumFractionDigits:2}).format(n);
    return raw;
  }
  function paint(){
    const m=meta[tab], rich=m.rich||{}, styles=rich.styles||{}, notes=rich.notes||{};
    const cache=new Map(),picked=new Set(range(active,rangeEnd||active));
    const current=new Set([...Object.keys(book[tab]),...Object.keys(m.format),...Object.keys(styles),...Object.keys(notes),...picked]);
    for(const a of new Set([...rendered,...current])){
      const node=nodes.get(a);if(!node)continue;
      const f=m.format[a]||0, sty=styles[a]||{};
      if(node!==document.activeElement){const v=formatDisplay(show(a,cache),sty);if(node.value!==v)node.value=v;}
      node.classList.toggle('selection',a===active);node.classList.toggle('xl-in-range',!!rangeEnd&&picked.has(a));
      const td=cells.get(a);
      td.classList.toggle('xl-range-cell',!!rangeEnd&&picked.has(a));
      node.classList.toggle('xl-bold',!!(f&1)||!!sty.bold);node.classList.toggle('xl-fill',!!(f&2)||/^#[a-f0-9]{6}$/i.test(sty.fill||''));
      if(/^#[a-f0-9]{6}$/i.test(sty.fill||''))node.style.setProperty('background-color',sty.fill,'important');else node.style.removeProperty('background-color');
      if(/^#[a-f0-9]{6}$/i.test(sty.color||''))node.style.setProperty('color',sty.color,'important');else node.style.removeProperty('color');
      node.style.fontWeight=sty.bold?'700':'';
      node.style.fontStyle=sty.italic?'italic':'';
      node.style.textDecoration=sty.underline?'underline':'';
      node.style.textAlign=['left','center','right'].includes(sty.align)?sty.align:'';
      if(Number(sty.size)>=8&&Number(sty.size)<=40)node.style.setProperty('font-size',Number(sty.size)+'px','important');else node.style.removeProperty('font-size');
      node.style.fontFamily=['Arial','Calibri','Courier New','Georgia','Times New Roman','Verdana'].includes(sty.font)?sty.font:'';
      node.title=typeof notes[a]==='string'?notes[a].slice(0,500):'';
    }
    rendered=current;
    const n=by('sheetAddress'), addr=rangeEnd?active+':'+rangeEnd:active;
    if(n instanceof HTMLInputElement){if(n!==document.activeElement)n.value=addr;}else n.textContent=addr;
    if(bar!==document.activeElement)bar.value=book[tab][active]||'';
    rangeStatus.textContent=rangeEnd?addr+' · '+picked.size+' cells selected':m.merge[active]?active+':'+m.merge[active]+' · merged and centered':'';
    selectedTools();event();
  }
  function setRaw(a,v){if(!valid.has(a))return;const text=String(v??'').slice(0,160);if(text)book[tab][a]=text;else delete book[tab][a];}
  function set(a,v){setRaw(a,v);save();}
  const el=(tag,content)=>{const n=document.createElement(tag); if(content)n.textContent=content;return n;};
  function undoResize(){if(!resizeUndo||resizeUndo.sheet!==tab)return;const a=resizeUndo;resizeUndo=null;const m=meta[tab];for(const [axis,k,before] of a.changes){if(before==null)delete m[axis][k];else m[axis][k]=before;}layout();paint();save();}
  const undo=el('button','Undo resize');undo.type='button';undo.id='xlUndoResize';undo.onclick=undoResize;
  by('xlApply').after(undo);
  const rangeStatus=el('output');rangeStatus.id='xlRangeFeedback';rangeStatus.setAttribute('aria-live','polite');
  by('sheetAddress').parentElement.after(rangeStatus);
  const rangeForm=el('label','Select range ');const rangeBox=el('input');rangeBox.placeholder='A1:B3';rangeBox.setAttribute('aria-label','Select range');rangeBox.maxLength=12;
  const rangeSelect=el('button','Select');rangeSelect.type='button';rangeForm.append(rangeBox);by('xlMerge').before(rangeForm,rangeSelect);
  rangeSelect.onclick=()=>{const [a,b]=rangeBox.value.toUpperCase().trim().split(/\s*:\s*/);if(!valid.has(a)||!valid.has(b)){status.textContent='Enter a range such as A1:B3.';return;}selectAddress(a,b);};
  function addResizer(h,axis,k){
    const handle=el('button');handle.type='button';handle.className='xl-resize xl-resize-'+axis;handle.setAttribute('aria-label','Resize '+(axis==='widths'?'column ':'row ')+k);h.append(handle);
    const vertical=axis==='heights',def=vertical?27:112,min=vertical?24:64,max=vertical?85:260;
    let dragging=null;
    const preview=(next)=>{meta[tab][axis][k]=Math.min(max,Math.max(min,Math.round(next)));layout();};
    const finish=(before)=>{if((meta[tab][axis][k]??def)===(before??def)){if(before==null)delete meta[tab][axis][k];return;}resizeUndo={sheet:tab,changes:[[axis,k,before]]};paint();save();};
    const pos=e=>vertical?e.clientY:e.clientX;
    handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;const before=meta[tab][axis][k];remember();dragging={id:e.pointerId,start:pos(e),before};handle.setPointerCapture(e.pointerId);handle.focus({preventScroll:true});e.preventDefault();});
    handle.addEventListener('pointermove',e=>{if(dragging?.id===e.pointerId)preview((dragging.before??def)+pos(e)-dragging.start);});
    handle.addEventListener('pointerup',e=>{if(dragging?.id===e.pointerId){const last=dragging;dragging=null;finish(last.before);}});
    handle.addEventListener('pointercancel',()=>{if(!dragging)return;const {before}=dragging;dragging=null;if(before==null)delete meta[tab][axis][k];else meta[tab][axis][k]=before;layout();});
    handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const before=meta[tab][axis][k];remember();preview((before??def)+(['ArrowLeft','ArrowUp'].includes(e.key)?-8:8));finish(before);});
  }
  let built=false, editAddress='', editRemembered=false;
  const output=by('sheetAddress');
  if(output instanceof HTMLInputElement)output.addEventListener('keydown',e=>{
    if(e.key!=='Enter')return;e.preventDefault();
    const [a,b=a]=output.value.trim().toUpperCase().split(/\s*:\s*/);
    if(!valid.has(a)||!valid.has(b)){status.textContent='Use a cell address from A1 to CV100.';return;}
    selectAddress(a,b);
  });
  function selectAddress(a,b=a){
    if(!valid.has(a)||!valid.has(b))return false;
    ensureGrid();const n=nodes.get(a);if(n?.closest('td').hidden)return false;
    n.focus({preventScroll:true});active=a;rangeEnd=b===a?null:b;n.scrollIntoView({block:'nearest',inline:'nearest'});paint();return true;
  }
  function ensureGrid(){
    if(built)return;built=true;
    const head=el('tr');head.append(el('th'));
    for(const c of cols){const h=el('th',c);h.scope='col';addResizer(h,'widths',c);head.append(h);}
    by('sheetHead').append(head);
    const frag=document.createDocumentFragment();
    for(let row=1;row<=count;row++){
      const tr=el('tr');allRows.push(tr);tr.style.height='27px';
      const label=el('th',row);label.scope='row';addResizer(label,'heights',row);tr.append(label);
      for(const c of cols){
        const a=c+row, td=el('td'), input=el('input');input.type='text';input.maxLength=160;input.autocomplete='off';input.dataset.addr=a;input.setAttribute('aria-label','Cell '+a);
        td.append(input);tr.append(td);nodes.set(a,input);cells.set(a,td);
      }
      frag.append(tr);
    }
    by('sheetBody').append(frag);rendered.clear();layout();
  }
  const grid=by('sheetBody');
  grid.addEventListener('focusin',e=>{const n=e.target,a=n?.dataset.addr;if(!a)return;active=a;rangeEnd=null;editAddress=a;editRemembered=false;paint();n.value=book[tab][a]||'';n.select();});
  grid.addEventListener('input',e=>{const n=e.target,a=n?.dataset.addr;if(!a)return;if(editAddress!==a||!editRemembered){remember();editAddress=a;editRemembered=true;}set(a,n.value);paint();});
  grid.addEventListener('focusout',e=>{const n=e.target,a=n?.dataset.addr;if(a)n.value=formatDisplay(show(a),meta[tab].rich?.styles?.[a]);});
  grid.addEventListener('keydown',e=>{
    const a=e.target?.dataset.addr;if(!a)return;
    if(e.shiftKey&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();const [r,x]=rc(rangeEnd||active);
      const rr=Math.max(1,Math.min(count,r+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0))),cc=Math.max(0,Math.min(cols.length-1,x+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)));
      rangeEnd=cols[cc]+rr;if(rangeEnd===active)rangeEnd=null;
      nodes.get(rangeEnd||active)?.scrollIntoView({block:'nearest',inline:'nearest'});paint();return;
    }
    // Arrow keys move the selection when a cell is selected. During a typed
    // edit, leave plain arrows available to move the insertion caret.
    if(!editRemembered&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      e.preventDefault();let [r,c]=rc(a);const span=meta[tab].merge[a];
      if(span&&(e.key==='ArrowDown'||e.key==='ArrowRight')){const [y,x]=rc(span);if(e.key==='ArrowDown')r=y;else c=x;}
      const dr=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0,dc=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
      do{r+=dr;c+=dc;if(r<1||r>count||c<0||c>=cols.length)return;}while(cells.get(cols[c]+r).hidden);
      nodes.get(cols[c]+r)?.focus();return;
    }
    if(e.key==='Enter'){e.preventDefault();const [r,c]=rc(a);if(r<count)nodes.get(cols[c]+(r+1))?.focus();else e.target.blur();}
  });
  new MutationObserver(()=>{if(!root.hidden){ensureGrid();paint();}}).observe(root,{attributes:true,attributeFilter:['hidden']});
  bar.addEventListener('focus',()=>{editRemembered=false;});
  bar.addEventListener('input',()=>{if(!editRemembered){remember();editRemembered=true;}set(active,bar.value);paint();});
  bar.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();bar.blur();paint();}});
  function refreshTabs(){
    const tabs=by('xlSheetTabs');tabs.replaceChildren();
    names.forEach((n,i)=>{const b=el('button',n);b.type='button';b.dataset.sheetTab=i;b.setAttribute('aria-pressed',String(i===tab));b.onclick=()=>{tab=i;active='A1';rangeEnd=null;resizeUndo=null;refreshTabs();layout();paint();save(false);};tabs.append(b);});
    by('xlAddTab').disabled=by('xlAddRibbon').disabled=names.length>=12;
  }
  const colgroup=by('xlCols');colgroup.append(el('col'));for(const c of cols){const col=el('col');col.dataset.col=c;col.style.width='112px';colNodes.set(c,col);colgroup.append(col);}
  const field=(id,val)=>{const e=by(id);if(e!==document.activeElement)e.value=val;};
  function layout(){
    const m=meta[tab];let width=43;
    colgroup.firstElementChild.style.width='43px';
    for(const c of cols){const px=m.widths[c]||112;width+=px;const node=colNodes.get(c);if(node.style.width!==px+'px')node.style.width=px+'px';}
    colgroup.parentElement.style.width=width+'px';colgroup.parentElement.style.minWidth=width+'px';
    const filters=m.rich?.filter, query=typeof filters?.query==='string'?filters.query.trim().toLowerCase():'';
    for(const row of new Set([...oldResizeRows,...Object.keys(m.heights)])){const tr=allRows[Number(row)-1];if(tr)tr.style.height=(m.heights[row]||27)+'px';}
    if(built&&(query||oldResizeCols.size)){
      const scope=filters?.range, affected=new Set();
      if(query&&scope){const cache=new Map();for(let r=Math.max(0,scope.r1+1);r<=Math.min(count-1,scope.r2);r++){affected.add(r);let match=false;for(let c=Math.max(0,scope.c1);c<=Math.min(cols.length-1,scope.c2);c++)if(show(cols[c]+(r+1),cache).toLowerCase().includes(query)){match=true;break;}allRows[r].hidden=!match;}}
      for(const r of oldResizeCols)if(!affected.has(r))allRows[r].hidden=false;
      oldResizeCols=affected;
    }
    oldResizeRows=new Set(Object.keys(m.heights));
    const covered=new Set();
    for(const [a,end] of Object.entries(m.merge))range(a,end).slice(1).forEach(v=>covered.add(v));
    const spans=new Set([...Object.keys(m.merge),...covered]);
    for(const a of new Set([...previousSpans,...spans])){const td=cells.get(a);if(!td)continue;const end=m.merge[a];td.hidden=covered.has(a);const [r,c,y,x]=bounds(a,end||a);td.colSpan=x-c+1;td.rowSpan=y-r+1;td.classList.toggle('xl-merged',!!end);}
    if(built)previousSpans=spans;
    root.classList.toggle('xl-no-grid',!m.grid);
    by('xlGridlines').setAttribute('aria-pressed',String(m.grid));
  }
  function selectedTools(){
    const m=meta[tab],f=m.format[active]||0;
    by('xlBold')?.setAttribute('aria-pressed',String(!!(f&1)));
    by('xlFill')?.setAttribute('aria-pressed',String(!!(f&2)));
    by('xlMerge').textContent=m.merge[active]?'Unmerge':'Merge & Center';
    by('xlMerge').disabled=!m.merge[active]&&!rangeEnd;undo.disabled=!resizeUndo||resizeUndo.sheet!==tab;
    field('xlWidth',m.widths[parts(active)[0]]||112);field('xlHeight',m.heights[parts(active)[1]]||27);
  }
  root.querySelectorAll('[data-xl-pane]').forEach(b=>b.onclick=()=>{
    for(const v of root.querySelectorAll('[data-xl-pane]'))v.setAttribute('aria-pressed',String(v===b));
    for(const pane of root.querySelectorAll('[data-xl-command]'))pane.hidden=pane.dataset.xlCommand!==b.dataset.xlPane;
  });
  function addSheet(){
    if(names.length>=12)return;
    names.push('Sheet'+(names.length+1));book.push({});meta.push(cleanMeta({}));tab=book.length-1;active='A1';rangeEnd=null;resizeUndo=null;refreshTabs();layout();paint();save();
  }
  by('xlAddRibbon').onclick=by('xlAddTab').onclick=addSheet;
  for(const [id,bit] of [['xlBold',1],['xlFill',2]])if(by(id)&&!by(id).dataset.wbAction)by(id).onclick=()=>{remember();meta[tab].format[active]=(meta[tab].format[active]||0)^bit;paint();save();};
  if(by('xlClear')&&!by('xlClear').dataset.wbAction)by('xlClear').onclick=()=>{remember();set(active,'');paint();};
  by('xlGridlines').onclick=()=>{remember();meta[tab].grid=!meta[tab].grid;layout();save();};
  by('xlApply').onclick=()=>{
    const m=meta[tab],width=by('xlWidth'),height=by('xlHeight');
    if(!width.reportValidity()||!height.reportValidity())return;
    remember();resizeUndo={sheet:tab,changes:[['widths',parts(active)[0],m.widths[parts(active)[0]]],['heights',parts(active)[1],m.heights[parts(active)[1]]]]};m.widths[parts(active)[0]]=Number(width.value)||112;m.heights[parts(active)[1]]=Number(height.value)||27;layout();paint();save();
  };
  by('xlMerge').onclick=()=>{
    const m=meta[tab];
    let feedback;
    if(m.merge[active]&&!rangeEnd){const span=active+':'+m.merge[active];remember();delete m.merge[active];feedback='Unmerged '+span+'.';}
    else {
      if(!rangeEnd)return;
      const [r,c,y,x]=bounds(active,rangeEnd), top=cols[c]+r, end=cols[x]+y;
      const selected=range(top,end),occupied=new Set(Object.entries(m.merge).flatMap(([a,b])=>range(a,b)));
      if(selected.some(v=>occupied.has(v))){rangeStatus.textContent='Already merged cells overlap this range. Unmerge them first.';return;}
      const blocked=selected.find((v,i)=>i>0&&(book[tab][v]||m.format[v]||m.rich?.styles?.[v]||m.rich?.notes?.[v]));
      if(blocked){rangeStatus.textContent='Cannot merge: '+blocked+' contains data, formatting, or a note. Nothing was changed.';return;}
      remember();m.merge[top]=end;active=top;feedback='Merged and centered '+top+':'+end+'.';
    }
    rangeEnd=null;
    layout();paint();save();status.textContent=feedback;
  };
  by('xlInsertFormula').onclick=()=>{
    remember();bar.value='='+by('xlFormula').value+'()';bar.focus();bar.setSelectionRange(bar.value.length-1,bar.value.length-1);
    set(active,bar.value);paint();
  };
  const backstage=by('xlBackstage'), saveForm=by('xlSaveForm');
  function openSaved(file){
    if(dirty&&file.id!==currentId&&!confirm('Open this saved workbook? Unsaved changes to the current workbook will be replaced.'))return;
    if(file.id!==currentId||!dirty){read(copy(file.workbook));history.length=0;currentId=file.id;dirty=false;openedSample=false;tab=0;active='A1';rangeEnd=null;resizeUndo=null;refreshTabs();layout();paint();save(false);}
    if(backstage.open)backstage.close();
    if(root.hidden)document.querySelector('[data-launch="sheets"]').click();
  }
  function fileButton(file,subtitle){
    const b=el('button');b.type='button';b.className='xl-file';b.dataset.fileName=file.name;b.dataset.folder=file.folder;
    const icon=el('i');icon.innerHTML='<svg viewBox="0 0 16 16" width="80%" height="80%" aria-hidden="true" focusable="false"><path d="M2.5 3h11v10h-11zM2.5 8h11M8 3v10" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';icon.className='xl-file-icon';icon.setAttribute('aria-hidden','true');
    b.append(icon,el('span',file.name));if(subtitle)b.append(el('small',file.folder));b.onclick=()=>openSaved(file);window.AVFileShelf.source(b,'workbooks',file);return b;
  }
  function filesUI(){
    const desktop=by('xlDesktopFiles'), explorer=by('xlExplorerFiles'), recent=by('xlRecent');
    desktop.replaceChildren(...files.filter(f=>!f.trashed&&f.folder==='Desktop').map(f=>window.AVFileShelf.wrap(fileButton(f,false))));desktop.hidden=!desktop.children.length;
    explorer.replaceChildren(...files.filter(f=>!f.trashed).map(f=>fileButton(f,true)));
    recent.replaceChildren(...files.filter(f=>!f.trashed).sort((a,b)=>b.updated-a.updated).map(f=>fileButton(f,true)));
    if(!recent.children.length)recent.append(el('p','No saved workbooks yet.'));
  }
  function startSave(){saveForm.hidden=false;by('xlFolder').value=current()?.folder||'Desktop';by('xlName').value=current()?.name||'Book1.xlsx';by('xlFileError').textContent='';by('xlName').select();}
  function write(folder,name){
    const title=name.trim().replace(/\.xlsx$/i,'');
    const warn=by('xlFileError');
    if(!title||/[\\/:*?"<>|\u0000-\u001f]/.test(title)){warn.textContent='Enter a valid workbook name.';return false;}
    const final=title+'.xlsx', previous=files.find(f=>!f.trashed&&f.name.toLowerCase()===final.toLowerCase()&&f.folder===folder);
    if(previous&&previous.id!==currentId&&!confirm('Replace '+previous.name+' in '+folder+'?'))return false;
    const next={id:previous?.id||globalThis.crypto?.randomUUID?.()||Date.now().toString(36),name:final,folder,updated:Date.now(),workbook:copy(wb())};
    const results=[...files.filter(f=>f.id!==next.id),next];
    try{localStorage.setItem(fileKey,JSON.stringify(results));}
    catch{warn.textContent='Workbook could not be saved. Download an XLSX copy instead.';return false;}
    files=results;currentId=next.id;dirty=false;openedSample=false;save(false);status.textContent='Saved to '+folder+'.';filesUI();return true;
  }
  by('xlFile').onclick=()=>{saveForm.hidden=true;filesUI();backstage.showModal();};
  by('xlFileClose').onclick=()=>backstage.close();
  const sampleButton=el('button','Open refunds practice sample');sampleButton.type='button';by('xlFileNew').after(sampleButton);
  sampleButton.onclick=()=>{
   if(dirty&&!confirm('Open the practice sample? Unsaved changes to the current workbook will be replaced.'))return;
   read({cells:[{...sample},{}],names:['Refunds','Notes'],meta:[{},{}]});
   currentId=null;dirty=false;openedSample=true;history.length=0;tab=0;active='A1';rangeEnd=resizeUndo=null;
   refreshTabs();layout();paint();save(false);backstage.close();
  };
  by('xlSaveAs').onclick=startSave;
  by('xlSave').onclick=()=>{const f=current();if(!f){startSave();return;}if(write(f.folder,f.name))backstage.close();else saveForm.hidden=false;};
  saveForm.onsubmit=e=>{e.preventDefault();if(write(by('xlFolder').value,by('xlName').value))backstage.close();};
  by('xlDownload').onclick=()=>{
    const old=tab,caches=book.map(()=>new Map());
    const output=window.AvighnaSheetXlsx.build(wb(),(sheet,a)=>{tab=sheet;try{return show(a,caches[sheet]);}finally{tab=old;}},raw=>{try{parse(raw);return true;}catch{return false;}});
    const link=el('a');link.href=URL.createObjectURL(output);link.download=current()?.name||'Book1.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1200);
  };
  root.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&e.target.matches('.xl-resize')&&resizeUndo){e.preventDefault();undoResize();return;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();by('xlFile').click();by(e.shiftKey?'xlSaveAs':'xlSave').click();}});
  const addr0=(r,c)=>Number.isInteger(r)&&Number.isInteger(c)&&r>=0&&r<count&&c>=0&&c<cols.length?cols[c]+(r+1):'';
  window.AvighnaWorkbook={
    mailFiles:()=>files.filter(f=>!f.trashed).map(f=>({kind:'xlsx',id:f.id,name:f.name,folder:f.folder,workbook:f.workbook})),
    mailSave:attachment=>{
      if(!Array.isArray(attachment?.workbook?.cells)||!attachment.workbook.cells.length)return null;
      const title=String(attachment.name||'Office workbook.xlsx').replace(/\.xlsx$/i,'').replace(/[\\/:*?"<>|]/g,'_').slice(0,75)||'Office workbook';
      let name=title+'.xlsx',n=2;
      while(files.some(f=>!f.trashed&&f.folder==='Downloads'&&f.name.toLowerCase()===name.toLowerCase()))name=title+' ('+n+++').xlsx';
      const original=attachment.workbook,cells=original.cells.slice(0,12).map(clean),workbook={cells,names:cells.map((_,i)=>typeof original.names?.[i]==='string'?original.names[i].slice(0,28):'Sheet'+(i+1)),meta:cells.map((_,i)=>cleanMeta(original.meta?.[i]))};
      const f={id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36),name,folder:'Downloads',updated:Date.now(),workbook};
      const next=[...files,f];try{localStorage.setItem(fileKey,JSON.stringify(next));}catch{return null;}
      files=next;filesUI();return name;
    },
    address:addr0,
    sheet:()=>({cells:book[tab],meta:meta[tab]}),
    range:()=>{const [r,c,y,x]=bounds(active,rangeEnd||active);return {r1:r-1,c1:c,r2:y-1,c2:x};},
    read:(r,c)=>book[tab][addr0(r,c)]||'',
    display:(r,c)=>{const a=addr0(r,c);return a?show(a):'';},
    write:(r,c,v)=>{const a=addr0(r,c);if(!a)return false;remember();set(a,v);paint();return true;},
    select:(r,c)=>selectAddress(addr0(r,c)),
    mutate:(label,update)=>{
      if(typeof update!=='function')return false;
      const before=snapshot();
      try{if(update({cells:book[tab],meta:meta[tab]})===false){book[tab]=before.cells;meta[tab]=before.meta;return false;}}
      catch(error){book[tab]=before.cells;meta[tab]=before.meta;throw error;}
      book[tab]=clean(book[tab]);meta[tab]=cleanMeta(meta[tab]);history.push(before);if(history.length>35)history.shift();layout();paint();save();return true;
    },
    undo:undoSheet,
    redraw:()=>{layout();paint();}
  };
  document.dispatchEvent(new Event('avighna:workbook-ready'));
  if(by('xlFileNew'))by('xlFileNew').onclick=()=>{
    if(dirty&&!confirm('Create a blank workbook? Unsaved changes to the current workbook will be replaced.'))return;
    read({cells:[{}],names:['Sheet1'],meta:[{}]});currentId=null;dirty=false;openedSample=false;history.length=0;tab=0;active='A1';rangeEnd=resizeUndo=null;
    refreshTabs();layout();paint();save(false);backstage.close();
  };
  window.AVFileShelf.register('workbooks',{list:()=>files,purge(){const next=files.filter(f=>!f.trashed);try{localStorage.setItem(fileKey,JSON.stringify(next));}catch{return false;}files=next;filesUI();return true;},change(id,trashed){
   const f=files.find(f=>f.id===id);if(!f||(!trashed&&files.some(g=>g.id!==id&&!g.trashed&&g.folder===f.folder&&g.name.toLowerCase()===f.name.toLowerCase())))return false;
   const next=files.map(g=>g.id===id?{...g,trashed}:g);try{localStorage.setItem(fileKey,JSON.stringify(next));}catch{return false;}
   files=next;filesUI();return true;
  }});
  refreshTabs();layout();filesUI();
  by('sheetExport').addEventListener('click',()=>{
    const populated=Object.keys(book[tab]);
    const h=Math.max(1,...populated.map(a=>parts(a)[1])), w=Math.max(1,...populated.map(a=>rc(a)[1]+1));
    const csv=Array.from({length:h},(_,r)=>Array.from({length:w},(_,c)=>{
      let v=show(cols[c]+(r+1));if(/^[=+@-]/.test(v)&&!/^[-+]?\d+(?:\.\d+)?$/.test(v))v="'"+v;
      return '"'+v.replace(/"/g,'""')+'"';
    }).join(',')).join('\r\n');
    const link=el('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));link.download=tab?'notes-sheet.csv':'refunds-sheet.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  });
  if(!root.hidden)ensureGrid();save(false);paint();
})();
