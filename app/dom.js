// Small DOM helpers. Text always goes in as text, never as markup. Nothing here touches the page on import.
export const $ = id => document.getElementById(id);

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false));
  return node;
}

const ICONS = {
  check: 'M4 10.5l4 4 8-9',
  cross: 'M5 5l10 10M15 5L5 15',
  alert: 'M10 4.5v7M10 15v.5',
  table: 'M3 4.5h14v11H3zM3 8.5h14M8 8.5v7',
  lock: 'M5 9.5h10v7H5zM7 9.5V7a3 3 0 0 1 6 0v2.5'
};
export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('class', 'icon icon-' + name);
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[name]);
  path.setAttribute('pathLength', '1');
  svg.append(path);
  return svg;
}

const numeric = (rows, i) => rows.length > 0 && rows.every(row => row[i] === null || typeof row[i] === 'number');

export function table(columns, rows, label) {
  return el('div', { class: 'table-scroll', tabindex: '0', role: 'region', 'aria-label': label },
    el('table', {},
      el('thead', {}, el('tr', {}, columns.map((name, i) => el('th', { scope: 'col', text: name, class: numeric(rows, i) ? 'num' : undefined })))),
      el('tbody', {}, rows.map(row => el('tr', {}, row.map((value, i) =>
        el('td', { text: value === null ? 'NULL' : String(value), class: numeric(rows, i) ? 'num' : undefined })))))));
}

/* A plain bar chart. Every bar carries its label and value as text. */
export function bars({ caption, groups, format }) {
  const max = Math.max(1, ...groups.flatMap(group => group.bars.map(bar => bar.value)));
  return el('figure', { class: 'chart' },
    el('figcaption', { text: caption }),
    el('ul', { class: 'bars' }, groups.map(group => el('li', {},
      el('span', { class: 'bars-name', text: group.name }),
      el('ul', {}, group.bars.map(bar => {
        const fill = el('span', { class: 'bar-fill' + (bar.past ? ' is-past' : '') });
        fill.style.width = Math.max(1, Math.round(100 * bar.value / max)) + '%';
        return el('li', {},
          el('span', { class: 'bar-series', text: bar.series ?? '' }),
          el('span', { class: 'bar-track', 'aria-hidden': 'true' }, fill),
          el('span', { class: 'bar-value', text: format(bar.value) }));
      }))))));
}

/* A hidden view is also inert, so focus can never land on something the learner cannot see. */
export function setVisible(node, on) {
  node.hidden = !on;
  node.inert = !on;
}

// Clearing first makes screen readers repeat an identical message.
export function announce(message) {
  $('announce').textContent = '';
  setTimeout(() => { $('announce').textContent = message; }, 60);
}
