import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/core/workout.js';
import { PARAMS } from '../src/engine/params.js';
import { resolveMeta } from '../src/engine/taxonomy.js';
import { groupWorkouts, lastSets } from '../src/engine/history.js';
import { createStore } from '../src/core/store.js';
import { memoryDb } from '../src/core/idb.js';

const ex = (id, name) => { const e = { id, name, dup_modes: ['hyper'] }; e.m = resolveMeta(e); return e; };
const A = ex('a', 'DB Bench Press'), B = ex('b', 'DB Bicep Curl'), C = ex('c', 'DB Lateral Raise');
const exMap = new Map([A, B, C].map(e => [e.id, e]));
const old = (id, n, w, r, o = {}) => ({ id: id + n, exercise_id: id, session_id: 's', session_date: '2026-01-05', set_number: n, weight_kg: w, reps: r, equipment: null, created_at: `2026-01-05T10:0${n}:00Z`, ...o });
const ctx = sets => ({ mode: 'hyper', sets, params: PARAMS, exMap });
const draft = (sets = []) => W.createDraft({ mode: 'hyper', week: 'A', items: [W.makeItem(A, { sets: 2, superset_group: 'A' }, ctx(sets)), W.makeItem(B, { sets: 3, superset_group: 'A' }, ctx(sets)), W.makeItem(C, { sets: 2 }, ctx(sets))] });
const ids = d => W.sequence(d).map(x => x.it.exercise_id + (x.k + 1)).join(' ');

test('Vorbelegung satzweise aus der letzten Einheit, null-Gerät gilt als Standardgerät', () => {
  const it = W.makeItem(A, { sets: 4 }, ctx([old('a', 1, 38, 2), old('a', 2, 36, 8), old('a', 1, 30, 5, { id: 'x', session_date: '2025-12-01' })]));
  assert.deepEqual(it.sets.map(s => [s.weight, s.reps]), [[38, 2], [36, 8], [36, 8], [36, 8]]);
  assert.equal(it.load, 'dumbbell_2x'); assert.equal(it.sets[2].prev, null);
});
test('Reihenfolge: Supersatz abwechselnd, ungleiche Satzzahl, Drop-Satz direkt danach', () => {
  const d = draft(); assert.equal(ids(d), 'a1 b1 a2 b2 b3 c1 c2');
  W.addSet(d.items[2], 'drop'); assert.equal(ids(d), 'a1 b1 a2 b2 b3 c1 c2 c3');
  assert.equal(W.sequence(d).at(-2).last, false);
});
test('Pause nur am Ende der Runde und nie nach dem letzten Satz', () => {
  const d = draft(); const [a, b, c] = d.items;
  a.sets[0].done = true; assert.equal(W.restAfter(d, a.sets[0].id, PARAMS), 0);
  b.sets[0].done = true; assert.equal(W.restAfter(d, b.sets[0].id, PARAMS), 90);
  d.rest = 75; assert.equal(W.restAfter(d, b.sets[0].id, PARAMS), 75);
  d.items.forEach(i => i.sets.forEach(s => { s.done = true; })); assert.equal(W.restAfter(d, c.sets[1].id, PARAMS), 0);
});
test('Werte werden nur auf offene, unveränderte Folgesätze übertragen', () => {
  const it = draft().items[1]; it.sets.forEach(s => { s.weight = 15; }); it.sets[2].weight = 12;
  W.setValue(it, it.sets[0], 'weight', 17); assert.deepEqual(it.sets.map(s => s.weight), [17, 17, 12]);
});
test('Aufwärmsätze: aus dem Hantelregal, getrennt nummeriert, nie schwerer als der Arbeitssatz', () => {
  const d = draft(); const it = d.items[0]; it.sets.forEach(s => { s.weight = 36; });
  const w = W.warmupSets(it, [6, 10, 12, 18, 24, 28.5, 33, 36]); assert.deepEqual(w.map(s => s.weight), [18, 24, 28.5]);
  it.sets.unshift(...w); assert.equal(W.toRow(d, it, it.sets[3]).set_number, 1); assert.equal(W.toRow(d, it, it.sets[3]).total_sets_in_session, 2);
  assert.equal(W.toRow(d, it, it.sets[1]).set_type, 'warmup'); assert.deepEqual(W.warmupSets({ sets: [{ type: 'work', weight: null }] }, [6]), []);
});
test('Supersatz-Gruppen werden bereinigt', () => {
  const r = W.normalizeGroups([{ superset_group: 'A' }, { superset_group: null }, { superset_group: 'A' }, { superset_group: 'C' }, { superset_group: 'C' }]);
  assert.deepEqual(r.map(x => x.superset_group), [null, null, null, 'A', 'A']);
  assert.deepEqual(W.normalizeGroups([{ group: 'B' }, { group: 'B' }]).map(x => x.group), ['A', 'A']);
});
test('Abschluss: Teiltraining, Übersprungene, Dauer endet beim letzten Satz', () => {
  const d = draft(); d.startedAt = '2026-01-05T10:00:00Z';
  d.items[0].sets[0].done = true; d.items[0].sets[0].at = '2026-01-05T10:30:00Z';
  const l = W.toLog(d, new Date('2026-01-05T14:00:00Z'));
  assert.equal(l.duration_minutes, 31); assert.deepEqual(l.exercises_skipped, ['b', 'c']); assert.equal(l.id, d.id);
});
test('unterbrochenes Training wird nach Neustart vollständig wiederhergestellt', async () => {
  const db = memoryDb(), remote = { available: () => false };
  const st = await createStore({ db, remote, autoSync: false }).init(); const d = draft();
  const s = d.items[0].sets[0]; Object.assign(s, { done: true, weight: 30, reps: 9, at: new Date().toISOString() });
  await Promise.all([st.put('set_log', W.toRow(d, d.items[0], s)), st.kv.set('active', d)]);
  const again = await createStore({ db, remote, autoSync: false }).init();
  assert.deepEqual(await again.kv.get('active'), d); assert.equal(again.get('set_log')[0].id, s.id); assert.equal(W.nextSet(await again.kv.get('active')).it.exercise_id, 'b');
});
test('Altbestand: Sätze ohne workout_id finden ihr Training; Mehrdeutiges bleibt getrennt', () => {
  const logs = [{ id: 'L1', date: '2026-01-05', session_id: 's' }, { id: 'L2', date: '2026-01-06', session_id: 'x' }, { id: 'L3', date: '2026-01-06', session_id: 'x' }];
  const g = groupWorkouts([old('a', 1, 30, 5), old('b', 1, 10, 9, { session_date: '2026-01-06', session_id: 'x' }), old('b', 2, 10, 9, { workout_id: 'neu', session_date: '2026-01-07' })], logs);
  assert.equal(g.find(w => w.key === 'L1').sets.length, 1); assert.equal(g.find(w => w.key === 'd:2026-01-06:x').sets.length, 1); assert.equal(g[0].key, 'neu');
  assert.equal(lastSets([old('a', 1, 30, 5, { set_type: 'warmup' })], 'a').length, 0);
});
test('Planwoche wechselt wie bisher nach sechs Trainings', () => {
  assert.deepEqual([0, 5, 6, 11, 12, 48].map(n => W.currentWeek(n)), ['A', 'A', 'B', 'B', 'A', 'A']); assert.equal(W.currentWeek(0, { shift: 6 }), 'B');
});
test('nach dem Wechsel der A/B-Woche gelten frühere Wochentage nicht als verpasst', async () => {
  const { weekSince } = await import('../src/core/workout.js'), { missedSessions } = await import('../src/engine/planner.js');
  const logs = ['01', '02', '03', '04', '05', '08'].map(d => ({ date: `2030-05-${d}`, created_at: d })); // 6. Training am Mittwoch, 8. Mai
  assert.equal(weekSince(logs), '2030-05-08'); assert.equal(weekSince([...logs, { date: '2030-05-09' }]), '2030-05-08'); assert.equal(weekSince(logs.slice(0, 3)), null);
  const sessions = ['mo', 'mi', 'do'].map(weekday => ({ id: weekday, week: 'B', weekday, dup_mode: 'hyper', exercise_ids: [{ exercise_id: 'x', sets: 1 }] }));
  const q = o => missedSessions({ sessions, week: 'B', date: '2030-05-10', ...o }).map(s => s.id);
  assert.deepEqual(q(), ['mo', 'mi', 'do']); assert.deepEqual(q({ since: '2030-05-08' }), ['do']);
});
