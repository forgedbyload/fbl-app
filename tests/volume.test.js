import test from 'node:test';
import assert from 'node:assert/strict';
import { weeklyVolume, plannedVolume, volumeStatus, recovery, weekHistory, findings } from '../src/engine/volume.js';
import { exMap, params, log, TODAY, ago, now, at, sessions, history } from './fixtures.js';

test('direkte Sätze zählen voll, indirekte halb', () => {
  const v = weeklyVolume({ sets: log(TODAY, 'bench', 30, [10, 10, 10]), exMap, from: TODAY, to: TODAY, params });
  assert.deepEqual(v.chest, { direct: 3, indirect: 0, total: 3, sessions: 1 });
  assert.deepEqual(v.triceps, { direct: 0, indirect: 1.5, total: 1.5, sessions: 0 });
});
test('Aufwärmsätze, leere Sätze und fremde Tage zählen nicht, Drop-Sätze reduziert', () => {
  const sets = [
    ...log(TODAY, 'curl', 10, [10], { set_type: 'warmup' }), ...log(TODAY, 'curl', 10, [null]), ...log(ago(8), 'curl', 10, [10]),
    ...log(TODAY, 'curl', 10, [10], { set_type: 'drop' }), ...log(TODAY, 'curl', 10, [10], { set_type: 'work' }),
  ];
  assert.equal(weeklyVolume({ sets, exMap, from: ago(3), to: TODAY, params }).biceps.total, 1.5);
});
test('gelöschte Übungen und Mobilität stören die Auswertung nicht', () => {
  const v = weeklyVolume({ sets: [...log(TODAY, 'weg', 10, [10]), ...log(TODAY, 'catcow', null, [10])], exMap, from: TODAY, to: TODAY, params });
  assert.equal(Object.values(v).reduce((a, x) => a + x.total, 0), 0);
});
test('Planvolumen verträgt das alte Format mit reinen IDs', () => {
  assert.equal(plannedVolume({ sessions: [{ week: 'A', weekday: 'mo', dup_mode: 'hyper', exercise_ids: ['curl'] }], exMap, params }).biceps.direct, 3);
});
test('Volumenstatus', () => assert.deepEqual([0, 4, 10, 20].map(v => volumeStatus(v, [8, 14])), ['none', 'under', 'ok', 'over']));
test('Bereitschaft steigt mit der Zeit und hängt von der Dosis ab', () => {
  const day = log(ago(1), 'bench', 30, [10, 10, 10, 10, 10, 10]);
  const r = h => recovery({ sets: day, exMap, now: new Date(+at(ago(1), 17, 15) + h * 3600000), params }).chest.readiness;
  assert.ok(r(1) < 0.1 && r(12) < r(24) && r(24) <= 0.55 && r(60) === 1);
  assert.ok(recovery({ sets: log(ago(1), 'bench', 30, [10]), exMap, now, params }).chest.readiness > 0.9);
  assert.equal(recovery({ sets: [], exMap, now, params }).chest.lastAt, null);
});
test('Wochenverlauf ordnet Sätze der richtigen Kalenderwoche zu', () => {
  const h = weekHistory({ sets: [...log('2030-05-13', 'curl', 10, [10]), ...log('2030-05-12', 'curl', 10, [10, 10])], exMap, weeks: 3, now, params });
  assert.deepEqual(h.map(w => [w.start, w.volume.biceps.total]), [['2030-04-29', 0], ['2030-05-06', 2], ['2030-05-13', 1]]);
});
test('Befunde: Übervolumen, Plan-Konflikt, höchstens sechs, ohne Daten keine Vorwürfe', () => {
  const plan = [
    { id: 'x', week: 'A', weekday: 'mi', dup_mode: 'hyper', exercise_ids: [{ exercise_id: 'row', sets: 4 }] },
    { id: 'y', week: 'A', weekday: 'do', dup_mode: 'hyper', exercise_ids: [{ exercise_id: 'row1', sets: 4 }] },
  ];
  const f = findings({ sets: log(ago(1), 'curl', 10, Array(24).fill(10)), exMap, sessions: plan, now, params });
  assert.ok(f.some(x => x.code === 'excessive' && x.group === 'biceps'));
  assert.ok(f.some(x => x.code === 'plan_recovery' && x.group === 'back'));
  assert.ok(f.length <= 6 && f.every(x => x.text.length > 10));
  assert.deepEqual(findings({ sets: [], exMap, sessions: [], now, params }), []);
  assert.ok(findings({ sets: history, exMap, sessions, now, params }).filter(x => x.code === 'neglected').length <= 3);
});
