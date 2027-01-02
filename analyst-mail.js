/* Fictional AVIGHNA mail only; no public communication, host picker or real account. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id), panel=$('app-mail');
 if(!panel)return;
 const key='avighna-da-mail-v1', compose=$('officeCompose'), form=$('simMailForm'), to=$('reviewTo'), subject=$('simMailSubject'), body=$('reviewBody'), message=$('reviewStatus');
 const folders=['Desktop','Documents','Downloads','Work files'];
 const clone=v=>JSON.parse(JSON.stringify(v));
 const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 const button=(title,action)=>{const e=node('button',title);e.type='button';e.onclick=action;return e;};
 const display=(text,id='simMailFeedback')=>{$(id).textContent=text;};
 const welcome={kind:'txt',name:'Analyst Welcome.txt',body:'AVIGHNA · People Operations\n\nWelcome to the Analyst team. Open your Work Dashboard for the current assignment. Ask Vikram for guidance and send your audit to him for review. Keep the original sales ledger unchanged.\n\nThis is a fictional training document.'};
 const starter={kind:'xlsx',name:'Ledger Practice.xlsx',workbook:{names:['Practice'],meta:[{}],cells:[{A1:'Order ID',B1:'Region',C1:'Order total',A2:'1001',B2:'South',C2:'430',A3:'1002',B3:'West',C3:'240',A4:'1002',B4:'West',C4:'240',A5:'1003',B5:'North',C5:'370',A7:'Gross ledger total',B7:'=SUM(C2:C5)'}]}};
 let folder='inbox', draft=null, sent=[], seen=new Set(), order=[], markOldRead=false, active=null, staging=null, pickFolder='Desktop', chosen=new Set(), picker=null, viewer=null;
 try{const data=JSON.parse(localStorage.getItem(key));if(Array.isArray(data?.sent))sent=data.sent.slice(-20);if(data?.draft&&Array.isArray(data.draft.attachments))draft=data.draft;
   if(Array.isArray(data?.order))order=data.order;
   // Mail saved before read state existed counts as already read.
   if(Array.isArray(data?.read))seen=new Set(data.read);else markOldRead=!!data;}catch{}
 if(!draft&&(to.value||body.value||$('attachSlide').checked))draft={kind:'audit',to:to.value,subject:'Ledger audit handoff',body:body.value,attachments:[]};
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify({draft,sent,order,read:[...seen]}));return true;}catch{display('Mail storage is full. This change is not saved after reload.');return false;}};
 const workplaceMode=new URLSearchParams(location.search).has('workplace');
 const self='self', ownOption=node('option','Me · My inbox');
 ownOption.value=self;to.append(ownOption);
 const conference='conference', conferenceOption=node('option','Conference room · conf@avighna.com');conferenceOption.value=conference;to.append(conferenceOption);
 const roster=new Map([...to.options].filter(v=>v.value).map(v=>[v.value,v.textContent]));
 const available=()=>!workplaceMode&&compose.dataset.handoffAvailable==='true';
 const typeName={txt:'Text document',xlsx:'Spreadsheet',docx:'Document',pptx:'Presentation',csv:'CSV file',sql:'SQL source',slide:'Audit slide preview'};
 function auditSlide(){
   if(window.AvighnaAnalystSlides)return window.AvighnaAnalystSlides.auditSnapshot();
   const name=$('slideTitle').value.trim();if(!name)return null;
   return {kind:'slide',id:'audit-slide',folder:'Work files',name:name+'.slide',title:name,body:$('slideNotes').value,evidence:$('slidePreviewEvidence').textContent,action:$('slideAction').selectedOptions[0]?.textContent||'',actionCode:$('slideAction').value};
 }
 if(draft?.kind==='audit'&&$('attachSlide').checked&&!draft.attachments.some(a=>a.kind==='slide')){
  const slide=auditSlide();if(slide)draft.attachments.push(slide);
 }
 function files(){
   return [...(window.AvighnaAnalystNotes?.mailFiles()||[]),...(window.AvighnaWorkbook?.mailFiles()||[]),...(window.AvighnaAnalystWord?.mailFiles()||[]),...(window.AvighnaAnalystSlides?.mailFiles()||[]),...(window.AvighnaAnalystCsv?.mailFiles()||[]),...(window.AvighnaAnalystCode?.mailFiles()||[])].filter(Boolean);
 }
 // "What should happen next?" belongs to the audit handoff only; ordinary mail never requires it.
 const nextStep=$('simMailNext'), reviewHost=$('simMailReview');
 for(const item of window.AvighnaAuditReview?.options||[]){
   const label=node('label'),radio=node('input');radio.type='radio';radio.name='auditNext';radio.value=item.id;radio.required=true;
   radio.onchange=()=>{closeReview();currentRecord();persist();};
   label.append(radio,node('span',item.label));nextStep.append(label);
 }
 function syncNextStep(){
   const audit=draft?.kind==='audit';nextStep.hidden=nextStep.disabled=!audit;
   for(const radio of nextStep.querySelectorAll('input'))radio.checked=audit&&radio.value===draft.choice;
 }
 function closeReview(){reviewHost.replaceChildren();}
 function sendAudit(extra){
   window.AvighnaAuditMessage={subject:draft.subject,attachments:draft.attachments.map(f=>f.name),choice:draft.choice,...extra};
   try{$('sendReview').click();}finally{delete window.AvighnaAuditMessage;}
 }
 // Shown only after the checks pass, so the model email is never a shortcut past them.
 function selfReview(expected){
   const audit=window.AvighnaAuditReview, assessment=audit.assess(draft.body,expected), ticked=new Set();
   const box=window.AvighnaNoteReview.panel({assessment,model:audit.model(expected),ticked,
     onRevise:()=>{closeReview();body.focus();},
     onFinish:()=>{if(!draft)return;closeReview();sendAudit({ticked:assessment.items.map(item=>item.label).filter(label=>ticked.has(label))});}});
   reviewHost.replaceChildren(box,node('p','Finish self-review sends your email to Vikram.'));
   box.focus({preventScroll:true});box.scrollIntoView({block:'start'});
 }
 function currentRecord(){
   if(!draft)return;
   draft.to=to.value;draft.subject=subject.value;draft.body=body.value;
   draft.choice=nextStep.querySelector('input:checked')?.value||'';
   $('attachSlide').checked=draft.attachments.some(file=>file.kind==='slide');
 }
 const myMessages=()=>sent.filter(record=>record?.to===self).slice().reverse();
 window.AvighnaConferenceMailSource=()=>sent.filter(record=>record?.to===conference).slice().reverse().map(record=>({
   id:record.id,subject:record.subject,body:record.body,sender:'You',assignment:record.assignment||'',
   attachments:(Array.isArray(record.attachments)?record.attachments:[]).filter(file=>file?.kind==='pptx'&&Array.isArray(file.deck?.slides)).map(file=>({
     id:file.id,name:file.name,kind:'pptx',folder:file.folder,deck:{slideSize:file.deck.slideSize,slides:clone(file.deck.slides)}
   }))
 }));
 function fetchInbox(){
   if(workplaceMode)return [...myMessages().map(record=>({...record,sender:'You',recipient:'player'})),...(window.AvighnaWorkday?.mail()||[]).filter(m=>m.recipient==='player')];
   const rows=[...$('officeInbox').children].filter(row=>row.dataset.mailSender&&!row.dataset.mailSender.startsWith('You'));
   const list=rows.map((row,index)=>{
     const sender=row.dataset.mailSender, title=row.dataset.mailSubject;
     return {id:'office-'+index,sender,subject:title,body:row.querySelector('p')?.textContent||'',attachments:title==='Your first shift'?[starter]:[]};
   });
   list.unshift({id:'hr',sender:'People Operations · HR',subject:'Welcome to the Analytics team',body:'Keep this welcome note in Downloads on your virtual workstation. It explains who to ask when you need help.',attachments:[welcome]});
   return [...myMessages().map(record=>({...record,sender:'You'})),...(window.AvighnaWorkday?.mail()||[]),...list];
 }
 const isReply=m=>m.sender.startsWith('Vikram')&&(m.subject==='Revision requested'||m.subject==='Audit approved');
 const hash=text=>{let h=5381;for(const c of text)h=(h*33+c.charCodeAt(0))>>>0;return h.toString(36);};
 // Oldest first. Review threads are listed newest first by the office, so their groups are turned round.
 function chronological(){
   const all=fetchInbox(), own=all.filter(m=>m.sender==='You').reverse(), office=all.filter(m=>m.sender!=='You');
   const start=office.findIndex(isReply);
   if(start>=0){
     let end=start;const groups=[];
     while(end<office.length&&(isReply(office[end])||office[end].subject==='Decision for the monthly report')){
       if(isReply(office[end]))groups.push([office[end]]);else groups.at(-1).push(office[end]);end++;
     }
     office.splice(start,end-start,...groups.reverse().flat());
   }
   const copies=new Map();
   return [...office.map(m=>{
     if(m.id==='hr')return {...m,key:'hr'};
     const base=(m.taskId?m.id+'|':'')+m.sender+'|'+m.subject+'|'+m.body, n=(copies.get(base)||0)+1;copies.set(base,n);
     return {...m,key:hash(base)+'#'+n};
   }),...own.map(m=>({...m,key:'self:'+m.id}))];
 }
 function updateUnread(entries){
   const count=entries.filter(m=>!seen.has(m.key)).length;
   if(workplaceMode){const notice=$('workplaceMailNotice');if(notice){notice.hidden=count===0;notice.textContent=count===1?'You got one email.':count>1?'You got '+count+' emails.':'';}}
   const inbox=panel.querySelector('[data-mail-folder="inbox"]');inbox.textContent='Inbox';
   if(count){const tag=node('span',count+' unread');tag.className='sim-mail-count';inbox.append(' ',tag);}
   const icon=document.querySelector('[data-launch="mail"]');if(!icon)return;
   let badge=icon.querySelector('.da-mail-badge');
   if(!badge){badge=node('span');badge.className='da-mail-badge';icon.insertBefore(badge,icon.lastElementChild);}
   badge.hidden=!count;badge.replaceChildren(String(count));
   const spoken=node('span',' unread');spoken.className='sim-mail-sr';badge.append(spoken);
 }
 // Records arrival order so the newest message is first, and returns the inbox in that order.
 function inboxEntries(){
   if(workplaceMode&&!window.AvighnaWorkday)return [];
   const entries=chronological(), present=new Set(entries.map(m=>m.key)), before=JSON.stringify([order,[...seen]]);
   order=order.filter(k=>present.has(k));seen=new Set([...seen].filter(k=>present.has(k)));
   for(const m of entries)if(!order.includes(m.key)){order.push(m.key);if(markOldRead)seen.add(m.key);}
   markOldRead=false;
   if(before!==JSON.stringify([order,[...seen]]))persist();
   updateUnread(entries);
   return entries.sort((a,b)=>order.indexOf(b.key)-order.indexOf(a.key));
 }
 const latestReply=()=>inboxEntries().find(isReply);
 const changed=()=>document.dispatchEvent(new Event('avighna:mail-read'));
 function clearReader(){active=null;const e=$('simMailRead');e.hidden=true;e.replaceChildren();}
 function renderList(){
   const list=$('simMailList');list.replaceChildren();$('simMailFolder').textContent={inbox:'Inbox',sent:'Sent',drafts:'Drafts'}[folder];
   for(const b of panel.querySelectorAll('[data-mail-folder]'))b.setAttribute('aria-current',b.dataset.mailFolder===folder?'page':'false');
   const inbox=inboxEntries(), entries=folder==='inbox'?inbox:folder==='sent'?[...sent].reverse():draft?[draft]:[];
   if(!entries.length){list.append(node('p',folder==='sent'?'No sent messages.':'No draft messages.'));return;}
   for(const entry of entries){
     const row=button('',()=>folder==='drafts'?openComposer(draft.kind):read(entry));
     row.className='sim-mail-row';
     const unread=folder==='inbox'&&!seen.has(entry.key);
     if(unread)row.classList.add('sim-mail-unread');
     if(entry.key)row.dataset.mailKey=entry.key;
     const from=node('strong',folder==='inbox'?entry.sender:roster.get(entry.to)||'No recipient');
     const title=node('span',entry.subject||'(No subject)');title.className='sim-mail-row-title';
     if(unread){const tag=node('span','Unread');tag.className='sim-mail-new';title.prepend(tag,' ');}
     const preview=node('small',entry.body?.split('\n').join(' ').slice(0,94)||'');
     const paper=node('span',entry.attachments?.length?'📎':'');paper.setAttribute('aria-hidden','true');
     row.append(from,title,preview,paper);list.append(row);
   }
 }
 function showFolder(next){folder=next;clearReader();renderList();window.AvighnaCheckpoint?.overlay({mailFolder:next,mailItem:null});}
 function attachmentPreview(a){
   if(!viewer){viewer=node('dialog');viewer.className='sim-mail-picker sim-mail-preview';viewer.setAttribute('aria-label','Attachment preview');panel.append(viewer);}
   viewer.replaceChildren(node('h2',a.name),button('Close attachment',()=>viewer.close()),button('Download to virtual Downloads',()=>{saveIncoming(a);viewStatus.textContent=$('simMailFeedback').textContent;}));
   const viewStatus=node('p');viewStatus.setAttribute('role','status');viewer.append(viewStatus);
   if(a.kind==='txt'||a.kind==='csv'||a.kind==='sql')viewer.append(node('pre',a.body));
   else if(a.kind==='docx')viewer.append(node('pre',a.plain||'This document has no plain-text preview. Save it to open it in Documents.'));
   else if(a.kind==='pptx'){const first=a.deck?.slides?.[0];viewer.append(node('p',(a.deck?.slides?.length||0)+' slides. Save to Downloads to open in Slides.'));if(first)viewer.append(node('h3',first.title),node('p',first.body));}
   else if(a.kind==='slide'){const article=node('article');article.append(node('h3',a.title),node('p',a.evidence),node('p',a.action),node('p',a.body));viewer.append(article);}
   else if(a.kind==='xlsx'){
     const sheet=a.workbook?.cells?.[0];
     if(!sheet){viewer.append(node('p','This workbook could not be previewed.'));viewer.showModal();return;}
     viewer.append(node('p','Preview: first worksheet. Save to Downloads to open in Sheets.'));
     const table=node('table'),tbody=node('tbody');table.append(tbody);
     for(let row=1;row<=8;row++){
       const values=[...'ABCD'].map(c=>sheet[c+row]||'');if(!values.some(Boolean))continue;
       const tr=node('tr');for(const value of values)tr.append(node('td',value));tbody.append(tr);
     }
     viewer.append(table);
   } else viewer.append(node('p','No local app can preview this attachment format.'));
   viewer.showModal();
 }
 function saveIncoming(a){
   const name=a.kind==='txt'?window.AvighnaAnalystNotes?.mailSave(a):a.kind==='xlsx'?window.AvighnaWorkbook?.mailSave(a):a.kind==='docx'?window.AvighnaAnalystWord?.mailSave(a):a.kind==='pptx'?window.AvighnaAnalystSlides?.mailSave(a):a.kind==='csv'?window.AvighnaAnalystCsv?.mailSave(a):a.kind==='sql'?window.AvighnaAnalystCode?.mailSave(a):null;
   display(name?'Saved '+name+' in File Explorer → Downloads.':a.kind==='txt'||a.kind==='xlsx'||a.kind==='docx'||a.kind==='pptx'||a.kind==='csv'||a.kind==='sql'?'Could not save the attachment to your virtual Downloads.':'This format has no Downloads adapter. You can preview it in Mail.');
 }
 function read(entry){
   active=entry;window.AvighnaCheckpoint?.overlay({mailFolder:folder,mailItem:entry.key||entry.id});const e=$('simMailRead');e.hidden=false;e.replaceChildren();
   if(folder==='inbox'&&entry.key&&!seen.has(entry.key)){seen.add(entry.key);persist();renderList();changed();}
   const back=button('← Back to '+(folder==='sent'?'Sent':'Inbox'),()=>{
     clearReader();window.AvighnaCheckpoint?.overlay({mailItem:null});[...$('simMailList').children].find(row=>row.dataset.mailKey===entry.key)?.focus();
   });
   e.append(back,node('h3',entry.subject||'(No subject)'),node('strong',folder==='sent'?'To: '+(roster.get(entry.to)||'Colleague'):'From: '+entry.sender));
   if(folder==='inbox')e.append(node('p','To: '+(entry.recipient==='player'?'You · Junior Data Analyst'+(entry.address?' <'+entry.address+'>':''):'You')));
   e.append(node('p',entry.body||''));
   if(entry.taskId){const status=node('p');status.setAttribute('role','status');e.append(button('Open assignment',()=>{try{status.textContent=window.AvighnaWorkday?.open(entry.taskId)?'':'This assignment is not available yet.';}catch(error){status.textContent='Could not open assignment: '+error.message;console.error(error);}}),status);}
   if(entry.subject==='Your first shift'&&available())e.append(button('Write audit handoff',()=>openComposer('audit')));
   for(const file of entry.attachments||[]){
     const row=node('div');row.className='sim-mail-read-file';row.append(button(file.name,()=>attachmentPreview(file)),button('Open attachment',()=>attachmentPreview(file)));
     if(file.kind==='xlsx'||file.kind==='txt'||file.kind==='docx'||file.kind==='pptx'||file.kind==='csv'||file.kind==='sql')row.append(button('Download to virtual Downloads',()=>saveIncoming(file)));
     e.append(row);
   }
   back.focus();
 }
 function mountChips(){
   const host=$('simMailChips');host.replaceChildren();
   draft?.attachments.forEach((file,i)=>{
     const chip=node('span',file.name);chip.title=file.name;
     const remove=button('×',()=>{draft.attachments.splice(i,1);currentRecord();persist();mountChips();});
     remove.setAttribute('aria-label','Remove '+file.name);chip.append(remove);host.append(chip);
   });
 }
 function openComposer(kind){
   if(draft&&draft.kind!==kind&&compose.hidden===false)currentRecord();
   if(kind==='audit'&&available()&&latestReply()?.subject==='Revision requested'){
     const last=sent.filter(record=>record?.kind==='audit').at(-1), empty=!draft||!draft.body&&!draft.choice&&!draft.attachments.length;
     if(last&&empty)draft={kind,to:'senior',subject:last.subject,body:last.body,choice:last.choice||'',attachments:clone(last.attachments||[])};
   }
   if(!draft){
     const legacy=kind==='audit'?window.DaAuditState?.get():null;
     const carried=legacy?.body?.trim()||'';
     const recommendation=carried&&legacy.actionCode==='verify'?'\n\nI recommend verifying the repeated order IDs against the original transactions before correcting the report.':'';
     draft={kind,to:kind==='audit'?'senior':'',subject:kind==='audit'?'Ledger audit handoff':'',body:carried+recommendation,attachments:[]};
   }
   if(draft.kind!==kind){
     if((draft.to||draft.body||draft.attachments.length)&&!confirm('Switch this draft to '+(kind==='audit'?'audit handoff':'ordinary office mail')+'? The text and attachments will be kept.'))return;
     draft.kind=kind;if(kind==='audit'){draft.to='senior';if(!draft.subject)draft.subject='Ledger audit handoff';}
   }
   if(draft.kind==='audit'&&!available()){
     draft.kind='message';display('The Day 1 audit is not open. This message will be ordinary in-game mail.');
   }
   ownOption.hidden=draft.kind==='audit';ownOption.disabled=ownOption.hidden;conferenceOption.hidden=conferenceOption.disabled=ownOption.hidden;
   closeReview();syncNextStep();
   compose.hidden=false;window.AvighnaCheckpoint?.overlay({compose:true});to.value=draft.to||'';subject.value=draft.subject||'';body.value=draft.body||'';
   $('simMailComposeTitle').textContent=draft.kind==='audit'?'Audit handoff':'New message';
   $('simMailAuditHint').hidden=draft.kind!=='audit';$('simMailSend').textContent=draft.kind==='audit'?'Send for review':'Send';
   message.textContent='';currentRecord();mountChips();persist();(to.value?subject:to).focus();
 }
 function closeComposer(){closeReview();currentRecord();persist();compose.hidden=true;if(!panel.hidden)window.AvighnaCheckpoint?.overlay({compose:false});if(folder==='drafts')renderList();}
 function clearComposer(){
   draft=null;to.value='';subject.value='';body.value='';$('attachSlide').checked=false;
   closeReview();syncNextStep();
   for(const el of [to,body,$('attachSlide')])el.dispatchEvent(new Event('input',{bubbles:true}));
   $('attachSlide').dispatchEvent(new Event('change',{bubbles:true}));
   compose.hidden=true;if(!panel.hidden)window.AvighnaCheckpoint?.overlay({compose:false});persist();mountChips();
 }
 function complete(){
   const ctx=window.AvighnaWorkplace?.context();const record={...clone(draft),id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36),assignment:draft.to===conference&&ctx?.conference?ctx.shiftId:''};
   sent=[...sent,record].slice(-20);clearComposer();
   if(record.kind==='audit'&&showReply())return;
   showFolder(record.to===self?'inbox':'sent');
   display(record.to===conference?'Delivered to conf@avighna.com. Open the conference room computer for an optional presentation.':record.to===self?'Message delivered to My inbox inside the simulator.':'Message sent inside the simulator.');
 }
 function openReply(){
   const reply=latestReply();if(!reply)return;
   document.dispatchEvent(new CustomEvent('avighna:open-coached-app',{detail:'mail'}));
   showFolder('inbox');display('');read(reply);
 }
 function showReply(){
   const reply=latestReply();if(!reply)return false;
   // A repeated revision can carry identical text, so mark the newest reply unread and move it to the top.
   seen.delete(reply.key);order=[...order.filter(k=>k!==reply.key),reply.key];persist();
   showFolder('inbox');changed();
   const open=button('Open his message',openReply);
   $('simMailFeedback').replaceChildren('Vikram replied. ',open);open.focus();
   return true;
 }
 function pickerUI(){
   picker.replaceChildren();
   const heading=node('div');heading.className='sim-mail-picker-head';
   heading.append(node('h2','Choose a virtual file'),button('Cancel',()=>picker.close()));picker.append(heading);
   const place=node('div');place.className='sim-mail-picker-content';
   const nav=node('div');nav.className='sim-mail-picker-nav';
   for(const dir of folders){const b=button(dir,()=>{pickFolder=dir;pickerUI();});b.setAttribute('aria-current',dir===pickFolder?'page':'false');nav.append(b);}
   const content=node('div');content.append(node('h3',pickFolder));
   const visible=staging.filter(a=>a.folder===pickFolder);if(!visible.length)content.append(node('p','No saved files in this folder.'));
   for(const a of visible){
     const row=node('label'), c=node('input');c.type='checkbox';c.checked=chosen.has(a.id);c.onchange=()=>{if(c.checked)chosen.add(a.id);else chosen.delete(a.id);};
     row.append(c,node('strong',a.name),node('small',typeName[a.kind]||'Document'));content.append(row);
   }
   place.append(nav,content);picker.append(place);
   const footer=node('div');footer.className='sim-mail-picker-footer';
   footer.append(node('span','Virtual workstation files only.'),button('Attach selected',()=>{
     const picked=staging.filter(a=>chosen.has(a.id));
     if(draft.attachments.length+picked.length>6){display('Attach up to six files per message.','simMailPickerStatus');return;}
     const candidate=[...draft.attachments,...picked.map(clone)];
     if(JSON.stringify(candidate).length>450000){display('Those snapshots are too large. Try fewer or smaller files.','simMailPickerStatus');return;}
     draft.attachments=candidate;currentRecord();mountChips();persist();picker.close();
   }));picker.append(footer);
   const status=node('p');status.id='simMailPickerStatus';status.setAttribute('role','status');picker.append(status);
 }
 const hint=$('simMailAuditHint'), needs=node('ul');
 for(const [,text] of window.AvighnaAuditReview?.requirements||[])needs.append(node('li',text));
 hint.replaceChildren(node('span','Vikram checks these. Your wording is not graded: you check it yourself before it is sent. A document note or SQL file is optional.'),needs);
 $('simMailNew').onclick=()=>openComposer('message');
 $('simMailAudit').onclick=()=>openComposer('audit');
 const auditButtons=[$('dashboardAuditEmail'),$('daAuditEmail')].filter(Boolean);
 for(const action of auditButtons)action.onclick=()=>{
   document.querySelector('[data-launch="mail"]').click();
   if(!panel.hidden)openComposer('audit');
 };
 function auditProgress(){
  const progress=window.DaAuditState?.get(), checked=Number.isInteger(progress?.evidence);
  for(const button of auditButtons)button.hidden=!(progress?.open&&checked);
  const view=$('dashboardAuditEvidence');if(!view)return;
  view.hidden=!(progress?.open&&checked||progress?.approved);
  view.textContent=progress?.approved?'Day 1 audit email approved.':checked?'SQL verified '+progress.evidence+' extra rows. Email Vikram the count and choose what should happen next.':'';
 }
 document.addEventListener('avighna:dashboard-open',auditProgress);
 const output=$('output');if(output)new MutationObserver(auditProgress).observe(output,{childList:true,characterData:true,subtree:true});auditProgress();
 $('simMailClose').onclick=closeComposer;
 $('simMailDiscard').onclick=()=>{clearComposer();if(folder==='drafts')renderList();display('Draft discarded. Saved files were not changed.');};
 for(const b of panel.querySelectorAll('[data-mail-folder]'))b.onclick=()=>showFolder(b.dataset.mailFolder);
 for(const el of [to,subject,body])el.addEventListener('input',()=>{closeReview();currentRecord();persist();});
 // Restart clears the unsent audit draft and its chosen step.
 document.addEventListener('avighna:foundation-reset',()=>{if(draft?.kind==='audit'){clearComposer();renderList();}});
 $('simMailPaperclip').onclick=()=>{
   staging=files().filter(file=>!draft.attachments.some(a=>a.id===file.id));
   if(!picker){picker=node('dialog');picker.className='sim-mail-picker';picker.setAttribute('aria-label','Choose a virtual file');panel.append(picker);}
   chosen=new Set();pickFolder=draft.kind==='audit'?'Documents':'Desktop';pickerUI();picker.showModal();
 };
 form.onsubmit=e=>{
   e.preventDefault();if(!draft)return;
   currentRecord();persist();
   if(!roster.has(draft.to)||!draft.subject.trim()||!draft.body.trim()){display('Choose a recipient and enter a subject and message.','reviewStatus');return;}
   if(draft.kind==='message'&&available()&&draft.to==='senior'&&/\b(?:ledger audit|audit|duplicate(?:s|d)?|extra rows|repeated order ids)\b/i.test(draft.subject+' '+draft.body)){
     // It needs a chosen next step, so show the handoff form before anything is sent.
     draft.kind='audit';openComposer('audit');display('This reads like your audit handoff. Choose what should happen next, then send it for review.','reviewStatus');return;
   }
   if(draft.kind==='audit'){
     if(draft.to===self){display('Use Compose to send ordinary mail to your own inbox.','reviewStatus');return;}
     if(!available()){display('The audit handoff is no longer open. Switch to Compose to send regular mail.','reviewStatus');return;}
     const expected=window.DaAuditState?.get()?.evidence;
     if(draft.to==='senior'&&window.AvighnaAuditReview.check({message:draft.body.trim(),expected,choice:draft.choice}).approved){message.textContent='';selfReview(expected);return;}
     sendAudit();return;
   }
   if(draft.to===conference&&!draft.attachments.some(f=>f.kind==='pptx'&&f.deck?.slides?.length)){display('Attach a saved presentation before sending to the conference room.','reviewStatus');return;}
   complete();
 };
 document.addEventListener('avighna:workday-updated',()=>{if(folder==='inbox')renderList();else inboxEntries();});
 document.addEventListener('avighna:audit-mailed',()=>{if(draft?.kind==='audit')complete();});
 document.addEventListener('avighna:mail-updated',()=>{
   $('simMailAudit').hidden=!available();auditProgress();
   if(folder==='inbox')renderList();else inboxEntries();
 });
 window.AvighnaMail={
   resume(last){showFolder(['inbox','sent','drafts'].includes(last.mailFolder)?last.mailFolder:'inbox');const entries=folder==='inbox'?inboxEntries():folder==='sent'?sent:[];const entry=entries.find(m=>(m.key||m.id)===last.mailItem);if(entry)read(entry);if(last.compose&&draft)openComposer(draft.kind);},
   reply(){const m=latestReply();return m?{unread:!seen.has(m.key)}:null;},
   openReply,
   openAudit(){document.dispatchEvent(new CustomEvent('avighna:open-coached-app',{detail:'mail'}));openComposer('audit');}
 };
 $('simMailAudit').hidden=!available();
 new MutationObserver(()=>{if(panel.hidden&&!compose.hidden)closeComposer();}).observe(panel,{attributes:true,attributeFilter:['hidden']});
 // Status sits above the list so it is not pushed off screen.
 $('simMailFolder').after($('simMailFeedback'));
 renderList();
})();
