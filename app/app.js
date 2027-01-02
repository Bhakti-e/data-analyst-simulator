// Wires the days, the tasks and the shell together. Decisions about state live in modules/ and store.js.
import { $, el, announce, setVisible } from './dom.js';
import * as store from './store.js';
import { TOTAL, WEEKS, timeline, bringOver, importNote } from './timeline.js';
import { importWork } from './imports.js';
import * as finalRail from './tasks/finalrail.js';
import * as shell from './shell.js';
import * as office from './office.js';
import * as views from './views.js';
import * as codeTask from './tasks/code.js';
import * as messageTask from './tasks/message.js';
import * as caseTask from './tasks/case.js';
import { makeDays } from './modules/days.js';

// Old links to the walkable office workday open it in the old version.
if (new URLSearchParams(location.search).has('workday')) location.replace('./classic.html' + location.search);

// The shipped case file gives the career days their content. Without it, days 1 to 3 still work.
let cases = [];
try {
  const reply = await fetch(new URL('../career-cases.json', import.meta.url));
  if (reply.ok) cases = await reply.json();
} catch { /* The month then lists those days as not ready. */ }
const titles = Object.fromEntries((Array.isArray(cases) ? cases : []).map(job => [job.day, job.title]));
const days = makeDays(window.AvighnaAuditReview, window.AvighnaNoteReview, cases, window.AvighnaMessyData);
const ids = days.map(day => day.id);
const getStorage = () => window.localStorage;
const mac = /Mac|iPhone|iPad/.test(navigator.platform);
const narrow = window.matchMedia('(max-width: 760px)');
const compact = window.matchMedia('(max-width: 760px), (max-height: 500px)');

const loaded = store.load(getStorage, days);
const data = loaded.data;
let storageOk = loaded.ok;
const keep = store.keeper(getStorage);
if (loaded.damaged && !loaded.damaged.kept) { keep.block(); storageOk = false; }
const found = bringOver(getStorage, data);
const untouched = JSON.stringify(data.modules);
const copied = importWork(getStorage, days, data) && JSON.stringify(data.modules) !== untouched;
if (found || copied) storageOk = keep.save(data) && storageOk;

let day = days.find(item => item.id === data.current) ?? days[0];
let view = 'home';
let code = null;
let paper = null;       // the work step of a career day
let message = null;
let rail = null;         // the final project's extra side rail
let mounted = null;

const stateOf = item => data.modules[item.id];
const state = () => stateOf(day);

/* ---------- State ---------- */

function persist() {
  const saved = keep.save(data);
  if (saved !== storageOk) { storageOk = saved; $('storageWarning').hidden = storageOk; }
}
// Saves without redrawing, so focus and the cursor stay where they are.
function dispatchTo(item, action) {
  data.modules[item.id] = item.reduce(data.modules[item.id], action);
  persist();
}
const dispatch = action => dispatchTo(day, action);

/* ---------- Mounting a day ---------- */

function unmount() {
  code?.destroy();
  message?.destroy();
  paper?.destroy();
  rail?.destroy();
  code = message = paper = rail = mounted = null;
}
function mount(next) {
  if (mounted === next) return;
  unmount();
  day = mounted = next;
  views.renderBrief(next);
  shell.renderHeader(next);
  $('help').classList.toggle('no-code', !next.code);
  message = messageTask.mount(contextFor(next));
  // A small screen coming back to work shows the last result, not an empty editor.
  setTab(compact.matches && stateOf(next).run ? 'results' : 'editor');
}
// A run that finishes late still writes to its own day.
const contextFor = target => ({
  day: target,
  getState: () => stateOf(target),
  dispatch: action => dispatchTo(target, action),
  redraw: () => render(),
  showResults: () => setTab('results')
});

/* ---------- Navigation ---------- */

const referenceMode=new URLSearchParams(location.search).has('reference');
if(referenceMode)document.body.classList.add('reference-mode');
function show(next, { push = true, focus = true } = {}) {
  if(referenceMode && (next==='home'||next==='office'))next='month';
  view = next;
  if (!shell.outside(next) && next !== 'closing') {
    mount(day);
    if (state().view !== next) dispatch({ type: 'go', view: next });
    if (data.current !== day.id) { data.current = day.id; persist(); }
  }
  shell.writeAddress(day.id, next, push);
  render();
  shell.scrollToTop();
  if (focus) shell.focusHeading(next);
}

const reachable = (item, i, wanted) => store.isOpen(days, data, i) && item.reachable(stateOf(item), wanted);

function goTo(hash, options) {
  const wanted = shell.parseHash(hash, ids);
  const i = ids.indexOf(wanted.day);
  if (wanted.view === 'closing' && store.monthDone(days, data)) show('closing', options);
  else if (wanted.view === 'month' || (wanted.view === 'office' && office.canWalk())) show(wanted.view, options);
  else if (i >= 0 && reachable(days[i], i, wanted.view)) { day = days[i]; show(wanted.view, options); }
  else show('home', options);
}

// Opening a day from the path: where it was left, or its wrap-up once finished.
function openDay(item) {
  day = item;
  mount(item);
  if (!state().started) dispatch({ type: 'start' });
  const wanted = item.done(state()) ? 'wrap' : state().view;
  show(item.reachable(state(), wanted) ? wanted : 'brief');
}

/* ---------- Drawing ---------- */

function homeModel() {
  const action = store.homeAction(days, data);
  const target = days.find(item => item.id === action.id);
  const next = store.isDone(data, target) ? null : target;
  const rows = timeline({ days, titles, data, isDone: store.isDone, next })
    .map(row => ({ ...row, go: row.day && row.state !== 'locked' ? () => openDay(row.day) : null }));
  const focus = next?.n ?? rows.findLast(row => row.done)?.n ?? 1;
  const all = store.monthDone(days, data);
  return {
    count: rows.filter(row => row.done).length, total: TOTAL,
    note: [cases.length ? '' : 'Days after day 3 did not load. Reload to try again.', importNote(data.imported)].filter(Boolean).join(' '),
    button: all ? 'See your month' : (next ? action.label : 'Open') + (target.final ? ' the final project' : ' day ' + target.n),
    next: all ? 'Finished' : 'Up next',
    today: all ? 'All 21 items are done' : rows.find(row => row.n === target.n)?.title ?? '',
    weeks: WEEKS.map(week => {
      const inWeek = rows.filter(row => row.n >= week.from && row.n <= week.to);
      return { ...week, rows: inWeek, done: inWeek.filter(row => row.done).length, open: focus >= week.from && focus <= week.to };
    })
  };
}

const altFor = () => {
  if (view === 'closing') return { label: 'All days', go: () => show('month') };
  const s = state();
  if (view === 'send' && s.status === 'review') return { label: 'Revise ' + (day.message.noun ?? 'email'), go: () => message.reviseInPlace() };
  if (view === 'send' && s.status !== 'approved') return { label: !day.code ? 'Back to the data' : day.code.modes.length > 1 ? 'Back to code' : 'Back to query', go: () => show('work') };
  if (view === 'wrap') return days[days.indexOf(day) + 1] ? { label: 'Download my work', go: download } : { label: 'All days', go: () => show('month') };
  return null;
};
const noteFor = () => {
  const s = state();
  if (view === 'closing') return '';
  if (view === 'work' && !day.code) return day.work.measure ? 'Enter checks your number' : '';
  if (view === 'work') return (mac ? '⌘' : 'Ctrl') + ' + Enter runs your ' + (day.code.mode(s) === 'python' ? 'code' : 'query');
  if (view === 'send' && s.status !== 'approved') return day.message.text ? 'Your draft saves as you type' : 'Your pick is saved';
  return '';
};

function renderActions() {
  const action = view === 'closing' ? { id: 'export', label: 'Download my month' }
    : view === 'wrap' ? store.wrapAction(days, data, days.indexOf(day)) : day.primary(state(), view);
  shell.renderActions({
    view, action, busy: code?.busy, other: altFor(),
    hasRun: view !== 'closing' && !!day.code,
    note: { text: noteFor(), runLabel: view === 'work' && day.code ? 'Run ' + (day.code.mode(state()) === 'python' ? 'code' : 'query') : '' }
  });
}

// One copy of the table: beside the brief while reading, in the side rail while working.
function placeTable() {
  const reading = view === 'brief';
  // While writing to a code day, the table it was asked about stays in reach below the result.
  const writing = !!day.code && (view === 'send' || view === 'feedback');
  const home = $(reading ? 'briefSide' : writing ? 'used' : 'railTable');
  const block = $('tableBlock');
  if (block.parentNode !== home) home.append(block);
  // A long list of tables starts folded in the side rail.
  const place = day.id + ':' + reading;
  if (block.dataset.place !== place) { block.dataset.place = place; block.open = !(reading && narrow.matches) && !(day.brief.long && !reading); }
}

/* The display face has no rupee sign, so a heading or figure holding one is set whole in the text face. */
const keepRupees = () => {
  for (const node of document.querySelectorAll('.task-title, .page-title, .wrap-title, .figure strong, .goal-block p, .home-today-title, .bar h1')) {
    node.classList.toggle('has-rupee', node.textContent.includes('\u20b9'));
  }
};

function render() {
  draw();
  keepRupees();
}

function draw() {
  shell.showScreen(view, !shell.outside(view) && !day.code);
  $('storageWarning').hidden = storageOk;
  if (shell.outside(view)) {
    const model = homeModel();
    document.title = view === 'month' ? 'All days | AVIGHNA' : view === 'office' ? 'The office | AVIGHNA' : 'AVIGHNA training: a month as a data analyst';
    views.renderHome(model);
    $('welcomePrimary').textContent = model.button;
    $('welcomeReset').hidden = !days.some(item => stateOf(item).started);
    $('oldSaveOpen').hidden = !oldSaves().length;
    const walk = office.canWalk();
    $('landingOffice').hidden = !walk;
    if (view === 'office') drawOffice(model);
    return;
  }
  $('officeButton').hidden = !office.canWalk();
  const closing = view === 'closing';
  $('helpButton').hidden = closing;
  if (closing) {
    document.title = 'Your month | AVIGHNA';
    $('dayTitle').textContent = 'Your month';
    $('steps').replaceChildren();
    setVisible($('rail'), false);
    const items = store.monthItems(days, data);
    views.renderClosing(WEEKS.map(week => ({ ...week, items: items.filter(item => item.n >= week.from && item.n <= week.to) })));
    renderActions();
    return;
  }
  shell.renderHeader(day);
  document.title = (day.steps.find(step => step.view === view)?.label ?? 'Wrap-up') + ' · ' + day.heading + ' | AVIGHNA';
  placeTable();
  setVisible($('reference'), view === 'work');
  $('railTable').hidden = !day.brief.columns.length;
  // A career data page carries its own question and brief, so it takes the whole width.
  setVisible($('rail'), view !== 'brief' && view !== 'wrap' && !(view === 'work' && !day.code));
  setVisible($('railExtra'), view === 'work' && !!day.final);
  if (view === 'work' && day.final) { rail ??= finalRail.mount({ ...contextFor(day), data: window.AvighnaMessyData, redraw: () => render(), loadQuery: sql => { dispatch({ type: 'edit', query: sql }); code.reload(); setTab('editor'); } }); rail.render(); }
  const withSummary = view === 'send' || view === 'feedback';
  setVisible($('summary'), withSummary);
  $('summary').replaceChildren(...(withSummary ? views.renderSummary(day, state(), () => show('brief')) : []));
  // placeTable() may have left the day's table in here, so it is kept rather than rebuilt.
  const used = withSummary ? views.renderUsed(day, state()) : [];
  const kept = $('tableBlock').parentNode === $('used') && !$('tableBlock').hidden ? [$('tableBlock')] : [];
  $('used').replaceChildren(...used, ...kept);
  setVisible($('used'), used.length + kept.length > 0);
  shell.renderSteps(day, state(), view, show);
  // The editor is only built once the work screen is wanted.
  if (view === 'work' && day.code) { code ??= codeTask.mount(contextFor(day)); code.render(); }
  if (view === 'work' && !day.code) { paper ??= caseTask.mount(contextFor(day)); paper.render(); }
  if (view === 'send') message.render();
  if (view === 'feedback') views.renderFeedback(day, state());
  if (view === 'wrap') views.renderWrap(day, state());
  renderActions();
}

function drawOffice(model) {
  const done = store.monthDone(days, data);
  const target = nextUp();
  $('officeDay').textContent = done ? 'Finished' : target.final ? 'After the month' : 'Day ' + target.n;
  $('officeTask').textContent = model.today;
  $('officeGoal').textContent = done ? 'Your month is ready to read back.' : target.brief.goal;
  $('officeStatus').textContent = 'Opening the office';
  office.enter(() => view === 'office').then(
    () => { $('officeStatus').textContent = ''; },
    () => { $('officeStatus').textContent = 'The 3D office could not open here. Your desk still works.'; });
}

/* ---------- Narrow screens: Task, Editor, Results ---------- */

function setTab(name) {
  $('workspace').dataset.tab = name;
  for (const button of $('switcher').children) button.setAttribute('aria-pressed', String(button.dataset.tab === name));
  if (name === 'editor') code?.measure();
}
for (const button of $('switcher').children) button.addEventListener('click', () => setTab(button.dataset.tab));

/* ---------- Actions ---------- */

function saveFile(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = el('a', { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function download() {
  const finished = days.filter(item => item.done(stateOf(item))).map(item => item.n);
  // A range is named only when every day in it is in the file.
  const run = finished.length && finished.every((n, i) => !i || n === finished[i - 1] + 1) && finished.at(-1) < TOTAL;
  const name = view === 'closing' || !run ? 'avighna-month.txt'
    : 'avighna-' + (finished.length > 1 ? 'days-' + finished[0] + '-to-' + finished.at(-1) : 'day-' + finished[0]) + '.txt';
  saveFile(name, store.exportAll(days, data));
  $('actionNote').textContent = 'Saved as ' + name;
  announce('Your work was downloaded as a text file.');
}

function dispatchAndShow(action, next) {
  dispatch(action);
  if (day.reachable(state(), next)) show(next);
}
const actions = {
  beginWork: () => { setTab(compact.matches && state().run ? 'results' : 'editor'); dispatchAndShow({ type: 'beginWork' }, 'work'); },
  writeMessage: () => show('send'),
  toWork: () => show('work'),
  closing: () => show('closing'),
  checkNumber: () => paper?.check(),
  submit: () => { if (message.send()) show(state().view); },
  finish: () => { if (message.finish()) show('feedback'); },
  revise: () => { dispatch({ type: 'revise' }); show('send'); },
  seeReply: () => show('feedback'),
  wrap: () => dispatchAndShow({ type: 'wrap' }, 'wrap'),
  nextDay: () => cameByOffice ? enterOffice() : openDay(days.find(item => item.id === store.wrapAction(days, data, days.indexOf(day)).day)),
  export: download
};

// A double click must not press the next screen's button too.
$('primary').addEventListener('click', event => { if (event.detail < 2) actions[event.currentTarget.dataset.action]?.(); });
$('welcomePrimary').addEventListener('click', event => {
  if (event.detail >= 2) return;
  startWork();
});
$('run').addEventListener('click', () => code?.run());
$('homeButton').addEventListener('click', () => show('month'));
$('landingMonth').addEventListener('click', () => show('month'));
$('welcomeBack').addEventListener('click', () => show('home'));

/* ---------- The office ---------- */

let cameByOffice = false;   // then the next day also starts in the office
const nextUp = () => days.find(item => item.id === store.homeAction(days, data).id);
const startWork = () => store.monthDone(days, data) ? show('closing') : openDay(nextUp());
const enterOffice = () => { cameByOffice = true; show('office'); };
for (const id of ['landingOffice', 'officeButton']) $(id).addEventListener('click', enterOffice);
$('officeSit').addEventListener('click', event => { if (event.detail < 2) startWork(); });
$('officeLeave').addEventListener('click', () => { cameByOffice = false; show('home'); });
window.addEventListener('keydown', event => {
  if (view !== 'office' || event.key.toLowerCase() !== 'e' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  if (document.querySelector('dialog[open]') || event.target.matches?.('input, select, textarea')) return;
  event.preventDefault();
  startWork();
});
$('sampleToggle').addEventListener('click', () => {
  const open = $('sample').hidden;
  $('sample').hidden = !open;
  $('sampleToggle').setAttribute('aria-expanded', String(open));
  $('sampleToggle').textContent = open ? 'Hide sample rows' : 'See sample rows';
});

shell.trackInput();
shell.wireDialogs({
  current: () => day,
  resetDay() {
    const target = day;
    unmount();
    data.modules[target.id] = target.initial();
    persist();
    day = target;
    show('month');
  },
  resetAll() {
    unmount();
    Object.assign(data, store.fresh(days));
    persist();
    day = days[0];
    show('home');
  }
});

window.addEventListener('storage', event => { if (keep.notice(event)) $('otherTab').hidden = false; });
$('reload').addEventListener('click', () => location.reload());
$('copyWork').addEventListener('click', async () => {
  const work = store.workText(days, data);
  try {
    await navigator.clipboard.writeText(work);
    $('copyWork').textContent = 'Copied';
    announce('Your work was copied.');
  } catch {
    $('copyBox').hidden = false;
    $('copyBox').value = work;
    $('copyBox').select();
    announce('Copy the selected text.');
  }
});
/* ---------- A save that could not be read ---------- */

// If no copy could be stored, the original is still in place and is offered from memory.
function oldSaves() {
  const kept = store.backups(getStorage);
  return loaded.damaged && !loaded.damaged.kept ? [loaded.damaged.text, ...kept] : kept;
}
function showOldSave() {
  $('oldSaveText').textContent = loaded.damaged && !loaded.damaged.kept
    ? 'It may be cut short, or made by a newer version of this page. This browser could not store a copy, so nothing is being saved over it. Copy or download it, and keep this tab open.'
    : 'It may be cut short, or made by a newer version of this page. A copy is kept in this browser, unchanged, and you can start again here without losing it.';
  $('oldSaveBox').hidden = true;
  $('oldSaveCopy').textContent = 'Copy it';
  $('oldSave').showModal();
}
$('oldSaveOpen').addEventListener('click', showOldSave);
$('oldSaveClose').addEventListener('click', () => $('oldSave').close());
$('oldSaveDownload').addEventListener('click', () => { saveFile('avighna-old-save.txt', oldSaves().join('\n\n')); announce('The old save was downloaded.'); });
$('oldSaveCopy').addEventListener('click', async () => {
  const work = oldSaves().join('\n\n');
  try {
    await navigator.clipboard.writeText(work);
    $('oldSaveCopy').textContent = 'Copied';
    announce('The old save was copied.');
  } catch {
    $('oldSaveBox').hidden = false;
    $('oldSaveBox').value = work;
    $('oldSaveBox').select();
    announce('Copy the selected text.');
  }
});

window.addEventListener('popstate', () => goTo(location.hash, { push: false }));
narrow.addEventListener('change', () => { if (!shell.outside(view) && view !== 'closing') placeTable(); });

/* ---------- Start ---------- */

goTo(location.hash, { push: false, focus: false });
$('storageWarning').hidden = storageOk;
if (loaded.damaged) showOldSave();
