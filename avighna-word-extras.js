/* Additive Word practice ribbon: local document commands only. */
window.AvighnaWordExtras=(()=>{
const safeText=(s,n=500)=>String(s??'').trim().slice(0,n);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const defaultDesign=()=>({theme:'office',color:'#ffffff',border:false});
const safeDesign=d=>({theme:['office','formal','modern'].includes(d?.theme)?d.theme:'office',color:/^#[0-9a-f]{6}$/i.test(d?.color||'')?d.color:'#ffffff',border:!!d?.border});
function mount({root,edit,format,mutate,getBody,getPageDesign,setPageDesign,zoom,getTitle,notify=()=>{}}){
 let clip='',selection='',merge={Name:'',Address:'',Greeting:'Dear'},reading=false;
 const make=(t,v)=>Object.assign(document.createElement(t),v===undefined?{}:{textContent:v});
 const dialog=make('dialog');dialog.className='av-word-extra-dialog';dialog.setAttribute('aria-label','Word command');root.append(dialog);
 const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b;};
 const input=(label,value='',type='text')=>{const wrap=make('label',label),f=make('input');f.type=type;f.value=value;f.setAttribute('aria-label',label);wrap.append(f);return [wrap,f];};
 const open=(title,items)=>{const head=make('div');head.className='av-word-extra-head';head.append(make('h2',title),button('×',()=>dialog.close()));const body=make('div');body.className='av-word-extra-body';body.append(...items);dialog.replaceChildren(head,body);if(!dialog.open)dialog.showModal();};
 const message=(t,v)=>open(t,[make('p',v)]);
 const insert=(html)=>{if(dialog.open)dialog.close();format('insertHTML',html);};
 const bodyDoc=()=>new DOMParser().parseFromString(getBody(),'text/html');
 const append=(html)=>mutate(()=>{const doc=new DOMParser().parseFromString(html,'text/html');const target=edit.querySelector('.writer-page:last-child')||edit;for(const n of [...doc.body.childNodes])target.append(document.importNode(n,true));});
 const design=()=>safeDesign(getPageDesign?.()||defaultDesign());
 const applyDesign=d=>{const v=safeDesign(d);edit.style.setProperty('--word-page-color',v.color);edit.dataset.wordTheme=v.theme;edit.dataset.wordBorder=String(v.border);};
 const setDesign=d=>{const v=safeDesign(d);if(setPageDesign)setPageDesign(v);else applyDesign(v);notify('Document design updated.');};
 const findRange=query=>{const walk=document.createTreeWalker(edit,NodeFilter.SHOW_TEXT);let n;while((n=walk.nextNode())){const i=n.data.toLowerCase().indexOf(query.toLowerCase());if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+query.length);return r;}}return null;};
 function findReplace(replace){const [ql,q]=input('Find what'),[rl,r]=input('Replace with');const feedback=make('p');open(replace?'Find and Replace':'Find',[ql,...(replace?[rl]:[]),button(replace?'Replace All':'Find Next',()=>{const text=safeText(q.value);if(!text)return;const hit=findRange(text);if(!hit){feedback.textContent='No matching text found.';return;}if(!replace){dialog.close();edit.focus();const sel=getSelection();sel.removeAllRanges();sel.addRange(hit);hit.startContainer.parentElement?.scrollIntoView({block:'nearest'});selection=hit.toString();return;}let count=0;mutate(()=>{const w=document.createTreeWalker(edit,NodeFilter.SHOW_TEXT);let v;while((v=w.nextNode())){const rx=new RegExp(text.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&'),'gi');v.data=v.data.replace(rx,()=>{count++;return r.value;});}});feedback.textContent=count+' match(es) replaced.';}),feedback]);}
 function footnote(kind){const [l,v]=input(kind+' text');open('Insert '+kind,[make('p','Inserts an in-document practice note marker and note text, not a native Word footnote field.'),l,button('Insert',()=>{const content=safeText(v.value);if(!content)return;const num=(getBody().match(kind==='Footnote'?/\[Footnote \d+\]/g:/\[Endnote \d+\]/g)||[]).length+1;insert('<sup>'+num+'</sup>');append('<p><sup>'+num+'</sup> ['+kind+' '+num+'] '+esc(content)+'</p>');})]);}
 function citation(){const [al,a]=input('Author'),[yl,y]=input('Year'),[tl,t]=input('Source title');open('Insert Citation',[al,yl,tl,button('Insert Citation',()=>{const source={author:safeText(a.value,100),year:safeText(y.value,12),title:safeText(t.value,240)};if(!source.author||!source.title)return;insert('<span>('+esc(source.author)+', '+esc(source.year||'n.d.')+')</span>');append('<p>[Source: '+esc(source.author)+' ('+esc(source.year||'n.d.')+'). '+esc(source.title)+'.]</p>');})]);}
 const sourceFromDocument=()=>Array.from(bodyDoc().querySelectorAll('p')).map(p=>p.textContent).filter(t=>t.startsWith('[Source: ')).map(t=>t.slice(9,-1));
 function mergeDialog(){const [nl,n]=input('Name',merge.Name),[al,a]=input('Address',merge.Address),[gl,g]=input('Greeting',merge.Greeting);const out=make('p');open('Mail Merge (local practice)',[make('p','Enter one fictional recipient. No real mail is sent.'),nl,al,gl,button('Preview / Fill Document',()=>{merge={Name:safeText(n.value),Address:safeText(a.value),Greeting:safeText(g.value)};const marker=/«(Name|Address|Greeting)»/g;let hits=0;mutate(()=>{const walk=document.createTreeWalker(edit,NodeFilter.SHOW_TEXT);let x;while((x=walk.nextNode()))x.data=x.data.replace(marker,(_,k)=>{hits++;return merge[k];});});out.textContent=hits?hits+' field(s) filled for the fictional recipient.':'Insert address or greeting fields before previewing.';}),out]);}
 function envelope(labels=false){const [nl,n]=input('Recipient name'),[al,a]=input('Address');open(labels?'Labels':'Envelope',[nl,al,button('Insert '+(labels?'label':'address block'),()=>insert('<p><strong>'+esc(safeText(n.value))+'</strong><br>'+esc(safeText(a.value))+'</p>'))]);}
 function print(){const sheet=make('article');sheet.id='avWordPrint';sheet.innerHTML=getBody();const d=design();sheet.style.background=d.color;sheet.style.border=d.border?'1px solid #7d9ac0':'';sheet.style.fontFamily=d.theme==='formal'?'Georgia, serif':d.theme==='modern'?'Arial, sans-serif':'Calibri, Arial, sans-serif';document.getElementById('avWordPrint')?.remove();document.body.append(sheet);window.addEventListener('afterprint',()=>sheet.remove(),{once:true});window.print();}
 function action(a){
  if(['bold','italic','underline','strike','justify','clearFormat'].includes(a))return format({strike:'strikeThrough',justify:'justifyFull',clearFormat:'removeFormat'}[a]||a);
  if(a==='cut'||a==='copy'){clip=selection||getSelection().toString();if(a==='cut'&&clip)format('delete');notify(clip?'Copied to local practice clipboard.':'Select document text first.');return;}
  if(a==='paste'){if(clip)format('insertText',clip);else notify('Copy or cut document text first.');return;}
  if(a==='selectAll'){edit.focus();const r=document.createRange();r.selectNodeContents(edit);getSelection().removeAllRanges();getSelection().addRange(r);return;}
  if(a==='find'||a==='replace')return findReplace(a==='replace');
  if(a.startsWith('theme')){const theme={themeOffice:'office',themeFormal:'formal',themeModern:'modern'}[a];if(theme)return setDesign({...design(),theme});}
  if(a==='textColor'){const [l,c]=input('Font color','#242424','color');return open('Font Color',[l,button('Apply',()=>{dialog.close();format('foreColor',c.value);})]);} if(a==='pageColor'){const [l,c]=input('Page color',design().color,'color');return open('Page Color',[l,button('Apply',()=>{setDesign({...design(),color:c.value});dialog.close();})]);}
  if(a==='pageBorder')return setDesign({...design(),border:!design().border});
  if(a==='toc'){const headings=Array.from(bodyDoc().querySelectorAll('h1,h2,h3')).map(h=>safeText(h.textContent,140)).filter(Boolean);if(!headings.length)return message('Table of Contents','Apply Heading 1 or Heading 2 from Home > Styles first.');return insert('<h1>Table of Contents</h1><ol>'+headings.map(h=>'<li>'+esc(h)+'</li>').join('')+'</ol>');}
  if(a==='footnote'||a==='endnote')return footnote(a==='footnote'?'Footnote':'Endnote');
  if(a==='citation')return citation();
  if(a==='bibliography'){const items=sourceFromDocument();if(!items.length)return message('Bibliography','Insert a citation first.');return insert('<h1>Bibliography</h1>'+items.map(v=>'<p>'+esc(v)+'</p>').join(''));}
  if(a==='caption'){const [l,v]=input('Caption text');return open('Insert Caption',[l,button('Insert',()=>insert('<p><em>Figure: '+esc(safeText(v.value))+'</em></p>'))]);}
  if(a==='mailMerge')return mergeDialog();
  if(a==='addressBlock')return insert('<p>«Name»<br>«Address»</p>');
  if(a==='greetingLine')return insert('<p>«Greeting» «Name»,</p>');
  if(a==='envelope'||a==='labels')return envelope(a==='labels');
  if(a==='coverPage'){const [l,v]=input('Document title',getTitle?.()||'');return open('Insert Cover Page',[l,button('Insert',()=>insert('<h1>'+esc(safeText(v.value))+'</h1><p>'+esc(new Date().toLocaleDateString())+'</p><hr>'))]);}
  if(a==='dateTime')return insert('<span>'+esc(new Date().toLocaleDateString())+'</span>');
  if(a==='symbol'||a==='equation'){const items=a==='symbol'?['©','®','™','Ω','π','✓','→','∞']:['x² + y² = z²','∑ xᵢ','a/b','√x'];return open(a==='symbol'?'Insert Symbol':'Insert Equation',items.map(v=>button(v,()=>insert(esc(v)))));}
  if(a==='spelling'){edit.spellcheck=!edit.spellcheck;notify(edit.spellcheck?'Browser spelling suggestions enabled.':'Spelling suggestions disabled.');return;}
  if(a==='wordCount'){const text=edit.innerText;return message('Word Count',text.trim().split(/\s+/).filter(Boolean).length+' words · '+Array.from(text).length+' characters.');}
  if(a==='comment'){const[l,v]=input('Comment');return open('New Comment',[make('p','Practice comments are inserted as visible document notes, not hidden Microsoft review metadata.'),l,button('Add Comment',()=>{const val=safeText(v.value);if(val)insert('<span><em>[Comment: '+esc(val)+']</em></span>');})]);}
  if(a==='normalView'||a==='readView'){reading=a==='readView';root.classList.toggle('av-word-reading',reading);edit.contentEditable=String(!reading);notify(reading?'Reading view. Choose Normal View to edit.':'Editing view.');return;}
  if(a==='ruler'||a==='grid'){root.classList.toggle('av-word-'+a);return;}
  if(a==='zoomIn'||a==='zoomOut')return zoom(a==='zoomIn'?1:-1);
  if(a==='print')return print();
 }
 document.addEventListener('selectionchange',()=>{const sel=getSelection();if(sel.rangeCount&&edit.contains(sel.anchorNode)&&edit.contains(sel.focusNode))selection=sel.toString();});
 for(const b of root.querySelectorAll('[data-writer-extra-action]')){b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>action(b.dataset.writerExtraAction);}
 for(const el of root.querySelectorAll('[data-writer-extra-select]'))el.onchange=()=>{if(el.dataset.writerExtraSelect==='theme')setDesign({...design(),theme:el.value});else if(el.dataset.writerExtraSelect==='fontColor')format('foreColor',el.value);else if(el.dataset.writerExtraSelect==='highlight')format('hiliteColor',el.value);};
 return {applyDesign,resetView(){reading=false;root.classList.remove('av-word-reading');edit.contentEditable='true';}};
}
return {mount,safeDesign,defaultDesign};
})();
