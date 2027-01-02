/* Offline fictional colleagues: no authentication, network, or real accounts. */
(()=>{
const analyst=Boolean(document.getElementById('app-team-chat'));
const root=document.getElementById(analyst?'app-team-chat':'devTeamChat');
if(!root)return;
const general=['general','General','Company-wide desk announcements','People Team','Welcome to AVIGHNA. Use project channels for day-to-day questions and keep side conversations in threads. Use Mail for formal handoffs.'];
const rooms=analyst?[general,
 ['audit','Refund audit','Orders data and the current analysis','Senior Analyst','Before calculating a refund rate, check for duplicate order IDs and reconcile the denominator. What did you find?'],
 ['report','Reporting review','Charts, evidence, and recommendations','Reporting Lead','When you share a finding, include the date range, denominator and one next action.'],
 ['lead','Senior Analyst','Direct message · fictional colleague','Senior Analyst','Tell me what you are working on, what you tried, and where you got stuck.']
]:[general,
 ['sprint','Meridian sprint','AV-101 validation and AV-102 filters','Rohan','Before asking for review, describe the assigned ticket, the behavior you changed, and the evidence you have.'],
 ['qa','Quality assurance','Reproductions and retest requests','Meera','For a bug report, send exact steps, expected and actual behavior, and the request status if relevant. Send the formal snapshot via Mail.'],
 ['lead','Nisha','Direct message · frontend teammate','Nisha','If the status dropdown looks right but results are wrong, use the API Client to separate a UI issue from a backend filter issue.']
];
const hints=analyst?{
 audit:[[/duplicate|dedup|repeat|unique/i,'Count distinct order IDs after investigating duplicate rows. Record both counts so the reviewer can follow your decision.'],[/refund|rate|denominator/i,'Use refunded unique orders divided by eligible unique orders. Label the period and any exclusions.']],
 report:[[/chart|visual|dashboard/i,'Show the comparison with a shared axis and label the aggregation. Add the date range and the sample size.'],[/recommend|action/i,'Tie one action to an observed finding, and say what you would measure afterward.']],
 lead:[[/sql|python|excel/i,'Start with a small sample and compare the result with a manual count. If they disagree, bring the query or formula and one example row.']]
}:{
 sprint:[[/av-101|blank|400|validat/i,'Check that an all-space title is trimmed and rejected with HTTP 400. Confirm it did not create a row.'],[/av-102|filter|resolved/i,'Create an Open ticket, resolve it, and compare the Open and Resolved requests. Then check that the UI sends the selected status.']],
 qa:[[/expected|actual|repro|status/i,'Thanks. Include the method and path for an API issue and the smallest steps that reproduce it. Use Mail to hand off the exact snapshot for regression.']],
 lead:[[/filter|dropdown|resolved/i,'Compare the request with and without the status parameter. If the response is right but the UI is wrong, check the dropdown listener and rendering.'],[/figma|design|button/i,'Keep the submit behavior and existing control ID when applying the design. Test the form in Go Live after the visual change.']]
};
const fallback={general:'For project questions, pick the relevant channel. Start with the ticket or assignment and say what you need from the team.',
 audit:'Share how many rows you checked, which field identifies an order, and the result that surprised you.',
 report:'Put the outcome first, then one supporting number and how you calculated it.',
 sprint:'Can you share the ticket number, what you expected, and the smallest check you ran?',
 qa:'Which test did you run, and what did you see versus what you expected?',
 lead:'What did you try, and what result did you get? One concrete example is enough to start.'};
const key='avighna.'+(analyst?'analyst':'full-stack')+'.team-chat.v1';
let state={next:1,messages:{},replies:{}};
try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved&&Number.isSafeInteger(saved.next)&&saved.next>0&&saved.messages&&saved.replies)state=saved;}catch{}
const store=()=>{try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{return false;}};
let room=rooms[0],thread=null,compactOpen=false;
const drafts=new Map();
root.classList.add('avtc');
root.innerHTML='<div class="avtc-banner"><b>'+ (analyst?'AVIGHNA Teams':'AVIGHNA Team Chat') +'</b><span>Fictional workspace · messages saved on this device</span></div><div class="avtc-shell"><nav class="avtc-channels" aria-label="Team channels"></nav><section class="avtc-convo" aria-label="Conversation"><header><button type="button" data-action="channels">Channels</button><button type="button" data-action="back" hidden>Back to channel</button><div><h2></h2><p class="avtc-topic"></p></div></header><div class="avtc-log" tabindex="0" aria-label="Conversation messages"></div><form class="avtc-compose"><label for="avtc-message">Message</label><div><textarea id="avtc-message" rows="2" maxlength="800" required></textarea><button type="submit">Send</button></div><small role="status"></small></form></section></div>';
const $=s=>root.querySelector(s),nav=$('nav'),log=$('.avtc-log'),box=$('textarea'),status=$('[role=status]'),back=$('[data-action=back]'),channels=$('[data-action=channels]');
const entry=(author,text)=>({id:'m'+state.next++,author,text,time:new Date().toISOString()});
const seed=()=>({id:'intro-'+room[0],author:room[3],text:room[4],time:null});
const announcements=()=>analyst?(window.AvighnaWorkday?.announcements?.()||[]):[];
const list=()=>[...announcements().filter(message=>message.channel===room[0]),...(state.messages[room[0]]??[])];
const threadTarget=()=>[seed(),...list()].find(item=>item.id===thread);
const draftKey=()=>thread??room[0];
function side(){
 nav.replaceChildren();
 for(const r of rooms){
  const button=document.createElement('button');button.type='button';button.textContent=(r[0]==='lead'?'● ':'# ')+r[1];
  if(r===room)button.setAttribute('aria-current','true');
  button.onclick=()=>{room=r;thread=null;compactOpen=false;render();box.focus();};
  nav.append(button);
 }
 root.classList.toggle('avtc-show-channels',compactOpen);
}
function record(item,isParent=false){
 const row=document.createElement('article'), avatar=document.createElement('span'), content=document.createElement('div'), meta=document.createElement('small'), name=document.createElement('strong'), text=document.createElement('p');
 avatar.className='avtc-avatar';avatar.textContent=item.author.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();avatar.setAttribute('aria-hidden','true');
 name.textContent=item.author;
 if(item.time){const when=document.createElement('time');when.dateTime=item.time;when.textContent=new Date(item.time).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});meta.append(when);}else meta.textContent='Earlier';
 text.textContent=item.text;content.append(name,meta,text);
 if(!thread&&!isParent){
  const reply=document.createElement('button'),count=state.replies[item.id]?.length??0;
  reply.type='button';reply.className='avtc-reply';reply.textContent=count?count+(count===1?' reply':' replies'):'Reply in thread';
  reply.onclick=()=>{thread=item.id;render();box.focus();};content.append(reply);
 }
 row.append(avatar,content);return row;
}
function render(){
 if(thread&&!threadTarget())thread=null;
 side();back.hidden=!thread;$('h2').textContent=thread?'Thread · '+room[1]:(room[0]==='lead'?room[1]:'# '+room[1]);$('.avtc-topic').textContent=room[2];
 log.replaceChildren();
 if(thread){log.append(record(threadTarget(),true));const separator=document.createElement('div');separator.className='avtc-divider';separator.textContent='Thread replies';log.append(separator);for(const m of state.replies[thread]??[])log.append(record(m));}
 else for(const m of [seed(),...list()])log.append(record(m));
 $('label').textContent=thread?'Reply to thread':'Message '+room[1];
 box.value=drafts.get(draftKey())??'';log.scrollTop=log.scrollHeight;
}
channels.onclick=()=>{compactOpen=!compactOpen;side();if(compactOpen)nav.querySelector('[aria-current]')?.focus();};
back.onclick=()=>{thread=null;render();log.focus();};
box.oninput=()=>drafts.set(draftKey(),box.value);
$('form').onsubmit=e=>{
 e.preventDefault();const message=box.value.trim();if(!message)return;
 const id=room[0], reply=(hints[id]??[]).find(([pattern])=>pattern.test(message))?.[1]??fallback[id];
 const items=thread?(state.replies[thread]??=[]):(state.messages[id]??=[]);
 items.push(entry('You',message),entry(room[3],reply));
 if(items.length>60){for(const item of items.splice(0,items.length-60))delete state.replies[item.id];}
 drafts.delete(draftKey());const saved=store();render();status.textContent=saved?'Message posted. A fictional teammate replied.':'Message posted for this session. Browser storage is unavailable.';box.focus();
};
let announcementIds='';
document.addEventListener('avighna:workday-updated',()=>{const ids=announcements().map(m=>m.id).join('|');if(ids!==announcementIds){announcementIds=ids;render();}});
render();
})();
