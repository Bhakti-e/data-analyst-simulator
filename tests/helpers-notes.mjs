import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

export const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

export function loadNoteReview(){
 const context=vm.createContext({window:{}});
 vm.runInContext(read('note-review.js'),context,{filename:'note-review.js'});
 assert.ok(context.window.AvighnaNoteReview,'note-review.js exposes window.AvighnaNoteReview');
 return context.window.AvighnaNoteReview;
}

export const loadCases=()=>JSON.parse(read('career-cases.json'));

// The task data lives inside workday.js's closure; evaluate only that block, without a DOM.
export function loadWorkday(analyst){
 const source=read('workday.js'),start='const CSV=',end='const miniTotal=';
 assert.equal(source.split(start).length,2,'exactly one start marker in workday.js');
 assert.equal(source.split(end).length,2,'exactly one end marker in workday.js');
 const block=source.slice(source.indexOf(start),source.indexOf(end));
 assert.ok(block.includes('const tasks=analyst?['),'sliced block holds the task list');
 assert.ok(block.includes('const managerNote=analyst?'),'sliced block holds the manager rubric');
 const data=vm.runInContext('const analyst='+Boolean(analyst)+';\n'+block+';({tasks,managerNote,CSV,PARTIAL,SUMMARY})',vm.createContext({}));
 assert.equal(data.tasks.length,analyst?9:6,'initial assignments and the scheduled analyst follow-up project');
 return data;
}

export const rows=csv=>{
 const [head,...lines]=csv.trim().split('\n').map(line=>line.split(','));
 return lines.map(cells=>Object.fromEntries(head.map((name,i)=>[name,cells[i]??''])));
};
