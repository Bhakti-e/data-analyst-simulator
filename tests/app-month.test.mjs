import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { loadReview, read, run } from './helpers-ledger.mjs';
import { makeDays } from '../app/modules/days.js';
import { LABS, NOT_KEPT, UNMATCHED } from '../app/career/labs.js';
import { CHARTS, chartModel, chartSound } from '../app/career/charts.js';
import { missFor, MISS_DAYS } from '../app/career/misses.js';
import { readNumber } from '../app/modules/caseday.js';
import { importWork, OLD_DRAFT_NOTE } from '../app/imports.js';
import { bringOver, SHIPPED_KEYS } from '../app/timeline.js';
import * as store from '../app/store.js';

const plain = value => JSON.parse(JSON.stringify(value));
const initSqlJs = createRequire(import.meta.url)('../sql-asm.js');
const shipped = loadReview().window;
const cases = JSON.parse(read('career-cases.json'));
const messy = run(read('messy-project-data.js')).AvighnaMessyData;
const days = makeDays(shipped.AvighnaAuditReview, shipped.AvighnaNoteReview, cases, messy);
const at = n => days.find(day => day.n === n);
const act = (day, state, ...actions) => actions.reduce((s, a) => day.reduce(s, a), state);
const job = n => cases.find(item => item.day === n);

/* The real workers, with importScripts and postMessage supplied. */
function load(file, names) {
  let reply;
  const context = vm.createContext({ initSqlJs, Uint8Array, console, setTimeout, clearTimeout, postMessage: value => reply(value) });
  context.self = context;
  context.importScripts = (...list) => list.filter(name => !name.includes('sql-asm')).forEach(name => vm.runInContext(read(names(name)), context));
  vm.runInContext(read(file), context);
  return data => new Promise(resolve => { reply = value => resolve(plain(value)); context.onmessage({ data }); });
}
const sqlWorker = load('app/runners/sql-worker.js', name => name.replace('../../', ''));
const messyWorker = load('messy-project-worker.js', name => name.replace('./', '').split('?')[0]);

const runDay = async (n, sql) => {
  const day = at(n);
  const reply = await sqlWorker({ id: 1, sql, ...plain(day.code.request()) });
  return day.code.judge(sql, 'sql', reply);
};

/* ---------- query days ---------- */

test('each query day’s reference query gives the shipped answer, and its changed copy the changed one', async () => {
  for (const n of [5, 6, 12, 18]) {
    const lab = LABS[n], { answer, tolerance } = job(n).measure;
    const reply = await sqlWorker({ id: 1, sql: lab.reference, tables: plain(lab.tables), changed: plain(lab.changed) });
    assert.ok(Math.abs(reply.rows[0][0] - answer) <= (tolerance || 1e-9), 'day ' + n + ': ' + reply.rows[0][0]);
    assert.ok(Math.abs(reply.changedRows[0][0] - lab.changedAnswer) <= (tolerance || 1e-9), 'day ' + n + ' changed: ' + reply.changedRows[0][0]);
    assert.equal((await runDay(n, lab.reference)).kind, 'pass', 'day ' + n);
    for (const typed of ['SELECT ' + answer, 'SELECT ' + reply.rows[0][0]]) {
      const result = await runDay(n, typed);
      assert.equal(result.pass, false);
      assert.equal(result.hint, NOT_KEPT, 'day ' + n);
    }
    assert.equal(lab.hints.length, 3);
    for (const hint of lab.hints) assert.ok(!(hint.text + (hint.code ?? '') + (hint.after ?? '')).includes(lab.reference));
  }
});

test('the data is what the case describes', () => {
  assert.equal(LABS[5].tables[0].rows.length, 4);
  assert.equal(LABS[6].tables[0].rows.length, 200);
  const [finance, processed] = LABS[12].tables.map(table => table.rows);
  assert.equal(finance.reduce((sum, row) => sum + row[1], 0), 10000);
  assert.equal(processed.filter(row => row[2] === 'settled').reduce((sum, row) => sum + row[1], 0), 9930);
  assert.deepEqual(processed.filter(row => row[2] === 'pending').map(row => row[1]), [40, 30]);
  assert.ok(finance.every(row => row[1] > 0));
  const refunds = LABS[18].tables[0].rows;
  const hours = row => (Date.parse(row[2].replace(' ', 'T') + 'Z') - Date.parse(row[1].replace(' ', 'T') + 'Z')) / 3600000;
  const complete = refunds.filter(row => row[2] !== null);
  assert.deepEqual([refunds.length, complete.length, complete.filter(row => hours(row) > 48).length], [80, 75, 20]);
  assert.equal(new Set(refunds.map(row => row[0])).size, 80);
});

const MISTAKES = [
  [5, 'SELECT COUNT(*) FROM case_source', /rows the join produced/],
  [5, 'SELECT COUNT(order_id) FROM case_source WHERE ticket_id IS NOT NULL AND ticket_id <> \'T2\'', /leaves an order out/],
  [5, 'SELECT COUNT(ticket_id) FROM case_source', /counts tickets/],
  [6, 'SELECT COUNT(*) FROM refund_events WHERE order_id NOT IN (SELECT order_id FROM orders)', /character for character/],
  [6, 'SELECT COUNT(*) FROM refund_events WHERE TRIM(order_id) NOT IN (SELECT order_id FROM orders)', /partly tidied/],
  [6, 'SELECT COUNT(*) FROM refund_events WHERE UPPER(TRIM(order_id)) NOT IN (SELECT order_id FROM orders)', /more than one order/],
  [6, 'SELECT COUNT(*) FROM refund_events e JOIN orders o ON o.order_id = UPPER(TRIM(e.order_id))', /found a match/],
  [12, 'SELECT (SELECT SUM(amount) FROM finance) - (SELECT SUM(amount) FROM processed)', /pending ones too/],
  [12, "SELECT (SELECT SUM(amount) FROM processed WHERE status='settled') - (SELECT SUM(amount) FROM finance)", /turned round/],
  [12, "SELECT SUM(amount) FROM processed WHERE status='pending'", /missing altogether/],
  [18, 'SELECT 100.0*SUM((julianday(settled_at)-julianday(requested_at))*24>48)/COUNT(*) FROM refunds', /all 80/],
  [18, 'SELECT 100.0*SUM(settled_at IS NULL OR (julianday(settled_at)-julianday(requested_at))*24>48)/COUNT(*) FROM refunds', /not late/],
  [18, 'SELECT ROUND(100.0*SUM((julianday(settled_at)-julianday(requested_at))*24>48)/COUNT(settled_at),1) FROM refunds', /two decimal/],
  [18, 'SELECT 100*SUM((julianday(settled_at)-julianday(requested_at))*24>48)/COUNT(settled_at) FROM refunds', /Whole-number/]
];
test('the likeliest mistakes are named', async () => {
  for (const [n, sql, expected] of MISTAKES) {
    const result = await runDay(n, sql);
    assert.equal(result.pass, false, sql);
    assert.match(result.hint, expected, sql);
  }
  assert.equal((await runDay(12, 'SELECT 5')).hint, UNMATCHED);
  assert.equal((await runDay(12, 'SELECT * FROM processed')).kind, 'explore');
  assert.match((await runDay(6, 'SELECT * FROM order_list')).hint, /refund_events and orders/);
  assert.match((await runDay(18, 'DELETE FROM refunds')).hint, /read-only/);
});

test('a checked query opens Send, survives a reload and supplies the number', async () => {
  const day = at(6);
  const ran = act(day, day.initial(), { type: 'start' }, { type: 'beginWork' }, { type: 'ran', run: await runDay(6, LABS[6].reference) });
  assert.equal(day.reachable(ran, 'send'), true);
  assert.equal(day.primary(ran, 'work').id, 'writeMessage');
  assert.equal(day.work.number(ran), '5 events');
  assert.deepEqual(plain(day.restore(plain(ran))), plain(ran));
  const forged = day.restore({ ...plain(ran), verified: { ...plain(ran.verified), value: 14 }, run: null });
  assert.equal(forged.verified, null);
});

/* ---------- chart days ---------- */

test('charts follow the choices, start at zero and say why a choice misleads', () => {
  for (const n of [8, 9]) {
    const spec = CHARTS[n];
    assert.equal(chartModel(spec, { measure: 'rate', type: '' }), null);
    const rate = chartModel(spec, { measure: 'rate', type: 'bar' }, true);
    assert.deepEqual(rate.problems, []);
    assert.equal(rate.ticks[0], 0);
    assert.ok(rate.max >= Math.max(...rate.points.map(point => point.value)));
    for (const point of rate.points) assert.ok(rate.summary.includes(point.name + ' ' + point.text));
    assert.match(chartModel(spec, { measure: 'count', type: 'bar' }).problems[0], /count/i);
    assert.match(chartModel(spec, { measure: 'rate', type: 'line' }).problems[0], /line/i);
    assert.equal(chartModel(spec, { measure: 'count', type: 'line' }).problems.length, 2);
    assert.equal(chartSound({ measure: 'count', type: 'bar' }), false);
  }
  assert.deepEqual(chartModel(CHARTS[8], { measure: 'rate', type: 'bar' }, true).points.map(point => point.value), [5, 3]);
  assert.deepEqual(chartModel(CHARTS[9], { measure: 'count', type: 'bar' }).points.map(point => point.value), [48, 60]);
});

test('a checked number is not enough while the chart misleads', () => {
  const day = at(8);
  const state = act(day, day.initial(), { type: 'start' }, { type: 'beginWork' }, { type: 'chart', key: 'measure', value: 'count' }, { type: 'chart', key: 'type', value: 'bar' }, { type: 'measure', value: '5' }, { type: 'check' });
  assert.ok(state.verified);
  assert.equal(day.reachable(state, 'send'), false);
  assert.equal(day.primary(state, 'work').label, 'Check my chart');
  const fixed = act(day, state, { type: 'chart', key: 'measure', value: 'rate' });
  assert.equal(day.reachable(fixed, 'send'), true);
  assert.deepEqual(plain(day.restore(plain(fixed))), plain(fixed));
});

/* ---------- wrong numbers and money ---------- */

test('a wrong number gets a human message that never states the answer', () => {
  assert.match(missFor(4, readNumber('10.83')), /13 out of 120/);
  assert.equal(MISS_DAYS.length, 9);
  for (const n of MISS_DAYS) {
    const { answer } = job(n).measure;
    for (const typed of [999999, answer + 1, NaN, 13, 12, 9, 11, 60, 36, 6, 3, 8, 10, 25, 0.5, 250, 2]) {
      if (typed === answer) continue;
      const line = missFor(n, typed);
      assert.doesNotMatch(line, /Recheck|supplied evidence|!|\u2014/);
      // The answer must not appear as a figure of its own. Day 9's answer is 0, which no message states.
      assert.doesNotMatch(line, new RegExp('(?<![\\d.])' + String(answer).replace('.', '\\.') + '(?![\\d.])'), 'day ' + n + ' ' + typed + ': ' + line);
    }
  }
});

test('learners see the rupee sign, never INR', () => {
  for (const day of days) {
    const seen = JSON.stringify([day.brief, day.message.requirement, day.message.legend, day.message.choices]);
    assert.doesNotMatch(seen, /\bINR\b/, 'day ' + day.n);
    if (day.n >= 4 && day.n <= 20) assert.doesNotMatch(day.message.model({}), /\bINR\b/, 'day ' + day.n);
  }
});

test('no page says something is not ready, and copy stays plain', () => {
  for (const file of ['app.js', 'timeline.js', 'views.js', '../index.html', 'store.js', 'career/content.js', 'career/labs.js', 'career/charts.js', 'career/misses.js', 'modules/final.js', 'tasks/chart.js', 'tasks/finalrail.js', 'tasks/case.js', 'imports.js']) {
    const source = read('app/' + file);
    assert.doesNotMatch(source, /not ready yet|innerHTML|\u2014/i, file);
  }
});

/* ---------- the final project ---------- */

const isoSql = column => `CASE WHEN ${column} LIKE '____-__-__' THEN ${column}
  WHEN ${column} LIKE '__/__/____' THEN substr(${column},7,4)||'-'||substr(${column},4,2)||'-'||substr(${column},1,2)
  ELSE substr(${column},8,4)||'-'||printf('%02d',(instr('JanFebMarAprMayJunJulAugSepOctNovDec',substr(${column},4,3))+2)/3)||'-'||substr(${column},1,2) END`;
const CTE = `WITH o AS (SELECT *, UPPER(TRIM(order_id)) AS oid, ${isoSql('order_date')} AS placed, ROW_NUMBER() OVER (PARTITION BY UPPER(TRIM(order_id)) ORDER BY updated_at DESC) AS version FROM orders),
good AS (SELECT o.* FROM o JOIN customers c ON c.customer_id = UPPER(TRIM(o.customer_id)) WHERE o.version = 1 AND o.status = 'completed' AND c.account_type <> 'test'),
r AS (SELECT *, UPPER(TRIM(order_id)) AS oid, ${isoSql('refund_date')} AS paid, ROW_NUMBER() OVER (PARTITION BY UPPER(TRIM(refund_id)) ORDER BY updated_at DESC) AS version FROM refunds),
money AS (SELECT r.oid, good.store_id, good.placed, r.paid, CASE WHEN r.amount IS NULL THEN good.amount WHEN r.source_system = 'legacy_till' THEN r.amount / 100.0 ELSE r.amount END AS rupees
  FROM r JOIN good ON good.oid = r.oid WHERE r.version = 1 AND r.status = 'settled')
`;
const march = column => `${column} BETWEEN '2026-03-01' AND '2026-03-31'`;
const REFERENCE = {
  value: `${CTE} SELECT SUM(rupees) FROM money WHERE ${march('paid')}`,
  orders: `${CTE} SELECT COUNT(DISTINCT oid) FROM money WHERE ${march('paid')} AND rupees > 0`,
  rate: `${CTE} SELECT 100.0 * (SELECT SUM(rupees) FROM money WHERE ${march('paid')}) / (SELECT SUM(amount) FROM good WHERE ${march('placed')})`,
  store: `${CTE} SELECT store_id, SUM(rupees) AS total FROM money WHERE ${march('paid')} GROUP BY store_id ORDER BY total DESC LIMIT 1`,
  revised: `${CTE} SELECT SUM(rupees) FROM money WHERE ${march('placed')}`
};
const final = at(21);
const judged = async (target, sql) => {
  const reply = await messyWorker({ sql, seeds: [messy.SEEDS.main, messy.SEEDS.check], limit: 100 });
  return final.code.judge(sql, 'sql', { ...reply, target, ...(reply.error !== undefined ? { hint: 'x' } : {}) });
};
const storeName = messy.storeName(messy.generate(messy.SEEDS.main), messy.analyse(messy.generate(messy.SEEDS.main)).store);
const verify = async (state, id) => act(final, state, { type: 'target', id }, { type: 'ran', run: await judged(id, REFERENCE[id]) });
// The shown result loses its extra fields on reload; everything that counts is kept.
const kept = state => { const { run, verified, ...rest } = plain(state); return rest; };
const NOTE = 'March refunds came to 268010 rupees by refund date. I am checking the other numbers before you rely on it.';
const SECOND = 'On the basis of the order date the figure is 318520 so far, which replaces 268010. The store stands out on its own rate as well, not only because it is busy.';
const everything = state => JSON.stringify([final.brief, final.message.requirement(state), final.message.heading(state), final.summary(state), final.thread(state), final.message.fixes(state), final.code.hints('sql', state), final.code.note(state), messy.QUESTIONS, final.exportLines && final.workLines(state), state.first ? final.wrap : '']);

test('the final project runs from the request to Dev’s second reply, and names the largest store only once it is checked', async () => {
  assert.equal(days.length, 21);
  let state = act(final, final.initial(), { type: 'start' }, { type: 'beginWork' }, { type: 'ask', id: 'paid' });
  assert.deepEqual(final.targets(state), ['value']);
  assert.equal(final.reachable(state, 'send'), false);
  const wrong = await judged('value', 'SELECT SUM(amount) FROM refunds');
  assert.equal(wrong.kind, 'fail');
  assert.match(wrong.hint, /raw export/);
  assert.equal((await judged('value', 'SELECT 268010')).pass, false, 'a typed number fails on the hidden draw');
  assert.equal((await judged('value', 'SELECT * FROM refunds')).kind, 'explore');
  assert.equal((await judged('value', 'SELECT nope FROM refunds')).kind, 'error');
  state = await verify(state, 'value');
  assert.equal(final.primary(state, 'work').label, 'Write to Dev');
  assert.ok(!everything(state).includes(storeName));
  assert.equal(act(final, state, { type: 'message', text: 'March was high and I will look at it again soon for you Dev.' }, { type: 'submit' }).first, '', 'the figure is needed');
  state = act(final, state, { type: 'message', text: NOTE }, { type: 'submit' });
  assert.equal(state.view, 'feedback');
  assert.match(final.thread(state).title, /three more/);
  assert.deepEqual(final.targets(state), ['value', 'orders', 'rate', 'store']);
  state = await verify(await verify(state, 'orders'), 'rate');
  assert.ok(!everything(state).includes(storeName), 'still not named with three of four');
  assert.deepEqual(kept(final.restore(plain(state))), kept(state));
  state = await verify(state, 'store');
  assert.match(final.thread(state).messages.at(-1).paragraphs[0], new RegExp(storeName));
  assert.equal(final.thread(state).messages.at(-1).paragraphs[0], messy.pushback(messy.generate(messy.SEEDS.main)));
  assert.equal(final.primary(state, 'work').id, 'seeReply');
  state = act(final, state, { type: 'go', view: 'feedback' });
  assert.equal(final.primary(state, 'feedback').label, 'Work out the new figure');
  assert.equal(final.reachable(state, 'send'), false, 'the revised figure comes first');
  state = await verify(act(final, state, { type: 'go', view: 'work' }), 'revised');
  assert.equal(final.primary(state, 'work').label, 'Rewrite your note');
  state = act(final, state, { type: 'writeMessage' }, { type: 'go', view: 'send' }, { type: 'message', text: SECOND }, { type: 'submit' });
  assert.equal(state.status, 'review');
  assert.equal(final.message.assess(state).items.length, messy.CHECKLIST.length);
  assert.equal(final.message.model(state), messy.modelAnswer(messy.generate(messy.SEEDS.main)));
  assert.equal(act(final, state, { type: 'finish' }), state);
  state = act(final, state, { type: 'tick', label: messy.CHECKLIST[0], on: true }, { type: 'matches', on: true }, { type: 'finish' });
  assert.equal(state.status, 'approved');
  assert.deepEqual(kept(final.restore(plain(state))), kept(state));
  assert.match(final.exportLines(state).join('\n'), /Self-reviewed, not graded/);
});

/* ---------- earlier work ---------- */

const memory = entries => {
  const box = new Map(Object.entries(entries));
  const writes = [];
  return { box, writes, get: () => ({ getItem: k => box.get(k) ?? null, setItem: (k, v) => { writes.push(k); box.set(k, v); }, removeItem: k => box.delete(k) }) };
};
function oldProject(extra) {
  const data = messy.generate(messy.SEEDS.main), truth = messy.answers();
  const accepted = Object.fromEntries(['value', 'orders', 'rate', 'store'].map(id => [id, { sql: 'SELECT 1', result: { columns: ['a'], rows: [truth.truth(id)[0]] } }]));
  return JSON.stringify({ tab: 'report', asked: ['paid', 'units'], editor: 'SELECT * FROM refunds', saved: [{ name: 'latest', sql: 'SELECT 2', result: null }], accepted, draft1: 'First draft from before.', sent: true, draft2: 'Half a second draft.', finished: false, checks: [0, 2], ...extra, unused: data.stores.length });
}
const bring = entries => {
  const storage = memory(entries);
  const data = store.fresh(days);
  bringOver(storage.get, data);
  const copied = importWork(storage.get, days, data);
  return { storage, data, copied };
};

test('a sent project reopens at the pushback, a finished one stays finished, and the old key is only read', () => {
  const sent = bring({ [SHIPPED_KEYS.final]: oldProject() });
  const state = sent.data.modules.day21;
  assert.equal(state.view, 'feedback');
  assert.equal(final.thread(state).title, 'Dev pushed back');
  assert.equal(state.first, 'First draft from before.');
  assert.equal(state.message, 'Half a second draft.');
  assert.deepEqual(state.asked, ['paid', 'units']);
  assert.equal(state.saved.length, 1);
  assert.equal(sent.storage.writes.length, 0);
  const done = bring({ [SHIPPED_KEYS.final]: oldProject({ finished: true }) });
  assert.equal(final.done(done.data.modules.day21), true);
  assert.equal(done.data.modules.day21.view, 'wrap');
  assert.equal(store.monthItems(days, done.data)[20].status, 'Done in the old version');
  assert.equal(importWork(done.storage.get, days, done.data), false, 'copied once');
  const unsent = bring({ [SHIPPED_KEYS.final]: oldProject({ sent: false }) });
  assert.equal(unsent.data.modules.day21.first, '');
  assert.equal(unsent.data.modules.day21.message, 'First draft from before.');
  const bad = bring({ [SHIPPED_KEYS.final]: '{oops' });
  assert.deepEqual(plain(bad.data.modules.day21), plain(final.initial()));
});

test('old query drafts arrive in the four query days', async () => {
  const { data, storage } = bring({ [SHIPPED_KEYS.cases]: JSON.stringify({ records: {}, drafts: { 'sql:5': 'SELECT COUNT(DISTINCT order_id) FROM case_source', 'sql:18': 'SELECT 1 FROM case_source', 'sql:12': '  ', 7: { note: 'x' } } }) });
  assert.equal(data.modules.day5.drafts.sql, 'SELECT COUNT(DISTINCT order_id) FROM case_source');
  assert.equal((await runDay(5, data.modules.day5.drafts.sql)).kind, 'pass');
  assert.equal(data.modules.day18.drafts.sql, OLD_DRAFT_NOTE + 'SELECT 1 FROM case_source');
  assert.equal(data.modules.day12.drafts.sql, LABS[12].starter);
  assert.equal(storage.writes.length, 0);
  assert.equal(store.restore(plain(data), days).imported.work, true);
});

/* ---------- the end of the month ---------- */

test('21 of 21 closes the month, and the download lists every item with what was checked', () => {
  const data = store.fresh(days);
  data.imported = { days: Array.from({ length: 20 }, (_, i) => i + 1), final: false, unread: [] };
  assert.equal(store.monthDone(days, data), false);
  data.imported.final = true;
  assert.equal(store.monthDone(days, data), true);
  assert.deepEqual(store.wrapAction(days, data, 0), { id: 'closing', label: 'See your month' });
  assert.ok(store.monthItems(days, data).every(item => item.status === 'Done in the old version'));
  const text = store.exportAll(days, data);
  assert.match(text, /21 of 21 done/);
  assert.equal(text.split('Done in the old version').length - 1, 21);
  const labels = days.map(day => day.label({}));
  for (const label of labels) assert.doesNotMatch(label, /(?<!not )graded|certif|passed/i);
  assert.match(at(5).label(), /^Query checked/);
  assert.match(at(4).label(), /^Number checked/);
  assert.match(at(13).label(), /self-reviewed, not graded/i);
});
