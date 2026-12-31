// Draws the chart the learner asked for, as SVG with the same figures in a table underneath.
import { el, icon, table } from '../dom.js';
import { MEASURES, TYPES, HIDDEN_NOTE, chartModel } from '../career/charts.js';

const NS = 'http://www.w3.org/2000/svg';
function svg(tag, attributes, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}
const words = (x, y, text, anchor = 'middle', name = '') => svg('text', { x, y, 'text-anchor': anchor, class: name }, text);

function drawing(model) {
  const [width, height, left, right, top, bottom] = [340, 184, 44, 8, 20, 24];
  const floor = height - bottom;
  const y = value => floor - (floor - top) * value / model.max;
  const slot = (width - left - right) / model.points.length;
  const x = i => left + slot * (i + 0.5);
  const parts = model.ticks.flatMap(tick => [
    svg('line', { x1: left, x2: width - right, y1: y(tick), y2: y(tick), class: tick ? 'chart-grid' : 'chart-base' }),
    words(left - 6, y(tick) + 4, model.hidden ? '' : model.rate ? tick + '%' : tick.toLocaleString('en-IN'), 'end')
  ]);
  if (model.type === 'line' && !model.hidden) parts.push(svg('polyline', { class: 'chart-line', points: model.points.map((point, i) => x(i) + ',' + y(point.value)).join(' ') }));
  model.points.forEach((point, i) => {
    parts.push(words(x(i), height - 8, point.name));
    if (model.hidden) return;
    // Once checked, the group the question is about takes the accent.
    const mark = point.name === model.focus ? ' is-focus' : '';
    parts.push(model.type === 'bar'
      ? svg('rect', { class: 'chart-bar' + mark, x: x(i) - slot * 0.22, y: y(point.value), width: slot * 0.44, height: floor - y(point.value), rx: 2 })
      : svg('circle', { class: 'chart-dot' + mark, cx: x(i), cy: y(point.value), r: 4 }));
    parts.push(words(x(i), y(point.value) - 8, point.text, 'middle', 'chart-value'));
  });
  return svg('svg', { viewBox: '0 0 ' + width + ' ' + height, role: 'img', 'aria-label': model.summary, class: 'drawn' }, ...parts);
}

/* The two choices and what they draw. change(key, value) records a choice. */
export function chartBlock(spec, pick, { locked, checked, change }) {
  const group = (key, legend, options) => el('fieldset', { class: 'picks' }, el('legend', { text: legend }),
    el('div', {}, options.map(([id, label]) => {
      const input = el('input', { type: 'radio', name: 'chart-' + key, value: id, disabled: locked, onchange: () => change(key, id) });
      input.checked = pick[key] === id;
      return el('label', {}, input, el('span', { text: label }));
    })));
  const model = chartModel(spec, pick, checked);
  const figure = !model
    ? el('p', { class: 'chart-empty', text: 'Pick what to show and how to draw it.' })
    : el('figure', { class: 'drawn-figure' },
      el('figcaption', { text: model.title }), drawing(model),
      table([model.axis, model.label], model.points.map(point => [point.name, model.hidden ? 'Not shown yet' : point.text]), model.title + ', as a table'),
      model.hidden && el('p', { class: 'caption', text: HIDDEN_NOTE }));
  const verdict = model && el('div', { class: 'chart-note ' + (model.problems.length ? 'is-fix' : 'is-pass'), role: 'status' },
    icon(model.problems.length ? 'alert' : 'check'),
    el('div', {}, model.problems.length ? model.problems.map(line => el('p', { text: line })) : el('p', { text: 'This compares like with like, from zero.' })));
  return {
    controls: el('div', { class: 'chart-controls' }, group('measure', 'Show', MEASURES), group('type', 'Draw as', TYPES)),
    output: el('div', { class: 'chart-output' }, figure, verdict)
  };
}
