import {basicSetup,EditorView,EditorState,oneDark,keymap,Compartment,indentWithTab,indentUnit,language} from './editor-engine.js?v=1';

const $=id=>document.getElementById(id), root=$('daCode'), original=$('editor'), sql=$('sqlTab'), py=$('pyTab');
const key='avighna-analyst-source-v1', folders=['Desktop','Documents','Downloads'];
const langs={sql:'SQL',py:'Python',csv:'CSV',txt:'Plain text'};
const mode=new Compartment(), units=new Compartment(), docState=new Compartment();
let files=[],source=null,flushing=false,dialog=null,viewKey=null;
const opened=new Map(), drafts=new Map(), practiceDrafts=new Map();
try{const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved))files=saved;}catch{}
const cleanName=name=>name.trim().replace(/[\x00-\x1f/\\:*?"<>|]/g,'');
const ext=file=>file?.name?.split('.').at(-1)?.toLowerCase()||'txt';
const exerciseMode=()=>py.classList.contains('subtle')?'sql':'py';
const signal=()=>document.dispatchEvent(new Event('avighna:analyst-code-files'));
function persist(next){try{localStorage.setItem(key,JSON.stringify(next));}catch{return false;}files=next;signal();return true;}
const el=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x;};
const btn=(text,action)=>{const b=el('button',text);b.type='button';b.onclick=action;return b;};
const message=text=>{$('daCodeNotice').textContent=text;};
const available=()=>files.filter(f=>!f.trashed);
const exported=()=>window.AvighnaAnalystCsv?.list()||[];
const sourceKey=f=>f.id??f.draftId??'ledger';
const activeKey=()=>source?sourceKey(source):'practice:'+exerciseMode();
const practiceKey=()=>$('day').textContent+':'+exerciseMode();
const model=()=>source?.body??original.value;
const state=$('daCodeStatus');
// Foundation drafts, per working day and language, survive a reload.
const draftKey='avighna-analyst-drafts-v1';
let lastMode={};
try{const saved=JSON.parse(localStorage.getItem(draftKey));for(const [k,v] of Object.entries(saved.code))if(typeof v==='string')practiceDrafts.set(k,v);lastMode={...saved.last};}catch{}
const draftMode=()=>lastMode[$('day').textContent];
function saveDrafts(){
 try{localStorage.setItem(draftKey,JSON.stringify({code:Object.fromEntries(practiceDrafts),last:lastMode}));}
 catch{message('This draft could not be saved in this browser. Copy it before you reload.');}
}
function rememberMode(){lastMode[$('day').textContent]=exerciseMode();saveDrafts();}
// C11: an output that no longer matches the editor is labelled, not presented as current.
const staleNote=el('p','From your previous run. Run again to check the current code.');
staleNote.id='daCodeStale';staleNote.hidden=true;$('output').before(staleNote);
let ranCode=null;
const codeSignature=()=>(source?sourceKey(source):practiceKey())+'\n'+model();
function markStale(){staleNote.hidden=ranCode===null||!$('output').textContent||ranCode===codeSignature();}
const LIMIT_NOTE='Only the first 8,000 characters of this draft are saved. Shorten it before you leave or check it.';
function langInfo(view,x){
 const line=view.state.doc.lineAt(view.state.selection.main.head);
 state.textContent='Ln '+line.number+', Col '+(view.state.selection.main.head-line.from+1)+' · UTF-8 · '+langs[x];
}
const editorState=(value,x)=>EditorState.create({doc:value,extensions:[
 basicSetup,oneDark,mode.of(language(x)),units.of(indentUnit.of(x==='py'?'    ':'  ')),docState.of(EditorState.readOnly.of(!!source?.readOnly||!source&&original.disabled)),keymap.of([indentWithTab]),
 EditorView.contentAttributes.of({'aria-label':'Source editor',spellcheck:'false',autocapitalize:'off'}),
 EditorView.updateListener.of(update=>{
  if(update.docChanged&&!flushing){
    if(source){
     source={...source,body:update.state.doc.toString(),dirty:true};
     if(source.careerCase){
      if(window.AvighnaCareerMonth?.setSqlDraft(source.careerCase.day,source.body)===false)message(LIMIT_NOTE);
      else if($('daCodeNotice').textContent===LIMIT_NOTE)message('');
     }
    }
    else {const body=update.state.doc.toString();practiceDrafts.set(practiceKey(),body);original.value=body;original.dispatchEvent(new Event('input',{bubbles:true}));rememberMode();}
    markStale();
  }
  langInfo(update.view,source?ext(source):exerciseMode());
 })]});
const view=new EditorView({parent:$('daCodeMount'),state:editorState(model(),exerciseMode())});
original.hidden=true;
original.style.display='none';
function refresh(){
 if(flushing)return;
 const x=source?ext(source):exerciseMode(), current=model();
 flushing=true;
 try{
  const identity=activeKey();
  if(viewKey!==identity||view.state.doc.toString()!==current){
   view.setState(editorState(current,x));viewKey=identity;
  }else view.dispatch({effects:docState.reconfigure(EditorState.readOnly.of(!!source?.readOnly||!source&&original.disabled))});
  langInfo(view,x);const name=source?.name||(x==='py'?'analysis.py':'analysis.sql');$('daCodeFile').textContent=name;
  $('daCodeBreadcrumb').textContent=(source?.folder||'Sales Ledger')+' › '+name;
  if($('daRunCareerSql'))$('daRunCareerSql').hidden=!(source?.careerCase||source?.workdayCase);
  markStale();
 }finally{flushing=false;}
}
const native=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');
Object.defineProperty(original,'value',{configurable:true,get(){return native.get.call(this);},set(v){native.set.call(this,v);if(!source&&!flushing)queueMicrotask(refresh);}});
new MutationObserver(()=>{if(!source)refresh();}).observe(original,{attributes:true,attributeFilter:['disabled']});
function tabs(){
 const active=activeKey(),host=$('daCodeOpenTabs');host.replaceChildren();
 for(const [key,f] of opened){
  const tab=btn(f.name,()=>{
   if(f.exercise){(f.exercise==='py'?py:sql).click();}
   else activate(drafts.get(key)||f);
  });
  tab.title=f.name;if(key===active&&$('daCodeWelcome').hidden)tab.setAttribute('aria-current','page');host.append(tab);
 }
}
function enter(){ 
 if(source)opened.set(activeKey(),{...source});
 else {const x=exerciseMode();opened.set(activeKey(),{exercise:x,name:x==='py'?'analysis.py':'analysis.sql'});if(practiceDrafts.has(practiceKey()))original.value=practiceDrafts.get(practiceKey());}
 $('daCodeWelcome').hidden=true;$('daCodeEditor').hidden=false;$('daCodeWelcomeTab').removeAttribute('aria-current');refresh();tabs();view.requestMeasure();
}
function welcome(){
 $('daCodeWelcome').hidden=false;$('daCodeEditor').hidden=true;$('daCodeOutput').hidden=true;$('daCodeTerminal').setAttribute('aria-expanded','false');
 $('daCodeWelcomeTab').setAttribute('aria-current','page');tabs();
}
function tree(){
 const host=$('daCodeTreeFiles');host.replaceChildren();
 for(const f of available())host.append(btn(f.name,()=>activate(f)));
 if(!host.childElementCount)host.append(el('small','No saved source files yet.'));
}
root.addEventListener('click',e=>{
 const control=e.target.closest('button');if(!control)return;
 control.closest('.dv-menu')?.removeAttribute('open');
 if(control.dataset.dvClick){$(control.dataset.dvClick)?.click();return;}
 const kind=control.dataset.dvAction;
 if(kind==='sql')sql.click();
 if(kind==='python')py.click();
 if(kind==='welcome')welcome();
 if(kind==='editor')enter();
 if(kind==='ledger')openLedger();
 if(kind==='brief'){const pane=$('daCodeBriefPane');pane.open=!pane.open;if(pane.open)$('daCodeBriefSummary').scrollIntoView({block:'nearest'});}
 if(kind==='explorer'){
  const panel=$('daCodeSidebar');panel.hidden=!panel.hidden;root.dataset.sidebar=panel.hidden?'closed':'open';
  root.querySelector('.dv-activity [data-dv-action="explorer"]').setAttribute('aria-pressed',String(!panel.hidden));view.requestMeasure();
 }
 if(kind==='close-output'){$('daCodeOutput').hidden=true;$('daCodeTerminal').setAttribute('aria-expanded','false');}
});
document.addEventListener('click',e=>{for(const menu of root.querySelectorAll('.dv-menu[open]'))if(!menu.contains(e.target))menu.open=false;});

function leaveSource(){
 if((source?.careerCase||source?.workdayCase)&&careerWorker)stopCareer();
 if(source?.dirty)drafts.set(sourceKey(source),{...source});
 source=null;$('daCodeExercise').hidden=false;message('');refresh();return true;
}
function activate(file){
 if(!leaveSource())return;
 $('dashboardRun').click();source={...file,dirty:false,...drafts.get(sourceKey(file))};$('daCodeExercise').hidden=true;enter();
 message(source.workdayCase?'Current workday SQL · table case_source. Run against your downloaded CSV, then save the query for review.':source.careerCase?'Read-only SQLite practice on the case_source table. Your SQL draft stays with this day.':source.readOnly?'Practice dataset · read-only. Use File → Save As for an editable copy.':ext(source)==='csv'?'CSV text file. Saving this file does not change the practice database.':'Source file editing only. Run & validate is available in the practice task.');return true;
}
function openCaseSql({day,csv}={}){
 if(!Number.isInteger(day)||day<4||day>20||typeof csv!=='string'||csv.length>30000||!csv.trim())return false;
 const id='career-sql-'+day;
 const body=window.AvighnaCareerMonth?.getSqlDraft(day)??'-- Day '+day+' practice • fictional data\nSELECT * FROM case_source LIMIT 10;';
 return activate({id,name:'day-'+String(day).padStart(2,'0')+'-analysis.sql',folder:'Career Month',body,careerCase:{day,csv}});
}
let careerWorker=null,careerTimer=0;
function stopCareer(){
 clearTimeout(careerTimer);careerWorker?.terminate();careerWorker=null;
 if($('daRunCareerSql'))$('daRunCareerSql').disabled=false;
}
function runCareer(){
 if(!(source?.careerCase||source?.workdayCase)||careerWorker)return;
 const file=source, output=$('output'), button=$('daRunCareerSql');
 ranCode=codeSignature();
 $('daCodeOutput').hidden=false;$('daCodeTerminal').setAttribute('aria-expanded','true');output.textContent='Running the SQL query against your workspace data…';
 $('daCodeOutput').scrollIntoView({block:'nearest'});
 try{
  careerWorker=new Worker(new URL('./career-sql-worker.js?v=1',import.meta.url));
  button.disabled=true;
  const show=text=>{stopCareer();if(source?.id===file.id)output.textContent=text;};
  careerTimer=setTimeout(()=>show('Query timed out. Try a smaller query.'),6500);
  careerWorker.onmessage=({data:r})=>{
   if(r.error){show('SQL: '+r.error);return;}
   const line=row=>row.map(v=>String(v??'NULL').replace(/[\t\r\n]+/g,' ')).join('	');
   show(line(r.columns)+'\n'+r.rows.map(line).join('\n')+'\n\n'+(r.truncated?'First 100 rows shown.':r.rows.length+' row(s).'));
  };
  careerWorker.onerror=()=>show('The local SQLite runtime could not open.');
  careerWorker.postMessage({csv:(file.workdayCase||file.careerCase).csv,sql:file.body});
 }catch{stopCareer();output.textContent='The local SQL runner is unavailable.';}
}
$('daRunCareerSql')?.addEventListener('click',runCareer);
function openWorkdaySql(){
 const job=window.AvighnaWorkday?.source?.();if(!job)return false;
 const csv=window.AvighnaAnalystCsv?.list().find(f=>f.name===job.filename&&f.body===job.csv);
 if(!csv){message('Read the assignment email and download its CSV first.');return false;}
 return activate({draftId:'shift-'+job.shiftId+'-'+job.taskId,name:job.taskId.toLowerCase()+'-analysis.sql',folder:'Documents',body:'-- '+job.taskId+' • '+job.filename+'\nSELECT * FROM case_source LIMIT 10;',workdayCase:job});
}
function openLedger(){const body=window.AvighnaAnalystLedgerCsv?.();return typeof body==='string'&&activate({id:'orders-ledger',name:'orders.csv',folder:'Work files',kind:'ledger',body,readOnly:true});}
function openCsv(file){return !!(file&&ext(file)==='csv'&&activate(file));}
function showDialog(title){
 if(dialog?.open)return null;
 if(!dialog){dialog=el('dialog');dialog.className='da-code-picker';root.append(dialog);}
 dialog.setAttribute('aria-label',title);dialog.replaceChildren(el('h2',title),btn('Cancel',()=>dialog.close()));dialog.showModal();return dialog;
}
function chooseOpen(){
 const d=showDialog('Open an in-game source file');if(!d)return;
 d.append(el('h3','Work files'),btn('orders.csv',()=>{d.close();openLedger();}));
 const job=window.AvighnaWorkday?.source?.();if(job)d.append(btn('Start SQL analysis · '+job.filename,()=>{d.close();openWorkdaySql();}));
 for(const folder of folders){
  const list=[...available(),...exported()].filter(f=>f.folder===folder);d.append(el('h3',folder));
  if(!list.length)d.append(el('p','No source files.'));
  for(const file of list)d.append(btn(file.name,()=>{d.close();activate(file);}));
 }
}
function saveAs(){
 const d=showDialog('Save source file in this game');if(!d)return;
 const form=el('form'), name=el('input'), folder=el('select'), error=el('p'), submit=el('button','Save');
 name.value=source?.name||($('daCodeFile').textContent);name.required=true;name.maxLength=100;name.setAttribute('aria-label','File name');
 folder.setAttribute('aria-label','Save folder');for(const f of folders)folder.add(new Option(f,f));folder.value=source?.folder||'Documents';
 form.append(name,folder,submit,error);d.append(form);
 form.onsubmit=e=>{
  e.preventDefault();const n=cleanName(name.value), x=ext({name:n});
  if(!/\.(py|sql|txt|csv)$/i.test(n)){error.textContent='Use a .sql, .py, .csv, or .txt file name.';return;}
  if([...available(),...exported()].some(f=>f.folder===folder.value&&f.name.toLowerCase()===n.toLowerCase())){error.textContent='A source file with this name already exists in that folder.';return;}
  const file={id:crypto.randomUUID(),name:n,folder:folder.value,body:model(),kind:'code',trashed:false,...(source?.workdayCase?{workdayCase:source.workdayCase}:{})};
  if(!persist([...files,file])){error.textContent='In-game storage is full. The file was not saved.';return;}
  if(source){const before=sourceKey(source);opened.delete(before);drafts.delete(before);source={...file,dirty:false};enter();}
  d.close();message('Saved '+n+' to in-game '+file.folder+'. Extension: '+langs[x]+'.');
 };
}
function save(){
 if(source?.kind==='csv'&&!source.readOnly){
  if(!window.AvighnaAnalystCsv?.update(source.id,source.body)){message('Could not save this CSV. Use Save As to keep a copy.');return;}
  source.dirty=false;drafts.delete(sourceKey(source));opened.set(sourceKey(source),{...source});message('Saved '+source.name+'.');return;
 }
 if(!source?.id||source.readOnly||!available().some(f=>f.id===source.id))return saveAs();
 if(!persist(files.map(f=>f.id===source.id?{...f,body:source.body}:f))){message('In-game storage is full. The file was not saved.');return;}
 source.dirty=false;drafts.delete(sourceKey(source));opened.set(sourceKey(source),{...source});message('Saved '+source.name+'.');
}
$('daCodeNew').onclick=()=>{
 const d=showDialog('New in-game source file');if(!d)return;
 const form=el('form'),name=el('input'),submit=el('button','Create'),error=el('p');
 name.value='untitled.py';name.required=true;name.maxLength=100;name.setAttribute('aria-label','File name');
 form.append(name,submit,error);d.append(form);name.focus();name.select();
 form.onsubmit=e=>{e.preventDefault();const n=cleanName(name.value);if(!/\.(py|sql|txt|csv)$/i.test(n)){error.textContent='Use a .sql, .py, .csv, or .txt file name.';return;}d.close();activate({name:n,body:'',folder:'Documents',draftId:crypto.randomUUID()});};
};
$('daCodeOpen').onclick=chooseOpen;$('daCodeSave').onclick=save;$('daCodeSaveAs').onclick=saveAs;
$('daCodePractice').onclick=()=>{
 if(!leaveSource())return;
 const last=draftMode();
 if(last&&last!==exerciseMode())(last==='py'?py:sql).click();else enter();
};
for(const tab of [sql,py])tab.addEventListener('click',()=>{if(leaveSource()){enter();rememberMode();}});
$('daCodeTerminal').onclick=()=>{const pane=$('daCodeOutput');pane.hidden=!pane.hidden;$('daCodeTerminal').setAttribute('aria-expanded',String(!pane.hidden));};
$('run').addEventListener('click',()=>{enter();ranCode=codeSignature();markStale();$('daCodeOutput').hidden=false;$('daCodeTerminal').setAttribute('aria-expanded','true');});
new MutationObserver(markStale).observe($('output'),{childList:true});
document.addEventListener('avighna:foundation-reset',()=>{
 practiceDrafts.clear();lastMode={};ranCode=null;
 try{localStorage.removeItem(draftKey);}catch{}
 refresh();markStale();
});
// "My reports" must show the reports, which sit inside the folded task brief.
$('myReports').addEventListener('click',()=>{
 $('daCodeBriefPane').open=true;$('savedReports').open=true;
 $('savedReports').scrollIntoView({block:'start'});
 $('savedReports').querySelector('summary').focus({preventScroll:true});
});
root.addEventListener('keydown',e=>{if(dialog?.open||!(e.ctrlKey||e.metaKey))return;const k=e.key.toLowerCase();
 if(['s','o','n'].includes(k)){e.preventDefault();e.stopPropagation();if(k==='s'){e.shiftKey?saveAs():save();}if(k==='o')chooseOpen();if(k==='n')$('daCodeNew').click();}
},true);
window.AVFileShelf.register('code',{list:()=>files,purge:()=>persist(files.filter(f=>!f.trashed)),change(id,trashed){const f=files.find(v=>v.id===id);if(!f||(!trashed&&available().some(v=>v.id!==id&&v.folder===f.folder&&v.name.toLowerCase()===f.name.toLowerCase())))return false;return persist(files.map(v=>v.id===id?{...v,trashed}:v));}});
function action(file){return window.AVFileShelf.source(btn(file.name,()=>activate(file)),'code',file);}
function mailSave(a){
 if(a?.kind!=='sql'||typeof a.body!=='string'||a.body.length>450000||typeof a.name!=='string')return null;
 const folder='Downloads', base=cleanName(a.name).replace(/\.sql$/i,'').trim().slice(0,78)||'query';
 const taken=new Set(available().filter(f=>f.folder===folder).map(f=>f.name.toLowerCase()));
 let name=base+'.sql',suffix=2;
 while(taken.has(name.toLowerCase()))name=base+' ('+(suffix++)+').sql';
 const file={id:crypto.randomUUID(),name,folder,body:a.body,kind:'code',trashed:false};
 return persist([...files,file])?name:null;
}
window.AvighnaAnalystCode={draftMode,list:available,action,openLedger,openCsv,openCaseSql,openWorkdaySql,mailFiles:()=>available().filter(f=>['csv','sql'].includes(ext(f))).map(f=>({...f,kind:ext(f)})),mailSave};
function desktop(){
 const host=$('daCodeDesktop');host.replaceChildren();
 for(const f of available().filter(f=>f.folder==='Desktop'))host.append(window.AVFileShelf.wrap(action(f),true,true));
 host.hidden=!host.childElementCount;
}
document.addEventListener('avighna:analyst-code-files',()=>{desktop();tree();});desktop();tree();
if(matchMedia('(max-width:700px)').matches)root.querySelector('.dv-activity [data-dv-action="explorer"]').click();
if(practiceDrafts.has(practiceKey()))original.value=practiceDrafts.get(practiceKey());
refresh();
