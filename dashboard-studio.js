(function () {
  "use strict";
  const host = document.getElementById("dashboardStudio");
  if (!host || host.shadowRoot) return;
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
    </style><div class="studio"><header><div><div class="kicker">AVIGHNA · ANALYTICS WORKSTATION</div><h2>Dashboard Studio</h2><p class="muted">Build a chart from practice data, then export the grouped results.</p></div><span class="muted" id="source"></span></header>
    <div class="tools"><label>Group by<select id="group"></select></label><label>Metric<select id="metric"></select></label><label>Aggregate<select id="agg"><option>Sum</option><option>Average</option><option>Count</option></select></label><label id="filterLabel">Filter group<select id="filter"><option value="">All groups</option></select></label></div>
    <div class="tiles"><div class="tile"><span class="muted">Rows in view</span><strong id="rows"></strong></div><div class="tile"><span class="muted">Groups shown</span><strong id="groups"></strong></div><div class="tile"><span class="muted" id="totalTitle">Total</span><strong id="total"></strong></div></div>
    <section class="chart" aria-labelledby="chartTitle"><h3 id="chartTitle">Chart</h3><div id="bars" class="bars"></div></section>
    <div class="row"><button class="primary" id="export" type="button">Export summary CSV</button><span class="muted" id="help" aria-live="polite"></span></div>
    <details><summary>Load a practice CSV</summary><p class="muted">Paste a small sample with a header row. It stays in this tab.</p><label>CSV data<textarea id="csv" spellcheck="false"></textarea></label><div class="row"><button id="load" type="button">Use pasted CSV</button><button id="reset" type="button">Restore sample</button><span id="error" role="status"></span></div></details></div>`;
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
    filterOptions(saved?.filter);
    $("source").textContent=label;$("csv").value=src;render();
  }
  function render(){
    const g=Number($("group").value), m=Number($("metric").value), ag=$("agg").value, f=$("filter").value;
    const count=ag==="Count"||m<0; $("metric").disabled=count;
    const selected=f?rows.filter(r=>"v:"+r[g]===f):rows;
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
    for(const v of visible){
      const el=document.createElement("div");el.className="bar";
      const name=document.createElement("span");name.className="name";name.textContent=v.key;
      const track=document.createElement("span");track.className="track";track.setAttribute("aria-hidden","true");
      const fill=document.createElement("span");fill.className="fill"+(v.value<0?" neg":"");
      fill.style.left=(100*(Math.min(0,v.value)-low)/range)+"%";fill.style.width=(100*Math.abs(v.value)/range)+"%";track.append(fill);
      const val=document.createElement("span");val.className="value";val.textContent=fmt.format(v.value);el.append(name,track,val);$("bars").append(el);
    }
    try{localStorage.setItem("avighna.dashboard-studio.ui.v1",JSON.stringify({group:$("group").value,metric:$("metric").value,agg:ag,filter:f,fixture:csvSource===demo}));}catch{}
  }
  function escaped(text){let v=String(text);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';}
  $("export").addEventListener("click",()=>{
    if(!current.length)return;
    const content=escaped(columns[Number($("group").value)])+",Value\r\n"+current.map(r=>escaped(r.key)+","+r.value).join("\r\n");
    const url=URL.createObjectURL(new Blob([content],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="avighna-dashboard-summary.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    $("help").textContent="Summary CSV exported.";
  });
  $("group").addEventListener("change",()=>{filterOptions();render()});
  for(const n of ["metric","agg","filter"])$(n).addEventListener("change",render);
  $("load").addEventListener("click",()=>{try{setData($("csv").value,"Pasted practice CSV");$("error").textContent="";}catch(e){$("error").textContent=e.message;}});
  $("reset").addEventListener("click",()=>{setData(demo,sampleLabel);$("error").textContent="";});
  let saved;try{const p=JSON.parse(localStorage.getItem("avighna.dashboard-studio.ui.v1"));if(p?.fixture)saved=p;}catch{}
  setData(demo,sampleLabel,saved);
})();
