// Day 1 content, data and pure state logic. No DOM and no globals: the tests import this file directly.
import { QUERY_LIMIT, cleanRun } from '../tasks/code.js';
import { wordCount } from '../tasks/message.js';
import { FIXED_NOTE, notKept, risky, RISKY_LINE, keywordHint } from '../judging.js';
export { QUERY_LIMIT };

export const VERSION = 1;
export const STARTER = '-- How many rows are extra?\n';
export const ROWS_SHOWN = 20;

/* ---------- Ledger ---------- */

export const COLUMNS = Object.freeze(['order_id', 'category', 'region', 'amount', 'refunded']);
const CATEGORIES = ['Electronics', 'Home', 'Books'];
const REGIONS = ['North', 'South', 'West'];

// Same data as the day 1 ledger in analyst.bundle.js (that file needs the 3D scene to load).
// tests/app-day1.test.mjs compares the two row by row.
export function buildLedger() {
  const rows = [];
  for (let id = 1; id <= 48; id++) {
    const category = CATEGORIES[(id - 1) % 3];
    const region = REGIONS[Math.floor((id - 1) / 3) % 3];
    const amount = category === 'Electronics' ? 2000 + 100 * (id % 5) : category === 'Home' ? 800 + 50 * (id % 4) : 300 + 20 * (id % 6);
    const refunded = Number(category === 'Electronics' ? id % 2 === 1 : id % 11 === 0);
    rows.push({ order_id: id, category, region, amount, refunded });
  }
  return [...rows, { ...rows[10] }, { ...rows[12] }, { ...rows[32] }];
}

// The test copy: more repeats (one order listed three times) and one new order. Listing an order three
// times means "orders that repeat" and "extra rows" give different numbers.
export const changedLedger = rows => [...rows, { ...rows[0] }, { ...rows[0] }, { ...rows[1] }, { ...rows[2], order_id: 1049 }];

// One order listed three times, nothing else changed.
export const tripleLedger = rows => [...rows, { ...rows[0] }, { ...rows[0] }];

export const extraRows = rows => rows.length - new Set(rows.map(row => row.order_id)).size;

// How many order IDs appear more than once. Not the same thing as the number of extra rows.
export const repeatedOrders = rows => {
  const seen = new Map();
  for (const row of rows) seen.set(row.order_id, (seen.get(row.order_id) ?? 0) + 1);
  return [...seen.values()].filter(count => count > 1).length;
};

/* ---------- Content ---------- */

export const TITLE = 'Day 1: Audit the sales ledger';
export const BRIEF = Object.freeze([
  'Morning. Dev, our manager, thinks some sales were exported twice, and that this month’s report is too high because of it.',
  'Before anyone corrects anything, I need to know how many extra rows the sales ledger holds. Count them with SQL, then email Vikram your number and what you think should happen next.',
  'Please leave the source data as it is.'
]);

export const GOAL = 'Count the extra rows in the sales ledger with one query.';

export const DONE_MEANS = Object.freeze([
  'A query that counts the extra rows and still works if the ledger changes',
  'An email to Vikram with that number',
  'Your pick for what should happen next',
  'The source ledger left as you found it'
]);

export const TABLE_COLUMNS = Object.freeze([
  ['order_id', 'integer', 'Identifies an order. Each order should be listed once.'],
  ['category', 'text', 'Electronics, Home or Books'],
  ['region', 'text', 'North, South or West'],
  ['amount', 'integer', 'Order value in rupees'],
  ['refunded', 'integer', '1 if the order was refunded, otherwise 0']
]);

export const HINTS = Object.freeze([
  Object.freeze({
    name: 'Nudge',
    text: 'An order should be in the ledger once. What would the table look like if one had been exported twice?'
  }),
  Object.freeze({
    name: 'Method',
    text: 'Compare two counts: all the rows, and the different order IDs. SQL can do both in one SELECT, with a comma between them.',
    code: '-- COUNT counts rows.\nSELECT COUNT(*) FROM library_loans;\n\n-- DISTINCT keeps each value once.\nSELECT DISTINCT city FROM library_loans;'
  }),
  Object.freeze({
    name: 'Worked example',
    text: 'A door log called badge_scans should hold each scan once, but one was saved twice. These two queries return 4 and 3.',
    code: 'SELECT COUNT(*) FROM badge_scans;\n\nSELECT COUNT(DISTINCT scan_id) FROM badge_scans;',
    after: 'What do those two numbers tell you about the extra rows? Now do the same for your own table, in one query.'
  })
]);

// The worked example opens only after the learner has tried something.
export const hintLocked = state => state.hintsShown === HINTS.length - 1 && !state.run;

export const STEPS = Object.freeze([
  { view: 'brief', label: 'Brief' },
  { view: 'work', label: 'Work' },
  { view: 'send', label: 'Send' },
  { view: 'feedback', label: 'Feedback' }
]);

export const PRACTISED = Object.freeze([
  'Finding repeated rows with SQL, in a way that holds up when the data changes.',
  'Reporting a finding with its number, so someone else can act on it.',
  'Leaving source data alone until the people who own it have checked.'
]);

export const CHANGED_NOTE = FIXED_NOTE;
export const ONE_SELECT = 'Only your last statement is shown. Put both counts in one SELECT.';
export const BOTH_COUNTS = 'You have both counts. How do you get from them to the extra rows?';
export const REPEATED_LIST = 'These are the repeated orders. Now count their extra copies.';

export const ORDERS_NOT_ROWS = 'That counts the orders that repeat, not the extra rows. An order listed three times adds two extra rows.';

export const passMessage = value =>
  'You showed that ' + value + ' rows repeat an order already in the ledger. Your query also held up on a test copy with more repeats, so it counts them rather than guessing.';

export const businessChange = rows =>
  'The monthly report is on hold while finance checks ' + extraRows(rows) + ' repeated rows against the source transactions.';

export const wrapTitle = rows => 'You stopped a report with ' + extraRows(rows) + ' repeated rows';

/* ---------- Run results ---------- */

// Turns what the SQL worker sent back into the record that is shown and saved.
// Right shape, wrong question: says what the learner has in front of them.
function lookingAt(reply, ledger) {
  const { rows } = reply;
  const distinct = new Set(ledger.map(row => row.order_id)).size;
  if (rows.length === 1 && rows[0].length === 2 && [...rows[0]].sort((a, b) => a - b).join() === [distinct, ledger.length].join()) {
    return { headline: 'Two counts', hint: BOTH_COUNTS };
  }
  const repeated = [...new Set(ledger.filter((row, i) => ledger.findIndex(other => other.order_id === row.order_id) !== i).map(row => row.order_id))].sort((a, b) => a - b);
  const listed = rows.length === repeated.length && reply.columns.some((_, i) => rows.map(row => row[i]).sort((a, b) => a - b).join() === repeated.join());
  return listed ? { headline: rows.length + ' repeated orders', hint: REPEATED_LIST } : null;
}

export function judgeRun(sql, reply, changed, ledger = buildLedger()) {
  const base = { sql, pass: false, columns: [], rows: [], total: 0, truncated: false, value: null, error: '' };
  if (reply.error !== undefined) {
    return { ...base, kind: 'error', headline: 'The query did not run', hint: keywordHint(reply.error, sql) ?? reply.hint, error: String(reply.error) };
  }
  const result = {
    ...base,
    columns: reply.columns.map(String),
    rows: reply.rows.slice(0, ROWS_SHOWN),
    total: reply.rows.length,
    truncated: !!reply.truncated
  };
  if (reply.hint) {
    if (reply.statements > 1) return { ...result, kind: 'explore', headline: 'One result at a time', hint: ONE_SELECT };
    const seen = lookingAt(reply, ledger);
    if (seen) return { ...result, kind: 'explore', ...seen };
  }
  // A table of several rows or columns is looking around, not a wrong answer.
  if (reply.hint && (result.total > 1 || (result.total === 1 && result.columns.length > 1))) {
    const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
    const rows = (result.truncated ? 'More than ' : '') + count(result.total, 'row');
    return { ...result, kind: 'explore', headline: rows + ', ' + count(result.columns.length, 'column'), hint: 'When you are ready, return one number.' };
  }
  if (reply.hint) return { ...result, kind: 'fail', headline: 'Not yet', hint: reply.hint };
  const value = reply.rows[0][0];
  const other = reply.changedRows;
  const answer = other?.length === 1 && other[0].length === 1 ? other[0][0] : null;
  if (answer !== extraRows(changed)) {
    const tripleRight = reply.tripleAnswer === undefined ? undefined : reply.tripleAnswer === extraRows(tripleLedger(ledger));
    return { ...result, kind: 'fail', headline: 'Not yet', hint: answer === repeatedOrders(changed) ? ORDERS_NOT_ROWS : notKept(sql, tripleRight) };
  }
  return { ...result, kind: 'pass', pass: true, value, headline: 'Verified: ' + value + ' extra rows', hint: passMessage(value) };
}

/* ---------- State ---------- */

export const initialState = () => ({
  v: VERSION,
  view: 'brief',       // last workspace screen, used by "Continue day 1"
  started: false,
  workStarted: false,
  query: STARTER,
  run: null,           // most recent run
  verified: null,      // most recent run that passed; a later wrong run does not remove it
  hintsShown: 0,
  message: '',
  choice: '',
  status: 'draft',     // draft | revise | review | approved
  matches: false,      // ticked "my email matches the next step I chose"
  example: false,      // the model email has been asked for
  mail: [],            // sent emails and Vikram's replies, oldest first
  ticked: []
});

const text = (value, max, fallback = '') => typeof value === 'string' ? value.slice(0, max) : fallback;
const strings = value => Array.isArray(value) ? value.filter(item => typeof item === 'string').slice(0, 20) : [];
function cleanMail(mail) {
  if (!Array.isArray(mail)) return [];
  return mail.flatMap(item => {
    if (item?.from === 'you') return [{ from: 'you', text: text(item.text, 4000), choice: text(item.choice, 20) }];
    if (item?.from === 'vikram') return [{ from: 'vikram', approved: !!item.approved, unmet: strings(item.unmet), choice: text(item.choice, 20) }];
    return [];
  }).slice(-40);
}

// Anything unreadable or from another version starts fresh rather than breaking the page.
export function restore(raw) {
  const fresh = initialState();
  if (!raw || typeof raw !== 'object' || raw.v !== VERSION) return fresh;
  const verified = cleanRun(raw.verified, Number.isInteger);
  const mail = cleanMail(raw.mail);
  const approved = !!verified?.pass && mail.some(item => item.from === 'vikram' && item.approved);
  let status = ['draft', 'revise', 'review'].includes(raw.status) ? raw.status : 'draft';
  if (approved) status = 'approved';
  if (!verified?.pass) status = 'draft';
  const state = {
    ...fresh,
    started: !!raw.started,
    workStarted: !!raw.workStarted,
    query: text(raw.query, QUERY_LIMIT, STARTER),
    run: cleanRun(raw.run, Number.isInteger),
    verified: verified?.pass ? verified : null,
    hintsShown: Math.min(HINTS.length, Math.max(0, Math.trunc(Number(raw.hintsShown)) || 0)),
    message: text(raw.message, 4000),
    choice: text(raw.choice, 20),
    status,
    matches: !!raw.matches,
    example: !!raw.example,
    mail: verified?.pass ? mail : [],
    ticked: strings(raw.ticked)
  };
  state.view = reachable(state, raw.view) && raw.view !== 'welcome' ? raw.view : 'brief';
  return state;
}

export function reachable(state, view) {
  switch (view) {
    case 'welcome': return true;
    case 'brief': return state.started;
    case 'work': return state.workStarted;
    case 'send': return !!state.verified;
    case 'feedback': return state.mail.some(item => item.from === 'vikram');
    case 'wrap': return state.status === 'approved';
    default: return false;
  }
}

export function stepDone(state, view) {
  if (view === 'brief') return state.workStarted;
  if (view === 'work') return !!state.verified;
  if (view === 'send' || view === 'feedback') return state.status === 'approved';
  return false;
}

export const isStale = state => !!state.run && state.run.sql !== state.query;

/* review is window.AvighnaAuditReview. The function returns a new state and never changes the old one. */
export function reduce(state, action, review) {
  const at = view => ({ ...state, view });
  const approved = state.status === 'approved';
  switch (action.type) {
    case 'start': return { ...state, started: true, view: 'brief' };
    case 'go': return reachable(state, action.view) && action.view !== 'welcome' ? at(action.view) : state;
    case 'beginWork': return state.started ? { ...state, workStarted: true, view: 'work' } : state;
    case 'edit': return { ...state, query: String(action.query).slice(0, QUERY_LIMIT) };
    case 'ran': return { ...state, run: action.run, verified: action.run.pass && !approved ? action.run : state.verified };
    case 'hint': return hintLocked(state) ? state : { ...state, hintsShown: Math.min(HINTS.length, state.hintsShown + 1) };
    case 'writeMessage': return state.verified ? at('send') : state;
    case 'message':
      return approved ? state : { ...state, matches: false, message: String(action.text).slice(0, 4000), status: state.status === 'review' ? beforeReview(state) : state.status };
    case 'choose':
      return approved ? state : { ...state, matches: false, choice: action.choice, status: state.status === 'review' ? beforeReview(state) : state.status };
    case 'submit': {
      if (!state.verified || approved || !state.message.trim()) return state;
      const result = review.check({ message: state.message, expected: state.verified.value, choice: state.choice });
      if (result.approved) return { ...state, status: 'review', view: 'send', ticked: [], matches: false, example: false };
      return {
        ...state, status: 'revise', view: 'feedback',
        mail: [...state.mail, { from: 'you', text: state.message, choice: state.choice },
          { from: 'vikram', approved: false, unmet: result.unmet, choice: state.choice }]
      };
    }
    case 'revise': return approved ? state : { ...state, view: 'send', status: state.status === 'review' ? beforeReview(state) : state.status };
    case 'tick': {
      const ticked = state.ticked.filter(label => label !== action.label);
      return { ...state, ticked: action.on ? [...ticked, action.label] : ticked, example: state.example || !!action.on };
    }
    case 'example': return { ...state, example: true };
    case 'matches': return { ...state, matches: !!action.on };
    case 'finish': {
      if (state.status !== 'review' || !review.check({ message: state.message, expected: state.verified?.value, choice: state.choice }).approved) return state;
      if (!state.matches) return state;
      return {
        ...state, status: 'approved', view: 'feedback',
        mail: [...state.mail, { from: 'you', text: state.message, choice: state.choice },
          { from: 'vikram', approved: true, unmet: [], choice: state.choice }]
      };
    }
    case 'wrap': return approved ? at('wrap') : state;
    case 'reset': return initialState();
    default: return state;
  }
}

// Wording that may contradict the chosen next step. Finishing needs the matching tick either way.
export function warnings(state, review) {
  const shipped = review.assess(state.message, state.verified?.value).warnings;
  return shipped.length || !risky(state.message) ? shipped : [RISKY_LINE];
}

// What is missing before the email can go, caught beside the field rather than by a reply.
export function missing(state, review) {
  const out = [];
  if (!review.option(state.choice)) out.push({ field: 'choice', text: 'Pick a next step before you send it.' });
  const words = wordCount(state.message, 8);
  if (!state.message.trim()) out.push({ field: 'message', text: 'Write your email before you send it.' });
  else if (!words.met) out.push({ field: 'message', text: words.line });
  else if (!review.countStated(state.message, state.verified?.value)) out.push({ field: 'message', text: 'Add the number of extra rows your query found, as digits or a word.' });
  return out;
}

const beforeReview = state => state.mail.length ? 'revise' : 'draft';

// The one primary button for a screen.
export function primaryAction(state, view) {
  const approved = state.status === 'approved';
  switch (view) {
    case 'welcome': return state.started ? { id: 'continue', label: 'Continue day 1' } : { id: 'start', label: 'Start day 1' };
    case 'brief': return { id: 'beginWork', label: state.workStarted ? 'Back to work' : 'Start work' };
    case 'work':
      if (!state.verified) return { id: 'run', label: 'Run query' };
      return approved ? { id: 'seeReply', label: 'See Vikram’s reply' } : { id: 'writeMessage', label: 'Write to Vikram' };
    case 'send':
      if (approved) return { id: 'seeReply', label: 'See Vikram’s reply' };
      return state.status === 'review' ? { id: 'finish', label: 'Send it' } : { id: 'submit', label: 'Send to Vikram' };
    case 'feedback': return approved ? { id: 'wrap', label: 'Wrap up day 1' } : { id: 'revise', label: 'Revise email' };
    case 'wrap': return { id: 'export', label: 'Download my work' };
    default: return null;
  }
}

/* ---------- Vikram's replies ---------- */

// What is still needed, in words that read correctly on their own. The next-step consequences are the shipped ones.
const FIXES = {
  count: 'The number of extra rows, written in your email as digits or a word. Order IDs do not count.',
  detail: 'At least 8 words of your own, without repeating words as filler.',
  choice: 'A next step, picked under “What should happen next?”.'
};
const FIX_NAMES = { choice: 'next step', count: 'the count', detail: 'length', evidence: 'the query' };
export const fixNames = reply => reply.unmet.map(code => FIX_NAMES[code] ?? code).join(', ');
export function replyLines(review, reply) {
  return reply.unmet.map(code => code === 'choice' && review.option(reply.choice)
    ? review.feedback(['choice'], reply.choice).split('\n')[1].replace(/^•\s*/, '')
    : FIXES[code] ?? 'A verified count of the extra rows.');
}

// Vikram only credits what was checked: the number and the next step.
export const approvalText = 'The count matches your query, and I agree with the next step you selected. I’ve passed it to Dev.';

export const devText = value =>
  'Thanks, both. I’m holding the monthly report and asking the ledger owner to review the ' + value + ' extra records. The source stays as it is until they have.';

/* ---------- Export ---------- */

export function exportBody(state, review, rows) {
  const choice = review.option(state.mail.at(-1)?.choice)?.label ?? '';
  const sent = [...state.mail].reverse().find(item => item.from === 'you');
  return [
    'What I practised',
    ...PRACTISED.map(line => '- ' + line),
    '',
    'My query',
    state.verified?.sql.trim() ?? '',
    '',
    'Result: ' + (state.verified?.value ?? '') + ' extra rows',
    '',
    'My email to Vikram',
    sent?.text ?? '',
    '',
    'Next step I chose: ' + choice,
    '',
    'What changed',
    businessChange(rows)
  ];
}

export const exportText = (state, review, rows) =>
  ['AVIGHNA Data Analyst Simulator', TITLE, 'Fictional training scenario.', '', ...exportBody(state, review, rows), ''].join('\n');

/* ---------- The day as the shell sees it ---------- */

const optionLabel = (review, id) => review.option(id)?.label ?? 'None chosen';

export function makeDay1(review) {
  const ledger = buildLedger();
  const changed = changedLedger(ledger);
  const extra = extraRows(ledger);
  const vikram = { who: 'Vikram', role: 'Senior analyst' };

  return {
    id: 'day1', n: 1, title: 'Audit the sales ledger', heading: TITLE, steps: STEPS,
    initial: initialState, restore, reachable, stepDone,
    reduce: (state, action) => reduce(state, action, review),
    primary: primaryAction,
    done: state => state.status === 'approved',
    help: 'Read the brief, count the extra rows with SQL, email Vikram, then read his reply.',
    brief: {
      from: 'Ananya · Analytics lead', paragraphs: BRIEF, goal: GOAL, done: DONE_MEANS,
      columns: TABLE_COLUMNS, sampleNames: COLUMNS, sample: ledger.slice(0, 8), sampleNote: 'The first 8 rows of the live ledger.'
    },
    code: {
      modes: ['sql'], heading: 'Your query',
      mode: () => 'sql',
      text: state => state.query,
      hints: () => HINTS,
      hintLocked,
      lockReason: 'Run a query once to open hint 3.',
      names: () => ['orders', ...COLUMNS],
      request: () => ({ day: 0, ledger, changed, triple: tripleLedger(ledger) }),
      judge: (sql, mode, reply) => judgeRun(sql, reply, changed, ledger),
      kept: run => 'Your verified result of ' + run.value + ' extra rows still counts.'
    },
    message: {
      heading: 'Email Vikram', sentHeading: 'Your email is sent', to: 'To Vikram, senior analyst · Subject: Ledger audit',
      text: { label: 'Your email', placeholder: 'What did you find, how do you know, and what should happen now?', min: 8 },
      requirement: 'Include your count and how you found it.',
      legend: 'What should happen next?',
      choices: review.options,
      fixes: reply => replyLines(review, reply),
      fixNames,
      optionLabel: id => optionLabel(review, id),
      assess: state => review.assess(state.message, state.verified.value),
      model: state => review.model(state.verified.value),
      warnings: state => warnings(state, review),
      missing: state => missing(state, review),
      confirmLabel: 'My email matches the next step I chose',
      reviewLead: 'Your email includes the verified number, and the next step you selected is right.'
    },
    summary: state => ({
      figure: String(state.verified.value), label: 'extra rows in the ledger',
      code: state.verified.sql.trim()
    }),
    thread(state) {
      const approved = state.status === 'approved';
      const messages = state.mail.map(item => {
        if (item.from === 'you') return { who: 'You', role: 'to Vikram', paragraphs: [item.text], note: 'Next step: ' + optionLabel(review, item.choice) };
        if (item.approved) return { ...vikram, paragraphs: [approvalText] };
        return { ...vikram, status: 'Needs a revision', paragraphs: ['Thanks for this. I can’t sign it off yet. Here is what is still needed.'], list: replyLines(review, item) };
      });
      if (approved) messages.push({
        who: 'Dev', role: 'Manager', paragraphs: [devText(state.verified.value)],
        outcome: [['Monthly report', 'Due to go out', 'On hold for finance review'], ['With the ledger owner', '', state.verified.value + ' repeated records'], ['Source ledger', '', 'Unchanged']]
      });
      return { title: approved ? 'Vikram approved your email' : 'Vikram replied', messages, latest: approved ? 3 : 2 };
    },
    wrap: state => ({
      title: wrapTitle(ledger), lead: businessChange(ledger),
      codeTitle: 'Your query', code: state.verified.sql.trim(), practised: PRACTISED
    }),
    workLines: state => ['My query', state.query.trim(), '', 'My email', state.message.trim() || '(not written yet)', 'Next step: ' + optionLabel(review, state.choice)],
    label: () => 'Query checked, email self-reviewed, not graded',
    outcome: () => 'Found ' + extra + ' extra rows, so the monthly report waited for a finance check.',
    exportLines: state => exportBody(state, review, ledger)
  };
}
