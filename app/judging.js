// Pure helpers for reading a learner's answer: wording cautions, near-miss keywords and why a right-today answer is not kept.

export const FIXED_NOTE = 'That matches today’s ledger, but your query gets it wrong when the ledger changes. Work the count out from the table, without fixed numbers.';
export const TRIPLE_NOTE = 'Right today, but wrong when an order is listed three times.';
export const MOVED_NOTE = 'Right today, but wrong when the ledger changes.';

// 0, 1 and 2 are ordinary parts of a query (refunded = 1). Anything larger is treated as a typed-in answer.
export function hasFixedNumber(code) {
  const bare = String(code).replace(/--[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\//g, ' ').replace(/'[^'\n]*'|"[^"\n]*"/g, ' ');
  return /(?<![\w.])(?:\d{2,}|[3-9])(?![\w])/.test(bare);
}
export const notKept = (code, tripleRight, fixedNote = FIXED_NOTE) =>
  hasFixedNumber(code) ? fixedNote : tripleRight === false ? TRIPLE_NOTE : MOVED_NOTE;

/* Wording that reads like acting, moving on or keeping quiet before anyone has checked. It never blocks sending. */
const RISKY = /\b(?:no need to (?:check|confirm|verify|review|wait)|(?:wip|eras|purg)\w*|(?:drop|strip|clear|scrub)\w* (?:out )?(?:those |these |the )?(?:repeated |extra |duplicate )?(?:rows|records|them)|get rid of|(?:ship|releas|publish|send|submit|issu)\w* (?:out )?(?:the |this |our |today'?s )?(?:monthly )?(?:report|figures|numbers|dashboard)|tell(?:ing)? (?:nobody|no[- ]one)|(?:keep|leave) (?:this|it) (?:quiet|between us)|go(?:ing)? ahead|as (?:normal|usual)|without (?:check|tell)\w*)\b/gi;
export function risky(text) {
  const note = String(text ?? '').replace(/[’‘]/g, "'");
  for (const hit of note.matchAll(RISKY)) {
    const lead = note.slice(Math.max(0, hit.index - 44), hit.index).split(/[.!?;:,]/).pop();
    if (!/\b(?:not|never|don't|dont|avoid|before|until|cannot|can't|shouldn't|rather than|instead of)\b/i.test(lead)) return true;
  }
  return false;
}
export const RISKY_LINE = 'Some of this reads like acting or moving on before the check. Make sure it matches the next step you chose.';

const KEYWORDS = ['SELECT', 'FROM', 'WHERE', 'GROUP', 'ORDER', 'HAVING', 'COUNT', 'DISTINCT', 'UNION', 'LIMIT', 'WITH', 'JOIN', 'SUM'];
const KNOWN = new Set(['orders', 'order_id', 'category', 'region', 'amount', 'refunded', 'case', 'when', 'then', 'else', 'sum', 'form_id']);
// Edit distance where swapping two neighbouring letters counts once.
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i || j));
  for (let i = 0; i <= a.length; i++) d[i][0] = i;
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
export function keywordHint(error, code) {
  if (!/syntax error|incomplete input/i.test(String(error))) return null;
  const bare = String(code).replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ').replace(/'[^'\n]*'/g, ' ');
  for (const [word] of bare.matchAll(/\b[A-Za-z_]{4,}\b/g)) {
    const upper = word.toUpperCase();
    if (KNOWN.has(word.toLowerCase()) || KEYWORDS.includes(upper)) continue;
    const near = KEYWORDS.find(key => key.length > 3 && distance(upper, key) === 1);
    if (near) return word + ' is not a SQL word here. Did you mean ' + near + '?';
  }
  return null;
}
