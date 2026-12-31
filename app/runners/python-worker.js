/* Same Python runtime, version and source as the shipped python-worker.js, plus loading stages
   and a second run on the changed test copy. The run hints come from the shipped onboarding.js. */
self.window = self;
importScripts('../../onboarding.js');
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';

let py;
async function boot(id) {
  if (py) return;
  self.postMessage({ id, stage: 'python' });
  importScripts(PYODIDE);
  const runtime = await loadPyodide();
  self.postMessage({ id, stage: 'pandas' });
  await runtime.loadPackage('pandas');
  runtime.runPython('import pandas'); // loadPackage can fail without throwing
  py = runtime;
}

async function execute(code, rows) {
  const lines = [];
  py.setStdout({ batched: line => lines.push(line) });
  py.setStderr({ batched: line => lines.push(line) });
  const space = py.runPython('dict()');
  try {
    space.set('raw_json', JSON.stringify(rows));
    await py.runPythonAsync('import pandas as pd, json\ndf=pd.DataFrame(json.loads(raw_json))\nresult=None', { globals: space });
    await py.runPythonAsync(code, { globals: space });
    const output = await py.runPythonAsync('json.dumps(result, default=lambda x: x.item())', { globals: space });
    return { actual: JSON.parse(output), log: lines.join('\n').slice(0, 4000) };
  } finally {
    space.destroy();
  }
}

function asTable(actual) {
  if (actual === null || actual === undefined) return { columns: [], rows: [] };
  const flat = value => value === null || typeof value !== 'object' ? value : JSON.stringify(value);
  if (Array.isArray(actual)) return { columns: ['value'], rows: actual.slice(0, 100).map(value => [flat(value)]) };
  if (typeof actual === 'object') return { columns: ['category', 'value'], rows: Object.entries(actual).slice(0, 100).map(([key, value]) => [key, flat(value)]) };
  return { columns: ['result'], rows: [[actual]] };
}

self.onmessage = async ({ data: { id, code, ledger, changed, triple } }) => {
  const guide = self.AvighnaOnboarding;
  try {
    await boot(id);
  } catch (error) {
    self.postMessage({ id, phase: 'load', error: String(error) });
    return;
  }
  self.postMessage({ id, stage: 'run' });
  try {
    const run = await execute(code, ledger);
    const hint = guide.runHint({ day: 1, mode: 'python', actual: run.actual, ledger });
    let changedAnswer = null, tripleAnswer;
    if (!hint) {
      try { changedAnswer = (await execute(code, changed)).actual; } catch { changedAnswer = null; }
      if (triple) try { tripleAnswer = (await execute(code, triple)).actual; } catch { tripleAnswer = null; }
    }
    self.postMessage({ id, ...asTable(run.actual), actual: run.actual, log: run.log, hint, changedAnswer, tripleAnswer });
  } catch (error) {
    const message = String(error?.message ?? error);
    self.postMessage({ id, error: message.trim().split('\n').at(-1), hint: guide.errorHint(message, { mode: 'python' }) });
  }
};
