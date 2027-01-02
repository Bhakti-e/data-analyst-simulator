/* Browser-local checkpoint. The shift advances only while the workplace is active. */
(()=>{
'use strict';
const role=document.currentScript.dataset.role;
const key='avighna-checkpoint-'+role;
const enabled=role==='developer'||new URLSearchParams(location.search).has('workplace');
let saved=null,ready=false;
try{saved=JSON.parse(localStorage.getItem(key)||'null');}catch{}
const restoreClock=(s,now=Date.now())=>{
 const running=s.resumeClock===undefined?Boolean(s.since):s.resumeClock;
 s.elapsed=Math.max(0,Number(s.elapsed)||0);
 s.since=s.started&&running?now:0;
 return s;
};
const advanceClock=(s,now=Date.now())=>{
 if(!s.since)return;
 s.elapsed+=Math.min(15000,Math.max(0,now-s.since));
 s.since=now;
};
const snapshotClock=(s,backgroundPaused=false)=>({...s,since:0,resumeClock:Boolean(s.since)||backgroundPaused});
function record(app,details={}){
 if(!enabled||!ready)return;
 try{const before=JSON.parse(localStorage.getItem(key)||'null');localStorage.setItem(key,JSON.stringify({...(before?.app===app?before:{}),app,...details}));}catch{}
}
function overlay(details){if(!enabled||!ready)return;try{const current=JSON.parse(localStorage.getItem(key)||'null');if(current)record(current.app,details);}catch{}}
window.AvighnaCheckpoint={saved,enabled,record,overlay,ready(){ready=true;},restoreClock,advanceClock,snapshotClock};
})();
