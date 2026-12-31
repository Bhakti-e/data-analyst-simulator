// A very small spreadsheet: formulas over the case data. Pure, and nothing is ever evaluated as code.

export const columnName = i => String.fromCharCode(65 + i);

export function parseCsv(csv) {
  const [head, ...rows] = String(csv).trim().split('\n').map(line => line.split(','));
  return { head, rows: rows.map(row => head.map((_, i) => row[i] ?? '')) };
}

export const WHY = Object.freeze({
  '#NAME?': 'That function or word is not known here. Use SUM, AVERAGE, COUNT, COUNTIF or SUMIF.',
  '#FORMULA!': 'The formula could not be read. Check brackets, commas and operators.',
  '#REF!': 'That cell is outside this sheet.',
  '#DIV/0!': 'That divides by zero, or by an empty cell.',
  '#VALUE!': 'Arithmetic needs numbers. One of those cells holds text.',
  '#CYCLE!': 'The formula refers back to its own cell.'
});

class SheetError extends Error {}
const fail = code => { throw new SheetError(code); };
const NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
const isNumber = value => typeof value === 'number' || (typeof value === 'string' && NUMBER.test(value.trim()));
const toNumber = value => value === '' ? 0 : isNumber(value) ? Number(value) : fail('#VALUE!');

function tokens(source) {
  const scan = /\s*("(?:[^"]|"")*"|(?:\d+(?:\.\d*)?|\.\d+)|\$?[A-Za-z]+\$?\d+|[A-Za-z]+|<>|<=|>=|[=<>+\-*/(),:%])\s*/y;
  const out = [];
  for (let i = 0; i < source.length;) {
    scan.lastIndex = i;
    const match = scan.exec(source);
    if (!match || out.length > 100) fail('#FORMULA!');
    out.push(match[1]);
    i = scan.lastIndex;
  }
  return out;
}

function matcher(criterion) {
  const [, op = '=', wanted] = /^(<>|<=|>=|=|<|>)?(.*)$/s.exec(String(criterion));
  return value => {
    const numbers = isNumber(value) && isNumber(wanted);
    const a = numbers ? Number(value) : String(value).toLowerCase();
    const b = numbers ? Number(wanted) : wanted.toLowerCase();
    if (op === '=') return a === b;
    if (op === '<>') return a !== b;
    if (!numbers) return false;
    return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b;
  };
}

/* cells maps an address to what was typed or loaded there. size is {cols, rows}. */
export function evaluate(address, cells, size, seen = new Set(), known = new Map()) {
  const raw = String(cells[address] ?? '');
  if (!raw.startsWith('=')) return isNumber(raw) ? Number(raw) : raw;
  if (seen.has(address)) fail('#CYCLE!');
  // Each cell is worked out once per call, so formulas that lean on each other stay quick.
  if (known.has(address)) return known.get(address);
  const path = new Set(seen).add(address);
  const list = tokens(raw.slice(1));
  let i = 0;
  const at = () => list[i];
  const take = token => at() === token && (i++, true);
  const need = token => { if (!take(token)) fail('#FORMULA!'); };
  const locate = token => {
    const [, column, row] = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(token ?? '') ?? fail('#FORMULA!');
    const c = column.toUpperCase().charCodeAt(0) - 65;
    if (column.length > 1 || c >= size.cols || +row < 1 || +row > size.rows) fail('#REF!');
    return [c, +row];
  };
  const cell = (c, r) => evaluate(columnName(c) + r, cells, size, path, known);
  function range() {
    const [a, b] = locate(list[i++]);
    if (!take(':')) return [cell(a, b)];
    const [c, d] = locate(list[i++]);
    const out = [];
    for (let r = Math.min(b, d); r <= Math.max(b, d); r++) for (let x = Math.min(a, c); x <= Math.max(a, c); x++) out.push(cell(x, r));
    return out;
  }
  const isRef = token => /^\$?[A-Za-z]+\$?\d+$/.test(token ?? '');
  const argument = () => isRef(at()) && list[i + 1] === ':' ? range() : [sum()];

  function call(name) {
    if (!['SUM', 'AVERAGE', 'COUNT', 'COUNTIF', 'SUMIF'].includes(name)) fail('#NAME?');
    need('(');
    const args = [];
    do args.push(argument()); while (take(','));
    need(')');
    if (name === 'COUNTIF' || name === 'SUMIF') {
      if (args.length < 2 || args.length > (name === 'SUMIF' ? 3 : 2) || args[1].length !== 1) fail('#FORMULA!');
      const test = matcher(args[1][0]);
      const values = args[2] ?? args[0];
      return args[0].reduce((total, value, n) => !test(value) ? total : total + (name === 'COUNTIF' ? 1 : isNumber(values[n]) ? Number(values[n]) : 0), 0);
    }
    // Blank cells and text are skipped, so a blank amount is not counted as zero.
    const numbers = args.flat().filter(isNumber).map(Number);
    if (name === 'COUNT') return numbers.length;
    const total = numbers.reduce((a, b) => a + b, 0);
    return name === 'SUM' ? total : numbers.length ? total / numbers.length : fail('#DIV/0!');
  }

  function atom() {
    if (take('-')) return -toNumber(atom());
    if (take('+')) return toNumber(atom());
    if (take('(')) { const value = sum(); need(')'); return value; }
    const token = at();
    if (token === undefined) fail('#FORMULA!');
    if (isRef(token)) {
      const values = range();
      return values.length === 1 ? values[0] : fail('#VALUE!');
    }
    i++;
    if (token.startsWith('"')) return token.slice(1, -1).replace(/""/g, '"');
    if (NUMBER.test(token)) return Number(token);
    if (/^[A-Za-z]+$/.test(token)) return call(token.toUpperCase());
    return fail('#FORMULA!');
  }
  const percent = () => { let value = atom(); while (take('%')) value = toNumber(value) / 100; return value; };
  function product() {
    let value = percent();
    while (at() === '*' || at() === '/') {
      const op = list[i++], other = toNumber(percent());
      if (op === '/' && other === 0) fail('#DIV/0!');
      value = op === '*' ? toNumber(value) * other : toNumber(value) / other;
    }
    return value;
  }
  function sum() {
    let value = product();
    while (at() === '+' || at() === '-') {
      const op = list[i++], other = toNumber(product());
      value = op === '+' ? toNumber(value) + other : toNumber(value) - other;
    }
    return value;
  }
  const value = sum();
  if (i !== list.length) fail('#FORMULA!');
  known.set(address, value);
  return value;
}

/* What a cell shows, and why when it cannot be worked out. */
export function show(address, cells, size) {
  try {
    const value = evaluate(address, cells, size);
    return { text: typeof value === 'number' ? String(Math.round(value * 1e6) / 1e6) : String(value), error: '' };
  } catch (error) {
    const code = error instanceof SheetError ? error.message : '#FORMULA!';
    return { text: code, error: WHY[code] };
  }
}
