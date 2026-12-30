/* Optional capstone "Refund review: the messy export". Adds one card to the Work Dashboard. */
(() => {
'use strict';
const D = window.AvighnaMessyData, dashboard = document.getElementById('app-dashboard');
if (!D || !dashboard) return;

const KEY = 'avighna-messy-project-v1';
const TABS = [['request', '1. Request'], ['data', '2. Data'], ['query', '3. Query and numbers'], ['report', '4. Report']];
const SPECS = [...D.HEADLINES, D.REVISED];
const fresh = () => ({ tab: 'request', asked: [], editor: '', name: '', saved: [], accepted: {}, feedback: {}, draft1: '', sent: false, draft2: '', finished: false, checks: [] });

const text = (v, max = 8000) => typeof v === 'string' ? v.slice(0, max) : '';
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const cleanResult = r => isObject(r) && Array.isArray(r.columns) && Array.isArray(r.rows) && r.rows.every(Array.isArray) ? { columns: r.columns, rows: r.rows.slice(0, 20), truncated: !!r.truncated } : null;

/* Keep only well-formed fields so a damaged save can never break the screen. */
function restore(raw) {
  const s = fresh();
  if (!isObject(raw)) return s;
  if (TABS.some(t => t[0] === raw.tab)) s.tab = raw.tab;
  if (Array.isArray(raw.asked)) s.asked = [...new Set(raw.asked.filter(id => D.QUESTIONS.some(q => q.id === id)))];
  s.editor = text(raw.editor);
  s.name = text(raw.name, 80);
  if (Array.isArray(raw.saved)) s.saved = raw.saved.filter(q => isObject(q) && typeof q.name === 'string' && typeof q.sql === 'string').slice(0, 20).map(q => ({ name: text(q.name, 80), sql: text(q.sql), result: cleanResult(q.result) }));
  for (const spec of SPECS) {
    const got = isObject(raw.accepted) ? raw.accepted[spec.id] : null;
    if (isObject(got) && typeof got.sql === 'string' && cleanResult(got.result)) s.accepted[spec.id] = { sql: text(got.sql), result: cleanResult(got.result) };
    if (isObject(raw.feedback) && typeof raw.feedback[spec.id] === 'string') s.feedback[spec.id] = text(raw.feedback[spec.id], 1000);
  }
  s.draft1 = text(raw.draft1);
  s.sent = raw.sent === true;
  s.draft2 = text(raw.draft2);
  s.finished = raw.finished === true && s.sent;
  if (Array.isArray(raw.checks)) s.checks = [...new Set(raw.checks.filter(i => Number.isInteger(i) && i >= 0 && i < D.CHECKLIST.length))];
  return s;
}

let state = fresh(), warning = '', busy = false, output = null, resetCount = 0, built = null, judge = null;
try {
  const stored = localStorage.getItem(KEY);
  if (stored) state = restore(JSON.parse(stored));
} catch { warning = 'Saved progress could not be read. You are starting from a blank project.'; }

const data = () => built || (built = D.generate(D.SEEDS.main));
const answerKey = () => judge || (judge = D.answers());

const el = (tag, content, cls) => { const n = document.createElement(tag); if (content !== undefined) n.textContent = content; if (cls) n.className = cls; return n; };
function button(label, action, key, cls) {
  const n = el('button', label, cls);
  n.type = 'button';
  n.onclick = action;
  if (key) n.setAttribute('data-key', key);
  return n;
}
function field(tag, label, value, key, onInput) {
  const wrap = el('label', label, 'mp-field'), input = el(tag);
  input.value = value;
  input.setAttribute('data-key', key);
  input.oninput = () => onInput(input.value);
  wrap.append(input);
  return [wrap, input];
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); warning = ''; }
  catch { warning = 'Browser storage is unavailable or full. Keep this tab open and export your work.'; }
  saveNote.textContent = warning || 'Progress saves in this browser.';
  saveNote.className = warning ? 'mp-save mp-warning' : 'mp-save';
}

/* ---------- shell ---------- */

const card = el('section', undefined, 'mp-card');
card.id = 'messyProjectCard';
card.setAttribute('aria-labelledby', 'mpCardTitle');
const cardTitle = el('h3', 'Refund review: the messy export');
cardTitle.id = 'mpCardTitle';
const cardButton = button('Open the refund review', open, undefined, 'mp-primary');
card.append(el('p', 'OPTIONAL CAPSTONE · ABOUT 60 TO 90 MINUTES', 'mp-kicker'), cardTitle,
  el('p', 'A vague request, a raw export and a manager who pushes back. Clarify, query, report, revise.'),
  el('p', 'Recommended after your career month. Open to everyone at any time.', 'mp-muted'), cardButton);
const career = document.getElementById('analystCareer');
if (career) career.after(card); else dashboard.append(card);

const dialog = el('dialog');
dialog.id = 'messyProject';
dialog.setAttribute('aria-labelledby', 'mpTitle');
/* Keep office shortcuts (Escape, movement keys) from reacting to typing in here. */
dialog.addEventListener('keydown', e => e.stopPropagation());
dialog.addEventListener('keyup', e => e.stopPropagation());
dialog.addEventListener('close', () => { updateCard(); cardButton.focus(); });

const head = el('div', undefined, 'mp-head');
const headText = el('div');
const title = el('h2', 'Refund review: the messy export');
title.id = 'mpTitle';
const saveNote = el('p', 'Progress saves in this browser.', 'mp-save');
headText.append(el('p', 'CAPSTONE · ABOUT 60 TO 90 MINUTES · FICTIONAL DATA', 'mp-kicker'), title, saveNote);
head.append(headText, button('Close', () => dialog.close(), 'close'));

const steps = el('div', undefined, 'mp-steps');
steps.setAttribute('role', 'group');
steps.setAttribute('aria-label', 'Project steps');
const stepButtons = TABS.map(([id, label]) => {
  const b = button(label, () => go(id), 'tab-' + id);
  steps.append(b);
  return [id, b];
});

const live = el('p', '', 'mp-live');
live.setAttribute('role', 'status');
const panel = el('div', undefined, 'mp-panel');
const foot = el('div', undefined, 'mp-foot');
foot.append(button('Export my work (.txt)', exportWork, 'export'), button('Reset project', reset, 'reset', 'mp-danger'));
dialog.append(head, steps, live, panel, foot);
document.body.append(dialog);

function announce(message) { live.textContent = message; }
function updateCard() { cardButton.textContent = state.asked.length || state.editor || state.draft1 || Object.keys(state.accepted).length ? 'Resume the refund review' : 'Open the refund review'; }
function open() {
  render();
  if (!dialog.open) dialog.showModal();
  focusHeading();
}
function go(tab) {
  state.tab = tab;
  persist();
  announce('');
  render();
  focusHeading();
}
function focusKey(key) {
  const target = key && dialog.querySelector('[data-key="' + key + '"]');
  if (target) target.focus();
  return !!target;
}
function focusHeading() { focusKey('heading'); }

/* Redraw the current step and put keyboard focus back where it was. */
function render(focus) {
  const key = focus || document.activeElement?.getAttribute?.('data-key');
  for (const [id, b] of stepButtons) {
    if (id === state.tab) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  }
  panel.replaceChildren(...VIEWS[state.tab]());
  if (key && !focusKey(key) && dialog.open) focusHeading();
}
function heading(label) {
  const h = el('h3', label);
  h.tabIndex = -1;
  h.setAttribute('data-key', 'heading');
  return h;
}
function message(from, body, cls) {
  const box = el('div', undefined, 'mp-message' + (cls ? ' ' + cls : ''));
  box.append(el('p', from, 'mp-from'), el('p', body));
  return box;
}

/* ---------- step 1: request and questions ---------- */

function requestView() {
  const nodes = [heading('The request'), message(D.BRIEF.from, D.BRIEF.text),
    el('p', 'Ask colleagues anything you need. Nothing locks, and you can come back to this step whenever you like.', 'mp-muted')];
  if (state.asked.length) {
    nodes.push(el('h4', 'Conversation'));
    for (const id of state.asked) {
      const q = D.QUESTIONS.find(x => x.id === id);
      const box = message('You to ' + q.to, q.ask);
      const reply = el('p', q.to + ': ' + q.reply, 'mp-reply');
      reply.tabIndex = -1;
      reply.setAttribute('data-key', 'reply-' + id);
      box.append(reply);
      nodes.push(box);
    }
  }
  const remaining = D.QUESTIONS.filter(q => !state.asked.includes(q.id));
  nodes.push(el('h4', 'Questions you could send'));
  if (!remaining.length) nodes.push(el('p', 'You have asked every question.'));
  const list = el('ul', undefined, 'mp-questions');
  for (const q of remaining) {
    const item = el('li');
    item.append(button('To ' + q.to + ': ' + q.ask, () => ask(q), 'ask-' + q.id));
    list.append(item);
  }
  nodes.push(list, button('Next: look at the data', () => go('data'), 'next-data', 'mp-primary'));
  return nodes;
}
function ask(q) {
  state.asked.push(q.id);
  persist();
  render('reply-' + q.id);
  announce(q.to + ' replied: ' + q.reply);
}

/* ---------- step 2: data ---------- */

function grid(columns, rows, label) {
  const scroller = el('div', undefined, 'mp-table');
  scroller.tabIndex = 0;
  scroller.setAttribute('role', 'region');
  scroller.setAttribute('aria-label', label);
  const table = el('table'), head_ = el('thead'), body = el('tbody'), top = el('tr');
  for (const name of columns) { const th = el('th', name); th.scope = 'col'; top.append(th); }
  head_.append(top);
  for (const row of rows) {
    const tr = el('tr');
    for (const v of row) tr.append(v === null ? el('td', '(blank)', 'mp-null') : el('td', String(v)));
    body.append(tr);
  }
  table.append(head_, body);
  scroller.append(table);
  return scroller;
}
function dataView() {
  const nodes = [heading('Data dictionary and previews'), el('p', D.FORMAT_NOTE)];
  for (const table of D.TABLES) {
    const rows = data()[table.name], names = table.columns.map(c => c[0]);
    const box = el('details', undefined, 'mp-box');
    box.open = table.name === 'orders' || table.name === 'refunds';
    const summary = el('summary', table.name + ' · ' + rows.length + ' rows');
    summary.setAttribute('data-key', 'table-' + table.name);
    const dictionary = el('dl', undefined, 'mp-dictionary');
    for (const [name, type, about] of table.columns) dictionary.append(el('dt', name + ' (' + type + ')'), el('dd', about));
    box.append(summary, el('p', table.about), dictionary, el('p', 'First 8 rows', 'mp-muted'),
      grid(names, rows.slice(0, 8).map(row => names.map(n => row[n])), 'Preview of ' + table.name));
    nodes.push(box);
  }
  nodes.push(button('Next: query the data', () => go('query'), 'next-query', 'mp-primary'));
  return nodes;
}

/* ---------- step 3: SQL and headline numbers ---------- */

function runSql(sql, seeds, limit) {
  return new Promise((resolve, reject) => {
    let worker, timer;
    const done = () => { clearTimeout(timer); worker?.terminate(); };
    try {
      worker = new Worker('./messy-project-worker.js?v=1');
      timer = setTimeout(() => { done(); reject(Error('The query took too long and was stopped.')); }, 8000);
      worker.onmessage = ({ data: reply }) => { done(); if (reply.error) reject(Error(reply.error)); else resolve(reply.results); };
      worker.onerror = () => { done(); reject(Error('The local SQL runner did not load.')); };
      worker.postMessage({ sql, seeds, limit });
    } catch { done(); reject(Error('The local SQL runner is unavailable.')); }
  });
}
/* One query at a time; a reset while it runs discards the answer. */
async function withRunner(working, task) {
  if (busy) { announce('A query is still running.'); return; }
  busy = true;
  const generation = resetCount;
  panel.setAttribute('aria-busy', 'true');
  announce(working);
  try {
    const apply = await task();
    if (generation === resetCount) { const [note, focus] = apply(); persist(); render(focus); announce(note); }
  } catch (error) {
    if (generation === resetCount) { output = { error: error.message }; render(); announce(error.message); }
  } finally {
    busy = false;
    panel.removeAttribute('aria-busy');
  }
}
const run = () => {
  const sql = state.editor;
  if (!sql.trim()) { announce('Write a query first.'); return; }
  withRunner('Running the query…', async () => {
    const [result] = await runSql(sql, [D.SEEDS.main], 200);
    return () => {
      output = { sql, result };
      return [result.rows.length + (result.rows.length === 1 ? ' row' : ' rows') + ' returned' + (result.truncated ? '. Only the first 200 are shown.' : '.')];
    };
  });
};
const check = spec => {
  const sql = state.editor;
  if (!sql.trim()) { announce('Write a query in the editor first, then check it.'); return; }
  withRunner('Checking “' + spec.title + '”…', async () => {
    let results, failure = '';
    try { results = await runSql(sql, [D.SEEDS.main, D.SEEDS.check], 2); }
    catch (error) { failure = error.message; }
    return () => {
      const verdict = failure ? { ok: false, message: failure } : answerKey().classify(spec.id, results);
      state.feedback[spec.id] = verdict.message;
      if (verdict.ok) state.accepted[spec.id] = { sql, result: cleanResult(results[0]) };
      return [spec.title + ': ' + verdict.message, 'check-' + spec.id];
    };
  });
};

function saveQuery() {
  if (!state.editor.trim()) { announce('Write a query before saving it.'); return; }
  if (state.saved.length >= 20) { announce('You have 20 saved queries. Delete one first.'); return; }
  const name = state.name.trim() || 'Query ' + (state.saved.length + 1);
  /* A result is only kept if it came from exactly the text being saved. */
  state.saved.push({ name, sql: state.editor, result: output?.sql === state.editor ? cleanResult(output.result) : null });
  state.name = '';
  persist();
  render();
  announce('Saved “' + name + '”.');
}
function load(sql, name) {
  state.editor = sql;
  persist();
  render('editor');
  announce('Loaded ' + name + ' into the editor.');
}

function headlineCard(spec) {
  const box = el('div', undefined, 'mp-box mp-headline'), got = state.accepted[spec.id];
  const title_ = el('h5', spec.title);
  title_.append(el('span', got ? 'Verified' : 'Not verified', got ? 'mp-state mp-ok' : 'mp-state'));
  box.append(title_, el('p', spec.prompt));
  if (got) box.append(el('p', 'Accepted result: ' + got.result.rows[0].join(', '), 'mp-result'));
  box.append(button('Check the editor query as “' + spec.title + '”', () => check(spec), 'check-' + spec.id, 'mp-primary'));
  if (state.feedback[spec.id]) box.append(el('p', state.feedback[spec.id], 'mp-feedback'));
  if (got) box.append(button('Load accepted query', () => load(got.sql, 'the accepted query'), 'load-' + spec.id));
  return box;
}

function queryView() {
  const [editorLabel, editor] = field('textarea', 'SQL query (SELECT or WITH, one statement)', state.editor, 'editor', v => { state.editor = v; persist(); });
  editor.rows = 10;
  editor.spellcheck = false;
  editor.maxLength = 8000;
  editor.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } };
  const [nameLabel, name] = field('input', 'Name for a saved query', state.name, 'name', v => { state.name = v; persist(); });
  name.maxLength = 80;
  const actions = el('div', undefined, 'mp-actions');
  actions.append(button('Run query (Ctrl or Cmd + Enter)', run, 'run', 'mp-primary'), nameLabel, button('Save query', saveQuery, 'save'));
  const tables = el('p', 'Tables: ' + D.TABLES.map(t => t.name + ' (' + t.columns.map(c => c[0]).join(', ') + ')').join('; ') + '.', 'mp-muted');
  const nodes = [heading('Query the export'), tables, editorLabel, actions, el('h4', 'Results')];
  if (!output) nodes.push(el('p', 'Run a query to see rows here.', 'mp-muted'));
  else if (output.error) nodes.push(el('p', output.error, 'mp-feedback'));
  else {
    nodes.push(el('p', output.result.rows.length + ' rows shown' + (output.result.truncated ? ' (more exist; the display stops at 200)' : '') + '.', 'mp-muted'),
      grid(output.result.columns, output.result.rows, 'Query results'));
  }
  nodes.push(el('h4', 'Saved queries'));
  if (!state.saved.length) nodes.push(el('p', 'Nothing saved yet.', 'mp-muted'));
  const list = el('ul', undefined, 'mp-saved');
  state.saved.forEach((q, i) => {
    const item = el('li');
    const remove = button('Delete', () => { state.saved.splice(i, 1); persist(); render('save'); announce('Deleted “' + q.name + '”.'); }, 'delete-' + i);
    const use = button('Load', () => load(q.sql, '“' + q.name + '”'), 'use-' + i);
    use.setAttribute('aria-label', 'Load ' + q.name);
    remove.setAttribute('aria-label', 'Delete ' + q.name);
    item.append(el('span', q.name), use, remove);
    list.append(item);
  });
  nodes.push(list, el('h4', 'Headline numbers'),
    el('p', 'Each number is checked by running your query on this export and on a second one you cannot see, so typed-in answers do not pass.', 'mp-muted'),
    ...D.HEADLINES.map(headlineCard));
  if (state.sent) nodes.push(el('h4', 'After Dev’s reply'), headlineCard(D.REVISED));
  nodes.push(button('Next: write the report', () => go('report'), 'next-report', 'mp-primary'));
  return nodes;
}

/* ---------- step 4: drafts, pushback, self-review ---------- */

const words = s => s.trim().split(/\s+/).filter(Boolean).length;
const unverified = () => D.HEADLINES.filter(h => !state.accepted[h.id]);

function sendDraft() {
  const missing = unverified();
  if (missing.length) { announce('Verify these numbers before sending: ' + missing.map(h => h.title).join(', ') + '.'); return; }
  if (words(state.draft1) < 25) { announce('Write at least 25 words so Dev has something to react to.'); return; }
  state.sent = true;
  persist();
  render('pushback');
  announce('Sent. Dev has replied.');
}
function finish() {
  if (!state.accepted.revised) { announce('Verify the number for the changed requirement first.'); return; }
  if (words(state.draft2) < 25) { announce('Write at least 25 words in the second draft.'); return; }
  state.finished = true;
  persist();
  render('review');
  announce('Self-review and model answer are ready below.');
}

function reportView() {
  const nodes = [heading('Report to Dev')];
  if (!state.sent) {
    const missing = unverified();
    nodes.push(el('p', 'Write what you would send Dev before Thursday. A short note is fine.'),
      el('p', missing.length ? 'Still to verify before sending: ' + missing.map(h => h.title).join(', ') + '.' : 'All four numbers are verified.', 'mp-muted'));
    const [label, draft] = field('textarea', 'First draft', state.draft1, 'draft1', v => { state.draft1 = v; persist(); });
    draft.rows = 12;
    draft.maxLength = 8000;
    nodes.push(label, button('Send to Dev', sendDraft, 'send', 'mp-primary'));
    return nodes;
  }
  const reply = message(D.BRIEF.from, D.pushback(data()), 'mp-pushback');
  reply.tabIndex = -1;
  reply.setAttribute('data-key', 'pushback');
  nodes.push(reply, el('p', state.accepted.revised ? 'The number for the changed requirement is verified.' : 'The changed requirement needs a changed query, checked on the query step.', 'mp-muted'),
    button(state.accepted.revised ? 'Review the revised query' : 'Change the query', () => go('query'), 'to-revised'));
  const pair = el('div', undefined, 'mp-drafts'), first = el('div'), second = el('div');
  first.append(el('h4', 'First draft (sent)'), el('p', state.draft1, 'mp-sent'));
  const [label, draft] = field('textarea', 'Your revised note', state.draft2, 'draft2', v => { state.draft2 = v; persist(); });
  draft.rows = 14;
  draft.maxLength = 8000;
  second.append(el('h4', 'Second draft'), label);
  if (!state.draft2) second.append(button('Start from my first draft', () => { state.draft2 = state.draft1; persist(); render('draft2'); }, 'copy'));
  pair.append(first, second);
  nodes.push(pair);
  if (!state.finished) { nodes.push(button('Finish and compare', finish, 'finish', 'mp-primary')); return nodes; }

  const review = el('fieldset', undefined, 'mp-box'), legend = el('legend', 'Self-review checklist for your second draft');
  legend.tabIndex = -1;
  legend.setAttribute('data-key', 'review');
  review.append(legend);
  D.CHECKLIST.forEach((item, i) => {
    const label_ = el('label', undefined, 'mp-check'), box = el('input');
    box.type = 'checkbox';
    box.checked = state.checks.includes(i);
    box.setAttribute('data-key', 'box-' + i);
    box.onchange = () => { state.checks = box.checked ? [...state.checks, i] : state.checks.filter(x => x !== i); persist(); };
    label_.append(box, el('span', item));
    review.append(label_);
  });
  const model = el('div', undefined, 'mp-box mp-model');
  model.append(el('h4', 'Model answer: a self-check, not a grade'), el('p', 'One reasonable way to write it. Yours can differ and still be good. Nothing here is scored.', 'mp-muted'), el('p', D.modelAnswer(data()), 'mp-sent'));
  nodes.push(review, model, button('Export my work (.txt)', exportWork, 'export-end', 'mp-primary'));
  return nodes;
}

const VIEWS = { request: requestView, data: dataView, query: queryView, report: reportView };

/* ---------- export and reset ---------- */

function exportWork() {
  try {
    const url = URL.createObjectURL(new Blob([D.buildExport(state, data())], { type: 'text/plain;charset=utf-8' }));
    const link = el('a');
    link.href = url;
    link.download = 'refund-review.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce('Export prepared as refund-review.txt.');
  } catch { announce('The export could not be created in this browser.'); }
}
function reset() {
  if (!window.confirm('Reset this project? Your questions, queries and drafts will be deleted from this browser.')) return;
  resetCount++;
  state = fresh();
  output = null;
  try { localStorage.removeItem(KEY); warning = ''; }
  catch { warning = 'Saved progress could not be removed from this browser.'; }
  saveNote.textContent = warning || 'Progress saves in this browser.';
  render('heading');
  announce('The project has been reset.');
}

saveNote.textContent = warning || 'Progress saves in this browser.';
if (warning) saveNote.className = 'mp-save mp-warning';
updateCard();
})();
