// Copies earlier work across once: the query drafts of days 5, 6, 12 and 18, and the final project.
// The old keys are only ever read.
import { SHIPPED_KEYS, TOTAL } from './timeline.js';
import { LABS } from './career/labs.js';
import { fromShipped } from './modules/final.js';

const read = (getStorage, key) => { try { return JSON.parse(getStorage().getItem(key)); } catch { return null; } };

export const OLD_DRAFT_NOTE = '-- From the earlier version, which queried a summary table called case_source.\n-- The tables here hold the rows behind that summary.\n';

export function importWork(getStorage, days, data) {
  if (!data.imported || data.imported.work) return false;
  data.imported.work = true;
  const drafts = read(getStorage, SHIPPED_KEYS.cases)?.drafts;
  for (const day of days) {
    const state = data.modules[day.id];
    if (state.started) continue;
    const draft = drafts?.['sql:' + day.n];
    if (LABS[day.n] && typeof draft === 'string' && draft.trim()) {
      // A day 5 draft runs as it is: that table is unchanged.
      const note = LABS[day.n].tables.some(table => table.name === 'case_source') ? '' : OLD_DRAFT_NOTE;
      data.modules[day.id] = day.restore({ ...state, drafts: { sql: note + draft } });
    }
    if (day.n === TOTAL) data.modules[day.id] = fromShipped(day, read(getStorage, SHIPPED_KEYS.final)) ?? state;
  }
  return true;
}
