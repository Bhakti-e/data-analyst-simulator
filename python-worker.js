let py;
self.onmessage=async({data})=>{
 try{
  if(!py){importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js');py=await loadPyodide();await py.loadPackage('pandas');}
  const lines=[];py.setStdout({batched:x=>lines.push(x)});py.setStderr({batched:x=>lines.push(x)});
  py.globals.set('raw_json',JSON.stringify(data.rows));
  await py.runPythonAsync('import pandas as pd, json\ndf=pd.DataFrame(json.loads(raw_json))\nresult=None');
  await py.runPythonAsync(data.code);
  const output=await py.runPythonAsync('json.dumps(result, default=lambda x: x.item())');
  self.postMessage({actual:JSON.parse(output),log:lines.join('\n')});
 }catch(e){self.postMessage({error:String(e)});}
};