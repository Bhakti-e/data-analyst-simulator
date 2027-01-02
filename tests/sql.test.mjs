import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { read, run, slice, loadLedger } from './helpers-ledger.mjs';

const initSqlJs = createRequire(import.meta.url)('../sql-asm.js');

// Runs one statement through the shipped career SQL worker, including its CSV parser.
async function query(csv, sql) {
  let reply;
  const worker = run(read('career-sql-worker.js'), {
    importScripts: () => {}, initSqlJs,
    postMessage: message => { reply = message; }
  });
  await worker.onmessage({ data: { csv, sql } });
  assert.equal(reply.error, undefined, reply.error);
  assert.equal(reply.columns.length, 1, sql);
  assert.equal(reply.rows.length, 1, sql);
  return reply.rows[0][0];
}

async function checkStep({ name, sql, base, changed, tolerance }) {
  const close = (actual, expected) => Math.abs(actual - expected) <= tolerance;
  for (const sample of [base, changed]) {
    const actual = await query(sample.csv, sql);
    assert.ok(close(actual, sample.value), name + ': got ' + actual + ', expected ' + sample.value);
  }
  const constant = await query(changed.csv, 'SELECT ' + base.value);
  assert.equal(close(constant, changed.value), false, name + ': a hardcoded answer passes the changed data');
}

const careerQueries = {
  5: 'SELECT COUNT(DISTINCT order_id) FROM case_source',
  6: "SELECT SUM(event_count) FROM case_source WHERE match_status='Unmatched or ambiguous'",
  12: "SELECT (SELECT amount FROM case_source WHERE line='Finance control total') - (SELECT amount FROM case_source WHERE line='Processed total')",
  18: "SELECT 100.0 * SUM(CASE WHEN cohort='Complete over 48h' THEN refunded_orders ELSE 0 END) / SUM(CASE WHEN cohort LIKE 'Complete%' THEN refunded_orders ELSE 0 END) FROM case_source"
};

test('career month SQL cases follow the data', async () => {
  const { checks } = run(slice(read('career-month.js'), 'const sqlCrosschecks=', 'const crosschecked=') + ';globalThis.checks=sqlCrosschecks;');
  const cases = JSON.parse(read('career-cases.json'));
  assert.deepEqual(Object.keys(checks), Object.keys(careerQueries), 'add a reference query for each SQL case');
  for (const [day, sql] of Object.entries(careerQueries)) {
    const job = cases.find(entry => entry.day === Number(day));
    await checkStep({
      name: 'day ' + day, sql, tolerance: job.measure.tolerance ?? 0.0001,
      base: { csv: job.csv, value: job.measure.answer },
      changed: { csv: checks[day].data, value: checks[day].answer }
    });
  }
});

const workdayQueries = {
  'Count the raw source rows, including duplicates': 'SELECT COUNT(*) FROM case_source',
  'Count extra repeated rows beyond the number of distinct order IDs': 'SELECT COUNT(*) - COUNT(DISTINCT order_id) FROM case_source',
  'Calculate the percentage of unique eligible orders that were refunded': "SELECT 100.0 * SUM(status='Refunded') / COUNT(*) FROM (SELECT DISTINCT order_id, status FROM case_source WHERE status IN ('Paid','Refunded'))",
  'Calculate total refunded amount (INR), removing exact duplicate records': "SELECT SUM(amount) FROM (SELECT DISTINCT order_id, amount, status FROM case_source) WHERE status='Refunded'",
  'Recalculate the gross eligible total from the incomplete extract (unique records)': "SELECT SUM(amount) FROM (SELECT DISTINCT * FROM case_source) WHERE status IN ('Paid','Refunded')",
  'Count extra repeated support ticket rows': 'SELECT COUNT(*) - COUNT(DISTINCT ticket_id) FROM case_source',
  'Count distinct closed tickets missing first-response time': "SELECT COUNT(DISTINCT ticket_id) FROM case_source WHERE status='Closed' AND first_response_min IS NULL",
  'Count eligible closed support tickets': "SELECT COUNT(DISTINCT ticket_id) FROM case_source WHERE status='Closed' AND first_response_min IS NOT NULL",
  'Calculate the percentage of eligible support tickets over 60 minutes': "SELECT 100.0*SUM(first_response_min>60)/COUNT(*) FROM (SELECT DISTINCT ticket_id,first_response_min FROM case_source WHERE status='Closed' AND first_response_min IS NOT NULL)"
};

test('analyst workday SQL steps follow the data', async () => {
  // The analyst track is the first branch of the tasks list; "]:[" starts the developer one.
  const source = slice(read('workday.js'), 'const CSV=', '\n]:[');
  const { tasks } = run('const analyst=true;\n' + source + '\n]:[];globalThis.tasks=tasks;');
  const steps = tasks.flatMap(task => task.steps).filter(step => step.type === 'sql');
  assert.deepEqual(Array.from(steps, step => step.title), Object.keys(workdayQueries), 'add a reference query for each SQL step');
  for (const step of steps) {
    await checkStep({
      name: step.title, sql: workdayQueries[step.title], tolerance: 0.015,
      base: { csv: step.source, value: step.value },
      changed: { csv: step.alt, value: step.altValue }
    });
  }
});

test('day 1 rejects a query that hardcodes the number of distinct orders', async () => {
  const { Kn, Dc } = loadLedger();
  const SQL = await initSqlJs();
  // The changed ledger exactly as the shipped Run handler builds it.
  const build = slice(read('analyst.bundle.js'), 'let t=[...Rn,', ',n=await Qp(s,t)').replace('let t=', '');
  const ledger = Kn(false), changed = run('globalThis.t=' + build, { Rn: ledger }).t;
  const answer = (rows, sql) => {
    const db = new SQL.Database();
    db.run('CREATE TABLE orders (order_id INTEGER)');
    for (const row of rows) db.run('INSERT INTO orders VALUES (?)', [row.order_id]);
    const value = db.exec(sql)[0].values[0][0];
    db.close();
    return value;
  };
  const counted = 'SELECT COUNT(*) - COUNT(DISTINCT order_id) FROM orders';
  for (const rows of [ledger, changed]) assert.equal(answer(rows, counted), Dc(0, rows));
  assert.equal(answer(ledger, 'SELECT COUNT(*)-48 FROM orders'), Dc(0, ledger));
  assert.notEqual(answer(changed, 'SELECT COUNT(*)-48 FROM orders'), Dc(0, changed));
  assert.notEqual(answer(changed, 'SELECT ' + Dc(0, ledger)), Dc(0, changed));
  // The added order must not be the next ID in sequence, or the highest ID stands in for the distinct count.
  const highest = 'SELECT COUNT(*)-MAX(order_id) FROM orders';
  assert.equal(answer(ledger, highest), Dc(0, ledger));
  assert.notEqual(answer(changed, highest), Dc(0, changed));
  // Counting the orders that repeat is not counting the extra rows: one order can repeat more than once.
  const repeated = 'SELECT COUNT(*) FROM (SELECT order_id FROM orders GROUP BY order_id HAVING COUNT(*)>1)';
  assert.equal(answer(ledger, repeated), Dc(0, ledger));
  assert.notEqual(answer(changed, repeated), Dc(0, changed));
});
