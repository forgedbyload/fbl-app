import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeExercise, e1rm, personalRecords, prCheck, progress, suggestPins, thin, toSessions, workoutHistory } from '../src/engine/analytics.js';
import { addDays } from '../src/engine/util.js';

const NOW = '2026-06-30';
const m = (tracking, load) => ({ tracking, load, primary: ['chest'], secondary: [] });
const press = { id: 'p', name: 'Press', m: m('weight', 'dumbbell_2x') };
const crunch = { id: 'c', name: 'Crunch', m: m('bodyweight', 'bodyweight') };
const dip = { id: 'd', name: 'Dip', m: m('assisted', 'bodyweight') };
const plank = { id: 'k', name: 'Plank', m: m('time', 'bodyweight') };
let n = 0;
const S = (ex, date, weight_kg, reps, o = {}) => ({ id: `s${n++}`, exercise_id: ex.id, session_date: date, session_id: 'x', weight_kg, reps, rir: null, equipment: null, set_number: 1, dup_mode: 'hyper', created_at: `${date}T18:00:00Z`, ...o });
const weekly = (ex, count, fn) => Array.from({ length: count }, (_, i) => fn(addDays(NOW, -7 * (count - 1 - i)), i));

test('1RM: Epley, RIR gedeckelt, zu viele Wiederholungen ergeben keine Schätzung', () => {
  assert.equal(e1rm(30, 10), 40);
  assert.equal(e1rm(50, 1), 50);
  assert.equal(e1rm(30, 7, 3), 40);
  assert.equal(e1rm(30, 7, 9), 40);
  assert.equal(e1rm(30, 13), null);
  assert.equal(e1rm(0, 10), null);
});

test('Entwicklung: Median am Anfang gegen Median am Ende, ein Ausreisser zählt nicht', () => {
  const pts = Array.from({ length: 9 }, (_, i) => ({ value: 30 + i, date: addDays(NOW, i - 9) }));
  const p = progress(pts, 'up', 3);
  assert.deepEqual([p.from, p.to, p.abs, p.verdict], [31, 37, 6, 'up']);
  pts[8].value = 5; assert.equal(progress(pts, 'up', 3).verdict, 'up');
  assert.equal(progress(pts.slice(0, 1), 'up', 3), null);
  assert.equal(progress([{ value: 20, date: 'a' }, { value: 15, date: 'b' }], 'down', 3).verdict, 'up'); // weniger Hilfe
  assert.equal(progress([{ value: 100, date: 'a' }, { value: 101, date: 'b' }], 'up', 3).verdict, 'flat');
});

test('Ausdünnen behält Bestwert und letzten Stand und erfindet nichts', () => {
  const pts = Array.from({ length: 300 }, (_, i) => ({ value: i === 120 ? 99 : 30 + i % 7, date: addDays(NOW, i * 3 - 900) })), t = thin(pts, 'up', 28);
  assert.ok(t.length <= 29 && t.every(p => pts.includes(p)) && t.at(-1) === pts.at(-1) && t.some(p => p.value === 99));
  assert.ok(t.every((p, i) => !i || p.date > t[i - 1].date));
  assert.equal(thin(pts.slice(0, 20), 'up', 28).length, 20);
});

test('Gerät null gilt als Standardgerät, verschiedene Geräte werden nie vermischt', () => {
  const sets = [S(press, '2026-06-01', 30, 8), S(press, '2026-06-08', 30, 9, { equipment: 'dumbbell_2x' }), S(press, '2026-06-15', 60, 8, { equipment: 'barbell' })];
  const a = analyzeExercise({ ex: press, sets, now: NOW });
  assert.equal(a.load, 'barbell'); // zuletzt verwendet
  assert.equal(a.points.length, 1);
  const b = analyzeExercise({ ex: press, sets, now: NOW, load: 'dumbbell_2x' });
  assert.equal(b.points.length, 2);
  assert.equal(b.record, e1rm(30, 9));
});

test('Aufwärmsätze zählen nirgends', () => {
  const a = analyzeExercise({ ex: press, sets: [S(press, '2026-06-01', 60, 10, { set_type: 'warmup' }), S(press, '2026-06-01', 30, 10)], now: NOW, metric: 'top' });
  assert.equal(a.points[0].value, 30);
});

test('steigende Leistung: Zuwachs, Bestwerte und kein Stillstand', () => {
  const sets = weekly(press, 10, (d, i) => S(press, d, 30 + i, 8));
  const a = analyzeExercise({ ex: press, sets, now: NOW });
  assert.equal(a.metric, 'e1rm');
  assert.ok(Math.abs(a.progress.abs - 7 * 38 / 30) < 1e-6);
  assert.equal(a.points.filter(p => p.isPR).length, 9); // die erste Einheit ist Ausgangslage
  assert.equal(a.stagnation.active, false);
  assert.equal(a.hint, null);
});

test('Stillstand und normale Schwankung werden so benannt', () => {
  const sets = weekly(press, 10, (d, i) => S(press, d, 30, i === 2 ? 9 : 8));
  const a = analyzeExercise({ ex: press, sets, now: NOW });
  assert.equal(a.stagnation.active, true);
  assert.equal(a.progress.verdict, 'flat');
  assert.match(a.hint, /kein neuer Bestwert/);
});

test('zu wenig Daten: keine Entwicklung, ehrliche Aussage; leere Übung stürzt nicht ab', () => {
  const a = analyzeExercise({ ex: press, sets: [S(press, NOW, 30, 8)], now: NOW });
  assert.equal(a.progress, null);
  assert.match(a.hint, /zu wenige/);
  const b = analyzeExercise({ ex: press, sets: [], now: NOW });
  assert.equal(b.latest, null);
  assert.equal(b.progress, null);
});

test('Zeitraum begrenzt Punkte und Entwicklung', () => {
  const sets = weekly(press, 12, (d, i) => S(press, d, 24 + i, 8));
  const a = analyzeExercise({ ex: press, sets, now: NOW, periodDays: 42 });
  assert.equal(a.points.length, 6);
  assert.equal(a.progress.since, a.points[0].date);
  assert.ok(a.allPoints.length === 12);
});

test('Körpergewicht: Gewicht 0 oder null ist gültig, keine 1RM-Metrik', () => {
  const sets = [S(crunch, '2026-06-01', null, 12), S(crunch, '2026-06-08', 0, 15)];
  const a = analyzeExercise({ ex: crunch, sets, now: NOW });
  assert.equal(a.metric, 'best_reps');
  assert.deepEqual(a.points.map(p => p.value), [12, 15]);
  assert.ok(!a.metrics.some(x => ['e1rm', 'top'].includes(x.key)));
  const plus = [S(crunch, '2026-06-10', 5, 10), S(crunch, '2026-06-12', 10, 8)];
  assert.deepEqual(analyzeExercise({ ex: crunch, sets: [...sets, ...plus], now: NOW, metric: 'added' }).points.map(p => p.value), [5, 10]);
  assert.deepEqual(analyzeExercise({ ex: crunch, sets: [...sets, ...plus], now: NOW, metric: 'best_reps' }).points.map(p => p.value), [12, 15]);
  assert.deepEqual(prCheck({ ex: crunch, sets: [...sets, ...plus], candidate: S(crunch, NOW, 12, 5) }), { weight: true });
  assert.deepEqual(prCheck({ ex: crunch, sets: [...sets, ...plus], candidate: S(crunch, NOW, 5, 11) }), { reps: true });
});

test('Unterstützt: weniger Hilfe ist besser', () => {
  const sets = [S(dip, '2026-06-01', 20, 8), S(dip, '2026-06-08', 15, 8), S(dip, '2026-06-15', 18, 8)];
  const a = analyzeExercise({ ex: dip, sets, now: NOW });
  assert.equal(a.metric, 'assist');
  assert.equal(a.record, 15);
  assert.deepEqual(a.points.map(p => p.isPR), [false, true, false]);
  assert.deepEqual(prCheck({ ex: dip, sets, candidate: S(dip, NOW, 10, 8) }), { weight: true });
});

test('Zeitübung: Haltezeit statt Wiederholungen', () => {
  const sets = [S(plank, '2026-06-01', null, null, { duration_seconds: 40 }), S(plank, '2026-06-08', null, null, { duration_seconds: 55 })];
  const a = analyzeExercise({ ex: plank, sets, now: NOW });
  assert.equal(a.metric, 'hold');
  assert.equal(a.record, 55);
  assert.deepEqual(prCheck({ ex: plank, sets, candidate: S(plank, NOW, null, null, { duration_seconds: 60 }) }), { time: true });
});

test('prCheck: Gewicht, 1RM, Wiederholungen; erster Satz ist kein Rekord', () => {
  const past = [S(press, '2026-06-01', 30, 8), S(press, '2026-06-01', 28, 10)];
  assert.deepEqual(prCheck({ ex: press, sets: [], candidate: S(press, NOW, 30, 8) }), {});
  assert.deepEqual(prCheck({ ex: press, sets: past, candidate: S(press, NOW, 32, 3) }), { weight: true });
  assert.deepEqual(prCheck({ ex: press, sets: past, candidate: S(press, NOW, 30, 9) }), { e1rm: true, reps: true });
  assert.deepEqual(prCheck({ ex: press, sets: past, candidate: S(press, NOW, 30, 8) }), {});
  assert.deepEqual(prCheck({ ex: press, sets: past, candidate: S(press, NOW, 60, 8, { set_type: 'warmup' }) }), {});
});

test('Bestleistungen je Belastungsart mit Datum', () => {
  const sets = [S(press, '2026-06-01', 30, 8), S(press, '2026-06-08', 30, 10), S(press, '2026-06-09', 35, 3), S(press, '2026-06-10', 90, 5, { equipment: 'barbell' })];
  const { records, repRecords } = personalRecords({ ex: press, sets });
  assert.equal(records.find(r => r.key === 'top').value, 35);
  assert.equal(records.find(r => r.key === 'e1rm').date, '2026-06-08');
  assert.deepEqual(repRecords.map(r => [r.weight, r.reps]), [[35, 3], [30, 10]]);
});

test('Trainingsverlauf: alte Sätze finden ihr Training, verwaiste bleiben sichtbar', () => {
  const sets = [S(press, '2026-06-01', 30, 8), S(press, '2026-06-02', 30, 8), S(crunch, '2026-06-03', null, 12, { workout_id: 'w2' })];
  const logs = [{ id: 'w1', date: '2026-06-01', session_id: 'x', duration_minutes: 40 }, { id: 'w2', date: '2026-06-03', session_id: null, duration_minutes: 10, title: 'Frei' }];
  const h = workoutHistory({ logs, sets, exMap: new Map([['p', press], ['c', crunch]]), sessionMap: new Map([['x', { title: 'Kraft, Brust', dup_mode: 'kraft' }]]) });
  assert.deepEqual(h.map(w => [w.key, w.setCount]), [['w2', 1], ['d:2026-06-02:x', 1], ['w1', 1]]);
  assert.equal(h[0].title, 'Frei');
  assert.equal(h[2].tonnage, 480);
});

test('Vorschläge und Einheitenbildung', () => {
  const sets = [...weekly(press, 3, d => S(press, d, 30, 8)), S(crunch, NOW, null, 10)];
  assert.deepEqual(suggestPins({ exercises: [crunch, press], sets, now: NOW }).map(e => e.id), ['p', 'c']);
  assert.equal(toSessions(sets.filter(s => s.exercise_id === 'p')).length, 3);
});
