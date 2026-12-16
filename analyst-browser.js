(() => {
  'use strict';
  const panel=document.querySelector('#app-browser');
  if(!panel)return;
  const catalog=[
    {title:'ChatGPT · Simulation',terms:['chatgpt','chat gpt','gpt','work coach','analytics coach'],summary:'Ask the local analyst coach about your current work. Scripted replies only, not an OpenAI service.',coach:true},
    {title:'Power BI practice · simulation',terms:['power bi','powerbi','dashboard','dashboard studio','charts','visualization','visualisation','reporting'],summary:'Build and filter charts with practice data or pasted CSV in Dashboard Studio.',body:'Choose a data source, group rows by a category, then select a measure to compare. Check the resulting bar chart against the source rows before using it as evidence.',app:'reporting',label:'Open Power BI practice'},
    {title:'Power BI download · unavailable here',terms:['power bi','powerbi','software downloads','install powerbi','install power bi'],summary:'This training browser cannot download or install real software. Use the built-in practice instead.',body:'No software is installed on your device. The practice app opens from this workstation and lets you build charts, apply filters and explore sample data.',app:'reporting',label:'Open Power BI practice'},
    {title:'VS Code practice · SQL and Python',terms:['sql','python','vs code','code editor','query','duplicate rows','data cleaning','pandas','refunds'],summary:'Find the code editor and learn how the workspace checks results.',body:'Open your assigned dataset. Run a small query first to understand the table and then compare a normal run with a check on changed input. Keep evidence for your handoff.',app:'analysis',label:'Open SQL / Python practice'},
    {title:'Refunds spreadsheet',terms:['excel','spreadsheet','sheets','workbook','formula','csv'],summary:'Edit cells, use practice formulas and compare results in Sheets.',body:'Select a cell to edit its contents in the formula bar. This training workbook supports cell references, basic arithmetic and common aggregates such as SUM and AVERAGE.',app:'sheets',label:'Open Sheets'},
    {title:'Analyst presentation guide',terms:['powerpoint','power point','presentation','slides','slide','briefing'],summary:'Create a handoff slide that connects your recommendation to evidence.',body:'Choose a layout and state your finding clearly. Use the result you verified in your workbook, then explain what action you recommend and why.',app:'slides',label:'Open PowerPoint practice'},
    {title:'Word practice · analyst reports',terms:['word','docx','word processor','memo','write a report'],summary:'Draft and save a local .docx report in the simulated Word app.',body:'State the question, summarize the result and record the decision or next step. In File, choose Save As to name the report inside this game.',app:'docs',label:'Open Word practice'},
    {title:'Mail practice · analyst handoff',terms:['mail','email','handoff','attachment','attach','inbox','send to vikram'],summary:'Attach a saved work file to simulated Mail and send it to a fictional colleague.',body:'Open Mail, write a subject and a brief explanation, then use the paperclip to browse in-game files. Check Sent for your message or Inbox for reviewer feedback.',app:'mail',label:'Open Mail practice'},
    {title:'File Explorer · training files',terms:['file explorer','downloads','documents','dataset location','datasets'],summary:'Browse this game’s training and saved files.',body:'Open Downloads for summaries saved by Dashboard Studio, or Work files for the ledger and assignment materials. This does not access your device folders.',app:'files',label:'Open File Explorer'}
  ];
  const topics=[['ChatGPT · Simulation','ChatGPT'],['Power BI practice','Power BI'],['Power BI download','Download Power BI'],['Build a chart','How do I build a chart?'],['Run a SQL query','How do I run a SQL query?']];
  panel.innerHTML=`<div class="dab-tabbar"><div class="dab-tabs" aria-label="Browser tabs"></div><button type="button" class="dab-newtab" aria-label="New tab">＋</button></div>
    <div class="dab-toolbar"><button type="button" class="dab-back" aria-label="Back">‹</button><button type="button" class="dab-next" aria-label="Forward">›</button><button type="button" class="dab-home" aria-label="Browser home">⌂</button>
    <form class="dab-address"><label class="dab-sr" for="daBrowserAddress">Address and search bar</label><input id="daBrowserAddress" type="search" maxlength="240" inputmode="search" autocomplete="off" spellcheck="false" placeholder="Search training resources or enter an address"><button type="submit" aria-label="Search from address bar">↵</button></form><span class="dab-badge">Training browser</span></div>
    <div class="dab-body"></div><p class="dab-foot">Training resources and optional Wikipedia lookup. No external website navigation, sign-ins or software downloads.</p>`;
  const $=s=>panel.querySelector(s), tabs=$('.dab-tabs'), body=$('.dab-body'), address=$('#daBrowserAddress');
  const empty=()=>({kind:'home'}), newState=()=>({pages:[empty()],i:0});
  let active=0;const states=[newState()];
  function node(tag,text){const el=document.createElement(tag);if(text)el.textContent=text;return el;}
  function button(text,handler,extra){const b=node('button',text);b.type='button';b.onclick=handler;if(extra)b.className=extra;return b;}
  const state=()=>states[active], page=()=>state().pages[state().i];
  function push(next){const h=state();h.pages.splice(++h.i);h.pages.push(next);if(h.pages.length>60){h.pages.shift();h.i--;}render();}
  function search(value){
    const q=value.trim().slice(0,240);
    if (!q){push(empty());return;}
    const external=/^(?:[a-z][a-z0-9+.\-]*:|\/\/|www\.|[^\s/]+\.[a-z]{2,}(?:[/?#:]|$))/i;
    push({kind:external.test(q)?'blocked':'results',q});
  }
  function matching(query){
    const text=query.toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
    if(!text)return [];
    return catalog.filter(record=>record.terms.some(term=>(' '+text+' ').includes(' '+term+' ')));
  }
  function launch(item){ const app=document.querySelector('[data-launch="'+item.app+'"]');if(app)app.click(); }

  const quotaKey='avighna-da-work-coach-limit-v1', limit=5;
  let quota={day:'',count:0};
  const today=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');};
  function useQuota() {
    const day=today();
    if(quota.day!==day)quota={day,count:0};
    try{
      const saved=JSON.parse(localStorage.getItem(quotaKey));
      if(saved?.day===day&&Number.isInteger(saved.count)&&saved.count>=0)quota.count=Math.min(limit,Math.max(quota.count,saved.count));
    }catch{}
    return quota;
  }
  function answer(q) {
    const prompts=[
      [/sql|duplicate|group by|join|query|select|dataset/i,'Start in SQL / Python. In Files, check the dataset’s columns. If you are checking duplicates, group by the order ID and view the counts first. Next, use those counts to explain the difference between repeated IDs and extra rows.'],
      [/spreadsheet|excel|sheets|formula|cell|csv/i,'Open Sheets and put your raw values in separate columns. Test your formula against a small range you can total manually, then expand the range. Double-check that your column headers are outside an AVERAGE or SUM range when you report the result.'],
      [/power\s*bi|dashboard|chart|visuali[sz]|\bbi\b/i,'In Power BI practice (Dashboard Studio), put the category you want to compare in Group by and select the measure under Value. Set one filter, then check that the resulting chart matches the data rows.'],
      [/python|pandas|script|data frame|dataframe/i,'In SQL / Python, select the Python tab and check the input columns first. Make one small check at a time and inspect the output before combining your results. Compare your result before and after applying a filter.'],
      [/slide|presentation|handoff|email|mail|review|recommend|report|feedback/i,'Open Slides to draft your handoff. State one verified finding, include the evidence that supports it, and recommend a next step. Then use Mail to send it to the reviewer named in your assignment. Check the Inbox for feedback.'],
      [/assignment|mission|next step|first|lost|stuck|what (?:do|should) i do|where .*start|refund|analys[ite]/i,'Open Work Dashboard first and identify what your reviewer needs at the end of this shift. Then use Files to locate the source or ask Vikram in the office for a hint on your active assignment.']
    ];
    return prompts.find(p=>p[0].test(q))?.[1]||null;
  }
  function coachScreen(cur){
    const form=node('form'), prompt=node('input');prompt.type='text';prompt.maxLength=400;prompt.autocomplete='off';prompt.placeholder='Ask an analyst-work question';
    prompt.setAttribute('aria-label','Message the simulated assistant');
    form.className='dab-coach-compose';
    const submit=node('button','Send');submit.type='submit';
    const area=node('section');area.className='dab-coach';
    const turns=node('div');turns.className='dab-coach-turns';turns.setAttribute('role','log');turns.setAttribute('aria-live','polite');
    const status=node('p');status.className='dab-coach-quota';status.setAttribute('role','status');
    function add(name, message){
      const turn=node('article');turn.className=name==='You'?'dab-coach-user':'dab-coach-local';
      turn.append(node('strong',name),node('p',message));turns.append(turn);
    }
    function meter(){const remaining=limit-useQuota().count;status.textContent=remaining?remaining+' of '+limit+' guided replies left today':'Daily free practice limit reached. Come back tomorrow; paid access isn’t available in this playtest.';submit.disabled=!remaining;prompt.disabled=!remaining;}
    add('ChatGPT · Simulation','I can guide you through analyst work in this simulator. Ask about SQL, Sheets, charts, or your handoff. I won’t do the assignment for you.');
    cur.turns.forEach(t=>add(...t));
    form.onsubmit=e=>{
      e.preventDefault();
      const message=prompt.value.trim();
      const current=useQuota();
      if(!message||current.count>=limit){meter();return;}
      const response=answer(message);
      if(response){current.count++;try{localStorage.setItem(quotaKey,JSON.stringify(current));}catch{}}
      const reply=response||'I only cover analyst work inside this simulator. Ask about SQL, Sheets, Power BI practice, Python, or a work handoff.';
      for(const turn of [['You',message],['ChatGPT · Simulation',reply]]){cur.turns.push(turn);add(...turn);}
      if(cur.turns.length>28){cur.turns.splice(0,2);turns.removeChild(turns.children[1]);turns.removeChild(turns.children[1]);}
      prompt.value='';meter();
      turns.scrollTop=turns.scrollHeight;
      if(!prompt.disabled)prompt.focus();
    };
    form.append(prompt,submit);
    area.append(node('h2','ChatGPT · Simulation'),node('p','Scripted Analyst practice, not OpenAI’s ChatGPT service. This conversation stays in this tab and clears when you close it or reload.'),status,turns,form);
    meter();body.append(area);
    turns.scrollTop=turns.scrollHeight;
  }
  function render(){
    const h=state(), current=page();
    tabs.replaceChildren();
    states.forEach((t,i)=>{
      const slot=node('div');slot.className='dab-tab';
      const pg=t.pages[t.i], title=pg.title||pg.q||'New tab';
      const pick=button(title,()=>{active=i;render();});
      pick.setAttribute('aria-current',i===active?'page':'false');
      const close=button('×',()=>{if(states.length===1){states[0]=newState();active=0;}else{states.splice(i,1);if(i<active||active===states.length)active--;}render();});
      close.setAttribute('aria-label','Close tab '+(i+1));
      slot.append(pick,close);tabs.append(slot);
    });
    $('.dab-back').disabled=h.i===0;$('.dab-next').disabled=h.i>=h.pages.length-1;
    $('.dab-newtab').disabled=states.length>=6;
    address.value=current.q||'';
    body.replaceChildren();
    if(current.kind==='home'){
      const main=node('div');main.className='dab-welcome';
      const mark=node('span','◉');mark.className='dab-mark';mark.setAttribute('aria-hidden','true');
      const title=node('h2','Training search');
      const hint=node('p','Find workstation resources or choose to look up a topic on Wikipedia.');
      const form=node('form');form.className='dab-main-search';
      const field=node('input');field.type='search';field.maxLength=240;field.autocomplete='off';field.spellcheck=false;field.placeholder='Search training resources';field.setAttribute('aria-label','Search training resources');
      const submit=node('button','Search');submit.type='submit';form.onsubmit=e=>{e.preventDefault();search(field.value);};
      const hints=node('div');hints.className='dab-suggestions';for(const [label,q] of topics)hints.append(button(label,()=>search(q)));
      form.append(field,submit);main.append(mark,title,hint,form,hints);body.append(main);
    }else if(current.kind==='blocked'){
      const message=node('div');message.className='dab-message';
      message.append(node('h2','External websites are disabled'),node('p','This address stayed in the simulator. Search for a training topic instead.'),button('Back to training search',()=>push(empty())));
      body.append(message);
    }else if(current.kind==='coach'){
      coachScreen(current);
    }else if(current.kind==='article'){
      const item=current.item;
      const main=node('article');main.className='dab-message';
      main.append(node('h2',item.title),node('p',item.summary),node('p',item.body),button(item.label,()=>launch(item),'dab-open'));
      body.append(main);
    }else{
      const section=node('div');section.className='dab-results';
      const found=matching(current.q);section.append(node('h2','Search results'),node('p',found.length?found.length+(found.length===1?' in-game result':' in-game results')+' for “'+current.q+'”':'No local results for “'+current.q+'”. Try Power BI, SQL, Excel or Slides.'));
      if(found[0]?.title==='Power BI practice · simulation'){const quick=node('section');quick.className='dab-guide';quick.append(node('strong','Quick guide · Power BI practice'),node('p','Pick a practice dataset, group values by one column, then compare the chart to the rows before writing your finding.'),button('Open Power BI practice',()=>launch(found[0]),'dab-open'));section.append(quick);}
      for(const item of found){
        const card=node('article');
        card.append(node('small','AVIGHNA TRAINING RESOURCE'),button(item.title,()=>push(item.coach?{kind:'coach',q:current.q,title:item.title,turns:[]}:{kind:'article',q:current.q,item,title:item.title}),'dab-result-link'),node('p',item.summary));
        section.append(card);
      }
      const reference=window.AvighnaBrowserReference;
      if(reference?.blocked(current.q)){
        const notice=node('p','Software and file downloads are blocked in this browser. The practice tools above are available inside the game.');notice.className='dab-guide';section.append(notice);
      }else if(reference){
        reference.offer(section,current.q,()=>page()===current&&section.isConnected&&!panel.hidden);
      }
      body.append(section);
    }
    body.scrollTop=0;
  }
  $('.dab-address').onsubmit=e=>{e.preventDefault();search(address.value);};
  $('.dab-home').onclick=()=>push(empty());
  $('.dab-back').onclick=()=>{if(state().i>0){state().i--;render();}};
  $('.dab-next').onclick=()=>{const h=state();if(h.i<h.pages.length-1){h.i++;render();}};
  $('.dab-newtab').onclick=()=>{if(states.length<6){states.push(newState());active=states.length-1;render();address.focus();}};
  panel.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='l'){e.preventDefault();address.focus();address.select();}});
  render();
})();
