(() => {
 const panel=document.createElement('section');
 panel.id='ledger-evidence';
 panel.className='office-app';
 panel.innerHTML='<h3>Inspect a ledger record</h3><p>Use an order ID from your SQL result to compare the source rows. Matching rows are evidence to check, not permission to delete them.</p><form><label>Order ID <input id="evidence-order-id" type="text" inputmode="numeric" maxlength="16" required></label> <button>Find source rows</button></form><p role="status"></p><div style="overflow:auto"></div>';
 const dashboard=document.getElementById('dashboardAuditEvidence');
 if(!dashboard)return;
 dashboard.after(panel);
 const form=panel.querySelector('form'), input=panel.querySelector('input'), status=panel.querySelector('[role=status]'), result=panel.querySelector('div');
 const fields=['order_id','category','region','amount','refunded'];
 form.addEventListener('submit',event=>{
  event.preventDefault();
  result.replaceChildren();
  const id=input.value.trim();
  if(!/^\d{1,16}$/.test(id)){status.textContent='Enter the numeric order ID shown in your SQL result.';return;}
  const rows=(window.avighnaDashboardRows?.()??[]).filter(row=>String(row.order_id)===id);
  status.textContent=rows.length===0?'No source rows match this ID. Check the ID or reopen your SQL result.':rows.length===1?'One matching source row. This ID does not repeat in the current ledger.':rows.length+' matching source rows. Compare the values and verify with the ledger owner before making changes.';
  if(!rows.length)return;
  const table=document.createElement('table');
  const header=table.createTHead().insertRow();
  for(const label of ['Source match',...fields]){const th=document.createElement('th');th.scope='col';th.textContent=label;header.append(th);}
  const body=table.createTBody();
  rows.forEach((row,i)=>{const tr=body.insertRow();[i+1,...fields.map(key=>row[key]??'')].forEach(value=>{tr.insertCell().textContent=value;});});
  result.append(table);
 });
 function refresh(){
  const open=window.DaAuditState?.get()?.open;
  panel.hidden=!open;
  if(!open){input.value='';status.textContent='';result.replaceChildren();}
 }
 document.addEventListener('avighna:dashboard-open',refresh);
 refresh();
})();
