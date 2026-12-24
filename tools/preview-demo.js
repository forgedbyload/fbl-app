// Erfundene Beispieldaten für Vorschau, Screenshots und Messungen. Gleiche Eingabe ergibt gleiche Daten.
const EX = [ // Name, Regionen, Muster, Startgewicht, Zuwachs pro Woche, Zielwiederholungen
  ['DB Bench Press', ['chest'], 'horizontal_push', 26, .45, 9], ['DB Incline Bench Press', ['chest', 'shoulders'], 'horizontal_push', 20, .3, 10], ['Push-Up', ['chest'], 'horizontal_push', 0, 0, 14],
  ['DB Bent-Over Row', ['back'], 'horizontal_pull', 24, .4, 10], ['DB Single-Arm Row', ['back'], 'horizontal_pull', 26, .5, 10], ['Pull-Up', ['back'], 'vertical_pull', 0, 0, 7],
  ['DB Overhead Press', ['shoulders'], 'vertical_push', 16, .2, 8], ['DB Lateral Raise', ['shoulders'], 'vertical_push', 8, .1, 14], ['DB Rear Delt Fly', ['shoulders'], 'horizontal_pull', 7, .1, 14],
  ['DB Bicep Curl', ['arms'], 'vertical_pull', 12, .15, 11], ['DB Hammer Curl', ['arms'], 'vertical_pull', 12, .2, 11], ['DB Overhead Triceps Extension', ['arms'], 'vertical_push', 18, .25, 12],
  ['Goblet Squat', ['legs'], 'squat', 20, 0, 12], ['Bulgarian Split Squat', ['legs'], 'lunge', 14, .4, 10], ['DB Romanian Deadlift', ['legs', 'back'], 'hip_hinge', 26, .6, 10], ['DB Hip Thrust', ['legs'], 'hip_hinge', 28, .5, 12], ['DB Calf Raise', ['legs'], 'squat', 24, .3, 16],
  ['Plank', ['core'], 'isometrie', 0, 0, 0], ['Dead Bug', ['core'], 'anti_rotation', 0, 0, 12], ['Cat-Cow', ['mobility'], 'mobility', 0, 0, 0],
  ['Assisted Dip', ['chest', 'arms'], 'vertical_push', 26, -.6, 8], // Unterstützung, weniger ist besser
];
const META = {
  'Assisted Dip': { primary: ['chest'], secondary: ['triceps', 'front_delts'], load: 'bodyweight', tracking: 'assisted' }, 'DB Romanian Deadlift': { primary: ['hamstrings', 'glutes'], secondary: ['back'] }, 'DB Calf Raise': { primary: ['calves'], secondary: [] },
  'Dead Bug': { primary: ['core'], secondary: [] }, 'DB Rear Delt Fly': { primary: ['rear_delts'], secondary: ['back'] }, 'DB Overhead Triceps Extension': { primary: ['triceps'], secondary: [] }, 'Push-Up': { primary: ['chest'], secondary: ['triceps', 'front_delts'] }, 'Pull-Up': { primary: ['back'], secondary: ['biceps'] },
};
const PLAN = { A: { mo: ['kraft', [0, 3, 6, 9]], mi: ['hyper', [12, 14, 16, 18]], fr: ['hyper', [1, 4, 7, 8, 10, 11]] }, B: { mo: ['hyper', [13, 15, 16, 17]], mi: ['kraft', [0, 4, 6, 20]], sa: ['hyper', [2, 5, 7, 9, 11, 18]] } };
const DAY = ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'], RACK = [6, 7, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40];
const id = n => `d0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function demo(now = new Date(), weeks = 16) {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const created_at = new Date(+now - 200 * 864e5).toISOString();
  const exercises = EX.map(([name, body_regions, p], i) => ({ id: id(i + 1), name, body_regions, movement_patterns: [p], muscle_groups_anatomical: [], dup_modes: p === 'mobility' ? ['flexibility'] : ['kraft', 'hyper', 'vol'], week_assignment: null, strength_weights: null, ...(META[name] && { meta: META[name] }), created_at }));
  const sessions = []; let n = 100;
  for (const [week, days] of Object.entries(PLAN)) for (const [weekday, [dup_mode, list]] of Object.entries(days)) {
    const reg = [...new Set(list.flatMap(i => EX[i][1]))].map(r => ({ chest: 'Brust', back: 'Rücken', shoulders: 'Schultern', arms: 'Arme', legs: 'Beine', core: 'Core' }[r]));
    sessions.push({ id: id(n++), week, weekday, dup_mode, title: `${dup_mode === 'kraft' ? 'Kraft' : 'Hypertrophie'}, ${reg.join(', ')}`, rest_seconds: null, work_seconds: null, created_at, exercise_ids: list.map((i, k) => ({ exercise_id: id(i + 1), sets: 3, ...(dup_mode === 'hyper' && k >= 2 && k < 4 && { superset_group: 'A' }) })) });
  }
  const set_log = [], training_log = []; let s = 10000, w = 5000;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7 - weeks * 7, 18);
  for (let k = 0; k <= weeks; k++) for (let dow = 0; dow < 7; dow++) {
    const date = new Date(monday); date.setDate(date.getDate() + k * 7 + dow);
    if (iso(date) >= iso(now)) continue;
    const week = Math.floor(training_log.length / 6) % 2 ? 'B' : 'A', ses = sessions.find(x => x.week === week && x.weekday === DAY[dow]);
    if (!ses || rnd() < .14 || k === 9) continue; // einzelne Ausfälle und eine Ferienwoche
    const wid = id(w++), form = (rnd() - .5) * 2; let t = +date;
    for (const c of ses.exercise_ids) {
      const i = +c.exercise_id.slice(-12) - 1, [, , p, start, gain, reps] = EX[i], heavy = ses.dup_mode === 'kraft';
      const target = start ? (start + gain * Math.min(k, i === 9 ? 6 : 99)) * (heavy ? 1.12 : 1) : 0, kg = target ? RACK.filter(x => x <= target + .6).at(-1) : null;
      for (let q = 0; q < 3; q++) { t += 14e4 + rnd() * 5e4; const r = Math.max(3, Math.round((heavy ? 5 : reps) + (target - (kg || 0)) * 1.4 + form * .8 - q * .7 + rnd() * .8 + (start ? 0 : Math.min(3, k * .22))));
        set_log.push({ id: id(s++), exercise_id: c.exercise_id, session_id: ses.id, workout_id: wid, session_date: iso(date), set_number: q + 1, total_sets_in_session: 3, weight_kg: kg, reps: p === 'isometrie' ? null : r, duration_seconds: p === 'isometrie' ? 30 + Math.round(k * 1.5) - q * 3 : null, rir: rnd() < .5 ? 1 + Math.round(rnd() * 2) : null, rpe: null, equipment: null, dup_mode: ses.dup_mode, week, set_type: 'work', created_at: new Date(t).toISOString() }); }
    }
    training_log.push({ id: wid, date: iso(date), session_id: ses.id, duration_minutes: Math.round((t - date) / 6e4) + 4, exercises_skipped: [], title: ses.title, note: null, started_at: date.toISOString(), ended_at: new Date(t).toISOString(), source: 'plan', created_at: new Date(t).toISOString() });
  }
  return { format: 'fbl-export', version: 2, exercises, sessions, training_log, set_log, user_settings: [{ id: 'pins', value: [1, 5, 7, 6, 18, 21].map(id) }, { id: 'goals', value: { [id(1)]: { value: 50, metric: 'e1rm', load: 'dumbbell_2x', at: iso(now) }, [id(5)]: { value: 60, metric: 'e1rm', load: 'dumbbell_1x', at: iso(now) } } }] };
}
