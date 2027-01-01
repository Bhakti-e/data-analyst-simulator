/* Day 1 handoff. Approval checks facts: verified SQL, the chosen next step, the stated count and a
   length gate. The wording is self-reviewed, not graded. Load note-review.js first. */
(() => {
 'use strict';
 const words=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
 // A number on its own: not part of 2,700, 3.5, A-103 or twenty-three.
 const alone=x=>'(?<![\\w-]|\\d[.,])(?:'+x+')(?![\\w-]|[.,]\\d)';
 // Numbers that name orders are not the count.
 const orderRef=/(?:\b(?:orders?(?:[ -]?(?:ids?|numbers?|no\.?))?|ids?)|#)\s*(?:(?:is|are)\s+)?[:#(]?\s*\d+(?:(?:\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*)\d+)*/g;
 const idList=/\b\d+(?:\s*,\s*\d+)+\s*,?\s*(?:and|&)\s+\d+\b|\b\d+(?:\s*,\s+\d+){2,}\b/g;
 // Listed in the order shown; the right one is not first.
 const options=Object.freeze([
  {id:'delete',label:'Delete the repeated rows from the ledger now',consequence:'Deleting now destroys the record of what the export contained. If any of those rows are real sales, the figures would be wrong with nothing left to check them against.'},
  {id:'publish',label:'Publish the report today and check the rows later',consequence:'A total that may be overstated would reach the manager first, and decisions could be made on it before anyone had checked.'},
  {id:'check',label:'Ask finance to check the repeated rows against the source transactions before anything is changed',correct:true},
  {id:'silent',label:'Leave the report as it is and tell nobody',consequence:'The report could stay overstated, nobody who can find the cause would hear about it, and the same rows could turn up again next month.'}
 ].map(Object.freeze));
 const option=id=>options.find(item=>item.id===id);
 // What approval needs, in the words the learner sees.
 const requirements=Object.freeze([
  ['evidence','A verified SQL count of the extra rows. Run your query in the Code Editor.'],
  ['choice','The right next step under “What should happen next?”.'],
  ['count','That same count written in your email, as digits or a word. Order IDs do not count.'],
  ['detail','At least 8 words of your own, without repeating words as filler.']
 ].map(Object.freeze));
 function countStated(message,expected){
  const text=String(message??'').toLowerCase().replace(orderRef,' ').replace(idList,' ');
  // Match the claimed quantity of extra/repeated rows, not any incidental number.
  const numbers='(?:[0-9]+|'+words.join('|')+')';
  const quantity=alone(numbers);
  const claimPatterns=[
    '('+quantity+')\\s+(?:extra|duplicate[ds]?|repeated|additional|more)\\s+(?:order\\s+)?(?:rows?|records?|entries?|transactions?)\\b',
    '('+quantity+')\\s+(?:rows?|records?|entries?|transactions?)\\s+(?:are|were)\\s+(?:extra|duplicate[ds]?|repeated|additional)\\b',
    '('+quantity+')\\s+duplicates?\\b',
    '\\b(?:extra|duplicate[ds]?|repeated|additional)\\s+(?:rows?|records?|entries?|transactions?)\\s*(?:are|were|is|was|:|=)\\s*('+quantity+')'
  ];
  let claims=claimPatterns.flatMap(pattern=>[...text.matchAll(new RegExp(pattern,'gi'))]);
  if(!claims.length)claims=[...text.matchAll(new RegExp('('+quantity+')\\s+(?:rows?|records?|entries?|transactions?)\\b','gi'))];
  if(!claims.length)claims=[...text.matchAll(new RegExp('\\b(?:rows?|records?|entries?)\\b[^.!?;]{0,40}\\ball\\s+('+quantity+')\\s+of\\s+them\\b','gi'))];
  const values=claims.map(m=>/^\d+$/.test(m[1])?Number(m[1]):words.indexOf(m[1]));
  return values.length>0&&values.every(value=>value===expected);
 }
 const longEnough=message=>window.AvighnaNoteReview.assess(message,{criteria:[['any text',/(?:)/]],min:8}).ready;
 window.AvighnaAuditReview=Object.freeze({
  options,option,requirements,countStated,
  /* expected is the verified count, or undefined when no query has been verified. */
  check({message,expected,choice}){
   const known=Number.isInteger(expected);
   const failed={
    evidence:!known,
    choice:!option(choice)?.correct,
    count:known&&!countStated(message,expected),
    detail:!longEnough(message)
   };
   const unmet=Object.keys(failed).filter(code=>failed[code]);
   return {approved:!unmet.length,unmet};
  },
  feedback(unmet,choice){
   const picked=option(choice);
   return 'Not approved yet. Still needed:\n'+requirements.filter(([code])=>unmet.includes(code)).map(([code,text])=>
    '• '+(code==='choice'&&picked?'A different next step. You chose “'+picked.label+'”. '+picked.consequence:text)).join('\n');
  },
  /* Self-review checklist. The hints only match wording and never block sending. */
  assess(message,expected){
   const report=window.AvighnaNoteReview.assess(message,{min:8,
    criteria:[
     ['It states how many extra rows there are',/(?:)/],
     ['It says how you found them',/duplicat|repeat|twice|unique|distinct|order id|query|sql/],
     ['It says who should check what before anything changes',/check|confirm|verif|review|finance|owner|team/],
     ['It says the source ledger was left unchanged',/unchanged|untouched|not (?:been )?(?:chang|edit|delet|alter)|(?:haven't|have not|did not|didn't) (?:chang|edit|delet|alter|touch)|before (?:anyone|anything|any|we)/]
    ],
    contradictions:[['It mentions deleting, removing, publishing or sending the report. Check this matches the next step you chose.',/\b(?:delet\w*|remov\w*|publish\w*|send(?:ing)? the report)\b/]]
   });
   report.items[0].spotted=countStated(message,expected);
   return report;
  },
  model:expected=>'Hi Vikram, the ledger has '+expected+' extra rows from repeated order IDs. I found them by comparing all rows with the distinct order IDs. Please ask finance to check those rows against the source transactions before anything is changed. I have left the source ledger unchanged.'
 });
})();
