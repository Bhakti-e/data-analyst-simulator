// Runs one query over the final project's export and its hidden second draw, using the shipped worker.
export const RUN_LIMIT_MS = 10000;

export function messyRunner(seeds, url = new URL('../../messy-project-worker.js', import.meta.url)) {
  let worker = null;
  let timer = 0;
  const stop = () => { clearTimeout(timer); worker?.terminate(); worker = null; };

  return {
    stop,
    run({ code, target }) {
      return new Promise(resolve => {
        const done = reply => { stop(); resolve({ ...reply, target }); };
        const fail = hint => done({ error: '', hint });
        stop();
        timer = setTimeout(() => fail('The query was stopped after ' + RUN_LIMIT_MS / 1000 + ' seconds. Look for a join without a condition.'), RUN_LIMIT_MS);
        try {
          // A worker answers one message, so each run gets its own.
          worker = new Worker(url);
          worker.onmessage = ({ data }) => done(data.error ? { error: data.error, hint: 'SQLite could not run that. The message below says where to look.' } : data);
          worker.onerror = () => fail('The SQL engine on this page could not start. Reload and try again.');
          worker.postMessage({ sql: code, seeds: [seeds.main, seeds.check], limit: 100 });
        } catch {
          fail('This browser would not start the SQL engine. Open the page from a web server and try again.');
        }
      });
    }
  };
}
