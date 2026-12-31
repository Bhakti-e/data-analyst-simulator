// Day 3 content and data: did refund loss fall in the new ledger?
import { buildLedger } from './day1.js';
import { makeDay, newLedger, changedCopy, lossByCategory, totalLoss, rupees, CATEGORIES } from './flow.js';

const ledger = newLedger();
const before = lossByCategory(buildLedger());
const after = lossByCategory(ledger);
const was = totalLoss(buildLedger());
const now = totalLoss(ledger);
const fall = was - now;

const hints = () => [
  { name: 'Nudge', text: 'A new ledger, from the same export. What happens to a money total if one refunded order is listed twice?' },
  { name: 'Method', text: 'First reduce the table to one row per order. Then add up money for refunded orders only.',
    code: '-- DISTINCT keeps each repeated row once, inside a query you can read from.\nSELECT * FROM (SELECT DISTINCT * FROM library_loans);\n\n-- SUM adds up one column.\nSELECT SUM(days) FROM library_loans;' },
  { name: 'Worked example', text: 'A box office table called ticket_sales lists one ticket twice. This is one part only: a total of the tickets that were collected.',
    code: 'SELECT SUM(price)\nFROM ticket_sales\nWHERE collected = 1;',
    after: 'Next step: take that total over each ticket once. What marks the rows your own total should count?' }
];

export const day3 = makeDay({
  n: 3,
  title: 'Verify the intervention',
  person: { name: 'Vikram', role: 'Senior analyst' },
  brief: [
    'Quality controls went into Electronics after your breakdown, and a new ledger has arrived.',
    'Total the refunded amount in the new ledger, counting each order once. In the last ledger it was ' + rupees(was) + '.',
    'Then tell me what Dev can honestly say about the change. Leave the source data as it is.'
  ],
  goal: 'Total the refund loss in the new ledger, counting each order once.',
  doneMeans: [
    'A query that returns the refund loss as one number',
    'Each order counted once, and still right if the ledger changes',
    'A claim Dev can take into the meeting',
    'The source ledger left as you found it'
  ],
  starters: { sql: '-- Return one number: refund loss, each order counted once.\n' },
  columnsWanted: 1,
  exploreHint: 'When you are ready, return one number.',
  ledger,
  changed: changedCopy(ledger),
  expected: totalLoss,
  hints,
  passHeadline: value => 'Verified: ' + rupees(value) + ' lost to refunds',
  passHint: 'Each order counts once. Your query also held up on a test copy with new and repeated orders.',
  tellLabel: 'Report the change',
  decideHeading: 'What can Dev honestly say?',
  legend: 'Pick the claim you would stand behind',
  chart: () => ({
    caption: 'Refund loss by category, last ledger and new ledger',
    format: rupees,
    groups: CATEGORIES.map(name => ({ name, bars: [{ series: 'Last', value: before[name], past: true }, { series: 'New', value: after[name] }] }))
  }),
  choices: [
    { id: 'solved', label: 'The controls cut refund losses, so we can close this work',
      consequence: 'One ledger after a change cannot show that the change caused the fall, or that it will last.' },
    { id: 'all', label: 'Every category improved, so roll the controls out everywhere',
      consequence: 'Only Electronics fell. Home and Books lost the same amount in both ledgers.' },
    { id: 'same', label: 'Nothing really changed, since the new ledger still has repeats',
      consequence: 'The repeats are an export fault. With each order counted once, the loss did fall.' },
    { id: 'watch', label: 'Electronics fell ' + rupees(fall) + '. Recheck before crediting controls', correct: true }
  ],
  approval: 'That is a claim I can defend. The controls stay, and we will compare the next ledger before calling it fixed.',
  outcomeRows: () => [['Refund loss', rupees(was), rupees(now)], ['Controls', '', 'Kept, under review'], ['Source ledger', '', 'Unchanged']],
  summary: value => ({ figure: rupees(value), label: 'refunded in the new ledger' }),
  wrapTitle: 'You checked whether the fix showed up',
  wrapLead: () => 'Refund loss is ' + rupees(now) + ' in the new ledger, down from ' + rupees(was) + '. The ' + rupees(fall) + ' fall is all in Electronics. Whether the controls caused it is still open.',
  practised: [
    'Repeating a measure the same way on new data.',
    'Comparing two periods, category by category.',
    'Saying what a change in a number does not prove.'
  ],
  outcomeLine: () => 'Measured a ' + rupees(fall) + ' fall and said what it does not prove yet.',
  resultText: value => rupees(value) + ' refund loss, against ' + rupees(was) + ' before',
  help: 'Read the brief, total the refund loss with SQL, then say what the change shows.'
});
