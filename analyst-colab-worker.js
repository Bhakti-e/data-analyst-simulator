/* Browser-only notebook kernel. No server, user credentials or grading access. */
let py, namespace, plots = false, seaborn = false;
const pyodideUrl = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const seabornVersion = '0.13.2';
const plotsSetup = `
import base64 as _nb_base64
import io as _nb_io
import matplotlib as _nb_mpl
_nb_mpl.use('Agg', force=True)
import matplotlib.pyplot as _nb_plt
_nb_plt.ioff()
_nb_images = []
_nb_seen = set()
def _nb_capture():
    for key in list(_nb_plt.get_fignums())[:4]:
        if key in _nb_seen or len(_nb_images) >= 3:
            continue
        fig = _nb_plt.figure(key)
        if max(fig.get_size_inches()) > 14:
            fig.set_size_inches(14, 8)
        buffer = _nb_io.BytesIO()
        fig.savefig(buffer, format='png', dpi=95)
        if buffer.tell() <= 1300000:
            _nb_images.append(_nb_base64.b64encode(buffer.getvalue()).decode('ascii'))
        _nb_seen.add(key)
_nb_plt.show = lambda *args, **kwargs: _nb_capture()
`;
async function boot(rows){
 if(!Array.isArray(rows)) throw new Error('Practice data was not available to start Python.');
 importScripts(pyodideUrl + 'pyodide.js');
 const runtime = await loadPyodide();
 await runtime.loadPackage('pandas');
 const initial = runtime.runPython('dict()');
 try{
  initial.set('_nb_rows', JSON.stringify(rows));
  runtime.runPython("import json as _nb_json\nimport pandas as pd\nimport numpy as np\ndf = pd.DataFrame(_nb_json.loads(_nb_rows))\ndel _nb_rows\ndef display(*values):\n    for value in values: print(repr(value))", {globals:initial});
 }catch(error){initial.destroy?.();throw error;}
 py=runtime;
 namespace=initial;
}
async function packages(code){
 namespace.set('_nb_code', code);
 const names = JSON.parse(py.runPython("import ast as _nb_ast\n_nb_json.dumps(list({alias.name.split('.')[0] for node in _nb_ast.walk(_nb_ast.parse(_nb_code)) if isinstance(node, _nb_ast.Import) for alias in node.names} | {node.module.split('.')[0] for node in _nb_ast.walk(_nb_ast.parse(_nb_code)) if isinstance(node, _nb_ast.ImportFrom) and node.module}))", {globals:namespace}));
 if (!plots && (names.includes('matplotlib') || names.includes('seaborn'))){
  await py.loadPackage('matplotlib');
  await py.runPythonAsync(plotsSetup, {globals:namespace});
  plots = true;
 }
 if (!seaborn && names.includes('seaborn')){
  await py.loadPackage('micropip');
  await py.runPythonAsync("import micropip as _nb_pip\nawait _nb_pip.install('seaborn==" + seabornVersion + "', deps=False)", {globals:namespace});
  seaborn = true;
 }
}
function describe(){
  try {return JSON.parse(py.runPython(
    "_nb_json.dumps([[k, type(v).__name__] for k,v in globals().items() if not k.startswith('_')][:40])",
    {globals:namespace}
  ));}catch{return [];}
}
const tableJson = "(_nb_value.rename('value').reset_index() if isinstance(_nb_value, pd.Series) else _nb_value).iloc[:30,:12].to_json(orient='split', date_format='iso', default_handler=str)";
let busy = false;
self.onmessage = async ({data}) => {
 if (busy || !['connect','run'].includes(data?.kind)) return;
 busy = true;
 const {id, code, rows} = data;
 const chunks = [];
 let logged = 0;
 const log = value => {if(logged < 12000){const text=String(value).slice(0,12000-logged);chunks.push(text);logged+=text.length;}};
 try {
  if (!py || !namespace) await boot(rows);
  if(data.kind==='connect'){self.postMessage({id,ready:true,variables:describe()});return;}
  py.setStdout({batched:log}); py.setStderr({batched:log});
  await packages(code);
  let value, images = [], table = null;
  try {
   value = await py.runPythonAsync(code, {globals:namespace});
   if (value !== undefined && value !== null){
    namespace.set('_nb_value', value);
    if(py.runPython("isinstance(_nb_value, (pd.DataFrame, pd.Series))", {globals:namespace})){
      try{
        const raw=py.runPython(tableJson,{globals:namespace});
        if(raw.length<=30000){const p=JSON.parse(raw);table={columns:p.columns.map(String),rows:p.data};}
      }catch{}
    }
    if(!table)log(py.runPython("repr(_nb_value)", {globals:namespace}));
    namespace.delete('_nb_value');
   }
   if(plots){
    const encoded=py.runPython("_nb_capture()\n_nb_json.dumps(_nb_images)", {globals:namespace});
    images=JSON.parse(encoded);
   }
  } finally {
   value?.destroy?.();
   if(plots) py.runPython("_nb_plt.close('all')\n_nb_images.clear()\n_nb_seen.clear()", {globals:namespace});
  }
  self.postMessage({id, ready:true, text:chunks.join('\n'), images, table, variables:describe()});
 } catch(e) {
  self.postMessage({id, ready:!!namespace, text:chunks.join('\n'), error:String(e).slice(0,12000), images:[], variables:namespace?describe():[]});
 } finally {busy=false;}
};
