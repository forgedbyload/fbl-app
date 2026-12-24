import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlan, alternatives, missedSessions } from '../src/engine/planner.js';
import { weeklyVolume, recovery } from '../src/engine/volume.js';
import { mergeParams } from '../src/engine/params.js';
import { learnTiming } from '../src/engine/duration.js';
import { ctx, exMap, exercises, history, log, ago, TODAY, now, params, sessions, rng, bigData } from './fixtures.js';

const ids = p => p.items.map(i => i.exercise_id);
const base = sessions.find(s => s.id === 'do');
const setsOf = p => p.items.reduce((a, i) => a + i.sets, 0);
const vol = (p, g) => p.items.reduce((a, i) => {
  const m = exMap.get(i.exercise_id).m;
  return a + (m.primary.includes(g) ? i.sets : m.secondary.includes(g) ? i.sets / 2 : 0);
}, 0);

test('60 auf 30 Minuten: passt in die Zeit, begründet jede Kürzung, behält nur Vorlagenübungen', () => {
  const long = generatePlan(ctx({ mode: 'adapt', base, minutes: 60 })), short = generatePlan(ctx({ mode: 'adapt', base, minutes: 30 }));
  assert.ok(long.seconds <= 3600 && short.seconds <= 1800 && setsOf(short) < setsOf(long));
  assert.ok(ids(short).every(i => base.exercise_ids.some(b => b.exercise_id === i)));
  for (const b of base.exercise_ids) {
    const left = short.items.find(i => i.exercise_id === b.exercise_id)?.sets ?? 0;
    const r = short.removed.find(x => x.exercise_id === b.exercise_id);
    assert.equal(r?.sets ?? 0, Math.max(0, b.sets - left));
    if (r) assert.ok(r.text);
  }
});
test('mehr Zeit als die Vorlage: Session wird erweitert, Vorlage bleibt unverändert', () => {
  const copy = JSON.stringify(base), p = generatePlan(ctx({ mode: 'adapt', base, minutes: 80 }));
  assert.ok(base.exercise_ids.every(b => ids(p).includes(b.exercise_id)));
  assert.ok(setsOf(p) > 18 && p.seconds <= 4800);
  assert.equal(JSON.stringify(base), copy);
});
test('erreichtes Wochenziel: keine weitere Brustarbeit, dafür unterversorgte Gruppen', () => {
  const sets = [...history, ...log('2030-05-13', 'bench', 30, Array(14).fill(10))];
  const p = generatePlan(ctx({ sets, mode: 'adapt', base, minutes: 45 }));
  assert.ok(!ids(p).includes('bench'));
  assert.ok(p.removed.some(r => r.exercise_id === 'bench'));
  assert.ok(vol(p, 'back') >= 3);
});
test('untertrainierter Muskel wird bevorzugt und genannt', () => {
  const sets = [...history, ...['bench', 'row', 'curl', 'ext', 'squat', 'rdl', 'crunch', 'calf', 'fly', 'hip'].flatMap(e => log('2030-05-13', e, 20, Array(6).fill(10)))];
  const p = generatePlan(ctx({ sets, minutes: 30, settings: { targets: { side_delts: [10, 16] } } }));
  const it = p.items.find(i => i.exercise_id === 'lat');
  assert.ok(it && it.reasons.some(r => r.code === 'deficit' && /Seitliche Schulter/.test(r.text)));
});
test('verpasste Sessions werden erkannt und fliessen ein', () => {
  const workouts = [{ date: '2030-05-13', session_id: 'mo', duration_minutes: 40 }];
  assert.deepEqual(missedSessions({ sessions, workouts, week: 'A', date: TODAY }).map(s => s.id), ['di']);
  assert.ok(generatePlan(ctx({ workouts })).summary.some(s => s.code === 'missed'));
});
test('teilweise absolviertes Training: Erledigtes wird nicht wiederholt', () => {
  const p = generatePlan(ctx({ sets: [...history, ...log(TODAY, 'bench', 30, [10, 10, 10])], mode: 'adapt', base, minutes: 30 }));
  assert.ok(!ids(p).includes('bench') && p.items.length > 0);
  assert.equal(p.removed.find(r => r.exercise_id === 'bench').code, 'removed_done');
});
test('Geräte und Ausschlüsse gelten strikt, auch gegen Fixierung', () => {
  const p = generatePlan(ctx({ settings: { equipment: ['kettlebell'], excluded: ['crunch'], locked: ['bench'] } }));
  assert.ok(p.items.every(i => exMap.get(i.exercise_id).m.needs.every(n => n === 'kettlebell')));
  assert.ok(!ids(p).includes('crunch'));
  assert.ok(p.warnings.some(w => w.code === 'locked_unavailable'));
});
test('Erholung blockiert, Fixierung hebt das mit Hinweis auf', () => {
  const sets = [...history, ...log(ago(1), 'bench', 30, Array(6).fill(10)), ...log(ago(1), 'floor', 30, Array(4).fill(10))];
  assert.ok(!ids(generatePlan(ctx({ sets }))).some(i => ['bench', 'floor'].includes(i)));
  const q = generatePlan(ctx({ sets, settings: { locked: ['bench'] } }));
  assert.ok(ids(q).includes('bench') && q.warnings.some(w => w.code === 'locked_recovery'));
});
test('keine Daten: brauchbarer Plan mit Hinweis und ohne erfundene Gewichte', () => {
  const p = generatePlan(ctx({ sets: [], minutes: 40 }));
  assert.ok(p.items.length >= 2 && p.items.every(i => i.weight === null));
  assert.ok(p.summary.some(s => s.code === 'insufficient_data'));
});
test('zu wenig Zeit, unerfüllbare Fixierung und leere Auswahl werden erklärt', () => {
  assert.equal(generatePlan(ctx({ minutes: 3 })).warnings[0].code, 'too_short');
  const p = generatePlan(ctx({ minutes: 10, settings: { locked: ['bench', 'row', 'squat', 'rdl'] } }));
  assert.ok(p.warnings.some(w => w.code === 'locked_over_time') && p.items.length === 4);
  assert.equal(generatePlan(ctx({ settings: { excluded: exercises.map(e => e.id) } })).warnings[0].code, 'no_candidates');
});
test('weggefallenes Volumen wird nur auf passende spätere Sessions verteilt', () => {
  const saturdays = [5, 12, 19, 26].flatMap(d => log(ago(d), 'squat', 24, [10, 10, 10]));
  const p = generatePlan(ctx({ mode: 'adapt', base, minutes: 15, sets: [...history, ...saturdays] }));
  assert.equal(generatePlan(ctx({ mode: 'adapt', base, minutes: 15 })).redistribute.length, 0); // samstags nie trainiert
  assert.ok(p.redistribute.length > 0 && p.redistribute.every(r => r.session_id === 'sa' && r.sets >= 1 && r.sets <= 3));
});
test('Priorität 0 schliesst eine Muskelgruppe als Hauptziel aus', () => {
  const p = generatePlan(ctx({ minutes: 60, settings: { priorities: { biceps: 0 } } }));
  assert.ok(!p.items.some(i => exMap.get(i.exercise_id).m.primary[0] === 'biceps'));
});
test('Kraft ohne Supersätze; Flexibility nur auf Wunsch', () => {
  assert.ok(generatePlan(ctx({ dupMode: 'kraft', minutes: 60 })).items.every(i => !i.superset_group));
  assert.ok(!ids(generatePlan(ctx({ minutes: 90 }))).includes('catcow'));
  assert.deepEqual(ids(generatePlan(ctx({ dupMode: 'flexibility', minutes: 10 }))), ['catcow']);
});
test('Rückmeldungen beeinflussen die Auswahl', () => {
  const strong = mergeParams({ planner: { weights: { preference: 5 } } });
  const first = generatePlan(ctx({ minutes: 30, params: strong })).items[0].exercise_id;
  const q = generatePlan(ctx({ minutes: 30, params: strong, feedback: { [first]: { accepted: 0, rejected: 30 } } }));
  assert.ok(!ids(q).includes(first));
});
test('Alternativen: gleicher Muskel, nichts Geplantes, Filter gelten', () => {
  const plan = generatePlan(ctx({ settings: { locked: ['bench'], excluded: ['floor'] } }));
  const a = alternatives({ ...ctx(), plan, exercise_id: 'bench' });
  assert.equal(a[0].exercise_id, 'floor');
  assert.ok(a.length <= 5 && a.every(x => !ids(plan).includes(x.exercise_id) && x.text));
  assert.ok(alternatives({ ...ctx({ settings: { excluded: ['floor'] } }), plan, exercise_id: 'bench' }).every(x => x.exercise_id !== 'floor'));
});
test('gleiche Eingabe ergibt denselben Plan', () => assert.deepEqual(generatePlan(ctx()), generatePlan(ctx())));

test('Zufallsprüfung: harte Regeln gelten in 400 Situationen', () => {
  const r = rng(42), pick = a => a[Math.floor(r() * a.length)], some = (a, p) => a.filter(() => r() < p);
  const P = params.planner, groups = Object.keys(params.targets);
  for (let n = 0; n < 400; n++) {
    const sets = some([1, 2, 3, 4, 5, 6, 9, 14, 20, 33], 0.5).flatMap(d => some(exercises, 0.25).flatMap(e => log(ago(d), e.id, 10 + Math.floor(r() * 20), Array(1 + Math.floor(r() * 5)).fill(8))));
    const settings = {
      excluded: some(exercises, 0.15).map(e => e.id),
      locked: r() < 0.4 ? some(exercises.filter(e => !e.m.mobility), 0.08).map(e => e.id) : [],
      ...(r() < 0.5 && { equipment: some(['dumbbell', 'bench', 'kettlebell'], 0.7) }),
    };
    const mode = pick(['generate', 'adapt']), minutes = 5 + Math.floor(r() * 90), tag = `Fall ${n}`;
    const p = generatePlan(ctx({ sets, settings, minutes, mode, base: mode === 'adapt' ? pick(sessions) : null, dupMode: pick([undefined, 'kraft', 'hyper', 'vol']) }));
    const usable = id => !settings.equipment || exMap.get(id).m.needs.every(x => settings.equipment.includes(x));
    const open = settings.locked.filter(id => !settings.excluded.includes(id) && usable(id));

    assert.equal(new Set(ids(p)).size, p.items.length, tag);
    for (const id of open) assert.ok(ids(p).includes(id), `${tag}: fixiert ${id}`);
    if (p.seconds > minutes * 60) assert.ok(p.items.every(i => i.locked && i.sets === P.minSets) && p.warnings.some(w => w.code === 'locked_over_time'), `${tag}: Zeit`);
    const ready = recovery({ sets, exMap, now, params });
    for (const i of p.items) {
      assert.ok(!settings.excluded.includes(i.exercise_id) && usable(i.exercise_id), tag);
      assert.ok(i.sets >= P.minSets && i.sets <= P.maxSets && i.reasons.length > 0, tag);
      if (!i.locked) assert.ok(exMap.get(i.exercise_id).m.primary.every(g => ready[g].readiness >= params.recovery.minReadiness), `${tag}: Erholung`);
    }
    if (!open.length) {
      assert.ok(p.items.length <= P.maxExercises, tag);
      for (const g of groups) assert.ok(vol(p, g) <= P.maxSetsPerMuscle + 1e-9, `${tag}: ${g}`);
    }
    const letters = p.items.map(i => i.superset_group).filter(Boolean);
    for (const g of new Set(letters)) {
      const k = letters.filter(x => x === g).length;
      assert.ok(k >= 2 && letters.lastIndexOf(g) - letters.indexOf(g) + 1 === k, `${tag}: Supersatz`);
    }
    const week = weeklyVolume({ sets, exMap, from: '2030-05-13', to: TODAY, params });
    for (const g of groups) assert.ok(Math.abs(p.volumeAfter[g] - week[g].total - vol(p, g)) < 1e-6, `${tag}: Bilanz`);
  }
});

test('Rechenzeit bei 78 Übungen und 5000 Sätzen', () => {
  const big = bigData(7), m = new Map(big.exercises.map(e => [e.id, e]));
  const timing = learnTiming({ sets: big.sets, exMap: m, params }), c = ctx({ ...big, sessions: [], timing, minutes: 60 });
  for (let i = 0; i < 5; i++) generatePlan(c);
  const t = [];
  for (let i = 0; i < 9; i++) { const a = performance.now(); generatePlan(c); t.push(performance.now() - a); }
  const med = t.sort((a, b) => a - b)[4];
  console.log(`Median ${med.toFixed(1)} ms`);
  assert.ok(med < 50, `${med} ms`);
});

test('einfache Körpergewichtsvariante verdrängt keine belastbare Übung derselben Bewegung', () => {
  const m = exMap.get('bench').m, wall = { ...exMap.get('bench'), id: 'wall', name: 'Liegestütz an der Wand', m: { ...m, tracking: 'bodyweight', load: 'bodyweight', needs: [], difficulty: 1, fatigue: 0.2 } };
  const two = [exMap.get('bench'), wall], p = generatePlan(ctx({ exercises: two, sets: [], workouts: [], sessions: [], minutes: 45, dupMode: 'hyper' }));
  assert.ok(ids(p).includes('bench')); assert.ok((p.items.find(i => i.exercise_id === 'wall')?.sets || 0) <= p.items.find(i => i.exercise_id === 'bench').sets);
  assert.deepEqual(ids(generatePlan(ctx({ exercises: [wall], sets: [], workouts: [], sessions: [], minutes: 20, dupMode: 'hyper' }))), ['wall']);
});
