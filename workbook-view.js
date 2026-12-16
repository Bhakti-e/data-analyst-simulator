(() => {
  'use strict';
  const by=id=>document.getElementById(id), root=by('app-sheets');
  if(!root)return;
  const print=by('xlPrintPreview'), file=by('xlBackstage'), page=by('xlPrintPage');
  document.body.append(print);
  by('xlHeadings').onclick=e=>e.currentTarget.setAttribute('aria-pressed',String(!root.classList.toggle('xl-headings-off')));
  by('xlZoom').onchange=e=>root.style.setProperty('--xl-view-zoom',String(Number(e.target.value)/100));
  by('xlRecentView').onclick=()=>{by('xlSaveForm').hidden=true;by('xlBackTitle').textContent='Open · Recent Workbooks';};
  by('xlSaveAs').addEventListener('click',()=>{by('xlBackTitle').textContent='Save As';});
  by('xlSave').addEventListener('click',()=>{if(file.open&&!by('xlSaveForm').hidden)by('xlBackTitle').textContent='Save workbook';});
  by('xlFile').addEventListener('click',()=>{by('xlBackTitle').textContent='Open · Recent Workbooks';});
  function preview(){
    const paper=by('xlPaper').value,orientation=by('xlOrient').value, margins=by('xlMargins').value;
    const pads={Narrow:'14px',Normal:'28px',Wide:'46px'};
    page.style.setProperty('--xl-preview-padding',pads[margins]);
    page.style.setProperty('--xl-preview-width',orientation==='Landscape'?'850px':paper==='Letter'?'650px':'680px');
    by('xlPrintSummary').textContent=paper+' · '+orientation+' · '+margins+' margins · Current sheet';
    const api=window.AvighnaWorkbook, table=document.createElement('table'), body=table.createTBody(), cells=api?.sheet?.().cells||{};
    const coords=Object.keys(cells).filter(x=>/^[A-Z]+[1-9]\d*$/.test(x)).map(x=>{const [,col,row]=x.match(/^([A-Z]+)(\d+)$/);return [+row,col.split('').reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)];});
    const height=Math.min(100,Math.max(1,...coords.map(x=>x[0]))),width=Math.min(100,Math.max(1,...coords.map(x=>x[1])));
    for(let r=0;r<height;r++){const tr=body.insertRow();for(let c=0;c<width;c++){const a=api?.address?.(r,c);tr.insertCell().textContent=api?.display?.(r,c)??cells[a]??'';}}
    page.replaceChildren(table);
    if(file.open)file.close();
    print.showModal();
  }
  by('xlFilePrint').onclick=by('xlLayoutPrint').onclick=preview;
  by('xlClosePrint').onclick=()=>print.close();
})();
