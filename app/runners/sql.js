// Runs one query in a worker. It only runs: deciding whether an answer is right happens in the day modules.
export const RUN_LIMIT_MS = 10000;

export function sqlRunner(url = new URL('./sql-worker.js', import.meta.url)) {
  let worker = null;
  let timer = 0;
  let last = 0;
  const stop = () => { clearTimeout(timer); worker?.terminate(); worker = null; };

  return {
    stop,
    // The ledger days send ledger, changed and triple; the query days send tables and changed.
    run({ code, ...data }) {
      return new Promise(resolve => {
        const id = ++last;
        const done = reply => { clearTimeout(timer); resolve(reply); };
        const fail = hint => { stop(); done({ error: '', hint }); };
        timer = setTimeout(() => fail('The query was stopped after ' + RUN_LIMIT_MS / 1000 + ' seconds. Look for a join without a condition.'), RUN_LIMIT_MS);
        try {
          worker ??= new Worker(url);
          worker.onmessage = ({ data }) => { if (data.id === id) done(data); };
          worker.onerror = () => fail('The SQL engine on this page could not start. Reload and try again.');
          worker.postMessage({ id, sql: code, ...data });
        } catch {
          fail('This browser would not start the SQL engine. Open the page from a web server and try again.');
        }
      });
    }
  };
}
