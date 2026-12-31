import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { read, run, slice, loadLedger, loadReview } from './helpers-ledger.mjs';
import * as day from '../app/modules/day1.js';
import * as codeTask from '../app/tasks/code.js';
import * as store from '../app/store.js';

const initSqlJs = createRequire(import.meta.url)('../sql-asm.js');
const review = loadReview().window.AvighnaAuditReview;
const ledger = day.buildLedger();
const changed = day.changedLedger(ledger);
const plain = value => JSON.parse(JSON.stringify(value));

/* Runs the real worker file, which pulls in the shipped onboarding.js for its hints. */
async function worker(sql) {
  let reply, context;
  context = run('', {
    initSqlJs, Uint8Array,
    postMessage: message => { reply = message; },
    importScripts: (...names) => {
      for (const name of names) if (!name.includes('sql-asm')) run(read(name.replace('../../', '')), context);
    }
  });
  context.self = context;
  run(read('app/runners/sql-worker.js'), context);
  await context.onmessage({ data: { id: 1, sql, ledger, changed } });
  return plain(reply);
}
const judge = async sql => day.judgeRun(sql, await worker(sql), changed);

const GOOD = 'SELECT COUNT(*) - COUNT(DISTINCT order_id) FROM orders';

test('the rebuilt ledger equals the shipped day 1 ledger; the changed test copy has its own pinned rows', () => {
  const shipped = loadLedger();
  assert.deepEqual(plain(ledger), plain(shipped.Kn(false)));
  assert.deepEqual(Object.keys(ledger[0]), [...day.COLUMNS]);
  assert.equal(day.extraRows(ledger), shipped.Dc(0, shipped.Kn(false)));
  // Pinned here: order 1 is listed three times, so repeated orders (5) and extra rows (6) differ.
  assert.deepEqual(plain(changed.slice(0, 51)), plain(ledger));
  assert.deepEqual(plain(changed.slice(51)), plain([ledger[0], ledger[0], ledger[1], { ...ledger[2], order_id: 1049 }]));
  assert.equal(day.extraRows(changed), 6);
  assert.equal(day.repeatedOrders(changed), 5);
});

test('correct queries pass, written in different ways', async () => {
  for (const sql of [
    day.STARTER + GOOD + ';',
    'SELECT SUM(n - 1) AS extra FROM (SELECT COUNT(*) AS n FROM orders GROUP BY order_id)',
    'WITH once AS (SELECT DISTINCT order_id FROM orders) SELECT (SELECT COUNT(*) FROM orders) - COUNT(*) FROM once'
  ]) {
    const result = await judge(sql);
    assert.equal(result.kind, 'pass', sql + ' ' + result.hint);
    assert.equal(result.value, 3);
    assert.equal(result.headline, 'Verified: 3 extra rows');
  }
});

test('shortcuts that give 3 today fail on the changed ledger', async () => {
  const orders = await judge('SELECT COUNT(*) FROM (SELECT order_id FROM orders GROUP BY order_id HAVING COUNT(*)>1)');
  assert.deepEqual(orders.rows, [[3]]);
  assert.equal(orders.pass, false);
  assert.equal(orders.hint, day.ORDERS_NOT_ROWS);
  for (const sql of ['SELECT 3', 'SELECT COUNT(*)-48 FROM orders']) {
    const result = await judge(sql);
    assert.deepEqual(result.rows, [[3]], sql);
    assert.equal(result.pass, false, sql);
    assert.equal(result.hint, day.CHANGED_NOTE, sql);
    assert.equal(result.value, null);
  }
});

test('run hints are the shipped ones, and failures are specific', async () => {
  const shipped = run(read('onboarding.js'), { window: {} }).window.AvighnaOnboarding;
  for (const sql of ['SELECT COUNT(*) FROM orders', 'SELECT COUNT(DISTINCT order_id) FROM orders', 'SELECT 7', "SELECT 'x'", 'SELECT 1 WHERE 0']) {
    const reply = await worker(sql);
    const actual = reply.rows.length === 1 && reply.rows[0].length === 1 ? reply.rows[0][0] : null;
    assert.equal(reply.hint, shipped.runHint({ day: 0, mode: 'sql', rows: reply.rows, actual, ledger }), sql);
    assert.ok(reply.hint, sql);
  }
  for (const sql of ['SELEC 1', 'SELECT * FROM sales', 'SELECT price FROM orders']) {
    const reply = await worker(sql);
    assert.equal(reply.hint, shipped.errorHint(reply.error, { mode: 'sql', columns: [...day.COLUMNS] }), sql);
    assert.equal((await judge(sql)).kind, 'error');
  }
  assert.match((await worker('DELETE FROM orders')).hint, /read-only/);
  assert.match((await worker('-- only a comment')).hint, /no query to run/);
});

test('exploring gets a neutral answer, not a failure', async () => {
  const all = await judge('SELECT * FROM orders');
  assert.equal(all.kind, 'explore');
  assert.equal(all.headline + '. ' + all.hint, '51 rows, 5 columns. When you are ready, return one number.');
  assert.equal((await judge('SELECT order_id FROM orders WHERE order_id < 3')).headline, '2 rows, 1 column');
  assert.equal((await judge('SELECT 1, 2')).headline, '1 row, 2 columns');
  assert.equal((await judge('SELECT a.order_id FROM orders a, orders b')).headline, 'More than 100 rows, 1 column');
  assert.equal((await judge('SELECT 7')).kind, 'fail');
  assert.equal(day.restore({ v: 1, run: all }).run.kind, 'explore');
});

test('the worked example shows two counts and leaves the step between them to the learner', async () => {
  const example = day.HINTS[2];
  assert.equal(day.HINTS.length, 3);
  assert.doesNotMatch(JSON.stringify(day.HINTS), /\border_id\b|FROM orders/i);
  const queries = example.code.split(';').map(q => q.trim()).filter(Boolean);
  assert.equal(queries.length, 2);
  assert.doesNotMatch(example.code, /\)\s*-\s*/);
  assert.match(example.text, /4 and 3/);
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run('CREATE TABLE badge_scans (scan_id INTEGER)');
  for (const id of [7, 8, 8, 9]) db.run('INSERT INTO badge_scans VALUES (?)', [id]);
  assert.deepEqual(queries.map(q => db.exec(q)[0].values[0][0]), [4, 3]);
  db.close();
});

test('the worked example opens only after one run', async () => {
  const work = act(day.initialState(), { type: 'start' }, { type: 'beginWork' }, { type: 'hint' }, { type: 'hint' }, { type: 'hint' });
  assert.equal(work.hintsShown, 2);
  assert.equal(day.hintLocked(work), true);
  const ran = act(work, { type: 'ran', run: await judge('SELEC') });
  assert.equal(day.hintLocked(ran), false);
  assert.equal(act(ran, { type: 'hint' }).hintsShown, 3);
});

test('a restored result needs a whole number as its verified value', async () => {
  const s = await journey();
  for (const value of [undefined, null, '3', 3.5, NaN]) {
    const restored = day.restore({ ...plain(s.approved), verified: { ...plain(s.approved.verified), value } });
    assert.equal(restored.verified, null, String(value));
    assert.equal(restored.status, 'draft');
    assert.equal(restored.mail.length, 0);
  }
});

test('wording that may contradict the chosen step needs an explicit tick before sending', async () => {
  const s = await journey();
  const risky = act(s.passed, { type: 'writeMessage' }, { type: 'message', text: 'There are 3 extra rows, I will delete them from the ledger today.' },
    { type: 'choose', choice: 'check' }, { type: 'submit' });
  assert.equal(risky.status, 'review');
  assert.equal(day.warnings(risky, review).length, 1);
  assert.equal(act(risky, { type: 'finish' }), risky);
  assert.equal(act(risky, { type: 'matches', on: true }, { type: 'finish' }).status, 'approved');
  assert.equal(act(risky, { type: 'matches', on: true }, { type: 'message', text: 'edited' }).matches, false);
  assert.equal(day.warnings(s.review, review).length, 0);
});

test('the model email waits for a tick or a request', async () => {
  const s = await journey();
  assert.equal(s.review.example, false);
  assert.equal(act(s.review, { type: 'example' }).example, true);
  const ticked = act(s.review, { type: 'tick', label: 'x', on: true });
  assert.equal(ticked.example, true);
  assert.equal(act(ticked, { type: 'tick', label: 'x', on: false }).example, true);
});

test('Vikram credits only what was checked, and each fix reads on its own', () => {
  assert.equal(day.approvalText.split('.').slice(0, 1)[0], 'The count matches your query, and I agree with the next step you selected');
  assert.doesNotMatch(day.approvalText, /approved|finance/i);
  const lines = day.replyLines(review, { unmet: ['choice', 'count', 'detail'], choice: '' });
  assert.equal(lines.length, 3);
  for (const line of lines) assert.doesNotMatch(line, /^That /);
  assert.equal(day.wrapTitle(ledger), 'You stopped a report with 3 repeated rows');
  assert.doesNotMatch(day.businessChange(ledger), /3,610|₹/);
});

test('a change past the query limit is refused and reported, never cut', async () => {
  const { EditorState } = await import('../editor-engine.js');
  let refused = 0;
  let state = EditorState.create({ doc: 'SELECT 1', extensions: [codeTask.limitDocument(EditorState, () => refused++)] });
  state = state.update({ changes: { from: 8, insert: 'x'.repeat(day.QUERY_LIMIT) } }).state;
  assert.equal(state.doc.toString(), 'SELECT 1');
  assert.equal(refused, 1);
  state = state.update({ changes: { from: 8, insert: 'x'.repeat(day.QUERY_LIMIT - 8) } }).state;
  assert.equal(state.doc.length, day.QUERY_LIMIT);
  assert.equal(refused, 1);
});

/* ---------- State ---------- */

const act = (state, ...actions) => actions.reduce((s, a) => day.reduce(s, a, review), state);
const EMAIL = 'Hi Vikram, there are 3 extra rows from repeated order IDs, please have finance check them.';

async function journey() {
  const stages = { fresh: day.initialState() };
  stages.brief = act(stages.fresh, { type: 'start' });
  stages.work = act(stages.brief, { type: 'beginWork' });
  stages.failed = act(stages.work, { type: 'ran', run: await judge('SELECT COUNT(*) FROM orders') });
  stages.passed = act(stages.failed, { type: 'edit', query: GOOD }, { type: 'ran', run: await judge(GOOD) });
  stages.send = act(stages.passed, { type: 'writeMessage' }, { type: 'message', text: EMAIL }, { type: 'choose', choice: 'delete' });
  stages.revise = act(stages.send, { type: 'submit' });
  stages.review = act(stages.revise, { type: 'revise' }, { type: 'choose', choice: 'check' }, { type: 'submit' });
  assert.equal(day.warnings(stages.review, review).length, 0);
  assert.equal(act(stages.review, { type: 'finish' }), stages.review, 'the matching tick is always needed');
  stages.approved = act(stages.review, { type: 'matches', on: true }, { type: 'finish' });
  stages.wrap = act(stages.approved, { type: 'wrap' });
  return stages;
}

test('the day moves from welcome to wrap-up, with a revision on the way', async () => {
  const s = await journey();
  assert.equal(s.brief.view, 'brief');
  assert.equal(s.work.view, 'work');
  assert.equal(s.failed.verified, null);
  assert.equal(s.passed.verified.value, 3);
  assert.equal(s.send.view, 'send');
  assert.equal(s.revise.view, 'feedback');
  assert.equal(s.revise.status, 'revise');
  assert.deepEqual(plain(s.revise.mail.at(-1).unmet), ['choice']);
  const lines = day.replyLines(review, s.revise.mail.at(-1));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /Delete the repeated rows.*destroys the record/);
  assert.equal(s.review.status, 'review');
  assert.equal(s.review.view, 'send');
  assert.equal(s.review.mail.length, 2, 'nothing is sent until self-review is finished');
  assert.equal(s.approved.status, 'approved');
  assert.equal(s.approved.mail.length, 4);
  assert.equal(s.approved.mail.at(-1).approved, true);
  assert.equal(s.wrap.view, 'wrap');
  assert.deepEqual(plain(act(s.wrap, { type: 'reset' })), plain(day.initialState()));
});

test('steps cannot be skipped', async () => {
  const s = await journey();
  assert.equal(act(s.fresh, { type: 'beginWork' }), s.fresh);
  for (const view of ['send', 'feedback', 'wrap']) assert.equal(day.reachable(s.work, view), false, view);
  assert.equal(act(s.work, { type: 'writeMessage' }), s.work);
  assert.equal(act(s.work, { type: 'submit' }), s.work);
  assert.equal(act(s.send, { type: 'finish' }), s.send, 'finish needs a self-review first');
  assert.equal(act(s.revise, { type: 'wrap' }), s.revise);
  assert.equal(act(s.passed, { type: 'writeMessage' }, { type: 'submit' }).mail.length, 0, 'an empty email is not sent');
  for (const view of ['brief', 'work', 'send', 'feedback']) assert.equal(act(s.wrap, { type: 'go', view }).view, view, view);
});

test('a verified result stays after a wrong run, and is fixed once approved', async () => {
  const s = await journey();
  const wrong = await judge('SELECT COUNT(*) FROM orders');
  const after = act(s.passed, { type: 'ran', run: wrong });
  assert.equal(after.run.pass, false);
  assert.equal(after.verified.value, 3);
  assert.equal(day.primaryAction(after, 'work').id, 'writeMessage');
  const current = act(after, { type: 'edit', query: wrong.sql });
  assert.equal(day.isStale(current), false);
  assert.equal(day.isStale(act(current, { type: 'edit', query: 'SELECT 1' })), true);
  const late = act(s.approved, { type: 'ran', run: await judge('SELECT SUM(n-1) FROM (SELECT COUNT(*) n FROM orders GROUP BY order_id)') });
  assert.equal(late.verified.sql, GOOD);
  assert.equal(act(s.approved, { type: 'message', text: 'changed' }).message, EMAIL);
});

test('every screen has exactly one primary action', async () => {
  const s = await journey();
  const expected = [
    [s.fresh, 'welcome', 'start'], [s.brief, 'welcome', 'continue'], [s.brief, 'brief', 'beginWork'], [s.work, 'work', 'run'],
    [s.failed, 'work', 'run'], [s.passed, 'work', 'writeMessage'], [s.send, 'send', 'submit'], [s.revise, 'feedback', 'revise'],
    [s.review, 'send', 'finish'], [s.approved, 'feedback', 'wrap'], [s.approved, 'work', 'seeReply'], [s.approved, 'send', 'seeReply'],
    [s.wrap, 'wrap', 'export']
  ];
  for (const [state, view, id] of expected) assert.equal(day.primaryAction(state, view).id, id, view);
});

test('every stage survives a reload', async () => {
  const days = [day.makeDay1(review)];
  for (const [name, state] of Object.entries(await journey())) {
    const box = new Map();
    const storage = () => ({ getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: k => box.delete(k) });
    assert.equal(store.save(storage, { v: store.VERSION, current: 'day1', modules: { day1: state } }), true);
    const loaded = store.load(storage, days);
    assert.equal(loaded.ok, true, name);
    assert.deepEqual(plain(loaded.data.modules.day1), plain(state), name);
    assert.deepEqual([...box.keys()], [store.KEY]);
  }
});

test('broken or blocked storage starts fresh without throwing', () => {
  const days = [day.makeDay1(review)];
  const blocked = () => { throw new Error('SecurityError'); };
  assert.deepEqual(store.load(blocked, days), { data: store.fresh(days), ok: false });
  assert.equal(store.save(blocked, store.fresh(days)), false);
  const holding = value => () => ({ getItem: () => value });
  for (const value of [null, '{not json', '7', '{"v":99}', '"text"']) {
    const { damaged, ...loaded } = store.load(holding(value), days);
    assert.deepEqual(loaded, { data: store.fresh(days), ok: true }, String(value));
    // Anything unreadable is reported.
    assert.equal(damaged?.text, value ?? undefined, String(value));
  }
  const odd = day.restore({ v: 1, view: 'wrap', status: 'approved', mail: [{ from: 'vikram', approved: true }, null, 5], run: { sql: 1 }, hintsShown: 99, query: 4 });
  assert.equal(odd.view, 'brief');
  assert.equal(odd.status, 'draft');
  assert.equal(odd.run, null);
  assert.equal(odd.hintsShown, 3);
  assert.equal(odd.query, day.STARTER);
});

test('the export holds the query, email, choice and business change', async () => {
  const s = await journey();
  const text = day.exportText(s.wrap, review, ledger);
  for (const part of [GOOD, EMAIL, review.option('check').label, day.businessChange(ledger), '3 extra rows']) assert.ok(text.includes(part), part);
});

test('the editor colours build from the shipped editor engine', async () => {
  const engine = await import('../editor-engine.js');
  const extension = codeTask.paletteSyntax(engine.oneDark);
  assert.ok(extension.length >= 2);
  engine.EditorState.create({ doc: 'SELECT 1', extensions: [engine.language('sql'), extension] });
  assert.deepEqual(extension.at(-1).value.specs.map(spec => spec.color),
    ['keyword', 'name', 'string', 'number', 'operator', 'comment'].map(kind => 'var(--syn-' + kind + ')'));
  const css = extension.map(part => part.value?.getRules?.()).filter(Boolean).join('\n');
  assert.match(css, /color: var\(--syn-keyword\)/, 'the colour rules must be mounted, not only defined');
  assert.deepEqual(codeTask.paletteSyntax([]), []);
});

/* ---------- Design system and hygiene ---------- */

const files = ['../index.html', ...readdirSync(new URL('../app/', import.meta.url), { recursive: true }).filter(name => /\.(css|js|html)$/.test(name))];
const outsideTokens = files.filter(name => name !== 'tokens.css');
const source = name => read('app/' + name);

test('raw colours appear only in tokens.css', () => {
  const named = /(?:color|background|border|outline|fill|stroke|shadow)[\w-]*\s*:\s*[^;{}\n]*(?<![\w-])(?:white|black|red|green|blue|gr[ae]y|orange|yellow|purple|pink|navy|teal|silver|magenta|cyan)(?![\w-])/i;
  for (const name of outsideTokens) {
    assert.doesNotMatch(source(name), /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/i, name);
    assert.doesNotMatch(source(name), /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/i, name);
    assert.doesNotMatch(source(name), named, name);
  }
});

const bare = css => css.replace(/\/\*[\s\S]*?\*\//g, '');
const rules = css => [...bare(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => [selector.trim(), body]);

test('type stays on the scale and the three weights', () => {
  const tokens = source('tokens.css');
  const sizes = [...tokens.matchAll(/--fs-(\d+):\s*(\d+)px/g)];
  assert.deepEqual(sizes.map(m => Number(m[2])), [13, 15, 17, 20, 26, 32, 48, 64]);
  for (const name of files) {
    for (const [, value] of source(name).matchAll(/(?<![-\w])(?:font-size|fontSize)['"]?\s*:\s*['"]?([^;'"}\n]+)/g)) {
      assert.match(value.trim(), /^(?:var\(--fs-(?:13|15|17|20|26|32|48|64|input)\)|inherit)$/, name + ': ' + value);
    }
    for (const [, value] of source(name).matchAll(/(?<![-\w])(?:font-weight|fontWeight)['"]?\s*:\s*['"]?([^;'"}\n]+)/g)) {
      assert.match(value.trim(), /^(?:var\(--fw-(?:regular|medium|semibold)\)|[456]00(?: [456]00)?|inherit)$/, name + ': ' + value);
    }
    for (const [, value] of source(name).matchAll(/(?<![-\w])font\s*:\s*([^;}\n]+)/g)) assert.equal(value.trim(), 'inherit', name);
  }
});

test('the display face is only used large, and spaced capitals only for short labels', () => {
  assert.match(source('tokens.css'), /--font-display: "Bodoni Moda", "Bodoni 72", Didot, "Playfair Display", Georgia, serif;/);
  assert.match(source('tokens.css'), /--font-label: "Space Mono", "DM Mono", "Andale Mono", ui-monospace, monospace;/);
  assert.equal(bare(source('tokens.css')).match(/@font-face/g).length, 2);
  const css = rules(source('workspace.css'));
  const display = css.filter(([, body]) => body.includes('var(--font-display)'));
  assert.ok(display.length >= 8);
  for (const [selector, body] of display) assert.match(body, /font-size: var\(--fs-(20|26|32|48|64)\)/, selector);
  const labels = css.filter(([, body]) => body.includes('var(--font-label)'));
  assert.equal(labels.length, 1);
  assert.match(labels[0][1], /font-size: var\(--fs-13\)/);
  assert.match(labels[0][1], /text-transform: uppercase/);
  // Sentences stay in the text face.
  for (const sentence of ['.action-note', '.welcome-note', '.caption', '.muted', '.stale', '.from', '.question', '.asked']) {
    assert.ok(!labels[0][0].split(',').some(part => part.trim() === sentence), sentence);
  }
  assert.doesNotMatch(labels[0][0], /\.panel-note(?!\w)/, 'the editor help is a sentence');
  // A heading with a rupee sign is never split across two faces.
  assert.match(source('workspace.css'), /\.has-rupee[^{]*\{[^}]*var\(--font-text\)/);
});

/* The shades sampled from the reference picture. Nothing else may be used. */
const SHADES = ['#041E2A', '#06303C', '#133440', '#134652', '#28505C', '#326771', '#48868E',
  '#F7EEE2', '#EBE4DA', '#E5DBD1', '#D9D3CA', '#CFC7BE', '#C0BCB5', '#AAA7A2',
  '#E97466', '#D95E53', '#D34C44', '#B73232', '#982B30', '#781E2A'];

function palette() {
  const all = rules(source('tokens.css').replace(/@media[^{]+\{\s*:root \{[^}]*\}\s*\}/g, ''));
  const declared = body => Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
  const root = declared(all.find(([selector]) => selector === ':root')[1]);
  const scope = start => declared(all.find(([selector]) => selector.startsWith(start))[1]);
  const scopes = { paper: {}, sea: scope('.bar, '), coral: scope('.actions, '), band: scope('.verdict-pass, ') };
  // What an element inside a scope would compute for a token.
  return (name, token) => {
    const found = { ...root, ...scopes[name] };
    let value = found[token];
    while (value?.startsWith('var(')) value = found[value.slice(6, -1)];
    assert.match(value ?? '', /^#[0-9A-F]{6}$/, name + ' --' + token);
    return value;
  };
}

const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const cross = (marks, backs) => marks.flatMap(mark => backs.map(back => [mark, back]));

test('only the sampled shades are used, and each area takes its own', () => {
  const tokens = bare(source('tokens.css'));
  for (const [hex] of tokens.matchAll(/#[0-9A-Fa-f]{3,8}/g)) assert.ok(SHADES.includes(hex), hex);
  for (const [value] of tokens.matchAll(/rgba?\([^)]*\)/g)) assert.match(value, /^rgba\(4, 30, 42, /, 'scrim and shadow are the deepest sea');
  const of = palette();
  assert.equal(of('paper', 'color-canvas'), '#D9D3CA');
  assert.equal(of('sea', 'color-surface'), '#06303C');
  assert.equal(of('coral', 'color-canvas'), '#D95E53');
  assert.equal(of('paper', 'color-field'), '#F7EEE2');
  assert.equal(of('paper', 'band-not-yet'), '#134652');
  assert.equal(of('paper', 'band-pass'), '#06303C');
  assert.equal(of('paper', 'band-error'), '#781E2A');
  // Coral never means wrong: on paper and sea, the not yet colour is not a coral.
  for (const name of ['paper', 'sea']) assert.ok(!of(name, 'color-fix').match(/^#(E97466|D95E53|D34C44|B73232|982B30)$/), name);
});

test('text reaches 4.5:1 and controls and chart marks 3:1 on what they sit on', () => {
  const of = palette();
  const paper = ['color-canvas', 'color-surface', 'color-sunken', 'color-editor', 'color-active-line', 'color-action-tint'];
  const fields = ['color-field', 'color-field-focus', 'color-error-tint'];
  const sea = ['color-canvas', 'color-surface', 'color-editor', 'color-active-line', 'color-action-tint'];
  const coral = ['color-canvas', 'color-surface', 'color-sunken', 'color-action-tint'];
  const syntax = ['keyword', 'name', 'string', 'number', 'operator', 'comment'].map(kind => 'syn-' + kind);
  const text = {
    paper: [
      ...cross(['color-ink', 'color-muted', 'color-action', 'color-error', 'color-pass', 'color-fix'], paper),
      ...cross(['color-ink', 'color-muted'], ['color-selection', 'color-secondary-hover']),
      ...cross(['color-field-ink', 'color-field-muted'], fields), ['color-action', 'color-field'],
      ...cross(['color-on-action'], ['color-action', 'color-action-hover', 'color-action-active'])
    ],
    sea: [
      ...cross(['color-ink', 'color-muted'], [...sea, 'color-sunken', 'color-selection', 'color-secondary-hover']),
      // Coral words only on the two darkest shades.
      ...cross(['color-action'], sea),
      ...cross(['color-pass', 'color-fix', 'color-error'], ['color-surface', 'color-sunken']),
      ['color-ink', 'color-error-tint'], ['color-on-action', 'color-action'], ['color-on-action', 'color-action-hover'],
      ...cross(syntax, ['color-editor', 'color-active-line']),
      ...cross(['color-field-ink', 'color-field-muted'], fields.slice(0, 2))
    ],
    coral: [
      ...cross(['color-ink', 'color-muted', 'color-action', 'color-pass', 'color-error'], coral),
      ...cross(['color-ink'], ['color-selection', 'color-secondary-hover']),
      ['color-on-action', 'color-action'], ['color-on-action', 'color-action-hover']
    ],
    band: cross(['color-ink', 'color-muted', 'color-pass'], ['band-not-yet', 'band-pass', 'band-error', 'band-stale'])
  };
  text.paper.push(['color-on-brand', 'color-brand'], ['color-on-brand', 'color-brand-raised'], ['color-on-brand-muted', 'color-brand'], ['color-coral', 'color-brand'], ['color-on-coral', 'color-coral']);
  for (const [name, pairs] of Object.entries(text)) {
    for (const [mark, back] of pairs) assert.ok(ratio(of(name, mark), of(name, back)) >= 4.5, name + ': ' + mark + ' on ' + back + ' is ' + ratio(of(name, mark), of(name, back)).toFixed(2));
  }
  // Focus rings, radios, progress and chart marks.
  const marks = {
    paper: [...cross(['color-action', 'color-muted'], ['color-canvas', 'color-surface', 'color-sunken', 'color-action-tint']),
      ...cross(['color-chart-main', 'color-chart-focus', 'color-mark-past'], ['color-canvas', 'color-surface']),
      ['color-field-ink', 'color-field']],
    sea: [...cross(['color-action', 'color-muted'], ['color-canvas', 'color-surface']), ...cross(['color-chart-main', 'color-chart-focus', 'color-mark-past'], ['color-canvas', 'color-surface'])],
    coral: [...cross(['color-action'], coral), ['color-pass', 'color-sunken']]
  };
  for (const [name, pairs] of Object.entries(marks)) {
    for (const [mark, back] of pairs) assert.ok(ratio(of(name, mark), of(name, back)) >= 3, name + ': ' + mark + ' on ' + back + ' is ' + ratio(of(name, mark), of(name, back)).toFixed(2));
  }
  // Fields have no outline, so they are always the lightest thing around them.
  for (const back of paper) assert.ok(light(of('paper', 'color-field')) > light(of('paper', back)), 'a field blends into ' + back);
  // Selected code is drawn in ink, so syntax colours are never read on the selection fill.
  assert.match(source('tasks/code.js'), /::selection[^{]*'?: \{ color: 'var\(--color-ink\)' \}/);
  assert.match(source('tasks/code.js'), /'\.cm-activeLine': \{ backgroundColor: 'transparent' \}/);
});

test('boxes carry no edge strips, no white and only small corners', () => {
  for (const name of files.filter(name => name.endsWith('.css'))) {
    const css = source(name).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /border-(?:left|inline-start)(?:-color|-style|-width)?\s*:\s*(?!0|none)/i, name + ' has a left accent');
    assert.doesNotMatch(css, /#fff(?![0-9a-f])|#ffffff|(?<![\w-])white(?![\w-])/i, name + ' uses white');
    for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      for (const [, value] of body.matchAll(/(?<![\w-])border(?:-[\w-]+)?-radius\s*:\s*([^;]+)/g)) {
        const sizes = [...value.matchAll(/(\d+(?:\.\d+)?)(px|%|rem|em)/g)];
        for (const [, number, unit] of sizes) assert.ok(unit === 'px' ? Number(number) <= 4 : value.trim() === '50%', name + ': ' + selector.trim() + ' has radius ' + value);
        for (const [, token] of value.matchAll(/var\(--([\w-]+)/g)) assert.match(token, /^radius(?:-control|-small)?$/, name + ': ' + value);
      }
    }
  }
  for (const [, value] of source('tokens.css').matchAll(/--radius[\w-]*:\s*(\d+)px/g)) assert.ok(Number(value) <= 4);
});

const PYODIDE = read('python-worker.js').match(/https:[^']+pyodide\.js/)[0];

test('no markup injection, no outside requests, no em dashes, and local files exist', () => {
  for (const name of files) {
    const text = source(name);
    assert.doesNotMatch(text, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, name);
    // The one outside address is the Python runtime the shipped product already loads.
    const allowed = name === 'runners/python-worker.js' ? text.replaceAll(PYODIDE, '') : text.replace(/<link rel="canonical"[^>]*>/, '');
    assert.doesNotMatch(allowed.replaceAll('http://www.w3.org/2000/svg', ''), /https?:\/\//, name);
    assert.doesNotMatch(text, /\u2014/, name);
  }
  for (const name of files) {
    const base = new URL('../app/' + name, import.meta.url);
    for (const [, path] of source(name).matchAll(/(?:(?:src|href)="|from ')([^"'#]+\.[a-z]+(?:\?[^"']*)?)["']|(?:importScripts\(|new URL\()'([^']+\.js)'/g)) {
      if (path) assert.ok(existsSync(new URL(path.split('?')[0], base)), name + ': ' + path);
    }
    for (const [, list] of source(name).matchAll(/importScripts\(([^)]*,[^)]*)\)/g)) {
      for (const [, path] of list.matchAll(/'([^']+)'/g)) assert.ok(existsSync(new URL(path, base)), name + ': ' + path);
    }
  }
  const page = files.map(source).join('\n');
  for (const reused of ['audit-handoff.js', 'note-review.js', 'editor-engine.js', 'sql-asm.js', 'onboarding.js', 'avighna-emblem.webp']) assert.ok(page.includes(reused), reused);
});
