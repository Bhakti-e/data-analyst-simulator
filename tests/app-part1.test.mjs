import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { read, run, loadReview } from './helpers-ledger.mjs';
import * as day1 from '../app/modules/day1.js';
import { makeDays } from '../app/modules/days.js';
import * as store from '../app/store.js';
import { nameSource } from '../app/tasks/code.js';
import { risky, keywordHint, hasFixedNumber, TRIPLE_NOTE, MOVED_NOTE, FIXED_NOTE } from '../app/judging.js';
import { previewReview } from '../app/wording.js';

const initSqlJs = createRequire(import.meta.url)('../sql-asm.js');
const shippedReview = loadReview().window.AvighnaAuditReview;
const review = previewReview(shippedReview);
const [one, two] = makeDays(shippedReview);
const plain = value => JSON.parse(JSON.stringify(value));

async function judged(day, sql) {
  let reply, context;
  context = run('', {
    initSqlJs, Uint8Array,
    postMessage: value => { reply = value; },
    importScripts: (...names) => { for (const name of names) if (!name.includes('sql-asm')) run(read(name.replace('../../', '')), context); }
  });
  context.self = context;
  run(read('app/runners/sql-worker.js'), context);
  await context.onmessage({ data: { id: 1, sql, ...plain(day.code.request()) } });
  return day.code.judge(sql, 'sql', plain(reply));
}

const VERIFIED = { verified: { value: 3 }, choice: 'check' };
const CONTRADICTIONS = [
  'No need to check anything, just go ahead with the report as normal. 3 rows.',
  'Wipe those rows out, all 3 of them, from the ledger.',
  'There are 3 extra rows but we should ship the report today.',
  'Found 3 extra rows. Please tell nobody about this for now.',
  'Erase them and release the report, there were 3 extra rows.'
];

test('emails that contradict the choice are cautioned and never finish without the tick', () => {
  for (const message of CONTRADICTIONS) {
    assert.equal(day1.warnings({ ...VERIFIED, message }, review).length, 1, message);
    const state = { ...one.initial(), ...VERIFIED, message, status: 'review' };
    assert.equal(one.reduce(state, { type: 'finish' }), state, message);
    assert.equal(one.reduce({ ...state, matches: true }, { type: 'finish' }).status, 'approved');
  }
  for (const calm of [review.model(3), 'Do not release the report until finance has checked the 3 rows.', 'Please do not wipe or erase anything before the check.']) {
    assert.equal(risky(calm), false, calm);
  }
});

test('a missing choice, count or words are named before anything is sent', () => {
  const state = { ...VERIFIED, message: '', choice: '' };
  assert.deepEqual(day1.missing(state, review).map(item => item.field), ['choice', 'message']);
  assert.match(day1.missing({ ...VERIFIED, message: 'three rows' }, review)[0].text, /at least 8 words/);
  assert.match(day1.missing({ ...VERIFIED, message: 'there are some extra rows in the sales ledger today' }, review)[0].text, /number of extra rows/);
  assert.deepEqual(day1.missing({ ...VERIFIED, message: 'there are 3 extra rows in the sales ledger today' }, review), []);
  assert.deepEqual(two.message.missing({ choice: '' }).map(item => item.field), ['choice']);
});

test('completion offers the table and columns ahead of keywords', () => {
  for (const [day, mode, first] of [[one, 'sql', 'orders'], [two, 'python', 'df'], [two, 'sql', 'orders']]) {
    const reply = nameSource(day.code.names(mode))({ matchBefore: () => ({ from: 5 }), pos: 8 });
    assert.equal(reply.from, 5);
    assert.equal(reply.options[0].label, first);
    assert.ok(reply.options.every(option => option.boost >= 90));
    assert.ok(reply.options.some(option => option.label === 'order_id'));
  }
});

test('two statements, both counts and a repeated-order list each get their own next step', async () => {
  const twice = await judged(one, 'SELECT COUNT(*) FROM orders; SELECT COUNT(DISTINCT order_id) FROM orders');
  assert.equal(twice.hint, 'Only your last statement is shown. Put both counts in one SELECT.');
  const both = await judged(one, 'SELECT COUNT(*), COUNT(DISTINCT order_id) FROM orders');
  assert.equal(both.hint, 'You have both counts. How do you get from them to the extra rows?');
  for (const sql of ['SELECT order_id FROM orders GROUP BY order_id HAVING COUNT(*) > 1', 'SELECT order_id, COUNT(*) FROM orders GROUP BY order_id HAVING COUNT(*) > 1']) {
    assert.equal((await judged(one, sql)).hint, 'These are the repeated orders. Now count their extra copies.', sql);
  }
  assert.match((await judged(two, 'SELECT 1; SELECT SUM(amount) FROM orders')).hint, /Only your last statement/);
});

test('a right-today query without a typed number is not told off for fixed numbers', async () => {
  const join = await judged(one, 'SELECT COUNT(*) FROM orders a JOIN orders b ON a.order_id = b.order_id AND a.rowid < b.rowid');
  assert.deepEqual(plain(join.rows), [[3]]);
  assert.equal(join.hint, TRIPLE_NOTE);
  assert.equal((await judged(one, 'SELECT COUNT(*) - MAX(order_id) FROM orders')).hint, MOVED_NOTE);
  assert.equal((await judged(one, 'SELECT 3')).hint, FIXED_NOTE);
  assert.equal(hasFixedNumber('SELECT SUM(amount) FROM orders WHERE refunded = 1 -- 48 rows'), false);
});

test('a misspelled keyword is named', async () => {
  assert.match((await judged(one, 'SELEC COUNT(*) FROM orders')).hint, /Did you mean SELECT\?/);
  assert.match((await judged(one, 'SELECT COUNT(*) FORM orders')).hint, /Did you mean FROM\?/);
  assert.equal(keywordHint('no such column: x', 'SELEC x'), null);
});

test('hint 2 explains its words with another table instead of sending the learner away', () => {
  for (const hints of [one.code.hints('sql'), two.code.hints('sql'), two.code.hints('python')]) {
    assert.doesNotMatch(hints[1].text, /look up/i);
    assert.match(hints[1].code, /library_loans|loans\./);
    assert.doesNotMatch(hints[1].code, /\borders\b|\bdf\b|order_id/);
  }
});

test('unsaved work can be copied out of a paused tab', () => {
  const data = store.fresh([one, two]);
  data.modules.day1 = { ...one.initial(), started: true, query: 'SELECT 1', message: 'half an email' };
  const text = store.workText([one, two], data);
  assert.match(text, /SELECT 1[\s\S]*half an email/);
  assert.doesNotMatch(text, /Day 2/);
});
