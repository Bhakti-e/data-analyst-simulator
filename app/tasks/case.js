// The work step of a career day: the case data as a table or small sheet, or its facts, and the number field.
import { $, el, icon, announce } from '../dom.js';
import { columnName, show } from '../sheet.js';
import { chartBlock } from './chart.js';

// Rows in shown order after sorting on one column. Numbers sort as numbers.
export function sortRows(rows, column, direction) {
  if (column === null) return rows;
  const number = value => value !== '' && Number.isFinite(Number(value));
  return [...rows].sort((a, b) => {
    const [x, y] = [a[column], b[column]];
    return direction * (number(x) && number(y) ? Number(x) - Number(y) : String(x).localeCompare(String(y), undefined, { numeric: true }));
  });
}

export function mount({ day, getState, dispatch, redraw }) {
  const work = day.work;
  const host = $('caseView');
  let sort = { column: null, direction: 1 };

  const size = work.table ? { cols: Math.max(work.table.head.length, 3), rows: work.table.rows.length + 3 } : null;
  // The data sits in row 1 downwards, in the order shown; everything else is the learner's.
  function sheetCells() {
    const data = {};
    [work.table.head, ...sortRows(work.table.rows, sort.column, sort.direction)]
      .forEach((row, r) => row.forEach((value, c) => { data[columnName(c) + (r + 1)] = value; }));
    return { data, all: { ...getState().cells, ...data } };
  }

  // Long column names may break after an underscore so the table fits.
  const heading = name => el('span', {}, name.split(/(?<=_)/).flatMap((part, i) => i ? [el('wbr'), part] : [part]));
  const sorter = (name, i) => work.table.rows.length < 2 ? heading(name) : el('button', {
    type: 'button', class: 'sort', 'data-sort': String(i), 'aria-label': 'Sort by ' + name + (sort.column === i ? sort.direction > 0 ? ', sorted rising' : ', sorted falling' : ''),
    onclick: () => {
      sort = { column: i, direction: sort.column === i ? -sort.direction : 1 };
      render();
      host.querySelector('[data-sort="' + i + '"]').focus();
    }
  }, heading(name), el('span', { class: 'sort-mark', 'aria-hidden': 'true', text: sort.column !== i ? '↕' : sort.direction > 0 ? '↑' : '↓' }));

  function plainTable() {
    return el('div', { class: 'table-scroll case-table', tabindex: '0', role: 'region', 'aria-label': 'Case data' }, el('table', {},
      el('thead', {}, el('tr', {}, work.table.head.map((name, i) => el('th', { scope: 'col' }, sorter(name, i))))),
      el('tbody', {}, sortRows(work.table.rows, sort.column, sort.direction).map(row => el('tr', {}, row.map(value =>
        el('td', { class: value === '' ? 'blank' : undefined, text: value === '' ? 'blank' : value })))))));
  }

  function paintCells() {
    const { all } = sheetCells();
    for (const input of host.querySelectorAll('.cell-input')) {
      const address = input.dataset.cell;
      const result = show(address, all, size);
      if (input !== document.activeElement) input.value = all[address] === undefined ? '' : result.text;
      input.classList.toggle('is-error', !!result.error);
    }
  }
  function explain(address) {
    const { all } = sheetCells();
    const typed = all[address] ?? '';
    const result = show(address, all, size);
    $('sheetNote').textContent = result.error ? address + ' ' + result.text + ': ' + result.error : typed.startsWith('=') ? address + ' = ' + result.text : '';
    $('sheetNote').classList.toggle('is-error', !!result.error);
  }

  function grid() {
    const { data } = sheetCells();
    const letters = Array.from({ length: size.cols }, (_, c) => columnName(c));
    return el('div', { class: 'table-scroll sheet', tabindex: '0', role: 'region', 'aria-label': 'Sheet with the case data' }, el('table', {},
      el('thead', {}, el('tr', {}, el('th', { class: 'row-head' }), letters.map(letter => el('th', { scope: 'col', text: letter })))),
      el('tbody', {}, Array.from({ length: size.rows }, (_, r) => el('tr', {},
        el('th', { scope: 'row', class: 'row-head', text: String(r + 1) }),
        letters.map((letter, c) => {
          const address = letter + (r + 1);
          if (data[address] !== undefined) {
            if (r === 0) return el('td', { class: 'sheet-head' }, sorter(data[address], c));
            return el('td', { class: data[address] === '' ? 'blank' : undefined, text: data[address] === '' ? 'blank' : data[address] });
          }
          return el('td', { class: 'free' }, el('input', {
            class: 'cell-input', 'data-cell': address, 'aria-label': 'Cell ' + address, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off', maxlength: '160',
            onfocus: event => { event.target.value = getState().cells[address] ?? ''; explain(address); },
            oninput: event => { dispatch({ type: 'cell', address, typed: event.target.value }); },
            onblur: () => { paintCells(); explain(address); },
            onkeydown: event => {
              if (event.key !== 'Enter' || event.metaKey || event.ctrlKey) return;
              event.preventDefault();
              const below = host.querySelector('[data-cell="' + letter + (r + 2) + '"]');
              if (below) below.focus(); else event.target.blur();
              paintCells(); explain(address);
            }
          }));
        }))))));
  }

  function numberField() {
    const { measure } = work;
    const state = getState();
    const locked = state.status === 'approved';
    const input = el('input', {
      id: 'measure', type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: '45',
      'aria-describedby': 'measureNote', readonly: locked,
      oninput: event => {
        dispatch({ type: 'measure', value: event.target.value });
        $('measureNote').replaceChildren();
        $('measureNote').className = 'measure-note';
        event.target.removeAttribute('aria-invalid');
      },
      onkeydown: event => { if (event.key === 'Enter') { event.preventDefault(); check(); } }
    });
    input.value = state.measure;
    const money = measure.unit === 'INR';
    return el('div', { class: 'measure' },
      el('label', { for: 'measure', class: 'field-label', text: measure.label }),
      el('div', { class: 'measure-row' }, money && el('span', { class: 'unit', text: '₹' }), input, !money && el('span', { class: 'unit', text: measure.unit })),
      el('p', { id: 'measureNote', class: 'measure-note', role: 'status' }));
  }
  function paintNote() {
    const state = getState();
    const note = $('measureNote');
    if (!note) return;
    const right = !!state.verified && state.measure.trim() === state.verified.value;
    const wrong = !!state.numberNote;
    note.className = 'measure-note' + (right ? ' is-pass' : wrong ? ' is-fix' : '');
    note.replaceChildren(...(right ? [icon('check'), el('span', { text: work.number(state) + ' matches the data.' })]
      : wrong ? [icon('alert'), el('span', { text: state.numberNote + (state.verified ? ' Your checked number still counts.' : '') })] : []));
    if (wrong) $('measure').setAttribute('aria-invalid', 'true');
    else $('measure').removeAttribute('aria-invalid');
    $('measure').readOnly = state.status === 'approved';
  }

  // What the person asked, the evidence and the answer, as one group.
  function opening() {
    return el('div', { class: 'opening' },
      el('span', { class: 'avatar', 'aria-hidden': 'true', text: work.who[0] }),
      el('p', {}, el('strong', { class: 'sr-only', text: work.who + ' says: ' }), work.opening));
  }
  function evidence() {
    if (work.facts) return [el('dl', { class: 'facts' }, work.facts.map(([term, value]) => el('div', {}, el('dt', { text: term }), el('dd', { text: value }))))];
    if (work.sheet) return [grid(),
      el('p', { class: 'caption', text: 'Click an empty cell and start with =. SUM, AVERAGE, COUNT, COUNTIF, SUMIF and + - * / work.' }),
      el('p', { id: 'sheetNote', class: 'sheet-note', role: 'status' })];
    return [plainTable()];
  }
  const meanings = () => work.columns.length > 0 && el('dl', { class: 'meanings' }, work.columns.map(([name, meaning]) =>
    el('div', {}, el('dt', {}, el('code', { text: name })), el('dd', { text: meaning }))));
  function brief() {
    const done = day.brief;
    return el('details', { class: 'disclosure' }, el('summary', { text: 'Full brief' }),
      el('div', { class: 'prose' }, done.paragraphs.slice(1).map(line => el('p', { text: line }))),
      el('p', {}, el('strong', { text: 'Your goal: ' }), done.goal),
      el('ul', { class: 'checklist' }, done.done.map(line => el('li', { text: line }))));
  }

  function chart() {
    const state = getState();
    return chartBlock(work.chart, state.chart, {
      locked: state.status === 'approved', checked: !!state.verified,
      change: (key, value) => {
        dispatch({ type: 'chart', key, value });
        redraw();
        host.querySelector('input[name="chart-' + key + '"][value="' + value + '"]')?.focus({ preventScroll: true });
        // On a phone the choices go to the top so the chart under them is in view.
        if (window.matchMedia('(max-width: 760px)').matches) host.querySelector('.chart-controls').scrollIntoView({ block: 'start' });
      }
    });
  }

  function render() {
    // What was asked is the goal of the page, so it sits together in its own block.
    const head = [el('div', { class: 'case-goal' }, ...[opening(), el('h2', { id: 'caseHeading', class: 'page-title', tabindex: '-1', text: work.question })].filter(Boolean))];
    const data = [...evidence(), meanings()];
    let body;
    if (work.chart) {
      const { controls, output } = chart();
      // In reading order the chart follows its choices; wide screens move it into the second column.
      body = [...head, el('div', { class: 'chart-layout' }, el('div', {}, ...data.filter(Boolean)), controls, output, el('div', {}, numberField(), brief()))];
    } else if (work.sheet && work.measure) {
      // A sheet is tall, so the answer sits beside it instead of below the fold.
      body = [...head, el('div', { class: 'sheet-layout' }, el('div', {}, ...data.filter(Boolean)), el('div', { class: 'answer' }, numberField(), brief()))];
    } else {
      body = [...head, ...data, work.measure && numberField(), brief()];
    }
    const wide = work.chart || (work.sheet && work.measure);
    host.replaceChildren(el('div', { class: 'page case-page' + (wide ? ' page-wide' : '') }, body.filter(Boolean)));
    if (work.sheet) paintCells();
    if (work.measure) paintNote();
  }

  function check() {
    const state = getState();
    if (state.status === 'approved') return;
    // A checked number with a chart that misleads: show the reason beside the chart.
    if (work.chart && state.verified && !work.chartOk(state)) {
      const first = host.querySelector('input[name="chart-measure"]');
      announce('Change the chart before you go on. ' + (host.querySelector('.chart-note')?.textContent ?? 'Pick what to show and how to draw it.'));
      first.focus();
      first.scrollIntoView({ block: 'center' });
      return;
    }
    if (!state.measure.trim()) {
      $('measureNote').className = 'measure-note is-fix';
      $('measureNote').replaceChildren(icon('alert'), el('span', { text: 'Enter your number first.' }));
      $('measure').focus({ preventScroll: true });
      $('measureNote').scrollIntoView({ block: 'nearest' });
      return;
    }
    dispatch({ type: 'check' });
    redraw();
    const after = getState();
    if (after.numberNote) { $('measure').focus({ preventScroll: true }); announce(after.numberNote); }
    else announce('Your number matches the data.');
    // The message, not just the field, has to clear the action bar.
    $('measureNote').scrollIntoView({ block: 'nearest' });
  }

  // Redrawing keeps the sheet and field in place once built, so focus and typing are not lost.
  return {
    // A chart is redrawn from the choices; the other pages keep their sheet and field in place.
    render() { if (!host.firstChild || work.chart) render(); else if (work.measure) paintNote(); },
    check,
    destroy: () => host.replaceChildren()
  };
}
