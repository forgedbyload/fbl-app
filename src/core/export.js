// Export (JSON vollständig, CSV je Satz) und Import eines JSON-Exports.
const DATA = ['exercises', 'sessions', 'training_log', 'set_log', 'user_settings'];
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
    const fresh = (d[t] || []).filter(r => r?.id && !store.byId(t, r.id));
    if (fresh.length) { await store.putMany(t, fresh); n += fresh.length; }
  }
  return n;
}
