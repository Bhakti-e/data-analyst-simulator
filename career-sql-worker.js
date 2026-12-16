/* Ephemeral SQLite for fictional career-month case fixtures. */
importScripts('./sql-asm.js');
function parse(text){
 if(typeof text!=='string'||text.length>30000)throw Error('The sample data is unavailable.');
 const rows=[];let row=[],part='',quoted=false;
 function next(){row.push(part);part='';}
 function end(){next();if(row.some(v=>v!==''))rows.push(row);row=[];if(rows.length>251)throw Error('The sample exceeds 250 data rows.');}
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'&&text[i+1]==='"'){part+='"';i++;}else if(c==='"')quoted=false;else part+=c;continue;}
  if(c==='"'&&part==='')quoted=true;else if(c===',')next();else if(c==='\n')end();else if(c!=='\r')part+=c;
 }
 if(quoted)throw Error('Unclosed CSV field.');
 if(row.length||part)end();
 const names=rows.shift()?.map(x=>x.trim().replace(/^\uFEFF/,''))||[];
 if(!names.length||names.length>20||names.some(x=>!x||x.length>100)||new Set(names.map(x=>x.toLowerCase())).size!==names.length)throw Error('The sample needs up to 20 uniquely named columns.');
 if(rows.some(x=>x.length!==names.length))throw Error('The sample has inconsistent columns.');
 return {names,rows};
}
const quote=s=>'"'+s.replace(/"/g,'""')+'"';
const cell=x=>x===''?null:/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(x)&&Number.isFinite(Number(x))?Number(x):x;
onmessage=async({data:{csv,sql}})=>{
 let db,stmt;
 try{
  if(typeof sql!=='string'||sql.length>8000||!/^(?:SELECT|WITH)\b/i.test(sql.replace(/^(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)+/,'')))throw Error('Use one read-only SELECT or WITH query, up to 8,000 characters.');
  const {names,rows}=parse(csv), SQL=await initSqlJs();
  db=new SQL.Database();
  db.run('CREATE TABLE case_source ('+names.map(quote).join(', ')+')');
  const insert=db.prepare('INSERT INTO case_source VALUES ('+names.map(()=>'?').join(', ')+')');
  try{for(const row of rows)insert.run(row.map(cell));}finally{insert.free();}
  db.run('PRAGMA query_only=ON;');
  stmt=db.prepare(sql);
  const columns=stmt.getColumnNames(), result=[];
  if(!columns.length)throw Error('The query must return result columns.');
  while(result.length<100&&stmt.step())result.push(stmt.get().map(v=>typeof v==='string'?v.slice(0,2000):v instanceof Uint8Array?'[binary data]':v));
  postMessage({columns,rows:result,truncated:result.length===100&&stmt.step()});
 }catch(e){postMessage({error:e.message});}
 finally{stmt?.free();db?.close();}
};
