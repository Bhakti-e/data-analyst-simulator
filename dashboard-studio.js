(function () {
  "use strict";
  const host = document.getElementById("dashboardStudio");
  if (!host || host.shadowRoot) return;
  if(host.parentElement?.id==="app-reporting") host.parentElement.style.maxWidth="none";
  const root=host.attachShadow({mode:"open"});
  const demo="Region,Channel,Revenue,Refunds\nSouth,Web,460,4\nSouth,Store,310,3\nWest,Web,390,8\nWest,Store,280,2\nNorth,Web,410,5\nNorth,Store,260,3\nEast,Web,290,1\nEast,Store,200,2\nSouth,Web,230,2\nWest,Store,180,2";
  const sampleLabel="Practice dataset";
  const $=(id)=>root.getElementById(id);
  root.innerHTML=`<style>
    :host{display:block;color:#14283f;font:500 15px/1.5 system-ui,sans-serif}*{box-sizing:border-box}
    .studio{max-width:1040px;margin:auto;padding:clamp(15px,4vw,36px);background:#f3f7fb;border-radius:18px}
    header{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:12px;margin-bottom:20px}
    .kicker{color:#17625d;font-size:12px;font-weight:750;letter-spacing:.11em;text-transform:uppercase}
    h2,h3,p{margin:0}h2{font-size:clamp(25px,5vw,38px);letter-spacing:-.04em}.muted{color:#53677f;font-size:13px}
    .tools,.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:9px;margin:14px 0}
    label{display:grid;gap:4px;font-size:12px;font-weight:750;letter-spacing:.025em}
    select,button,textarea{font:inherit}select,button{min-height:44px;border-radius:9px;border:1px solid #a6b5c5;background:white;color:#19354f;padding:7px 10px}
    button{cursor:pointer;font-weight:700}button:hover{border-color:#23736c}button.primary{color:white;background:#17625d;border-color:#17625d}
    button:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:3px solid #2269c0;outline-offset:3px}
    .tile,.chart{border:1px solid #d2dee8;background:white;border-radius:13px;padding:14px}.tile strong{display:block;color:#19354f;font-size:22px;overflow-wrap:anywhere}
    .chart{padding:clamp(12px,3vw,22px);margin:10px 0}.bars{display:grid;gap:9px;margin-top:14px}.bar{display:grid;grid-template-columns:minmax(65px,1fr) minmax(55px,4fr) minmax(48px,auto);gap:8px;align-items:center;font-size:13px}.name{overflow-wrap:anywhere}.track{position:relative;height:15px;background:#ebf0f6;border-radius:5px;overflow:hidden}.fill{position:absolute;top:0;bottom:0;background:#24796e;border-radius:4px}.fill.neg{background:#a85442}.value{text-align:right;font-variant-numeric:tabular-nums}.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    details{background:white;border:1px solid #d2dee8;border-radius:10px;padding:10px 12px;margin-top:14px}summary{cursor:pointer;font-weight:700}textarea{width:100%;min-height:145px;margin:10px 0;padding:10px;border:1px solid #a6b5c5;border-radius:8px;font:13px/1.4 ui-monospace,monospace}#error{color:#a63328;font-size:13px} 
    .studio{max-width:none;padding:0;background:#eceef0;border-radius:0;min-height:72vh;overflow:hidden}
    .bi-title{margin:0;padding:10px 15px;background:#252525;color:white;align-items:center}
    .bi-title h2{font-size:17px;letter-spacing:0}.bi-title .kicker{color:#f1c93c;letter-spacing:.06em}.bi-title .muted{color:#e4e4e4}
    .bi-ribbon{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;background:#fafafa;border-bottom:1px solid #ccd0d3}
    .bi-ribbon button,.bi-panel button{border-radius:4px;color:#212529}.bi-ribbon .primary{background:#f5cf42;border-color:#c4a327;color:#1e1b10}
    .bi-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(215px,28%);min-height:525px}
    .bi-canvas{padding:clamp(10px,2vw,24px);min-width:0;background:#e6e8ea}
    .bi-paper{background:white;border:1px solid #d0d1d2;min-height:390px;padding:clamp(9px,2vw,24px);box-shadow:0 3px 15px #282e3513}
    .bi-paper h3{font-size:17px}.bi-panel{background:#fafafa;padding:10px;border-left:1px solid #cfd3d5;min-width:0}
    .bi-panel details{border-radius:3px;margin:0 0 8px;padding:9px}.bi-panel details[open] summary{margin-bottom:8px}.bi-panel label+label{margin-top:7px}.bi-panel select{width:100%;border-radius:4px}
    .tile,.chart{border-radius:4px}.tile{padding:9px}.tile strong{font-size:19px}.tiles{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
    .fill{background:#8e721b}.chart{margin-bottom:0}.bi-titlemark{color:#f5cf42}
    .bi-ribbon [aria-pressed=true]{border-color:#bd9c26;box-shadow:inset 0 -3px #f5cf42}
    .bi-source{margin:8px 12px}.bi-source[hidden],.bi-paper [hidden]{display:none}
    .bi-table{max-height:420px;overflow:auto;margin-top:10px}.bi-table table{width:100%;border-collapse:collapse;text-align:left;font-size:13px}.bi-table th,.bi-table td{border:1px solid #dde1e4;padding:5px 7px;overflow-wrap:anywhere}.bi-table th{background:#f1f2f3}
    @media(max-width:650px){.bi-body{grid-template-columns:minmax(0,1fr);min-height:0}.bi-panel{border:0;border-top:1px solid #cfd3d5}.bi-paper{min-height:0}.bi-canvas{padding:8px}.bi-title{padding:8px}.bi-ribbon{padding:5px;gap:4px}.bi-ribbon button{padding:5px;font-size:12px}.bi-panel select{min-height:44px}}

    .studio{background:#f2f2f2;color:#252525;border:1px solid #d2d2d2;font-size:13px}
    .studio [hidden]{display:none!important}
    .bi-title{background:#272727;padding:7px 10px;min-height:44px}
    .bi-title h2{font-size:15px;font-weight:550}.bi-title .kicker{font-size:9px}
    .bi-ribbon{display:block;padding:0;background:#fafafa}
    .bi-ribbon-tabs,.bi-ribbon-tools{display:flex;align-items:center;gap:5px;flex-wrap:wrap;padding:3px 9px}
    .bi-ribbon-tabs{border-bottom:1px solid #e1e1e1}
    .bi-ribbon button,.bi-nav button,.bi-pages button{background:transparent;border-color:transparent;border-radius:2px}
    .bi-ribbon-tabs button{min-height:34px}.bi-ribbon-tabs button[aria-pressed=true]{box-shadow:inset 0 -3px #d29a0b;border-color:transparent}.bi-paper{border:1px dashed #aaa!important}
    .bi-ribbon-tools button{display:grid;justify-items:start;min-height:43px;line-height:1.05;border-color:#dadada}
    .bi-ribbon-tools button span{color:#765800;font-size:15px}
    .bi-ribbon button:hover,.bi-nav button:hover,.bi-pages button:hover{background:#f1ead4;border-color:#e3d48b}
    .bi-body{grid-template-columns:47px minmax(0,1fr) minmax(260px,26%);min-height:550px}
    .bi-nav{display:flex;flex-direction:column;gap:2px;padding:5px 0;background:#eee;border-right:1px solid #d1d1d1}
    .bi-nav button{min-height:48px;min-width:0;padding:3px;display:grid;place-content:center;gap:0;font-size:10px;border-left:3px solid transparent}
    .bi-nav button span{font-size:17px;line-height:18px}
    .bi-nav button[aria-pressed=true]{border-left-color:#d39d00;background:#fff}
    .bi-canvas{background:#ececec}
    .bi-paper{background:#fff;min-height:410px;box-shadow:none;border:1px solid #bcbcbc}
    .bi-paper .bi-paper-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px}.bi-paper-head .kicker{color:#666}
    .bi-paper-owner{flex:none;color:#666;letter-spacing:.13em;font-size:10px;font-weight:750;text-shadow:0 1px 0 #fff;border-bottom:1px solid #dadada;padding-bottom:1px}
    .bi-panel{background:#f7f7f7;border-color:#cfcfcf}
    .bi-panel details{border-color:#d1d1d1;color:#222}
    .bi-panel label,.bi-panel select,.bi-panel button{color:#282828}
    .bi-fields{margin:8px 0 2px;display:grid;gap:2px}.bi-fields button{text-align:left;min-height:32px;padding:4px 6px;background:#f9f9f9;border:#dedede 1px solid;overflow-wrap:anywhere}
    .bi-fields button:hover{background:#ece9d7}
    .bi-fields button[aria-current=true]{border-left:3px solid #c49500}
    .bi-pages{border-top:1px solid #ccc;min-height:38px;display:flex;gap:4px;padding:0 6px;align-items:center}
    .bi-pages button{min-height:34px;border-bottom:3px solid transparent;white-space:nowrap}.bi-pages button[aria-pressed=true]{border-bottom-color:#c18c06;background:white}
    .bi-note{color:#5d6367;font-size:12px}
    .bi-model-card{width:min(340px,100%);margin:18px 0;border:1px solid #ccc;background:white;box-shadow:0 2px 4px #0001}
    .bi-model-card strong{display:block;padding:8px;background:#313131;color:white}
    .bi-model-card li{padding:3px 4px;overflow-wrap:anywhere}
    .bi-dialog{width:min(620px,94vw);color:#242424;border:1px solid #c8c8c8;border-radius:5px;padding:20px;max-height:85vh;overflow:auto}
    .bi-dialog::backdrop{background:#0006}.bi-dialog h3{margin-bottom:8px}.bi-dialog label{margin:12px 0}
    .bi-dialog input{background:white;color:#222;border:1px solid #bababa;padding:8px;font:inherit;max-width:100%}
    .bi-dialog nav{display:flex;flex-wrap:wrap;gap:6px}.bi-recents{display:grid;gap:6px;margin:8px 0}.bi-recents button{text-align:left}
    .bi-welcome{min-height:370px;padding:clamp(22px,5vw,70px);background:#fff}.bi-welcome h2{margin:0 0 8px;font-size:clamp(22px,4vw,34px);color:#222}.bi-welcome-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}.bi-welcome-actions button:first-child{background:#f5cc3d;color:#232323;border-color:#c09600}.bi-column{display:flex;gap:8px;overflow:auto;align-items:flex-end;min-height:160px;padding:5px 2px}
    .bi-column figure{min-width:53px;margin:0;flex:1;max-width:100px;text-align:center;overflow-wrap:anywhere;font-size:11px}
    .bi-column .v-track{position:relative;height:114px;background:#f4f4f4}
    .bi-column .fill{left:18%;width:64%;top:auto;border-radius:2px}
    .bi-chart-table{width:100%;border-collapse:collapse}.bi-chart-table th,.bi-chart-table td{text-align:left;padding:5px;border-bottom:1px solid #dedede}
    @media(min-width:1240px){.bi-body{grid-template-columns:47px minmax(0,1fr) minmax(435px,34%)}.bi-panel{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:5px;padding:6px}.bi-panel details:nth-of-type(2){order:-1}}
    @media(max-width:760px){.bi-body{grid-template-columns:minmax(0,1fr);min-height:0}.bi-nav{flex-direction:row;border-right:0;border-bottom:1px solid #ccc;padding:0 4px}.bi-nav button{min-width:72px;border-left:0;border-bottom:3px solid transparent}.bi-nav button[aria-pressed=true]{border-bottom-color:#d39d00}.bi-paper{min-height:280px}.bi-panel{border-left:0;border-top:1px solid #ccc}.bi-ribbon-tools button{min-height:44px}.bi-fields button{min-height:42px}}
    </style><div class="studio"><header class="bi-title"><div><div class="kicker">AVIGHNA · SIMULATION</div><h2><span class="bi-titlemark" aria-hidden="true">▂▅▇</span> Dashboard Studio</h2></div><span class="muted" id="source"></span></header>
    <div class="bi-ribbon" aria-label="Report controls"><div class="bi-ribbon-tabs"><button id="biFile" type="button">File</button><button type="button" id="biHome" aria-pressed="true">Home</button><button type="button" id="biInsert" aria-pressed="false">Insert</button></div>
    <div id="biHomeTools" class="bi-ribbon-tools"><button id="getData" type="button" aria-expanded="false"><span aria-hidden="true">▤</span>Get data</button><button id="biOpenSample" type="button"><span aria-hidden="true">▦</span>Practice dataset</button><button id="biSaveShortcut" type="button"><span aria-hidden="true">▣</span>Save report</button><button class="primary" id="export" type="button"><span aria-hidden="true">⇩</span>Export summary CSV</button><span class="muted" id="help" aria-live="polite"></span></div>
    <div id="biInsertTools" class="bi-ribbon-tools" hidden><button type="button" data-type="bar"><span aria-hidden="true">☰</span>Bar chart</button><button type="button" data-type="column"><span aria-hidden="true">▂▅▇</span>Column chart</button><button type="button" data-type="table"><span aria-hidden="true">▤</span>Summary table</button></div></div>
    <dialog class="bi-dialog" id="biFiles" aria-labelledby="biFileTitle"><h3 id="biFileTitle">Open or save a training report</h3><p class="bi-note">Practice reports are saved in this browser. .pbix files and cloud connections are not supported.</p><nav><button id="biNew" type="button">Blank report</button><button id="biSample" type="button">Open practice report</button><button id="biFileClose" type="button">Close</button></nav><label>Report name<input id="biName" maxlength="70"></label><button id="biSave" type="button">Save report</button><p id="biFileStatus" role="status"></p><h3>Recent reports</h3><div class="bi-recents" id="biRecent"></div></dialog>
    <div class="bi-source" id="dataSource" hidden><p class="muted">Paste a small practice CSV with headers. It stays in this tab.</p><label>CSV data<textarea id="csv" spellcheck="false"></textarea></label><div class="row"><button id="load" type="button">Use pasted CSV</button><button id="reset" type="button">Restore sample</button><span id="error" role="status"></span></div></div>
    <section id="biWelcome" class="bi-welcome" hidden aria-label="Dashboard Studio start"><h2>Get started with Dashboard Studio</h2><p class="bi-note">Dashboard Studio is similar to Power BI.</p><p class="bi-note">Create a report from CSV or open the fictional training dataset to see a finished example.</p><div class="bi-welcome-actions"><button id="biWelcomeNew" type="button">Blank report</button><button id="biWelcomeSample" type="button">Open sample report</button><button id="biWelcomeRecent" type="button">Recent reports</button></div></section><div class="bi-body"><nav class="bi-nav" aria-label="Report views"><button id="reportView" type="button" aria-pressed="true"><span aria-hidden="true">▥</span>Report</button><button id="tableView" type="button" aria-pressed="false"><span aria-hidden="true">▤</span>Data table</button><button id="modelView" type="button" aria-pressed="false"><span aria-hidden="true">⊞</span>Model</button></nav><div class="bi-canvas"><section class="bi-paper" aria-label="Report canvas">
    <div id="reportCanvas"><div class="bi-paper-head"><span class="kicker">Report canvas</span><span class="bi-paper-owner" aria-label="AVIGHNA training workspace">AVIGHNA</span></div><div id="biBlank" hidden><h3>Add data to start your report</h3><p class="bi-note">Paste CSV from Get data, or open the fictional practice report.</p></div><div id="biReportData"><div class="tiles"><div class="tile"><span class="muted">Rows in view</span><strong id="rows"></strong></div><div class="tile"><span class="muted">Groups shown</span><strong id="groups"></strong></div><div class="tile"><span class="muted" id="totalTitle">Total</span><strong id="total"></strong></div></div>
    <section class="chart" aria-labelledby="chartTitle"><h3 id="chartTitle">Chart</h3><div id="bars" class="bars"></div></section></div></div><div id="tableCanvas" hidden><h3>Filtered data</h3><p class="muted" id="tableNote"></p><div class="bi-table" id="dataTable"></div></div>
    <div id="modelCanvas" hidden><h3>Model view</h3><p class="bi-note">One table is supported in this simulation. Relationships and DAX aren’t available.</p><div id="biModel"></div></div></section></div><div class="bi-panel" aria-label="Report panes">
    <details open><summary>Visualizations</summary><label>Visual type<select id="biChartType"><option value="bar">Horizontal bar</option><option value="column">Column</option><option value="table">Summary table</option></select></label><label>Aggregate<select id="agg"><option>Sum</option><option>Average</option><option>Count</option></select></label></details>
    <details open><summary>Filters</summary><label id="filterLabel">Filter group<select id="filter"><option value="">All groups</option></select></label></details>
    <details open><summary>Data</summary><label>Group by<select id="group"></select></label><label>Metric<select id="metric"></select></label><div id="biFields" class="bi-fields" aria-label="Available fields"></div></details>
    </div></div><div class="bi-pages"><span id="biReportName">Practice report</span><span class="bi-note">· Page 1</span></div></div>`;
  let view='report', reportName='Practice report', reportId=null, recent=[];
  const uiKey='avighna.dashboard-studio.ui.v1', reportKey='avighna.powerbi.practice.recent.v1';
  const allowedChart=['bar','column','table'];
  try{const value=JSON.parse(localStorage.getItem(reportKey));if(Array.isArray(value))recent=value.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&typeof x.csv==='string').slice(0,6);}catch{}
  const make=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=String(text);return n;};
  function setView(next){
    view=next; $('biWelcome').hidden=true; root.querySelector('.bi-body').hidden=false;root.querySelector('.bi-pages').hidden=false;
    for(const [k,id] of [['report','reportView'],['table','tableView'],['model','modelView']])$(id).setAttribute('aria-pressed',String(k===view));
    $('reportCanvas').hidden=view!=='report';$('tableCanvas').hidden=view!=='table';$('modelCanvas').hidden=view!=='model';render();
  }
  $('reportView').onclick=()=>setView('report');$('tableView').onclick=()=>setView('table');$('modelView').onclick=()=>setView('model');
  const switchRibbon=insert=>{$('biHome').setAttribute('aria-pressed',String(!insert));$('biInsert').setAttribute('aria-pressed',String(insert));$('biHomeTools').hidden=insert;$('biInsertTools').hidden=!insert;};
  $('biHome').onclick=()=>switchRibbon(false);$('biInsert').onclick=()=>switchRibbon(true);
  root.querySelectorAll('[data-type]').forEach(button=>button.onclick=()=>{$('biChartType').value=button.dataset.type;setView('report');});
  $('biChartType').onchange=()=>setView('report');
  $('getData').onclick=()=>{const el=$('dataSource');el.hidden=!el.hidden;$('getData').setAttribute('aria-expanded',String(!el.hidden));if(!el.hidden)$('csv').focus();};
  function listRecents(){
    $('biRecent').replaceChildren();
    if(!recent.length)$('biRecent').append(make('p','No saved reports in this browser.'));
    for(const saved of recent){const b=make('button',saved.name);b.type='button';b.onclick=()=>{try{setData(saved.csv,saved.fixture?sampleLabel:'Saved CSV',saved);reportId=saved.id;reportName=saved.name;rememberStart(saved.fixture?'sample':'blank');setView('report');$('biFiles').close();}catch{$('biFileStatus').textContent='This practice report could not be opened.';}};$('biRecent').append(b);}
  }
  function fileDialog(){$('biName').value=reportName;$('biFileStatus').textContent='';listRecents();$('biFiles').showModal();}
  $('biFile').onclick=$('biSaveShortcut').onclick=$('biWelcomeRecent').onclick=fileDialog;$('biFileClose').onclick=()=>$('biFiles').close();
  const startKey='avighna.powerbi.practice.start.v1',rememberStart=mode=>{try{localStorage.setItem(startKey,mode);}catch{}};
  const sample=()=>{rememberStart('sample');reportId=null;reportName='Practice report';setData(demo,sampleLabel);setView('report');if($('biFiles').open)$('biFiles').close();};
  $('biOpenSample').onclick=$('biSample').onclick=$('biWelcomeSample').onclick=sample;
  const blank=()=>{reportId=null;reportName='Untitled report';columns=[];rows=[];csvSource='';options('group',[]);options('metric',[]);filterOptions();$('source').textContent='No data loaded';$('csv').value='';setView('report');if($('biFiles').open)$('biFiles').close();};
  $('biNew').onclick=$('biWelcomeNew').onclick=()=>{rememberStart('blank');blank();};
  $('biSave').onclick=()=>{
    const name=$('biName').value.trim();if(!name||!csvSource){$('biFileStatus').textContent='Enter a name and add data before saving.';return;}
    const next={...settings(),id:reportId||globalThis.crypto?.randomUUID?.()||Date.now().toString(36),name,csv:csvSource};
    const items=[next,...recent.filter(x=>x.id!==next.id)].slice(0,6);
    try{localStorage.setItem(reportKey,JSON.stringify(items));recent=items;reportId=next.id;reportName=name;render();listRecents();$('biFileStatus').textContent='Saved in this browser.';}catch{$('biFileStatus').textContent='Could not save this report in this browser.';}
  };
  function settings(){return {group:$('group').value,metric:$('metric').value,agg:$('agg').value,filter:$('filter').value,chart:$('biChartType').value,fixture:csvSource===demo};}
  function model(){
    $('biModel').replaceChildren();if(!columns.length){$('biModel').append(make('p','Add data to see the model.'));return;}
    const card=make('div');card.className='bi-model-card';const list=make('ul');columns.forEach((c,i)=>list.append(make('li',c+(rows.some(r=>numeric(r[i]))?' · Number':' · Text'))));
    card.append(make('strong','Practice table'),list);$('biModel').append(card);
  }
  function fields(){
    $('biFields').replaceChildren();
    const dimension=Number($('group').value), measure=Number($('metric').value);
    columns.forEach((c,i)=>{const measureField=rows.some(row=>numeric(row[i]));const button=make('button',(measureField?'Σ  ':'▤  ')+c);button.type='button';button.title=measureField?'Use as metric':'Use as group';button.setAttribute('aria-current',String((measureField?measure:dimension)===i));button.onclick=()=>{if(measureField){$('metric').value=String(i);if($('agg').value==='Count')$('agg').value='Sum';}else{$('group').value=String(i);filterOptions();}setView('report');};$('biFields').append(button);});
  }
  function showTable(selected){
    const tab=document.createElement("table"),head=tab.createTHead().insertRow(),body=tab.createTBody();
    for(const label of columns){const th=document.createElement("th");th.scope="col";th.textContent=label;head.append(th);}
    for(const row of selected.slice(0,100)){const tr=body.insertRow();for(const value of row)tr.insertCell().textContent=value;}
    $("tableNote").textContent=selected.length>100?"Showing the first 100 of "+selected.length+" matching rows.":selected.length+" matching rows.";
    $("dataTable").replaceChildren(tab);
  }
  const fmt=new Intl.NumberFormat("en-IN",{maximumFractionDigits:2});
  let columns=[], rows=[], current=[], csvSource=demo;
  function csvParse(text){
    if (text.length>85000) throw Error("Use a practice sample under 85 KB.");
    text=text.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
    const lines=[];let items=[],val="",quoted=false;
    function row(){items.push(val);if(items.some(x=>x.trim()!==""))lines.push(items);items=[];val="";}
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(quoted){if(c==='"'&&text[i+1]==='"'){val+='"';i++;}else if(c==='"'){quoted=false;}else{val+=c;}continue;}
      if(c==='"'&&val===""){quoted=true;}else if(c===","){items.push(val);val="";}else if(c==="\n"){row();}else{val+=c;}
    }
    if(quoted)throw Error("One quoted field is missing its closing quote.");
    row();const header=lines.shift()?.map(s=>s.trim())||[];
    if(header.length<2||header.length>24||header.some(s=>!s)||new Set(header).size!==header.length||!lines.length||lines.length>1600||lines.some(x=>x.length!==header.length))throw Error("Use a header with 2–24 unique columns and matching rows (up to 1,600).");
    return {columns:header,rows:lines};
  }
  const numeric=x=>String(x).trim()!==""&&Number.isFinite(Number(x));
  function options(id, entries, chosen){
    $(id).replaceChildren(...entries.map(([label,value])=>new Option(label,value)));
    if(entries.some(([,value])=>value===chosen))$(id).value=chosen;
  }
  function filterOptions(chosen=""){
    const g=Number($("group").value);
    const labels=Array.from(new Set(rows.map(r=>r[g]))).sort((a,b)=>a.localeCompare(b)).map(s=>[s||"(blank)","v:"+s]);
    options("filter",[["All groups",""],...labels],chosen);
  }
  function setData(src,label, saved){
    const p=csvParse(src);columns=p.columns;rows=p.rows;csvSource=src;
    const all=columns.map((c,i)=>[c,String(i)]);
    options("group",all,saved?.group);
    const ns=all.filter(([,i])=>rows.some(r=>numeric(r[Number(i)])));
    options("metric",ns.length?ns:[["Rows","-1"]],saved?.metric);
    $("agg").value=["Sum","Count","Average"].includes(saved?.agg)?saved.agg:ns.length?"Sum":"Count";
    filterOptions(saved?.filter);$('biChartType').value=allowedChart.includes(saved?.chart)?saved.chart:'bar';
    $("source").textContent=label;$("csv").value=src;render();
  }
  function render(){
    const g=Number($("group").value), m=Number($("metric").value), ag=$("agg").value, f=$("filter").value;
    const count=ag==="Count"||m<0; $("metric").disabled=count;
    const selected=f?rows.filter(r=>"v:"+r[g]===f):rows;
    $('biReportName').textContent=reportName;
    $('biBlank').hidden=columns.length>0;$('biReportData').hidden=!columns.length;
    if(view==='table')showTable(selected);if(view==='model')model();
    fields();
    for(const id of ['group','agg','filter','biChartType'])$(id).disabled=!columns.length;

    const bins=new Map();let grandSum=0,valid=0;
    for(const r of selected){
      const key=r[g]||"(blank)";
      const item=bins.get(key)||{key,n:0,sum:0};bins.set(key,item);
      if(count){item.n++;valid++;continue;}
      if(numeric(r[m])){const q=Number(r[m]);item.n++;item.sum+=q;grandSum+=q;valid++;}
    }
    current=[...bins.values()].filter(x=>x.n).map(x=>({key:x.key,value:count?x.n:ag==="Average"?x.sum/x.n:x.sum})).sort((a,b)=>b.value-a.value||a.key.localeCompare(b.key));
    const visible=current.slice(0,18);const total=count?selected.length:ag==="Average"?(valid?grandSum/valid:0):grandSum;
    $("rows").textContent=fmt.format(selected.length);$("groups").textContent=fmt.format(current.length);$("totalTitle").textContent=count?"Count":ag==="Average"?"Overall average":"Total";
    $("total").textContent=fmt.format(total);$("export").disabled=!current.length;
    $("chartTitle").textContent=(count?"Row count":ag+" of "+columns[m])+" by "+columns[g];
    $("help").textContent=current.length>18?"Showing top 18 groups. CSV includes all groups.":!current.length?"No numeric values in this view.":"";
    $("bars").replaceChildren();
    const low=Math.min(0,...visible.map(x=>x.value)), high=Math.max(0,...visible.map(x=>x.value)), range=high-low||1;
    const type=$('biChartType').value;
    if(type==='table'){
      const t=make('table');t.className='bi-chart-table';const head=t.createTHead().insertRow(), b=t.createTBody();
      for(const label of [columns[g]||'Group','Value']){const h=make('th',label);h.scope='col';head.append(h);}
      for(const v of visible){const tr=b.insertRow();tr.insertCell().textContent=v.key;tr.insertCell().textContent=fmt.format(v.value);}
      $('bars').append(t);
    }else if(type==='column'){
      const chart=make('div');chart.className='bi-column';
      for(const v of visible){const figure=make('figure'), track=make('div');track.className='v-track';const fill=make('span');fill.className='fill'+(v.value<0?' neg':'');fill.style.height=(100*Math.abs(v.value)/range)+'%';fill.style.bottom=(100*(Math.min(v.value,0)-low)/range)+'%';track.append(fill);figure.append(make('div',fmt.format(v.value)),track,make('figcaption',v.key));chart.append(figure);}
      $('bars').append(chart);
    }else for(const v of visible){
      const el=document.createElement("div");el.className="bar";
      const name=document.createElement("span");name.className="name";name.textContent=v.key;
      const track=document.createElement("span");track.className="track";track.setAttribute("aria-hidden","true");
      const fill=document.createElement("span");fill.className="fill"+(v.value<0?" neg":"");
      fill.style.left=(100*(Math.min(0,v.value)-low)/range)+"%";fill.style.width=(100*Math.abs(v.value)/range)+"%";track.append(fill);
      const val=document.createElement("span");val.className="value";val.textContent=fmt.format(v.value);el.append(name,track,val);$("bars").append(el);
    }
    try{if(csvSource)localStorage.setItem(uiKey,JSON.stringify(settings()));}catch{}
  }
  function escaped(text){let v=String(text);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';}
  $("export").addEventListener("click",()=>{
    if(!current.length)return;
    const content=escaped(columns[Number($("group").value)])+",Value\r\n"+current.map(r=>escaped(r.key)+","+r.value).join("\r\n");
    const saved=window.AvighnaAnalystCsv?.save(content);
    const url=URL.createObjectURL(new Blob([content],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=saved||"avighna-dashboard-summary.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    $("help").textContent=saved?"Device download started. Also saved "+saved+" in File Explorer → Downloads.":"Device download started. The in-game copy could not be saved.";
  });
  $("group").addEventListener("change",()=>{filterOptions();render()});
  for(const n of ["metric","agg","filter"])$(n).addEventListener("change",render);
  $("load").addEventListener("click",()=>{try{setData($("csv").value,"Pasted practice CSV");rememberStart('blank');setView('report');$("error").textContent="";}catch(e){$("error").textContent=e.message;}});
  $("reset").addEventListener("click",()=>{sample();$("error").textContent="";});
  let saved;try{const p=JSON.parse(localStorage.getItem("avighna.dashboard-studio.ui.v1"));if(p?.fixture)saved=p;}catch{}
  let startMode;try{startMode=localStorage.getItem(startKey);}catch{}
  if(startMode==='sample')setData(demo,sampleLabel,saved);
  else {blank();if(!startMode){$('biWelcome').hidden=false;root.querySelector('.bi-body').hidden=true;root.querySelector('.bi-pages').hidden=true;}}

})();
