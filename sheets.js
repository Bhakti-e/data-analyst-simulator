(() => {
  'use strict';
  const root = document.querySelector('#app-sheets');
  const by = id => document.getElementById(id);
  const cols = 'ABCDEFGH'; const count = 24; const key = 'avighna-sheets-v1';
  const sample = {A1:'Region',B1:'Orders',C1:'Refunds',D1:'Net orders',A2:'South',B2:'38',C2:'3',D2:'=B2-C2',A3:'West',B3:'31',C3:'7',D3:'=B3-C3',A4:'North',B4:'23',C4:'1',D4:'=B4-C4',A5:'Total',D5:'=SUM(D2:D4)'};
  const addresses = Array.from({length:count}, (_, i) => [...cols].map(c => c+(i+1))).flat();
  const valid = new Set(addresses);
  let book = [{...sample}, {}], tab = 0, active = 'A1', persisted = true;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved) && saved.length === 2) book = saved.map(s => Object.fromEntries(addresses.filter(a => typeof s?.[a] === 'string').map(a => [a,s[a].slice(0,160)])));
  } catch {}
  const nodes = new Map();
  const bar = by('sheetFormula'), status = by('sheetStatus');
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
    const cache = new Map();
    for(const [a,node] of nodes) { if(node!==document.activeElement) node.value=show(a,cache); node.classList.toggle('selection',a===active); }
    by('sheetAddress').textContent=active;
    if (bar!==document.activeElement) bar.value=book[tab][active]||'';
  }
  function save() { try {localStorage.setItem(key,JSON.stringify(book));} catch {persisted=false;} status.textContent=persisted?'Saved on this device':'Local storage unavailable. Export a CSV to keep a copy.'; }
  function set(a,v) {if(v) book[tab][a]=v.slice(0,160); else delete book[tab][a]; save(); }
  const el=(tag,content)=>{const n=document.createElement(tag); if(content)n.textContent=content;return n;};
  const head=el('tr'); head.append(el('th'));
  for(const c of cols){const h=el('th',c);h.scope='col';head.append(h);}
  by('sheetHead').append(head);
  for(let row=1;row<=count;row++){
    const tr=el('tr');const label=el('th',row);label.scope='row';tr.append(label);
    for(const c of cols){const a=c+row;const td=el('td');const input=el('input'); input.type='text';input.maxLength=160;input.autocomplete='off';input.setAttribute('aria-label','Cell '+a);
      input.addEventListener('focus',()=>{active=a;paint();input.value=book[tab][a]||'';input.select();});
      input.addEventListener('input',()=>{set(a,input.value);paint();});
      input.addEventListener('blur',()=>{input.value=show(a);});
      input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();nodes.get(c+(row+1))?.focus();if(row===count)input.blur();}});
      td.append(input);tr.append(td);nodes.set(a,input);
    }
    by('sheetBody').append(tr);
  }
  bar.addEventListener('input',()=>{set(active,bar.value);paint();});
  bar.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();bar.blur();paint();}});
  root.querySelectorAll('[data-sheet-tab]').forEach(btn=>btn.addEventListener('click',()=>{tab=Number(btn.dataset.sheetTab);active='A1';root.querySelectorAll('[data-sheet-tab]').forEach(other=>other.setAttribute('aria-pressed',String(btn===other)));paint();}));
  by('sheetExport').addEventListener('click',()=>{
    const populated=Object.keys(book[tab]);
    const h=Math.max(1,...populated.map(a=>Number(a.slice(1)))), w=Math.max(1,...populated.map(a=>cols.indexOf(a[0])+1));
    const csv=Array.from({length:h},(_,r)=>Array.from({length:w},(_,c)=>{
      let v=show(cols[c]+(r+1));if(/^[=+@-]/.test(v)&&!/^[-+]?\d+(?:\.\d+)?$/.test(v))v="'"+v;
      return '"'+v.replace(/"/g,'""')+'"';
    }).join(',')).join('\r\n');
    const link=el('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));link.download=tab?'notes-sheet.csv':'refunds-sheet.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  });
  save();paint();
})();
