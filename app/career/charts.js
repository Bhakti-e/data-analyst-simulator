// The two chart days: what each choice would draw, and why a choice can mislead. Pure.
export const MEASURES = Object.freeze([['count', 'Refunded orders'], ['rate', 'Refunded-order rate'], ['total', 'Completed orders']]);
export const TYPES = Object.freeze([['bar', 'Bars'], ['line', 'Line']]);

export const CHARTS = Object.freeze({
  8: {
    axis: 'Region',
    focus: 'North',
    groups: [{ name: 'North', refunded: 12, orders: 240 }, { name: 'West', refunded: 18, orders: 600 }],
    wrong: {
      count: 'Counts make West look worse, but West completed far more orders. A count cannot say which region refunds more often.',
      total: 'This shows how busy each region was, not how often its orders were refunded.',
      line: 'A line suggests one region runs into the other. North and West are separate groups with nothing between them, so use bars.'
    }
  },
  9: {
    axis: 'Promo week',
    focus: 'Current promo',
    groups: [{ name: 'Prior promo', refunded: 48, orders: 800 }, { name: 'Current promo', refunded: 60, orders: 1000 }],
    wrong: {
      count: 'The extra refunds look like a jump, but more orders were completed too. A count cannot say whether refunds got more common.',
      total: 'This shows the current week was busier. It says nothing about refunds.',
      line: 'A line draws a trend between two separate promo weeks, as if something was measured in between. Bars keep them apart.'
    }
  }
});

export const cleanPick = raw => ({
  measure: MEASURES.some(([id]) => id === raw?.measure) ? raw.measure : '',
  type: TYPES.some(([id]) => id === raw?.type) ? raw.type : ''
});

export const chartSound = pick => pick?.measure === 'rate' && pick?.type === 'bar';

// A round top for the axis, with four equal steps from zero.
function ticks(max) {
  const size = 10 ** Math.floor(Math.log10(max / 4 || 1));
  const step = [1, 2, 2.5, 5, 10].map(n => n * size).find(n => n * 4 >= max * 1.05);
  return [0, 1, 2, 3, 4].map(i => Math.round(i * step * 100) / 100);
}

/* null until both are chosen. Otherwise everything the drawing and its text version need. */
export const HIDDEN_NOTE = 'The rates appear here once your number is checked. Work it out from the table first.';

export function chartModel(spec, pick, checked = false) {
  const { measure, type } = cleanPick(pick);
  if (!measure || !type) return null;
  const rate = measure === 'rate';
  const points = spec.groups.map(group => {
    const value = rate ? Math.round(1000 * group.refunded / group.orders) / 10 : measure === 'count' ? group.refunded : group.orders;
    return { name: group.name, value, text: rate ? value + '%' : value.toLocaleString('en-IN') };
  });
  // Until the number is checked, the rates and even how the bars compare would hand over the answer.
  const hidden = rate && !checked;
  const label = MEASURES.find(([id]) => id === measure)[1];
  const marks = ticks(Math.max(...points.map(point => point.value)));
  return {
    type, rate, hidden, focus: checked ? spec.focus : null, axis: spec.axis, label, ticks: hidden ? [0, 1, 2, 3, 4] : marks, max: hidden ? 4 : marks.at(-1),
    points: hidden ? points.map(({ name }) => ({ name, value: null, text: '' })) : points,
    title: label + ' by ' + spec.axis.toLowerCase(),
    summary: (type === 'bar' ? 'Bar' : 'Line') + ' chart of ' + label.toLowerCase() + ', from zero. ' + (hidden ? HIDDEN_NOTE : points.map(point => point.name + ' ' + point.text).join(', ') + '.'),
    problems: [spec.wrong[measure], type === 'line' ? spec.wrong.line : ''].filter(Boolean)
  };
}
