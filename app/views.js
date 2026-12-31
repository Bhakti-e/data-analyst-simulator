// Screens that only read: home path, brief, reply thread and wrap-up.
import { $, el, icon, table, bars } from './dom.js';

const MARKS = { done: 'check', locked: 'lock' };

// One line per day, grouped by week. Only the week being worked on is open.
export function renderHome({ count, total, weeks, note, next, today }) {
  $('homeNext').textContent = next;
  $('homeToday').textContent = today;
  $('homeCount').textContent = count + ' of ' + total + ' done';
  $('homeBar').max = total;
  $('homeBar').value = count;
  $('importNote').textContent = note;
  $('importNote').hidden = !note;
  $('path').replaceChildren(...weeks.map(week => {
    const rows = week.rows.map(row => {
      const inside = [
        el('span', { class: 'path-mark', 'aria-hidden': 'true' }, MARKS[row.state] ? icon(MARKS[row.state]) : row.n === total ? '' : String(row.n)),
        el('span', { class: 'path-title' }, el('span', { class: 'sr-only', text: row.label + ': ' }), row.title),
        el('span', { class: 'path-status', text: row.status })
      ];
      return el('li', { class: 'path-day is-' + row.state, 'data-day': String(row.n) }, row.go
        ? el('button', { type: 'button', class: 'path-row', onclick: row.go }, inside)
        : el('span', { class: 'path-row' }, inside));
    });
    return el('li', { class: 'week-block' }, el('details', { class: 'week', open: week.open || window.matchMedia('(min-width: 901px)').matches },
      el('summary', {}, el('span', { class: 'week-name' }, week.name + ' · ' + week.theme), el('span', { class: 'week-count', text: week.done + ' of ' + week.rows.length })),
      el('ol', { class: 'week-days' }, rows)));
  }));
}

// Fills the parts of the page that only change when the day changes.
export function renderBrief(day) {
  const brief = day.brief;
  $('taskHeading').textContent = day.title;
  $('briefFrom').textContent = $('railFrom').textContent = brief.from;
  $('goalText').textContent = brief.goal;
  for (const id of ['briefText', 'railBrief']) $(id).replaceChildren(...brief.paragraphs.map(line => el('p', { text: line })));
  for (const id of ['doneList', 'railDone']) $(id).replaceChildren(...brief.done.map(line => el('li', { text: line })));
  const column = ([name, type, meaning]) =>
    el('div', {}, el('dt', {}, el('code', { text: name }), el('span', { class: 'type', text: type.toLowerCase() })), el('dd', { text: meaning }));
  // Days with more than one table name each above its columns.
  $('columns').replaceChildren(...(brief.tables
    ? brief.tables.flatMap(item => [el('div', { class: 'table-name' }, el('dt', {}, el('code', { text: item.name }), el('span', { class: 'type', text: 'table' })), el('dd', { text: item.about })), ...item.columns.map(column)])
    : brief.columns.map(column)));
  $('tableBlock').classList.toggle('is-long', !!brief.long);
  $('tableNote').textContent = brief.tableNote ?? '';
  $('tableNote').hidden = !brief.tableNote;
  // Career days list what their own columns mean; days without a table hide the block.
  $('tableTitle').replaceChildren(...(brief.tableTitle ? [brief.tableTitle] : ['The ', el('code', { text: 'orders' }), ' table']));
  $('tableBlock').hidden = !brief.columns.length;
  $('briefSide').hidden = !brief.columns.length;
  $('sampleToggle').hidden = !brief.sample.length;
  $('sample').replaceChildren(...(brief.sample.length ? [
    table(brief.sampleNames, brief.sample.map(row => brief.sampleNames.map(name => row[name])), 'Sample rows from orders'),
    el('p', { class: 'caption', text: brief.sampleNote })] : []));
  $('sample').hidden = true;
  $('sampleToggle').setAttribute('aria-expanded', 'false');
  $('sampleToggle').textContent = 'See sample rows';
}

export function renderSummary(day, state, readBrief) {
  const summary = day.summary(state);
  return [
    el('h2', { text: summary.heading ?? 'Your verified result' }),
    summary.figure && el('p', { class: 'figure' }, el('strong', { text: summary.figure }), ' ' + summary.label),
    summary.code && el('pre', { class: 'code-block', text: summary.code }),
    summary.code && el('p', { class: 'kept' }, icon('check'), 'Also correct on a changed test copy'),
    summary.code && el('p', { class: 'muted', text: summary.source ?? 'The source ledger is unchanged. Your code only read it.' }),
    summary.notes?.length > 0 && el('ul', { class: 'summary-notes' }, summary.notes.map(line => el('li', { text: line }))),
    el('button', { type: 'button', class: 'btn btn-quiet flush', onclick: readBrief }, 'Read the brief again')
  ].filter(Boolean);
}

const mail = item => el('li', { class: 'mail mail-' + item.who.toLowerCase() },
  el('span', { class: 'avatar', 'aria-hidden': 'true', text: item.who[0] }),
  el('div', { class: 'mail-body' }, ...[
    el('h3', {}, item.who, item.role && el('span', { class: 'role', text: item.role })),
    item.status && el('p', { class: 'status status-fix' }, icon('alert'), item.status),
    ...(item.paragraphs ?? []).map(line => el('p', { class: 'said', text: line })),
    item.list && el('ul', { class: 'fix-list' }, item.list.map(line => el('li', { text: line }))),
    item.note && el('p', { class: 'muted', text: item.note }),
    item.outcome && el('dl', { class: 'outcome' }, item.outcome.map(([term, was, now]) =>
      el('div', {}, el('dt', { text: term }), el('dd', {}, was && el('s', { text: was }), was && ' ', el('strong', { text: now })))))
  ].filter(Boolean)));

export function renderFeedback(day, state) {
  const thread = day.thread(state);
  const entries = thread.messages.map(mail);
  // The latest exchange stays in view; older attempts fold away.
  const latest = entries.splice(-thread.latest);
  $('feedbackView').replaceChildren(el('div', { class: 'page' }, ...[
    el('h2', { id: 'feedbackHeading', class: 'page-title', tabindex: '-1', text: thread.title }),
    entries.length > 0 && el('details', { class: 'disclosure earlier' }, el('summary', { text: 'Earlier messages (' + entries.length + ')' }), el('ol', { class: 'thread' }, entries)),
    el('ol', { class: 'thread' }, latest)
  ].filter(Boolean)));
}

// What the learner had in front of them, kept beside the message while they write and read replies.
export function renderUsed(day, state) {
  if (day.final) {
    const queries = day.targets(state).filter(id => state.accepted?.[id]);
    return queries.length ? [el('h2', { text: 'Your checked queries' }),
      ...queries.map(id => el('details', { class: 'disclosure query-fold' }, el('summary', { text: window.AvighnaMessyData.specFor(id).title }),
        el('pre', { class: 'code-block', tabindex: '0', text: state.accepted[id].sql.trim() })))] : [];
  }
  const work = day.code ? null : day.work;
  if (!work) return [];
  const data = work.facts
    ? el('dl', { class: 'facts' }, work.facts.map(([term, value]) => el('div', {}, el('dt', { text: term }), el('dd', { text: value }))))
    : el('div', { class: 'table-scroll case-table', tabindex: '0', role: 'region', 'aria-label': 'The data you used' },
      table(work.table.head, work.table.rows.map(row => row.map(value => value === '' ? 'blank' : value)), 'The data you used'));
  // Long column names may break after an underscore, never inside a word.
  for (const cell of data.querySelectorAll('th')) cell.replaceChildren(...cell.textContent.split(/(?<=_)/).flatMap((part, i) => i ? [el('wbr'), part] : [part]));
  return [el('h2', { text: 'The data you used' }), data,
    work.columns.length > 0 && el('dl', { class: 'meanings' }, work.columns.map(([name, meaning]) =>
      el('div', {}, el('dt', {}, el('code', { text: name })), el('dd', { text: meaning }))))].filter(Boolean);
}

/* The wrap-up reads like the brief: a coral headline, what you did on paper, what it changed on sea. */
export function renderWrap(day, state) {
  const wrap = day.wrap(state);
  const messages = [...day.thread(state).messages].reverse();
  const changed = messages.find(item => item.outcome)?.outcome;
  const mine = messages.find(item => item.who === 'You');
  const sentIsCode = wrap.codeTitle === 'What you sent';
  const sent = sentIsCode ? wrap.code : (state.message?.trim() || [...(mine?.paragraphs ?? []), mine?.note].filter(Boolean).join('\n'));
  const query = sentIsCode ? wrap.extra : { title: wrap.codeTitle, code: wrap.code };
  $('wrapView').replaceChildren(el('div', { class: 'split wrap' },
    el('div', { class: 'split-main' },
      el('div', { class: 'brief-title' },
        el('p', { class: 'from', text: day.final ? 'Final project done' : 'Day ' + day.n + ' done' }),
        el('h2', { id: 'wrapHeading', class: 'wrap-title', tabindex: '-1', text: wrap.title }),
        el('p', { class: 'wrap-lead', text: wrap.lead })),
      el('div', { class: 'brief-body' }, ...[
        sent && el('h3', { text: 'What you sent' }),
        sent && el('blockquote', { class: 'sent', text: sent }),
        el('h3', { text: 'What you practised' }),
        el('ul', { class: 'checklist checklist-done' }, wrap.practised.map(line => el('li', {}, icon('check'), el('span', { text: line }))))
      ].filter(Boolean))),
    el('aside', { class: 'split-side', 'aria-label': 'What changed' }, ...[
      changed && el('h3', { text: 'What changed' }),
      changed && el('dl', { class: 'outcome' }, changed.map(([term, was, now]) =>
        el('div', {}, el('dt', { text: term }), el('dd', {}, was && el('s', { text: was }), was && ' ', el('strong', { text: now }))))),
      wrap.chart && bars(wrap.chart),
      query && el('h3', { text: query.title }),
      query && el('pre', { class: 'code-block', tabindex: '0', text: query.code })
    ].filter(Boolean))));
}

/* The end of the month, composed like a wrap-up: every item on paper, what was checked on sea. */
export function renderClosing(weeks) {
  const items = weeks.flatMap(week => week.items);
  const done = items.filter(item => item.status !== 'Not done yet').length;
  const kinds = [...items.reduce((out, item) => out.set(item.status, (out.get(item.status) ?? 0) + 1), new Map())];
  $('closingView').replaceChildren(el('div', { class: 'split wrap month-split' },
    el('div', { class: 'split-main' },
      el('div', { class: 'brief-title' },
        el('p', { class: 'from', text: done + ' of ' + items.length + ' done' }),
        el('h2', { id: 'closingHeading', class: 'wrap-title', tabindex: '-1', text: 'That is your month' }),
        el('p', { class: 'wrap-lead', text: 'These were small, fictional cases, and the habits carry over: check what a row stands for, say what is missing, and do not claim more than the data shows.' })),
      el('div', { class: 'brief-body' }, el('div', { class: 'month' }, weeks.map(week => el('section', {},
        el('h3', { text: week.name + ' · ' + week.theme }),
        el('ol', {}, week.items.map(item => el('li', {},
          el('span', { class: 'month-day', text: item.name }),
          el('span', { class: 'month-title', text: item.title }),
          el('span', { class: 'month-status', text: item.status }))))))))),
    el('aside', { class: 'split-side', 'aria-label': 'What was checked' },
      // The final project sits here too, so it is in view without scrolling the list.
      ...items.filter(item => item.name === 'Final project').flatMap(item => [el('h3', { text: item.name }), el('p', { class: 'month-final', text: item.title + ' · ' + item.status })]),
      el('h3', { text: 'What was checked' }),
      el('dl', { class: 'checked-counts' }, kinds.map(([status, count]) => el('div', {}, el('dt', { text: String(count) }), el('dd', { text: status })))),
      el('p', { text: 'Queries and numbers were tested against the data. Notes and emails were read by you only, nobody graded the wording.' }),
      el('h3', { text: 'Take it with you' }),
      el('p', { text: 'Download my month, below, saves your answers and queries as one text file. It is a record of practice, not a certificate.' }))));
}
