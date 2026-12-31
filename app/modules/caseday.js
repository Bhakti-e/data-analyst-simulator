// A career day built from a shipped case and its rewritten wording: brief, work, send, feedback. Pure.
import * as messageTask from '../tasks/message.js';
import * as codeTask from '../tasks/code.js';
import { LABS, judgeSql } from '../career/labs.js';
import { CHARTS, chartSound, cleanPick } from '../career/charts.js';
import { missFor } from '../career/misses.js';
import { risky, RISKY_LINE } from '../judging.js';
import { parseCsv } from '../sheet.js';

export const MIN_WORDS = 12;
export const REVIEW_VERSION = 3;
export const SHEET_DAYS = Object.freeze([4, 7, 11, 16]);
const STEPS = Object.freeze([{ view: 'brief', label: 'Brief' }, { view: 'work', label: 'Work' }, { view: 'send', label: 'Send' }, { view: 'feedback', label: 'Feedback' }]);

const text = (value, max) => typeof value === 'string' ? value.slice(0, max) : '';

// Read the same way as the shipped career month: symbols and spaces dropped, then a plain number.
export function readNumber(typed) {
  const raw = String(typed).trim().replace(/[₹,%\s]/g, '');
  return /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw) ? Number(raw) : NaN;
}
export const numberRight = (measure, typed) => {
  const value = readNumber(typed);
  return Number.isFinite(value) && Math.abs(value - measure.answer) <= (measure.tolerance ?? 0.0001);
};
// Money is shown with the rupee sign everywhere a learner reads it. Patterns are left as shipped.
export const rupeeText = line => String(line).replace(/\bINR\s?(?=\d)/g, '₹').replace(/\bINR\b/g, '₹')
  .replace(/₹(\d[\d,]*\d)/g, (_, digits) => '₹' + Number(digits.replace(/,/g, '')).toLocaleString('en-IN'));
export function inRupees(job) {
  const pairs = list => (list ?? []).map(([line, pattern]) => [rupeeText(line), pattern]);
  return {
    ...job, from: job.from.replace('Analytics Lead', 'Analytics lead'), problem: rupeeText(job.problem), deliverable: rupeeText(job.deliverable), prompt: rupeeText(job.prompt),
    options: job.options.map(item => ({ ...item, feedback: rupeeText(item.feedback) })),
    rubric: { ...job.rubric, criteria: pairs(job.rubric.criteria), contradictions: pairs(job.rubric.contradictions), model: rupeeText(job.rubric.model) }
  };
}
export function withUnit(value, unit) {
  const shown = Math.round(Number(value) * 100) / 100;
  return unit === '%' ? shown + '%' : unit === 'INR' ? '₹' + shown.toLocaleString('en-IN') : shown + (unit ? ' ' + unit : '');
}

export function makeCaseDay(shipped, content, noteReview) {
  const job = inRupees(shipped);
  const n = job.day;
  const [who, role = ''] = job.from.split(' · ');
  const measure = job.measure ?? null;
  const medium = job.tool === 'Mail' ? 'email' : 'note';
  const lab = LABS[n] ?? null;           // answered with a query
  const chart = CHARTS[n] ?? null;       // answered by drawing, then typing
  const table = !lab && job.csv ? parseCsv(job.csv) : null;
  const starters = lab ? { sql: lab.starter } : null;
  const valueOk = value => typeof value === 'number' && Math.abs(value - measure.answer) <= (measure.tolerance || 1e-9);
  const chartOk = state => !chart || chartSound(state.chart);
  const sheet = SHEET_DAYS.includes(n);
  const choices = content.order.map(index => ({ id: 'o' + index, index, label: content.labels[index], correct: !!job.options[index].correct, consequence: job.options[index].feedback }));
  const option = id => choices.find(item => item.id === id);
  const label = id => option(id)?.label ?? 'None chosen';
  const replier = content.replyFrom ?? { who, role };

  const initial = () => ({
    v: 1, view: 'brief', started: false, workStarted: false,
    cells: {}, measure: '', numberNote: '', verified: null,
    choice: '', message: '', firstNote: '', ticked: [], matches: false, example: false,
    status: 'draft', mail: [], attempts: 0, at: '', reviewVersion: REVIEW_VERSION,
    ...(chart ? { chart: cleanPick(null) } : {}),
    ...(lab ? codeTask.restore(null, { starters }) : {})
  });
  const counted = state => !measure ? state.workStarted : !!state.verified;
  const ready = state => counted(state) && chartOk(state);

  function reachable(state, view) {
    if (view === 'brief') return state.started;
    if (view === 'work') return state.workStarted;
    if (view === 'send') return state.workStarted && ready(state);
    if (view === 'feedback') return state.mail.some(item => item.from === 'them');
    if (view === 'wrap') return state.status === 'approved';
    return false;
  }

  const assess = state => noteReview.assess(state.message, { ...job.rubric, min: MIN_WORDS });

  // What is missing before the note can go, caught beside the field rather than by a reply.
  function missing(state) {
    const out = [];
    if (!option(state.choice)) out.push({ field: 'choice', text: 'Pick an answer before you send it.' });
    const words = messageTask.wordCount(state.message, MIN_WORDS);
    if (!state.message.trim()) out.push({ field: 'message', text: 'Write your ' + medium + ' before you send it.' });
    else if (!words.met) out.push({ field: 'message', text: words.line });
    else { const report = assess(state); if (!report.ready) out.push({ field: 'message', text: report.message }); }
    return out;
  }

  function restore(raw) {
    const fresh = initial();
    if (!raw || typeof raw !== 'object' || raw.v !== 1) return fresh;
    const value = raw.verified?.value;
    const code = lab ? codeTask.restore(raw, { starters, valueOk }) : null;
    const verified = lab ? code.verified : measure && typeof value === 'string' && numberRight(measure, value) ? { value: value.slice(0, 45) } : null;
    const cells = Object.fromEntries(Object.entries(raw.cells && typeof raw.cells === 'object' ? raw.cells : {})
      .filter(([address, typed]) => /^[A-H][1-9]\d?$/.test(address) && typeof typed === 'string').slice(0, 80).map(([address, typed]) => [address, typed.slice(0, 160)]));
    const base = {
      ...fresh, ...code, ...(chart ? { chart: cleanPick(raw.chart) } : {}), started: !!raw.started, workStarted: !!raw.workStarted, cells, verified,
      measure: text(raw.measure, 45), numberNote: text(raw.numberNote, 300),
      message: text(raw.message, 1000), firstNote: text(raw.firstNote, 1000),
      ticked: (Array.isArray(raw.ticked) ? raw.ticked : []).filter(item => job.rubric.criteria.some(([name]) => name === item)),
      matches: !!raw.matches, example: !!raw.example, at: text(raw.at, 40),
      attempts: Number.isInteger(raw.attempts) && raw.attempts > 0 ? raw.attempts : 0,
      choice: option(raw.choice) ? raw.choice : ''
    };
    // Replies already received survive a chart that has since been changed.
    const sent = counted(base) ? messageTask.restore({ choice: base.choice, mail: (Array.isArray(raw.mail) ? raw.mail : []).map(item => ({ ...item })) }, choices) : messageTask.restore(null);
    // Each sent note keeps its words, matched up by position.
    const mail = sent.mail.map((item, i) => item.from === 'you' ? { ...item, text: text(raw.mail[raw.mail.length - sent.mail.length + i]?.text, 1000) } : item);
    let status = sent.status;
    if (status !== 'approved' && raw.status === 'review' && ready(base) && option(base.choice)?.correct && !missing(base).length) status = 'review';
    const state = { ...base, mail, status };
    state.view = reachable(state, raw.view) ? raw.view : 'brief';
    return state;
  }

  const beforeReview = state => state.mail.length ? 'revise' : 'draft';
  const edited = (state, change) => ({ ...state, ...change, matches: false, status: state.status === 'review' ? beforeReview(state) : state.status });

  function reduce(state, action) {
    const approved = state.status === 'approved';
    switch (action.type) {
      case 'start': return { ...state, started: true, view: 'brief' };
      case 'go': return reachable(state, action.view) ? { ...state, view: action.view } : state;
      case 'beginWork': return state.started ? { ...state, workStarted: true, view: 'work' } : state;
      case 'cell': {
        const { [action.address]: _, ...rest } = state.cells;
        return { ...state, cells: action.typed ? { ...rest, [action.address]: String(action.typed).slice(0, 160) } : rest };
      }
      case 'edit': return lab ? { ...state, drafts: { sql: String(action.query).slice(0, codeTask.QUERY_LIMIT) } } : state;
      case 'ran': return lab ? { ...state, run: action.run, verified: action.run.pass && !approved ? action.run : state.verified } : state;
      case 'hint': return !lab || codeTask.hintLocked(state) ? state : { ...state, hintsShown: Math.min(3, state.hintsShown + 1) };
      case 'writeMessage': return state.workStarted && ready(state) ? { ...state, view: 'send' } : state;
      case 'chart': return !chart || approved ? state : edited(state, { chart: cleanPick({ ...state.chart, [action.key]: action.value }) });
      case 'measure': return approved ? state : { ...state, measure: String(action.value).slice(0, 45), numberNote: '' };
      case 'check': {
        if (!measure || approved || !state.workStarted || !state.measure.trim()) return state;
        const right = numberRight(measure, state.measure);
        return { ...state, attempts: state.attempts + 1, numberNote: right ? '' : missFor(n, readNumber(state.measure)), verified: right ? { value: state.measure.trim() } : state.verified };
      }
      case 'message': return approved ? state : edited(state, { message: String(action.text).slice(0, 1000) });
      case 'choose': return approved || !option(action.choice) ? state : edited(state, { choice: action.choice });
      case 'submit': {
        if (approved || !ready(state) || !state.workStarted || missing(state).length) return state;
        const sent = { ...state, attempts: state.attempts + 1 };
        if (option(state.choice).correct) {
          return { ...sent, status: 'review', view: 'send', ticked: [], matches: false, example: false, firstNote: state.firstNote || state.message.trim() };
        }
        return { ...sent, status: 'revise', view: 'feedback', mail: [...state.mail, { from: 'you', choice: state.choice, text: state.message }, { from: 'them', choice: state.choice, approved: false }] };
      }
      case 'revise': return approved ? state : { ...state, view: 'send', status: state.status === 'review' ? beforeReview(state) : state.status };
      case 'tick': {
        const ticked = state.ticked.filter(item => item !== action.label);
        return { ...state, ticked: action.on ? [...ticked, action.label] : ticked, example: state.example || !!action.on };
      }
      case 'example': return { ...state, example: true };
      case 'matches': return { ...state, matches: !!action.on };
      case 'finish': {
        if (state.status !== 'review' || !state.matches || missing(state).length || !option(state.choice)?.correct) return state;
        return {
          ...state, status: 'approved', view: 'feedback', at: action.at ?? new Date().toISOString(),
          mail: [...state.mail, { from: 'you', choice: state.choice, text: state.message }, { from: 'them', choice: state.choice, approved: true }]
        };
      }
      case 'wrap': return approved ? { ...state, view: 'wrap' } : state;
      case 'reset': return initial();
      default: return state;
    }
  }

  function primary(state, view) {
    const approved = state.status === 'approved';
    const seeReply = { id: 'seeReply', label: 'See ' + replier.who + '’s reply' };
    if (view === 'brief') return { id: 'beginWork', label: state.workStarted ? 'Back to work' : 'Start work' };
    if (view === 'work') {
      if (lab && !state.verified) return { id: 'run', label: 'Run' };
      if (!counted(state)) return { id: 'checkNumber', label: 'Check my number' };
      if (!ready(state)) return { id: 'checkNumber', label: 'Check my chart' };
      return approved ? seeReply : { id: 'writeMessage', label: 'Write to ' + who };
    }
    if (view === 'send') return approved ? seeReply : state.status === 'review' ? { id: 'finish', label: 'Send it' } : { id: 'submit', label: 'Send to ' + who };
    if (view === 'feedback') return approved ? { id: 'wrap', label: 'Wrap up day ' + n } : { id: 'revise', label: 'Change my answer' };
    if (view === 'wrap') return { id: 'export', label: 'Download my work' };
    return null;
  }

  const number = state => withUnit(lab ? state.verified.value : readNumber(state.verified.value), measure.unit);

  return {
    id: 'day' + n, n, title: job.title, heading: 'Day ' + n + ': ' + job.title, steps: STEPS,
    initial, restore, reduce, reachable, primary,
    stepDone: (state, view) => view === 'brief' ? state.workStarted
      : view === 'work' ? (measure ? ready(state) : !!(state.choice || state.message || state.mail.length))
      : state.status === 'approved',
    done: state => state.status === 'approved',
    help: 'Read the brief, ' + (lab ? 'get the number with one SQL query' : chart ? 'draw the chart, check your number' : measure ? 'check your number against the data' : 'read the facts') + ', then answer ' + who + ' with your pick and a short ' + medium + '.',
    brief: {
      from: job.from, paragraphs: [content.opening, content.problem ?? job.problem], goal: content.ask, done: content.done,
      tableTitle: lab ? 'The data' : 'What the columns mean',
      tables: lab?.tables,
      columns: lab ? lab.tables.flatMap(item => item.columns) : table ? table.head.map(name => [name, '', content.columns[name]]) : [],
      sampleNames: [], sample: []
    },
    work: {
      question: content.question, table, sheet, measure, facts: content.facts ?? null, number, chart,
      opening: content.opening, who, chartOk,
      columns: table && content.columns ? table.head.map(name => [name, content.columns[name]]) : []
    },
    ...(lab ? { code: {
      modes: ['sql'], heading: 'Your query',
      mode: () => 'sql', text: state => state.drafts.sql,
      hints: () => lab.hints, hintLocked: codeTask.hintLocked, lockReason: 'Run your query once to open hint 3.',
      names: () => [...lab.tables.map(item => [item.name]), ...new Set(lab.tables.flatMap(item => item.columns.map(column => column[0])))],
      request: () => ({ tables: lab.tables, changed: lab.changed }),
      judge: (code, mode, reply) => judgeSql(lab, measure, code, reply),
      kept: () => 'Your checked result still counts.'
    } } : {}),
    message: {
      heading: content.decide, sentHeading: 'Your ' + medium + ' is sent', to: 'To ' + who + ', ' + role.toLowerCase(),
      noun: medium,
      text: { label: 'Your ' + medium, placeholder: 'What you checked, what it means and what happens next.', min: MIN_WORDS },
      requirement: job.deliverable,
      legend: job.prompt, choices, optionLabel: label,
      fixes: reply => [option(reply.choice)?.consequence ?? ''],
      fixNames: () => 'your pick',
      assess, missing, warnings: state => {
        const shipped = assess(state).warnings;
        return shipped.length || !risky(state.message) ? shipped : [RISKY_LINE];
      },
      model: () => job.rubric.model,
      confirmLabel: 'My ' + medium + ' matches the next step I chose',
      reviewLead: (measure ? 'Your number checks out and your pick holds up. ' : 'Your pick holds up. ') + 'The wording is yours to check: self-reviewed, not graded.'
    },
    summary: state => measure
      ? { heading: 'Your checked number', figure: number(state), label: measure.label, notes: [], ...(lab ? { code: state.verified.sql.trim(), source: 'Your query only read the data.' } : {}) }
      : { heading: 'What you are working from', figure: '', label: '', notes: (content.facts ?? []).slice(0, 5).map(([term, value]) => term + ': ' + value) },
    thread(state) {
      const approved = state.status === 'approved';
      const messages = state.mail.map(item => {
        if (item.from === 'you') return { who: 'You', role: 'to ' + who, paragraphs: [item.text], note: 'Your pick: ' + label(item.choice) };
        if (!item.approved) return { who, role, status: 'Not yet', paragraphs: [option(item.choice)?.consequence ?? ''] };
        // What was checked, said in this person's way. The note itself was not graded, so no reply praises it.
        const checked = content.checked?.replace('{n}', measure ? number(state) : '');
        return { ...replier, paragraphs: [checked, content.reply].filter(Boolean) };
      });
      if (approved) {
        const last = { outcome: content.outcome };
        if (content.then) messages.push({ who: content.then.who, role: content.then.role, paragraphs: [content.then.text], ...last });
        else Object.assign(messages.at(-1), last);
      }
      return { title: replier.who + (approved ? ' replied' : ' pushed back'), latest: approved && content.then ? 3 : 2, messages };
    },
    wrap: state => ({
      title: content.wrapTitle, lead: content.wrapLead,
      codeTitle: 'What you sent', code: (state.mail.findLast(item => item.from === 'you')?.text ?? '').trim(),
      extra: lab ? { title: 'Your query', code: state.verified.sql.trim() } : null,
      practised: [...content.practised, 'Checking your own ' + medium + ' against a model before sending.']
    }),
    outcome: () => content.wrapLead,
    label: () => (lab ? 'Query checked, note ' : measure ? 'Number checked, note ' : 'Note ') + 'self-reviewed, not graded',
    workLines: state => [
      ...(lab ? ['My query', state.drafts.sql.trim()] : []),
      ...(measure && !lab ? ['My number: ' + (state.measure.trim() || '(not entered)')] : []),
      ...Object.entries(state.cells).map(([address, typed]) => address + ': ' + typed),
      'My pick: ' + label(state.choice), 'My ' + medium, state.message.trim() || '(not written yet)'
    ],
    exportLines: state => [
      'From ' + job.from, '',
      ...(measure ? [measure.label + ': ' + number(state)] : []),
      ...(lab ? ['', 'My query', state.verified.sql.trim(), ''] : []),
      'My pick: ' + label(state.choice), '',
      'My ' + medium, state.mail.findLast(item => item.from === 'you')?.text ?? '',
      ...(state.firstNote && state.firstNote !== state.message.trim() ? ['', 'My first version', state.firstNote] : []), '',
      'Self-reviewed, not graded. Ticked: ' + (state.ticked.join(' | ') || 'none'),
      'Attempts: ' + state.attempts + ' · ' + state.at.slice(0, 10) + ' · review version ' + state.reviewVersion, '',
      'What changed', content.wrapLead
    ]
  };
}
