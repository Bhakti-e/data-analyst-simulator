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
 let folder='inbox', draft=null, sent=[], active=null, staging=null, pickFolder='Desktop', chosen=new Set(), picker=null, viewer=null;
 try{const data=JSON.parse(localStorage.getItem(key));if(Array.isArray(data?.sent))sent=data.sent.slice(-20);if(data?.draft&&Array.isArray(data.draft.attachments))draft=data.draft;}catch{}
 if(!draft&&(to.value||body.value||$('attachSlide').checked))draft={kind:'audit',to:to.value,subject:'Ledger audit handoff',body:body.value,attachments:[]};
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify({draft,sent}));return true;}catch{display('Mail storage is full. This change is not saved after reload.');return false;}};
 const self='self', ownOption=node('option','Me · My inbox');
 ownOption.value=self;to.append(ownOption);
 const roster=new Map([...to.options].filter(v=>v.value).map(v=>[v.value,v.textContent]));
 const available=()=>compose.dataset.handoffAvailable==='true';
 const typeName={txt:'Text document',xlsx:'Excel workbook',docx:'Word document',pptx:'PowerPoint presentation',csv:'CSV file',sql:'SQL source',slide:'Audit slide preview'};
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
 function currentRecord(){
   if(!draft)return;
   draft.to=to.value;draft.subject=subject.value;draft.body=body.value;
   $('attachSlide').checked=draft.attachments.some(file=>file.kind==='slide');
 }
 const myMessages=()=>sent.filter(record=>record?.to===self).slice().reverse();
 window.AvighnaConferenceMailSource=()=>myMessages().map(record=>({
   id:record.id,subject:record.subject,body:record.body,sender:'You',
   attachments:(Array.isArray(record.attachments)?record.attachments:[]).filter(file=>file?.kind==='pptx'&&Array.isArray(file.deck?.slides)).map(file=>({
     id:file.id,name:file.name,kind:'pptx',folder:file.folder,deck:{slides:clone(file.deck.slides)}
   }))
 }));
 function fetchInbox(){
   const rows=[...$('officeInbox').children].filter(row=>row.dataset.mailSender&&!row.dataset.mailSender.startsWith('You'));
   const list=rows.map((row,index)=>{
     const sender=row.dataset.mailSender, title=row.dataset.mailSubject;
     return {id:'office-'+index,sender,subject:title,body:row.querySelector('p')?.textContent||'',attachments:title==='Your first shift'?[starter]:[]};
   });
   list.unshift({id:'hr',sender:'People Operations · HR',subject:'Welcome to the Analytics team',body:'Keep this welcome note in Downloads on your virtual workstation. It explains who to ask when you need help.',attachments:[welcome]});
   return [...myMessages().map(record=>({...record,sender:'You'})),...list];
 }
 function clearReader(){active=null;const e=$('simMailRead');e.hidden=true;e.replaceChildren();}
 function renderList(){
   const list=$('simMailList');list.replaceChildren();$('simMailFolder').textContent={inbox:'Inbox',sent:'Sent',drafts:'Drafts'}[folder];
   for(const b of panel.querySelectorAll('[data-mail-folder]'))b.setAttribute('aria-current',b.dataset.mailFolder===folder?'page':'false');
   const entries=folder==='inbox'?fetchInbox():folder==='sent'?[...sent].reverse():draft?[draft]:[];
   if(!entries.length){list.append(node('p',folder==='sent'?'No sent messages.':'No draft messages.'));return;}
   for(const entry of entries){
     const row=button('',()=>folder==='drafts'?openComposer(draft.kind):read(entry));
     row.className='sim-mail-row';
     const from=node('strong',folder==='inbox'?entry.sender:roster.get(entry.to)||'No recipient');
     const title=node('span',entry.subject||'(No subject)');title.className='sim-mail-row-title';
     const preview=node('small',entry.body?.split('\n').join(' ').slice(0,94)||'');
     const paper=node('span',entry.attachments?.length?'📎':'');paper.setAttribute('aria-hidden','true');
     row.append(from,title,preview,paper);list.append(row);
   }
 }
 function showFolder(next){folder=next;clearReader();renderList();}
 function attachmentPreview(a){
   if(!viewer){viewer=node('dialog');viewer.className='sim-mail-picker sim-mail-preview';viewer.setAttribute('aria-label','Attachment preview');panel.append(viewer);}
   viewer.replaceChildren(node('h2',a.name),button('Close preview',()=>viewer.close()));
   if(a.kind==='txt'||a.kind==='csv'||a.kind==='sql')viewer.append(node('pre',a.body));
   else if(a.kind==='docx')viewer.append(node('pre',a.plain||'This Word attachment has no plain-text preview. Save it to open it in Word.'));
   else if(a.kind==='pptx'){const first=a.deck?.slides?.[0];viewer.append(node('p',(a.deck?.slides?.length||0)+' slides. Save to Downloads to open in PowerPoint.'));if(first)viewer.append(node('h3',first.title),node('p',first.body));}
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
   active=entry;const e=$('simMailRead');e.hidden=false;e.replaceChildren();
   e.append(button('← Back to '+(folder==='sent'?'Sent':'Inbox'),clearReader),node('h3',entry.subject||'(No subject)'),node('strong',folder==='sent'?'To: '+(roster.get(entry.to)||'Colleague'):entry.sender),node('p',entry.body||''));
   if(entry.subject==='Your first shift'&&available())e.append(button('Write audit handoff',()=>openComposer('audit')));
   for(const file of entry.attachments||[]){
     const row=node('div');row.className='sim-mail-read-file';row.append(node('strong',file.name),button('Preview',()=>attachmentPreview(file)));
     if(file.kind==='xlsx'||file.kind==='txt'||file.kind==='docx'||file.kind==='pptx'||file.kind==='csv'||file.kind==='sql')row.append(button('Download to virtual Downloads',()=>saveIncoming(file)));
     e.append(row);
   }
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
   ownOption.hidden=draft.kind==='audit';ownOption.disabled=ownOption.hidden;
   compose.hidden=false;to.value=draft.to||'';subject.value=draft.subject||'';body.value=draft.body||'';
   $('simMailComposeTitle').textContent=draft.kind==='audit'?'Audit handoff':'New message';
   $('simMailAuditHint').hidden=draft.kind!=='audit';$('simMailSend').textContent=draft.kind==='audit'?'Send for review':'Send';
   message.textContent='';currentRecord();mountChips();persist();(to.value?subject:to).focus();
 }
 function closeComposer(){currentRecord();persist();compose.hidden=true;if(folder==='drafts')renderList();}
 function clearComposer(){
   draft=null;to.value='';subject.value='';body.value='';$('attachSlide').checked=false;
   for(const el of [to,body,$('attachSlide')])el.dispatchEvent(new Event('input',{bubbles:true}));
   $('attachSlide').dispatchEvent(new Event('change',{bubbles:true}));
   compose.hidden=true;persist();mountChips();
 }
 function complete(){
   const record={...clone(draft),id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)};
   sent=[...sent,record].slice(-20);clearComposer();showFolder(record.to===self?'inbox':'sent');
   display(record.to===self?'Message delivered to My inbox inside the simulator.':'Message sent inside the simulator.');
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
  view.textContent=progress?.approved?'Day 1 audit email approved.':checked?'SQL verified '+progress.evidence+' extra rows. Email the finding and your recommendation to Vikram.':'';
 }
 document.addEventListener('avighna:dashboard-open',auditProgress);
 const output=$('output');if(output)new MutationObserver(auditProgress).observe(output,{childList:true,characterData:true,subtree:true});auditProgress();
 $('simMailClose').onclick=closeComposer;
 $('simMailDiscard').onclick=()=>{clearComposer();if(folder==='drafts')renderList();display('Draft discarded. Saved files were not changed.');};
 for(const b of panel.querySelectorAll('[data-mail-folder]'))b.onclick=()=>showFolder(b.dataset.mailFolder);
 for(const el of [to,subject,body])el.addEventListener('input',()=>{currentRecord();persist();});
 $('simMailPaperclip').onclick=()=>{
   staging=files().filter(file=>!draft.attachments.some(a=>a.id===file.id));
   if(!picker){picker=node('dialog');picker.className='sim-mail-picker';picker.setAttribute('aria-label','Choose a virtual file');panel.append(picker);}
   chosen=new Set();pickFolder=draft.kind==='audit'?'Documents':'Desktop';pickerUI();picker.showModal();
 };
 form.onsubmit=e=>{
   e.preventDefault();if(!draft)return;
   currentRecord();persist();
   if(!roster.has(draft.to)||!draft.subject.trim()||!draft.body.trim()){display('Choose a recipient and enter a subject and message.','reviewStatus');return;}
   if(draft.kind==='message'&&available()&&draft.to==='senior'&&/\b(?:ledger audit|audit|duplicate(?:s|d)?|extra rows|repeated order ids)\b/i.test(draft.subject+' '+draft.body))draft.kind='audit';
   if(draft.kind==='audit'){
     if(draft.to===self){display('Use Compose to send ordinary mail to your own inbox.','reviewStatus');return;}
     if(!available()){display('The audit handoff is no longer open. Switch to Compose to send regular mail.','reviewStatus');return;}
     window.AvighnaAuditMessage={subject:draft.subject,attachments:draft.attachments.map(f=>f.name)};
     try{$('sendReview').click();}finally{delete window.AvighnaAuditMessage;}return;
   }
   complete();
 };
 document.addEventListener('avighna:audit-mailed',()=>{if(draft?.kind==='audit')complete();});
 document.addEventListener('avighna:mail-updated',()=>{
   $('simMailAudit').hidden=!available();auditProgress();
   if(folder==='inbox')renderList();
 });
 $('simMailAudit').hidden=!available();
 new MutationObserver(()=>{if(panel.hidden&&!compose.hidden)closeComposer();}).observe(panel,{attributes:true,attributeFilter:['hidden']});
 renderList();
})();
