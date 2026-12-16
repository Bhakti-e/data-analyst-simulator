/* User-triggered public reference lookup. Never opens a remote page or accepts a download. */
(() => {
 'use strict';
 const element=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;};
 const blocked=q=>/\b(download(?:s|ing|ed)?|install(?:er|ers|ation|ing)?|get (?:the )?(?:setup|installer|app))\b|\.(?:exe|msi|dmg|apk|deb|pkg|iso)(?=$|[/?#\s])/i.test(q);
 const htmlText=s=>String(s??'').trim().split(/\s+/).join(' ');
 let cached=new Map();
 async function articles(query){
  const key=query.toLocaleLowerCase('en-US');
  if(cached.has(key))return cached.get(key);
  const args=new URLSearchParams({
   origin:'*',action:'query',generator:'search',gsrsearch:query,gsrnamespace:'0',gsrlimit:'5',prop:'extracts',
   exintro:'1',explaintext:'1',exchars:'260',format:'json',formatversion:'2'
  });
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),10000);
  try {
   const reply=await fetch('https://en.wikipedia.org/w/api.php?'+args,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{'Accept':'application/json'}});
   if(!reply.ok)throw Error('Reference provider unavailable');
   const response=await reply.json();
   if(response?.error)throw Error('Reference provider returned an error');
   const pages=Array.isArray(response?.query?.pages)?response.query.pages:[];
   const records=pages.filter(r=>r?.ns===0&&Number.isInteger(r.pageid)&&r.pageid>0&&typeof r.title==='string')
    .sort((a,b)=>(a.index??99)-(b.index??99)).slice(0,5)
    .map(r=>({title:htmlText(r.title).slice(0,165),extract:htmlText(r.extract).slice(0,260),source:'https://en.wikipedia.org/?curid='+r.pageid}));
   if(cached.size>=16)cached.delete(cached.keys().next().value);
   cached.set(key,records);
   return records;
  }finally{clearTimeout(timer);}
 }
 function offer(container,raw,isCurrent=()=>true){
  const query=htmlText(raw).slice(0,140);
  if(!container||query.length<2||blocked(query)||/(?:^\S+:\/{1,3}|^[a-z]:[\\/]|^\\\\|[\w.+-]+@[\w.-]+\.[a-z]{2,})/i.test(query))return;
  if(/\b(?:password|secret|token|api key)\s*[:=]/i.test(query))return;
  const panel=element('article');panel.className='sim-public-reference';
  const heading=element('h3','Public reference lookup');
  const notice=element('p','Search English Wikipedia without leaving the simulator. Clicking the button sends your query to Wikipedia. Avoid private information.');
  const button=element('button','Search Wikipedia');button.type='button';
  const output=element('div');output.setAttribute('aria-live','polite');
  panel.append(heading,notice,button,output);
  container.append(panel);
  button.onclick=async()=>{
   if(button.disabled||!panel.isConnected||!isCurrent())return;
   button.disabled=true;output.textContent='Searching Wikipedia…';
   try {
    const records=await articles(query);
    if(!panel.isConnected||!isCurrent())return;
    output.replaceChildren();
    if(!records.length){output.textContent='No matching Wikipedia articles. Try a broader topic or fewer words.';return;}
    const list=element('ol');list.setAttribute('aria-label','Wikipedia search results');
    for(const record of records){
     const row=element('li');
     row.append(element('strong',record.title),element('p',record.extract||'An article matched this title, but a short extract wasn’t available.'),element('small','Wikipedia · '+record.source));
     list.append(row);
    }
    output.append(list,element('small','Article text from Wikipedia contributors and used under CC BY-SA 4.0. Titles and sources are displayed for reference; the game does not open external sites.'));
   }catch {
    if(panel.isConnected&&isCurrent())output.textContent='Wikipedia could not be reached. Local training results still work. Try again in a moment.';
   }finally{if(panel.isConnected&&isCurrent())button.disabled=false;}
  };
 }
 window.AvighnaBrowserReference=Object.freeze({blocked,offer});
})();
