// Verbindet die reine Trainingslogik (engine/) mit den Daten im Store.
import { store } from './app-store.js';
import { DEFAULT_RACK } from '../config.js';
import { currentWeek, weekSince } from './workout.js';
import { localDate, weekdayOf, WEEKDAYS, weekStart, addDays, daysBetween } from '../engine/util.js';
import { recommend } from '../engine/progression.js';
import { lastTrained, resumedOn } from '../engine/volume.js';
import { learnTiming, estimate } from '../engine/duration.js';
import { generatePlan, alternatives } from '../engine/planner.js';
import { groupWorkouts } from '../engine/history.js';

const memo = new Map();
const keep = (key, tables, fn) => {
  const v = store.version().split(',').filter((_, i) => tables.includes(i)).join() + localDate();
  const hit = memo.get(key);
  if (hit?.v === v) return hit.r;
  const r = fn(); memo.set(key, { v, r }); return r;
}; // Tabellen-Index: 0 Übungen, 1 Sessions, 2 Trainings, 3 Sätze, 4 Einstellungen

export const workouts = () => keep('wo', [2, 3], () => groupWorkouts(store.get('set_log'), store.get('training_log')));
export const week = () => currentWeek(store.get('training_log').length, store.setting('week_cycle', {}));
const since = () => weekSince(store.get('training_log'), store.setting('week_cycle', {}));
export const equipment = () => store.setting('equipment', ['dumbbell', 'kettlebell', 'bench']);
export function rackFor(load) {
  const r = { ...DEFAULT_RACK, ...store.setting('rack', {}) };
  return [...(r[(load || '').split('_')[0]] || [])].sort((a, b) => a - b);
}
const rackMap = () => ({ dumbbell: rackFor('dumbbell'), kettlebell: rackFor('kettlebell'), barbell: rackFor('barbell') });

export const timing = () => keep('timing', [0, 2, 3, 4], () => learnTiming({ sets: store.get('set_log'), workouts: store.get('training_log'), exMap: store.exMap(), params: store.params() }));
export function minutesFor(items, mode, extra = {}) {
  const p = store.params(), m = p.modes[mode] || p.modes.hyper;
  const list = items.filter(i => store.exMap().has(i.exercise_id)).map(i => ({ reps: m.reps, rest: extra.rest || m.rest, rir: m.rir, ...i }));
  return Math.max(1, Math.round(estimate({ items: list, exMap: store.exMap(), params: p, timing: timing(), dupMode: mode }).seconds / 60));
}
export const sessionMinutes = s => (s.dup_mode === 'flexibility' ? (s.exercise_ids || []).length * 1.5 | 0 || 1 : minutesFor(s.exercise_ids || [], s.dup_mode, { rest: s.rest_seconds }));

const setsBy = () => keep('setsBy', [3], () => { const m = new Map(); for (const s of store.get('set_log')) { if (!m.has(s.exercise_id)) m.set(s.exercise_id, []); m.get(s.exercise_id).push(s); } return m; });
export const setsOf = id => setsBy().get(id) || [];
const lastDays = () => keep('lastDays', [0, 3, 4], () => lastTrained(store.get('set_log'), store.exMap(), localDate()));
const resumedDays = () => keep('resumedDays', [0, 3, 4], () => resumedOn(store.get('set_log'), store.exMap(), localDate()));
export function recommendFor(ex, mode, load = null, excludeWorkout = null) {
  const target = load || ex.m.load;
  const sets = setsOf(ex.id).filter(s => (s.equipment || ex.m.load) === target && (!excludeWorkout || s.workout_id !== excludeWorkout));
  const last = lastDays()[ex.m.primary[0]];
  return recommend({ ex, sets, mode, params: store.params(), rack: rackFor(target), now: new Date(), muscleGap: last ? daysBetween(last, localDate()) : null, resumed: resumedDays()[ex.m.primary[0]] || null });
}

/** Kontext für den Planer; `over` ergänzt minutes, base, mode, dupMode und einmalige Einschränkungen. */
export function planContext({ settings = {}, ...over } = {}) {
  const p = store.params(), archived = store.setting('archived', []);
  const excluded = [...(settings.excluded || store.setting('excluded', [])), ...archived];
  return {
    weekSince: since(), date: localDate(), now: new Date(), mode: 'generate', base: null, dupMode: null,
    exercises: store.exercises(), sets: store.get('set_log'), workouts: store.get('training_log'),
    sessions: store.get('sessions').filter(s => s.week === 'A' || s.week === 'B'), week: week(), params: p, timing: timing(),
    feedback: store.setting('feedback', {}),
    settings: { equipment: equipment(), preferred: store.setting('preferred', []), locked: [], priorities: p.priorities, targets: p.targets, rack: rackMap(), ...settings, excluded },
    ...over,
  };
}
export const generate = over => generatePlan(planContext(over));
export const substitutes = (plan, exercise_id, over) => alternatives({ plan, exercise_id, ...planContext(over) });

/** Rückmeldung zu Vorschlägen; fliesst als Vorliebe in spätere Pläne ein. */
export function learn(changes) {
  const f = structuredClone(store.setting('feedback', {}));
  for (const [id, kind] of changes) { f[id] ??= { accepted: 0, rejected: 0 }; f[id][kind]++; }
  return store.saveSetting('feedback', f);
}

/** week_assignment der Übungen aus dem Plan ableiten (Badge in der Bibliothek). */
export function syncAssignment() {
  const use = new Map(), rows = [];
  for (const s of store.get('sessions')) if (s.week === 'A' || s.week === 'B') for (const c of s.exercise_ids || []) { const id = c.exercise_id || c; use.set(id, new Set([...(use.get(id) || []), s.week])); }
  for (const e of store.get('exercises')) {
    const next = [...(use.get(e.id) || [])].sort();
    if (next.join() !== [...(e.week_assignment || [])].sort().join()) rows.push({ ...e, week_assignment: next.length ? next : null });
  }
  if (rows.length) store.putMany('exercises', rows);
}

/** Heute sinnvolle Plan-Sessions: heutiger Wochentag, sonst verpasste dieser Woche, sonst die nächste. */
export function agenda(date = localDate()) {
  const w = week(), today = WEEKDAYS.indexOf(weekdayOf(date)), start = weekStart(date);
  const plan = store.get('sessions').filter(s => s.week === w).sort((a, b) => WEEKDAYS.indexOf(a.weekday) - WEEKDAYS.indexOf(b.weekday));
  const done = workouts().filter(x => x.date >= start && x.date <= date);
  const doneIds = new Set(done.map(x => x.session_id)), open = plan.filter(s => !doneIds.has(s.id));
  const day = s => WEEKDAYS.indexOf(s.weekday);
  // Hat das heutige Training den Wechsel ausgelöst, beginnt die neue Woche erst morgen
  const flipped = done.some(x => x.date === date) && weekSince(store.get('training_log'), { ...store.setting('week_cycle', {}), since: null }) === date;
  const now = flipped ? [] : open.filter(s => day(s) === today), from = since(), missed = open.filter(s => day(s) < today && (!from || addDays(start, day(s)) > from)), next = open.filter(s => day(s) > today);
  return { week: w, plan, done, today: now, missed, next, main: now[0] || missed.at(-1) || next[0] || plan[0] || null, days: WEEKDAYS.map((d, i) => ({ day: d, date: addDays(start, i), planned: plan.filter(s => s.weekday === d), done: done.filter(x => x.date === addDays(start, i)) })) };
}
