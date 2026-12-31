// The code step: editor, run, hints and results, shared by all three days.
import { EditorView, EditorState, basicSetup, keymap, indentWithTab, indentUnit, language, oneDark } from '../../editor-engine.js?v=1';
import { $, el, icon, table, announce, setVisible } from '../dom.js';
import { sqlRunner } from '../runners/sql.js';
import { pythonRunner, STAGES } from '../runners/python.js';

export const QUERY_LIMIT = 8000;
const MODE_NAMES = { python: 'Python', sql: 'SQL' };

/* ---------- Pure ---------- */

const cellOk = value => value === null || ['number', 'string', 'boolean'].includes(typeof value);
const text = (value, max, fallback = '') => typeof value === 'string' ? value.slice(0, max) : fallback;

// valueOk says what a verified answer looks like for this day; a pass without one is not believed.
export function cleanRun(run, valueOk) {
  if (!run || typeof run !== 'object' || typeof run.sql !== 'string' || !['pass', 'fail', 'error', 'explore'].includes(run.kind)) return null;
  if (run.kind === 'pass' && !valueOk(run.value)) return null;
  if (!Array.isArray(run.columns) || !Array.isArray(run.rows)) return null;
  if (!run.rows.every(row => Array.isArray(row) && row.every(cellOk))) return null;
  return {
    sql: run.sql, kind: run.kind, pass: run.kind === 'pass',
    headline: text(run.headline, 200), hint: text(run.hint, 800), error: text(run.error, 800),
    columns: run.columns.map(String), rows: run.rows.slice(0, 20),
    total: Number.isInteger(run.total) ? run.total : run.rows.length,
    truncated: !!run.truncated, value: valueOk(run.value) ? run.value : null,
    ...(run.mode === 'python' || run.mode === 'sql' ? { mode: run.mode, log: text(run.log, 2000) } : {})
  };
}

export function restore(raw, { starters, valueOk }) {
  const modes = Object.keys(starters);
  const verified = raw ? cleanRun(raw.verified, valueOk) : null;
  return {
    mode: modes.includes(raw?.mode) ? raw.mode : modes[0],
    drafts: Object.fromEntries(modes.map(mode => [mode, text(raw?.drafts?.[mode], QUERY_LIMIT, starters[mode])])),
    run: raw ? cleanRun(raw.run, valueOk) : null,
    verified: verified?.pass ? verified : null,
    hintsShown: Math.min(3, Math.max(0, Math.trunc(Number(raw?.hintsShown)) || 0))
  };
}

export const isDone = state => !!state.verified;
// The third hint opens only after the learner has tried something.
export const hintLocked = state => state.hintsShown === 2 && !state.run;

// What the hint box shows at position `at`, and where its buttons can go.
export function hintView(hints, state, at, locked) {
  const shown = Math.min(state.hintsShown, hints.length);
  const index = Math.max(0, Math.min(at, shown - 1));
  const atEdge = index === shown - 1;
  const blocked = atEdge && locked;
  return { index, hint: shown ? hints[index] : null, canPrevious: index > 0, canNext: index < hints.length - 1 && !blocked, blocked };
}

/* Refuses a change that would take the query past the limit, and reports it, instead of cutting text. */
export const limitDocument = (State, onRefused, max = QUERY_LIMIT) => State.transactionFilter.of(transaction => {
  if (!transaction.docChanged || transaction.newDoc.length <= max) return transaction;
  onRefused();
  return [];
});

/* editor-engine.js exports its dark theme but not the highlight builder. The dark theme carries both the
   builder and the syntax tags, so this palette is assembled from those. Returns [] if the engine
   changes shape, which leaves CodeMirror's own colours in place. */
export function paletteSyntax(dark) {
  const parts = [dark?.[1] ?? []].flat(Infinity);
  const provider = parts.find(part => part?.value?.specs);
  const style = provider?.value;
  // The same list holds the generated CSS for those colours; it has to be swapped along with the style.
  const sheet = parts.find(part => part?.value && part.value === style?.module);
  if (!provider?.facet?.of || !sheet?.facet?.of || !style.constructor.define) return [];
  const tags = new Map();
  for (const spec of style.specs) for (const tag of [spec.tag].flat()) tags.set(String(tag), tag);
  const rule = (color, ...names) => ({ tag: names.map(name => tags.get(name)).filter(Boolean), color: 'var(' + color + ')' });
  const rules = [
    rule('--syn-keyword', 'keyword'),
    rule('--syn-name', 'typeName', 'standard(name)', 'function(variableName)', 'atom', 'bool'),
    rule('--syn-string', 'string'),
    rule('--syn-number', 'number'),
    rule('--syn-operator', 'operator', 'operatorKeyword'),
    rule('--syn-comment', 'comment', 'meta')
  ].filter(item => item.tag.length);
  const palette = style.constructor.define(rules);
  return [...parts.filter(part => part !== provider && part !== sheet), sheet.facet.of(palette.module), provider.facet.of(palette)];
}

// The table and its columns are offered ahead of look-alike keywords, so "ord" completes to orders, not order.
export const nameSource = names => context => {
  const word = context.matchBefore(/\w+/);
  if (!word && !context.explicit) return null;
  return {
    from: word ? word.from : context.pos, validFor: /^\w*$/,
    // A name given as a list is a table; otherwise the first name is the table and the rest are columns.
    options: names.map((name, i) => {
      const table = Array.isArray(name) || (i === 0 && !names.some(Array.isArray));
      return { label: Array.isArray(name) ? name[0] : name, type: table ? 'class' : 'property', detail: table ? 'table' : 'column', boost: table ? 99 : 90 };
    })
  };
};

/* ---------- Screen ---------- */

const THEME = {
  '&': { height: '100%', backgroundColor: 'var(--color-editor)', color: 'var(--color-ink)', fontSize: 'var(--fs-input)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.6' },
  '.cm-content': { caretColor: 'var(--color-ink)', padding: 'var(--s-3) 0' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--color-ink)', borderLeftWidth: '2px' },
  '.cm-gutters': { backgroundColor: 'var(--color-editor)', color: 'var(--color-muted)', border: 'none' },
  // The caret line is marked in the gutter: a filled line would hide a selection drawn behind it.
  '.cm-activeLine': { backgroundColor: 'transparent' },
  // Selected words turn to ink, so no syntax colour has to be read on the selection fill.
  '.cm-line ::selection, .cm-line::selection': { color: 'var(--color-ink)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--color-active-line)', color: 'var(--color-ink)' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'var(--color-selection)' },
  '.cm-selectionMatch': { backgroundColor: 'var(--color-active-line)' },
  '&.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--color-selection)' },
  '.cm-tooltip': { backgroundColor: 'var(--color-sunken)', border: 'none', borderRadius: 'var(--radius-control)', boxShadow: 'var(--shadow-overlay)' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'var(--color-action)', color: 'var(--color-on-action)' },
  '.cm-tooltip.cm-tooltip-autocomplete > ul': { fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-13)' }
};

export function mount({ day, getState, dispatch, redraw, showResults }) {
  const config = day.code;
  const listeners = new AbortController();
  const on = (node, type, handler) => node.addEventListener(type, handler, { signal: listeners.signal });
  const runners = {};
  let running = null;
  let notice = null;      // a failure that is not about the learner's code, such as Python being offline
  let hintsOpen = false;
  let hintAt = 0;
  let sequence = 0;
  let ticker = 0;
  let destroyed = false;

  const mode = () => config.mode(getState());
  const onScreen = () => !$('workView').hidden && !$('workspace').hidden;

  const theme = EditorView.theme(THEME, { dark: true });
  const createState = () => {
    const doc = config.text(getState());
    const python = mode() === 'python';
    // Built once per editor state: CodeMirror matches sources by identity between keystrokes.
    const names = [{ autocomplete: nameSource(config.names(mode())) }];
    return EditorState.create({
      doc,
      selection: { anchor: doc.length },
      extensions: [
        keymap.of([{ key: 'Mod-Enter', run: () => { run(); return true; } }, indentWithTab]),
        basicSetup,
        language(python ? 'py' : 'sql'),
        indentUnit.of(python ? '    ' : '  '),
        EditorState.languageData.of(() => names),
        limitDocument(EditorState, () => { $('limitNote').hidden = false; }),
        paletteSyntax(oneDark),
        theme,
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': python ? 'Python code' : 'SQL query', 'aria-describedby': 'editorHelp', spellcheck: 'false', autocapitalize: 'off' }),
        EditorView.updateListener.of(update => {
          if (!update.docChanged) return;
          $('limitNote').hidden = true;
          $('editorPanel').classList.remove('is-tabbed');
          dispatch({ type: 'edit', query: update.state.doc.toString() });
          renderStale();
        })
      ]
    });
  };
  const editor = new EditorView({ parent: $('editor'), state: createState() });

  /* ----- Running ----- */

  async function run() {
    if (running || !onScreen()) return;
    const language_ = mode();
    const code = editor.state.doc.toString();
    const id = ++sequence;
    const runner = runners[language_] ??= config.runner ? config.runner() : language_ === 'python' ? pythonRunner() : sqlRunner();
    notice = null;
    running = { mode: language_, stage: language_ === 'python' && !runner.ready ? 'python' : 'run', since: Date.now(), loading: language_ === 'python' && !runner.ready };
    showResults();
    if (running.loading) {
      ticker = setInterval(() => { const node = $('elapsed'); if (node) node.textContent = Math.round((Date.now() - running.since) / 1000) + ' s so far'; }, 1000);
      announce('Downloading Python. This happens once.');
    }
    redraw();
    const reply = await runner.run({ ...config.request(), ...config.requestFor?.(getState()), code }, stage => {
      if (id !== sequence || !running) return;
      running.stage = stage;
      if (running.loading) renderResults();
    });
    if (destroyed || id !== sequence) return;
    clearInterval(ticker);
    running = null;
    // The result needs the room the hint was using.
    if (hintsOpen) openHints(false);
    if (reply.offline) {
      notice = reply.hint;
      if (onScreen()) { redraw(); announce(reply.hint); }
      return;
    }
    const record = config.judge(code, language_, reply);
    dispatch({ type: 'ran', run: record });
    // The learner may have moved on. Redrawing another screen would take their focus.
    if (!onScreen()) return;
    redraw();
    $('results').scrollTop = 0;
    const verified = getState().verified;
    announce(record.headline + '. ' + record.hint + (!record.pass && verified ? ' ' + config.kept(verified) : ''));
  }

  /* ----- Hints ----- */

  function renderHints() {
    const state = getState();
    const list = config.hints(mode(), state);
    const view = hintView(list, state, hintAt, config.hintLocked(state));
    hintAt = view.index;
    setVisible($('hintPanel'), hintsOpen);
    $('hintOpen').setAttribute('aria-expanded', String(hintsOpen));
    if (!view.hint) return;
    $('hintHeading').textContent = 'Hint ' + (view.index + 1) + ' of ' + list.length;
    $('hintPrevious').setAttribute('aria-disabled', String(!view.canPrevious));
    $('hintNext').setAttribute('aria-disabled', String(!view.canNext));
    $('hintLock').hidden = !view.blocked;
    $('hintLock').textContent = config.lockReason;
    if (view.blocked) $('hintNext').setAttribute('aria-describedby', 'hintLock');
    else $('hintNext').removeAttribute('aria-describedby');
    const { name, text: body, code, after } = view.hint;
    $('hintText').replaceChildren(...[
      el('h3', { text: name }),
      el('p', { text: body }),
      code && el('pre', { text: code }),
      after && el('p', { text: after })
    ].filter(Boolean));
  }
  function openHints(open) {
    hintsOpen = open;
    if (open && !getState().hintsShown) dispatch({ type: 'hint' });
    if (open) hintAt = getState().hintsShown - 1;
    $('workView').dataset.hints = String(open);
    renderHints();
    editor.requestMeasure();
  }
  function step(by) {
    const state = getState();
    const view = hintView(config.hints(mode(), state), state, hintAt, config.hintLocked(state));
    if (by > 0 ? !view.canNext : !view.canPrevious) return;
    hintAt = view.index + by;
    if (hintAt >= state.hintsShown) dispatch({ type: 'hint' });
    renderHints();
  }
  on($('hintOpen'), 'click', () => openHints(!hintsOpen));
  on($('hintClose'), 'click', () => { openHints(false); $('hintOpen').focus(); });
  on($('hintPrevious'), 'click', () => step(-1));
  on($('hintNext'), 'click', () => step(1));

  /* ----- Language tabs ----- */

  function renderModes() {
    $('modes').hidden = config.modes.length < 2;
    $('modes').replaceChildren(...config.modes.map(name => el('button', {
      type: 'button', text: MODE_NAMES[name], 'aria-pressed': String(name === mode()), 'data-mode': name,
      'aria-disabled': running ? 'true' : undefined,
      onclick: () => {
        if (running || name === mode()) return;
        dispatch({ type: 'mode', mode: name });
        notice = null;
        editor.setState(createState());
        render();
        $('modes').querySelector('[data-mode="' + name + '"]').focus();
      }
    })));
  }

  /* ----- Results ----- */

  const stale = () => {
    const state = getState();
    return !running && !!state.run && (state.run.sql !== config.text(state) || (state.run.mode ?? 'sql') !== mode());
  };
  function renderStale() {
    const old = stale();
    $('staleNote').hidden = !old;
    $('results').classList.toggle('is-stale', old);
  }

  function renderProgress() {
    const at = STAGES.findIndex(([id]) => id === running.stage);
    return el('div', { class: 'loading' },
      el('p', { text: 'Getting Python ready. This happens once per visit.' }),
      el('ol', {}, STAGES.map(([, name], i) => el('li', { class: i < at ? 'is-done' : i === at ? 'is-now' : '' },
        i < at ? icon('check') : el('span', { class: 'dot', 'aria-hidden': 'true' }),
        name + (i < at ? ', done' : i === at ? ', in progress' : '')))),
      el('p', { id: 'elapsed', class: 'muted', text: Math.round((Date.now() - running.since) / 1000) + ' s so far' }));
  }

  function renderResults() {
    const host = $('results');
    const state = getState();
    const record = state.run;
    const noun = mode() === 'python' ? 'code' : 'query';
    host.setAttribute('aria-busy', String(!!running));
    if (running) {
      host.replaceChildren(running.loading ? renderProgress() : el('p', { class: 'empty', text: 'Running your ' + noun + '…' }));
    } else if (notice) {
      host.replaceChildren(
        el('div', { class: 'verdict verdict-error' }, icon('cross'), el('div', {}, el('h3', { text: 'Python is not available' }), el('p', { text: notice }),
          el('p', {}, el('button', { type: 'button', class: 'btn btn-secondary', id: 'retry', text: 'Try again', onclick: run })))));
    } else if (!record) {
      host.replaceChildren(el('p', { class: 'empty', text: state.verified ? 'Your verified result is saved.' : 'Run your ' + noun + ' to see the result here.' }));
    } else {
      const kind = { pass: 'check', fail: 'alert', error: 'cross', explore: 'table' }[record.kind];
      host.replaceChildren(...[
        el('div', { class: 'verdict verdict-' + record.kind }, icon(kind), el('div', {},
          el('h3', { text: record.headline }),
          el('p', { text: record.hint }),
          record.error && el('p', { class: 'engine-error' }, record.mode === 'python' ? 'Python said: ' : 'SQLite said: ', el('code', { text: record.error })))),
        !record.pass && state.verified && el('p', { class: 'kept' }, icon('check'), config.kept(state.verified)),
        record.rows.length > 0 && table(record.columns, record.rows, 'Result'),
        record.total > record.rows.length && el('p', { class: 'caption', text: 'Showing the first ' + record.rows.length + ' of ' + (record.truncated ? 'more than ' : '') + record.total + ' rows.' }),
        record.log && el('pre', { class: 'code-block', text: record.log })
      ].filter(Boolean));
    }
    renderStale();
  }

  function render() {
    $('workHeading').textContent = config.heading;
    $('hintOpen').hidden = false;
    $('workView').dataset.ran = String(!!getState().run || !!running || !!notice);
    $('workView').dataset.hints = String(hintsOpen);
    const note = config.note?.(getState()) ?? '';
    $('targetNote').textContent = note;
    $('targetNote').hidden = !note;
    renderModes();
    renderHints();
    renderResults();
    editor.requestMeasure();
  }

  on(document, 'keydown', event => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.defaultPrevented && onScreen() && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      run();
    }
  });
  $('limitNote').hidden = true;
  setVisible($('hintPanel'), false);

  return {
    render, run,
    get busy() { return !!running; },
    measure: () => editor.requestMeasure(),
    // Puts the saved draft back into the editor after something outside changed it.
    reload() { editor.setState(createState()); renderStale(); },
    primary: () => day.primary(getState(), 'work'),
    focus: () => $('workHeading').focus({ preventScroll: true }),
    destroy() {
      destroyed = true;
      clearInterval(ticker);
      listeners.abort();
      Object.values(runners).forEach(runner => runner.stop());
      editor.destroy();
      $('editor').replaceChildren();
      $('results').replaceChildren();
    }
  };
}
