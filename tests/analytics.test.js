import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeExercise, e1rm, ewma, personalRecords, prCheck, suggestPins, theilSen, toSessions, verdict, workoutHistory } from '../src/engine/analytics.js';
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

test('Theil–Sen ignoriert einen Ausreisser, EWMA startet beim ersten Wert', () => {
  const pts = Array.from({ length: 9 }, (_, x) => ({ x, y: x }));
  pts[4].y = 100;
  assert.equal(theilSen(pts), 1);
  assert.deepEqual(ewma([10, 20], 0.5), [10, 15]);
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

test('Tonnage zählt beide Hanteln, Aufwärmsätze zählen nirgends', () => {
  const sets = [S(press, '2026-06-01', 10, 10, { set_type: 'warmup' }), S(press, '2026-06-01', 30, 10)];
  const a = analyzeExercise({ ex: press, sets, now: NOW, metric: 'volume' });
  assert.equal(a.points[0].value, 600);
});

test('steigende Leistung: Rate, Bestwerte und kein Stillstand', () => {
  const sets = weekly(press, 10, (d, i) => S(press, d, 30 + i, 8));
  const a = analyzeExercise({ ex: press, sets, now: NOW });
  assert.equal(a.metric, 'e1rm');
  assert.ok(Math.abs(a.rate.perMonth - (38 / 30) * 30 / 7) < 1e-6);
  assert.equal(a.points.filter(p => p.isPR).length, 9); // die erste Einheit ist Ausgangslage
  assert.equal(a.stagnation.active, false);
  assert.match(a.summary, /Verbesserung/);
});

test('Stillstand und normale Schwankung werden so benannt', () => {
  const sets = weekly(press, 10, (d, i) => S(press, d, 30, i === 2 ? 9 : 8));
  const a = analyzeExercise({ ex: press, sets, now: NOW });
  assert.equal(a.stagnation.active, true);
  assert.match(a.summary, /stabil/);
  assert.match(a.summary, /kein neuer Bestwert/);
});

test('zu wenig Daten: keine Rate, ehrliche Aussage; leere Übung stürzt nicht ab', () => {
  const a = analyzeExercise({ ex: press, sets: [S(press, NOW, 30, 8)], now: NOW });
  assert.equal(a.rate, null);
  assert.equal(a.change, null);
  assert.match(a.summary, /Erst 1 Einheit/);
  const b = analyzeExercise({ ex: press, sets: [], now: NOW });
  assert.equal(b.latest, null);
  assert.match(b.summary, /Noch keine/);
});

test('Zeitraum: Vergleich mit gleich langer Vorperiode', () => {
  const sets = weekly(press, 12, (d, i) => S(press, d, i < 6 ? 30 : 33, 8));
  const a = analyzeExercise({ ex: press, sets, now: NOW, periodDays: 42 });
  assert.equal(a.points.length, 6);
  assert.ok(Math.abs(a.change.pct - 10) < 1e-6);
  assert.ok(a.consistency > 0.8 && a.consistency <= 1);
});

test('Körpergewicht: Gewicht 0 oder null ist gültig, keine 1RM-Metrik', () => {
  const sets = [S(crunch, '2026-06-01', null, 12), S(crunch, '2026-06-08', 0, 15)];
  const a = analyzeExercise({ ex: crunch, sets, now: NOW });
  assert.equal(a.metric, 'best_reps');
  assert.deepEqual(a.points.map(p => p.value), [12, 15]);
  assert.ok(!a.metrics.some(x => ['e1rm', 'volume'].includes(x.key)));
});

test('Unterstützt: weniger Hilfe ist besser', () => {
  const sets = [S(dip, '2026-06-01', 20, 8), S(dip, '2026-06-08', 15, 8), S(dip, '2026-06-15', 18, 8)];
  const a = analyzeExercise({ ex: dip, sets, now: NOW });
  assert.equal(a.metric, 'assist');
  assert.equal(a.record, 15);
  assert.deepEqual(a.points.map(p => p.isPR), [false, true, false]);
  assert.equal(verdict('assist', -10, 3), 'up');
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
