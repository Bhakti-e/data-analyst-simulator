import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Without a document the script exposes only its pure functions.
const window={};
vm.runInNewContext(readFileSync(new URL('../onboarding.js',import.meta.url),'utf8'),{window});
const {nextStep,pathSteps,runHint,errorHint,runReport}=window.AvighnaOnboarding;
const plain=value=>JSON.parse(JSON.stringify(value));

const base={complete:false,day:1,met:false,passed:false,briefRead:false,evidence:false,approved:false,replied:false,replyUnread:false,careerDone:0,workdayDone:false};
const step=change=>nextStep({...base,...change});

test('every state maps to the right step',()=>{
 const cases=[
  [{},'readBrief',1],
  [{met:true},'writeQuery',1],
  [{briefRead:true},'writeQuery',1],
  [{met:true,evidence:true},'emailVikram',1],
  [{met:true,evidence:true,replied:true,replyUnread:true},'readReply',1],
  [{met:true,evidence:true,replied:true},'reviseEmail',1],
  [{met:true,replied:true,replyUnread:true},'readReply',1],
  [{met:true,replied:true},'writeQuery',1],
  [{met:true,evidence:true,approved:true,passed:true,replied:true,replyUnread:true},'readReply',1],
  [{met:true,evidence:true,approved:true,passed:true,replied:true},'startNext',1],
  [{day:2},'readBrief',1],
  [{day:2,briefRead:true},'writeQuery',1],
  [{day:2,passed:true},'startNext',1],
  [{day:3},'readBrief',1],
  [{day:3,briefRead:true},'writeQuery',1],
  [{day:3,passed:true},'startNext',1],
  [{complete:true,day:3},'career',2],
  [{complete:true,day:3,careerDone:16},'career',2],
  [{complete:true,day:3,careerDone:17},'workday',3],
  [{complete:true,day:3,careerDone:17,workdayDone:true},'done',3],
  // An early workday does not jump the path.
  [{complete:true,day:3,careerDone:2,workdayDone:true},'career',2]
 ];
 for(const [state,id,path] of cases){
  const result=step(state);
  assert.equal(result.id,id,JSON.stringify(state));
  assert.equal(result.path,path,JSON.stringify(state));
  assert.ok(result.text&&result.label);
  assert.doesNotMatch(result.text+result.label,/\u2014/);
 }
 assert.equal(step({day:2,passed:true}).label,'Start day 3');
 assert.equal(step({day:3,passed:true}).label,'Finish foundation');
});

test('the path marks one current stage in order',()=>{
 const current=state=>plain(pathSteps({...base,...state})).map(row=>row.current);
 assert.deepEqual(current({}),[true,false,false]);
 assert.deepEqual(current({complete:true,day:3}),[false,true,false]);
 assert.deepEqual(current({complete:true,day:3,careerDone:17}),[false,false,true]);
 assert.deepEqual(current({complete:true,day:3,careerDone:17,workdayDone:true}),[false,false,false]);
 assert.equal(pathSteps(base)[2].state,'Best after the foundation');
});

// A small ledger with its own repeats, so no expectation depends on the game's data.
const rows=[[1,'Electronics',100,1],[2,'Home',50,1],[3,'Books',30,0],[4,'Electronics',200,0],[5,'Home',70,0]];
const ledger=[...rows,rows[0],rows[0],rows[1]].map(([order_id,category,amount,refunded])=>({order_id,category,amount,refunded}));
const one=(day,value,mode='sql')=>runHint({day,mode,rows:[[value]],actual:value,ledger});

test('a failed day 1 run says the verified count still counts',()=>{
 const report=extra=>runReport({day:0,mode:'sql',ledger,run:{columns:['n'],rows:[[8]],actual:8},...extra});
 assert.match(report({pass:false,earlier:3}).kept,/earlier verified result of 3 extra rows still counts/);
 assert.match(report({pass:false,earlier:3}).hint,/total number of rows/);
 assert.match(report({earlier:3,error:new Error('near "x": syntax error'),run:undefined}).kept,/still counts/);
 assert.equal(report({pass:false}).kept,'');
 assert.equal(report({pass:true,earlier:3}).kept,'');
 assert.equal(report({pass:false,day:1,earlier:3}).kept,'');
});

test('day 1 hints fire for their mistake only',()=>{
 assert.equal(one(0,3),'');
 assert.match(one(0,8),/total number of rows/);
 assert.match(one(0,5),/distinct order IDs/);
 assert.match(one(0,99),/does not match/);
 assert.match(one(0,'3'),/not a number/);
 assert.match(one(0,null),/not a number/);
 assert.match(runHint({day:0,mode:'sql',rows:[],ledger}),/no rows/);
 assert.match(runHint({day:0,mode:'sql',rows:[[1],[2]],ledger}),/2 rows and 1 column\./);
 assert.match(runHint({day:0,mode:'sql',rows:[[8,5]],ledger}),/1 row and 2 columns/);
 assert.match(one(0,3,'python'),/Switch to the SQL tab/);
});

test('day 1 comparison follows the live ledger',()=>{
 const changed=[...ledger,ledger[2]];
 assert.equal(runHint({day:0,mode:'sql',rows:[[4]],actual:4,ledger:changed}),'');
 assert.match(runHint({day:0,mode:'sql',rows:[[9]],actual:9,ledger:changed}),/total number of rows/);
});

test('day 3 hints catch a total that counts repeats twice',()=>{
 assert.equal(one(2,150),'');
 assert.match(one(2,400),/counts repeated orders twice/);
 assert.match(one(2,450),/not refunded/);
 assert.match(one(2,700),/not refunded/);
 assert.match(one(2,151),/does not match/);
});

test('day 2 hints cover shape, keys and repeats',()=>{
 const right={Electronics:100,Home:50,Books:0};
 const python=actual=>runHint({day:1,mode:'python',actual,ledger});
 assert.equal(python(right),'');
 assert.match(python(null),/still empty/);
 assert.match(python(150),/not a dictionary/);
 assert.match(python([100,50,0]),/not a dictionary/);
 assert.match(python({North:150}),/not the product categories/);
 assert.match(python({Electronics:100,Home:50}),/category is missing/);
 assert.match(python({Electronics:'100',Home:50,Books:0}),/needs a number/);
 assert.match(python({Electronics:300,Home:100,Books:0}),/counts repeated orders twice/);
 assert.match(python({Electronics:100,Home:100,Books:0}),/counts repeated orders twice/);
 assert.match(python({Electronics:500,Home:220,Books:30}),/not refunded/);
 assert.match(python({Electronics:1,Home:2,Books:3}),/do not match/);
 const sql=(table,actual)=>runHint({day:1,mode:'sql',rows:table,actual,ledger});
 assert.equal(sql(Object.entries(right),right),'');
 assert.match(sql([[150]],null),/two columns/);
 assert.match(sql([['Home',1],['Home',2]],null),/one row per category/);
 assert.match(sql([],null),/no rows/);
});

test('errors are explained in plain words',()=>{
 const columns=['order_id','amount'];
 const sql=message=>errorHint(message,{mode:'sql',columns});
 assert.match(sql('Error: no such table: order'),/no table called order.*orders/);
 assert.match(sql('Error: no such column: price'),/no column called price.*order_id, amount/);
 assert.match(sql('Error: no such function: TOTALS'),/no function called TOTALS/);
 assert.match(sql('Error: near "FORM": syntax error'),/near "FORM"/);
 assert.match(sql('Error: incomplete input'),/stops early/);
 assert.match(sql('Error: unrecognized token: "\'x"'),/Check quotes/);
 assert.match(sql('Error: misuse of aggregate: COUNT()'),/COUNT or SUM/);
 assert.match(sql('Error: something else'),/did not run/);
 const python=message=>errorHint(message,{mode:'python'});
 assert.match(python("PythonError: KeyError: 'price'"),/called price/);
 assert.match(python("NameError: name 'dd' is not defined"),/name dd/);
 assert.match(python('SyntaxError: invalid syntax'),/could not read/);
 assert.match(python('TypeError: Object of type DataFrame is not JSON serializable'),/plain dictionary/);
 assert.match(python('Error: Python timed out.'),/too long/);
});

test('the run report keeps the original error and tables the result',()=>{
 const failed=runReport({day:0,mode:'sql',ledger,error:new Error('no such column: price')});
 assert.equal(failed.pass,false);
 assert.equal(failed.error,'Error: no such column: price');
 assert.match(failed.hint,/no column called price/);
 const python=runReport({pass:false,day:1,mode:'python',ledger,run:{actual:{Home:1},log:'hello'}});
 assert.deepEqual(plain(python.columns),['category','value']);
 assert.deepEqual(plain(python.rows),[['Home',1]]);
 assert.match(python.raw,/hello\nresult = /);
 const passed=runReport({pass:true,day:0,mode:'sql',ledger,run:{actual:3,columns:['extra'],rows:[[3]],log:'{}'}});
 assert.match(passed.headline,/^Pass/);
 assert.match(passed.hint,/Audit handoff/);
 const noted=runReport({pass:false,day:0,mode:'sql',ledger,run:{actual:3,rows:[[3]]},note:'Recalculate from the table.'});
 assert.equal(noted.hint,'Recalculate from the table.');
});


test('workplace keeps all original desktop apps available even on day one',()=>{
 const {tuckApp}=window.AvighnaOnboarding;
 const html=readFileSync(new URL('../classic.html',import.meta.url),'utf8');
 const icons=[...html.matchAll(/data-launch="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(icons).size,17);
 for(const app of icons)assert.equal(tuckApp(app,1,false,false,true),false,app);
 assert.equal(tuckApp('sheets',1,false,false,false),true);
 assert.equal(tuckApp('mail',1,false,false,false),false);
});
