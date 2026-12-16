(() => {
  'use strict';
  const root = document.querySelector('#app-sheets');
  const by = id => document.getElementById(id);
  const cols = 'ABCDEFGH'; const count = 24; const key = 'avighna-sheets-v1';
  const sample = {A1:'Region',B1:'Orders',C1:'Refunds',D1:'Net orders',A2:'South',B2:'38',C2:'3',D2:'=B2-C2',A3:'West',B3:'31',C3:'7',D3:'=B3-C3',A4:'North',B4:'23',C4:'1',D4:'=B4-C4',A5:'Total',D5:'=SUM(D2:D4)'};
  const addresses = Array.from({length:count}, (_, i) => [...cols].map(c => c+(i+1))).flat();
  const valid = new Set(addresses);
  const rc=a=>[+a.slice(1),cols.indexOf(a[0])];
  function bounds(a,b){const [r,c]=rc(a),[y,x]=rc(b);return [Math.min(r,y),Math.min(c,x),Math.max(r,y),Math.max(c,x)];}
  function range(a,b){const [r,c,y,x]=bounds(a,b),out=[];for(let j=r;j<=y;j++)for(let i=c;i<=x;i++)out.push(cols[i]+j);return out;}
  let rangeEnd=null,resizeUndo=null;

  const folders=['Desktop','Documents','Downloads'], draftKey='avighna-analyst-workbook-draft-v2', fileKey='avighna-analyst-workbooks-v2';
  let book=[{...sample},{}], names=['Refunds','Notes'], meta=[{},{}], files=[], currentId=null, tab=0, active='A1', dirty=false;
  const copy=v=>JSON.parse(JSON.stringify(v));
  function clean(cells) {return Object.fromEntries(addresses.filter(a=>typeof cells?.[a]==='string').map(a=>[a,cells[a].slice(0,160)]));}
  function cleanMeta(m){
    const format={},widths={},heights={},merge={};
    const covered=new Set();
    for(const a of addresses){
      if([1,2,3].includes(m?.format?.[a]))format[a]=m.format[a];
      const end=m?.merge?.[a];if(!valid.has(end)||end===a)continue;
      const [r,c]=rc(a),[y,x]=rc(end);if(y<r||x<c)continue;
      const selection=range(a,end);if(selection.some(v=>covered.has(v)))continue;
      merge[a]=end;selection.forEach(v=>covered.add(v));
    }
    for(const a of cols)if(Number.isFinite(m?.widths?.[a]))widths[a]=Math.max(64,Math.min(260,m.widths[a]));
    for(let r=1;r<=count;r++)if(Number.isFinite(m?.heights?.[r]))heights[r]=Math.max(24,Math.min(85,m.heights[r]));
    return {format,widths,heights,merge,grid:m?.grid!==false};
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
    if(read(draft?.workbook)){currentId=files.some(f=>f.id===draft.id)?draft.id:null;dirty=!!draft.dirty;tab=Math.max(0,Math.min(Number(draft.tab)||0,book.length-1));}
  }catch{}
  meta=book.map((_,i)=>cleanMeta(meta[i]));
  const nodes = new Map(), cells=new Map();
  const bar = by('sheetFormula'), status = by('sheetStatus');
  const wb=()=>({cells:book,names,meta});
  const current=()=>files.find(f=>f.id===currentId&&!f.trashed);
  function save(changed=true) {
    if(changed)dirty=true;
    try {localStorage.setItem(draftKey,JSON.stringify({workbook:wb(),id:currentId,tab,dirty}));status.textContent=dirty?'Draft saved on this device':'Ready';}
    catch {status.textContent='Local storage unavailable. Download a copy to keep your work.';}
    by('xlTitle').textContent=(current()?.name||'Book1').replace(/\.xlsx$/i,'');
  }
  const errors = ['#FORMULA!','#VALUE!','#DIV/0!','#CYCLE!'];
  function value(a, seen = new Set(), cache = new Map()) {
    if (seen.has(a)) throw new Error('#CYCLE!');
    if (cache.has(a)) return cache.get(a);
    const raw = book[tab][a] || '';
    if (!raw.startsWith('=')) return raw;
    const s = raw.slice(1).toUpperCase().replace(/\s/g,'');
    const remainder = s.match(/\d+(?:\.\d+)?|[A-Z]+\d*|[+*\/(),:-]/g) || [];
    if (remainder.join('') !== s || !s) throw new Error('#FORMULA!');
    let i = 0;
    const path = new Set([...seen,a]);
    const numeric = v => {
      if (v === '') return 0;
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(String(v))) throw new Error('#VALUE!');
      return Number(v);
    };
    const ref = x => {
      if (!valid.has(x)) throw new Error('#FORMULA!');
      return numeric(value(x,path,cache));
    };
    const take = c => { if (remainder[i] === c) {i++; return true;} return false; };
    const must = c => { if (!take(c)) throw new Error('#FORMULA!'); };
    function atom() {
      if (take('-')) return -atom();
      if (take('+')) return atom();
      if (take('(')) { const n = add(); must(')'); return n; }
      const t = remainder[i++];
      if (t && /^\d/.test(t)) return Number(t);
      if (valid.has(t)) return ref(t);
      if (!['SUM','AVERAGE','MIN','MAX','COUNT'].includes(t)) throw new Error('#FORMULA!');
      must('(');
      const values = [];
      do {
        if (valid.has(remainder[i]) && remainder[i+1] === ':') {
          const l = remainder[i++]; i++; const r = remainder[i++];
          if (!valid.has(r)) throw new Error('#FORMULA!');
          const rows=[+l.slice(1),+r.slice(1)].sort((a,b)=>a-b), columns=[cols.indexOf(l[0]),cols.indexOf(r[0])].sort((a,b)=>a-b);
          for (let row=rows[0];row<=rows[1];row++) for(let c=columns[0];c<=columns[1];c++) {
            const v = value(cols[c]+row,path,cache);
            if (v!=='' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(String(v))) values.push(numeric(v));
          }
        } else values.push(add());
      } while(take(','));
      must(')');
      if(t==='COUNT') return values.length;
      if(t==='MIN') return values.length ? Math.min(...values) : 0;
      if(t==='MAX') return values.length ? Math.max(...values) : 0;
      const sum=values.reduce((acc,n)=>acc+n,0);
      if(t==='AVERAGE' && !values.length) throw new Error('#DIV/0!');
      return t==='AVERAGE'?sum/values.length:sum;
    }
    function product() { let n=atom(); for (;;) { if(take('*')) n*=atom(); else if(take('/')) { const d=atom(); if(d===0) throw new Error('#DIV/0!'); n/=d; } else return n; } }
    function add() { let n=product(); for (;;) { if(take('+')) n+=product(); else if(take('-')) n-=product(); else return n; } }
    const result=add();
    if (i !== remainder.length) throw new Error('#FORMULA!');
    if (!Number.isFinite(result)) throw new Error('#VALUE!');
    cache.set(a,result); return result;
  }
  function show(a, cache) {
    try { const v=value(a,undefined,cache); return typeof v==='number' ? String(Number(v.toPrecision(12))) : v; }
    catch(e) {return errors.includes(e.message)?e.message:'#FORMULA!';}
  }
  function paint() {
    const cache = new Map(),picked=new Set(range(active,rangeEnd||active));
    for(const [a,node] of nodes) { if(node!==document.activeElement) node.value=show(a,cache); node.classList.toggle('selection',a===active);node.classList.toggle('xl-in-range',!!rangeEnd&&picked.has(a));const format=meta[tab].format[a]||0;node.classList.toggle('xl-bold',!!(format&1));node.classList.toggle('xl-fill',!!(format&2)); }
    by('sheetAddress').textContent=rangeEnd?active+':'+rangeEnd:active;
    if (bar!==document.activeElement) bar.value=book[tab][active]||'';
    selectedTools();
  }
  function set(a,v) {if(v) book[tab][a]=v.slice(0,160); else delete book[tab][a]; save(); }
  const el=(tag,content)=>{const n=document.createElement(tag); if(content)n.textContent=content;return n;};
  function undoResize(){if(!resizeUndo||resizeUndo.sheet!==tab)return;const a=resizeUndo;resizeUndo=null;const m=meta[tab];for(const [axis,k,before] of a.changes){if(before==null)delete m[axis][k];else m[axis][k]=before;}layout();paint();save();}
  const undo=el('button','Undo resize');undo.type='button';undo.id='xlUndoResize';undo.onclick=undoResize;
  by('xlApply').after(undo);
  const rangeForm=el('label','Select range ');const rangeBox=el('input');rangeBox.placeholder='A1:B3';rangeBox.setAttribute('aria-label','Select range');rangeBox.maxLength=12;
  const rangeSelect=el('button','Select');rangeSelect.type='button';rangeForm.append(rangeBox);by('xlMerge').before(rangeForm,rangeSelect);
  rangeSelect.onclick=()=>{const [a,b]=rangeBox.value.toUpperCase().trim().split(/\s*:\s*/);if(!valid.has(a)||!valid.has(b)){status.textContent='Enter a range such as A1:B3.';return;}active=a;rangeEnd=b===a?null:b;paint();};
  function addResizer(h,axis,k){
    const handle=el('button');handle.type='button';handle.className='xl-resize xl-resize-'+axis;handle.setAttribute('aria-label','Resize '+(axis==='widths'?'column ':'row ')+k);h.append(handle);
    const vertical=axis==='heights',def=vertical?27:112,min=vertical?24:64,max=vertical?85:260;
    let dragging=null;
    const preview=(next)=>{meta[tab][axis][k]=Math.min(max,Math.max(min,Math.round(next)));layout();};
    const finish=(before)=>{if((meta[tab][axis][k]??def)===(before??def)){if(before==null)delete meta[tab][axis][k];return;}resizeUndo={sheet:tab,changes:[[axis,k,before]]};paint();save();};
    const pos=e=>vertical?e.clientY:e.clientX;
    handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;const before=meta[tab][axis][k];dragging={id:e.pointerId,start:pos(e),before};handle.setPointerCapture(e.pointerId);handle.focus({preventScroll:true});e.preventDefault();});
    handle.addEventListener('pointermove',e=>{if(dragging?.id===e.pointerId)preview((dragging.before??def)+pos(e)-dragging.start);});
    handle.addEventListener('pointerup',e=>{if(dragging?.id===e.pointerId){const last=dragging;dragging=null;finish(last.before);}});
    handle.addEventListener('pointercancel',()=>{if(!dragging)return;const {before}=dragging;dragging=null;if(before==null)delete meta[tab][axis][k];else meta[tab][axis][k]=before;layout();});
    handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const before=meta[tab][axis][k];preview((before??def)+(['ArrowLeft','ArrowUp'].includes(e.key)?-8:8));finish(before);});
  }
  const head=el('tr'); head.append(el('th'));
  for(const c of cols){const h=el('th',c);h.scope='col';addResizer(h,'widths',c);head.append(h);}
  by('sheetHead').append(head);
  for(let row=1;row<=count;row++){
    const tr=el('tr');const label=el('th',row);label.scope='row';addResizer(label,'heights',row);tr.append(label);
    for(const c of cols){const a=c+row;const td=el('td');const input=el('input'); input.type='text';input.maxLength=160;input.autocomplete='off';input.setAttribute('aria-label','Cell '+a);
      input.addEventListener('focus',()=>{active=a;rangeEnd=null;paint();input.value=book[tab][a]||'';input.select();});
      input.addEventListener('input',()=>{set(a,input.value);paint();});
      input.addEventListener('blur',()=>{input.value=show(a);});
      input.addEventListener('keydown',e=>{if(e.shiftKey&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();const [r,x]=rc(rangeEnd||active);const rr=Math.max(1,Math.min(count,r+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0))),cc=Math.max(0,Math.min(cols.length-1,x+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)));
        rangeEnd=cols[cc]+rr;if(rangeEnd===active)rangeEnd=null;paint();return;
      }if(e.key==='Enter'){e.preventDefault();nodes.get(c+(row+1))?.focus();if(row===count)input.blur();}});
      td.append(input);tr.append(td);nodes.set(a,input);cells.set(a,td);
    }
    by('sheetBody').append(tr);
  }
  bar.addEventListener('input',()=>{set(active,bar.value);paint();});
  bar.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();bar.blur();paint();}});
  function refreshTabs(){
    const tabs=by('xlSheetTabs');tabs.replaceChildren();
    names.forEach((n,i)=>{const b=el('button',n);b.type='button';b.dataset.sheetTab=i;b.setAttribute('aria-pressed',String(i===tab));b.onclick=()=>{tab=i;active='A1';rangeEnd=null;resizeUndo=null;refreshTabs();layout();paint();save(false);};tabs.append(b);});
    by('xlAddTab').disabled=by('xlAddRibbon').disabled=names.length>=12;
  }
  const colgroup=by('xlCols');colgroup.append(el('col'));for(const c of cols){const col=el('col');col.dataset.col=c;colgroup.append(col);}
  const field=(id,val)=>{const e=by(id);if(e!==document.activeElement)e.value=val;};
  function layout(){
    const m=meta[tab];let width=43;
    colgroup.firstElementChild.style.width='43px';
    for(const c of cols){const px=m.widths[c]||112;width+=px;colgroup.querySelector('[data-col='+c+']').style.width=px+'px';}
    colgroup.parentElement.style.width=width+'px';colgroup.parentElement.style.minWidth=width+'px';
    [...by('sheetBody').children].forEach((tr,i)=>{tr.style.height=(m.heights[i+1]||27)+'px';});
    const covered=new Set();
    for(const [a,end] of Object.entries(m.merge))range(a,end).slice(1).forEach(v=>covered.add(v));
    for(const [a,td] of cells){const end=m.merge[a];td.hidden=covered.has(a);const [r,c,y,x]=bounds(a,end||a);td.colSpan=x-c+1;td.rowSpan=y-r+1;td.classList.toggle('xl-merged',!!end);}

    root.classList.toggle('xl-no-grid',!m.grid);
    by('xlGridlines').setAttribute('aria-pressed',String(m.grid));
  }
  function selectedTools(){
    const m=meta[tab],f=m.format[active]||0;
    by('xlBold').setAttribute('aria-pressed',String(!!(f&1)));
    by('xlFill').setAttribute('aria-pressed',String(!!(f&2)));
    by('xlMerge').textContent=m.merge[active]?'Unmerge':'Merge & Center';
    by('xlMerge').disabled=!m.merge[active]&&!rangeEnd;undo.disabled=!resizeUndo||resizeUndo.sheet!==tab;
    field('xlWidth',m.widths[active[0]]||112);field('xlHeight',m.heights[active.slice(1)]||27);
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
  for(const [id,bit] of [['xlBold',1],['xlFill',2]])by(id).onclick=()=>{meta[tab].format[active]=(meta[tab].format[active]||0)^bit;paint();save();};
  by('xlClear').onclick=()=>{set(active,'');paint();};
  by('xlGridlines').onclick=()=>{meta[tab].grid=!meta[tab].grid;layout();save();};
  by('xlApply').onclick=()=>{
    const m=meta[tab],width=by('xlWidth'),height=by('xlHeight');
    if(!width.reportValidity()||!height.reportValidity())return;
    resizeUndo={sheet:tab,changes:[['widths',active[0],m.widths[active[0]]],['heights',active.slice(1),m.heights[active.slice(1)]]]};m.widths[active[0]]=Number(width.value)||112;m.heights[active.slice(1)]=Number(height.value)||27;layout();paint();save();
  };
  by('xlMerge').onclick=()=>{
    const m=meta[tab];
    if(m.merge[active]&&!rangeEnd)delete m.merge[active];
    else {
      if(!rangeEnd)return;
      const [r,c,y,x]=bounds(active,rangeEnd), top=cols[c]+r, end=cols[x]+y;
      const selected=range(top,end),occupied=new Set(Object.entries(m.merge).flatMap(([a,b])=>range(a,b)));
      if(selected.some((v,i)=>occupied.has(v)||(i>0&&(book[tab][v]||m.format[v])))){status.textContent='The other cells must be empty and unformatted. No data changed.';return;}
      m.merge[top]=end;active=top;
    }
    rangeEnd=null;
    layout();paint();save();
  };
  by('xlInsertFormula').onclick=()=>{
    bar.value='='+by('xlFormula').value+'()';bar.focus();bar.setSelectionRange(bar.value.length-1,bar.value.length-1);
    set(active,bar.value);paint();
  };
  const backstage=by('xlBackstage'), saveForm=by('xlSaveForm');
  function openSaved(file){
    if(dirty&&file.id!==currentId&&!confirm('Open this saved workbook? Unsaved changes to the current workbook will be replaced.'))return;
    if(file.id!==currentId||!dirty){read(copy(file.workbook));currentId=file.id;dirty=false;tab=0;active='A1';rangeEnd=null;resizeUndo=null;refreshTabs();layout();paint();save(false);}
    if(backstage.open)backstage.close();
    if(root.hidden)document.querySelector('[data-launch="sheets"]').click();
  }
  function fileButton(file,subtitle){
    const b=el('button');b.type='button';b.className='xl-file';b.dataset.fileName=file.name;b.dataset.folder=file.folder;
    const icon=el('i','X');icon.className='xl-file-icon';icon.setAttribute('aria-hidden','true');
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
    files=results;currentId=next.id;dirty=false;save(false);status.textContent='Saved to '+folder+'.';filesUI();return true;
  }
  by('xlFile').onclick=()=>{saveForm.hidden=true;filesUI();backstage.showModal();};
  by('xlFileClose').onclick=()=>backstage.close();
  by('xlSaveAs').onclick=startSave;
  by('xlSave').onclick=()=>{const f=current();if(!f){startSave();return;}if(write(f.folder,f.name))backstage.close();else saveForm.hidden=false;};
  saveForm.onsubmit=e=>{e.preventDefault();if(write(by('xlFolder').value,by('xlName').value))backstage.close();};
  by('xlDownload').onclick=()=>{
    const old=tab;
    const output=window.AvighnaSheetXlsx.build(wb(),(sheet,a)=>{tab=sheet;try{return show(a);}finally{tab=old;}});
    const link=el('a');link.href=URL.createObjectURL(output);link.download=current()?.name||'Book1.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1200);
  };
  root.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&e.target.matches('.xl-resize')&&resizeUndo){e.preventDefault();undoResize();return;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();by('xlFile').click();by(e.shiftKey?'xlSaveAs':'xlSave').click();}});
  window.AVFileShelf.register('workbooks',{list:()=>files,change(id,trashed){
   const f=files.find(f=>f.id===id);if(!f||(!trashed&&files.some(g=>g.id!==id&&!g.trashed&&g.folder===f.folder&&g.name.toLowerCase()===f.name.toLowerCase())))return false;
   const next=files.map(g=>g.id===id?{...g,trashed}:g);try{localStorage.setItem(fileKey,JSON.stringify(next));}catch{return false;}
   files=next;filesUI();return true;
  }});
  refreshTabs();layout();filesUI();
  by('sheetExport').addEventListener('click',()=>{
    const populated=Object.keys(book[tab]);
    const h=Math.max(1,...populated.map(a=>Number(a.slice(1)))), w=Math.max(1,...populated.map(a=>cols.indexOf(a[0])+1));
    const csv=Array.from({length:h},(_,r)=>Array.from({length:w},(_,c)=>{
      let v=show(cols[c]+(r+1));if(/^[=+@-]/.test(v)&&!/^[-+]?\d+(?:\.\d+)?$/.test(v))v="'"+v;
      return '"'+v.replace(/"/g,'""')+'"';
    }).join(',')).join('\r\n');
    const link=el('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));link.download=tab?'notes-sheet.csv':'refunds-sheet.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  });
  save(false);paint();
})();
