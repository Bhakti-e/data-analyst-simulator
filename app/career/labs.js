// The four days answered with one SQL query: tables, a changed copy, hints and the likely mistakes. Pure.
// Answers and tolerances stay in career-cases.json. Rows are invented training data built to lead to them.
import { keywordHint } from '../judging.js';

const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const two = n => String(n).padStart(2, '0');

/* ---------- Day 5: the shipped join output, one row per order and ticket ---------- */

const JOINED = [['O101', 'T1'], ['O101', 'T2'], ['O102', 'T3'], ['O103', null]];
const day5Tables = rows => [{
  name: 'case_source', about: 'Completed orders, left joined to support tickets.',
  columns: [['order_id', 'TEXT', 'A completed order'], ['ticket_id', 'TEXT', 'A support ticket on that order. Empty when it has none.']],
  rows
}];

/* ---------- Day 6: refund events with hand-typed order IDs, and the order list ---------- */

const orderId = i => 'ORD-' + (1001 + i);
function day6Tables({ unmatched = [], ambiguous = 0, clean = 0 } = {}) {
  // 199 orders. Two IDs are listed twice, so events pointing at them cannot be placed.
  const orders = many(197, i => [orderId(i), 300 + (i * 70) % 900]);
  orders.push([orderId(40), 1250], [orderId(90), 480]);
  const noisy = [' ord-1188', 'ord-1189 ', ' Ord-1190 ', ' ORD-1191', 'ORD-1192 ', ' ORD-1193 ', 'ord-1194', 'Ord-1195', 'ord-1196'];
  const free = many(197, i => i).filter(i => i !== 40 && i !== 90);
  const ids = [
    ...free.slice(0, 186).map(orderId),
    ...noisy,
    'ORD-9901', ' ord-9902', 'ORD-10O7',
    orderId(40), orderId(90),
    ...unmatched,
    ...many(ambiguous, () => orderId(40)),
    ...free.slice(0, clean).map(orderId)
  ];
  // Spread the awkward ones through the list, the same way every time.
  const mixed = ids.map((id, i) => [(i * 83) % ids.length, id]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
  return [
    {
      name: 'refund_events', about: 'One row for each refund event.',
      columns: [['event_id', 'TEXT', 'The refund event'], ['order_id', 'TEXT', 'Order ID as typed at the counter']],
      rows: mixed.map((id, i) => ['EV-' + (501 + i), id])
    },
    {
      name: 'orders', about: 'The order list from the order system.',
      columns: [['order_id', 'TEXT', 'Order ID as the order system writes it: upper case, no spaces'], ['amount', 'INTEGER', 'Order value in rupees']],
      rows: orders
    }
  ];
}

/* ---------- Day 12: Finance's records and the processed extract ---------- */

function day12Tables({ total, pending, unseen = [] }) {
  const settledTotal = total - [...pending, ...unseen].reduce((a, b) => a + b, 0);
  const settled = many(37, i => 200 + ((i * 7) % 12) * 10);
  settled.push(settledTotal - settled.reduce((a, b) => a + b, 0));
  const extract = settled.map(amount => [amount, 'settled']);
  pending.forEach((amount, i) => extract.splice(11 + i * 17, 0, [amount, 'pending']));
  const processed = extract.map(([amount, status], i) => ['FR-' + (3001 + i), amount, status]);
  const finance = [...processed.map(([id, amount]) => [id, amount]), ...unseen.map((amount, i) => ['FR-' + (3900 + i), amount])];
  return [
    { name: 'finance', about: 'The records behind Finance’s control total.', columns: [['record_id', 'TEXT', 'Refund record'], ['amount', 'INTEGER', 'Rupees']], rows: finance },
    {
      name: 'processed', about: 'Your processed extract, same date cutoff.',
      columns: [['record_id', 'TEXT', 'Refund record'], ['amount', 'INTEGER', 'Rupees'], ['status', 'TEXT', 'settled or pending. Your total counts settled rows only.']],
      rows: processed
    }
  ];
}

/* ---------- Day 18: request and settlement times ---------- */

const stamp = minutes => {
  const at = new Date(Date.UTC(2026, 2, 1) + minutes * 60000);
  return at.toISOString().slice(0, 10) + ' ' + two(at.getUTCHours()) + ':' + two(at.getUTCMinutes());
};
// Hours and minutes from request to settlement. Nothing sits within half an hour of the 48 hour line.
const WITHIN = [2 * 60 + 10, 7 * 60, 19 * 60 + 40, 26 * 60 + 5, 31 * 60, 44 * 60 + 50, 47 * 60 + 20];
const OVER = [49 * 60, 52 * 60 + 30, 61 * 60, 73 * 60 + 15, 96 * 60, 120 * 60 + 45];
function day18Tables(within, over, missing) {
  const kinds = [...many(over, () => 'over'), ...many(within, () => 'within'), ...many(missing, () => 'missing')];
  const step = 37; // coprime with 80 and 57, so this is a shuffle that never changes
  const rows = kinds.map((_, i) => kinds[(i * step) % kinds.length]).map((kind, i) => {
    const asked = i * 500 + 540 + (i % 7) * 13;
    const took = kind === 'over' ? OVER[i % OVER.length] : WITHIN[i % WITHIN.length];
    return ['ORD-' + (5001 + i), stamp(asked), kind === 'missing' ? null : stamp(asked + took)];
  });
  return [{
    name: 'refunds', about: 'One row for each refunded order this month.',
    columns: [['order_id', 'TEXT', 'Refunded order'], ['requested_at', 'TEXT', 'When the refund was asked for, YYYY-MM-DD HH:MM'], ['settled_at', 'TEXT', 'When the money went back. NULL when it was not recorded.']],
    rows
  }];
}

/* ---------- The four days ---------- */

const about = (value, target, slack = 0.005) => Math.abs(value - target) <= slack;
const pick = (value, list) => list.find(([targets]) => [targets].flat().some(target => about(value, target)))?.[1] ?? null;

export const LABS = Object.freeze({
  5: {
    tables: day5Tables(JOINED),
    changed: day5Tables([...JOINED, ['O104', null], ['O102', 'T4'], ['O102', 'T5']]),
    reference: 'SELECT COUNT(DISTINCT order_id) FROM case_source;',
    starter: '-- How many completed orders, each counted once?\n-- Look first: SELECT * FROM case_source;\n',
    explore: 'These are the joined rows. When you are ready, return one number.',
    diagnose: value => pick(value, [
      [4, 'That counts the rows the join produced, not the orders. An order with two tickets appears twice.'],
      [2, 'That leaves an order out. Check what happens to an order with no ticket.'],
      [1, 'That looks like one slice of the orders. The count is for every completed order.']
    ]),
    lucky: [/count\s*\(\s*(?:distinct\s+)?ticket_id/i, 'That counts tickets. It happens to agree today, but the question is about orders.'],
    hints: [
      { name: 'Nudge', text: 'Read the rows. What does one row stand for here, and what did you want to count?' },
      { name: 'Method', text: 'COUNT counts rows. DISTINCT lists or counts different values once each.', code: '-- A log with one row per visit.\nSELECT COUNT(*) FROM gym_visits;          -- visits\nSELECT DISTINCT member_id FROM gym_visits; -- members' },
      { name: 'Worked example', text: 'A class list joined to homework has one row for every piece of homework, and one row for a pupil with none. This first step shows how many rows each pupil takes up.', code: 'SELECT pupil_id, COUNT(*) AS rows_each\nFROM class_homework\nGROUP BY pupil_id;', after: 'Next step: get one number that counts each pupil once. Which column in your rows plays the part of pupil_id?' }
    ]
  },
  6: {
    tables: day6Tables(),
    // More clean events, one more ambiguous one and a bad ID that appears twice.
    changed: day6Tables({ unmatched: ['ORD-9910', 'ORD-9911', 'ORD-9912', 'ORD-9910'], ambiguous: 1, clean: 5 }),
    reference: 'SELECT COUNT(*) FROM refund_events AS e\nWHERE (SELECT COUNT(*) FROM orders AS o WHERE o.order_id = UPPER(TRIM(e.order_id))) <> 1;',
    starter: '-- How many refund events need review?\n-- An event is safe only if its ID points to exactly one order.\n',
    explore: 'When you are ready, return one number: the events needing review.',
    diagnose: value => pick(value, [
      [[12, 14], 'That counts every ID that does not match character for character. Some differ only by stray spaces or letter case.'],
      [[9, 11], 'The IDs are only partly tidied. There is more than one kind of noise in them.'],
      [3, 'That only finds IDs with no order at all. Look for an ID that points to more than one order.'],
      [[199, 197, 195, 186, 188], 'That counts events that found a match. The question is how many still need a person to look.'],
      [200, 'That is every event. Only the ones without a single clear order need review.']
    ]),
    hints: [
      { name: 'Nudge', text: 'Look at a few order_id values in both tables. What has to be true before you trust a match, and can an ID fail it in more than one way?' },
      { name: 'Method', text: 'TRIM removes spaces at both ends and UPPER changes case. A small query inside WHERE can count how many orders each event finds.', code: "SELECT UPPER(TRIM('  ab-7 '));  -- AB-7" },
      { name: 'Worked example', text: 'Library scans with messy card numbers. This first step shows how many members each scan finds.', code: 'SELECT s.card,\n  (SELECT COUNT(*) FROM members AS m\n   WHERE m.card = UPPER(TRIM(s.card))) AS matches\nFROM scans AS s;', after: 'Next step: decide which match counts you would trust, then get one number for all the others.' }
    ]
  },
  12: {
    tables: day12Tables({ total: 10000, pending: [40, 30] }),
    changed: day12Tables({ total: 10200, pending: [45, 18], unseen: [200] }),
    reference: "SELECT (SELECT SUM(amount) FROM finance)\n     - (SELECT SUM(amount) FROM processed WHERE status = 'settled');",
    starter: '-- Finance total minus your processed total, as one number.\n-- Look first: SELECT * FROM processed;\n',
    explore: 'When you are ready, return one number: the gap.',
    diagnose: value => pick(value, [
      [0, 'That counts every row in your extract, pending ones too, so nothing seems missing. Which rows does your total really include?'],
      [-70, 'The size is there but the sign is turned round. It is Finance less yours.'],
      [10000, 'That is Finance’s total on its own. The question is the difference between the two.'],
      [[9930, 19930], 'That is a total, not a difference. The question is how far yours sits below Finance’s.']
    ]),
    lucky: [/status\s*(?:=|<>|!=)\s*'pending'/i, 'Adding up the pending rows agrees today, but a record missing altogether would slip past. Take one total from the other.'],
    hints: [
      { name: 'Nudge', text: 'Two totals, one difference. Which rows of your extract belong in your total?' },
      { name: 'Method', text: 'Each total can be its own small query in brackets, and one SELECT can work with both. WHERE picks rows by status.', code: 'SELECT (SELECT 10) - (SELECT 4);  -- 6' },
      { name: 'Worked example', text: 'A shop compares its till with the bank. This first step is one filtered total: the card payments the bank has cleared.', code: "SELECT SUM(amount) FROM bank\nWHERE state = 'cleared';", after: 'Next step: the other total, and the difference in one result. What is your table’s word for cleared?' }
    ]
  },
  18: {
    tables: day18Tables(55, 20, 5),
    changed: day18Tables(36, 12, 9),
    reference: 'SELECT 100.0 * SUM((julianday(settled_at) - julianday(requested_at)) * 24 > 48)\n     / COUNT(settled_at)\nFROM refunds;',
    starter: '-- Share of completed refunds that took more than 48 hours, as a percentage.\n-- Keep at least two decimals. Look first: SELECT * FROM refunds LIMIT 10;\n',
    explore: 'When you are ready, return one number: the percentage.',
    diagnose: value => pick(value, [
      [25, 'That divides by all 80 refunded orders. Some have no settled time, so nobody knows how long they took.'],
      [[31.25, 33.3333], 'That counts a missing settled time as a missed target. It is unknown, not late.'],
      [[0.2667, 0.25], 'That is the share as a fraction. The request is for a percentage.'],
      [[0, 26], 'Whole-number division threw the decimals away. Start with 100.0, not 100.'],
      [[26.7, 27], 'Very close. Leave at least two decimal places in the result.'],
      [20, 'That is how many took too long. The question is what share of the completed ones that is.'],
      [[73.3333, 68.75], 'That is the share that met the target, or close to it. The question is about the ones that missed.']
    ]),
    hints: [
      { name: 'Nudge', text: 'Before dividing, decide which refunds you can say anything about at all.' },
      { name: 'Method', text: 'julianday turns a timestamp into days, so a difference times 24 is hours. COUNT of a column skips NULL, and SUM of a true or false test counts the true ones.', code: "SELECT (julianday('2026-01-02 12:00')\n      - julianday('2026-01-01 00:00')) * 24;  -- 36" },
      { name: 'Worked example', text: 'Share of delivered parcels that took more than 3 days. This first step only checks who can be judged at all.', code: 'SELECT COUNT(*) AS parcels,\n       COUNT(delivered) AS with_a_date\nFROM parcels;', after: 'Next step: which of the two goes underneath? Then count the slow ones and make it a percentage. Your limit is in hours.' }
    ]
  }
});

/* ---------- Judging ---------- */

export const NOT_KEPT = 'That matches today’s data, but your query gets it wrong when the data changes. Work it out from the tables, without typed-in numbers.';
export const UNMATCHED = 'Not what the data gives yet. Check which rows belong before you count or add them.';
export const ONE_STATEMENT = 'Only your last statement is shown. Put it all in one SELECT.';

const single = rows => rows?.length === 1 && rows[0].length === 1 && typeof rows[0][0] === 'number' ? rows[0][0] : null;

/* Turns the worker's reply into the record that is shown and saved. measure carries the shipped answer. */
export function judgeSql(lab, measure, sql, reply) {
  const base = { sql, mode: 'sql', pass: false, columns: [], rows: [], total: 0, truncated: false, value: null, error: '', log: '' };
  if (reply.error !== undefined) {
    return { ...base, kind: 'error', headline: 'The query did not run', hint: keywordHint(reply.error, sql) ?? reply.hint, error: String(reply.error).slice(-600) };
  }
  const result = { ...base, columns: reply.columns.map(String), rows: reply.rows.slice(0, 20), total: reply.rows.length, truncated: !!reply.truncated };
  const fail = hint => ({ ...result, kind: 'fail', headline: 'Not yet', hint });
  if (reply.statements > 1) return { ...result, kind: 'explore', headline: 'One result at a time', hint: ONE_STATEMENT };
  if (reply.rows.length !== 1 || reply.columns.length !== 1) {
    const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
    return { ...result, kind: 'explore', headline: (result.truncated ? 'More than ' : '') + count(result.total, 'row') + ', ' + count(result.columns.length, 'column'), hint: lab.explore };
  }
  const value = single(reply.rows);
  if (value === null) return fail('The query returned no number. Check the values your filters look for, including their case.');
  const right = (got, want) => got !== null && Math.abs(got - want) <= (measure.tolerance || 1e-9);
  if (!right(value, measure.answer)) return fail(lab.diagnose(value) ?? UNMATCHED);
  if (!right(single(reply.changedRows), lab.changedAnswer)) {
    return fail(lab.lucky?.[0].test(sql) ? lab.lucky[1] : NOT_KEPT);
  }
  return { ...result, kind: 'pass', pass: true, value, headline: 'Checked against the data', hint: 'Your query also held up on a changed copy of the tables.' };
}

// The answers on the changed copies, matching the shipped changed-data checks.
for (const [n, answer] of [[5, 4], [6, 10], [12, 263], [18, 25]]) LABS[n].changedAnswer = answer;
