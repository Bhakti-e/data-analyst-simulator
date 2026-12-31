// The whole month in one list, and the one-time read of progress from the earlier version. No DOM.
export const TOTAL = 21;
export const FINAL_TITLE = 'Refund review: the messy export';
export const WEEKS = Object.freeze([
  ['Week 1', 'Foundation and data quality', 1, 5],
  ['Week 2', 'Metrics and reporting', 6, 10],
  ['Week 3', 'Investigate and recommend', 11, 15],
  ['Week 4', 'Measure and hand over', 16, 20],
  ['After the month', 'Final project', 21, 21]
].map(([name, theme, from, to]) => Object.freeze({ name, theme, from, to })));

// Read only. These belong to the earlier version and are never written here.
export const SHIPPED_KEYS = Object.freeze({
  foundation: 'avighna-analyst-v1', cases: 'avighna-analyst-career-month-v1', final: 'avighna-messy-project-v1'
});

const object = value => !!value && typeof value === 'object' && !Array.isArray(value);

const READERS = {
  // The shipped rule: a day before the current one, or one with a saved record, is done.
  foundation(raw, out) {
    const reached = Number.isInteger(raw.day) ? Math.min(3, Math.max(0, raw.day)) : 0;
    const records = Array.isArray(raw.records) ? raw.records : [];
    for (let i = 0; i < 3; i++) if (i < reached || records.some(item => item?.day === i)) out.days.push(i + 1);
  },
  cases(raw, out) {
    const records = object(raw.records) ? raw.records : {};
    for (let n = 4; n <= 20; n++) if (object(records[n]) && Number.isInteger(records[n].choice)) out.days.push(n);
  },
  final(raw, out) { out.final = raw.finished === true && raw.sent === true; }
};

export function readEarlier(getStorage) {
  const out = { days: [], final: false, unread: [] };
  for (const [name, key] of Object.entries(SHIPPED_KEYS)) {
    try {
      const saved = getStorage().getItem(key);
      if (saved === null || saved === undefined) continue;
      const raw = JSON.parse(saved);
      if (!object(raw)) throw new Error('not a record');
      READERS[name](raw, out);
    } catch {
      out.unread.push(name);
    }
  }
  return out;
}

export function cleanImported(raw) {
  if (!object(raw)) return undefined;
  return {
    days: (Array.isArray(raw.days) ? raw.days : []).filter(n => Number.isInteger(n) && n >= 1 && n <= 20),
    final: raw.final === true,
    // Set once the earlier drafts and final project have been copied across.
    ...(raw.work === true ? { work: true } : {}),
    unread: (Array.isArray(raw.unread) ? raw.unread : []).filter(name => Object.hasOwn(SHIPPED_KEYS, name))
  };
}

// Brings earlier progress over the first time only. True when there is something to keep and tell the learner.
export function bringOver(getStorage, data) {
  if (data.imported) return false;
  data.imported = readEarlier(getStorage);
  return data.imported.days.length > 0 || data.imported.final || data.imported.unread.length > 0;
}

function ranges(list) {
  const out = [];
  for (const n of [...list].sort((a, b) => a - b)) {
    const last = out.at(-1);
    if (last && n === last[1] + 1) last[1] = n;
    else out.push([n, n]);
  }
  return out.map(([a, b]) => a === b ? String(a) : a + (b === a + 1 ? ' and ' : ' to ') + b);
}
const PARTS = { foundation: 'days 1 to 3', cases: 'days 4 to 20', final: 'the final project' };

export function importNote(imported) {
  if (!imported) return '';
  const lines = [];
  if (imported.days.length || imported.final) {
    const got = [imported.days.length ? (imported.days.length > 1 ? 'days ' : 'day ') + ranges(imported.days).join(', ') : '', imported.final ? 'the final project' : ''].filter(Boolean);
    lines.push('Brought over from the earlier version: ' + got.join(' and ') + '. Your old save is unchanged.');
  }
  if (imported.unread.length) {
    const parts = imported.unread.map(name => PARTS[name]);
    const listed = [parts.slice(0, -1).join(', '), parts.at(-1)].filter(Boolean).join(' and ');
    lines.push('The earlier save for ' + listed + ' could not be read, so it was left as it was.');
  }
  return lines.join(' ');
}

/* One row for each of the 21 items. days are the ones built here; isDone comes from the store. */
export function timeline({ days, titles, data, isDone, next }) {
  return Array.from({ length: TOTAL }, (_, index) => {
    const n = index + 1;
    const day = days.find(item => item.n === n) ?? null;
    const final = n === TOTAL;
    const done = day ? isDone(data, day) : final ? !!data.imported?.final : !!data.imported?.days.includes(n);
    const title = final ? FINAL_TITLE : day?.title ?? titles[n] ?? 'Day ' + n;
    const label = final ? 'Final project' : 'Day ' + n;
    const base = { n, label, title, day, done };
    const before = final ? !!data.imported?.final : !!data.imported?.days.includes(n) && !day?.done(data.modules[day.id]);
    if (done) return { ...base, state: 'done', status: !day || before ? 'Done before' : 'Done' };
    if (!day) return { ...base, state: 'missing', status: 'Did not load' };
    const i = days.indexOf(day);
    const started = !!data.modules[day.id].started;
    const open = i === 0 || started || isDone(data, days[i - 1]);
    if (!open) return { ...base, state: 'locked', status: 'After day ' + days[i - 1].n };
    return { ...base, state: day === next ? 'current' : 'open', status: started ? 'In progress' : day === next ? 'Up next' : 'Open' };
  });
}
