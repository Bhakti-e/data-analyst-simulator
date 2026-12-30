/* Capstone "Refund review: the messy export": seeded fictional data, answer model and text.
 * Loaded by the page, by messy-project-worker.js and by the tests. No dependencies. */
(function (root) {
'use strict';

const SEEDS = { main: 20260318, check: 90210 };
const LAST_DAY = { '2026-01': 31, '2026-02': 28, '2026-03': 31, '2026-04': 30 };

const TABLES = [
  { name: 'orders', about: 'One row per written version of an order.', columns: [
    ['order_id', 'TEXT', 'Order reference. Some counters type it by hand.'],
    ['customer_id', 'TEXT', 'Account that placed the order. Also typed by hand at some counters.'],
    ['store_id', 'TEXT', 'Store that took the order.'],
    ['order_date', 'TEXT', 'Date the order was placed, in the format of the system that wrote it.'],
    ['status', 'TEXT', 'completed or cancelled.'],
    ['amount', 'INTEGER', 'Order value in rupees (INR).'],
    ['updated_at', 'TEXT', 'When this version of the record was written (YYYY-MM-DD HH:MM).']] },
  { name: 'refunds', about: 'One row per written version of a refund. An order can have several refunds. A refund has no store of its own; it belongs to the store of its order.', columns: [
    ['refund_id', 'TEXT', 'Refund reference.'],
    ['order_id', 'TEXT', 'Order the refund was raised against.'],
    ['refund_date', 'TEXT', 'Date the refund was raised or paid, in the format of the system that wrote it.'],
    ['amount', 'INTEGER', 'Refund amount. Can be blank.'],
    ['status', 'TEXT', 'settled, pending or rejected.'],
    ['reason', 'TEXT', 'Reason picked by the person who raised it.'],
    ['source_system', 'TEXT', 'web_portal, store_till or legacy_till.'],
    ['updated_at', 'TEXT', 'When this version of the record was written (YYYY-MM-DD HH:MM).']] },
  { name: 'customers', about: 'One row per account.', columns: [
    ['customer_id', 'TEXT', 'Account reference.'],
    ['account_type', 'TEXT', 'customer or test.'],
    ['segment', 'TEXT', 'new, returning or member.']] },
  { name: 'stores', about: 'One row per store, including the web shop.', columns: [
    ['store_id', 'TEXT', 'Store reference.'],
    ['store_name', 'TEXT', 'Fictional store name.'],
    ['region', 'TEXT', 'Sales region.'],
    ['channel', 'TEXT', 'web or store.']] }
];
const FORMAT_NOTE = 'Order and refund dates are stored as text in the format of the system that wrote them: the web shop (web_portal) writes YYYY-MM-DD, store tills (store_till) write DD/MM/YYYY with the day first, and the one older till (legacy_till) writes DD-Mon-YYYY. updated_at is always YYYY-MM-DD HH:MM. The export covers 1 January to 15 April 2026.';

const BRIEF = { from: 'Dev · Manager', text: 'Refunds look high. Can you tell me what’s going on in March before Thursday?' };

const QUESTIONS = [
  { id: 'why', to: 'Dev', ask: 'Do you already have a theory about why refunds are high?', reply: 'No. That is what I am hoping you will tell me.' },
  { id: 'march', to: 'Dev', ask: 'When you say March, do you mean when money went back or when the order was placed?', reply: 'When the money went back, 1 to 31 March. Measure February the same way so we can compare.' },
  { id: 'style', to: 'Vikram', ask: 'Is there a house style for SQL on this team?', reply: 'Readable beats clever. Use whatever you can explain.' },
  { id: 'blank', to: 'Isha', ask: 'Some refund amounts are blank and some are 0. Do they mean the same thing?', reply: 'No. A blank on a settled refund means the whole order went back and the till never filled in the figure, so use the order amount. A 0 is an exchange: no money moved, so it is not a refund and the order does not count as refunded.' },
  { id: 'chart', to: 'Dev', ask: 'Would you like a chart or a table?', reply: 'Whatever reads fastest. Numbers first.' },
  { id: 'repeat', to: 'Arjun', ask: 'Why do some order and refund IDs appear more than once?', reply: 'The export appends a row every time a record is edited, and it was also run twice for part of the period. For each ID, the row with the latest updated_at is the current one. Count it once. Stray spaces and lower case come from hand entry: it is still the same ID.' },
  { id: 'fixexport', to: 'Arjun', ask: 'Can you clean up the export before I start?', reply: 'Not before Thursday. Please work with what you have.' },
  { id: 'paid', to: 'Meera', ask: 'Which refund records count as money actually gone back?', reply: 'Only settled ones, going by the current version of the record. Pending and rejected have paid nothing.' },
  { id: 'nomatch', to: 'Meera', ask: 'What should I do with refunds that match no order?', reply: 'Leave them out of every total. Tell me how many there are so I can chase them.' },
  { id: 'units', to: 'Arjun', ask: 'A few refunds look far bigger than the orders. Are all amounts in the same unit?', reply: 'No. Refund rows from legacy_till are written in paise, so 100 of them make one rupee. Order amounts are rupees in every system, and so are the other refund sources.' },
  { id: 'exclude', to: 'Ananya', ask: 'Should cancelled orders or test orders be in the figures?', reply: 'No. Leave out their sales and their refunds. Test orders are the ones on accounts whose account_type is test. Use the current version of an order to decide whether it was cancelled.' },
  { id: 'rate', to: 'Vikram', ask: 'How do we work out a refund rate here?', reply: 'Money refunded in the month, by refund date, divided by the value of completed orders placed in that month, with the same clean-up on both. Give it as a percentage; one decimal is plenty.' },
  { id: 'measure', to: 'Dev', ask: 'What would make refunds “high” for you? What numbers do you need?', reply: 'Money refunded in March, how many orders that touched, refunds as a share of March sales, and which store accounts for the most money. Then I can compare with February.' },
  { id: 'dash', to: 'Meera', ask: 'Can I just quote the refund total on the finance dashboard?', reply: 'I would not. It adds up the raw export.' },
  { id: 'extend', to: 'Ananya', ask: 'Is there any room to move the Thursday deadline?', reply: 'Thursday is the one. Send what you can stand behind.' }
];

const CHECKLIST = [
  'The first sentence answers Dev’s question and includes a number.',
  'The month and the date used to pick it are stated.',
  'Every figure in the note matches a checked query.',
  'It says what was left out (unmatched, cancelled, test, unpaid) and how many refunds could not be matched.',
  'March is compared with February on the same rules.',
  'A likely cause is named, with how sure I am. A pattern is not proof.',
  'The challenge from Dev is answered with evidence.',
  'It says what changed under the new requirement and which figure replaces which.',
  'There is a next step and someone to own it.',
  'It can be read in a minute and needs no table or column names.'
];

/* ---------- generator ---------- */

function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const iso = day => new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function writeDate(day, source) {
  const [y, m, d] = iso(day).split('-');
  if (source === 'store_till') return d + '/' + m + '/' + y;
  if (source === 'legacy_till') return d + '-' + MONTHS[m - 1] + '-' + y;
  return y + '-' + m + '-' + d;
}

function generate(seed) {
  const r = random(seed);
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = list => list[int(0, list.length - 1)];
  const money = (a, b) => int(Math.ceil(a / 10), Math.floor(b / 10)) * 10;
  const shuffle = list => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) { const j = int(0, i); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  const clock = () => String(int(9, 20)).padStart(2, '0') + ':' + String(int(0, 59)).padStart(2, '0');

  const stores = [['S01', 'Web Shop', 'Online', 'web'], ['S02', 'Northgate', 'North', 'store'], ['S03', 'Harbour Row', 'West', 'store'],
    ['S04', 'Lakeside', 'South', 'store'], ['S05', 'Old Mill', 'East', 'store'], ['S06', 'Cedar Park', 'North', 'store'],
    ['S07', 'Station Square', 'West', 'store'], ['S08', 'Riverbend', 'South', 'store']]
    .map(([store_id, store_name, region, channel]) => ({ store_id, store_name, region, channel }));
  /* Which store has the problem, which runs the legacy till and which has many tiny refunds differ by seed. */
  const [spike, legacy, small, ...rest] = shuffle(stores.slice(1).map(s => s.store_id));
  const ordinary = ['S01', 'S01', ...rest, legacy, legacy];
  const source = store => store === 'S01' ? 'web_portal' : store === legacy ? 'legacy_till' : 'store_till';

  const customers = [];
  const testIds = new Set(shuffle(Array.from({ length: 160 }, (_, i) => i)).slice(0, 5));
  for (let i = 0; i < 160; i++) customers.push({ customer_id: 'CUS-' + String(i + 1).padStart(4, '0'), account_type: testIds.has(i) ? 'test' : 'customer', segment: pick(['new', 'returning', 'member']) });
  const realIds = customers.filter(c => c.account_type === 'customer').map(c => c.customer_id);
  const testAccounts = customers.filter(c => c.account_type === 'test').map(c => c.customer_id);

  const orders = [], refunds = [], orphans = [];
  function order(day, store, amount, extra = {}) {
    const o = { day, store, amount, status: 'completed', customer: pick(extra.test ? testAccounts : realIds), older: null, copies: 0, messyId: false, messyCustomer: false, refunds: [], ...extra };
    orders.push(o);
    return o;
  }
  const reasons = ['changed mind', 'wrong item', 'late delivery', 'damaged'];
  function refund(o, day, amount, extra = {}) {
    const x = { order: o, day, amount, status: 'settled', reason: pick(reasons), older: null, copies: 0, messyId: false, messyOrderId: 0, ...extra };
    refunds.push(x);
    o.refunds.push(x);
    return x;
  }
  const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const marchPair = () => { const paid = int(61, 88); return { paid, placed: Math.max(59, paid - int(0, 9)) }; };
  const part = total => r() < 0.55 ? total : money(total * 0.3, total * 0.8);
  const bigOrder = () => money(3600, 6000);

  /* March refunds, one group per situation the learner has to handle. */
  const g = {};
  g.spike = many(15, () => { const d = marchPair(), o = order(d.placed, spike, bigOrder()); return refund(o, d.paid, money(o.amount * 0.75, o.amount), { reason: r() < 0.85 ? 'damaged' : 'wrong item' }); });
  g.plain = many(34 + int(0, 9), i => { const d = marchPair(), o = order(d.placed, ordinary[i % ordinary.length], money(800, 3600)); return refund(o, d.paid, part(o.amount)); });
  g.small = many(44, () => { const d = marchPair(), o = order(d.placed, small, money(300, 900)); return refund(o, d.paid, money(100, 240), { reason: 'late delivery' }); });
  many(15, i => {
    const d = { placed: 0, paid: int(61, 80) }; d.placed = Math.max(59, d.paid - int(1, 6));
    const n = i < 11 ? 2 : 3, store = i % 4 === 0 ? spike : ordinary[i % ordinary.length];
    const o = order(d.placed, store, money(1500, 4800));
    for (let k = 0; k < n; k++) refund(o, d.paid + k * 3, money(o.amount * 0.15, o.amount * 0.3));
  });
  g.febOrder = many(14, i => { const paid = int(61, 66), o = order(int(52, 58), i < 4 ? spike : ordinary[i % ordinary.length], money(1200, 4200)); return refund(o, paid, part(o.amount)); });
  g.blank = many(10, i => { const d = marchPair(), o = order(d.placed, i < 3 ? spike : ordinary[i % ordinary.length], i < 3 ? bigOrder() : money(1000, 3600)); return refund(o, d.paid, null); });
  many(7, i => { const d = marchPair(), o = order(d.placed, i < 2 ? spike : ordinary[i % ordinary.length], money(900, 3200)); refund(o, d.paid, 0, { reason: 'wrong item' }); });
  many(8, i => { const d = marchPair(), o = order(d.placed, i < 2 ? spike : ordinary[i % ordinary.length], money(1000, 4000)); refund(o, d.paid, part(o.amount), { status: i % 2 ? 'pending' : 'rejected' }); });
  many(5, i => {
    const d = marchPair(), o = order(d.placed, i < 2 ? spike : ordinary[i % ordinary.length], money(1000, 4000)), amount = part(o.amount);
    refund(o, d.paid, amount, { status: 'rejected', older: { status: 'settled', amount } });
  });
  many(6, i => { const d = marchPair(), o = order(d.placed, i < 1 ? spike : ordinary[i % ordinary.length], money(1500, 4000), { status: 'cancelled' }); o.older = { status: 'completed', amount: o.amount }; refund(o, d.paid, o.amount); });
  many(2, i => { const d = marchPair(), o = order(d.placed, i < 1 ? spike : ordinary[i % ordinary.length], money(1500, 4000), { test: true, messyCustomer: true }); refund(o, d.paid, o.amount); });

  /* Period edges: 28 February, 1 March, 31 March, 1 April, and March orders refunded in April. */
  many(3, i => { const o = order(89, i === 0 ? spike : ordinary[i], money(3000, 4500)); refund(o, 89, part(o.amount)); });
  many(4, i => { const o = order(int(82, 88), ordinary[i + 2], money(3600, 5200)); refund(o, 89, o.amount); });
  many(2, i => { const o = order(int(55, 58), ordinary[i + 3], money(1200, 3600)); refund(o, 59, part(o.amount)); });
  many(3, i => { const o = order(89, i === 0 ? spike : ordinary[i + 1], money(3000, 4500)); refund(o, 90, part(o.amount)); });
  many(3, i => { const o = order(int(50, 57), ordinary[i + 2], money(1200, 3600)); refund(o, 58, part(o.amount)); });
  many(29, i => { const o = order(int(72, 88), i < 7 ? spike : ordinary[i % ordinary.length], money(1500, 4800)); refund(o, int(91, 102), part(o.amount)); });
  many(8, i => { const placed = int(90, 96); const o = order(placed, ordinary[i % ordinary.length], money(900, 3600)); refund(o, placed + int(1, 6), part(o.amount)); });

  /* January and February history, with the same kinds of mess. */
  many(10, i => { const placed = int(2, 24), o = order(placed, ordinary[i % ordinary.length], money(900, 3600)); refund(o, placed + int(1, 6), part(o.amount)); });
  const feb = many(34, i => { const placed = int(31, 51), o = order(placed, i % 9 === 0 ? spike : ordinary[i % ordinary.length], money(900, 4200)); return refund(o, placed + int(1, 6), part(o.amount)); });
  many(5, i => { const placed = int(31, 46), o = order(placed, ordinary[i % ordinary.length], money(2000, 4200)); refund(o, placed + 2, money(200, 500)); refund(o, placed + 7, money(200, 500)); });
  many(2, i => { const placed = int(31, 50), o = order(placed, ordinary[i], money(900, 3000)); refund(o, placed + 3, null); });
  many(2, i => { const placed = int(31, 50), o = order(placed, ordinary[i + 2], money(900, 3000)); refund(o, placed + 3, 0); });

  [[64, 4], [40, 3], [94, 2]].forEach(([base, n]) => many(n, i => orphans.push({ ref: 'ORD-9' + (base * 10 + i), day: base + i * 4, amount: money(400, 2400), store: ordinary[(base + i) % ordinary.length] })));

  /* Orders with no refund, up to the month totals. The problem store is also busy. */
  const weighted = ['S01', 'S01', 'S01', ...stores.slice(1).map(s => s.store_id), spike, small];
  const fill = [];
  [[0, 30, 62], [31, 58, 150], [59, 89, 345], [90, 104, 82]].forEach(([from, to, total]) => {
    let n = orders.filter(o => o.day >= from && o.day <= to).length;
    const added = [];
    while (n++ < total) added.push(order(int(from, to), pick(weighted), money(600, 5200)));
    fill.push(added);
  });
  const [, febFill, marchFill] = fill.map(list => shuffle(list));
  marchFill.slice(0, 22).forEach(o => { o.status = 'cancelled'; o.older = { status: 'completed', amount: o.amount }; });
  febFill.slice(0, 6).forEach(o => { o.status = 'cancelled'; });
  marchFill.slice(22, 28).forEach((o, i) => { o.test = true; o.customer = pick(testAccounts); o.messyCustomer = i % 2 === 0; });
  febFill.slice(6, 9).forEach(o => { o.test = true; o.customer = pick(testAccounts); });
  marchFill.slice(28, 34).forEach(o => { o.older = { status: 'completed', amount: o.amount + money(200, 900) }; });
  marchFill.slice(34, 42).forEach(o => { o.messyCustomer = true; });
  marchFill.slice(42, 47).forEach(o => { o.messyId = true; });
  marchFill.slice(47, 53).forEach(o => { o.copies = 1; });

  /* Re-run duplicates, edited amounts and hand-typed IDs on top of the groups above. */
  const spikePick = shuffle(g.spike), plainPick = shuffle(g.plain);
  [...spikePick.slice(0, 3), ...plainPick.slice(0, 7), ...shuffle(feb).slice(0, 5)].forEach(x => { x.copies = 1; });
  [...spikePick.slice(3, 5), ...plainPick.slice(7, 14)].forEach((x, i) => {
    x.older = { status: 'settled', amount: x.amount > 700 ? x.amount - money(100, 600) : x.amount + money(100, 200) };
    x.messyId = i % 3 === 0;
  });
  /* The problem store gets the first variants, so lower case and stray spaces both matter there. */
  [...spikePick.slice(5, 8), ...plainPick.slice(14, 22)].forEach((x, i) => { x.messyOrderId = i + 1; });
  [...spikePick.slice(8, 10), ...plainPick.slice(22, 30)].forEach(x => { x.order.copies = 1; });
  g.febOrder.slice(0, 2).forEach(x => { x.copies = 1; });
  [...spikePick.slice(10, 15), ...plainPick.slice(30, 34)].forEach(x => { x.order.messyCustomer = true; });

  /* Write the rows out the way the systems would. */
  const messy = (id, n = int(0, 3)) => [' ' + id.toLowerCase() + ' ', id.toLowerCase(), ' ' + id, id + ' '][n % 4];
  const orderRows = [], refundRows = [];
  shuffle(orders).sort((a, b) => a.day - b.day).forEach((o, i) => { o.id = 'ORD-' + (10001 + i); });
  for (const o of orders) {
    const row = (version, day, time) => ({ order_id: o.messyId ? messy(o.id) : o.id, customer_id: o.messyCustomer ? o.customer.toLowerCase() + ' ' : o.customer, store_id: o.store, order_date: writeDate(o.day, source(o.store)), status: version.status, amount: version.amount, updated_at: iso(day) + ' ' + time });
    const now = row(o, o.older ? o.day + 2 : o.day, clock());
    orderRows.push(now);
    for (let k = 0; k < o.copies; k++) orderRows.push({ ...now });
    if (o.older) orderRows.push(row(o.older, o.day, clock()));
  }
  const writeRefund = (x, id, ref, store) => {
    const till = source(store);
    const row = (version, day, idText) => ({ refund_id: idText, order_id: ref, refund_date: writeDate(x.day, till), amount: version.amount === null ? null : till === 'legacy_till' ? version.amount * 100 : version.amount, status: version.status, reason: x.reason, source_system: till, updated_at: iso(day) + ' ' + clock() });
    const now = row(x, x.older ? x.day + 2 : x.day, id);
    refundRows.push(now);
    for (let k = 0; k < x.copies; k++) refundRows.push({ ...now });
    if (x.older) refundRows.push(row(x.older, x.day, x.messyId ? messy(id) : id));
  };
  const all = shuffle([...refunds, ...orphans.map(o => ({ ...o, orphan: true, status: 'settled', reason: pick(reasons), copies: 0, older: null }))]).sort((a, b) => a.day - b.day);
  all.forEach((x, i) => {
    const id = 'RF-' + (20001 + i);
    if (x.orphan) writeRefund(x, id, x.ref, x.store);
    else writeRefund(x, id, x.messyOrderId ? messy(x.order.id, x.messyOrderId) : x.order.id, x.order.store);
  });

  return { stores, customers, orders: shuffle(orderRows), refunds: shuffle(refundRows) };
}

/* ---------- answer model: the right rules by default, one switch per common mistake ---------- */

/* Returns YYYY-MM-DD, or null for a format the given mistake would not read. */
function readDate(text, opt = {}) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  if (opt.isoOnly) return null;
  let m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (m) {
    if (opt.noSlashDates) return null;
    if (!opt.swapped) return m[3] + '-' + m[2] + '-' + m[1];
    return +m[1] <= 12 ? m[3] + '-' + m[1] + '-' + m[2] : null;
  }
  m = /^(\d{2})-([A-Za-z]{3})-(\d{4})$/.exec(text);
  return m && !opt.noMonthDates ? m[3] + '-' + String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0') + '-' + m[1] : null;
}

function dedupe(rows, key, mode, norm) {
  if (mode === 'none') return rows;
  if (mode === 'exact') {
    const seen = new Set();
    return rows.filter(row => { const k = JSON.stringify(row); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  const latest = new Map();
  for (const row of rows) {
    const k = norm(row[key]), current = latest.get(k);
    if (!current || row.updated_at > current.updated_at) latest.set(k, row);
  }
  return [...latest.values()];
}

function analyse(data, opt = {}) {
  const norm = x => opt.rawIds ? x : opt.noTrim ? x.toUpperCase() : opt.noCase ? x.trim() : x.trim().toUpperCase();
  const month = opt.month || '2026-03';
  const last = LAST_DAY[month] - (opt.boundary ? 1 : 0);
  const from = month + '-01', to = month + '-' + String(last).padStart(2, '0');
  const within = date => opt.allMonths ? date !== null : date !== null && date >= from && date <= to;
  const basis = opt.basis || 'refund';

  const orders = dedupe(data.orders, 'order_id', opt.orderDedupe || 'latest', norm);
  const refunds = dedupe(data.refunds, 'refund_id', opt.refundDedupe || 'latest', norm);
  const test = new Set(data.customers.filter(c => c.account_type === 'test').map(c => c.customer_id));
  /* customerJoin: an exact-match join to customers silently drops orders whose ID was typed differently. */
  const accounts = new Set(data.customers.map(c => c.customer_id));
  const eligible = o => (!opt.customerJoin || accounts.has(o.customer_id)) && (opt.keepCancelled || o.status === 'completed') && (opt.keepTest || !test.has(o.customer_id.trim().toUpperCase()));
  const byId = new Map();
  for (const o of orders) { const k = norm(o.order_id); if (!byId.has(k)) byId.set(k, []); byId.get(k).push(o); }

  let value = 0, rows = 0, orphanCount = 0;
  const touched = new Set(), perStore = new Map();
  for (const x of refunds) {
    if (!opt.statuses && x.status !== 'settled') continue;
    let matches = byId.get(norm(x.order_id));
    const refundDay = readDate(x.refund_date, opt);
    if (!matches) {
      if (within(refundDay)) orphanCount++;
      if (!opt.orphans) continue;
      matches = [null];
    }
    for (const o of matches) {
      if (o && !opt.excluded && !eligible(o)) continue;
      const orderDay = o ? readDate(o.order_date, opt) : null;
      if (basis === 'refund' && !within(refundDay)) continue;
      if (basis === 'order' && !within(orderDay)) continue;
      if (basis === 'both' && !(within(refundDay) && within(orderDay))) continue;
      let amount = x.amount;
      if (amount === null) amount = opt.blankZero || !o ? 0 : o.amount;
      else if (x.source_system === 'legacy_till' && !opt.paise) amount /= 100;
      if (!(amount > 0 || (opt.zeroCounted && x.amount === 0))) continue;
      value += amount;
      rows++;
      touched.add(norm(x.order_id));
      if (o) {
        const s = perStore.get(o.store_id) || { store: o.store_id, value: 0, count: 0, damaged: 0 };
        s.value += amount; s.count++; if (x.reason === 'damaged') s.damaged += amount;
        perStore.set(o.store_id, s);
      }
    }
  }

  let sales = 0;
  const storeSales = new Map();
  for (const o of orders) {
    if (!opt.excluded && !opt.excludedSales && !eligible(o)) continue;
    if (!within(readDate(o.order_date, opt))) continue;
    sales += o.amount;
    storeSales.set(o.store_id, (storeSales.get(o.store_id) || 0) + o.amount);
  }

  const key = opt.byCount ? 'count' : 'value';
  const ranked = [...perStore.values()].sort((a, b) => b[key] - a[key] || (a.store < b.store ? -1 : 1));
  const top = ranked[0] || { store: '', value: 0, damaged: 0 };
  return { value, orders: touched.size, rows, sales, rate: sales ? 100 * value / sales : 0, store: top.store, storeValue: top.value,
    storeDamaged: top.damaged, storeSales: storeSales.get(top.store) || 0, orphans: orphanCount };
}

/* ---------- headline numbers and known mistakes ---------- */

const MISTAKES = {
  raw: { message: 'This matches reading straight from the raw export with no clean-up at all.' },
  noDedupe: { options: { refundDedupe: 'none' }, message: 'This matches counting every copy of refund records that appear more than once.' },
  allRows: { options: { refundDedupe: 'none', orderDedupe: 'none' }, message: 'This matches using the export as it stands, with repeated records in both orders and refunds.' },
  exactOnly: { options: { refundDedupe: 'exact', orderDedupe: 'exact' }, message: 'This matches removing rows that are identical but keeping older versions of records that were edited later.' },
  orderCopies: { options: { orderDedupe: 'none' }, message: 'This matches repeated order rows multiplying your figures when the tables are combined.' },
  orphans: { options: { orphans: true }, message: 'This matches including refunds that have no matching order.' },
  blankZero: { options: { blankZero: true }, message: 'This matches treating blank refund amounts as nothing.' },
  zeroCounted: { options: { zeroCounted: true }, message: 'This matches counting zero-value exchanges as refunds.' },
  paise: { options: { paise: true }, message: 'This matches adding up amounts that are not all in the same unit.' },
  excluded: { options: { excluded: true }, message: 'This matches leaving in orders that should not be in company figures.' },
  keepTest: { options: { keepTest: true }, message: 'This matches leaving in rehearsal orders that no customer placed.' },
  keepCancelled: { options: { keepCancelled: true }, message: 'This matches leaving in orders that never went ahead.' },
  excludedSales: { options: { excludedSales: true }, message: 'The money refunded may be right, but the sales you divide by include orders that should not count.' },
  statuses: { options: { statuses: true }, message: 'This matches including refunds that never paid out.' },
  orderPeriod: { options: { basis: 'order' }, message: 'This matches choosing March by a different date from the one Dev means.' },
  boundary: { options: { boundary: true }, message: 'This matches a period that stops short of the end of March.' },
  allMonths: { options: { allMonths: true }, message: 'This matches not limiting the figures to March.' },
  isoOnly: { options: { isoOnly: true }, message: 'This matches reading only one of the date formats.' },
  rawIds: { options: { rawIds: true }, message: 'This matches comparing IDs exactly as typed, so some records do not line up.' },
  customerJoin: { options: { customerJoin: true }, message: 'This matches comparing IDs exactly as typed, so some records do not line up.' },
  noTrim: { options: { noTrim: true }, message: 'This matches IDs that are only partly tidied, so some records still do not line up.' },
  noCase: { options: { noCase: true }, message: 'This matches IDs that are only partly tidied, so some records still do not line up.' },
  noSlashDates: { options: { noSlashDates: true }, message: 'This matches missing one of the date formats.' },
  noMonthDates: { options: { noMonthDates: true }, message: 'This matches missing one of the date formats.' },
  swapped: { options: { swapped: true }, message: 'This matches reading day and month the wrong way round in some dates.' },
  partialRows: { message: 'This matches counting refund records rather than orders.' },
  byCount: { options: { byCount: true }, message: 'This matches ranking stores by how many refunds they had, not by money.' },
  fraction: { message: 'This looks like a fraction. The request is for a percentage.' },
  integerDivision: { message: 'Zero usually means whole-number division threw the decimals away.' },
  refundPeriod: { options: { basis: 'refund' }, message: 'This still picks March by when the money went back. The requirement has changed.' },
  bothPeriods: { options: { basis: 'both' }, message: 'This matches March orders that were also refunded within March, so later refunds are missing.' }
};

const PARSING = ['isoOnly', 'noSlashDates', 'noMonthDates', 'swapped', 'rawIds', 'customerJoin', 'noTrim', 'noCase'];
const SHARED = ['noDedupe', 'allRows', 'exactOnly', 'blankZero', 'paise', 'excluded', 'keepTest', 'keepCancelled', 'statuses', 'boundary', ...PARSING];
const HEADLINES = [
  { id: 'value', title: 'Money refunded', prompt: 'Money refunded in March, in rupees. Return one row with one number.', columns: 1, tolerance: 0.5, base: {}, pick: a => [a.value],
    mistakes: ['raw', ...SHARED, 'orderCopies', 'orphans', 'orderPeriod', 'allMonths'] },
  { id: 'orders', title: 'Orders affected', prompt: 'Number of orders that had money refunded in March. Return one row with one number.', columns: 1, tolerance: 0, base: {}, pick: a => [a.orders],
    mistakes: ['raw', 'noDedupe', 'exactOnly', 'blankZero', 'excluded', 'keepTest', 'keepCancelled', 'statuses', 'boundary', ...PARSING, 'partialRows', 'zeroCounted', 'orphans', 'orderPeriod', 'allMonths'] },
  { id: 'rate', title: 'Refund rate', prompt: 'March refunds as a percentage of March sales. Return one row with one number.', columns: 1, tolerance: 0.051, base: {}, pick: a => [a.rate],
    mistakes: [...SHARED, 'orderCopies', 'orphans', 'orderPeriod', 'excludedSales', 'fraction', 'integerDivision'] },
  { id: 'store', title: 'Largest store', prompt: 'The store with the most money refunded in March. Return one row with two columns: store, then rupees.', columns: 2, tolerance: 0.5, base: {}, pick: a => [a.store, a.storeValue],
    mistakes: [...SHARED.filter(k => k !== 'noMonthDates'), 'orderCopies', 'orderPeriod', 'allMonths', 'byCount'] }
];
const REVISED = { id: 'revised', title: 'Changed requirement', prompt: 'Money refunded so far on orders placed in March, in rupees. Return one row with one number.', columns: 1, tolerance: 0.5, base: { basis: 'order' }, pick: a => [a.value],
  mistakes: ['raw', ...SHARED, 'orderCopies', 'refundPeriod', 'bothPeriods', 'allMonths'] };
const specFor = id => id === 'revised' ? REVISED : HEADLINES.find(h => h.id === id);

/* Expected result when the listed mistakes (none for the right answer) are made. */
function expected(spec, data, keys = []) {
  if (keys[0] === 'fraction') return [expected(spec, data)[0] / 100];
  if (keys[0] === 'integerDivision') return [0];
  if (keys[0] === 'raw') return [spec.id === 'orders' ? new Set(data.refunds.map(r => r.order_id)).size : data.refunds.reduce((n, r) => n + r.amount, 0)];
  const options = Object.assign({}, spec.base, ...keys.map(k => MISTAKES[k].options || {}));
  const a = analyse(data, options);
  if (keys.includes('partialRows')) return [a.rows];
  return spec.pick(a);
}

function answers(seeds = SEEDS) {
  const sets = [generate(seeds.main), generate(seeds.check)];
  const cache = new Map();
  const get = (spec, keys) => {
    const k = spec.id + ':' + keys.join('+');
    if (!cache.has(k)) cache.set(k, sets.map(data => expected(spec, data, keys)));
    return cache.get(k);
  };

  /* results: [{columns, rows}] for the main and the check dataset. */
  function classify(id, results) {
    const spec = specFor(id);
    const shape = results.every(x => x && x.rows.length === 1 && x.columns.length === spec.columns && x.rows[0].every(v => v !== null));
    if (!shape) return { ok: false, code: 'shape', keys: [], message: 'Return exactly one row with ' + (spec.columns === 1 ? 'one value' : 'two columns, store then rupees') + ', and no blanks.' };
    const same = (row, want, data) => spec.columns === 1
      ? typeof row[0] === 'number' && Math.abs(row[0] - want[0]) <= spec.tolerance
      : storeId(row[0], data) === want[0] && typeof row[1] === 'number' && Math.abs(row[1] - want[1]) <= spec.tolerance;
    const matches = (want, i) => same(results[i].rows[0], want[i], sets[i]);
    const truth = get(spec, []);
    if (matches(truth, 0) && matches(truth, 1)) return { ok: true, code: 'ok', keys: [], message: 'Verified on this export and on a freshly drawn one.' };
    const hit = keys => { const want = get(spec, keys); return matches(want, 0) && matches(want, 1); };
    const singles = spec.mistakes.filter(k => hit([k]));
    if (singles.length) return { ok: false, code: 'mistake', keys: singles, message: [...new Set(singles.map(k => MISTAKES[k].message))].join(' Or: ') };
    const options = spec.mistakes.filter(k => MISTAKES[k].options);
    for (let i = 0; i < options.length; i++) for (let j = i + 1; j < options.length; j++) {
      const pair = [options[i], options[j]];
      const fields = pair.flatMap(k => Object.keys(MISTAKES[k].options));
      if (new Set(fields).size === fields.length && hit(pair)) return { ok: false, code: 'mistake', keys: pair, message: 'More than one thing seems to be off. ' + [...new Set(pair.map(k => MISTAKES[k].message))].join(' Also: ') };
    }
    if (matches(truth, 0)) return { ok: false, code: 'overfit', keys: [], message: 'This matches on this export but not on a freshly drawn one. Look for typed-in values, IDs or names that only fit these rows, or a rule that happens not to matter here.' };
    return { ok: false, code: 'unknown', keys: [], message: 'Not matching yet, and no single common mistake explains it. Check your query against each definition you were given, one rule at a time.' };
  }
  return { sets, classify, truth: id => get(specFor(id), []) };
}

function storeId(cell, data) {
  const text = String(cell).trim().toLowerCase();
  const found = data.stores.find(s => s.store_id.toLowerCase() === text || s.store_name.toLowerCase() === text);
  return found ? found.store_id : '';
}

/* ---------- pushback, model answer and export ---------- */

const rupees = n => '₹' + Math.round(n).toLocaleString('en-IN');
const storeName = (data, id) => data.stores.find(s => s.store_id === id)?.store_name || id;

function pushback(data) {
  const a = analyse(data);
  return 'Thanks, this helps. Two things before I take it to leadership. First, the manager at ' + storeName(data, a.store) +
    ' says they are top of your list only because they are busier than other stores. Does that hold up? Second, I gave you the wrong basis: leadership counts refunds against the month the order was placed. ' +
    'Give me the money refunded so far on orders placed in March, whenever it was paid back, with every other rule unchanged. Then redo the note.';
}

function modelAnswer(data) {
  const now = analyse(data), before = analyse(data, { month: '2026-02' }), placed = analyse(data, { basis: 'order' });
  const name = storeName(data, now.store), pct = n => n.toFixed(1) + '%';
  return [
    'March refunds were ' + rupees(now.value) + ' across ' + now.orders + ' orders, ' + pct(now.rate) + ' of March sales, against ' + rupees(before.value) + ' and ' + pct(before.rate) + ' in February. So yes, they are up.',
    name + ' is the largest contributor at ' + rupees(now.storeValue) + '. It is busy, but volume does not explain it: its refunds are ' + pct(100 * now.storeValue / now.storeSales) + ' of its own March sales, against ' + pct(now.rate) + ' across all stores. ' +
      rupees(now.storeDamaged) + ' of its total is marked damaged. That points to a damage problem there, though the reason code alone does not prove the cause.',
    'On the leadership basis (orders placed in March), ' + rupees(placed.value) + ' has been refunded so far. This replaces ' + rupees(now.value) + ' for that pack. It can still rise, because recent orders can be refunded later.',
    'Blank refund amounts are counted as full refunds and older-till amounts are converted from paise. Left out: cancelled and test orders, pending and rejected refunds, and ' + now.orphans + ' March refunds that match no order (Meera to chase). Next step: ask the ' + name + ' manager to check packing and delivery damage on recent orders, and review again in two weeks.'
  ].join('\n\n');
}

function buildExport(state, data) {
  const out = ['REFUND REVIEW: THE MESSY EXPORT', 'Fictional training data. Self-check record, not a grade.', ''];
  const table = result => result ? [result.columns.join(' | '), ...result.rows.map(row => row.map(v => v === null ? '(blank)' : v).join(' | ')), result.truncated ? '(more rows not shown)' : ''].filter(Boolean).join('\n') : '(no result stored)';
  out.push('REQUEST', BRIEF.from + ': ' + BRIEF.text, '', 'QUESTIONS ASKED');
  const asked = state.asked.map(id => QUESTIONS.find(q => q.id === id)).filter(Boolean);
  out.push(...(asked.length ? asked.map(q => 'To ' + q.to + ': ' + q.ask + '\n  ' + q.to + ': ' + q.reply) : ['(none)']), '', 'CHECKED NUMBERS');
  for (const spec of [...HEADLINES, REVISED]) {
    const got = state.accepted[spec.id];
    out.push('', spec.title + ': ' + spec.prompt, got ? got.sql + '\nResult:\n' + table(got.result) : '(not verified)');
  }
  out.push('', 'SAVED QUERIES');
  if (!state.saved.length) out.push('(none)');
  for (const q of state.saved) out.push('', q.name, q.sql, 'Result when saved:', table(q.result));
  out.push('', 'FIRST DRAFT', state.draft1 || '(empty)', '');
  if (state.sent) out.push('REPLY FROM DEV', pushback(data), '');
  out.push('SECOND DRAFT', state.draft2 || '(empty)', '', 'SELF-REVIEW CHECKLIST', ...CHECKLIST.map((item, i) => (state.checks.includes(i) ? '[x] ' : '[ ] ') + item), '');
  return out.join('\n');
}

root.AvighnaMessyData = { SEEDS, TABLES, FORMAT_NOTE, BRIEF, QUESTIONS, CHECKLIST, HEADLINES, REVISED, MISTAKES,
  generate, analyse, expected, answers, specFor, readDate, pushback, modelAnswer, buildExport, storeName };
})(typeof self !== 'undefined' ? self : globalThis);
