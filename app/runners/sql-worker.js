/* Runs one learner query on a throwaway SQLite copy of the ledger, then on the changed test copy.
   The run hints come from the shipped onboarding.js, which only defines functions when there is no page.
   day is the shipped index: 0 and 2 want one number, 1 wants category and amount. */
self.window = self;
importScripts('../../sql-asm.js', '../../onboarding.js');

const LIMIT = 100;

const ORDERS = [{
  name: 'orders',
  columns: [['order_id', 'INTEGER'], ['category', 'TEXT'], ['region', 'TEXT'], ['amount', 'INTEGER'], ['refunded', 'INTEGER']]
}];
const ledgerTables = rows => [{ ...ORDERS[0], rows: rows.map(row => ORDERS[0].columns.map(([name]) => row[name])) }];

// Each column is [name, type]; rows are lists in the same order.
function query(SQL, tables, sql) {
  const db = new SQL.Database();
  try {
    db.run('BEGIN');
    for (const table of tables) {
      db.run('CREATE TABLE ' + table.name + ' (' + table.columns.map(([name, type]) => name + ' ' + type).join(', ') + ')');
      const insert = db.prepare('INSERT INTO ' + table.name + ' VALUES (' + table.columns.map(() => '?').join(',') + ')');
      for (const row of table.rows) insert.run(row);
      insert.free();
    }
    db.run('COMMIT');
    db.run('PRAGMA query_only = ON');
    let columns = [], result = [], truncated = false, statements = 0, selects = 0;
    for (const statement of db.iterateStatements(sql)) {
      statements++;
      const names = statement.getColumnNames();
      if (!names.length) { statement.step(); continue; }
      selects++;
      columns = names; result = []; truncated = false;
      while (result.length < LIMIT && statement.step()) {
        result.push(statement.get().map(value => typeof value === 'string' ? value.slice(0, 500) : value instanceof Uint8Array ? '[binary data]' : value));
      }
      if (result.length === LIMIT && statement.step()) truncated = true;
    }
    return { columns, rows: result, truncated, statements, selects };
  } finally {
    db.close();
  }
}

let engine;
// Two columns of category and number, one row each, as an object. Anything else is null.
function grouped(rows) {
  const ok = rows.length > 0 && rows.length <= 30 && rows.every(row => row.length === 2 && typeof row[0] === 'string' && Number.isFinite(row[1]))
    && new Set(rows.map(row => row[0])).size === rows.length;
  return ok ? Object.fromEntries(rows) : null;
}
const answerOf = (day, rows) => day === 1 ? grouped(rows) : rows.length === 1 && rows[0].length === 1 ? rows[0][0] : null;

const NOTHING = 'There is no query to run yet. Write a SELECT below the comment.';
const READ_ONLY = what => 'The ' + what + ' is read-only here. Use a SELECT query and leave the data as it is.';

self.onmessage = async ({ data: { id, sql, day = 0, ledger, changed, triple, tables } }) => {
  const guide = self.AvighnaOnboarding;
  try {
    engine ??= initSqlJs();
    const SQL = await engine;
    const run = query(SQL, tables ?? ledgerTables(ledger), sql);
    if (!run.statements) {
      self.postMessage({ id, error: '', hint: NOTHING });
      return;
    }
    if (tables) {
      // The query days judge on the page; the worker only runs the query on both copies.
      let changedRows = null;
      try { changedRows = query(SQL, changed, sql).rows; } catch { changedRows = null; }
      self.postMessage({ id, columns: run.columns, rows: run.rows, truncated: run.truncated, statements: run.selects, changedRows });
      return;
    }
    const hint = guide.runHint({ day, mode: 'sql', rows: run.rows, actual: answerOf(day, run.rows), ledger });
    let changedRows = null, tripleAnswer;
    if (!hint) {
      try { changedRows = query(SQL, ledgerTables(changed), sql).rows; } catch { changedRows = null; }
      if (triple) try { tripleAnswer = answerOf(day, query(SQL, ledgerTables(triple), sql).rows); } catch { tripleAnswer = null; }
    }
    self.postMessage({ id, columns: run.columns, rows: run.rows, truncated: run.truncated, statements: run.selects, hint, changedRows, changedAnswer: changedRows && answerOf(day, changedRows), tripleAnswer });
  } catch (error) {
    const message = String(error?.message ?? error);
    const columns = tables ? tables.flatMap(table => table.columns.map(column => column[0])) : Object.keys(ledger[0]);
    const unknown = tables && /no such table: (\S+)/i.exec(message);
    const hint = /readonly database/i.test(message) ? READ_ONLY(tables ? 'data' : 'ledger')
      : unknown ? 'There is no table called ' + unknown[1] + '. The tables here are ' + tables.map(table => table.name).join(' and ') + '.'
      : guide.errorHint(message, { mode: 'sql', columns });
    self.postMessage({ id, error: message, hint });
  }
};
