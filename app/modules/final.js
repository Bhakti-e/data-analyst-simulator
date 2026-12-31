// The final project: the shipped messy export, run through the same brief, work, send and feedback steps.
// Data, checking rules, Dev's pushback, the checklist and the model note all come from messy-project-data.js. Pure.
import * as codeTask from '../tasks/code.js';
import { wordCount } from '../tasks/message.js';
import { keywordHint } from '../judging.js';
import { TOTAL, FINAL_TITLE } from '../timeline.js';
import { messyRunner } from '../runners/messy.js';
import { rupees } from './flow.js';
import { rupeeText } from './caseday.js';

export const FIRST_WORDS = 12;
export const NOTE_WORDS = 25;
export const HEADLINE_IDS = Object.freeze(['value', 'orders', 'rate', 'store']);
const ALL_IDS = Object.freeze([...HEADLINE_IDS, 'revised']);
const STEPS = Object.freeze([{ view: 'brief', label: 'Brief' }, { view: 'work', label: 'Work' }, { view: 'send', label: 'Send' }, { view: 'feedback', label: 'Feedback' }]);
const DEV = Object.freeze({ who: 'Dev', role: 'Manager' });

const STARTER = '-- Money refunded in March, in rupees. One row, one number.\n-- Look first: SELECT * FROM refunds LIMIT 10;\n';
const HINTS = Object.freeze([
  { name: 'Nudge', text: 'Do not add anything up yet. Look at the rows and ask whether each one is a separate refund that really paid out. The people in the team know the rules.' },
  { name: 'Method', text: 'Build the answer in layers with WITH: first the current version of each record, then the rows that count, then the total.', code: 'WITH latest AS (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY UPPER(TRIM(ticket_id))\n    ORDER BY saved_at DESC) AS version\n  FROM tickets)\nSELECT * FROM latest WHERE version = 1;' },
  { name: 'Worked example', text: 'One column can hold dates written two ways. Turn them into one form before comparing.', code: "SELECT CASE\n  WHEN day LIKE '__/__/____'\n    THEN substr(day,7,4) || '-' || substr(day,4,2)\n         || '-' || substr(day,1,2)\n  ELSE day END AS iso_day\nFROM visits;", after: 'How many formats does this export use?' }
]);
export const PRACTISED = Object.freeze([
  'Asking what a vague request means before querying.',
  'Cleaning repeated, mistyped and mixed-format records in a query you can rerun.',
  'Changing a figure when the basis changes, and saying which one it replaces.'
]);

const text = (value, max = 8000) => typeof value === 'string' ? value.slice(0, max) : '';
const object = value => !!value && typeof value === 'object' && !Array.isArray(value);

export function makeFinalDay(D) {
  let judge = null, main = null;
  const answers = () => judge ??= D.answers();
  const data = () => main ??= answers().sets[0];
  const truth = id => answers().truth(id)[0];

  // A stored result counts only if it still matches this export.
  function matches(id, row) {
    if (!Array.isArray(row)) return false;
    const spec = D.specFor(id), want = truth(id);
    const close = (got, value) => typeof got === 'number' && Math.abs(got - value) <= spec.tolerance;
    if (id !== 'store') return row.length === 1 && close(row[0], want[0]);
    const store = data().stores.find(item => item.store_id === want[0]);
    return row.length === 2 && [store.store_id, store.store_name].some(name => name.toLowerCase() === String(row[0]).trim().toLowerCase()) && close(row[1], want[1]);
  }
  const figure = (id, row) => {
    if (id === 'orders') return row[0] + ' orders';
    if (id === 'rate') return Math.round(row[0] * 10) / 10 + '%';
    if (id === 'store') return D.storeName(data(), truth('store')[0]) + ', ' + rupees(Math.round(row[1]));
    return rupees(Math.round(row[0]));
  };

  const sent = state => !!state.first;
  const full = state => HEADLINE_IDS.every(id => state.accepted[id]);
  const targets = state => !sent(state) ? ['value'] : full(state) && state.seenPushback ? [...ALL_IDS] : [...HEADLINE_IDS];
  const nextTarget = accepted => ALL_IDS.find(id => !accepted[id]) ?? 'revised';
  const got = (state, id) => state.accepted[id] ? figure(id, state.accepted[id].row) : '';

  const initial = () => ({
    v: 1, view: 'brief', started: false, workStarted: false,
    ...codeTask.restore(null, { starters: { sql: STARTER } }),
    target: 'value', accepted: {}, asked: [], saved: [], name: '',
    first: '', moreAsked: false, seenPushback: false,
    message: '', choice: '', matches: false, example: false, ticked: [], status: 'draft', attempts: 0, at: ''
  });

  function reachable(state, view) {
    if (view === 'brief') return state.started;
    if (view === 'work') return state.workStarted;
    if (view === 'send') return state.status === 'approved' || (!sent(state) ? !!state.accepted.value : full(state) && !!state.accepted.revised);
    if (view === 'feedback') return sent(state);
    if (view === 'wrap') return state.status === 'approved';
    return false;
  }

  // Whole numbers only, so a longer number never counts. Rounding to the nearest thousand is fine: 268,000, 268k or 2.68 lakh.
  const has = (note, value) => [...note.matchAll(/(?<!\d)(?<!\d[.,])(\d[\d,]*(?:\.\d+)?)(?:\s*(lakhs?|lacs?|l|thousand|k)\b)?/gi)].some(([, digits, unit]) => {
    const amount = Number(digits.replaceAll(',', '')) * (!unit ? 1 : /^l/i.test(unit) ? 100000 : 1000);
    return Math.round(amount) === value || Math.round(amount / 1000) * 1000 === Math.round(amount) && Math.abs(amount - value) <= 500;
  });
  const bothGiven = state => ['value', 'revised'].every(id => state.accepted[id]?.sql.trim() && has(state.message, Math.round(state.accepted[id].row[0])));
  function missing(state) {
    const note = state.message.trim();
    const min = sent(state) ? NOTE_WORDS : FIRST_WORDS;
    if (!note) return [{ field: 'message', text: 'Write your note before you send it.' }];
    const words = wordCount(note, min);
    if (!words.met) return [{ field: 'message', text: words.line }];
    if (!sent(state) && state.accepted.value) {
      const value = Math.round(state.accepted.value.row[0]);
      if (!has(note, value)) return [{ field: 'message', text: 'Put the figure in it, as you checked it: ' + rupees(value) + '. Rounding to the nearest thousand is fine.' }];
    }
    if (sent(state) && state.accepted.value && state.accepted.revised) {
      const was = Math.round(state.accepted.value.row[0]), now = Math.round(state.accepted.revised.row[0]);
      if (!has(note, now)) return [{ field: 'message', text: 'Put the new figure in it, as you checked it: ' + rupees(now) + '. Rounding to the nearest thousand is fine.' }];
      if (!has(note, was)) return [{ field: 'message', text: 'Say which number it replaces. Your first note gave ' + rupees(was) + '.' }];
    }
    return [];
  }

  function restore(raw) {
    const fresh = initial();
    if (!object(raw) || raw.v !== 1) return fresh;
    const code = codeTask.restore(raw, { starters: { sql: STARTER }, valueOk: value => value === true });
    const run = code.run;
    const accepted = {};
    for (const id of ALL_IDS) {
      const item = raw.accepted?.[id];
      if (object(item) && typeof item.sql === 'string' && matches(id, item.row)) accepted[id] = { sql: item.sql.slice(0, 8000), row: item.row.slice(0, 2) };
    }
    const first = accepted.value ? text(raw.first) : '';
    const state = {
      ...fresh, mode: 'sql', drafts: code.drafts, run, verified: run?.pass ? run : null, hintsShown: code.hintsShown,
      started: !!raw.started, workStarted: !!raw.workStarted, accepted, first,
      asked: [...new Set((Array.isArray(raw.asked) ? raw.asked : []).filter(id => D.QUESTIONS.some(item => item.id === id)))],
      saved: (Array.isArray(raw.saved) ? raw.saved : []).filter(item => object(item) && typeof item.name === 'string' && typeof item.sql === 'string')
        .slice(0, 20).map(item => ({ name: item.name.slice(0, 80), sql: item.sql.slice(0, 8000) })),
      name: text(raw.name, 80), message: text(raw.message), moreAsked: !!first && !!raw.moreAsked, seenPushback: !!raw.seenPushback || !!accepted.revised,
      matches: !!raw.matches, example: !!raw.example, at: text(raw.at, 40),
      ticked: (Array.isArray(raw.ticked) ? raw.ticked : []).filter(item => D.CHECKLIST.includes(item)),
      attempts: Number.isInteger(raw.attempts) && raw.attempts > 0 ? raw.attempts : 0
    };
    const finishedParts = !!first && full(state) && !!accepted.revised && !!state.message.trim();
    state.status = finishedParts && ['review', 'approved'].includes(raw.status) ? raw.status : 'draft';
    state.target = targets(state).includes(raw.target) ? raw.target : targets(state).find(id => !accepted[id]) ?? 'value';
    state.view = reachable(state, raw.view) ? raw.view : 'brief';
    return state;
  }

  // Any change to the note means it has to be checked over again.
  const edited = (state, change) => ({ ...state, ...change, matches: false, status: state.status === 'review' ? 'draft' : state.status });

  function reduce(state, action) {
    const approved = state.status === 'approved';
    switch (action.type) {
      case 'start': return { ...state, started: true, view: 'brief' };
      case 'go': {
        if (!reachable(state, action.view)) return state;
        return { ...state, view: action.view, seenPushback: state.seenPushback || (action.view === 'feedback' && full(state)) };
      }
      case 'beginWork': return state.started ? { ...state, workStarted: true, view: 'work' } : state;
      case 'edit': return { ...state, drafts: { sql: String(action.query).slice(0, codeTask.QUERY_LIMIT) } };
      case 'hint': return codeTask.hintLocked(state) ? state : { ...state, hintsShown: Math.min(3, state.hintsShown + 1) };
      case 'target': return targets(state).includes(action.id) ? { ...state, target: action.id } : state;
      case 'ran': {
        const run = action.run, id = run.target;
        if (!run.pass || approved || !ALL_IDS.includes(id)) return { ...state, run };
        const accepted = { ...state.accepted, [id]: { sql: run.sql, row: run.row } };
        return { ...state, run, verified: run, accepted };
      }
      case 'ask': return D.QUESTIONS.some(item => item.id === action.id) && !state.asked.includes(action.id) ? { ...state, asked: [...state.asked, action.id] } : state;
      case 'name': return { ...state, name: String(action.name).slice(0, 80) };
      case 'save': {
        const sql = state.drafts.sql;
        if (!sql.trim() || state.saved.length >= 20) return state;
        return { ...state, name: '', saved: [...state.saved, { name: state.name.trim() || 'Query ' + (state.saved.length + 1), sql }] };
      }
      case 'unsave': return { ...state, saved: state.saved.filter((_, i) => i !== action.index) };
      case 'message': return approved ? state : edited(state, { message: String(action.text).slice(0, 8000) });
      case 'submit': {
        if (approved || !reachable(state, 'send') || missing(state).length) return state;
        const next = { ...state, attempts: state.attempts + 1 };
        if (sent(state)) return { ...next, status: 'review', view: 'send', ticked: [], matches: false, example: false };
        const all = full(state);
        return { ...next, first: state.message.trim(), message: '', moreAsked: !all, seenPushback: all, view: 'feedback', target: nextTarget(state.accepted) };
      }
      case 'revise': return approved ? state : { ...state, view: 'send', status: 'draft' };
      case 'tick': {
        const ticked = state.ticked.filter(item => item !== action.label);
        return { ...state, ticked: action.on ? [...ticked, action.label] : ticked };
      }
      case 'example': return { ...state, example: true };
      case 'matches': return { ...state, matches: !!action.on };
      case 'finish':
        if (state.status !== 'review' || !state.matches || missing(state).length) return state;
        return { ...state, status: 'approved', view: 'feedback', at: action.at ?? new Date().toISOString() };
      case 'wrap': return approved ? { ...state, view: 'wrap' } : state;
      case 'reset': return initial();
      default: return state;
    }
  }

  function primary(state, view) {
    const approved = state.status === 'approved';
    const seeReply = { id: 'seeReply', label: 'See Dev’s reply' };
    const rewrite = { id: 'writeMessage', label: 'Rewrite your note' };
    if (view === 'brief') return { id: 'beginWork', label: state.workStarted ? 'Back to work' : 'Start work' };
    if (view === 'work') {
      if (!state.accepted.value) return { id: 'run', label: 'Run' };
      if (!sent(state)) return { id: 'writeMessage', label: 'Write to Dev' };
      if (approved) return seeReply;
      if (full(state) && !state.seenPushback) return seeReply;
      return full(state) && state.accepted.revised ? rewrite : { id: 'run', label: 'Run' };
    }
    if (view === 'send') {
      if (approved) return seeReply;
      if (state.status === 'review') return { id: 'finish', label: 'Send it' };
      return { id: 'submit', label: sent(state) ? 'Check it over' : 'Send to Dev' };
    }
    if (view === 'feedback') {
      if (approved) return { id: 'wrap', label: 'Wrap up the project' };
      if (!full(state)) return { id: 'toWork', label: 'Back to the data' };
      return state.accepted.revised ? rewrite : { id: 'toWork', label: 'Work out the new figure' };
    }
    if (view === 'wrap') return { id: 'export', label: 'Download my work' };
    return null;
  }

  /* One row and the right number of columns is an answer to be checked. Anything else is looking around. */
  function judgeRun(sql, reply) {
    const target = ALL_IDS.includes(reply.target) ? reply.target : 'value';
    const base = { sql, mode: 'sql', target, pass: false, columns: [], rows: [], total: 0, truncated: false, value: null, error: '', log: '' };
    if (reply.error !== undefined) {
      return { ...base, kind: 'error', headline: 'The query did not run', hint: keywordHint(reply.error, sql) ?? reply.hint, error: String(reply.error).slice(-600) };
    }
    const spec = D.specFor(target);
    const first = reply.results[0];
    const result = { ...base, columns: first.columns.map(String), rows: first.rows.slice(0, 20), total: first.rows.length, truncated: !!first.truncated };
    if (first.rows.length !== 1 || first.columns.length !== spec.columns) {
      const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
      return { ...result, kind: 'explore', headline: (result.truncated ? 'More than ' : '') + count(result.total, 'row') + ', ' + count(result.columns.length, 'column'), hint: 'To check “' + spec.title + '”, return ' + (spec.columns === 1 ? 'one row with one number.' : 'one row with two columns: the store, then its rupees.') };
    }
    const verdict = answers().classify(target, reply.results);
    if (!verdict.ok) return { ...result, kind: 'fail', headline: 'Not yet', hint: verdict.message };
    return { ...result, kind: 'pass', pass: true, value: true, row: first.rows[0], headline: 'Checked: ' + spec.title.toLowerCase(), hint: verdict.message };
  }

  const pushback = () => D.pushback(data());
  const askFor = state => 'Got ' + got(state, 'value') + '. Before I can take that anywhere I need three more: how many orders it touched, refunds as a share of March sales, and which store accounts for the most money.';

  function thread(state) {
    const approved = state.status === 'approved';
    const you = (body) => ({ who: 'You', role: 'to Dev', paragraphs: [body] });
    const messages = [you(state.first)];
    if (state.moreAsked) messages.push({ ...DEV, paragraphs: [askFor(state)] });
    if (full(state)) messages.push({ ...DEV, status: approved ? undefined : 'Two things before this goes further', paragraphs: [pushback()] });
    if (approved) {
      messages.push(you(state.message.trim()), {
        ...DEV, paragraphs: [bothGiven(state)
          ? 'Your note has both figures, and they match your checked queries. The pack will use ' + got(state, 'revised') + ', on orders placed in March. The earlier ' + got(state, 'value') + ' was on refund dates. The rest of the wording is your own review, I have not checked it.'
          : 'Thanks, your redone note is in. I have not matched its figures or its wording to your queries, so read it once more before anyone relies on it.'],
        outcome: [['Basis for March', 'Refund date', 'Order date'], ['Money refunded', got(state, 'value'), got(state, 'revised')], ['Note', 'First answer', 'Redone']]
      });
    }
    return { title: approved ? 'Dev replied' : full(state) ? 'Dev pushed back' : 'Dev needs three more', latest: approved || !full(state) ? 2 : 1, messages };
  }

  const questionLines = state => state.asked.map(id => D.QUESTIONS.find(item => item.id === id))
    .flatMap(item => ['To ' + item.to + ': ' + item.ask, '  ' + item.to + ': ' + item.reply]);
  const checkedLines = state => ALL_IDS.filter(id => state.accepted[id])
    .flatMap(id => [D.specFor(id).title + ': ' + got(state, id), state.accepted[id].sql.trim(), '']);
  const savedLines = state => state.saved.flatMap(item => [item.name, item.sql.trim(), '']);

  return {
    id: 'day' + TOTAL, n: TOTAL, final: true, title: FINAL_TITLE, heading: 'Final project: ' + FINAL_TITLE, steps: STEPS,
    initial, restore, reduce, reachable, primary, targets, checklist: D.CHECKLIST,
    status: { sent, full, got, truth, matches },
    stepDone: (state, view) => view === 'brief' ? state.workStarted
      : view === 'work' ? full(state) && !!state.accepted.revised
      : state.status === 'approved',
    done: state => state.status === 'approved',
    help: 'Ask the team what you need, check Dev’s numbers with SQL, then send him a note. Expect him to come back.',
    brief: {
      from: D.BRIEF.from,
      paragraphs: ['“' + D.BRIEF.text + '”', 'That is the whole request. You have a raw export of orders and refunds, and colleagues who know what the columns really mean.'],
      goal: 'Answer Dev with checked numbers, then handle what he says back.',
      done: ['Money refunded in March, checked by your query', 'The other numbers he asks for, checked the same way', 'A note that still holds after he pushes back'],
      tableTitle: 'The export', tables: D.TABLES.map(table => ({ name: table.name, about: table.about, columns: table.columns.map(([name, type, meaning]) => [name, type, rupeeText(meaning)]) })),
      columns: D.TABLES.flatMap(table => table.columns.map(([name, type, meaning]) => [name, type, rupeeText(meaning)])), tableNote: D.FORMAT_NOTE, long: true, sampleNames: [], sample: []
    },
    work: { question: '', measure: null },
    code: {
      modes: ['sql'], heading: 'Your query',
      mode: () => 'sql', text: state => state.drafts.sql,
      note: state => 'Checking: ' + D.specFor(state.target).title.toLowerCase(),
      hints: () => HINTS, hintLocked: codeTask.hintLocked, lockReason: 'Run your query once to open hint 3.',
      names: () => [...D.TABLES.map(table => [table.name]), ...new Set(D.TABLES.flatMap(table => table.columns.map(column => column[0])))],
      request: () => ({}), requestFor: state => ({ target: state.target }),
      runner: () => messyRunner(D.SEEDS),
      judge: (sql, mode, reply) => judgeRun(sql, reply),
      kept: () => 'Numbers already checked still count.'
    },
    message: {
      heading: state => sent(state) ? 'Redo the note for leadership' : 'Tell Dev what you have',
      sentHeading: 'Your note is sent', to: 'To Dev, manager', noun: 'note', choices: [], optionLabel: () => '',
      text: {
        label: state => sent(state) ? 'Your revised note' : 'Your note',
        placeholder: state => sent(state) ? 'The new figure, what it replaces, the store question, and what happens next.' : 'The figure, what it counts and what you will check next.',
        min: state => sent(state) ? NOTE_WORDS : FIRST_WORDS
      },
      requirement: state => sent(state) ? 'Answer Dev’s store challenge with evidence, give the figure on the new basis, and say which number it replaces.' : 'A short first answer with the March figure. Dev can react to it while you keep going.',
      starter: { label: 'Start from my first note', from: state => sent(state) ? state.first : '' },
      legend: '', fixes: () => [], fixNames: () => '',
      missing, warnings: () => [],
      assess: () => ({ items: D.CHECKLIST.map(label => ({ label })) }),
      model: () => D.modelAnswer(data()),
      modelTitle: 'One reasonable way to write it', checkNote: 'A self-check, not a grade. Nothing here is scored.',
      confirmLabel: 'My note is ready to go to Dev',
      reviewLead: 'Your numbers check out. The wording is yours to check: self-reviewed, not graded.',
      sentText: state => state.message.trim()
    },
    summary: state => ({
      heading: 'Your checked numbers', figure: got(state, 'value'), label: 'refunded in March',
      notes: ALL_IDS.slice(1).filter(id => state.accepted[id]).map(id => D.specFor(id).title + ': ' + got(state, id))
    }),
    thread,
    wrap: state => ({
      title: 'You answered, then answered again',
      lead: 'March refunds were ' + got(state, 'value') + ' on the day the money went back, and ' + got(state, 'revised') + ' so far on orders placed in March.',
      codeTitle: 'What you sent', code: state.message.trim(), practised: PRACTISED
    }),
    outcome: () => 'Answered a vague request from a messy export, then changed the basis when asked.',
    label: () => 'Numbers checked by query, note self-reviewed, not graded',
    workLines: state => ['My query', state.drafts.sql.trim(), '', ...savedLines(state), ...(state.first ? ['My first note', state.first, ''] : []), 'My note', state.message.trim() || '(not written yet)'],
    exportLines: state => [
      'Request from ' + D.BRIEF.from, D.BRIEF.text, '',
      'Questions asked', ...(state.asked.length ? questionLines(state) : ['(none)']), '',
      'Checked numbers', ...checkedLines(state),
      ...(state.saved.length ? ['Saved queries', ...savedLines(state)] : []),
      'My first note', state.first, '', 'Reply from Dev', pushback(), '', 'My second note', state.message.trim(), '',
      'Self-reviewed, not graded. Ticked: ' + (state.ticked.join(' | ') || 'none')
    ]
  };
}

/* The shipped project's save, turned into this page's state. restore() still checks every part of it. */
export function fromShipped(day, old) {
  if (!object(old)) return null;
  const list = value => Array.isArray(value) ? value : [];
  const sentBefore = old.sent === true, finished = sentBefore && old.finished === true;
  const accepted = {};
  for (const id of ALL_IDS) {
    const item = old.accepted?.[id];
    const row = item?.result?.rows?.[0];
    if (day.status.matches(id, row)) accepted[id] = { sql: text(item.sql), row };
  }
  // The old page only let a note be sent once all four were verified, so a sent note means they were.
  if (sentBefore) for (const id of HEADLINE_IDS) accepted[id] ??= { sql: '', row: day.status.truth(id) };
  if (finished) accepted.revised ??= { sql: '', row: day.status.truth('revised') };
  const started = sentBefore || list(old.asked).length > 0 || !!text(old.editor) || !!text(old.draft1) || Object.keys(accepted).length > 0 || list(old.saved).length > 0;
  if (!started) return null;
  const blank = day.initial();
  return day.restore({
    ...blank, started: true, workStarted: true, accepted, asked: old.asked, saved: old.saved,
    drafts: { sql: text(old.editor) || blank.drafts.sql },
    seenPushback: sentBefore,
    first: sentBefore ? text(old.draft1) || '(The first note from the earlier version was empty.)' : '',
    message: sentBefore ? text(old.draft2) : text(old.draft1),
    ticked: list(old.checks).map(i => day.checklist?.[i]).filter(Boolean),
    status: finished ? 'approved' : 'draft',
    view: finished ? 'wrap' : sentBefore ? 'feedback' : 'brief'
  });
}
