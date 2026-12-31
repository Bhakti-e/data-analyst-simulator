import test from 'node:test';
import assert from 'node:assert/strict';
import { loadReview, read } from './helpers-ledger.mjs';
import { makeDays } from '../app/modules/days.js';
import * as store from '../app/store.js';
import { TOTAL, WEEKS, SHIPPED_KEYS, readEarlier, bringOver, importNote, timeline } from '../app/timeline.js';

const shipped = loadReview().window;
const cases = JSON.parse(read('career-cases.json'));
const titles = Object.fromEntries(cases.map(job => [job.day, job.title]));
const days = makeDays(shipped.AvighnaAuditReview, shipped.AvighnaNoteReview, cases);
const memory = entries => {
  const box = new Map(Object.entries(entries));
  const writes = [];
  return { box, writes, get: () => ({ getItem: k => box.get(k) ?? null, setItem: (k, v) => { writes.push(k); box.set(k, v); }, removeItem: k => box.delete(k) }) };
};
const oldSave = () => ({
  [SHIPPED_KEYS.foundation]: JSON.stringify({ day: 3, records: [{ day: 0 }, { day: 1 }, { day: 2 }] }),
  [SHIPPED_KEYS.cases]: JSON.stringify({ selected: 7, records: { 4: { choice: 1, note: 'a' }, 5: { choice: 0 }, 6: { choice: 2 } }, drafts: { 7: { note: 'half' } } })
});
const rowsFor = data => {
  const action = store.homeAction(days, data);
  return timeline({ days, titles, data, isDone: store.isDone, next: days.find(day => day.id === action.id) });
};

test('21 items in week order, each in exactly one week', () => {
  assert.equal(TOTAL, 21);
  assert.deepEqual(WEEKS.flatMap(week => Array.from({ length: week.to - week.from + 1 }, (_, i) => week.from + i)), Array.from({ length: 21 }, (_, i) => i + 1));
});

test('an old save with days 1 to 3 and cases 4 to 6 shows 6 of 21 and continues at day 7', () => {
  const entries = oldSave();
  const storage = memory(entries);
  const { data } = store.load(storage.get, days);
  assert.equal(bringOver(storage.get, data), true);
  const rows = rowsFor(data);
  assert.equal(rows.filter(row => row.done).length, 6);
  assert.deepEqual(store.homeAction(days, data), { label: 'Continue', id: 'day7' });
  assert.equal(rows[6].state, 'current');
  assert.equal(rows[4].status, 'Done before');
  assert.match(importNote(data.imported), /days 1 to 6\. Your old save is unchanged\./);
  assert.equal(store.save(storage.get, data), true);
  for (const [key, value] of Object.entries(entries)) assert.equal(storage.box.get(key), value, key + ' is left as it was');
  assert.deepEqual([...new Set(storage.writes)], [store.KEY]);
  const again = store.load(storage.get, days).data;
  assert.deepEqual(again.imported.days, [1, 2, 3, 4, 5, 6]);
  storage.box.set(SHIPPED_KEYS.cases, JSON.stringify({ records: { 7: { choice: 1 } } }));
  assert.equal(bringOver(storage.get, again), false, 'the earlier save is read once');
});

test('a damaged old save is reported and does not stop the rest', () => {
  const storage = memory({ ...oldSave(), [SHIPPED_KEYS.cases]: '{not json', [SHIPPED_KEYS.final]: '7' });
  const imported = readEarlier(storage.get);
  assert.deepEqual(imported, { days: [1, 2, 3], final: false, unread: ['cases', 'final'] });
  assert.match(importNote(imported), /save for days 4 to 20 and the final project could not be read/);
  assert.match(importNote({ days: [], final: false, unread: ['foundation', 'cases', 'final'] }), /days 1 to 3, days 4 to 20 and the final project/);
  const odd = memory({ [SHIPPED_KEYS.foundation]: '{"day":"x","records":7}', [SHIPPED_KEYS.cases]: '{"records":{"4":null,"5":"yes"}}' });
  assert.deepEqual(readEarlier(odd.get), { days: [], final: false, unread: [] });
  assert.deepEqual(readEarlier(() => { throw new Error('blocked'); }).unread.length, 3);
});

test('days open in order, and ones that did not load say so without blocking', () => {
  const data = store.fresh(days);
  let rows = rowsFor(data);
  assert.equal(rows[0].status, 'Up next');
  assert.equal(rows[1].status, 'After day 1');
  assert.equal(rows[4].status, 'After day 4');
  const short = makeDays(shipped.AvighnaAuditReview, shipped.AvighnaNoteReview, []);
  const bare = timeline({ days: short, titles, data: store.fresh(short), isDone: store.isDone, next: short[0] });
  assert.equal(bare[4].status, 'Did not load');
  assert.ok(!bare.some(row => /not ready/i.test(row.status)));
  assert.equal(rows[4].title, titles[5]);
  data.imported = { days: [1, 2, 3, 4], final: true, unread: [] };
  rows = rowsFor(data);
  assert.equal(rows.find(row => row.n === 5).state, 'current');
  assert.equal(rows[20].status, 'Done before');
});
