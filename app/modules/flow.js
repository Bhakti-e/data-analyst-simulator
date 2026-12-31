// Days 2 and 3: brief, code, one decision, reply, wrap-up. Pure: no DOM and no globals.
import * as codeTask from '../tasks/code.js';
import * as messageTask from '../tasks/message.js';
import { notKept, keywordHint } from '../judging.js';
import { buildLedger, STEPS as DAY1_STEPS, TABLE_COLUMNS, COLUMNS } from './day1.js';

export const CATEGORIES = Object.freeze(['Electronics', 'Home', 'Books']);

/* ---------- Data and arithmetic ---------- */

export const once = rows => [...new Map(rows.map(row => [row.order_id, row])).values()];
export const lossByCategory = rows => once(rows).reduce((out, row) => ({ ...out, [row.category]: (out[row.category] ?? 0) + row.amount * row.refunded }), {});
export const totalLoss = rows => Object.values(lossByCategory(rows)).reduce((sum, value) => sum + value, 0);
export const rupees = value => '₹' + Number(value).toLocaleString('en-IN');

// Day 2 works on the day 1 ledger. Day 3 gets the new one: fewer Electronics orders are refunded.
export function newLedger() {
  const rows = buildLedger().slice(0, 48).map(row => row.category === 'Electronics' ? { ...row, refunded: Number(row.order_id % 12 === 1) } : row);
  return [...rows, { ...rows[10] }, { ...rows[12] }, { ...rows[32] }];
}

// The test copy adds a refunded order in every category and repeats more rows, so fixed numbers stop matching.
export function changedCopy(rows) {
  const added = [['Electronics', 900], ['Home', 450], ['Books', 240]].map(([category, amount], i) =>
    ({ order_id: 1049 + i, category, region: 'North', amount, refunded: 1 }));
  // A second real order that matches a refunded one in everything but its ID.
  const twin = { ...rows[0], order_id: 1052 };
  // And one with the very next ID, so comparing neighbouring amounts fails too.
  const neighbour = { ...twin, order_id: 1053 };
  return [...rows, { ...rows[0] }, { ...rows[0] }, { ...rows[10] }, { ...rows[32] }, ...added, { ...added[0] }, twin, neighbour];
}

export const SAME_AMOUNT_NOTE = 'Two different orders can have the same amount, so matching on amounts drops a real order. Only the order ID tells a repeat from a second order.';
// What the changed copy gives when rows are told apart by their amounts instead of their order IDs.
export const mergedByAmount = (rows, expected) => [['category', 'region', 'amount', 'refunded'], ['category', 'amount', 'refunded'], ['amount', 'refunded']]
  .map(names => expected([...new Map(rows.map((row, i) => [names.map(name => row[name]).join('|'), { ...row, order_id: i }])).values()]));

// One refunded order listed three times, nothing else changed.
export const tripleCopy = rows => [...rows, { ...rows[0] }, { ...rows[0] }];
export const ONE_STATEMENT = 'Only your last statement is shown. Put it all in one SELECT.';

export const sameAnswer = (actual, expected) => typeof expected === 'number'
  ? actual === expected
  : !!actual && typeof actual === 'object' && Object.keys(actual).length === Object.keys(expected).length
    && Object.keys(expected).every(key => actual[key] === expected[key]);

export const CHANGED_NOTE = 'That matches today’s ledger, but your code gets it wrong when the ledger changes. Work the figures out from the table, without fixed numbers.';

/* Turns a runner reply into the record that is shown and saved. reply.hint comes from the shipped runHint. */
export function judge(spec, code, mode, reply) {
  const base = { sql: code, mode, pass: false, columns: [], rows: [], total: 0, truncated: false, value: null, error: '', log: String(reply.log ?? '').slice(0, 2000) };
  if (reply.error !== undefined) {
    return { ...base, kind: 'error', headline: mode === 'python' ? 'The code did not run' : 'The query did not run', hint: (mode === 'sql' && keywordHint(reply.error, code)) || reply.hint, error: String(reply.error).slice(-600) };
  }
  const result = { ...base, columns: reply.columns.map(String), rows: reply.rows.slice(0, 20), total: reply.rows.length, truncated: !!reply.truncated };
  if (reply.hint) {
    if (mode === 'python' && reply.actual === null && base.log) {
      return { ...result, kind: 'explore', headline: 'Your code printed this', hint: 'When you are ready, put the figures in result.' };
    }
    if (mode === 'sql' && reply.statements > 1) return { ...result, kind: 'explore', headline: 'One result at a time', hint: ONE_STATEMENT };
    // Looking around: a wide or long table is not a wrong answer.
    const shape = spec.columnsWanted;
    const looking = mode === 'sql' && (result.total > 10 || (result.columns.length !== shape && (result.total > 1 || result.columns.length > 1)));
    if (looking) {
      const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
      return { ...result, kind: 'explore', headline: (result.truncated ? 'More than ' : '') + count(result.total, 'row') + ', ' + count(result.columns.length, 'column'), hint: spec.exploreHint };
    }
    return { ...result, kind: 'fail', headline: 'Not yet', hint: reply.hint };
  }
  if (!sameAnswer(reply.changedAnswer, spec.expected(spec.changed))) {
    const tripleRight = reply.tripleAnswer === undefined ? undefined : sameAnswer(reply.tripleAnswer, spec.expected(tripleCopy(spec.ledger)));
    const merged = mergedByAmount(spec.changed, spec.expected).some(value => sameAnswer(reply.changedAnswer, value));
    return { ...result, kind: 'fail', headline: 'Not yet', hint: merged ? SAME_AMOUNT_NOTE : notKept(code, tripleRight, CHANGED_NOTE) };
  }
  const value = spec.expected(spec.ledger);
  return { ...result, kind: 'pass', pass: true, value, headline: spec.passHeadline(value), hint: spec.passHint };
}

/* ---------- A day ---------- */

export function makeDay(spec) {
  const starters = spec.starters;
  const modes = Object.keys(starters);
  const valueOk = value => typeof spec.expected(spec.ledger) === 'number' ? Number.isInteger(value)
    : !!value && typeof value === 'object' && CATEGORIES.every(name => Number.isFinite(value[name]));
  const option = id => spec.choices.find(item => item.id === id);
  const label = id => option(id)?.label ?? 'None chosen';
  const person = { who: spec.person.name, role: spec.person.role };

  const initial = () => ({ v: 1, view: 'brief', started: false, workStarted: false, ...codeTask.restore(null, { starters }), ...messageTask.restore(null) });

  function reachable(state, view) {
    if (view === 'brief') return state.started;
    if (view === 'work') return state.workStarted;
    if (view === 'send') return !!state.verified;
    if (view === 'feedback') return state.mail.some(item => item.from !== 'you');
    if (view === 'wrap') return state.status === 'approved';
    return false;
  }

  function restore(raw) {
    if (!raw || typeof raw !== 'object' || raw.v !== 1) return initial();
    const code = codeTask.restore(raw, { starters, valueOk });
    const message = code.verified ? messageTask.restore(raw, spec.choices) : messageTask.restore(null);
    const state = { ...initial(), started: !!raw.started, workStarted: !!raw.workStarted, ...code, ...message };
    state.view = reachable(state, raw.view) ? raw.view : 'brief';
    return state;
  }

  function reduce(state, action) {
    const approved = state.status === 'approved';
    switch (action.type) {
      case 'start': return { ...state, started: true, view: 'brief' };
      case 'go': return reachable(state, action.view) ? { ...state, view: action.view } : state;
      case 'beginWork': return state.started ? { ...state, workStarted: true, view: 'work' } : state;
      case 'edit': return { ...state, drafts: { ...state.drafts, [state.mode]: String(action.query).slice(0, codeTask.QUERY_LIMIT) } };
      case 'mode': return modes.includes(action.mode) ? { ...state, mode: action.mode } : state;
      case 'ran': return { ...state, run: action.run, verified: action.run.pass && !approved ? action.run : state.verified };
      case 'hint': return codeTask.hintLocked(state) ? state : { ...state, hintsShown: Math.min(3, state.hintsShown + 1) };
      case 'writeMessage': return state.verified ? { ...state, view: 'send' } : state;
      case 'choose': return approved || !option(action.choice) ? state : { ...state, choice: action.choice };
      case 'submit': {
        if (!state.verified || approved || !option(state.choice)) return state;
        const ok = !!option(state.choice).correct;
        return {
          ...state, status: ok ? 'approved' : 'revise', view: 'feedback',
          mail: [...state.mail, { from: 'you', choice: state.choice }, { from: 'them', approved: ok, choice: state.choice }]
        };
      }
      case 'revise': return approved ? state : { ...state, view: 'send' };
      case 'wrap': return approved ? { ...state, view: 'wrap' } : state;
      case 'reset': return initial();
      default: return state;
    }
  }

  function primary(state, view) {
    const approved = state.status === 'approved';
    const seeReply = { id: 'seeReply', label: 'See ' + spec.person.name + '’s reply' };
    if (view === 'brief') return { id: 'beginWork', label: state.workStarted ? 'Back to work' : 'Start work' };
    if (view === 'work') {
      if (!state.verified) return { id: 'run', label: 'Run' };
      return approved ? seeReply : { id: 'writeMessage', label: spec.tellLabel };
    }
    if (view === 'send') return approved ? seeReply : { id: 'submit', label: 'Send to ' + spec.person.name };
    if (view === 'feedback') return approved ? { id: 'wrap', label: 'Wrap up day ' + spec.n } : { id: 'revise', label: 'Change my answer' };
    if (view === 'wrap') return { id: 'export', label: 'Download my work' };
    return null;
  }

  return {
    id: 'day' + spec.n, n: spec.n, title: spec.title, heading: 'Day ' + spec.n + ': ' + spec.title,
    steps: DAY1_STEPS.map(step => step.view === 'send' ? { view: 'send', label: 'Decide' } : step),
    initial, restore, reduce, reachable, primary,
    stepDone: (state, view) => view === 'brief' ? state.workStarted : view === 'work' ? codeTask.isDone(state) : messageTask.isDone(state),
    done: messageTask.isDone,
    help: spec.help,
    brief: {
      from: spec.person.name + ' · ' + spec.person.role, paragraphs: spec.brief, goal: spec.goal, done: spec.doneMeans,
      columns: TABLE_COLUMNS, tableNote: spec.tableNote,
      sampleNames: COLUMNS, sample: spec.ledger.slice(0, 8), sampleNote: 'The first 8 rows of the live ledger.'
    },
    code: {
      modes, heading: modes.length > 1 ? 'Your code' : 'Your query',
      mode: state => state.mode,
      text: state => state.drafts[state.mode],
      hints: spec.hints,
      hintLocked: codeTask.hintLocked,
      lockReason: 'Run your ' + (modes.length > 1 ? 'code' : 'query') + ' once to open hint 3.',
      names: mode => [mode === 'python' ? 'df' : 'orders', ...COLUMNS],
      request: () => ({ day: spec.n - 1, ledger: spec.ledger, changed: spec.changed, triple: tripleCopy(spec.ledger) }),
      judge: (code, mode, reply) => judge(spec, code, mode, reply),
      kept: () => 'Your verified result still counts.'
    },
    message: {
      heading: spec.decideHeading, sentHeading: 'Your answer is sent', to: 'To ' + spec.person.name + ', ' + spec.person.role.toLowerCase(),
      legend: spec.legend, choices: spec.choices, optionLabel: label,
      missing: state => option(state.choice) ? [] : [{ field: 'choice', text: 'Pick one before you send it.' }],
      chart: state => spec.chart(state.verified.value)
    },
    summary: state => ({ ...spec.summary(state.verified.value), code: state.verified.sql.trim() }),
    thread(state) {
      const approved = state.status === 'approved';
      return {
        title: spec.person.name + (approved ? ' agreed' : ' replied'),
        latest: 2,
        messages: state.mail.map(item => {
          if (item.from === 'you') return { who: 'You', role: 'to ' + spec.person.name, paragraphs: [label(item.choice)] };
          if (item.approved) return { ...person, paragraphs: [spec.approval], outcome: spec.outcomeRows() };
          return { ...person, status: 'Not yet', paragraphs: [option(item.choice)?.consequence ?? ''] };
        })
      };
    },
    wrap: state => ({
      title: spec.wrapTitle, lead: spec.wrapLead(), chart: spec.chart(state.verified.value),
      codeTitle: modes.length > 1 ? 'Your code' : 'Your query', code: state.verified.sql.trim(), practised: spec.practised
    }),
    outcome: () => spec.outcomeLine(),
    label: () => 'Query checked, answer picked',
    workLines: state => [...modes.flatMap(mode => ['My ' + (mode === 'python' ? 'Python code' : 'query'), state.drafts[mode].trim(), '']), 'My pick: ' + label(state.choice)],
    exportLines: state => [
      'What I practised', ...spec.practised.map(line => '- ' + line), '',
      'My ' + (state.verified.mode === 'python' ? 'Python code' : 'query'), state.verified.sql.trim(), '',
      'Result: ' + spec.resultText(state.verified.value), '',
      'What I told ' + spec.person.name, label(state.choice), '',
      'What changed', spec.wrapLead()
    ]
  };
}
