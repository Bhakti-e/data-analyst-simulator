import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCases,loadNoteReview,loadWorkday,read,rows} from './helpers-notes.mjs';

const review=loadNoteReview(),cases=loadCases(),workday=loadWorkday(true);
const notes=workday.tasks.flatMap(task=>task.steps.map((step,i)=>({id:task.id+':'+(i+1),step})).filter(x=>x.step.type==='note'));

// [natural paraphrase, confidently wrong answer]
const caseSamples={
 4:['In March, 9 orders had a refund that settled out of 120 completed orders, so I count each of those orders once however many partial refunds it received.',
    'For March I would use all 13 settled refund events, so the numerator is 13 and we count each partial refund separately against the orders.'],
 5:['The join repeats O101 because it has two tickets, so I will group tickets by order ID first and keep every order with a left join.',
    'I would switch to an inner join so that only orders with support tickets remain, which makes the row count much easier to explain.'],
 6:['After trimming spaces and making the IDs upper case, I accept only a unique order match and put everything else in an exceptions list pending review.',
    'There are still some odd records, so I will use fuzzy matching on similar IDs and delete unmatched events to keep the file tidy.'],
 7:['We know of INR 180 in refunds. Two rows are blank and unreported, while the zero is a real recorded amount that I keep in the sum.',
    'To keep the sheet complete I will replace the blank amounts with zero and then report one clean total across all five records.'],
 8:['My chart compares refund rates for each region next to order volume. North has 12 out of 240 and West has 18 out of 600.',
    'The chart should lead with counts, because West has a higher risk with 18 refunds and North is only responsible for 12 of them.'],
 9:['Both weeks sit at six percent, 48 of 800 and 60 of 1,000, so before raising a quality issue I would check the product mix.',
    'This is clearly a quality problem because the refund rate went up by 12, and the team should be told about it today.'],
 10:['Our data only runs to Sunday 7 pm, so the dashboard is out of date. The on-call data engineer should check the failed refresh.',
    'Good morning, the dashboard is current and everything looks healthy, so please go ahead and use the figures in the Monday meeting.'],
 11:['I will take a stratified sample by channel, 12 online and 8 store, shuffle within each channel and keep the seed so it can be repeated.',
    'I will pick the highest risk refunds from both channels, since those are the ones most likely to reveal something wrong with the process.'],
 12:['The 70 rupee gap matches the two pending items, 40 and 30, but I need to verify their record IDs and settlement status with Finance first.',
    'The totals are now fully reconciled because the amounts add up, and no further confirmation is needed before the file goes to Finance.'],
 13:['West moved from 3% to 4%. A heavier electronics mix could explain some of it, so I would compare rates like for like by category.',
    'Electronics definitely caused the increase in West, so Operations should change how that category is handled and coach the staff there.'],
 14:['The attachment lists case numbers with the reason each was flagged, for our approved internal team only. No names, phone numbers or bank details are included.',
    'To save time I will send the raw export with everything in it, so whoever receives it can call customers directly and sort it out.'],
 15:['This is the value of settled refunds, 12,000, against gross completed order value of 500,000. It is not a share of people or customers.',
    'The slide should simply say that 2.4% of customers were refunded this period, which is easy for the whole audience to understand quickly.'],
 16:['At 0.55% we are over the 0.5 percent threshold, so I am holding the extract until the IDs are corrected and resent.',
    'Only 11 rows are affected, so we can release the extract anyway and fix those identifiers at some point during next week.'],
 17:['I am publishing March version 2, up by 400 from version 1, because two refunds settled before the cutoff but arrived in the April replay.',
    'The simplest fix is to put both refunds in April since that is when they arrived, and leave the published March deck alone.'],
 18:['I report 20 out of 75 complete orders as late, and show the 5 with missing timestamps on their own line, excluded from the rate.',
    'I will use all 80 orders in the calculation and treat the missing timestamps as met, so the service target looks complete.'],
 19:['Open the dated CSV snapshot, rerun the query, and compare the totals with the baseline in the signed reconciliation note in the audit folder.',
    'The results looked correct to me when I ran them, so I will send only a screenshot of the final numbers to the reviewer.'],
 20:['March version 2 is approved. Five records are missing settlement time and were left out of the duration figure, and Operations will follow up on them.',
    'Everything is finished and all duration records are complete, so we can delete the exceptions list and close the whole refunds project today.'],
};
const noteSamples={
 'DA-101:3':['Morning team, I am building the refund report, starting with a check for duplicate rows. I am blocked until Finance confirms the eligible statuses.',
             'Morning team, I am going to make the slides look nicer today and then send the raw figures straight over to everyone.'],
 'DA-102:3':['Two order IDs are repeated and the rows are exactly the same, so I kept the untouched raw export for the audit trail.',
             'I noticed some repeated orders in the export, so I deleted every cancelled line and overwrote the original file with the result.'],
 'DA-103:3':['The refund rate is 30 percent of eligible orders and INR 1,900 was refunded; we cannot say why yet, so I will check reasons.',
             'Refunds are at 25 percent of all rows and the West team is obviously responsible, so Finance should act against them now.'],
 'DA-104:3':['South leads on net paid revenue with 3,050 rupees after refunds; pending and cancelled orders are left out of every region.',
             'North is clearly the best region with the most revenue of all, and every order in the export has been included in it.'],
 'DA-105:3':['We are short by 1,150 rupees, so I have paused the report and asked the upstream team to re-export so I can reconcile.',
             'The new extract arrived fine, so I have published it to the dashboard and will look at anything unusual next month instead.'],
 'DA-106:2':['Refund rate is 30% with INR 1,900 refunded and INR 7,050 net. The refresh is incomplete by INR 1,150, so Finance should hold it while the owner resends.',
             'The refund rate is 30% and everything else is final, so please publish the newest refresh to leadership as soon as you possibly can today.'],
 'DA-106:3':['An automated check should compare unique order counts and control totals before we publish, and stop the release if rows are missing.',
             'In future everyone should simply try to be more careful with the files and pay closer attention when something looks a bit strange.'],
 'DA-201:3':['I found repeated support ticket rows and a blank first response for a closed case; preserve the raw export and ask the source owner to confirm.',
             'I removed records without reading the archive, filled all blanks and overwrote the original spreadsheet to make it look tidy.'],
 'DA-202:3':['The rate of breached first responses is 25 percent among eight eligible closed tickets. Missing and open cases are excluded; Support should verify the timestamps.',
             'I included open tickets and blank responses in the calculation, and I will instruct the managers to immediately change staff schedules.'],
 'DA-203:3':['Phone had the highest breach rate, 50 percent, but only two eligible cases. One missing timestamp was excluded; investigate more complete data with Support.',
             'The best-looking channel is Chat, so we should immediately move everyone there without checking the sample or asking the team.'],
};
const managerSamples=['I am still reconciling the data, so nothing is final yet. I will send an update by three this afternoon with what is confirmed.',
 'Here are the final numbers straight from the export, go ahead and share them with whoever you like because I am sure they are fine.'];

const everything=[
 ...cases.map(job=>({id:'day '+job.day,rubric:job.rubric,model:job.rubric.model,samples:caseSamples[job.day]})),
 ...notes.map(({id,step})=>({id,rubric:step,model:step.model,samples:noteSamples[id]})),
 {id:'manager',rubric:workday.managerNote,model:workday.managerNote.model,samples:managerSamples},
];
const missed=result=>result.items.filter(item=>!item.spotted).map(item=>item.label);

test('covers 17 practice cases, 10 workplace notes and the manager update',()=>{
 assert.equal(cases.length,17);
 assert.equal(notes.length,10);
 assert.equal(everything.length,28);
});

for(const {id,rubric,model,samples} of everything){
 test(id+': model, paraphrase, wrong answer and filler',()=>{
  assert.ok(rubric.criteria.length,'has criteria');
  for(const [label] of rubric.criteria)assert.ok(typeof label==='string'&&label.length>10,'every criterion has a label');
  const sentences=model.split(/(?<=[.!?])\s+/);
  assert.ok(sentences.length>=2&&sentences.length<=4,'model is 2 to 4 sentences, got '+sentences.length);
  assert.ok(!model.includes('—'),'no em dashes');

  const good=review.assess(model,rubric);
  assert.equal(good.ready,true,good.message);
  assert.deepEqual([...missed(good)],[],'model spots all its criteria');
  assert.deepEqual([...good.warnings],[],'model triggers no contradiction');

  const [paraphrase,wrong]=samples;
  assert.equal(review.assess(paraphrase,rubric).ready,true,'paraphrase: '+review.assess(paraphrase,rubric).message);
  const bad=review.assess(wrong,rubric);
  assert.ok(bad.warnings.length||missed(bad).length,'wrong answer gets a warning or an unspotted item');

  for(const filler of [
   'purple elephants juggle quiet umbrellas while seventeen lanterns drift across a sleepy harbour nobody visits anymore honestly speaking friend',
   'asdf qwer zxcv hjkl uiop bnm lorem ipsum dolor sit amet consectetur adipiscing elit sed tempor',
   Array(40).fill('refund').join(' '),
   'refund audit March South control',
   '',
  ]){
   const result=review.assess(filler,rubric);
   assert.equal(result.ready,false,'not ready: '+filler.slice(0,40));
   assert.ok(result.message,'explains why');
  }
 });
}

test('wrong case answers raise contradiction warnings',()=>{
 for(const job of cases)assert.ok(review.assess(caseSamples[job.day][1],job.rubric).warnings.length,'day '+job.day);
});

test('day 4: the two strings seen live',()=>{
 const {rubric}=cases[0];
 const fragment=review.assess('march 9 refund 120 orders count once',rubric);
 assert.equal(fragment.ready,false,'a keyword fragment no longer passes');
 const prose=review.assess('For the month I divided nine refunded orders by the 120 completed ones. An order with several part refunds still only adds one to the top line.',rubric);
 assert.equal(prose.ready,true,prose.message);
 assert.ok(missed(prose).length,'unspotted points are advisory');
 assert.deepEqual([...prose.warnings],[]);
});

test('a negated instruction is not a contradiction',()=>{
 const {rubric}=cases.find(x=>x.day===5);
 assert.deepEqual([...review.assess('Do not use an inner join here because O103 would vanish from the completed order list.',rubric).warnings],[]);
 assert.equal(review.assess('I would use an inner join here so O103 vanishes from the completed order list.',rubric).warnings.length,1);
});

test('normalize handles commas, number words and percent',()=>{
 assert.equal(review.normalize('One Hundred and Twenty orders,  1,150 and nine per cent'),'120 orders, 1150 and 9 %');
 assert.ok(!read('career-month.js').includes('normalizeNote'),'no second copy in career-month.js');
});

test('every case has exactly one correct option',()=>{
 for(const job of cases){
  assert.equal(job.options.length,3,'day '+job.day);
  assert.equal(job.options.filter(o=>o.correct===true).length,1,'day '+job.day);
 }
});

test('numeric case answers match the supplied data',()=>{
 const job=day=>cases.find(x=>x.day===day),data=day=>rows(job(day).csv),sum=values=>values.reduce((a,b)=>a+b,0);
 const hours=(day,time)=>['Sunday','Monday'].indexOf(day)*24+Number(time.split(':')[0]);
 const derived={
  4:()=>data(4)[0].orders_with_settled_refund/data(4)[0].completed_orders*100,
  5:()=>new Set(data(5).map(r=>r.order_id)).size,
  6:()=>Number(data(6).find(r=>r.match_status==='Unmatched or ambiguous').event_count),
  7:()=>sum(data(7).filter(r=>r.amount!=='').map(r=>Number(r.amount))),
  8:()=>{const north=data(8).find(r=>r.region==='North');return north.refunded_orders/north.completed_orders*100;},
  9:()=>{const [prior,current]=data(9).map(r=>r.refunded_orders/r.completed_orders*100);return current-prior;},
  10:()=>{const [loaded,now]=data(10).map(r=>hours(...r.local_timestamp.split(' ')));return now-loaded;},
  11:()=>{const counts=data(11).map(r=>Number(r.refund_count));return 20*counts[0]/sum(counts);},
  12:()=>{const [finance,processed]=data(12).map(r=>Number(r.amount));return finance-processed;},
  15:()=>{const [refunds,gross]=data(15).map(r=>Number(r.amount_inr));return refunds/gross*100;},
  16:()=>data(16)[0].invalid_ids/data(16)[0].total_rows*100,
  17:()=>sum(data(17).map(r=>Number(r.amount_inr))),
  18:()=>{const [over,within]=data(18).map(r=>Number(r.refunded_orders));return over/(over+within)*100;},
 };
 assert.deepEqual(cases.filter(x=>x.measure).map(x=>x.day),Object.keys(derived).map(Number),'every numeric case is derived here');
 for(const [day,compute] of Object.entries(derived)){
  const {answer,tolerance}=job(Number(day)).measure;
  assert.ok(Math.abs(compute()-answer)<=(tolerance??0.0001),'day '+day+': '+compute()+' vs '+answer);
 }
 // Day 6 also follows from the problem statement.
 assert.equal(200-186-9,job(6).measure.answer);
});

test('workday figures used by the models follow from the export',()=>{
 const all=rows(workday.CSV),unique=[...new Map(all.map(r=>[r.order_id,r])).values()];
 const eligible=unique.filter(r=>r.status==='Paid'||r.status==='Refunded'),refunded=eligible.filter(r=>r.status==='Refunded');
 const total=list=>list.reduce((n,r)=>n+Number(r.amount),0);
 assert.deepEqual([all.length,unique.length,eligible.length,refunded.length],[14,12,10,3]);
 assert.equal(total(refunded),1900);
 assert.equal(total(eligible)-total(refunded),7050);
 const partial=[...new Map(rows(workday.PARTIAL).map(r=>[r.order_id,r])).values()].filter(r=>r.status==='Paid'||r.status==='Refunded');
 assert.equal(total(partial),7800);
 assert.equal(total(eligible)-total(partial),1150);
 const net=Object.fromEntries(rows(workday.SUMMARY).map(r=>[r.region,Number(r.net_paid)]));
 assert.deepEqual(net,{North:2300,West:1700,South:3050});
});

test('developer track keeps rule-based notes with no model',()=>{
 const developer=loadWorkday(false);
 assert.equal(developer.managerNote,null);
 const steps=developer.tasks.flatMap(t=>t.steps).filter(s=>s.type==='note');
 assert.ok(steps.length);
 for(const step of steps){
  assert.equal(step.model,undefined);
  assert.ok(step.criteria.every(c=>typeof c.test==='function'),'criteria stay plain patterns');
 }
});

test('note-review loads before its users and never writes HTML',()=>{
 const html=read('classic.html'),at=name=>{const i=html.search(new RegExp('<script defer src="\\./'+name+'\\.js\\?v='));assert.ok(i>=0,name+' is a versioned deferred script');return i;};
 assert.ok(at('note-review')<at('career-month'));
 assert.ok(at('note-review')<at('workday'));
 assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(read('note-review.js')));
});
