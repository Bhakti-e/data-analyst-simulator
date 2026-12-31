// Day 2 content and data: refund loss by category.
import { buildLedger } from './day1.js';
import { makeDay, changedCopy, lossByCategory, totalLoss, rupees, CATEGORIES } from './flow.js';

const ledger = buildLedger();
const loss = lossByCategory(ledger);
const total = totalLoss(ledger);
const top = CATEGORIES.reduce((a, b) => loss[b] > loss[a] ? b : a);
const list = value => CATEGORIES.map(name => name + ' ' + rupees(value[name])).join(', ');

const hints = mode => [
  { name: 'Nudge', text: 'The export fault from day 1 is still in this ledger. What happens to a category total if a refunded order is listed twice?' },
  { name: 'Method', text: mode === 'python'
    ? 'Three moves: keep each order once, count money only for refunded orders, then add it up by category.'
    : 'Three moves: keep each order once, count money only for refunded orders, then add it up by category.',
    code: mode === 'python'
      ? "# drop_duplicates keeps one of each repeated row.\nloans.drop_duplicates('loan_id')\n\n# groupby works out one figure per group.\nloans.groupby('city')['days'].sum()"
      : '-- DISTINCT keeps each repeated row once.\nSELECT DISTINCT * FROM library_loans;\n\n-- GROUP BY works out one figure per group.\nSELECT city, SUM(days) FROM library_loans GROUP BY city;' },
  { name: 'Worked example', text: 'A warehouse table called parcel_scans lists one parcel twice. This adds up weight by gate, but it still counts the repeat.',
    code: mode === 'python'
      ? "result = scans.groupby('gate')['weight'].sum().to_dict()"
      : 'SELECT gate, SUM(weight)\nFROM parcel_scans\nGROUP BY gate;',
    after: 'Next step: keep each parcel once before adding. Then check which money your task counts.' }
];

export const day2 = makeDay({
  n: 2,
  title: 'Diagnose refund losses',
  person: { name: 'Dev', role: 'Manager' },
  brief: [
    'Finance is checking the repeated rows you found. Meanwhile I need to know where refunds hurt most, so quality work goes to the right place.',
    'Give me the refunded amount for each product category, counting each order once. A refunded order loses its full amount.',
    'The ledger still holds the repeats. Leave it as it is.'
  ],
  goal: 'Work out the refund loss for each category, counting each order once.',
  doneMeans: [
    'Python or SQL that gives each category its refunded amount',
    'Each order counted once, and still right if the ledger changes',
    'Your pick for where quality work should start',
    'The source ledger left as you found it'
  ],
  tableNote: 'In Python the same table is a pandas DataFrame called df.',
  starters: {
    python: '# df holds the orders. Put {category: refunded amount} in result.\n',
    sql: '-- Return two columns: category and refunded amount.\n'
  },
  columnsWanted: 2,
  exploreHint: 'When you are ready, return one row for each category: its name, then the refunded amount.',
  ledger,
  changed: changedCopy(ledger),
  expected: lossByCategory,
  hints,
  passHeadline: () => 'Verified: refund loss for all 3 categories',
  passHint: 'Each order counts once. Your code also held up on a test copy with new and repeated orders, so it works the figures out from the table.',
  tellLabel: 'Tell Dev where to start',
  decideHeading: 'Where should quality work start?',
  legend: 'Pick what you would tell Dev',
  chart: value => ({
    caption: 'Refund loss by category, each order counted once',
    format: rupees,
    groups: CATEGORIES.map(name => ({ name, bars: [{ value: value[name] }] }))
  }),
  choices: [
    { id: 'split', label: 'Split the quality budget evenly across all three',
      consequence: 'An equal split puts two thirds of the effort where little money is lost. The breakdown says more than that.' },
    { id: 'top', label: 'Start in ' + top + ', which loses the most money', correct: true },
    { id: 'orders', label: 'Start with whichever category gets the most orders',
      consequence: 'All three categories have the same number of orders, so order count cannot show where the money goes.' },
    { id: 'drop', label: 'Stop selling ' + top + ' until refunds come down',
      consequence: 'Refund loss alone does not show that. The ledger says nothing about what ' + top + ' earns or why orders come back.' }
  ],
  approval: 'Agreed. Quality work starts in ' + top + ' this month, and we will check the next ledger to see what changed.',
  outcomeRows: () => [['Quality work', 'Not assigned', top], ['Refund loss to watch', '', rupees(loss[top]) + ' of ' + rupees(total)], ['Source ledger', '', 'Unchanged']],
  summary: value => ({ figure: rupees(Object.values(value).reduce((a, b) => a + b, 0)), label: 'refunded across 3 categories' }),
  wrapTitle: 'You showed where refunds cost the most',
  wrapLead: () => 'Quality work now goes to ' + top + ', which lost ' + rupees(loss[top]) + ' of the ' + rupees(total) + ' refunded. The next ledger will show what changed.',
  practised: [
    'Removing repeated rows before adding anything up.',
    'Grouping a total by category, in Python or SQL.',
    'Turning a breakdown into a decision about where to act.'
  ],
  outcomeLine: () => 'Showed that ' + top + ' lost ' + rupees(loss[top]) + ' to refunds, so quality work went there.',
  resultText: list,
  help: 'Read the brief, work out refund loss by category in Python or SQL, then tell Dev where to start.'
});
