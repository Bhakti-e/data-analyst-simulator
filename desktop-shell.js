(() => {
  const $=id=>document.getElementById(id);
  const desktop=$('workstationHome'), files=$('app-files');
  if(!desktop||!files)return;
  const footer=desktop.querySelector('.desktop-taskbar'), apps=[...desktop.querySelectorAll('[data-launch]')];
  const start=document.createElement('button');start.type='button';start.id='daStart';start.setAttribute('aria-expanded','false');start.setAttribute('aria-controls','daStartPanel');start.textContent='▦ Start';
  const menu=document.createElement('div');menu.id='daStartPanel';menu.hidden=true;menu.setAttribute('aria-label','Start applications');
  const showStart=shown=>{menu.hidden=!shown;start.setAttribute('aria-expanded',String(shown));if(shown)menu.querySelector('button')?.focus();};
  for(const app of apps){const link=document.createElement('button');link.type='button';link.textContent=app.textContent.trim().replace(/^[^A-Za-z]+/,'');const label=app.lastElementChild?.textContent.trim();if(label)link.textContent=label;link.onclick=()=>{showStart(false);app.click();};menu.append(link);}
  start.onclick=()=>showStart(menu.hidden);
  desktop.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.stopPropagation();showStart(false);start.focus();}});
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!start.contains(e.target))showStart(false);});
  new MutationObserver(()=>{if(desktop.hidden)showStart(false);}).observe(desktop,{attributes:true,attributeFilter:['hidden']});
  footer.prepend(start);footer.append(menu);
  const desktopButton=document.createElement('button');desktopButton.type='button';desktopButton.textContent='Desktop';
  desktopButton.id='daTaskDesktop';desktopButton.setAttribute('aria-current','page');desktopButton.onclick=()=>$('desktopHome').click();
  const officeButton=document.createElement('button');officeButton.type='button';officeButton.textContent='Return to office';
  officeButton.id='daTaskOffice';officeButton.onclick=()=>$('close').click();
  start.after(desktopButton,officeButton);
  const clock=document.createElement('time');clock.id='daDesktopClock';clock.setAttribute('aria-label','Local time');
  const fmt=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const updateClock=()=>{clock.textContent=fmt.format(new Date());};
  updateClock();setInterval(updateClock,15000);footer.append(clock);
  const oldHead=files.querySelector('h2'), oldCopy=files.querySelector('p'), ledger=$('workspaceQA'), source=$('daNoteFiles'), workbookSource=$('xlExplorerFiles'), wordSource=$('daWordExplorer'), pptSource=$('dapExplorer');
  const exports=['workspaceCSV','workspaceReport'].map($).filter(Boolean);
  const homeNames=['Home','Desktop','Downloads','Documents','Work files'];
  const shell=document.createElement('div');shell.className='da-explorer';
  shell.innerHTML='<div class="dax-title"><span aria-hidden="true">▰</span> File Explorer</div><div class="dax-bar"><button type="button" data-explorer-back aria-label="Back to previous folder">‹</button><div class="dax-address" aria-label="Current folder"></div><label><span class="dax-sr">Search current folder</span><input type="search" placeholder="Search Home"></label></div><div class="dax-layout"><div class="dax-nav" role="navigation" aria-label="Virtual folders"></div><div class="dax-content"><h2>Home</h2><div class="dax-control"><button type="button" data-view="details" aria-pressed="true">Details</button><button type="button" data-view="icons" aria-pressed="false">Icons</button></div><div class="dax-quick"></div><div class="dax-head"><span>Name</span><span>Type</span><span>Location</span></div><div class="dax-results"></div></div></div><div class="dax-foot"><output aria-live="polite"></output><span>In-game files only</span></div>';
  files.prepend(shell);
  if(oldHead)oldHead.hidden=true;if(oldCopy)oldCopy.hidden=true;
  const nav=shell.querySelector('.dax-nav'), quick=shell.querySelector('.dax-quick'), search=shell.querySelector('input'), back=shell.querySelector('[data-explorer-back]'), results=shell.querySelector('.dax-results'), address=shell.querySelector('.dax-address'), foot=shell.querySelector('output'), history=[];
  let view='details',folder='Home';
  const button=(label,callback)=>{const e=document.createElement('button');e.type='button';e.textContent=label;e.onclick=callback;return e;};
  function go(next,record=true){if(next!==folder&&record)history.push(folder);folder=next;search.value='';window.AVFileShelf.resetSelection();render();}
  const navBtns=homeNames.map(name=>{const n=button(name,()=>go(name));nav.append(n);return n;});
  back.onclick=()=>{if(history.length)go(history.pop(),false);};
  for(const name of homeNames.slice(1))quick.append(button(name,()=>go(name)));
  shell.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;render();});
  const sourceLabel=button('Home',()=>go('Home'));address.append(sourceLabel);
  const crumb=document.createElement('span');address.append(crumb);
  const titles=[['orders.csv','CSV dataset'],['My Reports','Report history']];
  const originals=exports.map((action,i)=>({name:titles[i][0],type:titles[i][1],loc:'Work files',action:i===0?button(titles[i][0],()=>window.AvighnaAnalystCode?.openLedger()):action}));
  for(const action of exports){action.hidden=true;action.setAttribute('aria-hidden','true');}
  for(const repo of [source,workbookSource,wordSource,pptSource])if(repo)repo.classList.add('dax-originals');
  function render(){
    navBtns.forEach((b,i)=>b.setAttribute('aria-current',homeNames[i]===folder?'page':'false'));
    back.disabled=!history.length;crumb.textContent=folder==='Home'?'':' › '+folder;
    shell.querySelector('h2').textContent=folder;search.placeholder='Search '+folder;
    quick.hidden=folder!=='Home';
    shell.dataset.folder=folder;
    shell.dataset.view=view;
    shell.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(view===b.dataset.view)));
    const saved=source?[...source.querySelectorAll('button.da-note-file')].map(action=>({name:action.querySelector('span:not(.da-paper)')?.textContent||'Text document',type:'Text document',loc:action.querySelector('small')?.textContent||'Documents',action})): [];
    const workbooks=workbookSource?[...workbookSource.querySelectorAll('button.xl-file')].map(action=>({name:action.dataset.fileName,type:'Workbook',loc:action.dataset.folder,action})):[];
    const wordFiles=wordSource?[...wordSource.querySelectorAll('button.da-word-file')].map(action=>({name:action.dataset.fileName,type:'Document',loc:action.dataset.folder,action})):[];
    const ppts=pptSource?[...pptSource.querySelectorAll('button.da-ppt-file')].map(action=>({name:action.dataset.fileName,type:'Presentation',loc:action.dataset.folder,action})):[];
    const csv=window.AvighnaAnalystCsv?.list().map(f=>({name:f.name,type:"CSV summary",loc:f.folder,action:window.AVFileShelf.source(button(f.name,()=>window.AvighnaAnalystCode?.openCsv(f)||window.AvighnaAnalystCsv.preview(f)),"csv",f)}))||[];
    const code=window.AvighnaAnalystCode?.list().map(f=>({name:f.name,type:"Source file",loc:f.folder,action:window.AvighnaAnalystCode.action(f)}))||[];
    const items=[...originals,...saved,...workbooks,...wordFiles,...ppts,...csv,...code].filter(item=>(folder==='Home'||folder===item.loc)&&[item.name,item.loc,item.type].some(s=>s.toLowerCase().includes(search.value.toLowerCase().trim())));
    results.replaceChildren();
    for(const item of items){
      const row=button('',()=>item.action.click());row.className='dax-row';
      const icon=document.createElement('i');icon.className='dax-file-icon';icon.setAttribute('aria-hidden','true');
      const name=document.createElement('strong');if(item.type==='Workbook'){icon.classList.add('xl-explorer-icon');icon.innerHTML='<svg viewBox="0 0 16 16" width="80%" height="80%" aria-hidden="true" focusable="false"><path d="M2.5 3h11v10h-11zM2.5 8h11M8 3v10" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';} if(item.type==='Document'){icon.classList.add('da-word-file-icon');icon.innerHTML='<svg viewBox="0 0 16 16" width="80%" height="80%" aria-hidden="true" focusable="false"><path d="M4 4.5h8M4 8h8M4 11.5h5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';} if(item.type==='Presentation'){icon.classList.add('dap-file-icon');icon.innerHTML='<svg viewBox="0 0 16 16" width="80%" height="80%" aria-hidden="true" focusable="false"><path d="M2.5 3h11v7.5h-11zM8 10.5v3M5 13.5h6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';} name.append(icon,document.createTextNode(item.name));
      const type=document.createElement('span');type.textContent=item.type;
      const loc=document.createElement('span');loc.textContent=item.loc;
      row.append(name,type,loc);const shelf=window.AVFileShelf;
      if(item.action.dataset.vkind)shelf.source(row,item.action.dataset.vkind,{id:item.action.dataset.vid,name:item.name});
      results.append(shelf.wrap(row,true,true));
    }
    if(!items.length){const empty=document.createElement('p');empty.textContent=search.value?'No matching files.':'This folder is empty.';results.append(empty);}
    if(ledger)ledger.classList.toggle('dax-qa-hidden',folder!=='Home'&&folder!=='Work files');
    foot.value=items.length+(items.length===1?' item':' items');
  }
  document.addEventListener("avighna:csv-files-changed",render);
  document.addEventListener("avighna:analyst-code-files",render);
  search.oninput=()=>{window.AVFileShelf.resetSelection();render();};
  for(const repo of [source,workbookSource,wordSource,pptSource])if(repo)new MutationObserver(render).observe(repo,{childList:true});
  render();
})();
