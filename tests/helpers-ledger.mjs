// Loads shipped browser code into vm contexts so tests exercise the real files.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

// Cuts [start, end) out of a shipped file; fails loudly if either marker moves.
export function slice(source, start, end) {
  const from = source.indexOf(start);
  assert.notEqual(from, -1, 'start marker missing: ' + start);
  assert.equal(source.indexOf(start, from + 1), -1, 'start marker is not unique: ' + start);
  const to = source.indexOf(end, from + start.length);
  assert.notEqual(to, -1, 'end marker missing: ' + end);
  return source.slice(from, to);
}

export function run(code, globals = {}) {
  const context = vm.createContext(globals);
  vm.runInContext(code, context);
  return context;
}

// Ledger builder (Kn), dedupe (qu), refunds (Yu, Qn), missions (rn) and grading (Dc, Nc).
export const loadLedger = () => run(slice(read('analyst.bundle.js'), 'var Mi=[', 'function Ac('));

export const loadReview = () => {
  const context = run(read('note-review.js'), { window: {} });
  vm.runInContext(read('audit-handoff.js'), context);
  return context;
};
