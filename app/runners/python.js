// Runs Python with pandas in a worker. The first run downloads the runtime, so it gets its own, longer allowance.
export const LOAD_LIMIT_MS = 90000;
export const RUN_LIMIT_MS = 15000;
export const OFFLINE_HINT = 'Python could not be downloaded. Check your connection, then try again. The SQL tab works without it.';
export const STAGES = Object.freeze([['python', 'Downloading Python'], ['pandas', 'Loading pandas'], ['run', 'Running your code']]);

export function pythonRunner(url = new URL('./python-worker.js', import.meta.url)) {
  let worker = null;
  let timer = 0;
  let last = 0;
  let ready = false;
  const stop = () => { clearTimeout(timer); worker?.terminate(); worker = null; ready = false; };

  return {
    stop,
    get ready() { return ready; },
    run({ code, ledger, changed, triple }, onStage = () => {}) {
      return new Promise(resolve => {
        const id = ++last;
        const done = reply => { clearTimeout(timer); resolve(reply); };
        const offline = () => { stop(); done({ error: '', hint: OFFLINE_HINT, offline: true }); };
        const slow = () => { stop(); done({ error: '', hint: 'Python was stopped after ' + RUN_LIMIT_MS / 1000 + ' seconds. Check for an endless loop.' }); };
        const allow = (ms, then) => { clearTimeout(timer); timer = setTimeout(then, ms); };
        allow(ready ? RUN_LIMIT_MS : LOAD_LIMIT_MS, ready ? slow : offline);
        try {
          worker ??= new Worker(url);
          worker.onmessage = ({ data }) => {
            if (data.id !== id) return;
            if (data.stage) {
              if (data.stage === 'run') { ready = true; allow(RUN_LIMIT_MS, slow); }
              onStage(data.stage);
              return;
            }
            if (data.phase === 'load') offline();
            else done(data);
          };
          worker.onerror = offline;
          worker.postMessage({ id, code, ledger, changed, triple });
        } catch {
          offline();
        }
      });
    }
  };
}
