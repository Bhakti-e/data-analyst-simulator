// The frame around every day: header, steps, action bar, dialogs, address routing and focus.
import { $, el, icon, setVisible } from './dom.js';

export const VIEWS = Object.freeze(['brief', 'work', 'send', 'feedback', 'wrap']);
// Screens outside the working frame: the landing page, all days, and the office.
const OUTSIDE = { home: 'landing', month: 'welcome', office: 'office' };
export const outside = view => view in OUTSIDE;
const HEADINGS = { closing: 'closingHeading', home: 'landingHeading', month: 'welcomeHeading', office: 'officeTask', brief: 'taskHeading', work: 'workHeading', case: 'caseHeading', send: 'sendHeading', feedback: 'feedbackHeading', wrap: 'wrapHeading' };

/* ---------- Addresses: #day2/work, and nothing for the landing page ---------- */

export function parseHash(hash, ids) {
  const [first, second] = String(hash).replace(/^#/, '').split('/');
  if (ids.includes(first) && VIEWS.includes(second)) return { day: first, view: second };
  if (['closing', 'month', 'office'].includes(first)) return { day: null, view: first };
  // Short addresses without a day mean day 1.
  if (VIEWS.includes(first)) return { day: ids[0], view: first };
  return { day: null, view: 'home' };
}
export const formatHash = (day, view) => view === 'home' ? '' : ['closing', 'month', 'office'].includes(view) ? '#' + view : '#' + day + '/' + view;

export function writeAddress(day, view, push) {
  const hash = formatHash(day, view);
  if (location.hash !== hash) history[push ? 'pushState' : 'replaceState'](null, '', hash || location.pathname);
}

/* ---------- Drawing ---------- */

// A career day works on a data page instead of the editor, so its work step is its own screen.
export function showScreen(view, paper) {
  const screen = view === 'work' && paper ? 'case' : view;
  for (const [name, id] of Object.entries(OUTSIDE)) setVisible($(id), name === view);
  setVisible($('workspace'), !outside(view));
  document.body.dataset.view = view;
  if (!outside(view)) $('workspace').dataset.screen = screen;
  for (const name of [...VIEWS, 'case', 'closing']) setVisible($(name + 'View'), name === screen);
}

export function scrollToTop() {
  for (const id of ['body', 'main', 'rail']) $(id).scrollTop = 0;
  for (const view of document.querySelectorAll('.view')) view.scrollTop = 0;
}

export const focusHeading = view => $(HEADINGS[view === 'work' && !$('caseView').hidden ? 'case' : view])?.focus({ preventScroll: true });

export function renderHeader(day) {
  $('dayTitle').textContent = day.heading;
  $('helpText').textContent = day.help;
}

export function renderSteps(day, state, view, go) {
  $('steps').replaceChildren(...day.steps.map((step, i) => {
    const current = view === step.view;
    const done = day.stepDone(state, step.view);
    const mark = el('span', { class: 'step-mark', 'aria-hidden': 'true' }, done ? icon('check') : String(i + 1));
    const label = [mark, el('span', { class: 'step-label', text: step.label }),
      el('span', { class: 'sr-only', text: done ? ', done' : current ? ', current step' : ', not done' })];
    const body = !current && day.reachable(state, step.view)
      ? el('button', { type: 'button', class: 'step', onclick: () => go(step.view) }, label)
      : el('span', { class: 'step' }, label);
    return el('li', { class: (done ? 'is-done ' : '') + (current ? 'is-current' : ''), 'aria-current': current ? 'step' : false }, body);
  }));
}

/* The action bar holds exactly one primary button. On the work screen "Run" is that button until a result is verified. */
export function renderActions({ view, action, busy, other, note, hasRun }) {
  const run = $('run'), primary = $('primary'), alt = $('alt');
  const runIsPrimary = action.id === 'run';
  run.hidden = view !== 'work' || !hasRun;
  run.className = 'btn ' + (runIsPrimary ? 'btn-primary' : 'btn-secondary');
  run.textContent = busy ? 'Running' : note.runLabel;
  run.setAttribute('aria-busy', String(!!busy));
  run.setAttribute('aria-disabled', String(!!busy));
  primary.hidden = runIsPrimary;
  if (!runIsPrimary) { primary.textContent = action.label; primary.dataset.action = action.id; }
  alt.hidden = !other;
  if (other) { alt.textContent = other.label; alt.onclick = other.go; }
  $('actionNote').textContent = note.text;
}

/* ---------- Dialogs ---------- */

export function wireDialogs({ resetDay, resetAll, current }) {
  let scope = 'day';
  const ask = (kind) => {
    scope = kind;
    const day = current();
    $('confirmHeading').textContent = kind === 'all' ? 'Start every day over?' : 'Start day ' + day.n + ' over?';
    $('confirmText').textContent = kind === 'all'
      ? 'This deletes the work and replies saved on this page. Days brought over from the earlier version stay counted.'
      : 'This deletes your work and replies for day ' + day.n + ' from this browser. Other days are kept.';
    $('help').close();
    $('confirm').showModal();
  };
  $('helpButton').addEventListener('click', () => $('help').showModal());
  $('helpClose').addEventListener('click', () => $('help').close());
  $('helpReset').addEventListener('click', () => ask('day'));
  $('welcomeReset').addEventListener('click', () => ask('all'));
  $('confirmKeep').addEventListener('click', () => $('confirm').close());
  $('confirmReset').addEventListener('click', () => { $('confirm').close(); (scope === 'all' ? resetAll : resetDay)(); });
}

/* Which way the learner is moving focus, so rings show for the keyboard and not for typing or clicking. */
export function trackInput() {
  const root = document.documentElement;
  document.addEventListener('keydown', event => { if (event.key === 'Tab') root.dataset.nav = 'keys'; }, true);
  document.addEventListener('pointerdown', () => { root.dataset.nav = 'pointer'; }, true);
  document.addEventListener('input', () => { root.dataset.nav = 'typing'; }, true);
}
