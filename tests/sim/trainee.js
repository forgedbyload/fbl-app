// Deterministische Simulation: Planer und Progression steuern über Wochen ein einfaches Athletenmodell.
// Das Modell dient nur dazu, das VERHALTEN der Trainingslogik zu prüfen. Es sagt keinen Muskelaufbau voraus.
import { generatePlan } from '../../src/engine/planner.js';
import { weeklyVolume, recovery } from '../../src/engine/volume.js';
import { mergeParams } from '../../src/engine/params.js';
import { addDays, weekdayOf, WEEKDAYS } from '../../src/engine/util.js';
import { GROUP_KEYS } from '../../src/engine/taxonomy.js';
import { exercises as LIB, exMap as MAP, at, rng } from '../fixtures.js';

export const RACK = { dumbbell: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40], kettlebell: [16, 20, 24], barbell: [] };
/** Anfangskraft (1RM pro Hantel) nach Übung. */
const START = { bench: 36, floor: 36, ohp: 24, row: 38, row1: 38, curl: 18, hammer: 19, ext: 26, kick: 12, lat: 12, fly: 12, squat: 34, goblet: 34, rdl: 44, hip: 50, calf: 46 };

/**
 * days: Wochentage mit Training; opts.day(woche, tag) → {skip, minutes, ctx} überschreibt einzelne Tage.
 * gain: Zuwachs des 1RM pro Satz und Woche; form(woche) → Faktor auf die Tagesleistung.
 */
export function simulate({ weeks = 8, days = ['mo', 'mi', 'fr'], minutes = 50, sessions = [], params = mergeParams(), settings = {}, day = () => ({}), gain = 0.0025, form = () => 1, seed = 1, start = '2030-01-07', adapt = false, exercises = LIB, exMap = MAP } = {}) {
  const r = rng(seed), sets = [], workouts = [], log = [], cap = { ...START };
  let id = 0;
  for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
    const date = addDays(start, w * 7 + d), wd = WEEKDAYS[d], o = day(w, wd) || {};
    if (o.skip || !(days.includes(wd) || o.extra)) continue;
    const now = at(date, 18), min = o.minutes ?? minutes, base = sessions.find(s => s.weekday === wd && s.week === 'A') || null;
    const ready = recovery({ sets, exMap, now, params });
    const ctx = { minutes: min, date, now, exercises, sets, workouts, sessions, week: 'A', params, settings: { rack: RACK, ...settings, ...o.settings }, ...(adapt && base ? { mode: 'adapt', base } : {}), ...o.ctx };
    const plan = generatePlan(ctx), perf = {};
    let t = +now, done = 0;
    for (const it of plan.items) {
      const ex = exMap.get(it.exercise_id), max = cap[it.exercise_id] * form(w) * (1 + (r() - 0.5) * 0.03), rec = it.recommendation;
      const kg = ex.m.tracking === 'weight' ? it.weight ?? RACK[ex.m.load.split('_')[0]].filter(x => x <= max * 0.7).at(-1) : null;
      for (let k = 0; k < it.sets; k++) {
        t += 150000;
        const reps = kg ? Math.max(1, Math.min(it.reps[1] + 2, Math.floor(30 * (max / kg - 1) - 1 - k * 0.6))) : ex.m.tracking === 'time' ? null : 12;
        sets.push({ id: `x${id++}`, exercise_id: it.exercise_id, session_id: base?.id || null, session_date: date, set_number: k + 1, weight_kg: kg, reps, duration_seconds: reps ? null : 40, rir: null, equipment: ex.m.load, dup_mode: plan.dupMode, week: 'A', set_type: 'work', created_at: new Date(t).toISOString() });
        done++;
      }
      cap[it.exercise_id] *= 1 + gain * Math.min(4, it.sets);
      perf[it.exercise_id] = { kg, code: rec.code, action: rec.action, reps: rec.reps };
    }
    workouts.push({ id: `w${id++}`, date, session_id: base?.id || null, duration_minutes: plan.minutes });
    const vol = Object.fromEntries(GROUP_KEYS.map(g => [g, 0]));
    plan.items.forEach(i => { const m = exMap.get(i.exercise_id).m; m.primary.forEach(g => { vol[g] += i.sets; }); m.secondary.forEach(g => { vol[g] += i.sets / 2; }); });
    log.push({ w, date, wd, plan, sets: done, vol, perf, minutes: min, blocked: plan.items.filter(i => exMap.get(i.exercise_id).m.primary.some(g => ready[g].readiness < params.recovery.minReadiness)).length });
  }
  const weekly = Array.from({ length: weeks }, (_, w) => { const v = weeklyVolume({ sets, exMap, from: addDays(start, w * 7), to: addDays(start, w * 7 + 6), params }); return Object.fromEntries(GROUP_KEYS.map(g => [g, v[g].total])); });
  return { sets, log, weekly, cap, params, exMap };
}
/** Anteil des Mindestziels je Muskel, höchstens 1, im Mittel über Wochen ab `from`. */
export function coverage(s, from = 1) {
  const out = {}; for (const g of GROUP_KEYS) { const l = s.weekly.slice(from).map(v => Math.min(1, v[g] / s.params.targets[g][0])); out[g] = l.reduce((a, b) => a + b, 0) / l.length; } return out;
}
export const minOf = o => Math.min(...Object.values(o));
export const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
export const peak = s => ({ sets: Math.max(...s.log.map(l => l.sets)), group: Math.max(...s.log.flatMap(l => Object.values(l.vol))), over: Math.max(...s.weekly.flatMap(v => GROUP_KEYS.map(g => v[g] / s.params.targets[g][1]))) });
/** Mittlere Übereinstimmung der Übungen gleicher Wochentage in aufeinanderfolgenden Wochen. */
export function consistency(s) {
  const by = {}, r = []; for (const l of s.log) { const a = new Set(l.plan.items.map(i => i.exercise_id)), b = by[l.wd]; if (b) r.push([...a].filter(x => b.has(x)).length / Math.max(1, new Set([...a, ...b]).size)); by[l.wd] = a; } return avg(r);
}
export { weekdayOf };
