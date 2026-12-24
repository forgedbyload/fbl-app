// Protokoll → Trainings. Alte Sätze ohne workout_id werden über Datum + Session zugeordnet.
import { loadFactor } from './taxonomy.js';

export function groupWorkouts(sets, logs) {
  const byDay = new Map();
  logs.forEach(l => { const k = `${l.date}:${l.session_id}`; byDay.set(k, byDay.has(k) ? null : l.id); });
  const out = new Map(logs.map(l => [l.id, { key: l.id, log: l, date: l.date, session_id: l.session_id, sets: [] }]));
  for (const s of sets) {
    const k = s.workout_id || byDay.get(`${s.session_date}:${s.session_id}`) || `d:${s.session_date}:${s.session_id}`;
    if (!out.has(k)) out.set(k, { key: k, log: null, date: s.session_date, session_id: s.session_id, sets: [] });
    out.get(k).sets.push(s);
  }
  const start = w => w.log?.started_at || w.log?.created_at || w.sets[0]?.created_at || '';
  for (const w of out.values()) w.sets.sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
  return [...out.values()].sort((a, b) => b.date.localeCompare(a.date) || start(b).localeCompare(start(a)));
}
export const isWork = s => (s.set_type || 'work') !== 'warmup';
export function tonnage(sets, exMap) {
  let v = 0;
  for (const s of sets) if (isWork(s) && s.weight_kg && s.reps && exMap.get(s.exercise_id)?.m.tracking !== 'assisted') v += s.weight_kg * s.reps * loadFactor(s.equipment || exMap.get(s.exercise_id)?.m.load);
  return Math.round(v);
}
/** Letzte Einheit einer Übung (nur Arbeitssätze), optional nur mit gleichem Gerät. */
export function lastSets(sets, exId, { load = null, exMap, excludeWorkout = null } = {}) {
  const rows = sets.filter(s => s.exercise_id === exId && isWork(s) && !(excludeWorkout && s.workout_id === excludeWorkout)
    && (!load || (s.equipment || exMap?.get(exId)?.m.load) === load));
  if (!rows.length) return [];
  const date = rows.reduce((d, s) => (s.session_date > d ? s.session_date : d), '');
  return rows.filter(s => s.session_date === date).sort((a, b) => a.set_number - b.set_number || (a.created_at || '').localeCompare(b.created_at || ''));
}
