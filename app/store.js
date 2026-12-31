// One saved record for all days: {v, current, modules: {id: state}, imported}. Pure apart from the storage passed in.
import { cleanImported, TOTAL, FINAL_TITLE } from './timeline.js';
export const KEY = 'avighna-preview';
export const OLD_KEY = 'avighna-preview-day1'; // the single-day preview, migrated on first load
export const VERSION = 1;
export const BACKUP_KEY = 'avighna-preview-backup';
// A save this page cannot read is copied aside before anything is written. Earlier copies are never replaced.
const BACKUP_KEYS = Object.freeze([BACKUP_KEY, ...[2, 3, 4, 5].map(i => BACKUP_KEY + '-' + i)]);

export const fresh = days => ({ v: VERSION, current: days[0].id, modules: Object.fromEntries(days.map(day => [day.id, day.initial()])) });

// Each day restores itself, so one unreadable day never takes the others with it.
export function restore(raw, days) {
  if (!raw || typeof raw !== 'object' || raw.v !== VERSION) return fresh(days);
  const imported = cleanImported(raw.imported);
  return {
    v: VERSION,
    current: days.some(day => day.id === raw.current) ? raw.current : days[0].id,
    modules: {
      // A day this page could not build (its content did not load) keeps its saved work untouched.
      ...(raw.modules && typeof raw.modules === 'object' ? raw.modules : {}),
      ...Object.fromEntries(days.map(day => [day.id, day.restore(raw.modules?.[day.id])]))
    },
    ...(imported ? { imported } : {})
  };
}

const parse = text => { try { return JSON.parse(text); } catch { return null; } };

// Cut short, not a save at all, or written by a newer version of this page or of one of its days.
function unreadable(text) {
  const raw = parse(text);
  return !raw || typeof raw !== 'object' || raw.v !== VERSION
    || Object.values(raw.modules ?? {}).some(item => item && typeof item === 'object' && item.v !== undefined && item.v !== 1);
}

// True once the text is safely stored. An empty text is nothing to keep.
function keepAside(storage, text) {
  try {
    for (const key of BACKUP_KEYS) {
      const there = storage.getItem(key);
      if (there === text) return true;
      if (there) continue;
      storage.setItem(key, text);
      return storage.getItem(key) === text;
    }
  } catch { /* A full store counts as not kept. */ }
  return false;
}

export function backups(getStorage) {
  try {
    const storage = getStorage();
    return BACKUP_KEYS.map(key => storage.getItem(key)).filter(Boolean);
  } catch { return []; }
}

// getStorage is a function because reading window.localStorage can itself throw.
export function load(getStorage, days) {
  try {
    const storage = getStorage();
    const saved = storage.getItem(KEY);
    const old = saved === null ? storage.getItem(OLD_KEY) : null;
    const text = saved ?? old;
    const bad = !!text && (saved !== null ? unreadable(text) : parse(text)?.v !== 1);
    const damaged = bad ? { text, kept: keepAside(storage, text) } : null;
    if (saved !== null) return { data: restore(parse(saved), days), ok: true, ...(damaged && { damaged }) };
    const data = fresh(days);
    if (old !== null) data.modules[days[0].id] = days[0].restore(parse(old));
    return { data, ok: true, ...(damaged && { damaged }) };
  } catch {
    return { data: fresh(days), ok: false };
  }
}

export function save(getStorage, data) {
  try {
    const storage = getStorage();
    storage.setItem(KEY, JSON.stringify(data));
    storage.removeItem?.(OLD_KEY);
    return true;
  } catch { return false; }
}

/* Once another tab has written the training, this tab stops saving so it cannot overwrite that work. */
export function keeper(getStorage) {
  let frozen = false, blocked = false;
  return {
    // No copy of an unreadable save could be made, so it must not be written over.
    block() { blocked = true; },
    get frozen() { return frozen; },
    // Takes a storage event. A null key means the other tab cleared everything.
    notice(event) { if (event.key === KEY || event.key === OLD_KEY || event.key === null) frozen = true; return frozen; },
    save: data => frozen || (!blocked && save(getStorage, data))
  };
}

// Everything typed so far, for copying out of a tab that has stopped saving.
export const workText = (days, data) => days.filter(day => data.modules[day.id].started)
  .flatMap(day => [day.heading, '', ...day.workLines(data.modules[day.id]), '']).join('\n').trim();

/* ---------- Progress across days ---------- */

const state = (data, day) => data.modules[day.id];

// Done here, or done in the earlier version.
export const isDone = (data, day) => (day.n === TOTAL ? !!data.imported?.final : !!data.imported?.days.includes(day.n)) || day.done(state(data, day));

// A day opens when the one before it is finished, and stays open once started.
export const isOpen = (days, data, i) => i === 0 || state(data, days[i]).started || isDone(data, days[i]) || isDone(data, days[i - 1]);

export function homeAction(days, data) {
  if (!days.some(day => state(data, day).started || isDone(data, day))) return { label: 'Start', id: days[0].id };
  const current = days.find(day => day.id === data.current);
  const unfinished = day => !isDone(data, day);
  const target = current && state(data, current).started && unfinished(current) ? current : days.find(unfinished);
  return { label: 'Continue', id: (target ?? days.at(-1)).id };
}

export const monthDone = (days, data) => days.length === TOTAL && days.every(day => isDone(data, day));

// The wrap-up's primary button moves on to the next unfinished day, then to the month's close.
export function wrapAction(days, data, i) {
  if (monthDone(days, data)) return { id: 'closing', label: 'See your month' };
  // Days brought over are skipped. A day already done here is offered to open again.
  const brought = day => day.final ? !!data.imported?.final : !!data.imported?.days.includes(day.n);
  const next = days.slice(i + 1).find(day => !brought(day));
  if (!next) return { id: 'export', label: 'Download my work' };
  const verb = next.done(state(data, next)) ? 'Open' : state(data, next).started ? 'Continue' : 'Start';
  return { id: 'nextDay', label: verb + (next.final ? ' the final project' : ' day ' + next.n), day: next.id };
}

/* Every item of the month with what was actually checked, never more than that. */
export function monthItems(days, data) {
  return Array.from({ length: TOTAL }, (_, i) => {
    const n = i + 1;
    const day = days.find(item => item.n === n);
    const final = n === TOTAL;
    const earlier = final ? !!data.imported?.final : !!data.imported?.days.includes(n) && !(day && day.done(state(data, day)));
    const here = !!day && day.done(state(data, day));
    return {
      n, name: final ? 'Final project' : 'Day ' + n, title: final ? FINAL_TITLE : day?.title ?? 'Day ' + n,
      status: earlier ? 'Done in the old version' : here ? day.label(state(data, day)) : 'Not done yet'
    };
  });
}

export function exportAll(days, data) {
  const finished = days.filter(day => day.done(state(data, day)));
  const items = monthItems(days, data);
  const count = items.filter(item => item.status !== 'Not done yet').length;
  return ['AVIGHNA Data Analyst Simulator', 'Fictional training scenario. A record of practice, not a certificate.', '',
    'Your month: ' + count + ' of ' + TOTAL + ' done', ...items.map(item => item.name + ' · ' + item.title + ' · ' + item.status), '',
    ...finished.flatMap(day => [day.heading, '', ...day.exportLines(state(data, day)), ''])].join('\n');
}
