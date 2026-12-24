import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate, learnTiming } from '../src/engine/duration.js';
import { exMap, params, log, ago, at } from './fixtures.js';

const item = (exercise_id, sets, g = null) => ({ exercise_id, sets, reps: [8, 12], rest: 90, superset_group: g });
const est = (items, timing) => estimate({ items, exMap, params, timing }).seconds;
/** Acht Curls im festen Abstand (Sekunden). */
const spaced = (d, gap) => log(ago(d), 'curl', 10, Array(8).fill(10)).map((s, i) => ({ ...s, created_at: new Date(+at(ago(d), 10) + i * gap * 1000).toISOString() }));

test('leere Einheit dauert nichts, Summe stimmt mit Einzelwerten überein', () => {
  assert.equal(est([]), 0);
  const e = estimate({ items: [item('bench', 3), item('row', 3)], exMap, params });
  const parts = e.perItem.reduce((a, p) => a + p.seconds, 0);
  assert.ok(Math.abs(e.seconds - (parts + params.duration.generalWarmup + params.duration.transition - 90)) <= 2, 'letzte Pause entfällt');
});
test('Supersätze sparen Zeit, einseitige Übungen brauchen mehr', () => {
  assert.ok(est([item('curl', 3, 'A'), item('ext', 3, 'A')]) < est([item('curl', 3), item('ext', 3)]) - 120);
  assert.ok(est([item('kick', 3)]) > est([item('ext', 3)]));
});
test('Sätze ohne Partner im Supersatz erhalten volle Pause', () => {
  assert.ok(est([item('curl', 5, 'A'), item('ext', 3, 'A')]) - est([item('curl', 3, 'A'), item('ext', 3, 'A')]) >= 180);
});
test('Sammel-Einträge und lange Unterbrüche werden ignoriert', () => {
  assert.deepEqual(learnTiming({ sets: [...spaced(2, 3), ...spaced(4, 900)], exMap, params }), { perSet: new Map(), factor: 1, samples: 0 });
});
test('langsames Tempo wird gelernt, begrenzt und in die Schätzung übernommen', () => {
  const t = learnTiming({ sets: [2, 4, 6].flatMap(d => spaced(d, 200)), exMap, params });
  assert.ok(t.samples === 21 && t.factor > 1.2 && t.factor <= 1.6 && t.perSet.get('curl') > t.factor);
  assert.ok(est([item('curl', 3)], t) > est([item('curl', 3)]));
});
test('ohne Zeitstempel dient die Trainingsdauer', () => {
  const D = [2, 4, 6, 8, 10];
  const sets = D.flatMap(d => [...log(ago(d), 'curl', 10, [10, 10, 10]), ...log(ago(d), 'ext', 10, [10, 10, 10])]).map(s => ({ ...s, created_at: null }));
  const t = learnTiming({ sets, workouts: D.map(d => ({ date: ago(d), duration_minutes: 30 })), exMap, params });
  assert.ok(t.samples === 5 && t.factor > 1);
});
