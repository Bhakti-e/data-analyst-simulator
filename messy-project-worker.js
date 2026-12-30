/* Read-only SQLite over the capstone tables. One query per worker; the page terminates it. */
importScripts('./sql-asm.js', './messy-project-data.js?v=1');

const D = self.AvighnaMessyData;

function assertReadOnly(sql) {
  if (typeof sql !== 'string' || sql.length > 8000) throw Error('Use one read-only SELECT or WITH query, up to 8,000 characters.');
  /* Blank out comments and quoted text so they cannot hide or imitate a second statement. */
  const bare = sql.replace(/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`|\[[^\]]*\]/g, ' ').trim();
  if (!/^(?:select|with)\b/i.test(bare)) throw Error('Use one read-only SELECT or WITH query, up to 8,000 characters.');
  if (/;[\s;]*[^\s;]/.test(bare)) throw Error('Run one statement at a time.');
}

function load(SQL, data) {
  const db = new SQL.Database();
  db.run('BEGIN');
  for (const table of D.TABLES) {
    const names = table.columns.map(c => c[0]);
    db.run('CREATE TABLE ' + table.name + ' (' + table.columns.map(c => c[0] + ' ' + c[1]).join(', ') + ')');
    const insert = db.prepare('INSERT INTO ' + table.name + ' VALUES (' + names.map(() => '?').join(', ') + ')');
    try { for (const row of data[table.name]) insert.run(names.map(n => row[n])); } finally { insert.free(); }
  }
  db.run('COMMIT');
  db.run('PRAGMA query_only=ON;');
  return db;
}

function query(db, sql, limit) {
  const stmt = db.prepare(sql);
  try {
    const columns = stmt.getColumnNames(), rows = [];
    if (!columns.length) throw Error('The query must return result columns.');
    while (rows.length < limit && stmt.step()) rows.push(stmt.get().map(v => typeof v === 'string' ? v.slice(0, 2000) : v instanceof Uint8Array ? '[binary data]' : v));
    return { columns, rows, truncated: rows.length === limit && stmt.step() };
  } finally { stmt.free(); }
}

onmessage = async ({ data: { sql, seeds, limit } }) => {
  try {
    assertReadOnly(sql);
    const SQL = await initSqlJs();
    const cap = Math.min(Math.max(1, limit | 0), 200);
    const results = seeds.slice(0, 2).map(seed => {
      const db = load(SQL, D.generate(seed));
      try { return query(db, sql, cap); } finally { db.close(); }
    });
    postMessage({ results });
  } catch (error) { postMessage({ error: String(error?.message || error) }); }
};
