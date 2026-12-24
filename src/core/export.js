// Export (JSON vollständig, CSV je Satz) und Import eines JSON-Exports.
const DATA = ['exercises', 'sessions', 'training_log', 'set_log', 'user_settings'];
const text = v => typeof v === 'string' && v.trim() !== '';
const VALID = { // unvollständige Zeilen überspringen, sie würden Ansichten oder den Abgleich blockieren
  exercises: r => text(r.name), sessions: r => text(r.week) && text(r.weekday) && text(r.dup_mode), training_log: r => /^\d{4}-\d\d-\d\d$/.test(r.date),
  set_log: r => text(r.exercise_id) && /^\d{4}-\d\d-\d\d$/.test(r.session_date), user_settings: r => r.value !== undefined,
};
function cell(v) {
  let s = v == null ? '' : String(v);
  if (typeof v === 'string' && /^[=+@-]/.test(s)) s = `'${s}`; // Formeln in Tabellenprogrammen entschärfen
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function toJson(store) {
  return JSON.stringify({ format: 'fbl-export', version: 2, exported_at: new Date().toISOString(), ...Object.fromEntries(DATA.map(t => [t, store.get(t)])) }, null, 1);
}
export function toCsv(store) {
  const ex = store.exMap();
  const cols = ['Datum', 'Übung', 'Satz', 'Art', 'Gewicht_kg', 'Wiederholungen', 'Sekunden', 'RIR', 'RPE', 'Gerät', 'Modus', 'Woche', 'Zeitpunkt', 'Training_ID', 'Satz_ID'];
  const rows = [...store.get('set_log')].sort((a, b) => (a.session_date + a.created_at).localeCompare(b.session_date + b.created_at))
    .map(s => [s.session_date, ex.get(s.exercise_id)?.name || s.exercise_id, s.set_number, s.set_type || 'work', s.weight_kg, s.reps, s.duration_seconds, s.rir, s.rpe, s.equipment || ex.get(s.exercise_id)?.m.load, s.dup_mode, s.week, s.created_at, s.workout_id, s.id]);
  return '﻿' + [cols, ...rows].map(r => r.map(cell).join(',')).join('\r\n');
}
/** Fügt fehlende Zeilen hinzu; vorhandene bleiben unangetastet. */
export async function importJson(store, text) {
  const d = JSON.parse(text);
  if (d.format !== 'fbl-export') throw new Error('Das ist kein Export dieser App.');
  let n = 0;
  for (const t of DATA) {
    const fresh = (Array.isArray(d[t]) ? d[t] : []).filter(r => typeof r?.id === 'string' && VALID[t](r) && !store.byId(t, r.id));
    if (fresh.length) { await store.putMany(t, fresh); n += fresh.length; }
  }
  // Medien nur aus lokal erzeugten Vorschau-Dateien (tools/preview-data.mjs)
  for (const m of Array.isArray(d.media) ? d.media : []) if (store.byId('exercises', m?.id) && /^(image\/(webp|gif|png|jpeg|avif)|video\/(webm|mp4))$/.test(m.mime) && /^[A-Za-z0-9+/=]+$/.test(m.data)) await store.setMedia(m.id, { mime: m.mime, data: m.data, thumb: /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(m.thumb) ? m.thumb : null });
  return n;
}
