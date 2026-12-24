// Erfundene Testdaten – keine echten Trainingsdaten (öffentliches Repository).
import { resolveMeta } from '../src/engine/taxonomy.js';
import { CATALOG } from '../src/engine/catalog.js';
import { mergeParams } from '../src/engine/params.js';
import { addDays, parseDate } from '../src/engine/util.js';

export const params = mergeParams();
export const TODAY = '2030-05-16'; // Donnerstag
export const at = (date, h = 18, m = 0) => { const d = parseDate(date); d.setHours(h, m, 0, 0); return d; };
export const now = at(TODAY);

export const mk = (id, name, over = {}) => {
  const e = { id, name, dup_modes: ['kraft', 'hyper', 'vol'], movement_patterns: [], muscle_groups_anatomical: [], ...over };
  return { ...e, m: resolveMeta(e) };
};
const comp = p => ({ movement_patterns: [p] });
export const exercises = [
  mk('bench', 'DB Bench Press', comp('horizontal_push')), mk('floor', 'DB Floor Press', comp('horizontal_push')),
  mk('ohp', 'DB Overhead Press', comp('vertical_push')), mk('row', 'DB Bent-Over Row', comp('horizontal_pull')),
  mk('row1', 'DB Single-Arm Row', comp('horizontal_pull')), mk('curl', 'DB Bicep Curl', comp('vertical_pull')),
  mk('hammer', 'DB Hammer Curl', comp('vertical_pull')), mk('ext', 'DB Tricep Overhead Extension', comp('vertical_push')),
  mk('kick', 'DB Tricep Kickback', comp('vertical_push')), mk('lat', 'DB Lateral Raise', comp('vertical_push')),
  mk('fly', 'DB Reverse Fly', comp('horizontal_pull')), mk('squat', 'DB Front Squat', comp('squat')),
  mk('goblet', 'Kettlebell Goblet Squat', comp('squat')), mk('rdl', 'Dumbbell Romanian Deadlift', comp('hip_hinge')),
  mk('hip', 'Dumbbell Hip Thrust', comp('hip_hinge')), mk('calf', 'Dumbbell Calf Raise', comp('isometrie')),
  mk('crunch', 'Reverse Crunch', { movement_patterns: ['core_flexion'], dup_modes: ['hyper', 'vol'] }),
  mk('plank', 'Unterarmstütz', { movement_patterns: ['isometrie'], muscle_groups_anatomical: ['rectus_abdominis'] }),
  mk('catcow', 'Cat-Cow', { dup_modes: ['flexibility'], movement_patterns: ['mobility'], body_regions: ['back', 'mobility'], muscle_groups_anatomical: ['erector_spinae'] }),
];
export const exMap = new Map(exercises.map(e => [e.id, e]));

let n = 0;
/** Sätze eines Tages: log(datum, übung, gewicht, [wdh…], extra) */
export function log(date, exercise_id, weight_kg, reps, extra = {}) {
  return reps.map((r, i) => ({
    id: `s${++n}`, exercise_id, session_id: null, session_date: date, set_number: i + 1, total_sets_in_session: reps.length,
    weight_kg, reps: r, rir: null, equipment: null, dup_mode: 'hyper', created_at: at(date, 17, i * 3).toISOString(), ...extra,
  }));
}
export const ago = d => addDays(TODAY, -d);
const it = (exercise_id, sets, superset_group) => ({ exercise_id, sets, ...(superset_group ? { superset_group } : {}) });
export const sessions = [
  { id: 'mo', week: 'A', weekday: 'mo', dup_mode: 'kraft', exercise_ids: [it('bench', 4), it('ohp', 3)], rest_seconds: 180 },
  { id: 'di', week: 'A', weekday: 'di', dup_mode: 'hyper', exercise_ids: [it('row', 3, 'A'), it('lat', 3, 'A'), it('fly', 3)], rest_seconds: 90 },
  { id: 'do', week: 'A', weekday: 'do', dup_mode: 'hyper', exercise_ids: [it('bench', 3, 'A'), it('row', 3, 'A'), it('curl', 3, 'B'), it('ext', 3, 'B'), it('lat', 3, 'C'), it('crunch', 3, 'C')], rest_seconds: 90 },
  { id: 'sa', week: 'A', weekday: 'sa', dup_mode: 'hyper', exercise_ids: [it('squat', 3), it('rdl', 3), it('row', 2)], rest_seconds: 90 },
  { id: 'arch', week: 'ARCHIVE', weekday: 'fr', dup_mode: 'hyper', exercise_ids: [it('bench', 9)], rest_seconds: 90 },
];
/** Unauffällige Vorgeschichte: seit mindestens 9 Tagen kein Training. */
export const history = [9, 13, 16, 20, 23, 27, 30, 34].flatMap(d => [
  ...log(ago(d), 'bench', 30, [10, 9, 9]), ...log(ago(d), 'row', 28, [10, 10, 10]),
  ...log(ago(d), 'curl', 14, [10, 10, 9]), ...log(ago(d), 'squat', 24, [10, 10]),
]);
export const ctx = (over = {}) => ({ minutes: 45, date: TODAY, exercises, sets: history, workouts: [], sessions, week: 'A', settings: {}, params, now, ...over });

/** Reproduzierbarer Zufall (mulberry32). */
export function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Grosser Datensatz in Telefon-Grössenordnung. */
export function bigData(seed, nEx = 78, nSets = 5000) {
  const r = rng(seed), names = Object.keys(CATALOG), exs = [];
  const pats = ['horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull', 'squat', 'hip_hinge', 'core_flexion'];
  for (let i = 0; i < nEx; i++) exs.push(mk(`e${i}`, names[i % names.length], comp(pats[i % pats.length])));
  const sets = [];
  for (let i = 0; i < nSets; i++) {
    const date = addDays(TODAY, -3 - Math.floor(i / 18) * 2);
    sets.push({
      id: `b${i}`, exercise_id: `e${Math.floor(r() * nEx)}`, session_date: date, set_number: 1, weight_kg: 6 + Math.floor(r() * 30),
      reps: 5 + Math.floor(r() * 10), rir: null, equipment: null, dup_mode: 'hyper', created_at: at(date, 17, (i % 18) * 3).toISOString(),
    });
  }
  return { exercises: exs, sets };
}
