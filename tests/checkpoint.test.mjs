import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../session-checkpoint.js',import.meta.url),'utf8');
function setup(data={}){
 const map=new Map(Object.entries(data)),window={};
 vm.runInNewContext(source,{window,document:{currentScript:{dataset:{role:'developer'}}},location:{search:''},URLSearchParams,Date,localStorage:{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}});
 return {api:window.AvighnaCheckpoint,map};
}
test('shift saves active seconds, restores without counting hours away, and keeps manual pause',()=>{
 const {api}=setup();let state={started:true,elapsed:60000,since:1000,answers:{task:'draft'}};
 api.advanceClock(state,6000);const saved=api.snapshotClock(state);assert.equal(saved.elapsed,65000);assert.equal(saved.since,0);assert.equal(saved.resumeClock,true);
 api.restoreClock(saved,36000000);assert.equal(saved.elapsed,65000);assert.equal(saved.since,36000000);assert.equal(saved.answers.task,'draft');
 api.advanceClock(saved,36005000);assert.equal(saved.elapsed,70000);
 saved.since=0;const paused=api.snapshotClock(saved);api.restoreClock(paused,72000000);assert.equal(paused.since,0);assert.equal(paused.elapsed,70000);
});
test('last workspace checkpoint survives initialization and only changes when ready',()=>{
 const key='avighna-checkpoint-developer';const {api,map}=setup({[key]:JSON.stringify({app:'editor',code:'backendCode'})});
 api.record('desktop');assert.equal(JSON.parse(map.get(key)).app,'editor');assert.equal(api.saved.code,'backendCode');api.ready();api.record('editor',{code:'frontendCode'});assert.equal(JSON.parse(map.get(key)).code,'frontendCode');api.record('office');assert.equal(JSON.parse(map.get(key)).code,undefined);assert.equal(JSON.parse(map.get(key)).app,'office');
});
