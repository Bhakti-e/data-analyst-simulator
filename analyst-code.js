import {basicSetup,EditorView,EditorState,oneDark,keymap,Compartment,indentWithTab,indentUnit,language} from './editor-engine.js?v=1';

const $=id=>document.getElementById(id), root=$('daCode'), original=$('editor'), sql=$('sqlTab'), py=$('pyTab');
const key='avighna-analyst-source-v1', folders=['Desktop','Documents','Downloads'];
const langs={sql:'SQL',py:'Python',txt:'Plain text'};
const mode=new Compartment(), units=new Compartment(), docState=new Compartment();
let files=[],source=null,flushing=false,dialog=null,viewKey=null;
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
const model=()=>source?.body??original.value;
const state=$('daCodeStatus');
function langInfo(view,x){
 const line=view.state.doc.lineAt(view.state.selection.main.head);
 state.textContent='Ln '+line.number+', Col '+(view.state.selection.main.head-line.from+1)+' · UTF-8 · '+langs[x];
}
const editorState=(value,x)=>EditorState.create({doc:value,extensions:[
 basicSetup,oneDark,mode.of(language(x)),units.of(indentUnit.of(x==='py'?'    ':'  ')),docState.of(EditorState.readOnly.of(!source&&original.disabled)),keymap.of([indentWithTab]),
 EditorView.contentAttributes.of({'aria-label':'Source editor',spellcheck:'false',autocapitalize:'off'}),
 EditorView.updateListener.of(update=>{
  if(update.docChanged&&!flushing){
    if(source){source={...source,body:update.state.doc.toString(),dirty:true};}
    else {original.value=update.state.doc.toString();original.dispatchEvent(new Event('input',{bubbles:true}));}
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
  const identity=source?source.id||'new:'+source.name:'exercise:'+x;
  if(viewKey!==identity||view.state.doc.toString()!==current){
   view.setState(editorState(current,x));viewKey=identity;
  }else view.dispatch({effects:docState.reconfigure(EditorState.readOnly.of(!source&&original.disabled))});
  langInfo(view,x);const name=source?.name||(x==='py'?'analysis.py':'analysis.sql');$('daCodeFile').textContent=name;
  $('daCodeBreadcrumb').textContent=(source?.folder||'Sales Ledger')+' › '+name;
 }finally{flushing=false;}
}
const native=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');
Object.defineProperty(original,'value',{configurable:true,get(){return native.get.call(this);},set(v){native.set.call(this,v);if(!source&&!flushing)queueMicrotask(refresh);}});
new MutationObserver(()=>{if(!source)refresh();}).observe(original,{attributes:true,attributeFilter:['disabled']});
function enter(){ $('daCodeWelcome').hidden=true;$('daCodeEditor').hidden=false;$('daCodeActiveTab').hidden=false;$('daCodeActiveTab').setAttribute('aria-current','page');$('daCodeWelcomeTab').removeAttribute('aria-current');refresh();view.requestMeasure(); }
function welcome(){
 $('daCodeWelcome').hidden=false;$('daCodeEditor').hidden=true;$('daCodeOutput').hidden=true;$('daCodeTerminal').setAttribute('aria-expanded','false');
 $('daCodeWelcomeTab').setAttribute('aria-current','page');$('daCodeActiveTab').removeAttribute('aria-current');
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
 if(kind==='brief'){const pane=$('daCodeBriefPane');pane.open=!pane.open;if(pane.open)$('daCodeBriefSummary').scrollIntoView({block:'nearest'});}
 if(kind==='explorer'){
  const panel=$('daCodeSidebar');panel.hidden=!panel.hidden;root.dataset.sidebar=panel.hidden?'closed':'open';
  root.querySelector('.dv-activity [data-dv-action="explorer"]').setAttribute('aria-pressed',String(!panel.hidden));view.requestMeasure();
 }
 if(kind==='close-output'){$('daCodeOutput').hidden=true;$('daCodeTerminal').setAttribute('aria-expanded','false');}
});
document.addEventListener('click',e=>{for(const menu of root.querySelectorAll('.dv-menu[open]'))if(!menu.contains(e.target))menu.open=false;});

function leaveSource(){
 if(source?.dirty&&!confirm('Discard the unsaved changes to this source file?'))return false;
 source=null;$('daCodeExercise').hidden=false;message('');refresh();return true;
}
function activate(file){
 if(!leaveSource())return;
 $('dashboardRun').click();source={...file,dirty:false};$('daCodeExercise').hidden=true;enter();message('Source file editing only. Run & validate is available in the practice task.');
}
function showDialog(title){
 if(dialog?.open)return null;
 if(!dialog){dialog=el('dialog');dialog.className='da-code-picker';root.append(dialog);}
 dialog.setAttribute('aria-label',title);dialog.replaceChildren(el('h2',title),btn('Cancel',()=>dialog.close()));dialog.showModal();return dialog;
}
function chooseOpen(){
 const d=showDialog('Open an in-game source file');if(!d)return;
 for(const folder of folders){
  const list=available().filter(f=>f.folder===folder);d.append(el('h3',folder));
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
  if(!/\.(py|sql|txt)$/i.test(n)){error.textContent='Use a .sql, .py, or .txt file name.';return;}
  if(available().some(f=>f.folder===folder.value&&f.name.toLowerCase()===n.toLowerCase())){error.textContent='A source file with this name already exists in that folder.';return;}
  const file={id:crypto.randomUUID(),name:n,folder:folder.value,body:model(),kind:'code',trashed:false};
  if(!persist([...files,file])){error.textContent='In-game storage is full. The file was not saved.';return;}
  if(source){source={...file,dirty:false};refresh();}
  d.close();message('Saved '+n+' to in-game '+file.folder+'. Extension: '+langs[x]+'.');
 };
}
function save(){
 if(!source?.id||!available().some(f=>f.id===source.id))return saveAs();
 if(!persist(files.map(f=>f.id===source.id?{...f,body:source.body}:f))){message('In-game storage is full. The file was not saved.');return;}
 source.dirty=false;message('Saved '+source.name+'.');
}
$('daCodeNew').onclick=()=>{
 const d=showDialog('New in-game source file');if(!d)return;
 const form=el('form'),name=el('input'),submit=el('button','Create'),error=el('p');
 name.value='untitled.py';name.required=true;name.maxLength=100;name.setAttribute('aria-label','File name');
 form.append(name,submit,error);d.append(form);name.focus();name.select();
 form.onsubmit=e=>{e.preventDefault();const n=cleanName(name.value);if(!/\.(py|sql|txt)$/i.test(n)){error.textContent='Use a .sql, .py, or .txt file name.';return;}d.close();activate({name:n,body:'',folder:'Documents'});};
};
$('daCodeOpen').onclick=chooseOpen;$('daCodeSave').onclick=save;$('daCodeSaveAs').onclick=saveAs;
$('daCodePractice').onclick=()=>{if(leaveSource())enter();};
for(const tab of [sql,py])tab.addEventListener('click',()=>{if(leaveSource())enter();});
$('daCodeTerminal').onclick=()=>{const pane=$('daCodeOutput');pane.hidden=!pane.hidden;$('daCodeTerminal').setAttribute('aria-expanded',String(!pane.hidden));};
$('run').addEventListener('click',()=>{enter();$('daCodeOutput').hidden=false;$('daCodeTerminal').setAttribute('aria-expanded','true');});
root.addEventListener('keydown',e=>{if(dialog?.open||!(e.ctrlKey||e.metaKey))return;const k=e.key.toLowerCase();
 if(['s','o','n'].includes(k)){e.preventDefault();e.stopPropagation();if(k==='s'){e.shiftKey?saveAs():save();}if(k==='o')chooseOpen();if(k==='n')$('daCodeNew').click();}
},true);
window.AVFileShelf.register('code',{list:()=>files,change(id,trashed){const f=files.find(v=>v.id===id);if(!f||(!trashed&&available().some(v=>v.id!==id&&v.folder===f.folder&&v.name.toLowerCase()===f.name.toLowerCase())))return false;return persist(files.map(v=>v.id===id?{...v,trashed}:v));}});
function action(file){return window.AVFileShelf.source(btn(file.name,()=>activate(file)),'code',file);}
window.AvighnaAnalystCode={list:available,action};
function desktop(){
 const host=$('daCodeDesktop');host.replaceChildren();
 for(const f of available().filter(f=>f.folder==='Desktop'))host.append(window.AVFileShelf.wrap(action(f),true,true));
 host.hidden=!host.childElementCount;
}
document.addEventListener('avighna:analyst-code-files',()=>{desktop();tree();});desktop();tree();refresh();
