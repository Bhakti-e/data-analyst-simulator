/* Written notes are self-reviewed. The checks here are hints plus a gate for empty or off-topic text, not a grade. */
(() => {
'use strict';
const numberWords={zero:'0',one:'1',two:'2',three:'3',four:'4',five:'5',six:'6',seven:'7',eight:'8',nine:'9',ten:'10',eleven:'11',twelve:'12',thirteen:'13',fifteen:'15',twenty:'20',thirty:'30',forty:'40',eighty:'80',hundred:'100'};
function normalize(value){
 return String(value??'').normalize('NFKC').toLowerCase().replace(/(?<=\d),(?=\d)/g,'').replace(/[’‘]/g,"'")
  .replace(/[–—]/g,'-').replace(/\b(?:one hundred(?: and)? twenty|a hundred(?: and)? twenty)\b/g,'120')
  .replace(/\bseventy[- ]five\b/g,'75').replace(/\b(?:per\s*cent|percent)\b/gi,'%').replace(/\s+/g,' ').trim()
  .replace(/\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|thirty|forty|eighty|hundred)\b/g,x=>numberWords[x]);
}
// Patterns arrive as strings (career-cases.json) or RegExp objects (workday.js).
const rule=(pattern,flags)=>new RegExp(pattern.source??pattern,flags);
function conflicts(note,pattern){
 for(const hit of note.matchAll(rule(pattern,'gi'))){
  // A preceding negation can make an otherwise-matching instruction an explicit warning.
  const lead=note.slice(Math.max(0,hit.index-44),hit.index).split(/[.!?;:]/).pop();
  if(/\b(?:not|no|never|avoid|instead of|don't|dont|shouldn't|shouldnt|cannot|can't|mustn't|mustnt|rather than)\b[^,]{0,42}$/.test(lead))continue;
  if(/\b(?:not|never|doesn't|didn't|doesnt|didnt|isn't|isnt)\b/.test(hit[0]))continue;
  return true;
 }
 return false;
}
function assess(text,{criteria=[],contradictions=[],min=12}={}){
 const note=normalize(text);
 const words=String(text??'').toLowerCase().split(/\s+/).map(w=>w.replace(/[^\p{L}\p{N}]+/gu,'')).filter(Boolean);
 const items=criteria.map(([label,pattern])=>({label,spotted:rule(pattern,'i').test(note)}));
 const warnings=contradictions.filter(([,pattern])=>conflicts(note,pattern)).map(([hint])=>hint);
 let message='';
 if(words.length<min)message='Write at least '+min+' words about what you checked, what it means and what happens next.';
 else if(new Set(words).size<Math.ceil(min*0.6))message='Your note repeats the same few words. Explain your reasoning in full sentences.';
 else if(!items.some(item=>item.spotted))message='We couldn’t connect your note to this task. Mention the evidence or decision it is about.';
 return {ready:!message,message,items,warnings};
}
let panels=0;
const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
// `ticked` is a Set owned by the caller, so ticks survive a redraw. `blocked` explains why finishing is unavailable.
function panel({assessment,model,ticked,blocked='',onRevise,onFinish,reviseClass,finishClass}){
 const box=make('section',undefined,'note-review'),id='note-review-'+(++panels);
 box.tabIndex=-1;box.setAttribute('aria-labelledby',id);
 const title=make('h4','Check your note yourself');title.id=id;
 const status=make('p','','note-review-status');status.setAttribute('role','status');
 const list=make('fieldset');list.append(make('legend','Tick what your note covers'));
 for(const item of assessment.items){
  const label=make('label',undefined,'note-review-item'),check=make('input'),text=make('span',item.label);
  check.type='checkbox';check.checked=ticked.has(item.label);
  check.onchange=()=>{if(check.checked)ticked.add(item.label);else ticked.delete(item.label);};
  text.append(make('small',item.spotted?'we spotted this':'we couldn’t spot this, check it yourself','note-review-hint'));
  label.append(check,text);list.append(label);
 }
 box.append(title,make('p','This is a self-check, not a grade. The hints only match wording and can be wrong in either direction.'),status,list);
 if(assessment.warnings.length){
  const caution=make('div',undefined,'note-review-warnings'),items=make('ul');
  for(const warning of assessment.warnings)items.append(make('li',warning));
  caution.append(make('h5','Worth a second look: your note may conflict with this task'),items);box.append(caution);
 }
 const example=make('div',undefined,'note-review-model');example.append(make('h5','Model answer (one good way to say it)'),make('p',model));
 const actions=make('div',undefined,'note-review-actions');
 const revise=make('button','Revise my note',reviseClass),finish=make('button','Finish self-review',finishClass);
 revise.type=finish.type='button';revise.onclick=onRevise;finish.onclick=onFinish;finish.disabled=!!blocked;
 actions.append(revise,finish);box.append(example,actions);
 if(blocked){const why=make('p',blocked,'note-review-blocked');why.id=id+'-blocked';finish.setAttribute('aria-describedby',why.id);box.append(why);}
 const spotted=assessment.items.filter(item=>item.spotted).length;
 // Filled after insertion so that screen readers announce it.
 setTimeout(()=>{status.textContent='Self-review open. Hints spotted '+spotted+' of '+assessment.items.length+' points'+(assessment.warnings.length?' and '+assessment.warnings.length+' possible conflict(s)':'')+'.';},100);
 return box;
}
window.AvighnaNoteReview={normalize,assess,panel};
})();
