/* Local PowerPoint simulation. Documents stay virtual unless the player explicitly downloads a copy. */
window.AvighnaAnalystSlides=(()=>{
 const $=id=>document.getElementById(id), app=$('app-slides');
 if(!app)return;
 const folders=['Desktop','Documents','Downloads'], key='avighna-da-powerpoint-v1', layouts={summary:'Executive summary',evidence:'Evidence board',action:'Decision brief',blank:'Blank'};
 const actionNames={verify:'Verify duplicate IDs before correcting the report',publish:'Publish the monthly report unchanged',delete:'Delete matching rows from the source ledger'};
 const canvas=$('slidePreview'), title=$('slideTitle'), text=$('slideNotes'), action=$('slideAction'), layout=$('slideLayout'), dialog=$('dapBackstage'), form=$('dapSaveForm');
 const el=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e;};
 const button=(txt,fn)=>{const e=el('button',txt);e.type='button';e.onclick=fn;return e;};
 const copy=v=>JSON.parse(JSON.stringify(v));
 const panel=app,node=el,persist=()=>storage();
 const nodeText=(v,max)=>String(v??'').slice(0,max);
 const safeLayout=v=>Object.hasOwn(layouts,v)?v:'summary';

  /* Reference-tab practice actions. Native and cloud-only controls are disabled in the ribbon. */
  const refEffects=['none','cut','fade','push','wipe','split','reveal','zoom','cover','dissolve'];
  const refAnimations=['none','appear','fade','fly','zoom','wipe','pulse'];
  const refNumber=(n,d,min,max)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):d;
  const refImage=v=>typeof v==='string'&&v.length<=18000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)?v:'';
  const refShapeFields=o=>({src:refImage(o?.src),link:Math.min(20,Math.max(0,Number(o?.link)||0)),points:Array.isArray(o?.points)?o.points.slice(0,180).map(p=>[refNumber(p?.[0],0,0,100),refNumber(p?.[1],0,0,100)]):[]});
  const refAnimationClean=a=>({target:a?.target==='title'?'title':'body',effect:refAnimations.includes(a?.effect)?a.effect:'none',start:['click','with','after'].includes(a?.start)?a.start:'click',duration:refNumber(a?.duration,.8,.1,10),delay:refNumber(a?.delay,0,0,20)});
  function refSlideFields(s){return {section:nodeText(s?.section,80),transition:refEffects.includes(s?.transition)?s.transition:'none',transitionDirection:['left','right','up','down'].includes(s?.transitionDirection)?s.transitionDirection:'left',transitionDuration:refNumber(s?.transitionDuration,.6,0,8),advance:s?.advance==='after'?'after':'click',advanceSeconds:refNumber(s?.advanceSeconds,5,1,300),animation:refAnimations.includes(s?.animation)?s.animation:'none',animationStart:['click','with','after'].includes(s?.animationStart)?s.animationStart:'click',animationDuration:refNumber(s?.animationDuration,.8,.1,10),animationDelay:refNumber(s?.animationDelay,0,0,20),animations:Array.isArray(s?.animations)?s.animations.slice(0,6).map(refAnimationClean):[],comments:Array.isArray(s?.comments)?s.comments.slice(0,20).map(v=>nodeText(v,300)).filter(Boolean):[],footer:nodeText(s?.footer,150),showDate:!!s?.showDate,showNumber:!!s?.showNumber,hidden:!!s?.hidden,animationTarget:s?.animationTarget==='title'?'title':'body'};}
  let refTimer=0,rehearse=false,rehearsalStarted=0,refCommentIndex=0,refAnimationIndex=0,inkMode=false;
  const refMediaCount=()=>deck.slides.reduce((n,s)=>n+s.shapes.filter(o=>o.type==='picture').length,0);
  function referenceToolbar(){const s=activeSlide(),current=s.animations[refAnimationIndex];for(const e of panel.querySelectorAll('[data-dap-extra]')){const k=e.dataset.dapExtra;if(k==='animationStart'||k==='animationDelay'||k==='animationDuration'){const prop=k.slice(9).toLowerCase();e.value=current?.[prop]??s[k];}else if(Object.hasOwn(s,k))e.value=s[k];}for(const b of panel.querySelectorAll('[data-dap-action]'))if(b.dataset.dapAction==='hideSlide')b.setAttribute('aria-pressed',String(s.hidden));}
  function refRender(){const s=activeSlide();let foot=$('dapSlideFooter');if(!foot){foot=node('div');foot.id='dapSlideFooter';foot.className='dap-slide-footer';$('slidePreview').append(foot);}foot.textContent=[s.footer,s.showDate?new Date().toLocaleDateString():'',s.showNumber?String(index+1):''].filter(Boolean).join('   ·   ');foot.hidden=!foot.textContent;panel.classList.toggle('dap-standard',deck.slideSize==='standard');const thumbs=panel.querySelectorAll('.dap-thumbs button');thumbs.forEach((b,i)=>b.classList.toggle('dap-hidden-slide',!!deck.slides[i]?.hidden));referenceToolbar();}
  function refMotion(el,s){el.style.animationDuration=Math.max(.05,s.transitionDuration||.6)+'s';el.style.setProperty('--dap-motion-x',s.transitionDirection==='right'?'-14%':s.transitionDirection==='left'?'14%':'0%');el.style.setProperty('--dap-motion-y',s.transitionDirection==='down'?'-14%':s.transitionDirection==='up'?'14%':'0%');if(s.transition!=='none')el.classList.add('dap-transition-'+s.transition);}
  function refAnim(el,s,target){const animations=s.animations.filter(a=>a.target===target&&a.effect!=='none');const a=animations[animations.length-1];if(!a)return;el.classList.add('dap-anim-'+a.effect);el.style.animationDuration=a.duration+'s';el.style.animationDelay=(a.delay+(a.start==='after'?.3:0))+'s';}
  function refAutoPlay(n){clearTimeout(refTimer);const s=deck.slides[n];rehearsalStarted=performance.now();if(rehearse)return;if(s.advance==='after'){refTimer=setTimeout(()=>{if($('dapShow').open)refNavigate(1);},Math.max(1,s.advanceSeconds)*1000);}}
  function refNavigate(delta){let n=showing+delta;while(n>=0&&n<deck.slides.length&&deck.slides[n].hidden)n+=delta;if(rehearse){deck.slides[showing].advanceSeconds=Math.max(1,Math.round((performance.now()-rehearsalStarted)/1000));deck.slides[showing].advance='after';persist();}if(n>=0&&n<deck.slides.length)present(n);}
  function refStart(beginning=false,practice=false){rehearse=practice;let pos=beginning?0:index;while(pos<deck.slides.length&&deck.slides[pos].hidden)pos++;if(pos===deck.slides.length)return status('No visible slide to present.');present(pos);$('dapShow').showModal();}
  function refShape(type,extra={}){const s=activeSlide();if(s.shapes.length>=12){status('Maximum 12 objects per slide.');return null;}const o=shapeClean({id:crypto.randomUUID(),type,label:'',x:40,y:55,w:28,h:20,...extra});s.shapes.push(o);shapeId=o.id;return o;}
  function refUpdate(){const retained=shapeId;if($('dapCommand').open)$('dapCommand').close();shapeId=retained;render();persist();if(shapeId){for(const e of $('dapShapes').children)e.dataset.selected=String(e.dataset.shapeId===shapeId);toolbar();}}
  function refPicture(multiple){if(refMediaCount()>=2)return status('This practice deck supports two compact pictures.');const input=node('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';input.multiple=multiple;input.onchange=async()=>{for(const file of [...input.files].slice(0,2-refMediaCount())){try{if(file.size>12*1024*1024)continue;const img=await createImageBitmap(file);const canvas=document.createElement('canvas');const scale=Math.min(1,320/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close();let data=canvas.toDataURL('image/jpeg',.55);for(let q=.45;data.length>18000&&q>=.2;q-=.08)data=canvas.toDataURL('image/jpeg',q);if(!refImage(data)){status('This image could not fit in the virtual file size limit.');continue;}refShape('picture',{src:data,w:32,h:Math.max(10,Math.min(42,32*canvas.height/canvas.width*16/9)),x:33,y:45});}catch{status('Could not open this picture.');}}refUpdate();};command(multiple?'Photo Album':'Insert Picture',[node('p','Select local JPG, PNG or WebP images. Pictures are resized to fit the simulated PPTX storage limit; no image leaves this browser.'),input]);}
  function refComments(add=false){const s=activeSlide(),items=[];if(s.comments.length){refCommentIndex=Math.min(refCommentIndex,s.comments.length-1);items.push(node('p',(refCommentIndex+1)+' / '+s.comments.length+': '+s.comments[refCommentIndex]));}else items.push(node('p','No comments on this slide.'));const input=node('textarea');input.placeholder='Add a comment';input.maxLength=300;items.push(input,actionButton('Add Comment',()=>{if(input.value.trim()){s.comments.push(nodeText(input.value.trim(),300));refCommentIndex=s.comments.length-1;persist();refComments();}}));if(s.comments.length)items.push(actionButton('Previous',()=>{refCommentIndex=Math.max(0,refCommentIndex-1);refComments();}),actionButton('Next',()=>{refCommentIndex=Math.min(s.comments.length-1,refCommentIndex+1);refComments();}),actionButton('Delete',()=>{s.comments.splice(refCommentIndex,1);persist();refComments();}));command('Comments',items);if(add)input.focus();}
  function referenceActions(a){const s=activeSlide(),shape=selectedShape();
    if(a==='picture'||a==='photoAlbum'){refPicture(a==='photoAlbum');return true;}
    if(a==='smartArt'){for(const [i,label] of ['Plan','Build','Review'].entries())refShape('rect',{label,x:9+i*29,y:55,w:25,h:19});refUpdate();return true;}
    if(a==='chart'){const raw=prompt('Enter 2–5 numeric values, comma-separated','10,25,18');if(raw===null)return true;const vals=raw.split(',').map(Number).filter(v=>Number.isFinite(v)&&v>=0).slice(0,5),max=Math.max(...vals,1);for(const [i,v] of vals.entries())refShape('rect',{label:String(v),x:12+i*15,y:77-32*v/max,w:12,h:Math.max(5,32*v/max),fill:['#4979a8','#659d75','#b67b4a','#8e6fad','#527f8a'][i]});refUpdate();return true;}
    if(a==='hyperlink'||a==='slideAction'){const sel=node('select');deck.slides.forEach((sl,i)=>{const opt=node('option',(i+1)+': '+(sl.title||'Untitled'));opt.value=i+1;sel.append(opt);});command('Link to slide',[node('p','Choose an internal slide link for the selected shape (or create a link button).'),sel,actionButton('Apply Link',()=>{const obj=shape||refShape('text',{label:'Go to slide '+sel.value,w:30,h:10,x:50,y:80});if(obj){obj.link=Number(sel.value);if(!obj.label)obj.label='Go to slide '+sel.value;}refUpdate();})]);return true;}
    if(a==='headerFooter'){const input=node('input');input.value=s.footer;input.placeholder='Footer text';const date=node('input');date.type='checkbox';date.checked=s.showDate;const number=node('input');number.type='checkbox';number.checked=s.showNumber;const d=node('label','Date and time '),n=node('label','Slide number ');d.append(date);n.append(number);command('Header & Footer',[input,d,n,actionButton('Apply',()=>{s.footer=nodeText(input.value,150);s.showDate=date.checked;s.showNumber=number.checked;refUpdate();}),actionButton('Apply to All',()=>{deck.slides.forEach(sl=>{sl.footer=nodeText(input.value,150);sl.showDate=date.checked;sl.showNumber=number.checked;});refUpdate();})]);return true;}
    if(a==='wordArt'){const v=prompt('WordArt text','Title');if(v!==null){refShape('text',{label:nodeText(v,100),fill:'#ffffff',outline:'#b7472a',shadow:true,w:38,h:18});refUpdate();}return true;}
    if(a==='equation'||a==='symbol'){const list=a==='equation'?['x² + y² = z²','∑ xᵢ','a/b','√x']:['©','®','™','Ω','π','✓','→','∞'];command(a==='equation'?'Insert Equation':'Insert Symbol',list.map(v=>actionButton(v,()=>{$('dapCommand').close();insertText(v);})));return true;}
    if(a==='themeDark'||a==='themeWarm'||a==='themeGray'||a.startsWith('variant')){s.background={themeDark:'#23364d',themeWarm:'#fff1dc',themeGray:'#e8e8e8',variantLight:'#ffffff',variantAccent:'#e5edf8',variantDark:'#244057'}[a];const dark=a==='themeDark'||a==='variantDark';s.titleStyle.color=dark?'#ffffff':'#242424';s.bodyStyle.color=dark?'#ffffff':'#242424';render();persist();return true;}
    if(a==='slideSize'){command('Slide Size',[actionButton('Widescreen (16:9)',()=>{deck.slideSize='wide';refUpdate();}),actionButton('Standard (4:3)',()=>{deck.slideSize='standard';refUpdate();})]);return true;}
    if(a==='backgroundDialog'){const c=node('input');c.type='color';c.value=s.background||'#ffffff';command('Format Background',[c,actionButton('Apply',()=>{s.background=c.value;refUpdate();}),actionButton('Apply to All',()=>{deck.slides.forEach(sl=>sl.background=c.value);refUpdate();})]);return true;}
    if(a.startsWith('transition')&&refEffects.includes(a.slice(10).toLowerCase())){s.transition=a.slice(10).toLowerCase();previewMotion();persist();return true;}
    if(a==='applyTransitions'){for(const sl of deck.slides){sl.transition=s.transition;sl.transitionDuration=s.transitionDuration;sl.transitionDirection=s.transitionDirection;sl.advance=s.advance;sl.advanceSeconds=s.advanceSeconds;}persist();return true;}
    if(a.startsWith('animation')&&refAnimations.includes(a.slice(9).toLowerCase())){const effect=a.slice(9).toLowerCase(),obj=refAnimationClean({target:activeField,effect,start:s.animationStart,duration:s.animationDuration,delay:s.animationDelay});const at=s.animations.findIndex(v=>v.target===obj.target);if(at>=0)s.animations[at]=obj;else s.animations.push(obj);s.animation=effect;refAnimationIndex=Math.max(0,s.animations.findIndex(v=>v.target===obj.target));previewMotion();persist();return true;}
    if(a==='animationPane'||a==='addAnimation'){const items=s.animations.map((v,i)=>actionButton((i+1)+'. '+v.target+' — '+v.effect+' ('+v.duration+'s)',()=>{refAnimationIndex=i;activeField=v.target;referenceToolbar();$('dapCommand').close();}));items.push(actionButton('Add Fade to '+activeField,()=>{if(s.animations.length<6){s.animations.push(refAnimationClean({target:activeField,effect:'fade'}));refAnimationIndex=s.animations.length-1;persist();}referenceActions('animationPane');}));command('Animation Pane',items);return true;}
    if(a==='animationUp'||a==='animationDown'){const next=refAnimationIndex+(a==='animationUp'?-1:1);if(next>=0&&next<s.animations.length){[s.animations[next],s.animations[refAnimationIndex]]=[s.animations[refAnimationIndex],s.animations[next]];refAnimationIndex=next;persist();}return true;}
    if(a==='slideShowSetup'){command('Set Up Slide Show',[node('p','Slides may advance manually or automatically using the Transitions timing setting. Hidden slides are omitted.'),actionButton('Start from beginning',()=>{$('dapCommand').close();refStart(true);}),actionButton('Start current slide',()=>{$('dapCommand').close();refStart(false);})]);return true;}
    if(a==='hideSlide'){s.hidden=!s.hidden;render();persist();return true;}
    if(a==='rehearse'){refStart(true,true);return true;}
    if(a==='fromBeginning'||a==='reading'){refStart(a==='fromBeginning');return true;}
    if(a==='comment'||a==='commentsPane'){refComments(a==='comment');return true;}
    if(a==='deleteComment'){if(s.comments.length){s.comments.splice(Math.min(refCommentIndex,s.comments.length-1),1);persist();}refComments();return true;}
    if(a==='previousComment'||a==='nextComment'){refCommentIndex=Math.max(0,Math.min(s.comments.length-1,refCommentIndex+(a==='previousComment'?-1:1)));refComments();return true;}
    if(a==='compare'){const items=fileList.filter(f=>!f.trashed).map(f=>actionButton(f.name+'.pptx',()=>{try{const other=f.deck,diff=deck.slides.map((sl,i)=>'Slide '+(i+1)+': '+(other.slides?.[i]&&other.slides[i].title===sl.title&&other.slides[i].body===sl.body?'Same title and text':'Changed title/text or new slide'));message('Compare presentation',diff.join('\n'));}catch{status('Could not compare file.');}}));command('Compare With Saved Presentation',items.length?items:[node('p','Save another presentation first.')]);return true;}
    if(a==='ink'){inkMode=!inkMode;panel.classList.toggle('dap-ink-active',inkMode);status(inkMode?'Draw on the slide canvas. Click Start Inking again to stop.':'Inking stopped.');return true;}
    if(a==='clearInk'){s.shapes=s.shapes.filter(o=>o.type!=='ink');refUpdate();return true;}
    if(a==='outline'){panel.classList.remove('dap-sorter');panel.classList.toggle('dap-outline');return true;}
    if(a==='normal'||a==='sorter'){panel.classList.remove('dap-outline');return false;}
    if(a==='ruler'||a==='grid'||a==='guides'){panel.classList.toggle('dap-show-'+a);return true;}
    if(['colorMode','grayMode','bwMode'].includes(a)){panel.classList.toggle('dap-gray',a==='grayMode');panel.classList.toggle('dap-bw',a==='bwMode');return true;}
    return false;
  }
  function refInit(){for(const e of panel.querySelectorAll('[data-dap-extra]'))e.onchange=()=>{const s=activeSlide(),k=e.dataset.dapExtra,v=e.type==='number'?Number(e.value):e.value;s[k]=v;if(k.startsWith('animation')&&s.animations[refAnimationIndex])s.animations[refAnimationIndex][k.slice(9).toLowerCase()]=v;persist();};$('dapShow').addEventListener('close',()=>{clearTimeout(refTimer);if(rehearse){deck.slides[showing].advanceSeconds=Math.max(1,Math.round((performance.now()-rehearsalStarted)/1000));deck.slides[showing].advance='after';persist();status('Rehearsal timing saved for the last slide.');}rehearse=false;});const stage=$('slidePreview');stage.addEventListener('pointerdown',e=>{if(!inkMode)return;e.preventDefault();e.stopImmediatePropagation();const r=stage.getBoundingClientRect(),o=refShape('ink',{x:0,y:0,w:100,h:100,outline:'#b7472a',points:[]});if(!o)return;stage.setPointerCapture(e.pointerId);const add=ev=>{if(o.points.length<180)o.points.push([Math.max(0,Math.min(100,(ev.clientX-r.x)/r.width*100)),Math.max(0,Math.min(100,(ev.clientY-r.y)/r.height*100))]);};add(e);const move=ev=>{add(ev);$('dapShapes').replaceChildren(...activeSlide().shapes.map(x=>shapeElement(x,true)));};const stop=()=>{stage.removeEventListener('pointermove',move);stage.removeEventListener('pointerup',stop);stage.removeEventListener('pointercancel',stop);refUpdate();};stage.addEventListener('pointermove',move);stage.addEventListener('pointerup',stop);stage.addEventListener('pointercancel',stop);},true);}

  const defaults=(title=false)=>({font:'Aptos',size:title?36:20,color:'#242424',bold:title,italic:false,underline:false,strike:false,align:'left',lineHeight:'1.2',indent:0});
  const safeColor=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
  const styleClean=(v,isTitle=false)=>{const d=defaults(isTitle);return {font:['Aptos','Arial','Calibri','Times New Roman','Georgia','Verdana'].includes(v?.font)?v.font:d.font,size:Math.max(8,Math.min(72,Number(v?.size)||d.size)),color:safeColor(v?.color,d.color),bold:v?.bold===undefined?d.bold:!!v.bold,italic:!!v?.italic,underline:!!v?.underline,strike:!!v?.strike,align:['left','center','right','justify'].includes(v?.align)?v.align:'left',lineHeight:['1','1.2','1.5','2'].includes(v?.lineHeight)?v.lineHeight:'1.2',indent:Math.min(4,Math.max(0,Number(v?.indent)||0))}};
  const shapeClean=(s,i=0)=>({id:String(s?.id||i).slice(0,64),type:['rect','ellipse','triangle','text','line','table','picture','ink'].includes(s?.type)?s.type:'rect',label:nodeText(s?.label,500),x:s?.type==='ink'?0:refNumber(s?.x,10,0,80),y:s?.type==='ink'?0:refNumber(s?.y,45,0,83),w:s?.type==='ink'?100:Math.max(8,Math.min(60,Number(s?.w)||25)),h:s?.type==='ink'?100:Math.max(5,Math.min(60,Number(s?.h)||17)),fill:safeColor(s?.fill,'#d9e7f5'),outline:safeColor(s?.outline,'#4979a8'),shadow:!!s?.shadow,...refShapeFields(s)});
  let activeField='title',shapeId='',clip='',formatClip=null,history=[],future=[],lastState='',replaying=false,zoom=100;
  const activeSlide=()=>deck.slides[index], fieldStyle=()=>activeSlide()[activeField==='title'?'titleStyle':'bodyStyle'];
  function track(){const now=JSON.stringify(deck);if(!replaying&&lastState&&now!==lastState){history.push(lastState);if(history.length>60)history.shift();future=[];}lastState=now;}
  function resetHistory(){history=[];future=[];lastState=JSON.stringify(deck);shapeId='';}
  function syncAudit(){if(session==='audit'){const a=deck.slides.find(s=>s.audit);if(a){window.DaAuditState.set(a);try{localStorage.setItem('avighna-analyst-slide-template-v1',a.layout);}catch{}}}}
  function undoRedo(redo){const from=redo?future:history,to=redo?history:future;if(!from.length)return;to.push(JSON.stringify(deck));replaying=true;deck=safeDeck(JSON.parse(from.pop()),session==='audit');syncAudit();index=Math.min(index,deck.slides.length-1);shapeId='';render();persist();replaying=false;}
  function applyStyle(el,s,scale=1){el.style.fontFamily=s.font+', "Segoe UI", Arial, sans-serif';el.style.fontSize=(s.size*scale)+'px';el.style.fontWeight=s.bold?'700':'400';el.style.fontStyle=s.italic?'italic':'normal';el.style.textDecoration=[s.underline?'underline':'',s.strike?'line-through':''].filter(Boolean).join(' ')||'none';el.style.color=s.color;el.style.textAlign=s.align;el.style.lineHeight=s.lineHeight;el.style.paddingLeft=(5+s.indent*12)+'px';}
  function selectedShape(){return activeSlide().shapes.find(o=>o.id===shapeId);}
  function shapeElement(o,interactive){const el=node('div',o.label);el.className='dap-shape';el.style.cssText='left:'+o.x+'%;top:'+o.y+'%;width:'+o.w+'%;height:'+o.h+'%;background:'+(o.type==='text'||o.type==='line'?'transparent':o.fill)+';border:'+(o.type==='text'||o.type==='line'?'0':'1.5px solid '+o.outline)+';box-shadow:'+(o.shadow?'4px 4px 8px #0005':'none')+';';if(o.type==='ellipse')el.style.borderRadius='50%';if(o.type==='triangle')el.style.clipPath='polygon(50% 0,100% 100%,0 100%)';if(o.type==='line'){el.style.height='2px';el.style.background=o.outline;}if(o.type==='table'){el.style.whiteSpace='pre';el.style.fontFamily='monospace';el.style.border='1px solid '+o.outline;el.style.background=o.fill;}if(o.type==='picture'&&o.src){const img=node('img');img.src=o.src;img.alt=o.label||'Inserted picture';img.style.cssText='width:100%;height:100%;object-fit:contain;pointer-events:none;';el.replaceChildren(img);el.style.background='transparent';el.style.border='none';}if(o.type==='ink'){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.style.cssText='width:100%;height:100%;pointer-events:none';const line=document.createElementNS(svg.namespaceURI,'polyline');line.setAttribute('points',o.points.map(v=>v.join(',')).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke',o.outline);line.setAttribute('stroke-width','.6');svg.append(line);el.replaceChildren(svg);el.style.background='transparent';el.style.border='none';}if(!interactive){el.style.pointerEvents=o.link?'auto':'none';if(o.link){el.title='Go to slide '+o.link;el.style.cursor='pointer';el.onclick=()=>{const target=o.link-1;if(deck.slides[target]&&!deck.slides[target].hidden)present(target);};}return el;}el.dataset.shapeId=o.id;el.dataset.selected=String(o.id===shapeId);if(o.type==='ink'){el.style.pointerEvents='none';return el;}el.title='Select, drag or double-click to edit';el.onpointerdown=e=>{e.stopPropagation();shapeId=o.id;for(const item of $('dapShapes').children)item.dataset.selected=String(item===el);el.setPointerCapture(e.pointerId);const rect=$('slidePreview').getBoundingClientRect(),start={x:e.clientX,y:e.clientY,ox:o.x,oy:o.y};const move=ev=>{o.x=Math.min(100-o.w,Math.max(0,start.ox+(ev.clientX-start.x)*100/rect.width));o.y=Math.min(100-o.h,Math.max(0,start.oy+(ev.clientY-start.y)*100/rect.height));el.style.left=o.x+'%';el.style.top=o.y+'%';};const end=()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',end);el.removeEventListener('pointercancel',end);persist();};el.addEventListener('pointermove',move);el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);toolbar();};el.ondblclick=()=>{const value=prompt('Shape text',o.label);if(value!==null){o.label=nodeText(value,500);render();persist();}};return el;}
  function styleSlide(){const s=activeSlide(),stage=$('slidePreview'),scale=Math.max(.40,Math.min(1,stage.clientWidth/700||1));stage.style.background=s.background||'';applyStyle($('slideTitle'),s.titleStyle,scale);applyStyle($('slideNotes'),s.bodyStyle,scale);$('dapShapes').replaceChildren(...s.shapes.map(o=>shapeElement(o,true)));$('dapSpeakerNotes').value=s.speakerNotes||'';refRender();}
  function toolbar(){const fs=fieldStyle(),shape=selectedShape();for(const e of panel.querySelectorAll('[data-dap-select]'))if(Object.hasOwn(fs,e.dataset.dapSelect))e.value=fs[e.dataset.dapSelect];for(const e of panel.querySelectorAll('[data-dap-color]')){const k=e.dataset.dapColor;e.value=k==='textColor'?fs.color:k==='background'?activeSlide().background||'#ffffff':k==='shapeFill'?shape?.fill||'#d9e7f5':shape?.outline||'#4979a8';}for(const b of panel.querySelectorAll('[data-dap-action]')){const k=b.dataset.dapAction;if(['bold','italic','underline','strike'].includes(k))b.setAttribute('aria-pressed',String(fs[k]));if(['left','center','right','justify'].includes(k))b.setAttribute('aria-pressed',String(fs.align===k));if(k==='undo')b.disabled=!history.length;if(k==='redo')b.disabled=!future.length;}referenceToolbar();}
  function format(prop,val){fieldStyle()[prop]=val;styleSlide();toolbar();persist();}
  function field(){return $(activeField==='title'?'slideTitle':'slideNotes');}
  function insertText(value){const f=field(),start=f.selectionStart??f.value.length,end=f.selectionEnd??start;f.setRangeText(value,start,end,'end');f.dispatchEvent(new Event('input',{bubbles:true}));f.focus();}
  function command(title,items){const body=$('dapCommandBody');$('dapCommandTitle').textContent=title;body.replaceChildren(...items);if(!$('dapCommand').open)$('dapCommand').showModal();}
  function message(title,txt){command(title,[node('p',txt)]);}
  const actionButton=(name,fn)=>{const b=button(name,fn);b.className='dap-command-btn';return b;};
  function addShape(type){const s=activeSlide();if(s.shapes.length>=12)return status('Maximum 12 shapes per slide.');const o=shapeClean({id:crypto.randomUUID(),type,label:type==='text'?'Text box':type==='table'?'Item       Value\n───────────────\nA          100\nB          200':'',x:42+(s.shapes.length%3)*3,y:52+(s.shapes.length%3)*3,w:type==='table'?38:23,h:type==='table'?27:16});s.shapes.push(o);shapeId=o.id;render();persist();if($('dapCommand').open)$('dapCommand').close();shapeId=o.id;for(const item of $('dapShapes').children)item.dataset.selected=String(item=== $('dapShapes').children[s.shapes.length-1]);toolbar();}
  function findReplace(replace){const search=node('input'),newVal=node('input'),feedback=node('p');search.placeholder='Find what';newVal.placeholder='Replace with';search.setAttribute('aria-label','Find what');newVal.setAttribute('aria-label','Replace with');const go=actionButton(replace?'Replace all':'Find next',()=>{const q=search.value;if(!q)return;let hits=0;for(let i=0;i<deck.slides.length;i++){const s=deck.slides[i];for(const k of ['title','body']){const n=s[k].split(q).length-1;if(n&&replace){s[k]=nodeText(s[k].split(q).join(newVal.value),k==='title'?100:1400);hits+=n;}else if(n){index=i;activeField=k==='title'?'title':'body';render();$('dapCommand').close();const f=field();f.focus();const pos=f.value.indexOf(q);f.setSelectionRange(pos,pos+q.length);return;}}}if(replace&&hits){syncAudit();render();persist();}feedback.textContent=replace?hits+' occurrence(s) replaced.':'No match found.';});command(replace?'Replace':'Find',[search,...(replace?[newVal]:[]),go,feedback]);}
  function previewMotion(){const stage=$('slidePreview'),a=$('slideTitle'),b=$('slideNotes');stage.className='slide-preview';a.className='';b.className='';void stage.offsetWidth;const s=activeSlide();refMotion(stage,s);refAnim(a,s,'title');refAnim(b,s,'body');}
  function setZoom(n){zoom=Math.max(50,Math.min(125,n));$('dapZoomRange').value=zoom;$('dapZoomPct').value=zoom+'%';panel.style.setProperty('--dap-zoom',zoom/100);requestAnimationFrame(styleSlide);}
  function actionRun(a){if(referenceActions(a))return;const s=activeSlide(),f=field(),fs=fieldStyle(),shape=selectedShape();
    if(['bold','italic','underline','strike'].includes(a))return format(a,!fs[a]);
    if(['left','center','right','justify'].includes(a))return format('align',a);
    if(a==='grow'||a==='shrink')return format('size',Math.max(8,Math.min(72,fs.size+(a==='grow'?2:-2))));
    if(a==='indent'||a==='outdent')return format('indent',Math.max(0,Math.min(4,fs.indent+(a==='indent'?1:-1))));
    if(a==='clearFormat'){s[activeField==='title'?'titleStyle':'bodyStyle']=defaults(activeField==='title');render();persist();return;}
    if(a==='undo'||a==='redo')return undoRedo(a==='redo');
    if(a==='copy'||a==='cut'){clip=f.value.slice(f.selectionStart,f.selectionEnd)||f.value;if(a==='cut'){if(f.selectionStart===f.selectionEnd){f.select();}insertText('');}return status(clip?'Copied to practice clipboard.':'Nothing to copy.');}
    if(a==='paste'){if(clip)return insertText(clip);return status('Copy or cut text from a slide first.');}
    if(a==='formatPainter'){if(formatClip){s[activeField==='title'?'titleStyle':'bodyStyle']={...formatClip};formatClip=null;render();persist();status('Formatting applied.');}else{formatClip={...fs};status('Formatting copied. Select another text box, then Format Painter.');}return;}
    if(a==='selectAll'){f.focus();f.select();return;}
    if(a==='bullets'||a==='numbered'){const k=activeField==='title'?'title':'body';const lines=s[k].split('\n');const pattern=a==='bullets'?/^•\s*/:/^\d+\.\s*/;const remove=lines.every(l=>!l||pattern.test(l));s[k]=nodeText(lines.map((l,i)=>remove?l.replace(pattern,''):l?(a==='bullets'?'• ':i+1+'. ')+l.replace(/^•\s*|^\d+\.\s*/,''):l).join('\n'),k==='title'?100:1400);syncAudit();render();persist();return;}
    if(a==='reset'){s.titleStyle=defaults(true);s.bodyStyle=defaults();s.background='';render();persist();return;}
    if(a==='section'){const value=prompt('Section name',s.section||'');if(value!==null){s.section=nodeText(value,80);render();persist();}return;}
    if(a==='shapes'){return command('Insert Shapes',[...['rect','ellipse','triangle','line'].map((v,i)=>actionButton(['Rectangle','Oval','Triangle','Line'][i],()=>addShape(v)))]);}
    if(a==='textBox'||a==='table')return addShape(a==='textBox'?'text':'table');
    if(a==='arrange'){if(!shape)return status('Select a shape first.');return command('Arrange Shape',[actionButton('Bring to Front',()=>{s.shapes=s.shapes.filter(o=>o!==shape).concat(shape);render();persist();$('dapCommand').close();}),actionButton('Send to Back',()=>{s.shapes=[shape,...s.shapes.filter(o=>o!==shape)];render();persist();$('dapCommand').close();}),actionButton('Delete Shape',()=>{s.shapes=s.shapes.filter(o=>o!==shape);shapeId='';render();persist();$('dapCommand').close();})]);}
    if(a==='quickStyle'){if(!shape)return status('Select a shape first.');shape.fill='#4877a3';shape.outline='#274968';render();persist();return;}
    if(a==='shadow'){if(!shape)return status('Select a shape first.');shape.shadow=!shape.shadow;render();persist();return;}
    if(a==='find'||a==='replace')return findReplace(a==='replace');
    if(a.startsWith('theme')){s.background={themeWhite:'#ffffff',themeBlue:'#e3edf8',themeGreen:'#e6f1e5',themePurple:'#f0e6f4'}[a];render();persist();return;}
    if(a.startsWith('layout')){layout.value=safeLayout(a.slice(6).toLowerCase());changed(layout);return;}
    if(a.startsWith('transition')){s.transition=a.slice(10).toLowerCase();previewMotion();persist();return;}
    if(a.startsWith('animation')){s.animation=a.slice(9).toLowerCase();previewMotion();persist();return;}
    if(a==='applyTransitions'){deck.slides.forEach(sl=>sl.transition=s.transition);persist();return;}
    if(a==='preview')return previewMotion();
    if(a==='fromBeginning'){showing=0;showSlide();$('dapShow').showModal();return;}
    if(a==='notes'){const area=$('dapNotesArea');area.hidden=!area.hidden;if(!area.hidden)$('dapSpeakerNotes').focus();return;}
    if(a==='slideNumber')return insertText(String(index+1));
    if(a==='date')return insertText(new Date().toLocaleDateString());
    if(a==='wordCount'){const count=deck.slides.reduce((n,sl)=>n+(sl.title+' '+sl.body).trim().split(/\s+/).filter(Boolean).length,0);return message('Word Count',deck.slides.length+' slide(s), '+count+' words.');}
    if(a==='spelling'){f.spellcheck=true;f.focus();status('Browser spelling suggestions are enabled for this text box.');return;}
    if(a==='normal'||a==='sorter'){panel.classList.toggle('dap-sorter',a==='sorter');return;}
    if(a==='zoomIn'||a==='zoomOut')return setZoom(zoom+(a==='zoomIn'?10:-10));
    if(a==='print'){const sheet=node('div');sheet.id='dapPrintDeck';for(const original of deck.slides){const sl=resolved(original);const page=node('section');page.style.cssText='position:relative;width:100%;aspect-ratio:16/9;box-sizing:border-box;padding:6%;overflow:hidden;page-break-after:always;background:'+(sl.background||'#ffffff');const h=node('h2',sl.title),body=node('p',[sl.evidence,sl.body,sl.action].filter(Boolean).join('\n\n'));applyStyle(h,sl.titleStyle,.85);applyStyle(body,sl.bodyStyle,.85);body.style.whiteSpace='pre-wrap';page.append(h,body,...sl.shapes.map(o=>shapeElement(o,false)));sheet.append(page);}document.getElementById('dapPrintDeck')?.remove();document.body.append(sheet);window.addEventListener('afterprint',()=>sheet.remove(),{once:true});window.print();return;}
    if(a==='presentHelp')return message('Conference Presenter View','Save a presentation to the in-game Desktop, email it to conf@avighna.com, then open the conference laptop inbox, download, and present.');
    return message('PowerPoint practice','Use the ribbon to edit text, layouts, shapes, and slide transitions. This is a local simulated editor; Microsoft or WPS cloud services and advanced native effects are not connected.');
  }
  function initRibbon(){
    for(const id of ['slideTitle','slideNotes'])$(id).addEventListener('focus',()=>{activeField=id==='slideTitle'?'title':'body';shapeId='';toolbar();});
    for(const b of panel.querySelectorAll('[data-dap-action]')){b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>actionRun(b.dataset.dapAction);}
    for(const e of panel.querySelectorAll('[data-dap-select]'))e.onchange=()=>format(e.dataset.dapSelect,e.dataset.dapSelect==='size'?Number(e.value):e.value);
    for(const e of panel.querySelectorAll('[data-dap-color]'))e.onchange=()=>{const k=e.dataset.dapColor;if(k==='textColor')return format('color',e.value);if(k==='background'){activeSlide().background=e.value;render();persist();return;}const shape=selectedShape();if(!shape)return status('Select a shape first.');shape[k==='shapeFill'?'fill':'outline']=e.value;render();persist();};
    $('dapCommandClose').onclick=()=>$('dapCommand').close();$('dapSpeakerNotes').oninput=()=>{activeSlide().speakerNotes=nodeText($('dapSpeakerNotes').value,1600);persist();};$('dapZoomRange').oninput=e=>setZoom(Number(e.target.value));
    $('dapSearch').onkeydown=e=>{if(e.key!=='Enter')return;e.preventDefault();const q=e.target.value.trim().toLowerCase();if(!q)return;const found=[...panel.querySelectorAll('[data-dap-tab],[data-dap-action], [data-ppt-tab], .dap-ribbon button')].filter(b=>(b.title+' '+b.textContent).toLowerCase().includes(q));command('Search commands',found.length?found.slice(0,20).map(b=>actionButton(b.title||b.textContent,()=>{$('dapCommand').close();const pane=b.closest('[data-ppt-pane]');if(pane)panel.querySelector('[data-ppt-tab="'+pane.dataset.pptPane+'"]').click();b.click();})): [node('p','No matching commands.')]);};
    new ResizeObserver(()=>{if(!panel.hidden)styleSlide();}).observe($('slidePreview'));
    document.addEventListener('keydown',e=>{if(panel.hidden||$('desk').hidden||document.querySelector('dialog[open]'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undoRedo(e.shiftKey);}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();undoRedo(true);}if(e.key==='Delete'&&selectedShape()&&!e.target.matches('input,textarea')){activeSlide().shapes=activeSlide().shapes.filter(o=>o.id!==shapeId);shapeId='';render();persist();}});
    lastState=JSON.stringify(deck);toolbar();refInit();
  }


 const makeSlide=()=>safeSlide({title:'',body:'',layout:'summary'},false);
 const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36);
 function auditNative(){
  const a=window.DaAuditState.get();let preset='summary';
  try{preset=safeLayout(localStorage.getItem('avighna-analyst-slide-template-v1'));}catch{}
  return safeSlide({audit:true,title:nodeText(a.title,100),body:nodeText(a.body,1400),layout:preset,actionCode:Object.hasOwn(actionNames,a.actionCode)?a.actionCode:''},true);
 }
 function safeSlide(s,allowAudit){
   return {title:nodeText(s?.title,100),body:nodeText(s?.body,1400),layout:safeLayout(s?.layout),evidence:nodeText(s?.evidence,160),action:nodeText(s?.action,160),titleStyle:styleClean(s?.titleStyle,true),bodyStyle:styleClean(s?.bodyStyle),background:safeColor(s?.background,''),speakerNotes:nodeText(s?.speakerNotes,1600),...refSlideFields(s),shapes:Array.isArray(s?.shapes)?s.shapes.slice(0,12).map(shapeClean):[],...(allowAudit&&s?.audit?{audit:true,actionCode:Object.hasOwn(actionNames,s.actionCode)?s.actionCode:''}:{})};
 }
 function safeDeck(d,allowAudit=false){
  return {slideSize:d?.slideSize==='standard'?'standard':'wide',title:nodeText(d?.title,85)||'Untitled presentation',slides:Array.isArray(d?.slides)&&d.slides.length?d.slides.slice(0,20).map(s=>safeSlide(s,allowAudit)):[makeSlide()]};
 }
 const initial=()=>({title:'Analyst briefing',slides:[auditNative()]});
 let fileList=[],drafts={},session='audit',deck=initial(),index=0,showing=0;
 try{
  const found=JSON.parse(localStorage.getItem(key)||'{}');
  if(Array.isArray(found.files))fileList=found.files.filter(f=>f&&typeof f.id==='string'&&typeof f.name==='string'&&folders.includes(f.folder)).map(f=>({...f,deck:safeDeck(f.deck)}));
  if(found.drafts&&typeof found.drafts==='object')drafts=Object.fromEntries(Object.entries(found.drafts).filter(([k,d])=>/^[a-z0-9-]{1,60}$/i.test(k)&&d?.deck).slice(-12).map(([k,d])=>[k,{deck:safeDeck(d.deck,k==='audit'),i:d.i}]));
  if(typeof found.session==='string'&&Object.hasOwn(drafts,found.session)){session=found.session;deck=drafts[session].deck;index=Math.min(Math.max(0,Number(drafts[session].i)||0),deck.slides.length-1);}
 }catch{}
 const active=()=>deck.slides[index];
 const selectedThumb=()=>app.querySelector('.dap-thumbs [aria-current="page"]');
 function updateThumb(){
  const b=selectedThumb(), title=active().title;
  if(!b)return;
  b.setAttribute('aria-label','Slide '+(index+1)+': '+(title||'Untitled'));
  b.lastElementChild.textContent=(active().section?'['+active().section+'] ':'')+(title||'Untitled slide');
 }
 function revealSlide(){selectedThumb()?.scrollIntoView({block:'nearest',inline:'nearest'});}

 const curFile=()=>fileList.find(f=>f.id===session&&!f.trashed);
 function status(s){$('dapStatus').textContent=s;}
 function storage(){
  track();toolbar();
  drafts[session]={deck:copy(deck),i:index};
  if(Object.keys(drafts).length>12){const candidates=Object.keys(drafts).filter(k=>k!=='audit'&&k!==session);if(candidates.length)delete drafts[candidates[0]];}
  try{localStorage.setItem(key,JSON.stringify({files:fileList,drafts,session}));return true;}
  catch{status('Storage full. Download a copy to keep your changes.');return false;}
 }
 function resolved(slide){
  if(!slide.audit)return {...slide};
  const a=window.DaAuditState.get();return {...slide,evidence:typeof a.evidence==='number'?'Verified extra rows: '+a.evidence:'Evidence not yet verified',action:actionNames[slide.actionCode]||'Choose a recommendation'};
 }
 function auditSnapshot(){
  const a=window.DaAuditState.get(), draftAudit=(session==='audit'?deck:drafts.audit?.deck)?.slides.find(s=>s.audit);
  if(!a.title.trim())return null;
  const slide=resolved({...auditNative(),layout:draftAudit?.layout||auditNative().layout});
  return {kind:'slide',id:'audit-slide',folder:'Work files',name:a.title+'.slide',title:a.title,body:a.body,evidence:slide.evidence,action:slide.action,actionCode:a.actionCode};
 }
 function retitle(){
  $('dapName').textContent=(curFile()?.name||deck.title)+' - PowerPoint';
  $('dapCount').value='Slide '+(index+1)+' of '+deck.slides.length;
  $('dapAdd').disabled=$('dapInsert').disabled=$('dapDuplicate').disabled=deck.slides.length>=20;
  $('dapDelete').disabled=deck.slides.length===1||active().audit;
  $('dapMoveUp').disabled=index===0||active().audit||deck.slides[index-1]?.audit;
  $('dapMoveDown').disabled=index===deck.slides.length-1||active().audit;
 }
 function thumbnails(){
  const host=app.querySelector('.dap-thumbs');host.replaceChildren();
  deck.slides.forEach((s,i)=>{
   const b=button('',()=>{index=i;render();storage();});b.dataset.layout=s.layout;b.setAttribute('aria-current',i===index?'page':'false');b.setAttribute('aria-label','Slide '+(i+1)+': '+(s.title||'Untitled'));
   const number=el('small',String(i+1)),label=el('span',(s.section?'['+s.section+'] ':'')+(s.title||'Untitled slide'));b.append(number,label);host.append(b);
  });
 }
 function render(){
  const s=resolved(active());
  if(title.value!==s.title)title.value=s.title;
  if(text.value!==s.body)text.value=s.body;
  action.value=s.actionCode||'';
  layout.value=s.layout;
  canvas.dataset.slideLayout=s.layout;
  const e=$('slidePreviewEvidence'),a=$('slidePreviewAction');
  e.textContent=s.evidence||'';e.hidden=!s.evidence;
  a.textContent=s.action||'';a.hidden=!s.action;
  $('dapActionLabel').hidden=!s.audit;app.querySelector('.dap-audit-group').hidden=!s.audit;
  $('dapSlideKicker').textContent=s.audit?'AVIGHNA · BUSINESS INTELLIGENCE':layouts[s.layout];
  for(const b of app.querySelectorAll('[data-ppt-layout]'))b.setAttribute('aria-pressed',String(b.dataset.pptLayout===s.layout));
  thumbnails();retitle();styleSlide();toolbar();
 }
 function changed(source){
  const s=active();
  s.title=nodeText(source===title?title.value:s.title,100);
  s.body=nodeText(source===text?text.value:s.body,1400);
  if(source===layout)s.layout=safeLayout(layout.value);
  if(s.audit){
   if(source===action)s.actionCode=action.value;
   window.DaAuditState.set(s);
   try{localStorage.setItem('avighna-analyst-slide-template-v1',s.layout);}catch{}
  }
  if(source===title||source===text){
   if(source===title)updateThumb();
  }else render();
  if(storage())status('Draft saved in this game.');
 }
 function add(dupe=false){
  if(deck.slides.length>=20)return;
  const value=dupe?safeSlide(resolved(active()),false):makeSlide();
  deck.slides.splice(index+1,0,value);index++;render();storage();revealSlide();title.focus({preventScroll:true});
 }
 function move(delta){
  const target=index+delta;if(target<0||target>=deck.slides.length||active().audit||deck.slides[target].audit)return;
  [deck.slides[index],deck.slides[target]]=[deck.slides[target],deck.slides[index]];
  index=target;render();storage();
 }
 function openAudit(){
  storage();session='audit';deck=drafts.audit?.deck||initial();const pos=deck.slides.findIndex(s=>s.audit);
  if(pos<0){deck.slides=[auditNative(),...deck.slides.slice(0,19)];index=0;}
  else{index=pos;const old=deck.slides[pos],fresh=auditNative();deck.slides[pos]={...old,audit:true,title:fresh.title,body:fresh.body,actionCode:fresh.actionCode,layout:old.layout};}
  resetHistory();render();storage();
 }
 function snapshotDeck(){return safeDeck({slideSize:deck.slideSize,title:deck.title,slides:deck.slides.map(resolved)});}
 function currentDisplayName(){return curFile()?.name||deck.title;}
 const slug=s=>String(s||'').trim().replace(/\.pptx$/i,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().slice(0,85);
 function uniqueName(title,folder){
  let name=slug(title)||'Presentation',copyNumber=2;
  const base=name;
  while(fileList.some(f=>!f.trashed&&f.folder===folder&&f.name.toLowerCase()===name.toLowerCase()))name=base+' ('+(copyNumber++)+')';
  return name;
 }
 function write(folder,name){
  const base=slug(name);if(!base){$('dapSaveError').textContent='Enter a presentation name.';return false;}
  const prior=fileList.find(f=>!f.trashed&&f.folder===folder&&f.name.toLowerCase()===base.toLowerCase());
  if(prior&&prior.id!==session&&!confirm('Replace '+prior.name+'.pptx in '+folder+'?'))return false;
  const oldFiles=fileList,oldSession=session,oldDeck=deck;
  // Save an immutable copy. The audit worksheet retains its authored mission content.
  const snapshot=snapshotDeck();snapshot.title=base;
  const fresh={id:prior?.id||id(),name:base,folder,deck:snapshot,updated:Date.now()};
  if(session==='audit')drafts.audit={deck:copy(deck),i:index};
  fileList=[...fileList.filter(f=>f.id!==fresh.id),fresh];
  session=fresh.id;deck=copy(snapshot);resetHistory();
  if(!storage()){fileList=oldFiles;session=oldSession;deck=oldDeck;$('dapSaveError').textContent='Could not save. You can explicitly download a copy.';return false;}
  filesUI();render();status('Saved '+base+'.pptx in '+folder+'.');return true;
 }
 function startSave(){form.hidden=false;$('dapFolder').value=curFile()?.folder||'Documents';$('dapFilename').value=currentDisplayName()+'.pptx';$('dapSaveError').textContent='';$('dapFilename').focus();$('dapFilename').select();}
 function save(){
  const f=curFile();
  if(!f){openFileMenu();startSave();return;}
  if(write(f.folder,f.name)&&dialog.open)dialog.close();
 }
 function openFileMenu(){form.hidden=true;filesUI();if(!dialog.open)dialog.showModal();}
 function openSaved(file){
  storage();session=file.id;deck=drafts[session]?.deck||safeDeck(file.deck);
  index=Math.min(Math.max(0,drafts[session]?.i||0),deck.slides.length-1);
  if(dialog.open)dialog.close();
  if(app.hidden)document.querySelector('[data-launch="slides"]').click();
  resetHistory();render();storage();
 }
 function fileButton(file,sub=false){
  const b=button('',()=>openSaved(file));b.className='da-ppt-file';b.dataset.fileName=file.name+'.pptx';b.dataset.folder=file.folder;
  const icon=el('i','P');icon.className='dap-file-icon';icon.setAttribute('aria-hidden','true');
  b.append(icon,el('span',b.dataset.fileName));if(sub)b.append(el('small',file.folder));
  window.AVFileShelf.source(b,'presentations',{id:file.id,name:b.dataset.fileName});return b;
 }
 function filesUI(){
  const all=fileList.filter(f=>!f.trashed), desk=$('dapDesktop'), exp=$('dapExplorer'), rec=$('dapRecent');
  desk.replaceChildren(...all.filter(f=>f.folder==='Desktop').map(f=>window.AVFileShelf.wrap(fileButton(f))));desk.hidden=!desk.children.length;
  exp.replaceChildren(...all.map(f=>fileButton(f,true)));
  rec.replaceChildren(...all.slice().sort((a,b)=>b.updated-a.updated).map(f=>fileButton(f,true)));if(!rec.children.length)rec.append(el('p','No saved presentations in this game.'));
 }
 function showSlide(){
  const s=resolved(deck.slides[showing]), area=$('dapShowSlide');
  area.className='slide-preview';area.dataset.slideLayout=s.layout;area.style.background=s.background||'#fff';const a=el('h2',s.title),b=el('p',s.body);applyStyle(a,s.titleStyle,.8);applyStyle(b,s.bodyStyle,.8);area.replaceChildren(a,...(s.evidence?[el('p',s.evidence)]:[]),b,...(s.action?[el('p',s.action)]:[]),...s.shapes.map(o=>shapeElement(o,false)));refMotion(area,s);refAnim(a,s,'title');refAnim(b,s,'body');const foot=node('div',[s.footer,s.showDate?new Date().toLocaleDateString():'',s.showNumber?String(showing+1):''].filter(Boolean).join(' · '));foot.className='dap-slide-footer';area.append(foot);refAutoPlay(showing);
  $('dapShowCount').value='Slide '+(showing+1)+' of '+deck.slides.length;
  $('dapShowPrev').disabled=!deck.slides.slice(0,showing).some(s=>!s.hidden);$('dapShowNext').disabled=!deck.slides.slice(showing+1).some(s=>!s.hidden);
 }
 function present(n){if(n<0||n>=deck.slides.length)return;showing=n;showSlide();}
 function play(){refStart(false);}
 for(const field of [title,text,action,layout])field.addEventListener('input',()=>changed(field));
 const onTab=name=>{
  for(const b of app.querySelectorAll('[data-ppt-tab]'))b.setAttribute('aria-pressed',String(b.dataset.pptTab===name));
  for(const p of app.querySelectorAll('[data-ppt-pane]'))p.hidden=p.dataset.pptPane!==name;
 };
 for(const b of app.querySelectorAll('[data-ppt-tab]'))b.onclick=()=>onTab(b.dataset.pptTab);
 for(const b of app.querySelectorAll('[data-ppt-layout]'))b.onclick=()=>{layout.value=b.dataset.pptLayout;changed(layout);};
 $('dapAdd').onclick=$('dapInsert').onclick=()=>add();
 $('dapDuplicate').onclick=()=>add(true);
 $('dapDelete').onclick=()=>{if(deck.slides.length===1||active().audit)return;if(confirm('Delete this slide from the current presentation?')){deck.slides.splice(index,1);index=Math.min(index,deck.slides.length-1);render();storage();}};
 $('dapMoveUp').onclick=()=>move(-1);$('dapMoveDown').onclick=()=>move(1);
 $('dapAudit').onclick=openAudit;
 $('workspaceSlide').onclick=()=>{document.querySelector('[data-launch="slides"]').click();openAudit();};
 $('dapFile').onclick=openFileMenu;$('dapFileClose').onclick=()=>dialog.close();
 $('dapSave').onclick=$('dapFileSave').onclick=save;$('dapSaveAs').onclick=startSave;
 form.onsubmit=e=>{e.preventDefault();if(write($('dapFolder').value,$('dapFilename').value))dialog.close();};
 $('dapNewDeck').onclick=()=>{storage();session='draft-'+id();deck={title:'Presentation1',slides:[makeSlide()]};index=0;resetHistory();dialog.close();render();storage();};
 $('slideExport').onclick=()=>{
  if(!window.AvighnaPptx){status('PowerPoint export is unavailable. Your in-game file is unchanged.');return;}
  window.AvighnaPptx.download(snapshotDeck(),currentDisplayName());
 };
 $('dapPlay').onclick=$('dapFooterPlay').onclick=play;
 $('dapShowPrev').onclick=()=>refNavigate(-1);
 $('dapShowNext').onclick=()=>refNavigate(1);
 $('dapShowClose').onclick=()=>$('dapShow').close();
 $('dapZoom').onclick=()=>setZoom(100);
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&!app.hidden&&!$('desk').hidden&&!document.querySelector('dialog[open]')){e.preventDefault();if(e.shiftKey){openFileMenu();startSave();}else save();}});
 for(const d of [dialog,$('dapShow')])d.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
 new MutationObserver(()=>{if(!app.hidden)render();}).observe(app,{attributes:true,attributeFilter:['hidden']});
 window.AVFileShelf.register('presentations',{list:()=>fileList.map(f=>({...f,name:f.name+'.pptx'})),purge(){
  const prior={fileList,drafts,session,deck,index}, removed=new Set(fileList.filter(f=>f.trashed).map(f=>f.id));
  fileList=fileList.filter(f=>!removed.has(f.id));drafts=Object.fromEntries(Object.entries(drafts).filter(([k])=>!removed.has(k)));
  if(removed.has(session)){session='audit';deck=drafts.audit?.deck||initial();index=0;}
  if(!storage()){({fileList,drafts,session,deck,index}=prior);return false;}filesUI();render();return true;
 },change(fileId,trashed){
  const f=fileList.find(x=>x.id===fileId);if(!f||(!trashed&&fileList.some(g=>g.id!==fileId&&!g.trashed&&g.folder===f.folder&&g.name.toLowerCase()===f.name.toLowerCase())))return false;
  const old=fileList;fileList=fileList.map(x=>x.id===fileId?{...x,trashed}:x);if(!storage()){fileList=old;return false;}filesUI();return true;
 }});
 initRibbon();filesUI();render();
 return {refreshEvidence(){if(active().audit)render();},auditSnapshot,
  mailFiles:()=>fileList.filter(f=>!f.trashed).map(f=>({kind:'pptx',id:f.id,name:f.name+'.pptx',folder:f.folder,deck:f.deck})),
  mailSave(a){if(a?.kind!=='pptx'||!Array.isArray(a.deck?.slides)||!a.deck.slides.length)return null;
   const name=uniqueName(a.name,'Downloads'), old=fileList;fileList=[...fileList,{id:id(),name,folder:'Downloads',deck:safeDeck(a.deck),updated:Date.now()}];
   if(!storage()){fileList=old;return null;}filesUI();return name+'.pptx';
  }
 };
})();
