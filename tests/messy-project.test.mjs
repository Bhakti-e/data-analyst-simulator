import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = name => fs.readFileSync(new URL(name, root), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));
const run = (context, name) => vm.runInContext(read(name), context, { filename: name });

function loadData() {
  const context = vm.createContext({});
  run(context, 'messy-project-data.js');
  return context.AvighnaMessyData;
}
const D = loadData();
const SEEDS = plain(D.SEEDS);
const BOTH = [SEEDS.main, SEEDS.check];
const sets = BOTH.map(seed => plain(D.generate(seed)));
const SPECS = plain(D.HEADLINES.map(h => h.id)).concat('revised');

/* The real worker file, with importScripts and postMessage supplied. */
const worker = (() => {
  let reply;
  const context = vm.createContext({ console, crypto: globalThis.crypto, setTimeout, clearTimeout, location: { href: 'file:///worker.js' }, postMessage: message => reply(message) });
  context.self = context;
  context.importScripts = (...names) => names.forEach(name => run(context, name.replace('./', '').split('?')[0]));
  run(context, 'messy-project-worker.js');
  return (sql, seeds = BOTH, limit = 2) => new Promise(resolve => { reply = message => resolve(plain(message)); context.onmessage({ data: { sql, seeds, limit } }); });
})();

/* ---------- ground truth written independently of the shipped model ---------- */

function isoDate(value) {
  if (value.includes('/')) { const [d, m, y] = value.split('/'); return `${y}-${m}-${d}`; }
  const [a, b, c] = value.split('-');
  if (a.length === 4) return value;
  const month = { Jan: '01', Feb: '02', Mar: '03', Apr: '04' }[b];
  return `${c}-${month}-${a}`;
}
const tidy = id => id.replace(/ /g, '').toUpperCase();
function current(rows, key) {
  const groups = {};
  for (const row of rows) (groups[tidy(row[key])] ||= []).push(row);
  return Object.values(groups).map(list => list.slice().sort((a, b) => a.updated_at.localeCompare(b.updated_at)).at(-1));
}
function independent(data) {
  const testAccounts = new Set(data.customers.filter(c => c.account_type === 'test').map(c => c.customer_id));
  const orders = {};
  for (const o of current(data.orders, 'order_id')) orders[tidy(o.order_id)] = o;
  const good = o => o && o.status === 'completed' && !testAccounts.has(tidy(o.customer_id));
  const money = current(data.refunds, 'refund_id').filter(r => r.status === 'settled' && good(orders[tidy(r.order_id)])).map(r => {
    const o = orders[tidy(r.order_id)];
    const rupees = r.amount === null ? o.amount : r.source_system === 'legacy_till' ? r.amount / 100 : r.amount;
    return { id: tidy(r.order_id), store: o.store_id, paid: isoDate(r.refund_date), placed: isoDate(o.order_date), rupees };
  });
  const march = date => date.startsWith('2026-03');
  const paid = money.filter(x => march(x.paid));
  const sum = list => list.reduce((n, x) => n + x.rupees, 0);
  const stores = {};
  for (const x of paid) stores[x.store] = (stores[x.store] || 0) + x.rupees;
  const top = Object.entries(stores).sort((a, b) => b[1] - a[1]);
  const sales = Object.values(orders).filter(o => good(o) && march(isoDate(o.order_date))).reduce((n, o) => n + o.amount, 0);
  return {
    value: [sum(paid)],
    orders: [new Set(paid.filter(x => x.rupees > 0).map(x => x.id)).size],
    rate: [100 * sum(paid) / sales],
    store: top[0],
    revised: [sum(money.filter(x => march(x.placed)))],
    margin: top[0][1] / top[1][1]
  };
}
const truth = sets.map(independent);

/* ---------- reference queries ---------- */

const isoSql = column => `CASE WHEN ${column} LIKE '____-__-__' THEN ${column}
  WHEN ${column} LIKE '__/__/____' THEN substr(${column},7,4)||'-'||substr(${column},4,2)||'-'||substr(${column},1,2)
  ELSE substr(${column},8,4)||'-'||printf('%02d',(instr('JanFebMarAprMayJunJulAugSepOctNovDec',substr(${column},4,3))+2)/3)||'-'||substr(${column},1,2) END`;
const CTE = `WITH o AS (
  SELECT *, UPPER(TRIM(order_id)) AS oid, ${isoSql('order_date')} AS placed,
    ROW_NUMBER() OVER (PARTITION BY UPPER(TRIM(order_id)) ORDER BY updated_at DESC) AS version FROM orders),
good AS (
  SELECT o.* FROM o JOIN customers c ON c.customer_id = UPPER(TRIM(o.customer_id))
  WHERE o.version = 1 AND o.status = 'completed' AND c.account_type <> 'test'),
r AS (
  SELECT *, UPPER(TRIM(order_id)) AS oid, ${isoSql('refund_date')} AS paid,
    ROW_NUMBER() OVER (PARTITION BY UPPER(TRIM(refund_id)) ORDER BY updated_at DESC) AS version FROM refunds),
money AS (
  SELECT r.oid, good.store_id, good.placed, r.paid,
    CASE WHEN r.amount IS NULL THEN good.amount WHEN r.source_system = 'legacy_till' THEN r.amount / 100.0 ELSE r.amount END AS rupees
  FROM r JOIN good ON good.oid = r.oid WHERE r.version = 1 AND r.status = 'settled')
`;
const MARCH = column => `${column} BETWEEN '2026-03-01' AND '2026-03-31'`;
const REFERENCE = {
  value: `${CTE} SELECT SUM(rupees) FROM money WHERE ${MARCH('paid')}`,
  orders: `${CTE} SELECT COUNT(DISTINCT oid) FROM money WHERE ${MARCH('paid')} AND rupees > 0`,
  rate: `${CTE} SELECT 100.0 * (SELECT SUM(rupees) FROM money WHERE ${MARCH('paid')}) / (SELECT SUM(amount) FROM good WHERE ${MARCH('placed')})`,
  store: `${CTE} SELECT store_id, SUM(rupees) AS total FROM money WHERE ${MARCH('paid')} GROUP BY store_id ORDER BY total DESC LIMIT 1`,
  revised: `${CTE} SELECT SUM(rupees) FROM money WHERE ${MARCH('placed')}`
};

/* ---------- data ---------- */

test('the generator is deterministic and the two seeds differ', () => {
  const again = loadData();
  for (const [i, seed] of BOTH.entries()) assert.equal(JSON.stringify(again.generate(seed)), JSON.stringify(sets[i]));
  assert.notEqual(JSON.stringify(sets[0]), JSON.stringify(sets[1]));
});

test('both datasets contain every planted problem', () => {
  for (const data of sets) {
    const { orders, refunds, customers, stores } = data;
    assert.ok(orders.length > 550 && orders.length < 750, 'orders ' + orders.length);
    assert.ok(refunds.length > 250 && stores.length === 8 && customers.length === 160);
    for (const [rows, key] of [[orders, 'order_id'], [refunds, 'refund_id']]) {
      const texts = rows.map(row => JSON.stringify(row));
      assert.ok(texts.length - new Set(texts).size >= 5, 'exact duplicates of ' + key);
      const versions = {};
      for (const row of rows) (versions[tidy(row[key])] ||= new Set()).add(JSON.stringify([row.amount, row.status, row.updated_at]));
      assert.ok(Object.values(versions).filter(v => v.size > 1).length >= 5, 'conflicting versions of ' + key);
    }
    for (const list of [orders.map(o => o.order_date), refunds.map(r => r.refund_date)]) {
      for (const format of [/^\d{4}-\d\d-\d\d$/, /^\d\d\/\d\d\/\d{4}$/, /^\d\d-[A-Z][a-z]{2}-\d{4}$/]) assert.ok(list.some(v => format.test(v)), 'format ' + format);
    }
    const ids = refunds.map(r => r.order_id);
    assert.ok(ids.some(id => id !== id.trim()) && ids.some(id => id !== id.toUpperCase()), 'padded and lower-case refund order ids');
    assert.ok(orders.some(o => o.order_id !== o.order_id.trim().toUpperCase()) && orders.some(o => o.customer_id !== o.customer_id.trim().toUpperCase()));
    assert.ok(refunds.some(r => r.amount === null) && refunds.some(r => r.amount === 0), 'blank and zero amounts');
    const known = new Set(orders.map(o => tidy(o.order_id)));
    assert.ok(refunds.filter(r => !known.has(tidy(r.order_id))).length >= 6, 'orphans');
    const perOrder = {};
    for (const r of current(refunds, 'refund_id')) if (r.status === 'settled') perOrder[tidy(r.order_id)] = (perOrder[tidy(r.order_id)] || 0) + 1;
    assert.ok(Object.values(perOrder).filter(n => n > 1).length >= 10, 'several partial refunds per order');
    const amounts = new Map(orders.map(o => [tidy(o.order_id), o.amount]));
    assert.ok(refunds.some(r => r.source_system === 'legacy_till' && r.amount > 5 * amounts.get(tidy(r.order_id))), 'unit slip');
    assert.ok(refunds.every(r => r.source_system === 'legacy_till' || r.amount === null || !amounts.has(tidy(r.order_id)) || r.amount <= amounts.get(tidy(r.order_id)) * 1.3));
    assert.ok(orders.some(o => o.status === 'cancelled'));
    const testAccounts = new Set(customers.filter(c => c.account_type === 'test').map(c => c.customer_id));
    assert.ok(orders.filter(o => testAccounts.has(tidy(o.customer_id))).length >= 5, 'test orders');
    const paid = new Set(refunds.map(r => isoDate(r.refund_date)));
    for (const day of ['2026-02-28', '2026-03-01', '2026-03-31', '2026-04-01']) assert.ok(paid.has(day), 'boundary ' + day);
  }
});

test('the story holds: one store stands out on value and on its own rate', () => {
  const answers = sets.map(data => plain(D.analyse(data)));
  assert.notEqual(answers[0].store, answers[1].store);
  for (const [i, a] of answers.entries()) {
    assert.ok(truth[i].margin > 1.5, 'clear largest store');
    assert.ok(100 * a.storeValue / a.storeSales > a.rate * 1.3, 'higher rate than the company, not only busier');
    assert.ok(a.rate > 1.3 * D.analyse(sets[i], { month: '2026-02' }).rate, 'March is up on February');
    assert.ok(a.storeDamaged > a.storeValue / 2);
  }
});

/* ---------- answers ---------- */

test('reference queries match independently computed truth, before and after the changed requirement', async () => {
  const judge = D.answers();
  for (const id of SPECS) {
    const reply = await worker(REFERENCE[id]);
    assert.equal(reply.error, undefined, id);
    for (const [i, result] of reply.results.entries()) {
      const want = truth[i][id];
      assert.equal(result.rows.length, 1);
      result.rows[0].forEach((value, column) => {
        if (typeof want[column] === 'number') assert.ok(Math.abs(value - want[column]) < 1e-6, `${id} seed ${i}: ${value} vs ${want[column]}`);
        else assert.equal(value, want[column]);
      });
      const model = plain(D.expected(D.specFor(id), sets[i]));
      model.forEach((value, column) => typeof value === 'number' ? assert.ok(Math.abs(value - want[column]) < 1e-6) : assert.equal(value, want[column]));
    }
    assert.equal(judge.classify(id, reply.results).code, 'ok', id);
  }
  assert.notDeepEqual(truth[0].value, truth[0].revised, 'the new requirement changes the answer');
  for (const id of SPECS) assert.notDeepEqual(truth[0][id], truth[1][id], 'seeds must differ on ' + id);
});

test('ordinary ways of writing the right query also pass', async () => {
  const judge = D.answers();
  const rounded = REFERENCE.rate.replace('SELECT 100.0 * (', 'SELECT ROUND(100.0 * (') + ', 1)';
  assert.equal(judge.classify('rate', (await worker(rounded)).results).code, 'ok');
  const named = `${CTE}, t AS (SELECT store_id, SUM(rupees) AS total FROM money WHERE ${MARCH('paid')} GROUP BY store_id)
    SELECT s.store_name, t.total FROM t JOIN stores s USING (store_id) ORDER BY t.total DESC LIMIT 1;`;
  assert.equal(judge.classify('store', (await worker(named)).results).code, 'ok');
});

test('every known-wrong result differs from the right one on both seeds and maps to its feedback', () => {
  const judge = D.answers();
  for (const id of SPECS) {
    const spec = D.specFor(id);
    const right = sets.map(data => plain(D.expected(spec, data)));
    for (const key of plain(spec.mistakes)) {
      const wrong = sets.map(data => plain(D.expected(spec, data, [key])));
      wrong.forEach((values, i) => assert.ok(values.some((v, c) => typeof v === 'number' ? Math.abs(v - right[i][c]) > spec.tolerance : v !== right[i][c]), `${id}/${key} equals the truth on seed ${i}`));
      const verdict = judge.classify(id, wrong.map(values => ({ columns: values.map((_, c) => 'c' + c), rows: [values] })));
      assert.equal(verdict.code, 'mistake', `${id}/${key} gave ${verdict.code}`);
      assert.ok(verdict.keys.includes(key), `${id}/${key} mapped to ${verdict.keys}`);
      assert.ok(verdict.message.includes(D.MISTAKES[key].message));
      /* Only interchangeable variants (the date-format family) may share a value. */
      if (verdict.keys.length > 1) assert.ok(verdict.keys.every(k => ['isoOnly', 'noSlashDates', 'swapped'].includes(k)), `${id}/${key} is ambiguous: ${verdict.keys}`);
    }
  }
});

test('real wrong queries get the matching feedback', async () => {
  const judge = D.answers();
  const value = REFERENCE.value;
  const latestRefunds = "r.version = 1 AND r.status = 'settled'";
  const cases = [
    ['value', 'SELECT SUM(amount) FROM refunds', 'raw'],
    ['orders', 'SELECT COUNT(DISTINCT order_id) FROM refunds', 'raw'],
    ['value', value.replace(latestRefunds, "r.status = 'settled'"), 'noDedupe'],
    ['value', value.replace('r.amount IS NULL THEN good.amount', 'r.amount IS NULL THEN 0'), 'blankZero'],
    ['value', value.replace('r.amount / 100.0', 'r.amount'), 'paise'],
    ['value', value.replace(latestRefunds, 'r.version = 1'), 'statuses'],
    ['value', value.replace("WHERE " + MARCH('paid'), 'WHERE ' + MARCH('placed')), 'orderPeriod'],
    ['value', value.replace("'2026-03-31'", "'2026-03-30'"), 'boundary'],
    ['value', value.replace("AND c.account_type <> 'test'", ''), 'keepTest'],
    ['value', value.replace("AND o.status = 'completed' ", ''), 'keepCancelled'],
    ['value', value.replaceAll('UPPER(TRIM(order_id))', 'order_id').replaceAll('UPPER(TRIM(refund_id))', 'refund_id'), ['rawIds']],
    ['value', value.replace('UPPER(TRIM(o.customer_id))', 'o.customer_id'), 'customerJoin'],
    ['orders', REFERENCE.orders.replace('COUNT(DISTINCT oid)', 'COUNT(*)'), 'partialRows'],
    ['revised', value, 'refundPeriod'],
    ['revised', REFERENCE.revised + ' AND ' + MARCH('paid'), 'bothPeriods']
  ];
  for (const [id, sql, key] of cases) {
    assert.notEqual(sql, REFERENCE[id], key + ' query was not changed');
    const reply = await worker(sql);
    assert.equal(reply.error, undefined, key);
    const verdict = judge.classify(id, reply.results);
    assert.deepEqual(plain(verdict.keys), [key].flat(), `${key}: ${verdict.code} ${verdict.message}`);
  }
});

test('typed-in constants and wrong shapes fail', async () => {
  const judge = D.answers();
  for (const id of SPECS) {
    const answer = truth[0][id].map(v => typeof v === 'number' ? String(v) : `'${v}'`);
    const reply = await worker('SELECT ' + answer.join(', '));
    const verdict = judge.classify(id, reply.results);
    assert.equal(verdict.ok, false, id);
    assert.equal(verdict.code, 'overfit', id);
    assert.equal(judge.classify(id, (await worker('SELECT order_id, amount, status FROM orders')).results).code, 'shape');
    assert.equal(judge.classify(id, (await worker('SELECT NULL')).results).code, 'shape');
  }
  assert.equal(judge.classify('value', (await worker('SELECT 123')).results).code, 'unknown');
});

test('only one read-only statement runs', async () => {
  const refused = [
    'DELETE FROM orders', 'UPDATE orders SET amount = 0', 'INSERT INTO stores VALUES (1,2,3,4)', 'DROP TABLE orders',
    'CREATE TABLE x (a)', 'PRAGMA query_only=OFF', "ATTACH 'x' AS y", 'WITH x AS (SELECT 1) DELETE FROM orders',
    'WITH x AS (SELECT 1) UPDATE orders SET amount = 0', 'WITH x AS (SELECT 1) DELETE FROM orders RETURNING *',
    'SELECT 1; DELETE FROM orders', 'SELECT 1; SELECT 2', "SELECT '--'; DROP TABLE orders", '/* SELECT */ DELETE FROM orders', 'x'.repeat(9000), ''
  ];
  for (const sql of refused) assert.ok((await worker(sql)).error, 'accepted: ' + sql.slice(0, 60));
  for (const sql of ['SELECT 1;', "-- note; here\nSELECT ';' AS a;  ", 'with a as (select 1) select * from a']) assert.equal((await worker(sql)).error, undefined, sql);
  const after = await worker('SELECT COUNT(*) FROM orders', [SEEDS.main]);
  assert.equal(after.results[0].rows[0][0], sets[0].orders.length);
});

test('displayed rows are capped', async () => {
  const reply = await worker('SELECT * FROM orders', [SEEDS.main], 5000);
  assert.equal(reply.results[0].rows.length, 200);
  assert.equal(reply.results[0].truncated, true);
});

test('no answer can be read from the text, and nothing gives the method away', () => {
  const copy = JSON.stringify([D.BRIEF, D.QUESTIONS, D.TABLES, D.FORMAT_NOTE, D.HEADLINES, D.REVISED, D.CHECKLIST]).replace(/,(?=\d{3})/g, '');
  for (const t of truth) {
    for (const n of [t.value[0], t.orders[0], t.revised[0], t.store[1]]) assert.ok(!copy.includes(String(Math.round(n))), 'found ' + n);
    assert.ok(!copy.includes(t.rate[0].toFixed(1)));
  }
  for (const store of sets[0].stores.slice(1)) assert.ok(!copy.includes(store.store_name) && !copy.includes(store.store_id));
});

test('new files follow the house rules and index.html loads them', () => {
  for (const name of ['messy-project.js', 'messy-project-data.js', 'messy-project-worker.js', 'messy-project.css']) {
    const source = read(name);
    assert.ok(!source.includes('\u2014'), name + ' has an em dash');
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(source), name);
  }
  const html = read('classic.html');
  for (const tag of ['href="./messy-project.css?v=1"', 'src="./messy-project-data.js?v=1"', 'src="./messy-project.js?v=1"']) assert.equal(html.split(tag).length, 2, tag);
});

/* ---------- the page script, run against a minimal DOM ---------- */

function page({ store = new Map(), broken = false, confirm = true } = {}) {
  const document = { activeElement: null };
  class Node {
    constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.own = ''; this.value = ''; this.id = ''; }
    set textContent(v) { this.own = String(v); this.children = []; }
    get textContent() { return this.own + this.children.map(c => c.textContent).join('\n'); }
    append(...nodes) { for (const n of nodes) { n.parent = this; this.children.push(n); } }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
    after(node) { const list = this.parent.children; node.parent = this.parent; list.splice(list.indexOf(this) + 1, 0, node); }
    setAttribute(k, v) { this.attributes[k] = String(v); }
    getAttribute(k) { return this.attributes[k] ?? null; }
    removeAttribute(k) { delete this.attributes[k]; }
    addEventListener(type, fn) { (this.listeners ||= {})[type] = fn; }
    all() { return [this, ...this.children.flatMap(c => c.all())]; }
    querySelector(selector) { const key = /data-key="(.*)"/.exec(selector)[1]; return this.all().find(n => n.attributes['data-key'] === key) || null; }
    focus() { document.activeElement = this; }
    showModal() { this.open = true; }
    close() { this.open = false; this.listeners.close(); }
    click() { if (this.tag === 'a') downloads.push({ name: this.download, blob: blobs.at(-1) }); else this.onclick?.(); }
  }
  const body = new Node('body'), dashboard = new Node('section'), career = new Node('section');
  dashboard.id = 'app-dashboard'; career.id = 'analystCareer';
  body.append(dashboard); dashboard.append(career);
  const blobs = [], downloads = [];
  Object.assign(document, { body, createElement: tag => new Node(tag), getElementById: id => body.all().find(n => n.id === id) || null });
  const localStorage = {
    getItem: k => { if (broken) throw Error('denied'); return store.get(k) ?? null; },
    setItem: (k, v) => { if (broken) throw Error('quota'); store.set(k, v); },
    removeItem: k => { if (broken) throw Error('denied'); store.delete(k); }
  };
  class Worker {
    postMessage({ sql, seeds, limit }) { worker(sql, seeds, limit).then(data => this.onmessage({ data })); }
    terminate() {}
  }
  const context = vm.createContext({ document, localStorage, Worker, setTimeout, clearTimeout, Blob,
    URL: { createObjectURL: blob => { blobs.push(blob); return 'blob:x'; }, revokeObjectURL() {} } });
  context.window = context;
  context.confirm = () => confirm;
  run(context, 'messy-project-data.js');
  run(context, 'messy-project.js');
  const find = key => body.querySelector(`data-key="${key}"`);
  const byText = label => body.all().find(n => n.tag === 'button' && n.own === label);
  const dialog = document.getElementById('messyProject');
  const live = () => dialog.all().find(n => n.attributes.role === 'status').textContent;
  const settle = async () => { for (let i = 0; i < 400 && dialog.all().some(n => n.attributes['aria-busy']); i++) await new Promise(r => setTimeout(r, 25)); };
  const type = (key, value) => { const n = find(key); assert.ok(n, 'no field ' + key); n.value = value; n.oninput(); };
  const press = async key => { const n = find(key); assert.ok(n, 'no control ' + key); n.click(); await settle(); };
  return { store, document, dashboard, dialog, find, byText, live, type, press, downloads };
}
const KEY = 'avighna-messy-project-v1';

test('the whole project can be worked through, saved, exported and reset', async () => {
  const app = page();
  assert.equal(app.dashboard.children[1].id, 'messyProjectCard', 'card sits after the career month');
  app.byText('Open the refund review').click();
  assert.equal(app.dialog.open, true);
  await app.press('ask-blank');
  assert.match(app.live(), /Isha replied/);
  await app.press('tab-data');
  await app.press('tab-query');
  assert.equal(app.find('editor').value, '', 'no starter query or comment');

  await app.press('tab-report');
  app.type('draft1', 'word '.repeat(30));
  await app.press('send');
  assert.match(app.live(), /Verify these numbers/);

  await app.press('tab-query');
  app.type('editor', 'DELETE FROM orders');
  await app.press('run');
  assert.match(app.live(), /read-only/);
  app.type('editor', 'SELECT 1');
  await app.press('check-value');
  assert.match(app.live(), /Not matching|typed-in/);
  app.type('editor', REFERENCE.value);
  await app.press('run');
  assert.match(app.live(), /1 row returned/);
  app.type('name', 'march money');
  await app.press('save');
  for (const id of ['value', 'orders', 'rate', 'store']) {
    app.type('editor', REFERENCE[id]);
    await app.press('check-' + id);
    assert.match(app.live(), /Verified on this export/, id);
  }
  assert.equal(app.find('check-revised'), null, 'the changed requirement is not shown before the reply');

  await app.press('tab-report');
  app.type('draft1', 'too short');
  await app.press('send');
  assert.match(app.live(), /at least 25 words/);
  app.type('draft1', 'first draft '.repeat(15));
  await app.press('send');
  assert.match(app.dialog.textContent, /busier than other stores/);
  await app.press('copy');
  await app.press('finish');
  assert.match(app.live(), /changed requirement first/);
  await app.press('to-revised');
  app.type('editor', REFERENCE.value);
  await app.press('check-revised');
  assert.match(app.live(), /requirement has changed/);
  app.type('editor', REFERENCE.revised);
  await app.press('check-revised');
  assert.match(app.live(), /Verified on this export/);
  await app.press('tab-report');
  app.type('draft2', 'second draft '.repeat(15));
  await app.press('finish');
  assert.match(app.dialog.textContent, /a self-check, not a grade/);
  const box = app.find('box-0');
  box.checked = true;
  box.onchange();

  await app.press('export');
  assert.equal(app.downloads[0].name, 'refund-review.txt');
  const exported = await app.downloads[0].blob.text();
  for (const part of ['To Isha', 'march money', 'ROW_NUMBER', String(truth[0].value[0]), 'FIRST DRAFT', 'first draft', 'SECOND DRAFT', 'second draft', '[x] ', 'REPLY FROM DEV']) assert.ok(exported.includes(part), 'export lacks ' + part);

  assert.deepEqual([...app.store.keys()], [KEY]);
  const again = page({ store: app.store });
  again.byText('Resume the refund review').click();
  assert.equal(again.find('draft2').value, 'second draft '.repeat(15));
  assert.equal(again.find('box-0').checked, true);

  const kept = page({ store: app.store, confirm: false });
  kept.byText('Resume the refund review').click();
  await kept.press('reset');
  assert.ok(app.store.has(KEY), 'cancelled reset keeps work');
  await again.press('reset');
  assert.equal(app.store.has(KEY), false);
  assert.ok(again.find('ask-blank'), 'back at the start');
});

test('broken or unavailable storage is reported and does not stop the project', async () => {
  const denied = page({ broken: true });
  denied.byText('Open the refund review').click();
  await denied.press('ask-blank');
  assert.match(denied.dialog.textContent, /Keep this tab open/);
  for (const saved of ['{not json', 'null', '[]', '{"saved":[null,3],"accepted":{"value":{}},"checks":"x","asked":["nope"],"tab":"zz"}']) {
    const app = page({ store: new Map([[KEY, saved]]) });
    (app.byText('Open the refund review') || app.byText('Resume the refund review')).click();
    assert.ok(app.find('ask-blank'), saved);
  }
});
