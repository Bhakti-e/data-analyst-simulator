// Cases found by review: wrong answers that used to pass, an unread save, and figures shown too early.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { loadReview, read, run } from './helpers-ledger.mjs';
import { makeDays } from '../app/modules/days.js';
import { SAME_AMOUNT_NOTE, changedCopy } from '../app/modules/flow.js';
import { LABS, judgeSql } from '../app/career/labs.js';
import { CHARTS, chartModel } from '../app/career/charts.js';
import * as store from '../app/store.js';

const initSqlJs = createRequire(import.meta.url)('../sql-asm.js');
const shipped = loadReview().window;
const cases = JSON.parse(read('career-cases.json'));
const messy = run(read('messy-project-data.js')).AvighnaMessyData;
const days = makeDays(shipped.AvighnaAuditReview, shipped.AvighnaNoteReview, cases, messy);
const at = n => days.find(day => day.n === n);
const act = (day, state, ...actions) => actions.reduce((s, a) => day.reduce(s, a), state);

const SQL = await initSqlJs();
function exec(tables, sql) {
  const db = new SQL.Database();
  for (const table of tables) {
    const names = table.columns.map(c => c[0]);
    db.run('CREATE TABLE ' + table.name + ' (' + names.join(',') + ')');
    for (const row of table.rows) db.run('INSERT INTO ' + table.name + ' VALUES (' + names.map(() => '?').join(',') + ')', row);
  }
  const out = db.exec(sql)[0];
  db.close();
  return out;
}
const orders = rows => [{ name: 'orders', columns: ['order_id', 'category', 'region', 'amount', 'refunded'].map(n => [n]), rows: rows.map(r => [r.order_id, r.category, r.region, r.amount, r.refunded]) }];

/* Days 2 and 3 through the page's own judge, with the answers worked out by the database. */
function judged(n, sql) {
  const { ledger, changed } = at(n).code.request();
  const answer = rows => {
    const values = exec(orders(rows), sql).values;
    return n === 2 ? Object.fromEntries(values) : values[0][0];
  };
  const out = exec(orders(ledger), sql);
  return at(n).code.judge(sql, 'sql', { columns: out.columns, rows: out.values, hint: '', statements: 1, changedAnswer: answer(changed) });
}

test('days 2 and 3 reject matching orders on their amounts', () => {
  const merged = {
    2: ['SELECT category, SUM(DISTINCT amount*refunded) FROM orders GROUP BY category',
      'SELECT category, SUM(amount*refunded) FROM (SELECT DISTINCT category,region,amount,refunded FROM orders) GROUP BY category'],
    3: ['SELECT SUM(DISTINCT amount*refunded) FROM orders',
      'SELECT SUM(amount*refunded) FROM (SELECT DISTINCT category,region,amount,refunded FROM orders)']
  };
  for (const n of [2, 3]) for (const sql of merged[n]) {
    const result = judged(n, sql);
    assert.equal(result.pass, false, sql);
  }
  assert.equal(judged(2, merged[2][1]).hint, SAME_AMOUNT_NOTE);
  assert.equal(judged(3, merged[3][1]).hint, SAME_AMOUNT_NOTE);
  // pandas drop_duplicates on those four columns is the same mistake, so it gives the same changed figures.
  const day = at(2), { ledger, changed } = day.code.request();
  const drop = rows => [...new Map(rows.map(r => [[r.category, r.region, r.amount, r.refunded].join('|'), r])).values()]
    .reduce((out, r) => ({ ...out, [r.category]: (out[r.category] ?? 0) + r.amount * r.refunded }), {});
  const py = day.code.judge('df.drop_duplicates([...])', 'python', { actual: drop(ledger), hint: '', changedAnswer: drop(changed), columns: ['category', 'value'], rows: [] });
  assert.equal(py.pass, false);
  assert.equal(py.hint, SAME_AMOUNT_NOTE);
  const ids = changedCopy(ledger).map(r => r.order_id);
  assert.equal(ids.filter(id => id === 1052).length, 1, 'the new order has an ID of its own');
  assert.ok(!ledger.some(r => r.order_id === 1052));
});

test('days 2 and 3 still pass joins, CTEs, window functions and NOT IN', () => {
  const two = [
    'WITH once AS (SELECT DISTINCT * FROM orders) SELECT category, SUM(amount*refunded) FROM once GROUP BY category',
    'SELECT category, SUM(amount*refunded) FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id) AS n FROM orders) WHERE n=1 GROUP BY category',
    'SELECT o.category, SUM(o.amount*o.refunded) FROM orders o JOIN (SELECT MIN(rowid) AS r FROM orders GROUP BY order_id) k ON o.rowid=k.r GROUP BY o.category',
    'SELECT category, SUM(amount*refunded) FROM orders WHERE rowid NOT IN (SELECT a.rowid FROM orders a JOIN orders b ON a.order_id=b.order_id AND a.rowid>b.rowid) GROUP BY category'
  ];
  for (const sql of two) assert.equal(judged(2, sql).pass, true, sql);
  for (const sql of two) {
    const total = 'SELECT SUM(v) FROM (' + sql.replace(/SUM\(((?:o\.)?amount\*(?:o\.)?refunded)\)/, 'SUM($1) AS v') + ')';
    const whole = total.startsWith('SELECT SUM(v) FROM (WITH') ? sql.replace(/SELECT category, SUM\(amount\*refunded\) FROM once GROUP BY category/, 'SELECT SUM(amount*refunded) FROM once') : total;
    assert.equal(judged(3, whole).pass, true, whole);
  }
});

const lab = (n, sql) => {
  const spec = LABS[n], job = cases.find(item => item.day === n);
  const out = exec(spec.tables, sql);
  return judgeSql(spec, job.measure, sql, { columns: out.columns, rows: out.values, statements: 1, changedRows: exec(spec.changed, sql).values });
};

test('day 6 rejects counts that only fit today’s table', () => {
  for (const sql of [
    'SELECT COUNT(*) - 195 FROM refund_events',
    'SELECT COUNT(*) - 186 - 9 FROM refund_events',
    'SELECT COUNT(*) + 2 FROM refund_events WHERE UPPER(TRIM(order_id)) NOT IN (SELECT order_id FROM orders)',
    'SELECT COUNT(DISTINCT UPPER(TRIM(e.order_id))) FROM refund_events e WHERE (SELECT COUNT(*) FROM orders o WHERE o.order_id = UPPER(TRIM(e.order_id))) <> 1',
    'SELECT COUNT(DISTINCT e.order_id) FROM refund_events e WHERE (SELECT COUNT(*) FROM orders o WHERE o.order_id = UPPER(TRIM(e.order_id))) <> 1'
  ]) assert.equal(lab(6, sql).pass, false, sql);
});

test('days 6 and 12 still pass joins, CTEs, window functions and NOT IN', () => {
  for (const sql of [
    LABS[6].reference,
    'SELECT COUNT(*) FROM refund_events WHERE UPPER(TRIM(order_id)) NOT IN (SELECT order_id FROM orders GROUP BY order_id HAVING COUNT(*)=1)',
    'WITH one AS (SELECT order_id FROM orders GROUP BY order_id HAVING COUNT(*)=1) SELECT COUNT(*) FROM refund_events e LEFT JOIN one ON one.order_id=UPPER(TRIM(e.order_id)) WHERE one.order_id IS NULL',
    'WITH k AS (SELECT order_id, COUNT(*) OVER (PARTITION BY order_id) AS n FROM orders) SELECT COUNT(*) FROM refund_events WHERE UPPER(TRIM(order_id)) NOT IN (SELECT order_id FROM k WHERE n=1)'
  ]) assert.equal(lab(6, sql).pass, true, sql);
  for (const sql of [
    LABS[12].reference,
    'SELECT SUM(f.amount) FROM finance f LEFT JOIN processed p ON p.record_id=f.record_id AND p.status=\'settled\' WHERE p.record_id IS NULL',
    'SELECT SUM(amount) FROM finance WHERE record_id NOT IN (SELECT record_id FROM processed WHERE status=\'settled\')',
    'WITH s AS (SELECT record_id FROM processed WHERE status=\'settled\') SELECT SUM(amount) FROM finance WHERE record_id NOT IN s',
    'SELECT DISTINCT SUM(amount) OVER () - (SELECT SUM(amount) FROM processed WHERE status=\'settled\') FROM finance'
  ]) assert.equal(lab(12, sql).pass, true, sql);
});

test('day 12 rejects taking the difference on amounts', () => {
  assert.equal(lab(12, 'SELECT SUM(amount) FROM (SELECT amount FROM finance EXCEPT SELECT amount FROM processed WHERE status=\'settled\')').pass, false);
  const settled = LABS[12].changed[1].rows.filter(r => r[2] === 'settled').map(r => r[1]);
  assert.ok(settled.includes(200));
});

test('hint 3 on the query days shows one step and asks for the next', () => {
  for (const n of [5, 6, 12, 18]) {
    const third = LABS[n].hints[2];
    assert.match(third.after, /^Next step:/, 'day ' + n);
  }
  assert.doesNotMatch(LABS[6].hints[2].code, /<>/);
  assert.doesNotMatch(LABS[12].hints[2].code, /-/);
});

/* ---------- The final project ---------- */

test('the revised note needs both figures, and the new item waits for Dev’s reply', () => {
  const day = at(21);
  const accepted = Object.fromEntries(['value', 'orders', 'rate', 'store', 'revised'].map(id => [id, { sql: 'x', row: messy.answers().truth(id)[0] }]));
  const value = Math.round(accepted.value.row[0]), revised = Math.round(accepted.revised.row[0]);
  const base = { ...day.initial(), started: true, workStarted: true, accepted, first: 'first note', seenPushback: true };
  const off = 'the cafeteria served lunch late on tuesday and nobody could find the big blue kettle so we all waited by the window and talked about the weekend plans instead';
  assert.match(day.message.missing({ ...base, message: off })[0].text, /new figure/);
  assert.match(day.message.missing({ ...base, message: off + ' ' + revised })[0].text, /replaces/);
  assert.deepEqual(day.message.missing({ ...base, message: off + ' ' + revised + ' ' + value }), []);
  assert.deepEqual(day.targets({ ...base, seenPushback: false }), ['value', 'orders', 'rate', 'store']);
  assert.equal(day.targets(base).at(-1), 'revised');
  const approved = { ...base, status: 'approved', message: 'n' };
  assert.doesNotMatch(JSON.stringify(day.thread(approved)), /instead of defending/);
});

test('figures count when written as Indian, western, lakh or rounded numbers, and longer numbers do not', () => {
  const day = at(21);
  const accepted = Object.fromEntries(['value', 'orders', 'rate', 'store', 'revised'].map(id => [id, { sql: 'x', row: messy.answers().truth(id)[0] }]));
  const base = { ...day.initial(), started: true, workStarted: true, accepted, first: 'first note', seenPushback: true };
  const note = figures => figures + ' is what I would take to leadership after checking each of the orders placed in March against the refunds paid so far and the store question that you raised';
  for (const [now, was] of [['₹3,18,520', '₹2,68,010'], ['318520', '268,010.00'], ['₹3.19 lakh', '₹2.68 lakh'], ['319k', '268k'], ['₹3,19,000/-', '₹268,000'], ['Rs.318520.', '(268010)']])
    assert.deepEqual(day.message.missing({ ...base, message: note(now + ' replaces ' + was) }), [], now + ' and ' + was);
  for (const [now, was] of [['13185201', '12680109'], ['3 lakh', '3 lakh'], ['₹3,18,520', '₹2,70,000'], ['₹3,18,520', '1,268,010']])
    assert.equal(day.message.missing({ ...base, message: note(now + ' replaces ' + was) }).length, 1, now + ' and ' + was);
});

test('Dev only vouches for figures that are in the note and came from a query', () => {
  const day = at(21);
  const accepted = sql => Object.fromEntries(['value', 'orders', 'rate', 'store', 'revised'].map(id => [id, { sql, row: messy.answers().truth(id)[0] }]));
  const reply = (message, sql = 'SELECT 1') => day.thread({ ...day.initial(), accepted: accepted(sql), first: 'first', moreAsked: true, status: 'approved', message }).messages.at(-1).paragraphs[0];
  assert.match(reply('318520 replaces 268010'), /match your checked queries/);
  assert.match(reply('268010 replaces 318520'), /The pack will use ₹3,18,520/);
  assert.match(reply('a redone note with no figures in it'), /have not matched/);
  assert.match(reply('318520 replaces 268010', ''), /have not matched/);
});

test('days 2 and 3 reject dropping rows that match the amount before them', () => {
  const lag = 'SELECT *, LAG(amount) OVER (ORDER BY order_id, rowid) AS before FROM orders';
  assert.equal(judged(2, `SELECT category, SUM(amount*refunded) FROM (${lag}) WHERE before IS NULL OR before <> amount GROUP BY category`).pass, false);
  assert.equal(judged(3, `SELECT SUM(amount*refunded) FROM (${lag}) WHERE before IS NULL OR before <> amount`).pass, false);
});

/* ---------- A save that cannot be read ---------- */

const memory = (start = {}, { full = false } = {}) => {
  const data = new Map(Object.entries(start));
  const storage = { getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k),
    setItem: (k, v) => { if (full && k.startsWith(store.BACKUP_KEY)) throw Error('quota'); data.set(k, String(v)); } };
  return { data, get: () => storage };
};

test('a truncated or newer save is copied aside before anything is written', () => {
  const newer = JSON.stringify({ v: 2, modules: {} });
  const newerDay = JSON.stringify({ v: 1, current: 'day1', modules: { day2: { v: 9, drafts: 'keep me' } } });
  for (const text of ['{"v":1,"modules":{"day1":{"v":1,', newer, newerDay]) {
    const box = memory({ [store.KEY]: text });
    const loaded = store.load(box.get, days);
    assert.deepEqual(loaded.damaged, { text, kept: true });
    assert.equal(box.data.get(store.BACKUP_KEY), text);
    store.save(box.get, loaded.data);
    assert.equal(box.data.get(store.BACKUP_KEY), text);
    assert.deepEqual(store.backups(box.get), [text]);
  }
  const old = memory({ [store.OLD_KEY]: '{"v":1,' });
  store.save(old.get, store.load(old.get, days).data);
  assert.equal(old.data.get(store.BACKUP_KEY), '{"v":1,');
});

test('an existing copy is never replaced, and no copy means no writing', () => {
  const box = memory({ [store.KEY]: '', [store.BACKUP_KEY]: 'earlier' });
  assert.equal(store.load(box.get, days).damaged, undefined);
  assert.equal(box.data.get(store.BACKUP_KEY), 'earlier');
  box.data.set(store.KEY, '{broken');
  store.load(box.get, days);
  assert.deepEqual(store.backups(box.get), ['earlier', '{broken']);
  const full = memory({ [store.KEY]: '{broken' }, { full: true });
  const loaded = store.load(full.get, days);
  assert.equal(loaded.damaged.kept, false);
  const keep = store.keeper(full.get);
  keep.block();
  assert.equal(keep.save(loaded.data), false);
  assert.equal(full.data.get(store.KEY), '{broken');
});

/* ---------- Figures that must wait ---------- */

test('rate charts show no figure and no comparison until the number is checked', () => {
  for (const n of [8, 9]) {
    const hidden = chartModel(CHARTS[n], { measure: 'rate', type: 'bar' });
    assert.equal(hidden.hidden, true);
    assert.equal(hidden.focus, null);
    assert.doesNotMatch(hidden.summary, /\d/);
    assert.ok(hidden.points.every(point => point.text === '' && point.value === null));
    assert.doesNotMatch(hidden.summary, /level|higher/);
    assert.equal(chartModel(CHARTS[n], { measure: 'rate', type: 'bar' }, true).focus, CHARTS[n].focus);
  }
});

test('day 15 keeps its figure back, and names and money read one way', () => {
  const day = at(15);
  assert.doesNotMatch(JSON.stringify([day.brief.paragraphs, day.message.choices.map(c => c.label), day.work.opening, day.work.question]), /2\.4/);
  assert.match(day.brief.paragraphs.join(' '), /₹5,00,000/);
  const all = JSON.stringify(days.map(item => item.brief));
  assert.doesNotMatch(all, /Team lead|Analytics Lead|500,000/);
});
