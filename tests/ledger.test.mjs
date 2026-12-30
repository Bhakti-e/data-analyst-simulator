import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLedger } from './helpers-ledger.mjs';

const { Kn, Dc, Nc, rn } = loadLedger();
const before = Kn(false), after = Kn(true);
const lossByCategory = { Electronics: 17600, Home: 1750, Books: 360 };
const totalAfter = 10710;

// The answer a learner gets by summing every row, repeated ones included.
const rawByCategory = rows => rows.reduce((totals, row) => {
  totals[row.category] = (totals[row.category] || 0) + row.amount * row.refunded;
  return totals;
}, {});

test('both ledgers hold 3 extra rows', () => {
  assert.equal(rn.length, 3);
  for (const rows of [before, after]) {
    assert.equal(rows.length, 51);
    assert.equal(new Set(rows.map(row => row.order_id)).size, 48);
    assert.equal(Dc(0, rows), 3);
  }
});

test('repeated rows are identical and refunded, one per category', () => {
  for (const rows of [before, after]) {
    const extra = rows.slice(48);
    assert.equal(new Set(extra.map(row => row.category)).size, 3);
    for (const row of extra) {
      assert.equal(row.refunded, 1, 'order ' + row.order_id + ' must be refunded');
      assert.deepEqual({ ...row }, { ...rows[row.order_id - 1] });
    }
  }
});

test('correct answers pass', () => {
  assert.ok(Nc(3, Dc(0, before)));
  assert.ok(Nc({ ...lossByCategory }, Dc(1, before)));
  assert.ok(Nc(totalAfter, Dc(2, after)));
});

test('day 2 without deduplication fails in every category', () => {
  const expected = Dc(1, before), raw = rawByCategory(before);
  assert.equal(Nc(raw, expected), false);
  for (const category of Object.keys(lossByCategory)) {
    assert.notEqual(raw[category], expected[category], category);
    assert.equal(Nc({ ...expected, [category]: raw[category] }, expected), false, category);
  }
});

test('day 3 without deduplication fails, in total and in every category', () => {
  const raw = rawByCategory(after);
  assert.equal(Nc(Object.values(raw).reduce((a, b) => a + b, 0), Dc(2, after)), false);
  const unique = Dc(1, after);
  for (const category of Object.keys(lossByCategory)) {
    assert.ok(raw[category] > unique[category], category);
  }
});
