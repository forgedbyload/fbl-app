// Reine Hilfsfunktionen – ohne DOM, ohne Speicher, überall testbar.

/** Lokales Kalenderdatum als YYYY-MM-DD (nicht UTC: Training nach Mitternacht landete sonst am Vortag). */
export function localDate(d = new Date()) {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
/** YYYY-MM-DD → Date um 12:00 lokal (robust gegen Sommerzeit). */
export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
export function addDays(s, n) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return localDate(d);
}
export function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}
export const WEEKDAYS = ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'];
export function weekdayOf(s) { return WEEKDAYS[(parseDate(s).getDay() + 6) % 7]; }
/** Montag der Kalenderwoche. */
export function weekStart(s) { return addDays(s, -((parseDate(s).getDay() + 6) % 7)); }

export const sum = a => a.reduce((x, y) => x + y, 0);
export const mean = a => (a.length ? sum(a) / a.length : null);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function median(a) {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export function groupBy(arr, fn) {
  const m = new Map();
  for (const x of arr) {
    const k = fn(x);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  }
  return m;
}
/** Zahl mit höchstens `digits` Nachkommastellen, Dezimalkomma. */
export function fmt(v, digits = 1) {
  if (v == null || Number.isNaN(v)) return '–';
  return v.toLocaleString('de-CH', { maximumFractionDigits: digits }).replace(/’/g, '’');
}
export function round(v, step) { return Math.round(v / step) * step; }
