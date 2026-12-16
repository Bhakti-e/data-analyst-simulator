(() => {
  'use strict';
  const panel=document.querySelector('#app-browser');
  if(!panel)return;
  const catalog=[
    {title:'Power BI practice · simulation',terms:['power bi','powerbi','dashboard','dashboard studio','charts','visualization','visualisation','reporting'],summary:'Build and filter charts with practice data or pasted CSV in Dashboard Studio.',body:'Choose a data source, group rows by a category, then select a measure to compare. Check the resulting bar chart against the source rows before using it as evidence.',app:'reporting',label:'Open Power BI practice'},
    {title:'Power BI download · unavailable here',terms:['power bi','powerbi','software downloads','install powerbi','install power bi'],summary:'This training browser cannot download or install real software. Use the built-in practice instead.',body:'No software is installed on your device. The practice app opens from this workstation and lets you build charts, apply filters and explore sample data.',app:'reporting',label:'Open Power BI practice'},
    {title:'SQL / Python workbook',terms:['sql','python','query','duplicate rows','data cleaning','pandas','refunds'],summary:'Find the code editor and learn how the workspace checks results.',body:'Open your assigned dataset. Run a small query first to understand the table and then compare a normal run with a check on changed input. Keep evidence for your handoff.',app:'analysis',label:'Open SQL / Python'},
    {title:'Refunds spreadsheet',terms:['excel','spreadsheet','sheets','workbook','formula','csv'],summary:'Edit cells, use practice formulas and compare results in Sheets.',body:'Select a cell to edit its contents in the formula bar. This training workbook supports cell references, basic arithmetic and common aggregates such as SUM and AVERAGE.',app:'sheets',label:'Open Sheets'},
    {title:'Analyst presentation guide',terms:['powerpoint','power point','presentation','slides','slide','briefing'],summary:'Create a handoff slide that connects your recommendation to evidence.',body:'Choose a layout and state your finding clearly. Use the result you verified in your workbook, then explain what action you recommend and why.',app:'slides',label:'Open Slides'}
  ];
  const topics=[['Power BI practice','Power BI'],['Power BI download','Download Power BI'],['Build a chart','How do I build a chart?'],['Run a SQL query','How do I run a SQL query?']];
  panel.innerHTML=`<div class="dab-tabbar"><div class="dab-tabs" aria-label="Browser tabs"></div><button type="button" class="dab-newtab" aria-label="New tab">＋</button></div>
    <div class="dab-toolbar"><button type="button" class="dab-back" aria-label="Back">‹</button><button type="button" class="dab-next" aria-label="Forward">›</button><button type="button" class="dab-home" aria-label="Browser home">⌂</button>
    <form class="dab-address"><label class="dab-sr" for="daBrowserAddress">Address and search bar</label><input id="daBrowserAddress" type="search" maxlength="240" inputmode="search" autocomplete="off" spellcheck="false" placeholder="Search training resources or enter an address"><button type="submit" aria-label="Search from address bar">↵</button></form><span class="dab-badge">Training browser</span></div>
    <div class="dab-body"></div><p class="dab-foot">In-game resources only. No real websites, sign-ins or software downloads.</p>`;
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
      const hint=node('p','Search the resources available inside your workstation.');
      const form=node('form');form.className='dab-main-search';
      const field=node('input');field.type='search';field.maxLength=240;field.autocomplete='off';field.spellcheck=false;field.placeholder='Search training resources';field.setAttribute('aria-label','Search training resources');
      const submit=node('button','Search');submit.type='submit';form.onsubmit=e=>{e.preventDefault();search(field.value);};
      const hints=node('div');hints.className='dab-suggestions';for(const [label,q] of topics)hints.append(button(label,()=>search(q)));
      form.append(field,submit);main.append(mark,title,hint,form,hints);body.append(main);
    }else if(current.kind==='blocked'){
      const message=node('div');message.className='dab-message';
      message.append(node('h2','External websites are disabled'),node('p','This address stayed in the simulator. Search for a training topic instead.'),button('Back to training search',()=>push(empty())));
      body.append(message);
    }else if(current.kind==='article'){
      const item=current.item;
      const main=node('article');main.className='dab-message';
      main.append(node('h2',item.title),node('p',item.summary),node('p',item.body),button(item.label,()=>launch(item),'dab-open'));
      body.append(main);
    }else{
      const section=node('div');section.className='dab-results';
      const found=matching(current.q);section.append(node('h2','Search results'),node('p',found.length?found.length+(found.length===1?' in-game result':' in-game results')+' for “'+current.q+'”':'No local results for “'+current.q+'”. Try Power BI, SQL, Excel or Slides.'));
      if(found[0]===catalog[0]){const quick=node('section');quick.className='dab-guide';quick.append(node('strong','Quick guide · Power BI practice'),node('p','Pick a practice dataset, group values by one column, then compare the chart to the rows before writing your finding.'),button('Open Power BI practice',()=>launch(catalog[0]),'dab-open'));section.append(quick);}
      for(const item of found){
        const card=node('article');
        card.append(node('small','AVIGHNA TRAINING RESOURCE'),button(item.title,()=>push({kind:'article',q:current.q,item,title:item.title}),'dab-result-link'),node('p',item.summary));
        section.append(card);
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
