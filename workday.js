/* AVIGHNA: evidence-based workday, with fictional colleagues and local-only training data. */
(() => {
'use strict';
const analyst=!!document.getElementById('analystCareer');
const workplaceMode=analyst&&new URLSearchParams(location.search).has('workplace');
const $=id=>document.getElementById(id);
const key='avighna-workday-'+(analyst?'analyst':'developer');
const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn,cls)=>{const b=make('button',text,cls);b.type='button';b.onclick=fn;return b;};
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
const CSV='order_id,region,amount,status\nA100,North,1200,Paid\nA101,West,800,Refunded\nA102,South,1500,Paid\nA103,North,600,Refunded\nA104,West,400,Cancelled\nA105,South,900,Paid\nA106,North,1100,Paid\nA107,West,700,Paid\nA108,South,500,Refunded\nA109,North,300,Pending\nA110,West,1000,Paid\nA111,South,650,Paid\nA101,West,800,Refunded\nA106,North,1100,Paid';
const ALT=CSV+'\nA112,West,200,Refunded\nA112,West,200,Refunded';
const PARTIAL=CSV.split('\n').filter(r=>!/^A108,|^A111,/.test(r)).join('\n');
const PARTIAL_ALT=PARTIAL+'\nA112,West,200,Refunded\nA112,West,200,Refunded';
const SUMMARY='region,gross_eligible,refund_amount,net_paid\nNorth,2900,600,2300\nWest,2500,800,1700\nSouth,3550,500,3050';
// Original fictional customer-support export: 10 distinct tickets, two exact duplicate rows.
// The SLA applies to closed tickets with a recorded first response; >60 minutes is a breach.
const SUPPORT='ticket_id,channel,status,first_response_min,queue\nS001,Email,Closed,42,Account\nS002,Chat,Closed,8,Account\nS003,Email,Closed,90,Delivery\nS004,Chat,Closed,45,Delivery\nS005,Phone,Closed,16,Account\nS006,Email,Closed,,Delivery\nS007,Chat,Open,,Delivery\nS008,Phone,Closed,70,Delivery\nS009,Email,Closed,31,Account\nS010,Chat,Closed,22,Account\nS003,Email,Closed,90,Delivery\nS008,Phone,Closed,70,Delivery';
const SUPPORT_ALT=SUPPORT+'\nS011,Email,Closed,75,Account\nS011,Email,Closed,75,Account\nS012,Chat,Closed,,Account';
const SUPPORT_SUMMARY='channel,complete_closed,breaches,breach_pct\nEmail,3,1,33.3333\nChat,3,0,0\nPhone,2,1,50';
const choice=(title,options,correct,feedback)=>({type:'choice',title,options,correct,feedback});
// Notes with a model answer are self-reviewed; notes without one (developer track) keep rule-based grading.
const note=(title,criteria,hint,min=12,model)=>({type:'note',title,criteria,hint,min,model});
const number=(title,value,hint)=>({type:'number',title,value,hint});
const sql=(title,source,alt,value,altValue,hint)=>({type:'sql',title,source,alt,value,altValue,hint});
const verify=(title,kind,hint)=>({type:'verify',title,kind,hint});
const tasks=analyst?[
 {id:'DA-101',title:'Morning stand-up & scope',owner:'Ananya · Analytics lead',due:30,estimate:'20–30 min',app:'teamChat',brief:'Finance needs a trustworthy refund and revenue report for yesterday’s order cohort. Operations wants the numbers before the evening review. Agree on the scope before opening any data.',steps:[
  choice('Confirm the KPI definition with Finance',['Refunded unique orders / eligible unique paid or refunded orders','Refunded rows / every source row including duplicates','Refund amount / all order IDs, called a refund rate'],0,'Correct. The denominator must match the eligible cohort. Cancelled and pending orders do not enter this metric.'),
  choice('Prioritize the morning backlog',['Build charts first, reconcile later','Audit the source, reconcile measures, then publish','Send raw figures immediately because the manager is waiting'],1,'A trustworthy source is the dependency for the dashboard.'),
  note('Post your stand-up update: goal, plan and blocker or risk',[['States the refund or revenue goal',/refund|revenue/i],['Plans an audit, validation or reconciliation step',/audit|validat|reconcil|duplicate/i],['Names a blocker, risk or dependency',/risk|block|pending|depend|confirm/i]],'Include the refund or revenue goal, an audit step, and one concrete blocker or risk.',12,
   'Today my goal is a refund and revenue report for yesterday’s order cohort that Finance can trust. I will audit the export and reconcile repeated order IDs before building any charts. One risk is that I still need Finance to confirm which statuses count as eligible, so I will not publish figures until that is settled.')
 ]},
 {id:'DA-102',title:'Audit the order export',owner:'Vikram · Senior Analyst',due:120,estimate:'60–90 min',app:'prep',source:CSV,filename:'meridian-orders-workday.csv',requires:['DA-101'],brief:'The source is a fictional retail export. Inspect the repeated order IDs. Preserve the raw file, identify exact duplicates, and do not remove cancellations from the audit trail.',steps:[
  sql('Count the raw source rows, including duplicates',CSV,ALT,14,16,'Return one number from case_source. COUNT(*) counts every row.'),
  sql('Count extra repeated rows beyond the number of distinct order IDs',CSV,ALT,2,3,'Compare COUNT(*) with COUNT(DISTINCT order_id). The changed sample checks that the query is not a fixed answer.'),
  note('Send a data-quality note to the ledger owner',[['Reports the duplicate or repeated rows',/duplicat|repeat/i],['Confirms the repeated rows match their originals exactly',/exact|identical|same/i],['Keeps the raw source or an audit trail',/preserv|raw|quarantin|audit/i]],'Explain the duplicate finding, compare the matching rows, and preserve the raw source before cleaning.',12,
   'The export has 14 rows but only 12 distinct order IDs, because A101 and A106 each appear twice. Each repeated row is identical to its original in region, amount and status, so I am treating them as duplicates. I have preserved the raw file and will remove the extra copies only in the cleaned version.')
 ]},
 {id:'DA-103',title:'Investigate refund exposure',owner:'Finance · Priya',due:210,estimate:'60–90 min',app:'analysis',source:CSV,filename:'meridian-orders-workday.csv',requires:['DA-102'],brief:'Finance wants an order-based refund rate and the total refunded rupee amount. Use unique order records, and exclude pending or cancelled orders from the eligible denominator.',steps:[
  sql('Calculate the percentage of unique eligible orders that were refunded',CSV,ALT,30,400/11,'Return the percentage as 0–100, not a fraction. Use distinct IDs and filter on Paid and Refunded. Cast to REAL or multiply by 100.0.'),
  sql('Calculate total refunded amount (INR), removing exact duplicate records',CSV,ALT,1900,2100,'Use an intermediate SELECT DISTINCT order_id, amount, status before summing refunded rows.'),
  note('Explain the finding to Finance without claiming causation',[['Gives the 30% refunded-order rate',/30\s*%|30\s*percent/i],['Gives the INR 1,900 refunded amount',/1900|1,900/i],['Says the rate uses unique eligible orders',/eligible|unique|denominator/i],['Proposes a follow-up without claiming a cause',/investigat|check|reason|cannot|not proof/i]],'Mention both measured values, the unique eligible cohort and a sensible follow-up investigation.',15,
   'Of the 10 unique eligible orders, 3 were refunded, so the order refund rate is 30% and the refunded value is INR 1,900. Pending and cancelled orders are left out of the denominator. These figures do not show why the refunds happened, so I would check the refund reasons by region before drawing any conclusion.')
 ]},
 {id:'DA-104',title:'Build the regional dashboard',owner:'Reporting · Aditi',due:345,estimate:'60–90 min',app:'reporting',source:SUMMARY,filename:'meridian-region-summary.csv',requires:['DA-103'],brief:'Finance approved the deduplicated regional summary. Build and save a chart showing net paid revenue by region, using the supplied clean summary. The dashboard must remain reproducible.',steps:[
  number('Reconcile the grand total of net paid revenue (INR) against the summary',7050,'Sum net_paid across all three regions.'),
  verify('Build and save a regional net-paid chart in Dashboard Studio','dashboard','Open the chart tool, import the supplied summary, select region and net_paid, Sum, bar or column, and save a named report. A saved matching report is required.'),
  note('Add the explanation you would give the reporting lead',[['Names South as the highest region',/south/i],['Gives South’s INR 3,050 net paid',/3050|3,050/i],['Labels the measure as net paid revenue',/net|paid/i],['Clarifies what is excluded or deducted',/exclu|refund|cancel|pend/i]],'Name the highest net-paid region and amount, define the metric and clarify the exclusions.',12,
   'South has the highest net paid revenue at INR 3,050, ahead of North at INR 2,300 and West at INR 1,700. Net paid means eligible order value minus refunds. Cancelled and pending orders are excluded, and repeated rows are counted only once.')
 ]},
 {id:'DA-105',title:'Incident: incomplete refresh',owner:'Ananya · Incident coordinator',due:390,estimate:'45–75 min',app:'analysis',source:PARTIAL,filename:'meridian-partial-refresh.csv',event:'incident',brief:'URGENT: Finance needs the regional revenue update. A replacement export arrived; the last approved gross eligible control total is INR 8,950. Reconcile this extract and decide what can safely be shared.',steps:[
  sql('Recalculate the gross eligible total from the incomplete extract (unique records)',PARTIAL,PARTIAL_ALT,7800,8000,'Deduplicate order records, then sum Paid and Refunded amounts. Do not add excluded statuses.'),
  number('Calculate the missing gross amount against the approved control total (INR)',1150,'Subtract the incomplete total from 8,950.'),
  note('Send an incident update: impact, action and next checkpoint',[['States the INR 1,150 gap',/1150|1,150/i],['Pauses or holds publication',/hold|pause|freeze|stop|unpublish/i],['Names who is involved in the fix',/upstream|owner|finance/i],['Asks for a reconciled or refreshed extract',/reconcil|retry|re-export|refresh/i]],'Report the INR 1,150 gap, pause publication, name an owner and request a reconciled refresh.',16,
   'The new extract totals INR 7,800 gross eligible against the approved INR 8,950, a gap of INR 1,150. I have put publication on hold and asked the upstream export owner for a reconciled re-export. I will update Finance as soon as the new file has been checked.')
 ]},
 {id:'DA-106',title:'Analysis handoff & retrospective',owner:'Ananya · Analytics lead',due:495,estimate:'45–60 min',app:'mail',requires:['DA-104','DA-105'],brief:'Share the verified order analysis, saved dashboard and data-quality limitation with your analytics lead. The replacement export is still incomplete. Finance owns financial forecasts and decisions; your responsibility is evidence, metric definitions and the publication hold. A deck is optional if requested for an analytics review.',steps:[
  choice('Decide what can safely be shared',['Publish the incomplete refresh as final','Share the last approved numbers with a freshness warning; hold the new data','Silently replace missing orders with estimates'],1,'The last approved baseline is usable with a clear caveat. The incomplete refresh remains on hold.'),
  note('Write the analyst handoff (findings, caveat, escalation, owner)',[['Reports the 30% refunded-order rate',/30\s*%|30\s*percent/i],['Reports INR 1,900 refunded',/1900|1,900/i],['Reports INR 7,050 net paid',/7050|7,050/i],['Reports the INR 1,150 refresh gap',/1150|1,150/i],['Warns that the new refresh is incomplete or on hold',/hold|incomplete|stale|not final/i],['Names an owner for the next action',/owner|finance|upstream/i]],'Include the 30% order rate, INR 1,900 refunded, INR 7,050 net paid, INR 1,150 refresh gap and an accountable next action.',25,
   'From the last approved data, the refunded-order rate is 30%, refunds total INR 1,900 and net paid revenue is INR 7,050. The latest refresh is incomplete, with INR 1,150 of gross eligible value missing, so it is on hold and these figures may be stale. The upstream export owner needs to send a corrected file, and I will reconcile it with Finance before anything is republished.'),
  note('Retrospective: what control would prevent a repeat?',[['Proposes a specific control, check or alert',/control|rule|check|alert|validat/i],['Targets duplicates, missing records or reconciliation',/duplicate|unique|reconcil|missing/i],['Says when it runs, around refresh or release',/before|publish|refresh|release/i]],'Propose a specific data-quality control and state when it must run.',12,
   'I would add an automated check that reconciles row counts, unique order IDs and the gross eligible total against the approved control total. It should run after every refresh and before publishing, and block the release if records are missing or duplicated.')
 ]},
 {id:'DA-201',project:'support',title:'Audit the customer support export',owner:'Vikram · Senior Analyst',due:630,estimate:'60–90 min',app:'prep',source:SUPPORT,filename:'meridian-support-tickets.csv',requires:['DA-106'],brief:'Support Operations needs a reliable first-response SLA report before today’s staffing review. The previous day’s ticket export has exact repeats and missing response durations. Preserve the raw file, count distinct tickets, and flag closed tickets missing first-response time. Do not fill missing values with zero.',steps:[
  sql('Count extra repeated support ticket rows',SUPPORT,SUPPORT_ALT,2,3,'Compare all source rows with distinct ticket IDs. The changed sample also contains a repeated ticket.'),
  sql('Count distinct closed tickets missing first-response time',SUPPORT,SUPPORT_ALT,1,2,'Deduplicate ticket IDs, include Closed only, and use IS NULL for missing response minutes.'),
  note('Send a source quality exception to Support Operations',[['Reports repeated tickets',/duplicat|repeat/i],['Names missing closed-ticket response time',/missing|null|blank/i],['Preserves raw source or audit trail',/raw|preserv|audit/i],['Escalates missing timestamps rather than inventing values',/ask|confirm|owner|request|exclude|escalat/i]],'Identify the exact repeats and missing closed-ticket response times, preserve the source, and ask the source owner to confirm.',15,
   'I found two exact duplicate ticket rows and one closed ticket with no recorded first response. I preserved the raw export, will deduplicate copies for analysis and exclude missing durations from the SLA metric. Support Operations should confirm the missing timestamp; it must not be treated as zero.')
 ]},
 {id:'DA-202',project:'support',title:'Measure the first-response SLA',owner:'Ananya · Analytics lead',due:750,estimate:'60–90 min',app:'analysis',source:SUPPORT,filename:'meridian-support-tickets.csv',requires:['DA-201'],brief:'The agreed service KPI is the share of distinct CLOSED tickets with a recorded first response that exceeded 60 minutes. Open tickets and missing timestamps are outside this denominator; record them as limitations. Compute the eligible count and breach rate. Support managers own staffing decisions, not the analyst.',steps:[
  sql('Count eligible closed support tickets',SUPPORT,SUPPORT_ALT,8,9,'Count distinct Closed tickets with a non-null first_response_min.'),
  sql('Calculate the percentage of eligible support tickets over 60 minutes',SUPPORT,SUPPORT_ALT,25,100/3,'Use distinct ticket IDs, Closed and non-null durations; count durations strictly greater than 60 and divide by the eligible count. Return 0–100.'),
  note('Explain the result and the missing-data limitation',[['States the verified 25% breach rate',/25\s*%|25\s*percent/i],['States the eligible closed-ticket denominator',/closed|eligible|denominator/i],['Excludes open or missing durations explicitly',/missing|open|null/i],['Avoids deciding staffing; requests more detail or escalation',/investigat|sample|confirm|owner|support|staffing/i]],'State the measured rate and eligibility rule, identify excluded data and propose a follow-up rather than prescribing staffing.',15,
   'Two of eight distinct closed tickets with a recorded first response exceeded 60 minutes (25%). The open ticket and closed ticket with missing response time are outside the denominator. I would ask Support Operations to confirm missing time and compare by channel before making any claim about staffing.')
 ]},
 {id:'DA-203',project:'support',title:'Publish channel SLA comparison & handoff',owner:'Aditi · Reporting analyst',due:1005,estimate:'75–105 min',app:'reporting',source:SUPPORT_SUMMARY,filename:'meridian-support-channel-summary.csv',requires:['DA-202'],brief:'Use this deduplicated channel-level summary to create a report for the Support lead. Compare channel rates, not raw breach counts. Each summary row is one channel. The dashboard overall-average tile is unweighted; use your verified ticket-level result for the overall KPI. Show sample sizes and the missing-data caveat, and recommend what to investigate. Support leadership owns staffing. A short findings presentation is optional; the saved report and handoff are the deliverables.',steps:[
  number('Identify the highest channel breach rate (%)',50,'Compare the supplied breach_pct values by channel.'),
  verify('Build and save a channel SLA comparison in Dashboard Studio','support-dashboard','Import the supplied summary, select channel and breach_pct, Average, bar or column, remove filters and save a named report. A saved matching report is required.'),
  note('Send a stakeholder-ready analyst handoff',[['Names Phone as the highest observed rate',/phone/i],['States its 50% rate and small eligible sample',/50\s*%|50\s*percent/i],['Mentions the missing-response caveat',/missing|excluded|no recorded/i],['Suggests investigation instead of owning staffing decisions',/investigat|follow.up|confirm|sample|owner|staffing/i]],'Use the measured comparison, mention two eligible Phone tickets and the missing timestamp, and recommend a next validation step.',20,
   'Phone had the highest observed breach rate at 50%, but it is based on just two eligible tickets; Email was 33.33% and Chat was 0%. One closed ticket has no recorded response time. I recommend comparing a longer complete period and queue mix with Support Operations before the lead decides staffing changes.')
 ]}
]:[
 {id:'DEV-101',title:'Stand-up & clarify the tickets',owner:'Rohan · Engineering lead',due:30,estimate:'20–30 min',app:'team',brief:'Meridian Service Desk is in Sprint 04. You own two existing defects. The BA has clarified scope: do not redesign the whole app or add unrelated authentication, payment or notification features.',steps:[
  choice('Commit to the release scope',['Implement AV-101 input validation and AV-102 status filtering','Build authentication, payments and a new design first','Skip requirements and rewrite the database'],0,'Correct. A junior engineer protects the agreed release scope.'),
  choice('Choose which issue to investigate first',['Cosmetic layout because it is visible','AV-101 invalid input, since it allows invalid records','Feature request unrelated to the sprint'],1,'Data integrity is the higher-priority defect.'),
  note('Post your stand-up: today’s plan, evidence and blocker/risk',[/av-?101|validat/i,/av-?102|filter/i,/test|reproduc|qa/i,/risk|block|depend|confirm/i],'Mention both tickets, how you will verify them, and a blocker or risk.',14)
 ]},
 {id:'DEV-102',title:'Reproduce and document the defects',owner:'Meera · QA engineer',due:105,estimate:'45–75 min',app:'api',requires:['DEV-101'],brief:'Use the existing starter revision, not your edited draft, to reproduce known failures. Record the real API status and the failing requirement before implementing a fix.',steps:[
  verify('Run the regression suite on the original starter revision','baseline','The simulator executes the nine API checks on the original code snapshot, without overwriting your draft.'),
  note('Write reproduction steps for AV-101',[/post/i,/\/api\/tickets/i,/blank|space|empty/i,/400/i,/201/i],'Include method/path, blank or all-space title, expected HTTP 400 and observed starter HTTP 201.',14),
  note('Write an AV-102 defect report with expected and actual behavior',[/get/i,/\/api\/tickets/i,/status/i,/resolved|open/i,/all|unfilter/i],'Describe GET /api/tickets, the status parameter, which records should be returned and the actual unfiltered result.',14)
 ]},
 {id:'DEV-103',title:'Fix input validation',owner:'Rohan · Engineering lead',due:195,estimate:'60–90 min',app:'editor',requires:['DEV-102'],brief:'Implement AV-101 in the existing backend. Trim title and description and enforce the SRS limits before INSERT. Save the code; use regression to verify the changed source.',steps:[
  choice('Choose the required validation boundary',['Title 1–100 characters and description 1–500 after trim','Accept blank strings; database checks only NULL','Validate in the UI only; API accepts anything'],0,'The server must validate both trimmed fields and reject invalid input with HTTP 400.'),
  verify('Verify AV-101 on your current backend source','validation','Open the code editor and implement AV-101. Re-run the actual API regression against your saved source; FR-03 must pass.'),
  note('Write your pull-request summary and boundary tests',[/trim|whitespace/i,/400/i,/100/i,/500/i,/test|boundary|regression/i],'Describe trimming, HTTP 400, both maximum lengths and the boundary cases you tested.',14)
 ]},
 {id:'DEV-104',title:'Fix status filter integration',owner:'Nisha · Frontend engineer',due:345,estimate:'75–100 min',app:'editor',requires:['DEV-103'],brief:'AV-102 requires the frontend dropdown and backend filter to agree. Use the API Client or code editor. Maintain the existing API contract; All must still show the complete list.',steps:[
  choice('How should an Open/Resolved filter be applied?',['Filter by status in the API using a parameterized query and pass the selected status from the UI','Hide random rows in CSS','Change all stored rows to Resolved'],0,'Use a parameterized predicate for allowed statuses and preserve All behavior.'),
  verify('Run the actual API regression on your current draft','apiAll','All nine API checks, including FR-06, must pass. If not, use the returned failure evidence to debug.'),
  verify('Run the customer acceptance checks on the actual UI','uat','The complete API and four browser acceptance checks must pass, including UI-04. The checks run against your current saved frontend and backend.')
 ]},
 {id:'DEV-105',title:'Incident: staging service unreachable',owner:'Kabir · DevOps',due:390,estimate:'45–75 min',app:'devops',event:'incident',brief:'URGENT: the simulated staging endpoint is unreachable. The trainee must reproduce the failure, inspect logs, correct the local Docker mapping, then verify health without deleting data volumes. This is a browser simulation, not real deployment.',steps:[
  choice('First response to the staging issue',['Delete all volumes and images immediately','Reproduce endpoint failure, inspect container status and logs','Restart everything repeatedly without checking evidence'],1,'Investigate first. Preserve the database and avoid destructive recovery.'),
  verify('Complete the existing Docker incident lab and check health','docker','Open Docker / DevOps. Reproduce failing health, inspect logs, correct configuration, restart/recreate and verify the endpoint. The actual lab must report complete and healthy.'),
  note('Send an incident communication update',[/port|mapping/i,/log|curl/i,/health|200/i,/volume|data|preserv/i],'Explain the port mapping root cause, evidence, restored health and data preservation.',14)
 ]},
 {id:'DEV-106',title:'Release review & engineering handoff',owner:'Rohan and Meera',due:495,estimate:'45–60 min',app:'mail',requires:['DEV-104','DEV-105'],brief:'QA needs verified evidence, not a statement that the feature works. Run the complete regression again after both tickets are fixed. The lead owns real approval and deployment.',steps:[
  verify('Re-run current-source API and UI release checks','uat','All 13 checks must pass on the current code. Previously passing checks are cleared automatically when source changes.'),
  choice('Decide the release recommendation',['Deploy to real production immediately because one check passed','Recommend review of the tested simulated draft; lead approves real deployment','Ignore acceptance checks and send the code alone'],1,'Correct. Passing training tests does not authorize production deployment.'),
  note('Write the release handoff: tickets, evidence, incident, next step',[/av-?101|validat/i,/av-?102|filter/i,/9\s*\/\s*9|13\s*\/\s*13|nine|regression/i,/4\s*\/\s*4|13\s*\/\s*13|four|acceptance/i,/health|port|incident/i,/review|approval|lead/i],'Include both tickets, API/UI test evidence, the staging incident and the human review requirement.',24)
 ]}
];
const managerNote=analyst?{min:12,hint:'Mention the validation in progress, that numbers are not final, and when you will update.',
 criteria:[['Says validation or reconciliation is still in progress',/audit|validat|reconcil/i],['Says the numbers are not final or ready',/not final|prelim|hold|pending|not ready/i],['Says when you will update next',/next|by|update|time/i]],
 model:'I am still validating the refund data, so the numbers are not final and I would rather not quote a figure yet. The audit of repeated order rows is under way and I will send the next update within the hour. If you need something sooner, I can share what has been checked so far and what is still open.'}:null;
const activeTasks=()=>tasks.filter(t=>!t.project||state.nextProjectStarted);
const miniTotal=()=>activeTasks().reduce((n,t)=>n+t.steps.length,0);
const fresh=()=>({shiftId:globalThis.crypto?.randomUUID?.()||Date.now().toString(36),mode:'real',elapsed:0,since:0,started:false,selected:tasks[0].id,answers:{},finished:{},events:{},log:[]});
let state=read(key,fresh());
if(!state||typeof state!=='object'||!state.answers||!state.finished||!state.events||!Array.isArray(state.log))state=fresh();
if(!state.shiftId)state.shiftId=globalThis.crypto?.randomUUID?.()||Date.now().toString(36);
// Retain elapsed workplace time and evidence when moving legacy accelerated shifts to real time.
if(state.mode!=='real'){
 const now=Date.now(),running=Boolean(state.resumeClock??state.since);
 state.elapsed=state.elapsed*510/120;
 state.since=running?now:0;state.mode='real';
 try{localStorage.setItem(key,JSON.stringify(state));}catch{}
}
const checkpoint=window.AvighnaCheckpoint;
if(checkpoint)checkpoint.restoreClock(state);
let backgroundPaused=false,lastClockSave=Date.now();
let busy=false,warning='',notice='',noticeTarget='',timer;
const reviews=new Map(); // open self-review panels; memory only, so a reload returns to the draft
const resumeHint='Resume the clock to submit.';
const span=(mode)=>mode==='real'?510:120;
const virtual=()=>Math.max(0,(state.elapsed+(state.since?Math.max(0,Date.now()-state.since):0))/60000*510/span(state.mode));
const clock=m=>{const elapsed=Math.floor(Math.max(0,m)),nextDay=analyst&&state.nextProjectStarted&&elapsed>=state.nextProjectStart;const total=540+(nextDay?elapsed%510:elapsed);return (nextDay?'Day '+(Math.floor(elapsed/510)+1)+' · ':'')+String(Math.floor(total/60)%24).padStart(2,'0')+':'+String(total%60).padStart(2,'0')+(total>=1440?' +'+Math.floor(total/1440)+'d':'');};
function persistClock(){checkpoint?.advanceClock(state);lastClockSave=Date.now();try{localStorage.setItem(key,JSON.stringify(checkpoint?checkpoint.snapshotClock(state,backgroundPaused):state));warning='';}catch{warning='Progress could not be saved in this browser.';}}
function save(){persistClock();document.dispatchEvent(new Event('avighna:workday-updated'));}
function addLog(msg){state.log.unshift({at:Math.round(virtual()),msg});state.log=state.log.slice(0,120);}
const done=t=>Boolean(state.finished[t.id]);
const selfReviewed=t=>t.steps.some((_,i)=>record(t,i).reviewVersion===3);
const record=(task,i)=>state.answers[task.id+':'+i]||(state.answers[task.id+':'+i]={value:'',attempts:0,passed:false,feedback:''});
const available=t=>state.started&&(!t.project||state.nextProjectStarted)&&(!t.event||!!state.events[t.event])&&(t.requires||[]).every(id=>state.finished[id]);
const deadline=t=>t.project?t.due+(state.nextProjectStart||510)-510:t.event&&state.events[t.event]?state.events[t.event].due:t.due;
function trigger(){
 if(!state.started||!state.since)return;
 const now=virtual();
 if(!state.events.manager&&(now>=120||state.finished[tasks[1].id])){
  state.events.manager={at:now,due:now+30,response:'',done:false};
  addLog('Analytics lead requested an unplanned stakeholder status update.');notice='New: manager has requested an urgent update.';noticeTarget='.av-shift-interrupt';save();
 }
 if(!state.events.incident&&(now>=255||state.finished[tasks[2].id])){
  state.events.incident={at:now,due:now+75};addLog(tasks[4].title+' assigned.');notice='Urgent incident assigned. Reprioritize your work.';noticeTarget='.av-shift-incident';save();
 }
}
function completedAll(){return activeTasks().every(done)&&!!state.events.manager?.done;}
function nextProjectReady(){return analyst&&!state.nextProjectStarted&&completedAll();}
function startNextProject(){if(!nextProjectReady())return;state.nextProjectStart=Math.max(510,Math.ceil(virtual()/510)*510);state.elapsed=state.nextProjectStart*60000;state.since=Date.now();state.nextProjectStarted=true;backgroundPaused=false;state.selected='DA-201';notice='New assignment · Customer Support SLA project';noticeTarget='.av-shift-meta';addLog('Customer Support SLA project started · distinct second workday');save();render();}
const paused=()=>state.started&&!state.since&&!completedAll();
function launch(app){
 if(!app)return;
 closePanel();
 if(analyst){
  if($('desk')?.hidden)$('open')?.click();
  document.dispatchEvent(new CustomEvent('avighna:open-coached-app',{detail:app}));
 }else{
  if(!$('devOffice')?.hidden)$('devDesk')?.click();
  const aliases={team:'teamChat',api:'apiClient'};
  const platform=window.AvighnaWorkstation;
  if(app==='devops'){if(window.AvighnaWorkdayBridge?.openIncident)window.AvighnaWorkdayBridge.openIncident();else platform?.launch('devops');}
  else if(app==='api'){const icon=document.querySelector('#devDesktopIcons [data-app="apiClient"],#devDesktopIcons [data-app="api"]');if(icon)platform?.launch(icon.dataset.app);else platform?.launch('editor');}
  else if(app==='team'){const icon=[...document.querySelectorAll('#devDesktopIcons [data-app]')].find(x=>/team chat/i.test(x.textContent));platform?.launch(icon?.dataset.app||'mail');}
  else platform?.launch(aliases[app]||app);
 }
}
function saveSource(task){
 const old=window.AvighnaAnalystCsv?.list().find(x=>x.name===task.filename&&x.body===task.source);
 const name=old?.name||window.AvighnaAnalystCsv?.save(task.source,task.filename);
 return name?'Available in File Explorer → Downloads: '+name:'Could not save source. You can still view the CSV in this assignment.';
}
function query(csv,alternate,statement){
 return new Promise((resolve,reject)=>{
  let worker,timer;const results=[];
  const close=()=>{clearTimeout(timer);worker?.terminate();};
  // Reuse the local SQLite runtime for the changed-sample check, then terminate it.
  // A slower device may need longer for the first SQL engine load; the timeout is still bounded.
  const send=data=>{clearTimeout(timer);timer=setTimeout(()=>{close();reject(Error('Local SQL runner timed out. Retry the same query.'));},30000);worker.postMessage({csv:data,sql:statement});};
  try{worker=new Worker('./career-sql-worker.js');
   worker.onmessage=({data:r})=>{if(r?.error){close();reject(Error(r.error));return;}results.push(r);if(results.length===1)send(alternate);else{close();resolve(results);}};
   worker.onerror=()=>{close();reject(Error('SQLite worker unavailable; reload and retry.'));};
   send(csv);
  }catch(e){close();reject(e);}
 });
}
const normalizeCsv=s=>String(s??'').trim().replace(/\r/g,'');
async function checkNative(kind){
 if(kind==='dashboard'||kind==='support-dashboard'){
  const reports=read('avighna.powerbi.practice.recent.v1',[]);
  const support=kind==='support-dashboard',source=support?SUPPORT_SUMMARY:SUMMARY,aggregate=support?'Average':'Sum';
  const r=Array.isArray(reports)&&reports.find(x=>normalizeCsv(x.csv)===normalizeCsv(source)&&String(x.group)==='0'&&String(x.metric)==='3'&&x.agg===aggregate&&['bar','column'].includes(x.chart)&&(!x.filter||x.filter==='all'||x.filter==='All'));
  if(!r)throw Error('No saved chart with the required source and settings was found. Import the provided summary, use '+(support?'channel / breach_pct / Average':'region / net_paid / Sum')+' / bar or column, remove filters, then Save.');
  return 'Saved report: '+r.name+' · correct source, grouping, metric and chart.';
 }
 const bridge=window.AvighnaWorkdayBridge;
 if(!bridge)throw Error('Engineering runtime is still loading. Try again.');
 if(kind==='docker'){
  const s=bridge.docker();
  if(!s?.incidentComplete||!s.healthy)throw Error('Docker lab must reproduce the failure, inspect logs, repair the mapping and report healthy.');
  return 'Docker training engine: incident complete and endpoint healthy.';
 }
 const result=await bridge.run(kind);
 if(!Array.isArray(result)||!result.length)throw Error('No test evidence returned. Retry when the runtime is ready.');
 const passed=result.filter(x=>x.pass).length,summary=passed+'/'+result.length+' checks passed. ';
 const failures=result.filter(x=>!x.pass).map(x=>x.key+' '+x.actual).join(' · ');
 if(kind==='baseline'){
  if(!result.some(x=>x.key==='FR-03'&&!x.pass)||!result.some(x=>x.key==='FR-06'&&!x.pass))throw Error('Starter failures could not be reproduced. '+summary+failures);
  return summary+'Starter defects reproduced: '+failures;
 }
 if(kind==='validation'&&!result.some(x=>x.key==='FR-03'&&x.pass))throw Error(summary+failures);
 if(kind==='apiAll'&&(result.length!==9||passed!==9))throw Error(summary+failures);
 if(kind==='uat'&&(result.length!==13||passed!==13))throw Error(summary+failures);
 return summary+(kind==='validation'?'AV-101 (FR-03) passed.': 'Current-source verification passed.')+(failures?' Remaining: '+failures:'');
}
async function grade(step,value){
 if(step.type==='choice'){if(String(value)!==String(step.correct))throw Error('Not accepted. '+(step.correct===undefined?'Reconsider the decision.':'Review the scenario and select the action that protects quality and scope.'));return step.feedback;}
 if(step.type==='number'){
  const raw=String(value).trim().replace(/[₹,%\s]/g,'');if(!/^-?\d+(\.\d+)?$/.test(raw)||Math.abs(Number(raw)-step.value)>0.015)throw Error(step.hint);
  return 'Verified against the supplied data: '+Number(raw).toLocaleString('en-IN')+'.';
 }
 if(step.type==='note'){
  const text=String(value).trim();
  if(text.split(/\s+/).length<step.min||step.criteria.some(r=>!r.test(text)))throw Error(step.hint+' Write at least '+step.min+' words.');
  return 'Practice rubric matched the required evidence points. A human reviewer would still assess accuracy, clarity and judgment.';
 }
 if(step.type==='sql'){
  if(!String(value).trim())throw Error('Enter a read-only SQL SELECT or WITH query.');
  const [one,two]=await query(step.source,step.alt,value);
  const scalar=r=>r.rows?.length===1&&r.columns?.length===1&&typeof r.rows[0][0]==='number'?r.rows[0][0]:NaN;
  if(!Number.isFinite(scalar(one))||Math.abs(scalar(one)-step.value)>0.015)throw Error('Source result did not match. Received: '+JSON.stringify(one.rows).slice(0,180)+'. '+step.hint);
  if(!Number.isFinite(scalar(two))||Math.abs(scalar(two)-step.altValue)>0.015)throw Error('Source result matched, but the changed sample did not. Use the rows rather than a fixed answer. '+step.hint);
  return 'SQLite verified both source and changed sample. Source result: '+Number(scalar(one).toFixed(4))+'.';
 }
 if(step.type==='verify')return checkNative(step.kind);
 throw Error('Unknown work item.');
}
const dialog=make('dialog',undefined,'av-shift-dialog');dialog.id='avighnaWorkday';dialog.setAttribute('aria-label','AVIGHNA workday');
const shell=make('div',undefined,'av-shift-shell');dialog.append(shell);document.body.append(dialog);
const floating=button('Workday',openPanel,'av-shift-float');floating.hidden=true;document.body.append(floating);
function openPanel(){if(state.started)trigger();render();if(!dialog.open)dialog.showModal();checkpoint?.overlay({assignment:state.selected});floating.hidden=true;if(notice)reveal(dialog.querySelector(noticeTarget));}
function reveal(element,heading=element){
 if(!element)return;
 heading.tabIndex=-1;heading.focus({preventScroll:true});element.scrollIntoView({block:'start'});
}
// A newly chosen assignment starts at its top, with focus on its heading.
function openTask(id){
 state.selected=id;if(id===tasks[4].id)notice='';save();render();checkpoint?.overlay({assignment:id});
 const meta=dialog.querySelector('.av-shift-meta');reveal(meta,meta?.nextElementSibling);
}
function showAlert(){
 if(noticeTarget==='.av-shift-incident'){openTask(tasks[4].id);return;}
 render();reveal(dialog.querySelector(noticeTarget));
}
function closePanel(){if(dialog.open)dialog.close();checkpoint?.overlay({assignment:null});updateClock();}
dialog.addEventListener('close',()=>{notice='';checkpoint?.overlay({assignment:null});updateClock();});
dialog.addEventListener('keydown',e=>e.stopPropagation());
dialog.addEventListener('keyup',e=>e.stopPropagation());
function start(){state.started=true;state.mode='real';state.since=Date.now();addLog('Workday started · real-time shift');save();render();if(analyst&&new URLSearchParams(location.search).has('workplace')){closePanel();document.dispatchEvent(new Event('avighna:workday-updated'));}}
function pause(){if(busy||completedAll())return;backgroundPaused=false;if(state.since){state.elapsed+=Math.max(0,Date.now()-state.since);state.since=0;addLog('Training clock paused.');}else{state.since=Date.now();addLog('Training clock resumed.');}save();render();}
function status(t){return done(t)?(selfReviewed(t)?(state.finished[t.id].late?'Late · complete':'Complete'):state.finished[t.id].late?'Late · verified':'Verified'):!available(t)?(t.event?'Awaiting alert':'Blocked'):virtual()>deadline(t)?'Overdue':t.steps.some((_,i)=>record(t,i).passed)?'In progress':'Assigned';}
function updateClock(){
 const active=activeTasks(),completed=active.filter(done).length;
 floating.hidden=workplaceMode||!state.started||dialog.open;
 if(workplaceMode){const badge=$('day');if(badge)badge.textContent='WORKING DAY '+String(state.nextProjectStarted?Math.floor(virtual()/510)+1:1).padStart(2,'0');}
 const shiftClock=$('workplaceClock');if(shiftClock)shiftClock.textContent=clock(virtual())+' · '+(completedAll()?'Shift complete':paused()?'Paused':completed+'/'+active.length+' assignments');
 floating.textContent=(notice||'Workday')+' · '+clock(virtual())+' · '+completed+'/'+active.length;floating.title=notice||'Open workday assignments';
 const time=$('avShiftClock');if(time)time.textContent=clock(virtual())+(completedAll()?' · Finished':state.since?'':' · Paused')+(virtual()>(state.nextProjectStarted?state.nextProjectStart+510:510)?' · Overtime':'');
 const alert=$('avShiftNewAlert');if(alert){alert.hidden=!notice;const text=alert.firstChild;if(text.textContent!==notice)text.textContent=notice;}
 const summary=$('avShiftProgress');if(summary){const onTime=active.filter(t=>done(t)&&!state.finished[t.id].late).length;summary.textContent=completed+'/'+active.length+' assignments · '+active.reduce((n,t)=>n+t.steps.filter((_,i)=>record(t,i).passed).length,0)+'/'+miniTotal()+' subtasks · '+onTime+' on time';}
 for(const t of tasks){
  const item=dialog.querySelector('[data-shift-task="'+t.id+'"] .av-shift-state');
  if(item){item.textContent=status(t);item.dataset.state=status(t);}
 }
 const selected=tasks.find(x=>x.id===state.selected),remaining=$('avShiftRemaining');
 if(remaining&&selected)remaining.textContent=done(selected)?'Submitted at '+clock(state.finished[selected.id].at):'Due '+clock(deadline(selected))+' · '+(virtual()>deadline(selected)?Math.ceil(virtual()-deadline(selected))+' min overdue':Math.max(0,Math.ceil(deadline(selected)-virtual()))+' min remaining');
}
function selfReviewLines(rubric,entry,finalText){
 const labels=rubric.criteria.map(([item])=>item),ticked=Array.isArray(entry.ticked)?entry.ticked:[];
 const lines=['  Self-reviewed (not graded)','  Ticked by learner: '+(ticked.join(' | ')||'None'),'  Not ticked: '+(labels.filter(item=>!ticked.includes(item)).join(' | ')||'None')];
 if(entry.firstNote&&entry.firstNote!==String(finalText).trim())lines.unshift('  First note (before revision): '+entry.firstNote);
 return lines;
}
function report(){
 const lines=['AVIGHNA WORKDAY · '+(analyst?'Data Analyst':'Full Stack Developer'),'Fictional workplace training — not a professional certificate',new Date().toISOString(),'Mode: '+state.mode,'Virtual time: '+clock(virtual()),(analyst?'Assignments completed: ':'Assignments verified: ')+activeTasks().filter(done).length+'/'+activeTasks().length,'On-time submissions: '+activeTasks().filter(t=>done(t)&&!state.finished[t.id].late).length+'/'+activeTasks().length,'Manager response: '+(state.events.manager?.response||'Not submitted')];
 const manager=state.events.manager;
 if(manager?.done&&manager.reviewVersion===3)lines.push(...selfReviewLines(managerNote,manager,manager.response));
 lines.push('');
 for(const t of activeTasks()){
  lines.push(t.id+' · '+t.title+' · '+status(t)+' · deadline '+clock(deadline(t)));
  t.steps.forEach((s,i)=>{const r=record(t,i);lines.push('  '+(r.passed?(r.reviewVersion===3?'SELF-REVIEWED':'VERIFIED'):'OPEN')+' · '+s.title+' · attempts '+r.attempts, '  Response: '+r.value,'  Review: '+r.feedback);if(r.reviewVersion===3)lines.push(...selfReviewLines(s,r,r.value));});
 }
 lines.push('','ACTIVITY LOG',...state.log.slice().reverse().map(x=>clock(x.at)+' · '+x.msg),analyst?'Self-reviewed notes are checked by the learner against a checklist and model answer; they are not graded. Notes marked VERIFIED were matched by an earlier rule-based rubric. Actual SQL and saved report evidence is checked where specified. No live customer systems were used.':'Notes use a rule-based rubric; actual SQL, saved report and developer lab evidence is checked where specified. No live customer systems were used.');
 const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'})),a=make('a');a.href=url;a.download='AVIGHNA-workday-'+(analyst?'analyst':'developer')+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
// The first submission is kept before the model answer is shown, so a reload cannot replace it.
function openReview(id,entry,text){
 entry.firstNote??=text.trim();reviews.set(id,{ticked:new Set(),focus:true});save();render();
}
function reviewPanel(id,rubric,pending,text,onFinish){
 const home=()=>shell.querySelector('[data-note="'+id+'"]');
 return window.AvighnaNoteReview.panel({
  assessment:window.AvighnaNoteReview.assess(text,rubric),model:rubric.model,ticked:pending.ticked,blocked:paused()?resumeHint:'',reviseClass:'av-shift-secondary',
  onRevise:()=>{if(busy)return;reviews.delete(id);render();home()?.querySelector('textarea')?.focus();},
  onFinish:()=>{if(busy||paused())return;const labels=rubric.criteria.map(([item])=>item).filter(item=>pending.ticked.has(item));reviews.delete(id);onFinish(labels);save();render();home()?.focus();}
 });
}
function showPanel(parent,element,pending){parent.append(element);if(pending.focus&&dialog.open){pending.focus=false;element.focus();}}
function managerDone(response){
 const e=state.events.manager;
 e.response=response;e.done=true;e.completedAt=virtual();addLog(analyst?'Manager update self-reviewed and logged.':'Manager update accepted.');notice='';save();if(completedAll()&&state.since){state.elapsed+=Date.now()-state.since;state.since=0;save();}
}
function renderManager(parent){
 const e=state.events.manager;if(!e)return;
 const box=make('section',undefined,'av-shift-interrupt');box.dataset.note='manager';box.tabIndex=-1;
 box.append(make('strong','Manager interruption · '+(e.done?'Responded':clock(e.due)+' deadline')),make('p',analyst?'Ananya: A stakeholder needs a quick analytics status update now. A full dashboard is not ready. What can you say without compromising quality?':'Rohan: Customer success wants a status update now. They also asked for an unplanned feature. How will you protect the sprint while keeping them informed?'));
 parent.append(box);
 if(e.done){box.append(make('p',e.response),make('small','Response logged at '+clock(e.completedAt)+(e.completedAt>e.due?' · late':'')+(e.reviewVersion===3?' · Self-reviewed':'')));return;}
 let pending=managerNote&&reviews.get('manager');
 if(pending&&!window.AvighnaNoteReview.assess(e.draft||'',managerNote).ready){reviews.delete('manager');pending=null;}
 const input=make('textarea');input.rows=3;input.maxLength=700;input.value=e.draft||'';input.readOnly=!!pending;input.placeholder='Write your concise, professional update…';input.setAttribute('aria-label','Manager interruption response');input.oninput=()=>{e.draft=input.value;save();};
 const feedback=make('p',e.feedback||'','av-shift-feedback');feedback.setAttribute('role','status');
 const send=button(analyst?'Send update for self-review':'Send update',()=>{
  if(paused())return;
  const v=input.value.trim();
  if(managerNote){
   const result=window.AvighnaNoteReview.assess(v,managerNote);
   if(!result.ready){e.feedback=result.message+' '+managerNote.hint;feedback.textContent=e.feedback;save();return;}
   e.draft=input.value;e.feedback='';openReview('manager',e,v);return;
  }
  const rules=[/ticket|av-?10|sprint/i,/scope|defer|backlog|prioriti/i,/test|qa|evidence/i,/next|update|by/i];
  if(v.split(/\s+/).length<12||rules.some(r=>!r.test(v))){e.feedback='Mention the sprint tickets, how to handle the new scope, verification and the next update.';feedback.textContent=e.feedback;save();return;}
  managerDone(v);render();
 });
 send.disabled=paused()||!!pending;
 box.append(input,send);
 if(paused()&&!pending)box.append(make('small',resumeHint,'av-shift-paused'));
 box.append(feedback);
 if(pending)showPanel(box,reviewPanel('manager',managerNote,pending,e.draft||'',labels=>{e.ticked=labels;e.reviewVersion=3;managerDone((e.draft||'').trim());}),pending);
}
function settle(task){
 if(task.steps.every((_,j)=>record(task,j).passed)&&!done(task)){state.finished[task.id]={at:virtual(),late:virtual()>deadline(task)};addLog(task.id+' completed.');}
 trigger();
 if(completedAll()&&state.since){state.elapsed+=Date.now()-state.since;state.since=0;addLog('Workday completed.');}
}
function render(){
 const head=make('header',undefined,'av-shift-head'),title=make('div');title.append(make('small',analyst?'AVIGHNA / ANALYTICS':'AVIGHNA / ENGINEERING'),make('h2',workplaceMode?'Your assignment':'Your workday'));
 const headActions=make('div',undefined,'av-shift-actions');
 if(state.started){const time=make('strong','', 'av-shift-clock');time.id='avShiftClock';headActions.append(time);if(!completedAll())headActions.append(button(state.since?'Pause':'Resume',pause,'av-shift-secondary'));if(nextProjectReady())headActions.append(button('Start next workday · Support SLA',startNextProject,'av-shift-secondary'));}
 headActions.append(button('Close',closePanel,'av-shift-secondary'));head.append(title,headActions);
 shell.replaceChildren(head);
 if(!state.started){
  const startbox=make('section',undefined,'av-shift-start');startbox.append(make('h3','Monday · 09:00–17:30'),make('p','Six connected initial assignments, '+miniTotal()+' '+(analyst?'subtasks':'assessed subtasks')+', a stand-up, interruptions and an incident. Work in the existing office tools and deliver evidence to your team. Work at real-time speed; overdue work is recorded, not locked.'),make('p',analyst?'Client: Meridian Retail · refund and revenue reporting':'Client: Meridian Facilities · Service Desk Sprint 04'));
  const options=make('div',undefined,'av-shift-start-options');
  const item=make('div');item.append(make('h3','Real-time workday'),make('p','One real minute is one workplace minute. Includes a suggested lunch break.'),button('Start shift',start));options.append(item);
  startbox.append(options,make('small','Your progress is saved in this browser. Your clock pauses when you leave and continues when you return.'));shell.append(startbox);return;
 }
 const top=make('div',undefined,'av-shift-overview');const progress=make('strong');progress.id='avShiftProgress';top.append(progress,make('small','09:00–17:30 · Lunch target 12:30–13:00 · '+'Real time'),button('Download work log',report,'av-shift-secondary'));shell.append(top);
 // The alert lives in the sticky header, so it stays in view wherever the learner has scrolled.
 const alert=make('div',undefined,'av-shift-alert av-shift-new');alert.id='avShiftNewAlert';alert.hidden=!notice;alert.setAttribute('role','status');alert.append(make('span',notice),button('Show',showAlert,'av-shift-secondary'));head.append(alert);

 if(warning)shell.append(make('p',warning,'av-shift-alert'));
 const layout=make('div',undefined,'av-shift-layout'),list=make('nav',undefined,'av-shift-list'),detail=make('section',undefined,'av-shift-detail');
 list.setAttribute('aria-label','Work assignments');
 for(const t of (workplaceMode?activeTasks().filter(t=>available(t)||done(t)):activeTasks())){
  const b=button('',()=>openTask(t.id),'av-shift-task');b.dataset.shiftTask=t.id;b.setAttribute('aria-current',String(t.id===state.selected));
  b.append(make('small',t.id+' · '+(t.event?'Incident':clock(t.due))),make('strong',t.title),make('span',status(t),'av-shift-state'));list.append(b);
 }
 const reset=button('Restart workplace assignments',()=>{if(busy||!confirm('Restart all workplace assignment clocks and evidence, including the follow-up project? Your original career curriculum, code and files will remain.'))return;state=fresh();reviews.clear();notice='';if(workplaceMode)start();else{save();render();}},'av-shift-secondary');list.append(reset);
 layout.append(list,detail);shell.append(layout);
 renderManager(detail);
 const task=activeTasks().find(t=>t.id===state.selected)||tasks[0];
 if(state.events.incident&&!done(tasks[4])&&task!==tasks[4]){
  const urgent=make('div',undefined,'av-shift-incident');urgent.append(make('strong','Incident alert · due '+clock(state.events.incident.due)),make('p','Your current work is still due. Consider the priority and communicate any delay.'),button('Open incident',()=>openTask(tasks[4].id)));detail.append(urgent);
 }
 const meta=make('p',task.id+' · '+task.owner+' · Estimate '+task.estimate,'av-shift-meta');
 const remaining=make('p','','av-shift-timeleft');remaining.id='avShiftRemaining';
 detail.append(meta,make('h3',task.title),remaining,make('p',task.brief,'av-shift-brief'));
 if(!available(task)&&!done(task)){
  detail.append(make('p',task.event?'Await the incident alert. It arrives during the shift or after the initial technical assignment is complete.':'Blocked by '+task.requires.join(', ')+'. Complete the dependency first.','av-shift-alert'));updateClock();return;
 }
 const tools=make('div',undefined,'av-shift-actions');
 tools.append(button('Open '+({teamChat:'Team Chat',team:'Team Chat',prep:'Data Prep',analysis:'Code Editor',reporting:'Dashboard Studio',mail:'Mail',api:'API Client',editor:'Code Editor',devops:'Docker / DevOps'}[task.app]||'workstation'),()=>launch(task.app),'av-shift-secondary'));
 if(task.source){
  const source=make('details',undefined,'av-shift-source');source.append(make('summary','Source attachment · '+task.filename),make('pre',task.source));
  const sf=make('p','','av-shift-feedback');sf.setAttribute('role','status');source.append(button('Save to virtual Downloads',()=>{sf.textContent=saveSource(task);},'av-shift-secondary'),button('Copy CSV',async()=>{try{await navigator.clipboard.writeText(task.source);sf.textContent='Copied. Paste the CSV into your tool.';}catch{sf.textContent='Clipboard unavailable. Select the CSV above and copy it manually.';}},'av-shift-secondary'),sf);
  detail.append(source);
  if(task.id==='DA-104'||task.id==='DA-203')tools.append(button('Load summary in Dashboard Studio',()=>{
   launch('reporting');setTimeout(()=>{const root=$('dashboardStudio')?.shadowRoot;if(!root)return;if(!root.getElementById('biWelcome')?.hidden)root.getElementById('biWelcomeNew')?.click();if(root.getElementById('dataSource')?.hidden)root.getElementById('getData')?.click();const input=root.getElementById('csv');if(input){input.value=task.source;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();}},200);
  },'av-shift-secondary'));
 }
 detail.append(tools);
 task.steps.forEach((step,i)=>{
  const rec=record(task,i),card=make('section',undefined,'av-shift-step'),heading=make('div',undefined,'av-shift-step-heading');
  const id=task.id+':'+i,selfReview=step.type==='note'&&!!step.model,passedLabel=rec.reviewVersion===3?'Self-reviewed':'Verified';
  card.dataset.note=id;card.tabIndex=-1;
  let pending=selfReview&&!rec.passed&&reviews.get(id);
  if(pending&&!window.AvighnaNoteReview.assess(rec.value,step).ready){reviews.delete(id);pending=null;}
  heading.append(make('h4',(i+1)+'. '+step.title),make('span',rec.passed?passedLabel:'Pending',rec.passed?'av-shift-pass':'av-shift-pending'));card.append(heading);
  let input;
  if(step.type==='choice'){input=make('select');input.setAttribute('aria-label',step.title);const blank=make('option','Choose your response');blank.value='';input.append(blank);step.options.forEach((o,j)=>{const opt=make('option',o);opt.value=String(j);input.append(opt);});}
  else if(step.type==='note'||step.type==='sql'){input=make('textarea');input.rows=step.type==='sql'?4:3;input.maxLength=step.type==='sql'?8000:1400;input.placeholder=step.type==='sql'?'SELECT … FROM case_source':'Write your professional response…';input.setAttribute('aria-label',step.title);if(step.type==='sql')input.classList.add('av-shift-code');}
  else if(step.type==='number'){input=make('input');input.type='text';input.inputMode='decimal';input.placeholder='Enter calculated value';input.setAttribute('aria-label',step.title);}
  if(step.type==='sql'&&analyst&&input){
   const importSaved=button('Use saved SQL from Code Editor',()=>{const files=window.AvighnaAnalystCode?.mailFiles?.().filter(f=>f.kind==='sql')||[];if(!files.length){feedback.textContent='Save a SQL file in the Code Editor first.';return;}const select=make('select');select.setAttribute('aria-label','Select your saved SQL');for(const f of files){const op=make('option',f.name);op.value=f.id;select.append(op);}const attach=button('Use this query',()=>{const f=files.find(x=>x.id===select.value);if(f){input.value=f.body;rec.value=f.body;save();select.remove();attach.remove();}});card.append(select,attach);},'av-shift-secondary');card.append(importSaved);
  }
  if(step.type==='note'&&analyst&&input){
   const useDoc=button('Use saved document',()=>{const files=[...(window.AvighnaAnalystWord?.mailFiles?.()||[]),...(window.AvighnaAnalystNotes?.mailFiles?.()||[])];if(!files.length){feedback.textContent='Create a document or text note and save it in your virtual files first.';return;}const select=make('select');select.setAttribute('aria-label','Choose saved document');for(const f of files){const op=make('option',f.name);op.value=f.id;select.append(op);}const attach=button('Use document text',()=>{const f=files.find(x=>x.id===select.value);if(f){input.value=String(f.plain||f.body||'').slice(0,1400);rec.value=input.value;save();select.remove();attach.remove();}});card.append(select,attach);},'av-shift-secondary');card.append(useDoc);
  }
  if(input){input.value=rec.value;input.disabled=rec.passed||busy;if(pending)input.readOnly=true;input.oninput=()=>{rec.value=input.value;save();};card.append(input);}
  if(step.type==='verify'||step.type==='sql')card.append(make('small',step.type==='verify'?step.hint:'Read-only SQLite · table case_source · your query is also checked on a changed sample.'));
  const feedback=make('p',rec.feedback||'', 'av-shift-feedback');feedback.setAttribute('role','status');
  const check=button(rec.passed?passedLabel:step.type==='verify'?'Verify actual work':step.type==='sql'?'Run and verify query':selfReview?'Submit for self-review':'Submit for review',async()=>{
   if(busy||rec.passed||paused())return;
   if(selfReview){
    rec.attempts++;
    const result=window.AvighnaNoteReview.assess(rec.value,step);
    if(!result.ready){rec.feedback=result.message+' '+step.hint;feedback.textContent=rec.feedback;save();return;}
    rec.feedback='';openReview(id,rec,rec.value);return;
   }
   busy=true;check.disabled=true;if(input)input.disabled=true;feedback.textContent='Reviewing evidence…';
   rec.attempts++;
   try{
    rec.feedback=await grade(step,rec.value);rec.passed=true;addLog(task.id+' / '+(i+1)+' verified.');
    settle(task);
   }catch(err){rec.feedback=err.message||String(err);}
   finally{busy=false;save();if(dialog.open)render();else updateClock();}
  });
  check.disabled=rec.passed||busy||paused()||!!pending;card.append(check);
  if(paused()&&!rec.passed&&!pending)card.append(make('small',resumeHint,'av-shift-paused'));
  card.append(feedback);detail.append(card);
  if(pending)showPanel(card,reviewPanel(id,step,pending,rec.value,labels=>{
   rec.passed=true;rec.reviewVersion=3;rec.ticked=labels;rec.feedback='Self-reviewed and saved in your work log.';addLog(task.id+' / '+(i+1)+' self-reviewed.');settle(task);
  }),pending);
 });
 if(done(task))detail.append(make('p',(selfReviewed(task)?'Assignment complete · ':'Assignment verified · ')+(state.finished[task.id].late?'Submitted after deadline. Reflect on the delay.':'Submitted on time.'),'av-shift-success'));
 if(completedAll()){detail.append(make('p','Workday complete. Download your evidence log for mentor review.','av-shift-success'));if(nextProjectReady())detail.append(button('Start next workday · Customer Support SLA',startNextProject));}
 const log=make('details',undefined,'av-shift-log');log.append(make('summary','Activity log'));for(const e of state.log.slice(0,12))log.append(make('p',clock(e.at)+' · '+e.msg));detail.append(log);
 updateClock();
}
function tick(){
 window.AvighnaAgile?.sync({started:workplaceMode&&state.started,elapsed:virtual(),completed:tasks.filter(done).length});
 checkpoint?.advanceClock(state);if(Date.now()-lastClockSave>=5000)persistClock();
 const before=Object.keys(state.events).length;trigger();
 // While the learner is typing, only the sticky alert changes; "Show" redraws the panel.
 if(Object.keys(state.events).length!==before&&dialog.open&&!busy){const active=document.activeElement;if(!active||!['TEXTAREA','INPUT','SELECT'].includes(active.tagName)&&!active.closest?.('.note-review'))render();}
 updateClock();
}
const entry=button('Start / resume workday',openPanel,'av-shift-entry');entry.id='workdayEntry';
const anchor=analyst?$('open'):$('devDesk');if(anchor)anchor.before(entry);
const dashboardEntry=button('Open workday assignments',openPanel,'av-shift-entry');
if(analyst&&workplaceMode){
 const launcher=document.querySelector('[data-launch="dashboard"]');if(launcher){launcher.querySelector('span:last-child').textContent='Work items';launcher.title='Issued analytics work items and status';}
 const board=make('section',undefined,'av-analytics-tickets');$('app-dashboard')?.prepend(board);
 function renderTickets(){
  board.replaceChildren(make('h2','Meridian · Analytics work items'),make('p','Assigned to you. Only work received through Mail appears here.'));if(nextProjectReady())board.append(button('Start next workday · Customer Support SLA',startNextProject,'av-shift-secondary'));
  for(const column of ['To do','In progress','Done']){
   const section=make('section',undefined,'av-ticket-column');section.append(make('h3',column));
   const visible=tasks.filter(t=>available(t)||done(t)).filter(t=>(done(t)?'Done':t.steps.some((_,i)=>record(t,i).passed)?'In progress':'To do')===column);
   for(const t of visible)section.append(button(t.id+' · '+t.title+' · Due '+clock(deadline(t)),()=>window.AvighnaWorkday.open(t.id),'av-shift-secondary'));
   if(!visible.length)section.append(make('small','No items'));board.append(section);
  }
 }
 document.addEventListener('avighna:workday-updated',renderTickets);setTimeout(()=>{renderTickets();window.AvighnaAgile?.mountReport($('app-dashboard'));},0);
}else if(analyst)$('app-dashboard')?.prepend(dashboardEntry);else $('sprint-board')?.before(dashboardEntry);
window.AvighnaAgileProgress=()=>({items:tasks.filter(t=>available(t)||done(t)).map(t=>({key:t.id,title:t.title,points:({"DA-101":3,"DA-102":3,"DA-103":5,"DA-104":5,"DA-105":5,"DA-106":3,"DA-201":3,"DA-202":5,"DA-203":5})[t.id]||3,done:done(t),status:status(t),owner:t.owner})),bugs:state.events.incident?[{key:"DA-105",title:"Incomplete reporting refresh",priority:"Blocker",verified:done(tasks[4])}]:[]});
if(analyst)window.AvighnaWorkday={
 context(){const task=activeTasks().find(t=>t.id===state.selected)||tasks[0],issued=activeTasks().filter(t=>available(t)||done(t));return {role:'Junior Data Analyst',started:state.started,shiftId:state.shiftId,clock:clock(virtual()),conference:state.started,reviewAvailable:state.started&&(available(tasks[5])||issued.some(t=>t.id==='DA-203')),project:task.project||'retail_reporting',incidentPending:!!state.events.incident&&!done(tasks[4]),completedTaskIds:issued.filter(done).map(t=>t.id),task:{id:task.id,title:task.title,project:task.project||'retail_reporting',filename:task.filename,sender:task.owner,brief:task.brief,deadline:clock(deadline(task)),steps:task.steps.map((s,i)=>({title:s.title,passed:!!state.answers[task.id+':'+i]?.passed,evidence:state.answers[task.id+':'+i]?.passed?s.type==='note'?'Self-reviewed note; not graded':state.answers[task.id+':'+i]?.feedback||'Verified':null}))}};},
 mail(){if(!state.started)return [];
  const direct={recipient:'player',to:'You · Junior Data Analyst',address:'analyst@avighna.test'};
  const messages=tasks.filter(t=>available(t)||done(t)).map(t=>{
   const body=t.brief+'\n\nDue: '+clock(deadline(t));
   return {...direct,id:'shift:'+state.shiftId+':'+t.id,taskId:t.id,sender:t.owner,subject:t.id+' · '+t.title,body,attachments:t.source?[{kind:'csv',name:t.filename,body:t.source}]:[{kind:'txt',name:t.id+'-assignment-brief.txt',body:t.title+'\nAssigned to: '+direct.to+'\n\n'+body}]};
  });
  if(typeof nextProjectReady==='function'&&nextProjectReady())messages.push({...direct,id:'shift:'+state.shiftId+':next-project',taskId:'next-project',sender:'Ananya · Analytics lead',subject:'Next workday · Customer Support SLA project',body:'The retail reporting workday is complete. Your next assignment is a service-response analysis requested by Support Operations. Start the next workday when ready; three connected tickets will arrive through Mail.',attachments:[]});
  if(state.events.manager)messages.push({...direct,id:'shift:'+state.shiftId+':manager',taskId:'manager',sender:'Ananya · Analytics lead',subject:'Urgent analytics status update',body:'Finance needs an update now. A full dashboard is not ready. Please send your individual status update.\n\nDue: '+clock(state.events.manager.due),attachments:[]});
  return [...messages,...(globalThis.AvighnaAgile?.mail()||[])];
 },
 announcements(){if(!state.started)return [];
  const id='shift:'+state.shiftId+':';
  const posts=[{id:id+'standup',channel:'general',author:'Ananya · Analytics lead',text:'Good morning, Analytics team! Daily stand-up today: share progress, your plan and any blockers. Individual assignments will arrive in your own Mail.',time:null}];
  if(state.events.incident)posts.push({id:id+'refresh',channel:'report',author:'Ananya · Incident coordinator',text:'Team update: the reporting refresh is incomplete. Hold publication until the responsible analyst confirms reconciliation. Please flag any dependencies here.'});
  if(available(tasks[5])||done(tasks[5]))posts.push({id:id+'review',channel:'general',author:'Ananya · Analytics lead',text:'Bring verified analysis, source limitations and improvement ideas to your team review. Use your saved dashboard or concise handoff; a slide deck is optional.'});
  return posts;
 },
 source(){const t=tasks.find(t=>t.id===state.selected);return t?.source&&available(t)?{shiftId:state.shiftId,taskId:t.id,filename:t.filename,csv:t.source}:null;},
 open(id){if(id==='next-project'&&nextProjectReady()){openPanel();return dialog.open;}if(id==='manager'&&state.events.manager){openPanel();reveal(dialog.querySelector('.av-shift-interrupt'));return dialog.open;}const task=tasks.find(t=>t.id===id);if(!task||!available(task)&&!done(task))return false;state.selected=id;save();openPanel();reveal(dialog.querySelector('.av-shift-meta'));return dialog.open;},
 currentFeedback(){const t=tasks.find(x=>x.id===state.selected);return t?.steps.map((_,i)=>record(t,i).feedback).filter(Boolean).at(-1)||'';}
};
if(workplaceMode){
 document.body.classList.add('workplace-mode');
 if(!state.started){state.started=true;state.mode='real';state.since=Date.now();addLog('Workday started · real-time shift');save();}
 // Mail is the source of assignments. A quiet clock sits next to the arrival notification.
 if(!state.shiftId)state.shiftId=globalThis.crypto?.randomUUID?.()||Date.now().toString(36);
 document.dispatchEvent(new Event('avighna:workday-updated'));
}
function suspendClock(){if(state.since){checkpoint?.advanceClock(state);state.since=0;backgroundPaused=true;}persistClock();}
document.addEventListener('visibilitychange',()=>{if(document.hidden){suspendClock();}else if(backgroundPaused){backgroundPaused=false;state.since=Date.now();save();updateClock();}});
window.addEventListener('pagehide',suspendClock);
window.addEventListener('pageshow',()=>{if(!document.hidden&&backgroundPaused){backgroundPaused=false;state.since=Date.now();save();updateClock();}});
// Upgrade existing workdays that already completed the analyst handoff but were waiting only on the former PPT check.
if(analyst&&state.started&&!done(tasks[5])&&available(tasks[5])&&tasks[5].steps.every((_,i)=>state.answers[tasks[5].id+':'+i]?.passed)){settle(tasks[5]);save();}
setInterval(tick,1000);updateClock();
// Explicit preview link opens the briefing without starting the clock.
if(new URLSearchParams(location.search).has('workday'))setTimeout(openPanel,150);
})();
