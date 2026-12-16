(() => {
 'use strict';
 const words=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
 const n='(?:[0-9]+|'+words.join('|')+')';
 const after=RegExp('\\b('+n+')\\s+(?:verified\\s+|suspected\\s+|additional\\s+)?(?:(?:extra|duplicate[ds]?|repeated)\\s+(?:order\\s+)?(?:rows?|records?|entries|transactions?|ids?)|duplicates?|extras?|(?:rows?|records?|orders?)\\s+with\\s+(?:repeated|duplicate[ds]?)\\s+(?:order\\s+)?ids?)\\b','gi');
 const before=RegExp('\\b(?:duplicate(?:d)?(?:\\s+row)?\\s+count|(?:extra|duplicate[ds]?|repeated)\\s+(?:rows?|records?|orders?)|duplicates?)\\s*(?:was|were|is|are|came to|total(?:ed)?|of|=|:|—|-)?\\s*('+n+')\\b','gi');
 const safe=/\b(?:verif(?:y|ies|ied|ication)|cross[- ]?check|check(?:ing|ed)?|confirm(?:ing|ed)?|reconcil(?:e|ing|iation)|compar(?:e|ing|ed)|investigat(?:e|ing|ion)|validat(?:e|ing|ed)|trac(?:e|ing)|review(?:ing)?|match(?:ing)?)\b/i;
 const context=/\b(?:duplicates?|order\s*(?:id|number)s?|ledger owner|source (?:ledger|data|rows?|records?|transactions?)|original (?:ledger|rows?|records?|transactions?)|receipts?|invoices?|payment references?)\b/i;
 const decision=/\b(?:recommend|suggest|propose|next step|should|could|please|would|let.s|need to|ask|plan to|before|until)\b|^\s*(?:verify|check|confirm|reconcile|review|compare|investigate|trace|validate|cross[- ]?check)\b/i;
 const wrong=/\b(?:recommend|suggest|should|please|can)\s+(?:that we\s+|we\s+|to\s+)?(?:publish(?:ing)?[^.;\n]{0,50}unchanged|delet(?:e|ing)[^.;\n]{0,45}(?:duplicate|matching|source)[^.;\n]{0,15}(?:now|immediately))\b/i;
 const negated=/\b(?:do not|don't|dont|never|no need to|skip)\s+(?:verify|check|review|confirm|reconcile|investigate|validate)\b/i;
 const unsafe=/\b(?:delete|remove)\b[^.;\n]{0,80}\b(?:before|without|instead of)\s+(?:checking|verification|verifying|confirming|reviewing)\b/i;
 window.AvighnaAuditReview=Object.freeze({
  verified(message,expected){
   const text=String(message??'').toLowerCase();
   const counts=[...text.matchAll(after),...text.matchAll(before)].map(m=>/^\d+$/.test(m[1])?Number(m[1]):words.indexOf(m[1].toLowerCase()));
   if(!counts.includes(expected)||counts.some(x=>x!==expected))return {approved:false,reason:'count'};
   const recommendation=text.split(/(?<=[.!?;])\s+|\n+/).some(part=>safe.test(part)&&decision.test(part)&&context.test(part)&&!negated.test(part));
   if(!recommendation||wrong.test(text)||unsafe.test(text))return {approved:false,reason:'recommendation'};
   return {approved:true};
  }
 });
})();
