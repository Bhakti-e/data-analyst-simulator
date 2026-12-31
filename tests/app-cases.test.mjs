import test from 'node:test';
import assert from 'node:assert/strict';
import { loadReview, read } from './helpers-ledger.mjs';
import { makeDays } from '../app/modules/days.js';
import { SHEET_DAYS, numberRight, readNumber, rupeeText } from '../app/modules/caseday.js';
import { missFor } from '../app/career/misses.js';
import { LABS } from '../app/career/labs.js';
import { CONTENT } from '../app/career/content.js';
import { evaluate, show, parseCsv, WHY } from '../app/sheet.js';
import { sortRows } from '../app/tasks/case.js';
import * as store from '../app/store.js';

const shipped = loadReview().window;
const cases = JSON.parse(read('career-cases.json'));
const days = makeDays(shipped.AvighnaAuditReview, shipped.AvighnaNoteReview, cases);
const career = days.filter(day => day.n >= 4 && day.n <= 20);
const CODE_DAYS = [5, 6, 12, 18];
const queried = day => ({ type: 'ran', run: { sql: LABS[day.n].reference, kind: 'pass', pass: true, headline: '', hint: '', error: '', total: 1, truncated: false, value: day.work.measure.answer, columns: ['v'], rows: [[day.work.measure.answer]] } });
const job = day => cases.find(item => item.day === day.n);
const plain = value => JSON.parse(JSON.stringify(value));
const act = (day, state, ...actions) => actions.reduce((s, a) => day.reduce(s, a), state);

test('all seventeen career days are built from the shipped cases', () => {
  assert.deepEqual(career.map(day => day.n), Array.from({ length: 17 }, (_, i) => i + 4));
  assert.deepEqual(career.filter(day => day.work.measure).map(day => day.n), [4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17, 18]);
  assert.deepEqual(career.filter(day => day.code).map(day => day.n), CODE_DAYS);
  assert.deepEqual(career.filter(day => day.work.chart).map(day => day.n), [8, 9]);
  assert.deepEqual(career.filter(day => day.work.sheet).map(day => day.n), [...SHEET_DAYS]);
  for (const day of career) {
    const source = job(day);
    assert.deepEqual(day.work.measure, source.measure ?? null);
    assert.equal(day.message.model({}), rupeeText(source.rubric.model));
    for (const choice of day.message.choices) {
      assert.equal(choice.correct, source.options[choice.index].correct, 'day ' + day.n + ': the right answer is the shipped one');
      assert.equal(choice.consequence, rupeeText(source.options[choice.index].feedback));
    }
    if (day.work.table) for (const [name, , meaning] of day.brief.columns) assert.ok(meaning, day.n + ' ' + name);
  }
});

test('the right option is rarely the longest, and moves around', () => {
  const sets = days.map(day => day.message.choices).filter(choices => choices?.length);
  const longest = sets.filter(choices => {
    const right = choices.find(choice => choice.correct).label.length;
    return choices.every(choice => choice.label.length <= right);
  });
  assert.ok(longest.length <= sets.length / 3, longest.length + ' of ' + sets.length);
  const places = sets.map(choices => choices.findIndex(choice => choice.correct));
  for (const place of [0, 1, 2]) assert.ok(places.filter(at => at === place).length >= 3, 'position ' + place);
  for (const choices of sets) {
    const lengths = choices.map(choice => choice.label.length);
    assert.ok(Math.max(...lengths) / Math.min(...lengths) <= 1.8, choices.map(choice => choice.label).join(' | '));
  }
});

test('numbers are read and compared exactly as shipped', () => {
  const rate = cases.find(item => item.day === 4).measure;
  for (const typed of ['7.5', ' 7.50 %', '7.51']) assert.equal(numberRight(rate, typed), true, typed);
  for (const typed of ['0.075', '7.52', '', 'seven', '7.5e0']) assert.equal(numberRight(rate, typed), false, typed);
  assert.equal(readNumber('₹1,234'), 1234);
});

const NOTES = Object.fromEntries(cases.map(item => [item.day, item.rubric.model]));
function walk(day) {
  const right = day.message.choices.find(choice => choice.correct).id;
  const wrong = day.message.choices.find(choice => !choice.correct).id;
  const out = { fresh: day.initial() };
  out.brief = act(day, out.fresh, { type: 'start' });
  out.work = act(day, out.brief, { type: 'beginWork' });
  let ready = out.work;
  if (day.code) ready = out.passed = act(day, out.work, queried(day));
  else if (day.work.measure) {
    if (day.work.chart) ready = out.charted = act(day, out.work, { type: 'chart', key: 'measure', value: 'rate' }, { type: 'chart', key: 'type', value: 'bar' });
    out.missed = act(day, ready, { type: 'measure', value: '999999' }, { type: 'check' });
    assert.equal(out.missed.verified, null);
    assert.equal(out.missed.numberNote, missFor(day.n, 999999));
    assert.equal(day.reachable(out.missed, 'send'), false, 'a wrong number does not open Send');
    assert.equal(day.primary(out.missed, 'work').id, 'checkNumber');
    ready = out.passed = act(day, out.missed, { type: 'measure', value: String(day.work.measure.answer) }, { type: 'check' });
    assert.ok(ready.verified);
  }
  out.send = act(day, ready, { type: 'go', view: 'send' }, { type: 'choose', choice: wrong });
  assert.equal(act(day, out.send, { type: 'submit' }), out.send, 'an empty note is not sent');
  assert.deepEqual(day.message.missing(out.send).map(item => item.field), ['message']);
  assert.deepEqual(day.message.missing(ready).map(item => item.field), ['choice', 'message']);
  out.revise = act(day, out.send, { type: 'message', text: NOTES[day.n] }, { type: 'submit' });
  assert.equal(out.revise.status, 'revise');
  assert.equal(day.thread(out.revise).messages.at(-1).paragraphs[0], job(day).options.find((o, i) => 'o' + i === wrong).feedback);
  out.review = act(day, out.revise, { type: 'revise' }, { type: 'choose', choice: right }, { type: 'submit' });
  assert.equal(out.review.status, 'review');
  assert.equal(out.review.firstNote, NOTES[day.n].trim());
  assert.equal(act(day, out.review, { type: 'finish' }), out.review, 'the matching tick is needed');
  out.ticked = act(day, out.review, { type: 'tick', label: job(day).rubric.criteria[0][0], on: true }, { type: 'matches', on: true });
  out.approved = act(day, out.ticked, { type: 'finish', at: '2026-12-30T10:00:00.000Z' });
  out.wrap = act(day, out.approved, { type: 'wrap' });
  return out;
}

test('every career day runs from brief to wrap-up, past a wrong number, a wrong pick and an empty note', () => {
  for (const day of career) {
    const s = walk(day);
    assert.equal(s.approved.status, 'approved', 'day ' + day.n);
    assert.equal(s.wrap.view, 'wrap');
    assert.deepEqual(day.message.warnings(s.review), [], 'the model note draws no caution on day ' + day.n);
    assert.equal(s.approved.reviewVersion, 3);
    assert.equal(s.approved.at, '2026-12-30T10:00:00.000Z');
    assert.equal(s.approved.attempts, day.work.measure && !day.code ? 4 : 2);
    assert.equal(s.approved.ticked.length, 1);
    assert.match(day.exportLines(s.approved).join('\n'), /Self-reviewed, not graded/);
    assert.equal(act(day, s.approved, { type: 'message', text: 'changed' }), s.approved);
    assert.equal(day.thread(s.approved).messages.at(-1).outcome.length, CONTENT[day.n].outcome.length);
    for (const [name, state] of Object.entries(s)) assert.deepEqual(plain(day.restore(plain(state))), plain(state), 'day ' + day.n + ' ' + name + ' survives a reload');
  }
});

test('a damaged save never counts as a checked number or a sent note', () => {
  const day = days.find(item => item.n === 4);
  const odd = day.restore({ v: 1, view: 'wrap', status: 'approved', workStarted: true, started: true, verified: { value: '99' }, mail: [{ from: 'them', choice: 'o1' }], cells: { A9: '=1', zz: 'x', B1: 7 }, attempts: -4 });
  assert.equal(odd.verified, null);
  assert.equal(odd.status, 'draft');
  assert.equal(odd.view, 'brief');
  assert.deepEqual(odd.cells, { A9: '=1' });
  assert.equal(odd.attempts, 0);
  for (const raw of [null, 7, 'x', { v: 9 }, {}]) assert.deepEqual(plain(day.restore(raw)), plain(day.initial()));
});

function sheetFor(n) {
  const { head, rows } = parseCsv(cases.find(item => item.day === n).csv);
  const cells = {};
  [head, ...rows].forEach((row, r) => row.forEach((value, c) => { cells[String.fromCharCode(65 + c) + (r + 1)] = value; }));
  return { cells, size: { cols: head.length + 1, rows: rows.length + 4 } };
}
// Row 9 is always a free cell below the data.
const calc = (n, formula) => { const { cells, size } = sheetFor(n); return show('A9', { ...cells, A9: formula }, { ...size, rows: 9 }); };

test('the sheet works each sheet day out from its own cells', () => {
  assert.equal(calc(4, '=C2/B2*100').text, '7.5');
  assert.equal(calc(7, '=SUM(B2:B6)').text, '180');
  assert.equal(calc(7, '=COUNT(B2:B6)').text, '3');
  assert.equal(calc(7, '=COUNTIF(B2:B6,"")').text, '2');
  assert.equal(calc(7, '=AVERAGE(B2:B6)').text, '60');
  assert.equal(calc(11, '=20*B2/SUM(B2:B3)').text, '12');
  assert.equal(calc(11, '=SUMIF(A2:A3,"Online",B2:B3)').text, '120');
  assert.equal(calc(11, '=COUNTIF(B2:B3,">100")').text, '1');
  assert.equal(calc(16, '=ROUND(1,2)').text, '#NAME?');
  assert.equal(calc(16, '=C2/B2*100').text, '0.55');
  assert.equal(calc(16, '=(C2 + 1) * -2 + 10%').text, '-23.9');
});

test('sheet errors are named and explained, and nothing is run as code', () => {
  for (const [formula, code] of [['=B2/C9', '#DIV/0!'], ['=A2+1', '#VALUE!'], ['=Z1', '#REF!'], ['=MEDIAN(B2)', '#NAME?'], ['=SUM(B2', '#FORMULA!'], ['=alert(1)', '#NAME?'], ['=1;2', '#FORMULA!'], ['=A9', '#CYCLE!']]) {
    const result = calc(4, formula);
    assert.equal(result.text, code, formula);
    assert.equal(result.error, WHY[code]);
  }
  assert.equal(evaluate('A1', { A1: 'plain' }, { cols: 1, rows: 1 }), 'plain');
  assert.doesNotMatch(read('app/sheet.js'), /\beval\(|new Function/);
});

test('formulas that lean on each other are worked out once', () => {
  const cells = { A1: '1' };
  for (let r = 2; r <= 60; r++) cells['A' + r] = '=A' + (r - 1) + '+A' + (r - 1);
  const started = Date.now();
  assert.equal(show('A60', cells, { cols: 1, rows: 60 }).text, String(2 ** 59));
  assert.ok(Date.now() - started < 1000);
});

test('sorting keeps rows whole and orders numbers as numbers', () => {
  const rows = [['b', '100'], ['a', '9'], ['c', '']];
  assert.deepEqual(sortRows(rows, 1, 1).map(row => row[0]), ['c', 'a', 'b']);
  assert.deepEqual(sortRows(rows, 0, -1).map(row => row[0]), ['c', 'b', 'a']);
  assert.equal(sortRows(rows, null, 1), rows);
});

test('day 4 is a one-store pilot, and no shipped answer changed', () => {
  const day = days.find(item => item.n === 4);
  assert.match(day.brief.paragraphs.join(' '), /one store/i);
  assert.equal(day.work.measure.answer, 7.5);
});

test('the whole month walks forward, and saved work for an unbuilt day is not thrown away', () => {
  const data = store.fresh(days);
  data.imported = { days: [1, 2, 3], final: false, unread: [] };
  assert.equal(store.homeAction(days, data).id, 'day4');
  data.modules.day4 = walk(days.find(item => item.n === 4)).approved;
  assert.equal(store.homeAction(days, data).id, 'day5');
  assert.deepEqual(store.wrapAction(days, data, days.findIndex(day => day.n === 4)), { id: 'nextDay', label: 'Start day 5', day: 'day5' });
  const three = days.slice(0, 3);
  assert.deepEqual(plain(store.restore(plain(data), three).modules.day4), plain(data.modules.day4));
});

test('nothing a learner typed is put into the page as markup, and copy stays plain', () => {
  for (const name of ['career/content.js', 'modules/caseday.js', 'tasks/case.js', 'timeline.js', 'judging.js', 'wording.js', 'sheet.js']) {
    const source = read('app/' + name);
    assert.doesNotMatch(source, /innerHTML|\u2014/, name);
  }
  assert.doesNotMatch(JSON.stringify(CONTENT), /![^=]/);
});
