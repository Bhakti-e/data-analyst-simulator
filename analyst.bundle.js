(()=>{var Mi=["order_id","category","region","amount","refunded"],vm=["Electronics","Home","Books"],ym=["North","South","West"];function Kn(s=!1){let e=[];for(let t=1;t<=48;t++){let n=vm[(t-1)%3],i=ym[Math.floor((t-1)/3)%3],r=n==="Electronics"?2e3+100*(t%5):n==="Home"?800+50*(t%4):300+20*(t%6),a=+(n==="Electronics"?s?t%12===1:t%2===1:t%11===0);e.push({order_id:t,category:n,region:i,amount:r,refunded:a})}return[...e,{...e[10]},{...e[12]},{...e[32]}]}function qu(s){return[...new Map(s.map(e=>[e.order_id,e])).values()]}function Yu(s){let e={};for(let t of qu(s))e[t.category]=(e[t.category]||0)+t.amount*t.refunded;return e}function Qn(s){return Object.values(Yu(s)).reduce((e,t)=>e+t,0)}function Zu(s){return[Mi.join(","),...s.map(e=>Mi.map(t=>e[t]).join(","))].join(`
`)}var rn=[{title:"Day 1 \xB7 Audit the sales ledger",brief:"Welcome to AVIGHNA Retail. Your manager suspects duplicate transactions inflated the monthly report. Use SQL to return the count of extra duplicate rows as a single numeric value. The table is orders. Do not change the source data.",mode:"sql",starter:`-- Return one number: how many rows are extra?
SELECT `},{title:"Day 2 \xB7 Diagnose refund losses",brief:"Identify the refund loss for every product category, after deduplicating by order_id. Use either Python or SQL. In Python with pandas, assign a dictionary {category: total refunded amount} to result. In SQL, return two columns, category and total refunded amount. The editor opens on Python. Refund loss is amount times refunded (1 for a refund). Management will target the category with the highest loss.",mode:"python",starter:`# df is a pandas DataFrame of orders.
# Set result to a dictionary of category -> refunded amount.
# SQL works too: switch to the SQL tab and return category and total refunded amount.
`},{title:"Day 3 \xB7 Verify the intervention",brief:"Management improved quality controls in the category identified yesterday. A new ledger is available. Use SQL to return the total refund loss after removing duplicate orders, as one numeric value. Compare the result with the previous period.",mode:"sql",starter:`-- Return the total refunded amount from unique orders.
SELECT `}];function Dc(s,e){return s===0?e.length-qu(e).length:s===1?Yu(e):Qn(e)}function Nc(s,e){return typeof e=="number"?typeof s=="number"&&s===e:!s||typeof s!="object"||Array.isArray(s)?!1:Object.keys(s).length===Object.keys(e).length&&Object.keys(e).every(t=>typeof s[t]=="number"&&s[t]===e[t])}function Ac(s,e,t=null){let n=rn.map((i,r)=>{let a=e.find(o=>o.day===r);return{title:i.title,tool:a?.tool||(i.mode==="sql"?"SQL":"Python"),status:r<s||a?"Validated":"Pending",record:a||null}});return{createdAt:t||new Date().toISOString(),complete:s>=rn.length,entries:n,validated:n.filter(i=>i.status==="Validated").length,impact:s>=rn.length?{before:Qn(Kn(!1)),after:Qn(Kn(!0))}:null}}function $p(s){let e=["AVIGHNA | DATA ANALYST SIMULATOR","Personal work report","Report date: "+new Date(s.createdAt).toLocaleString(),"Status: "+(s.complete?"Completed":"In progress"),"Validated missions: "+s.validated+"/"+s.entries.length,""];for(let t of s.entries){if(e.push(t.title+" | "+t.tool+" | "+t.status),t.record&&e.push("Validated at: "+t.record.at,"Submitted code:",t.record.code,"Validated output: "+JSON.stringify(t.record.actual,null,2)),t.record?.review){let n=t.record.review;e.push((n.format==="email"?"Audit email: ":"Slide: ")+n.title,(n.selfReviewed?"Chosen next step: ":"Recommendation: ")+n.action,...(n.selfReviewed?["Email wording: self-reviewed, not graded.","Ticked checklist: "+(n.ticked?.join("; ")||"nothing ticked")]:[]),n.notes,"Senior review: "+n.feedback,"Manager decision: "+n.manager)}else!t.record&&t.status==="Validated"&&e.push("Previous progress retained; original submission was not recorded.");e.push("")}return s.impact&&e.push("Simulated business impact (INR): refund losses "+s.impact.before+" -> "+s.impact.after,"Reduction: "+(s.impact.before-s.impact.after),""),e.push("Fictional business scenario. This is a simulation report, not proof of employment.","Stored locally in this browser; not linked to an online account."),e.join(`
`)}var Y=s=>document.getElementById(s);function Du(s,e){s.replaceChildren();for(let t of e.split(/(\borders\b)/gi))if(/^orders$/i.test(t)){let n=document.createElement("strong");n.textContent=t,n.style.fontWeight="800",s.append(n)}else s.append(document.createTextNode(t))}var $e=0,ln=!1,Tc="sql",Hs=!1,Pt=[],na=[],ji=null,Nu=!0;try{let s=JSON.parse(localStorage.getItem("avighna-analyst-v1")||"{}");$e=Math.max(0,Math.min(3,Number(s.day)||0)),Pt=Array.isArray(s.records)?s.records:[],na=Array.isArray(s.history)?s.history:[],ji=s.finishedAt||null}catch{}var Rn=Kn($e>=2),Kp;function Cc(){try{localStorage.setItem("avighna-analyst-v1",JSON.stringify({day:$e,records:Pt,history:na,finishedAt:ji})),Nu=!0}catch{Nu=!1}}function jp(s){let e=document.createElement("a");e.href=URL.createObjectURL(new Blob([$p(s)],{type:"text/plain;charset=utf-8"})),e.download="AVIGHNA-analyst-report-"+s.createdAt.slice(0,10)+".txt",e.click(),setTimeout(()=>URL.revokeObjectURL(e.href),1e3)}function Ou(){let s=Ac($e,Pt,ji);Y("reportSummary").textContent=(s.validated||na.length?"":"No saved reports yet. Pass a mission and your report appears here. ")+s.validated+" / "+rn.length+" missions validated. "+(Nu?"Reports are saved on this browser/device.":"Browser storage unavailable; download your report before leaving."),Y("downloadReport").disabled=s.validated===0,Y("reportHistory").replaceChildren(),na.forEach((e,t)=>{let n=document.createElement("button");n.className="subtle",n.textContent="Download previous report "+(t+1)+" \xB7 "+new Date(e.createdAt).toLocaleDateString()+" \xB7 "+e.validated+"/"+e.entries.length,n.onclick=()=>jp(e),Y("reportHistory").append(n)})}Y("downloadReport").onclick=()=>jp(Ac($e,Pt,ji));Y("myReports").onclick=()=>{ia("analysis"),Y("desk").hidden=!1,Y("savedReports").open=!0,Y("savedReports").scrollIntoView({block:"nearest"})};function Fu(s){Tc=s,Y("sqlTab").className=s==="sql"?"":"subtle",Y("pyTab").className=s==="python"?"":"subtle",Y("editor").value=rn[$e]?.mode===s?rn[$e].starter:s==="sql"?"SELECT * FROM orders LIMIT 5;":`# df is the current order ledger.
print(df.head())`,Du(Y("schema"),s==="sql"?"SQLite table: orders ("+Mi.join(", ")+")":"Python / pandas: df contains the current orders. Assign result for validation.")}function Bu(){Rn=Kn($e>=2),ln=!1,Y("day").textContent=$e>=3?"CAREER MONTH · FOUNDATION COMPLETE":"WORKING DAY 0"+($e+1);let s=rn[$e];Y("missionTitle").textContent=s?.title||"Foundation complete",Du(Y("mission"),s?.brief||"Your foundation work is complete. Continue the analyst month from Work Dashboard."),Y("taskTitle").textContent=Y("missionTitle").textContent,Du(Y("task"),Y("mission").textContent),Y("stats").textContent=$e<2?"Department: Business Intelligence":"Quality controls deployed: Electronics",Y("data").innerHTML="<thead><tr>"+Mi.map(e=>"<th>"+e+"</th>").join("")+"</tr></thead><tbody>"+Rn.slice(0,12).map(e=>"<tr>"+Mi.map(t=>"<td>"+e[t]+"</td>").join("")+"</tr>").join("")+"</tbody>",Y("report").textContent=$e>=3?"Final report: duplicate audit, category loss analysis and impact verification passed. Refund losses: \u20B9"+Qn(Kn(!1)).toLocaleString("en-IN")+" \u2192 \u20B9"+Qn(Rn).toLocaleString("en-IN")+". Fictional scenario, not actual work experience.":"",Y("output").textContent="",Y("next").hidden=!0,Y("run").disabled=$e>=3,Fu(s?.mode||"sql"),Ou(),nm(),Gs(),im(),Rc()}async function Qp(s,e=Rn){Kp||(Kp=await initSqlJs({locateFile:n=>"https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/"+n}));let t=new Kp.Database;try{t.run("CREATE TABLE orders (order_id INTEGER, category TEXT, region TEXT, amount INTEGER, refunded INTEGER)");for(let a of e)t.run("INSERT INTO orders VALUES (?,?,?,?,?)",Mi.map(o=>a[o]));let n=t.exec(s),i=n.at(-1);return{actual:i?.values.length===1&&i?.values[0].length===1?i.values[0][0]:null,columns:i?.columns||[],rows:i?.values||[],log:JSON.stringify(i||{},null,2)}}finally{t.close()}}function uM(s){return new Promise((e,t)=>{let n=new Worker("python-worker.js"),i=setTimeout(()=>{n.terminate(),t(new Error("Python timed out. Check for infinite loops or slow network."))},9e4),r=()=>{clearTimeout(i),n.terminate()};n.onmessage=a=>{r(),a.data.error?t(new Error(a.data.error)):e(a.data)},n.onerror=a=>{r(),t(new Error(a.message))},n.postMessage({code:s,rows:Rn})})}function careerGroupedSql(result){
 const rows=result.rows;
 if(!Array.isArray(rows)||!rows.length||rows.length>30)return null;
 const values=Object.create(null);
 for(const row of rows){
  if(row.length!==2||typeof row[0]!=="string"||typeof row[1]!=="number"||!Number.isFinite(row[1])||Object.hasOwn(values,row[0]))return null;
  values[row[0]]=row[1];
 }
 return Object.fromEntries(Object.entries(values));
}
window.AvighnaCareerCore=()=>({complete:$e>=rn.length,day:Math.min($e+1,rn.length),validated:Pt.filter(p=>p.day<rn.length).length,met:!!Ze.met,passed:Pt.some(p=>p.day===$e)});
window.AvighnaFoundation={meet:()=>{Ze.met=!0,Cn(),nm()},advance:()=>{im(),Y("next").click()}};
Y("run").onclick=async()=>{if(!(Hs||$e>=3)){if($e===0&&Ze.approved){Y("output").textContent="Vikram already approved this shift. Use Next working day to continue.";return}Hs=!0,ln=!1,Y("next").hidden=!0,Y("run").disabled=!0,Y("output").textContent=Tc==="python"?"Starting real Python runtime and pandas (first run downloads packages)\u2026":"Executing SQL\u2026";try{let s=Y("editor").value,e=await(Tc==="sql"?Qp(s):uM(s));if($e===1&&Tc==="sql")e.actual=careerGroupedSql(e);if(ln=(Tc===rn[$e].mode||$e===1&&Tc==="sql")&&Nc(e.actual,Dc($e,Rn)),ln&&$e===0){let t=[...Rn,{...Rn[0]},{...Rn[0]},{...Rn[1]},{...Rn[2],order_id:1049}],n=await Qp(s,t);if(!Nc(n.actual,Dc(0,t))){ln=!1,window.AvighnaOnboarding.showRun(Y("output"),{pass:!1,day:$e,mode:Tc,ledger:Rn,run:e,earlier:Ze.evidence?.actual,note:"Your first count matched, but the query did not recalculate when the ledger changed. Return a count based on the orders table."});return}Ze.evidence={actual:e.actual,code:s},Cn(),Gs(),Rc(),window.AvighnaOnboarding.showRun(Y("output"),{pass:!0,day:$e,mode:Tc,ledger:Rn,run:e}),ln=!!Ze.approved,Y("next").hidden=!ln;return}ln&&(Pt=Pt.filter(t=>t.day!==$e),Pt.push({day:$e,code:s,actual:e.actual,tool:Tc==="sql"?"SQL":"Python",at:new Date().toISOString()}),Cc(),Ou(),Gs()),window.AvighnaOnboarding.showRun(Y("output"),{pass:ln,day:$e,mode:Tc,ledger:Rn,run:e,earlier:$e===0?Ze.evidence?.actual:void 0}),Y("next").hidden=!ln}catch(s){window.AvighnaOnboarding.showRun(Y("output"),{day:$e,mode:Tc,ledger:Rn,error:s,earlier:$e===0?Ze.evidence?.actual:void 0})}finally{Hs=!1,Y("run").disabled=!1}}};Y("next").onclick=()=>{ln&&($e++,$e>=rn.length&&(ji=new Date().toISOString()),Cc(),Bu(),$e>=rn.length&&(Y("savedReports").open=!0,document.dispatchEvent(new CustomEvent("avighna:open-coached-app",{detail:"dashboard"}))))};Y("open").onclick=()=>Y("desk").hidden=!1;Y("close").onclick=()=>Y("desk").hidden=!0;Y("sqlTab").onclick=()=>{Hs||Fu("sql")};Y("pyTab").onclick=()=>{Hs||Fu("python")};Y("reset").onclick=()=>{if(!Hs&&confirm("Restart the three foundation days? Your saved reports and career-month casework will be kept.")){let s=Ac($e,Pt,ji);s.validated>0&&(na=[s,...na].slice(0,10)),$e=0,Pt=[],ji=null,dM(),Cc(),Bu(),document.dispatchEvent(new Event("avighna:foundation-reset"))}};window.AvighnaAnalystLedgerCsv=()=>Zu(Rn);Y("download").onclick=()=>{let s=document.createElement("a");s.href=URL.createObjectURL(new Blob([Zu(Rn)],{type:"text/csv"})),s.download="orders.csv",s.click(),setTimeout(()=>URL.revokeObjectURL(s.href),1e3)};window.addEventListener("keydown",s=>{s.key.toLowerCase()==="e"&&!document.querySelector("dialog[open]")&&Y("desk").hidden&&!s.repeat&&(Y("desk").hidden=!1),s.key==="Escape"&&(Y("desk").hidden=!0)});Y("briefToggle").onclick=()=>{let s=Y("brief").classList.toggle("collapsed");Y("briefToggle").textContent=s?"Show briefing":"Hide briefing",Y("briefToggle").setAttribute("aria-expanded",String(!s))};var em="avighna-analyst-office",Ze={};try{let s=JSON.parse(localStorage.getItem(em)||"{}");s&&typeof s=="object"&&!Array.isArray(s)&&(Ze=s)}catch{}var tm=["reviewTo","reviewBody"];for(let s of tm)Y(s).value=Ze[s]||"",Y(s).addEventListener("input",()=>{Ze[s]=Y(s).value,Cn(),s.startsWith("slide")&&Rc()});Y("attachSlide").checked=!!Ze.attachSlide;Y("attachSlide").onchange=()=>{Ze.attachSlide=Y("attachSlide").checked,Cn()};function Cn(){try{localStorage.setItem(em,JSON.stringify(Ze))}catch{}}function ia(s){for(let e of document.querySelectorAll("[data-app]")){let t=e.dataset.app===s;e.setAttribute("aria-pressed",String(t)),e.classList.toggle("subtle",!t)}document.querySelector(".work").hidden=s!=="analysis";for(let e of document.querySelectorAll(".office-app"))e.hidden=e.id!=="app-"+s}for(let s of document.querySelectorAll("[data-app]"))s.onclick=()=>ia(s.dataset.app);Y("leadTalk").onclick=()=>{if(window.AvighnaOnboarding){window.AvighnaOnboarding.talk();return}let d=Y("coachDialog");Y("coachName").textContent="Ananya \xB7 Team lead",Y("coachDialogue").textContent="Hello. One moment while I open your brief.",Y("coachForm").hidden=!0,Y("coachNextTools").hidden=!0,d.open||d.showModal(),document.addEventListener("DOMContentLoaded",()=>{d.open&&window.AvighnaOnboarding?.talk()},{once:!0})};function nm(){Y("leadTalk").hidden=$e>=3,Y("leadTalk").textContent=Ze.met?"Ananya \xB7 Review assignment":"Ananya \xB7 Talk to team lead",$e===0&&(Y("stats").textContent=Ze.met?"Ananya: Send Vikram your duplicate count and choose what should happen next.":"Business Intelligence \xB7 Ananya has your first assignment.")}function dM(){Ze={};for(let s of tm)Y(s).value="";Y("attachSlide").checked=!1,Cn(),ia("analysis")}function Gs(){let s=Y("officeInbox");s.replaceChildren();let e=(a,o,c)=>{let l=document.createElement("article");l.className="office-note",l.dataset.mailSender=a,l.dataset.mailSubject=o;let h=document.createElement("b");h.textContent=a+" \xB7 "+o;let u=document.createElement("p");u.textContent=c,l.append(h,u),s.append(l)};e("Ananya \xB7 Team lead","Your first shift","Check how many duplicate entries are in the sales ledger. Email Vikram your verified SQL count and choose what should happen next. Keep the source ledger unchanged. A document note or saved SQL file is optional.");let t=Array.isArray(Ze.reviews)?Ze.reviews:[];for(let a of[...t].reverse())e("Vikram \xB7 Senior analyst",a.approved?"Audit approved":"Revision requested",a.feedback),a.approved&&e("Dev \xB7 Manager","Decision for the monthly report","I\u2019ll hold the monthly report and ask the ledger owner to review the "+a.result+" extra records. Keep the source unchanged. Thanks for documenting the correction.");Ze.lastSent&&e("You • Sent",Ze.lastSent.title||"Ledger audit to Vikram",Ze.lastSent.body+(Ze.lastSent.attachments?.length?"\nAttachments: "+Ze.lastSent.attachments.join(", "):""));let n=a=>"\u20B9"+a.toLocaleString("en-IN"),i=Pt.find(a=>a.day===1)?.actual;if($e>=1&&e("Isha \xB7 QA / test engineer","Refund-loss investigation","Run the analysis on both ledgers. I need refund totals by category before the manager spends time on a fix."),i){let[a,o]=Object.entries(i).sort((c,l)=>l[1]-c[1])[0];e("Dev \xB7 Manager","Quality-control decision",a+" cost "+n(o)+" in refunds, the highest category. I\u2019m prioritizing quality controls there; verify the next ledger to see what changed.")}let r=Pt.find(a=>a.day===2)?.actual;if(typeof r=="number"){let a=Qn(Kn(!1));e("Vikram \xB7 Senior analyst","Impact review","Validated refund loss fell from "+n(a)+" to "+n(r)+" ("+n(a-r)+" lower). Export your report to record the result.")}Y("reviewStatus").textContent=Ze.status||"",Y("officeCompose").dataset.handoffAvailable=String($e===0&&!Ze.approved),document.dispatchEvent(new Event("avighna:mail-updated"))}function im(){($e!==0||Ze.approved)&&Pt.some(s=>s.day===$e)&&(ln=!0,Y("next").hidden=!1)}Y("sendReview").onclick=()=>{
 if($e!==0||Ze.approved)return;
 const proof=Ze.evidence, incoming=window.AvighnaAuditMessage||{}, subject=String(incoming.subject||"Ledger audit handoff").trim(), body=Y("reviewBody").value.trim();
 if(Y("reviewTo").value!=="senior"){Ze.status="Send your audit email to Vikram, the senior analyst assigned to review it.";Cn();Gs();return;}
 if(!body){Ze.status="Write a short email with your count and how you found it.";Cn();Gs();return;}
 const audit=window.AvighnaAuditReview, review=audit.check({message:body,expected:proof?Number(proof.actual):void 0,choice:incoming.choice});
 // The wording is the player's own check: nothing is sent until that self-review is finished.
 if(review.approved&&!Array.isArray(incoming.ticked)){Ze.status="Finish the self-review of your email before it is sent.";Cn();Gs();return;}
 const step=audit.option(incoming.choice);
 const feedback=review.approved
  ?"Approved. Your email states "+proof.actual+" extra rows, matching your validated query. Your chosen next step: "+step.label+". I checked the count and that choice only, not your wording. I forwarded it to Dev."
  :audit.feedback(review.unmet,incoming.choice);
 Ze.reviews=[...(Array.isArray(Ze.reviews)?Ze.reviews:[]),{feedback,approved:review.approved,result:proof?.actual}].slice(-6);
 Ze.lastSent={body,title:subject,attachments:Array.isArray(incoming.attachments)?incoming.attachments.slice(0,6):[]};
 Ze.status=review.approved?"Audit approved. Open the Code Editor to start the next working day.":"Vikram requested a revision. See his reply in Inbox, then revise your email.";
 if(review.approved){
  Ze.approved=true;Pt=Pt.filter(o=>o.day!==0);
  Pt.push({day:0,code:proof.code,actual:proof.actual,at:new Date().toISOString(),review:{format:"email",title:subject,notes:body,action:step.label+".",choice:step.id,selfReviewed:true,ticked:incoming.ticked.map(String).slice(0,6),feedback,manager:"Hold the monthly report while the ledger owner checks the duplicates."}});
  Cc();Ou();im();
 }
 Cn();Gs();document.dispatchEvent(new Event("avighna:audit-mailed"));
};function fM(s,e){let t=document.createElement("a"),n=URL.createObjectURL(e);t.href=n,t.download=s,t.click(),setTimeout(()=>URL.revokeObjectURL(n),1e3)}var Uu=s=>String(s).replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]);window.DaAuditState={
 get:()=>({title:Ze.slideTitle||"",body:Ze.slideNotes||"",actionCode:Ze.slideAction||"",evidence:Ze.evidence?.actual??Pt.find(e=>e.day===0)?.actual,open:$e===0&&!Ze.approved,approved:!!Ze.approved}),
 set:s=>{Ze.slideTitle=s.title;Ze.slideNotes=s.body;Ze.slideAction=s.actionCode;Cn();}
};
function Rc(){if(window.AvighnaAnalystSlides){window.AvighnaAnalystSlides.refreshEvidence();return;}Y("slidePreviewTitle").textContent=Y("slideTitle").value.trim()||"Ledger audit";let s=Ze.evidence?.actual??Pt.find(e=>e.day===0)?.actual;Y("slidePreviewEvidence").textContent=typeof s=="number"?"Verified extra rows: "+s:"Evidence not yet verified",Y("slidePreviewAction").textContent=Y("slideAction").value?Y("slideAction").selectedOptions[0].textContent:"Choose a recommended action",Y("slidePreviewNotes").textContent=Y("slideNotes").value.trim()||"Add your explanation here."}function sm(){let s=Pt.find(i=>i.day===0)?.review,e=s?.title||Y("slideTitle").value||"Ledger audit",t=s?.notes||Y("slideNotes").value||"No written recommendation yet.",n=Pt.find(i=>i.day===0)?.actual??Ze.evidence?.actual??"Not yet validated";fM("avighna-ledger-audit-slide.html",new Blob(['<!doctype html><html lang="en"><meta charset="utf-8"><title>Ledger audit slide</title><style>body{font:24px system-ui;margin:8vw;color:#173b40}h1{font-size:2em}p{white-space:pre-wrap}</style><h1>'+Uu(e)+"</h1><h2>Extra rows: "+Uu(n)+"</h2><p>"+Uu(t)+"</p><footer>AVIGHNA \u2022 fictional office exercise</footer></html>"],{type:"text/html;charset=utf-8"}))}Y("slideExport").onclick=sm;Y("workspaceSlide").onclick=sm;Y("workspaceCSV").onclick=()=>Y("download").click();Y("workspaceReport").onclick=()=>Y("myReports").click();function resetSketch(){window.avighnaAnalystPaint?.reset()}ia("analysis");Bu();

(() => {
 const $=Y, icons=[...document.querySelectorAll('[data-launch]')], apps={prep:'Data Prep',teamChat:'Team Chat',notebook:'Notebook',dashboard:'Work Dashboard',analysis:'Code Editor',files:'File Explorer',slides:'Slides',sheets:'Sheets',docs:'Documents',notepad:'Notepad',browser:'Browser',bin:'Recycle Bin',reporting:'Dashboard Studio',mail:'Mail',paint:'Paint',colab:'Cloud Notebook',tableau:'Chart Studio'};
 const desk=$('desk'), docs=$('app-docs'), dashboard=$('app-dashboard'); let current='desktop',selected='',last=0;
 const choose=app=>{selected=app;for(const b of icons)b.setAttribute('aria-pressed',String(b.dataset.launch===app));$('launchSelected').disabled=!app;$('launchSelected').textContent=app?'Open '+apps[app]:'Open selected app';};
 const running=new Set(), taskbar=$('daRunningApps');
 function updateWindows(){
  $('daMinimize').hidden=$('daCloseApp').hidden=current==='desktop';
  taskbar.replaceChildren();
  for(const app of running){const button=document.createElement('button');button.type='button';button.textContent=apps[app];button.title='Resume '+apps[app];button.onclick=()=>go(app);taskbar.append(button);}
 }
 function go(app,keep=false){
  if(current==='paint'&&app!=='paint'&&!keep){resetSketch();running.delete('paint');}
  if(Object.hasOwn(apps,app))running.add(app);
  current=app;if(!desk.hidden)window.AvighnaCheckpoint?.record(app);
  $('workstationHome').hidden=app!=='desktop';$('desktopHome').hidden=app==='desktop';
  $('windowTitle').textContent=app==='desktop'?'DESKTOP':apps[app].toUpperCase();
  ia(Object.hasOwn(apps,app)?app:'desktop'); docs.hidden=app!=='docs';dashboard.hidden=app!=='dashboard';$('app-prep').hidden=app!=='prep';$('app-team-chat').hidden=app!=='teamChat';$('app-notebook').hidden=app!=='notebook';$('app-reporting').hidden=app!=='reporting';$('app-sheets').hidden=app!=='sheets';
  if(app==='dashboard'){
   $('dashboardTitle').textContent=rn[$e]?.title||'Assignment complete';
   $('dashboardBrief').textContent=rn[$e]?.brief||'Continue your career month below, or review your foundation report.';
   $('dashboardProgress').textContent=Ac($e,Pt,ji).validated+' / '+rn.length+' missions validated on this device.';
   document.dispatchEvent(new Event('avighna:dashboard-open'));
  }
  if(app==='files'){
   const card=$('workspaceQA');card.hidden=$e===0;
   if($e){const checked=new Set();let repeats=false,valid=true;for(const row of Rn){if(checked.has(row.order_id))repeats=true;checked.add(row.order_id);if((row.refunded!==0&&row.refunded!==1)||!Number.isFinite(row.amount)||row.amount<0)valid=false;}$('qaHeadline').textContent='Before reporting';$('qaFinding').textContent=(repeats?'Repeated IDs detected; deduplicate before summarizing. ':'No repeats detected. ')+(valid?'Refund flags and amounts passed a basic format check. ':'Some values need review. ')+'This does not calculate your mission answer.';}
  }
  if(app==='desktop'){
   $('desktopStatus').textContent=rn[$e]?'Working day '+($e+1)+' · Open Work Dashboard for your briefing.':'Foundation complete · Continue your career month in Work Dashboard.';
   if(!desk.hidden)icons.find(b=>b.dataset.launch===selected)?.focus({preventScroll:true});
  }
  desk.scrollTop=0;
  window.AVFileShelf.resetSelection();updateWindows();
 }
 new MutationObserver(()=>{if(desk.hidden){window.AvighnaCheckpoint?.record('office');if(current==='paint'){resetSketch();running.delete('paint');}}}).observe(desk,{attributes:true,attributeFilter:['hidden']});
 window.AvighnaAnalystNotes.mount(go);
 const open=()=>{desk.hidden=false;last=0;choose('');go('desktop');icons[0]?.focus({preventScroll:true});};
 $('open').addEventListener('click',open);
 $('myReports').addEventListener('click',()=>go('analysis'));
 $('desktopHome').onclick=()=>{last=0;go('desktop',true);};
 $('daMinimize').onclick=()=>{last=0;go('desktop',true);};
 $('daCloseApp').onclick=()=>{last=0;running.delete(current);go('desktop');};
 $('launchSelected').onclick=()=>{if(selected)go(selected);};
 for(const b of icons){
  b.addEventListener('click',ev=>{const name=b.dataset.launch,now=performance.now();if(matchMedia('(pointer:coarse)').matches||ev.detail===0||ev.detail>=2||(name===selected&&now-last<950)){choose(name);go(name);last=0;}else{choose(name);last=now;}});
  b.addEventListener('dblclick',ev=>{ev.preventDefault();choose(b.dataset.launch);go(b.dataset.launch);last=0;});
 }
 $('dashboardRun').onclick=()=>go('analysis');$('dashboardReports').onclick=()=>$('myReports').click();
 window.addEventListener('keydown',ev=>{
  if(document.querySelector('dialog[open]'))return;if(ev.key.toLowerCase()==='e'&&desk.hidden&&!ev.repeat&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey){ev.preventDefault();ev.stopImmediatePropagation();if(window.AvighnaAnalystOfficeControls){if(!window.AvighnaAnalystOfficeControls.interact())window.avighnaOfficeCoach?.interact();}else if(!window.avighnaOfficeCoach?.interact())open();}
  else if(ev.key==='Escape'&&!desk.hidden&&current!=='desktop'){ev.preventDefault();ev.stopImmediatePropagation();go('desktop',true);}
 },true);
 document.addEventListener("avighna:open-coached-app",ev=>{if(Object.hasOwn(apps,ev.detail)){desk.hidden=false;go(ev.detail);}});
 window.avighnaDashboardRows=()=>Rn.map(row=>({...row}));
 go('desktop');
 const checkpoint=window.AvighnaCheckpoint;
 if(checkpoint?.enabled){window.addEventListener('load',()=>{const last=checkpoint.saved;checkpoint.ready();if(last?.app&&last.app!=='office'){open();if(Object.hasOwn(apps,last.app))go(last.app);if(last.app==='mail')window.AvighnaMail?.resume(last);}else checkpoint.record('office');if(last?.assignment)window.AvighnaWorkday?.open(last.assignment);},{once:true});}
})();

(() => {
 const $=Y, dialog=$('coachDialog'), field=$('coachQuestion');
 const roles={vikram:'Vikram · Senior analyst',ananya:'Ananya · Team lead',isha:'Isha · QA / test engineer',arjun:'Arjun · Developer',dev:'Dev · Manager'};
 const appTitles={files:'Files',analysis:'Code Editor',slides:'Slides',mail:'Mail',dashboard:'Work Dashboard',reporting:'Dashboard Studio',docs:'Documents'};
 let current='',hint=null,arrived=false,stage=0,tipApp='';
 function nextSteps(){
  if($e===0&&!Ze.evidence)return [
   ['files','Start with the source. Open Files and inspect orders.csv. Which field identifies one order? Keep the original data unchanged.'],
   ['analysis','Now open the Code Editor and select SQL. Check which IDs repeat, then count the rows beyond one row per order. Run the query to have the game validate it.']
  ];
  if($e===0&&!Ze.approved)return [
   ['mail','Your SQL evidence passed. Open Mail and choose Audit handoff. State your count, choose what should happen next, then check your own wording before it is sent.'],
   ['mail','Check your Inbox for my response. If I asked for a revision, address that feedback and send a new handoff. You do not need to attach a file.']
  ];
  if($e===0)return [['analysis','Your audit was approved. Open the Code Editor and choose the next working day. You can download your validated performance report from Work Dashboard.']];
  if($e>=3)return [['dashboard','Open Work Dashboard and read your current case. Start with the business question, identify the evidence you need, and explain your recommendation before you submit.']];
  return [
   ['dashboard','Open Work Dashboard and read the current assignment. Note the required result and verify which ledger you are using.'],
   ['analysis',$e===1?'Open the Code Editor and select Python or SQL. Identify how repeated orders affect the refund analysis, then test your calculation on a small subset.':'Open the Code Editor and select SQL. Check repeated order IDs before comparing totals. Validate the result against the briefing.']
  ];
 }
 $('coachNext').onclick=()=>{
  const contextHint=window.AvighnaWorkplace?.advice('Vikram','What is my current task?'); if(contextHint){tipApp='mail';$('coachNextText').textContent=contextHint;$('coachNextApp').textContent='Open Mail';$('coachNextApp').hidden=false;return;}
  const choices=nextSteps(), i=Math.min(stage,choices.length-1), [app,message]=choices[i];
  tipApp=app;$('coachNextText').textContent=message;$('coachNextApp').textContent='Open '+appTitles[app];$('coachNextApp').hidden=false;
  stage=(i+1)%choices.length;$('coachNext').textContent=choices.length>1?(stage?'Show another hint':'Repeat first hint'):'Repeat hint';
 };
 $('coachNextApp').onclick=()=>{if(current!=='vikram'||!tipApp)return;dialog.close();document.dispatchEvent(new CustomEvent('avighna:open-coached-app',{detail:tipApp}));};
 const steps=(text,day)=>{
  const dynamic=window.AvighnaWorkplace?.advice('Vikram',text,undefined,window.AvighnaWorkday?.currentFeedback()||$('output')?.textContent||'');
  if(dynamic){const key=/slides|conference|ppt|presentation|deck/i.test(text)?'slides':/mail|email/i.test(text)?'mail':/chart|dashboard/i.test(text)?'reporting':/source|file|dataset/i.test(text)?'files':/query|sql|python|error|refund/i.test(text)?'analysis':'dashboard';return {key,title:'Current workday coaching',body:dynamic};}
  const q=text.toLowerCase().replace(/[’']/g,'');
  const mission=rn[day]?.title||'report review';
  if(/\b(sent|send|feedback|reply|inbox|mail|recipient)\b/.test(q)){
   if(/\b(sent|feedback|reply|inbox)\b/.test(q))return {key:'mail',title:'Check the handoff',body:'Open Mail → Sent and confirm the audit email went to Vikram with your count. Then check Inbox for a revision or approval. Read the most recent reply before sending again.'};
   return {key:'mail',title:'Prepare the handoff',body:'Open Mail. Choose Audit handoff and email Vikram your verified count and how you found it, and choose what should happen next. You check your own wording before it is sent. A document note or the saved SQL is optional. Send it yourself when ready.'};
  }
  if(/\b(dataset|data set|ledger file|csv|download|schema|source file|where.*data)\b/.test(q))return {key:'files',title:'Find your source',body:'Open Files → orders.csv for the current working day. Check the column names and which day the ledger belongs to before running the analysis. Keep the original records unchanged.'};
  if(/\b(slide|slides|presentation|powerpoint|template)\b/.test(q))return {key:'mail',title:'Send the audit by email',body:'For the ledger audit, open Mail and choose Audit handoff. State the verified duplicate count and how you found it, in your own words, and choose what should happen next. You can add a document note or SQL file, but no slide is needed.'};
  if(/\b(chart|dashboard studio|power bi|graph|visualiz)\w*\b/.test(q))return {key:'reporting',title:'Explore the data visually',body:'Open Dashboard Studio. Start with a grouping field and a numeric metric that match the question. Try a filter, compare the values, and note what the chart does not prove.'};
  if(/\b(report|document|doc|write up)\b/.test(q)&&day>=3)return {key:'docs',title:'Summarize your work',body:'Open Documents for your summary. Separate what you observed, what you verified, and what the team should check next. Download your note, then use Work Dashboard for the validated simulation report.'};
  if(/\b(bug|crash|pipeline|broken app|website|software|deployment)\b/.test(q))return {key:'dashboard',title:'Route this to the right teammate',body:'For a broken app or pipeline, describe what you tried and talk to Arjun, the developer. Isha, the test engineer, can verify a fix. Keep your analysis evidence separate; neither teammate will do the assignment for you.'};
  if(/\b(sql|query|python|error|duplicate|refund|dedup|syntax|count|group)\w*\b/.test(q)){
   if(day===1)return {key:'analysis',title:mission,body:'Open SQL / Python and select Python or SQL. Use the current ledger and check which rows represent the same order before grouping. Return the results in the format shown in the briefing; compare your reasoning with a small sample first.'};
   if(day===2)return {key:'analysis',title:mission,body:'Open SQL / Python and select SQL. Use the new ledger. Check whether a repeated order would inflate your total, then think about how to count each order once. Compare only after running your own calculation.'};
   return {key:'analysis',title:mission,body:'Open SQL / Python and select SQL. Check what identifies an order. Try a small query to inspect a repeated ID, then explain the difference between an extra row and an order to yourself before validating.'};
  }
  if(day>=3)return {key:'dashboard',title:'Review completed work',body:'Open Work Dashboard → Open saved reports to check your earlier work and download a record of what was validated.'};
  return {key:'dashboard',title:mission,body:'Open Work Dashboard and read today’s brief first. Then use Open SQL / Python; '+(day===1?'choose Python or SQL and inspect the current ledger columns.':'choose SQL and inspect the current ledger columns.')+' Tell me which part is unclear after that.'};
 };
 const controller={requested:false,
   nearby(id){current=id;$('coachInteract').hidden=!id;$('coachInteract').textContent=id?'Talk to '+roles[id].split(' · ')[0]+' [E]':'Talk [E]';
    if(!hint)$('coachStatus').textContent=id?'Nearby: '+roles[id]: 'Stuck? Walk to Vikram at the back-right desk and talk to him.';},
   arrival(){arrived=true;$('coachStatus').textContent='Vikram is at your workstation. Open the coaching note.';$('coachOpen').hidden=false;},
   interact(){if(!current||dialog.open)return false;open();return true;}
 };
 window.avighnaOfficeCoach=controller;
 const talk={
  arjun:()=>('I handle app and pipeline problems. Keep the steps that reproduced a bug and what you expected to happen. For analysis methods, ask Vikram.'),
  isha:()=>('I verify fixes and check the data quality. Compare your evidence with the current source, and recheck after any change before calling it fixed.'),
  dev:()=>('I set priorities and review impact. Keep your recommendation tied to evidence, and tell me what could change your conclusion.')
 };
 function open(){
  if(!current)return;
  if(current==='ananya'){window.AvighnaOnboarding?.talk();return;}
  $('coachName').textContent=roles[current];
  const isSenior=current==='vikram';
  $('coachForm').hidden=!isSenior;$('coachNextTools').hidden=!isSenior;
  stage=0;tipApp='';$('coachNext').textContent='Show my next step';$('coachNextText').textContent='';$('coachNextApp').hidden=true;
  $('coachDialogue').textContent=isSenior?'Tell me what you tried and where you got stuck. I’ll help you choose the next action.':talk[current]?.()||'Check today’s briefing before continuing.';
  dialog.showModal();
  if(isSenior)$('coachNext').focus(); else $('coachDismiss').focus();
 }
 $('coachInteract').onclick=open;
 $('coachDismiss').onclick=()=>dialog.close();
 $('coachForm').addEventListener('submit',ev=>{
  ev.preventDefault();const question=field.value.trim();if(question.length<2){field.reportValidity();return;}
  hint=steps(question,$e);field.value='';dialog.close();
  $('coachStep').textContent=hint.title;$('coachTip').textContent=hint.body;$('coachLaunch').textContent='Open '+appTitles[hint.key];
  controller.requested=true;
  $('coachStatus').textContent=arrived?'Vikram is at your workstation. Open the coaching note.':'Vikram is on his way to your workstation. Follow him down the right aisle.';
  $('coachOpen').hidden=!arrived;
 });
 $('coachOpen').onclick=()=>{if(!arrived||!hint)return;$('coachNote').showModal();$('coachLaunch').focus();};
 $('coachNoteClose').onclick=()=>$('coachNote').close();
 $('coachLaunch').onclick=()=>{if(!hint)return;$('coachNote').close();document.dispatchEvent(new CustomEvent('avighna:open-coached-app',{detail:hint.key}));};
})();
(window.AvighnaOfficeEngine?window.AvighnaOfficeEngine.start:async()=>{throw new Error("the 3D file did not load")})(Y("scene"),()=>Y("desk").hidden,{leadActive:()=>$e===0&&!Ze.met}).catch(s=>{Y("scene").textContent="3D unavailable: "+s.message});})();
