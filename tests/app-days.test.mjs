import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { read, run, loadLedger, loadReview } from './helpers-ledger.mjs';
import { makeDays } from '../app/modules/days.js';
import * as flow from '../app/modules/flow.js';
import * as day1 from '../app/modules/day1.js';
import * as store from '../app/store.js';
import * as code from '../app/tasks/code.js';
import * as message from '../app/tasks/message.js';
import { setVisible } from '../app/dom.js';
import { parseHash, formatHash } from '../app/shell.js';
import { pythonRunner, OFFLINE_HINT } from '../app/runners/python.js';

const initSqlJs = createRequire(import.meta.url)('../sql-asm.js');
const review = loadReview().window.AvighnaAuditReview;
const guide = run(read('onboarding.js'), { window: {} }).window.AvighnaOnboarding;
const shipped = loadLedger();
const plain = value => JSON.parse(JSON.stringify(value));
const days = makeDays(review);
const [one, two, three] = days;
const act = (day, state, ...actions) => actions.reduce((s, a) => day.reduce(s, a), state);

async function sqlWorker(day, sql) {
  let reply, context;
  context = run('', {
    initSqlJs, Uint8Array,
    postMessage: value => { reply = value; },
    importScripts: (...names) => { for (const name of names) if (!name.includes('sql-asm')) run(read(name.replace('../../', '')), context); }
  });
  context.self = context;
  run(read('app/runners/sql-worker.js'), context);
  await context.onmessage({ data: { id: 1, sql, ...plain(day.code.request()) } });
  return plain(reply);
}
const judgeSql = async (day, sql) => day.code.judge(sql, 'sql', await sqlWorker(day, sql));
// Python cannot run here, so the reply is built as the worker builds it: the shipped hint on the live answer.
function judgePython(day, answer, answerOnChanged, source = 'result = ...') {
  const { ledger } = day.code.request();
  const hint = guide.runHint({ day: 1, mode: 'python', actual: answer, ledger: plain(ledger) });
  return day.code.judge(source, 'python', { actual: answer, hint, changedAnswer: answerOnChanged, columns: ['category', 'value'], rows: Object.entries(answer ?? {}) });
}

const LOSS = { Electronics: 17600, Home: 1750, Books: 360 };
const RAW = day => day.code.request().ledger.reduce((out, row) => ({ ...out, [row.category]: (out[row.category] ?? 0) + row.amount * row.refunded }), {});
const DAY2 = 'SELECT category, SUM(amount*refunded) FROM (SELECT DISTINCT * FROM orders) GROUP BY category';
const DAY3 = 'SELECT SUM(amount*refunded) FROM (SELECT DISTINCT * FROM orders)';

test('days 2 and 3 use the shipped ledgers and expected answers', () => {
  assert.deepEqual(plain(two.code.request().ledger), plain(shipped.Kn(false)));
  assert.deepEqual(plain(three.code.request().ledger), plain(shipped.Kn(true)));
  assert.deepEqual(flow.lossByCategory(shipped.Kn(false)), LOSS);
  assert.equal(flow.totalLoss(shipped.Kn(true)), 10710);
  for (const day of [two, three]) {
    const { ledger, changed } = day.code.request();
    const was = flow.lossByCategory(ledger), now = flow.lossByCategory(changed);
    for (const name of flow.CATEGORIES) assert.notEqual(now[name], was[name], 'the test copy must differ in ' + name);
  }
});

test('day 2 SQL: the right answer passes', async () => {
  const result = await judgeSql(two, DAY2);
  assert.equal(result.kind, 'pass', result.hint);
  assert.deepEqual(plain(result.value), LOSS);
  assert.equal((await judgeSql(two, 'WITH o AS (SELECT DISTINCT * FROM orders) SELECT category, SUM(amount) FROM o WHERE refunded=1 GROUP BY category')).kind, 'pass');
});

test('day 2 SQL: the answer with repeats is rejected and the hint says why', async () => {
  const result = await judgeSql(two, 'SELECT category, SUM(amount*refunded) FROM orders GROUP BY category');
  assert.equal(result.pass, false);
  assert.match(result.hint, /repeated orders twice/);
});

test('day 2 SQL: fixed numbers fail on the changed ledger, and looking around is neutral', async () => {
  const fixed = await judgeSql(two, "SELECT 'Electronics',17600 UNION ALL SELECT 'Home',1750 UNION ALL SELECT 'Books',360");
  assert.equal(fixed.pass, false);
  assert.equal(fixed.hint, flow.CHANGED_NOTE);
  assert.equal((await judgeSql(two, 'SELECT * FROM orders')).kind, 'explore');
  assert.equal((await judgeSql(two, 'SELECT SUM(amount) FROM orders')).kind, 'fail');
  assert.equal((await judgeSql(two, 'SELEC')).kind, 'error');
});

test('day 2 Python: right, with repeats, and fixed numbers', () => {
  const changed = flow.lossByCategory(two.code.request().changed);
  assert.equal(judgePython(two, LOSS, changed).kind, 'pass');
  const raw = judgePython(two, RAW(two), null);
  assert.equal(raw.pass, false);
  assert.match(raw.hint, /repeated orders twice/);
  const fixed = judgePython(two, LOSS, LOSS, "result = {'Electronics': 17600}");
  assert.equal(fixed.pass, false);
  assert.equal(fixed.hint, flow.CHANGED_NOTE);
  assert.equal(two.code.judge('print(1)', 'python', { actual: null, hint: 'empty', log: '1', columns: [], rows: [] }).kind, 'explore');
});

test('day 3: right passes; repeats and fixed numbers do not', async () => {
  const right = await judgeSql(three, DAY3);
  assert.equal(right.kind, 'pass', right.hint);
  assert.equal(right.value, 10710);
  const raw = await judgeSql(three, 'SELECT SUM(amount*refunded) FROM orders');
  assert.equal(raw.pass, false);
  assert.match(raw.hint, /repeated orders twice/);
  for (const sql of ['SELECT 10710', 'SELECT SUM(amount*refunded) FROM orders WHERE rowid<=48']) {
    const result = await judgeSql(three, sql);
    assert.equal(result.pass, false, sql);
    assert.equal(result.hint, flow.CHANGED_NOTE, sql);
  }
});

test('hints run on other tables and never name the learner’s own', async () => {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run('CREATE TABLE parcel_scans (scan_id, gate, weight); INSERT INTO parcel_scans VALUES (1,"a",5),(1,"a",5),(2,"a",1)');
  db.run('CREATE TABLE ticket_sales (ticket_id, price, collected); INSERT INTO ticket_sales VALUES (1,10,1),(1,10,1),(2,5,0)');
  // Hint 3 is one part only: the repeat is still counted, and the learner has to deal with it.
  assert.deepEqual(db.exec(two.code.hints('sql')[2].code)[0].values, [['a', 11]]);
  assert.deepEqual(db.exec(three.code.hints('sql')[2].code)[0].values, [[20]]);
  db.close();
  for (const day of [one, two, three]) for (const mode of day.code.modes) {
    const hints = day.code.hints(mode);
    assert.equal(hints.length, 3);
    assert.doesNotMatch(hints.map(h => h.code ?? '').join(' '), /\borders\b|\bdf\b|\bamount\b|\brefunded\b|order_id/, day.id);
    assert.doesNotMatch(JSON.stringify(hints), /17600|10710|1750|FROM orders/, day.id);
  }
});

test('one hint at a time, and the third waits for a run', () => {
  const hints = two.code.hints('python');
  let state = act(two, two.initial(), { type: 'start' }, { type: 'beginWork' }, { type: 'hint' });
  assert.deepEqual(plain(code.hintView(hints, state, 0, code.hintLocked(state))), { index: 0, hint: plain(hints[0]), canPrevious: false, canNext: true, blocked: false });
  state = act(two, state, { type: 'hint' }, { type: 'hint' });
  assert.equal(state.hintsShown, 2);
  const locked = code.hintView(hints, state, 1, code.hintLocked(state));
  assert.equal(locked.canNext, false);
  assert.equal(locked.blocked, true);
  assert.equal(locked.canPrevious, true);
  assert.equal(code.hintView(hints, state, 0, code.hintLocked(state)).canNext, true, 'revisiting an earlier hint is free');
  state = act(two, state, { type: 'ran', run: judgePython(two, RAW(two), null) });
  assert.equal(code.hintView(hints, state, 1, code.hintLocked(state)).canNext, true);
  assert.equal(act(two, state, { type: 'hint' }).hintsShown, 3);
  assert.match(two.code.lockReason, /once to open hint 3/);
});

/* ---------- Flow and storage ---------- */

const EMAIL = 'Hi Vikram, there are 3 extra rows from repeated order IDs, please have finance check them.';
async function finishOne(state = one.initial()) {
  const result = day1.judgeRun('q', { columns: ['x'], rows: [[3]], changedRows: [[6]] }, day1.changedLedger(day1.buildLedger()));
  return act(one, state, { type: 'start' }, { type: 'beginWork' }, { type: 'ran', run: result }, { type: 'writeMessage' },
    { type: 'message', text: EMAIL }, { type: 'choose', choice: 'check' }, { type: 'submit' }, { type: 'matches', on: true }, { type: 'finish' });
}
async function stages(day, sql, wrong, right) {
  const out = { fresh: day.initial() };
  out.work = act(day, out.fresh, { type: 'start' }, { type: 'beginWork' });
  out.passed = act(day, out.work, { type: 'ran', run: await judgeSql(day, sql) });
  out.revise = act(day, out.passed, { type: 'writeMessage' }, { type: 'choose', choice: wrong }, { type: 'submit' });
  out.approved = act(day, out.revise, { type: 'revise' }, { type: 'choose', choice: right }, { type: 'submit' });
  out.wrap = act(day, out.approved, { type: 'wrap' });
  return out;
}
const memory = (entries = {}) => {
  const box = new Map(Object.entries(entries));
  return { box, get: () => ({ getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: k => box.delete(k) }) };
};

test('days 2 and 3 go from brief to wrap-up with a wrong decision on the way', async () => {
  for (const [day, sql, wrong, right] of [[two, DAY2, 'split', 'top'], [three, DAY3, 'solved', 'watch']]) {
    const s = await stages(day, sql, wrong, right);
    assert.equal(day.primary(s.work, 'work').id, 'run');
    assert.equal(day.primary(s.passed, 'work').id, 'writeMessage');
    assert.equal(s.revise.status, 'revise');
    assert.equal(day.done(s.revise), false);
    assert.equal(day.thread(s.revise).messages.at(-1).status, 'Not yet');
    assert.equal(s.approved.status, 'approved');
    assert.equal(day.wrap(s.wrap).code, sql);
    assert.equal(act(day, s.approved, { type: 'choose', choice: wrong }).choice, right, 'a finished day keeps its result');
    assert.equal(act(day, s.fresh, { type: 'beginWork' }), s.fresh);
    for (const view of ['send', 'feedback', 'wrap']) assert.equal(day.reachable(s.work, view), false);
  }
});

test('every stage of days 2 and 3 survives a reload', async () => {
  for (const [day, sql, wrong, right] of [[two, DAY2, 'split', 'top'], [three, DAY3, 'solved', 'watch']]) {
    for (const [name, state] of Object.entries(await stages(day, sql, wrong, right))) {
      const restored = day.restore(plain(state));
      // A screen that cannot be opened yet restores to the brief, which is the initial value anyway.
      assert.deepEqual(plain(restored), plain(state), day.id + ' ' + name);
    }
    const odd = day.restore({ v: 1, view: 'wrap', status: 'approved', verified: { sql: 'x', kind: 'pass', columns: [], rows: [], value: 'no' }, mail: [{ from: 'them', choice: right }], drafts: { sql: 7 }, hintsShown: 40 });
    assert.equal(odd.status, 'draft');
    assert.equal(odd.verified, null);
    assert.equal(odd.mail.length, 0);
    assert.equal(odd.hintsShown, 3);
    assert.equal(odd.view, 'brief');
  }
  assert.equal(message.restore({ mail: [{ from: 'them', choice: 'split', approved: true }] }, [{ id: 'split' }]).status, 'revise', 'approval is worked out, not trusted');
});

test('the single-day save migrates into the three-day record', async () => {
  const old = await finishOne();
  const storage = memory({ [store.OLD_KEY]: JSON.stringify(old) });
  const { data, ok } = store.load(storage.get, days);
  assert.equal(ok, true);
  assert.deepEqual(plain(data.modules.day1), plain(old));
  assert.deepEqual(plain(data.modules.day2), plain(two.initial()));
  assert.equal(store.isOpen(days, data, 1), true);
  assert.equal(store.save(storage.get, data), true);
  assert.deepEqual([...storage.box.keys()], [store.KEY]);
  assert.deepEqual(plain(store.load(storage.get, days).data), plain(data));
});

test('one broken day does not take the others with it', async () => {
  const data = store.fresh(days);
  data.modules.day1 = await finishOne();
  data.modules.day2 = 'broken';
  data.current = 'day9';
  const restored = store.restore(plain(data), days);
  assert.equal(restored.modules.day1.status, 'approved');
  assert.deepEqual(plain(restored.modules.day2), plain(two.initial()));
  assert.equal(restored.current, 'day1');
});

test('a tab stops saving once another tab has written', () => {
  const storage = memory();
  const keep = store.keeper(storage.get);
  keep.save(store.fresh(days));
  assert.equal(keep.notice({ key: 'something-else' }), false);
  assert.equal(keep.notice({ key: store.KEY }), true);
  storage.box.set(store.KEY, 'their work');
  keep.save(store.fresh(days));
  assert.equal(storage.box.get(store.KEY), 'their work');
  assert.equal(store.keeper(storage.get).notice({ key: null }), true);
});

test('the path locks in order, and the primary button moves on', async () => {
  const data = store.fresh(days);
  assert.deepEqual(store.homeAction(days, data), { label: 'Start', id: 'day1' });
  assert.deepEqual([0, 1, 2].map(i => store.isOpen(days, data, i)), [true, false, false]);
  data.modules.day1 = await finishOne();
  assert.deepEqual(store.homeAction(days, data), { label: 'Continue', id: 'day2' });
  assert.deepEqual([0, 1, 2].map(i => store.isOpen(days, data, i)), [true, true, false]);
  assert.deepEqual(store.wrapAction(days, data, 0), { id: 'nextDay', label: 'Start day 2', day: 'day2' });
  data.modules.day2 = (await stages(two, DAY2, 'split', 'top')).approved;
  assert.deepEqual(store.wrapAction(days, data, 0), { id: 'nextDay', label: 'Open day 2', day: 'day2' });
  assert.deepEqual(store.wrapAction(days, data, 1), { id: 'nextDay', label: 'Start day 3', day: 'day3' });
  assert.deepEqual(store.wrapAction(days, data, 2), { id: 'export', label: 'Download my work' });
  data.modules.day3 = (await stages(three, DAY3, 'solved', 'watch')).approved;
  assert.deepEqual(store.homeAction(days, data), { label: 'Continue', id: 'day3' });
  const text = store.exportAll(days, data);
  for (const part of ['Day 1: ', 'Day 2: ', 'Day 3: ', EMAIL, DAY2, DAY3, '₹17,600', '₹10,710']) assert.ok(text.includes(part), part);
});

test('addresses name the day, and old single-day addresses still work', () => {
  const ids = days.map(day => day.id);
  assert.deepEqual(parseHash('#day2/work', ids), { day: 'day2', view: 'work' });
  assert.deepEqual(parseHash('#send', ids), { day: 'day1', view: 'send' });
  for (const hash of ['', '#day9/work', '#day1/nope']) assert.equal(parseHash(hash, ids).view, 'home', hash);
  assert.equal(formatHash('day3', 'wrap'), '#day3/wrap');
  assert.equal(formatHash('day3', 'home'), '');
});

test('a hidden view is inert, so focus cannot land in it', () => {
  const node = {};
  setVisible(node, false);
  assert.deepEqual(node, { hidden: true, inert: true });
  setVisible(node, true);
  assert.deepEqual(node, { hidden: false, inert: false });
  for (const name of ['shell.js', 'app.js', 'tasks/code.js']) {
    assert.doesNotMatch(read('app/' + name), /\$\('(?:welcome|workspace|rail|summary|reference|hintPanel)'\)\.hidden\s*=/, name + ' hides a view without making it inert');
  }
});

test('the word count shown is the count the email check uses', () => {
  assert.deepEqual(message.wordCount('there are 3', 8), { met: false, line: 'Write at least 8 words of your own. 3 so far.' });
  assert.equal(message.wordCount('a a a a a a a a', 8).met, false);
  for (const text of ['there are 3 extra rows in the ledger', 'three extra rows - in , the ledger today', 'x y z']) {
    assert.equal(message.wordCount(text, 8).met, !review.check({ message: text, expected: 3, choice: 'check' }).unmet.includes('detail'), text);
  }
});

test('Python loads from the shipped source, reports stages, and offline is retryable', async () => {
  const source = read('python-worker.js').match(/https:[^']+pyodide\.js/)[0];
  assert.ok(read('app/runners/python-worker.js').includes("'" + source + "'"));
  const made = [];
  globalThis.Worker = class {
    constructor() { made.push(this); }
    postMessage(data) {
      const send = value => queueMicrotask(() => this.onmessage({ data: { id: data.id, ...value } }));
      if (made.length === 1) send({ phase: 'load', error: 'NetworkError' });
      else { send({ stage: 'python' }); send({ stage: 'pandas' }); send({ stage: 'run' }); send({ actual: null, hint: 'x', columns: [], rows: [] }); }
    }
    terminate() { this.dead = true; }
  };
  try {
    const runner = pythonRunner('worker.js');
    assert.deepEqual(await runner.run({ code: '' }), { error: '', hint: OFFLINE_HINT, offline: true });
    assert.equal(made[0].dead, true);
    const stages = [];
    assert.equal((await runner.run({ code: '' }, stage => stages.push(stage))).hint, 'x');
    assert.deepEqual(stages, ['python', 'pandas', 'run']);
    assert.equal(runner.ready, true);
    runner.stop();
  } finally {
    delete globalThis.Worker;
  }
});
