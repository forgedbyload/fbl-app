import test from 'node:test';
import assert from 'node:assert/strict';
import { recommend, rackFor } from '../src/engine/progression.js';
import { mergeParams } from '../src/engine/params.js';
import { exMap, params, log, ago, now, mk } from './fixtures.js';

const rack = { dumbbell: [6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36], kettlebell: [20] };
const rec = (id, sets, over = {}) => recommend({ ex: exMap.get(id), sets, mode: 'hyper', params, rack, now, ...over });
const days = (id, rows) => rows.flatMap(([d, w, reps, x]) => log(ago(d), id, w, reps, x));

test('ohne Daten: Start ohne erfundenes Gewicht', () => {
  const r = rec('bench', []);
  assert.equal(r.action, 'start');
  assert.equal(r.weight, null);
  assert.ok(r.reason);
});
test('eine erfolgreiche Einheit reicht nicht für mehr Gewicht, zwei schon', () => {
  assert.equal(rec('bench', days('bench', [[3, 30, [12, 12, 12]]])).code, 'confirm');
  const r = rec('bench', days('bench', [[3, 30, [12, 12, 12]], [7, 30, [12, 12, 12]]]));
  assert.deepEqual([r.action, r.weight, r.reps, r.bigJump], ['increase', 32, 8, false]);
});
test('RIR 0 verhindert die Steigerung', () => {
  assert.equal(rec('bench', days('bench', [[3, 30, [12, 12, 12], { rir: 0 }], [7, 30, [12, 12, 12]]])).code, 'rir_low');
});
test('unter dem Wiederholungsziel: Gewicht halten, eine Wiederholung mehr', () => {
  const r = rec('bench', days('bench', [[3, 30, [10, 9, 9]]]));
  assert.deepEqual([r.action, r.weight, r.reps], ['reps', 30, 10]);
});
test('grosser Hantelsprung verlangt zuerst mehr Wiederholungen', () => {
  assert.equal(rec('lat', days('lat', [[3, 8, [12, 12, 12]], [7, 8, [12, 12, 12]]])).code, 'jump_first_reps');
  const r = rec('lat', days('lat', [[3, 8, [14, 14, 14]], [7, 8, [12, 12, 12]]]));
  assert.ok(r.bigJump && r.weight === 10);
});
test('einmal schwächer ist Schwankung, wiederholt wird reduziert', () => {
  assert.equal(rec('bench', days('bench', [[3, 30, [7, 7, 7]], [7, 30, [9, 9, 8]]])).code, 'hold_low');
  const r = rec('bench', days('bench', [[3, 30, [7, 7, 7]], [7, 30, [7, 7, 7]]]));
  assert.deepEqual([r.action, r.weight], ['reduce', 28]);
});
test('einzige Kettlebell: Wiederholungen statt Gewicht', () => {
  assert.equal(rec('goblet', days('goblet', [[3, 20, [12, 12]], [7, 20, [12, 12]]])).code, 'rack_max');
});
test('Gerätewechsel wird nicht vermischt', () => {
  const r = rec('hammer', days('hammer', [[3, 14, [10, 10, 10]], [7, 20, [15, 15, 15], { equipment: 'kettlebell_1x' }]]));
  assert.deepEqual([r.weight, r.load], [14, 'dumbbell_2x']);
});
test('lange Pause: leichter einsteigen, längere Pause stärker', () => {
  const a = rec('bench', days('bench', [[35, 30, [10, 10, 10]]])), b = rec('bench', days('bench', [[120, 30, [10, 10, 10]]]));
  assert.equal(a.code, 'layoff');
  assert.ok(a.weight < 30 && b.weight < a.weight);
});
test('anderer Modus: Umrechnung statt Kopie', () => {
  const r = rec('bench', days('bench', [[3, 36, [5, 5, 5], { dup_mode: 'kraft' }]]));
  assert.equal(r.code, 'from_e1rm');
  assert.ok(r.weight < 32 && r.weight >= 24);
});
test('Stillstand: häufiges Training führt zu Entlastung, seltenes zum Hinweis auf die Häufigkeit', () => {
  const same = gap => days('bench', Array.from({ length: 12 }, (_, i) => i + 1).map(i => [i * gap, 30, [10, 10, 10]]));
  const a = rec('bench', same(3)), b = rec('bench', same(14));
  assert.ok(a.stagnation && a.code === 'stagnation' && a.weight < 30);
  assert.ok(b.stagnation && b.code === 'stagnation_frequency' && b.weight === 30);
});
test('Stillstand braucht drei Wochen; eine Wiederholung mehr ist Fortschritt', () => {
  const kurz = days('bench', [1, 2, 3, 4, 5, 6, 7].map(i => [i * 2, 30, [10, 10, 10]]));
  assert.equal(rec('bench', kurz).stagnation, false);
  const plus = days('bench', Array.from({ length: 12 }, (_, i) => [2 + i * 3, 30, i < 4 ? [10, 10, 10] : [9, 9, 9]]));
  assert.equal(rec('bench', plus).stagnation, false);
});
test('Volumenmodus: Fortschritt über 12 Wiederholungen wird erkannt', () => {
  const sets = [18, 17, 17, 16, 16, 15, 14, 14, 13, 13].flatMap((r, i) => log(ago(3 + i * 5), 'curl', 10, [r, r, r], { dup_mode: 'vol' }));
  const r = recommend({ ex: exMap.get('curl'), sets, mode: 'vol', params, rack: null, now });
  assert.equal(r.code, 'add_reps'); assert.equal(r.weight, 10);
});
test('Übungswechsel ist keine Trainingspause', () => {
  const a = { ex: exMap.get('bench'), sets: log(ago(35), 'bench', 24, [10, 10, 10]), mode: 'hyper', params, rack: null, now };
  assert.equal(recommend(a).code, 'layoff');
  assert.equal(recommend({ ...a, muscleGap: 4 }).code, 'rotation_return');
  assert.equal(recommend({ ...a, muscleGap: 4 }).weight, 24);
  assert.equal(recommend({ ...a, muscleGap: 30 }).code, 'layoff');
});
test('wechselnde Gewichte in einer Einheit: häufigstes Gewicht zählt', () => {
  assert.equal(rec('bench', [...log(ago(3), 'bench', 28, [12]), ...log(ago(3), 'bench', 30, [10, 9])]).weight, 30);
});
test('Schemata: nur Wiederholungen bzw. nur Gewicht', () => {
  const done = days('bench', [[3, 30, [12, 12, 12]], [7, 30, [12, 12, 12]]]);
  assert.notEqual(rec('bench', done, { params: mergeParams({ progression: { scheme: 'reps' } }) }).action, 'increase');
  const low = days('bench', [[3, 30, [8, 8, 8]], [7, 30, [8, 8, 8]]]);
  assert.equal(rec('bench', low, { params: mergeParams({ progression: { scheme: 'load' } }) }).weight, 32);
});
test('Körpergewicht, Zeit und unterstützte Übungen', () => {
  assert.equal(rec('crunch', days('crunch', [[3, null, [9, 9]]])).reps, 10);
  assert.equal(rec('crunch', days('crunch', [[3, 0, [12, 12]], [7, null, [12, 12]]])).code, 'bw_harder');
  assert.equal(rec('plank', log(ago(3), 'plank', null, [null], { duration_seconds: 40 })).seconds, 45);
  const dip = mk('dip', 'Dips unterstützt', { meta: { tracking: 'assisted', primary: ['triceps'], load: 'barbell' } });
  const r = recommend({ ex: dip, sets: days('dip', [[3, 20, [12, 12]], [7, 20, [12, 12]]]), mode: 'hyper', params, now });
  assert.ok(r.action === 'increase' && r.weight < 20);
});
test('Aufwärmsätze beeinflussen nichts; Rack als Liste oder Objekt', () => {
  assert.equal(rec('bench', [...log(ago(3), 'bench', 14, [15, 15, 15], { set_type: 'warmup' }), ...log(ago(3), 'bench', 30, [9, 9])]).weight, 30);
  assert.deepEqual(rackFor([1, 2], 'barbell'), [1, 2]);
  assert.equal(rackFor(undefined, 'barbell'), null);
});
test('leichteres Gewicht: bereits erreichte Wiederholungen werden nicht unterboten', () => {
  const sets = [...days('bench', [[3, 34, [2, 4], { dup_mode: 'kraft' }]]), ...days('bench', [[3, 32, [8], { dup_mode: 'kraft' }]])];
  const r = rec('bench', sets, { mode: 'kraft' });
  assert.equal(r.code, 'reduce_low');
  assert.deepEqual([r.weight, r.reps], [32, 6]);
});

test('Körpergewicht: nie weniger als zuletzt, nach langer Pause mit Begründung leichter', () => {
  const ex = { id: 'pu', name: 'X', m: { ...exMap.get('bench').m, tracking: 'bodyweight', load: 'bodyweight' } };
  const s = d => [17, 16, 16].map((reps, i) => ({ id: `${d}${i}`, exercise_id: 'pu', session_date: ago(d), reps, weight_kg: null, dup_mode: 'hyper', created_at: `${ago(d)}T10:0${i}:00Z` }));
  const go = (sets, mode = 'hyper') => recommend({ ex, sets, mode, params, rack, now });
  assert.equal(go(s(3)).reps, 17); assert.equal(go(s(3), 'kraft').reps, 17);
  assert.ok(go([...s(3), ...s(7)]).reps >= 16);
  const late = go(s(200)); assert.equal(late.code, 'layoff_reps'); assert.ok(late.reps < 16 && late.reps >= 10); assert.match(late.reason, /200 Tage/);
});
test('Haltezeit nach langer Pause sinkt', () => {
  const ex = { id: 'pl', name: 'X', m: { ...exMap.get('bench').m, tracking: 'time' } }, sets = [{ id: '1', exercise_id: 'pl', session_date: ago(365), duration_seconds: 180, created_at: `${ago(365)}T10:00:00Z` }];
  assert.ok(recommend({ ex, sets, params, rack, now }).seconds < 160);
});

test('Nach langer Pause gilt der Wiedereinstieg in jedem Modus; Übungswechsel allein setzt nichts zurück', () => {
  const ex = exMap.get('bench'), rack = [20, 22, 24, 26, 28, 30, 33, 36, 38], base = { ex, params, rack, now };
  const old = [...log(ago(40), 'bench', 38, [5, 5, 5], { dup_mode: 'kraft' }), ...log(ago(42), 'bench', 33, [9, 9, 9])], back = log(ago(2), 'bench', 28, [8, 8, 8]);
  const r = recommend({ ...base, sets: [...old, ...back], mode: 'kraft', resumed: ago(2) });
  assert.ok(r.weight < 38 && r.weight > 28, `weniger als vor der Pause, aber kein Absturz: ${r.weight}`);
  const long = [...log(ago(200), 'bench', 38, [5, 5, 5], { dup_mode: 'kraft' }), ...log(ago(202), 'bench', 33, [9, 9, 9]), ...back];
  assert.ok(recommend({ ...base, sets: long, mode: 'kraft', resumed: ago(2) }).weight <= 30, 'nach sehr langer Pause zählt nur der Wiedereinstieg');
  // Muskel durchgehend trainiert (resumed: null): die eigene Lücke der Übung löscht den Verlauf nicht
  assert.ok(recommend({ ...base, sets: [...old, ...back], mode: 'kraft', resumed: null }).weight >= r.weight);
});
test('Unterstützte Übung: Pause und Verfehlen führen zu mehr Hilfe, ohne Hilfe bleibt ohne Hilfe', () => {
  const ex = mk('dip', 'Assisted Dip', { meta: { primary: ['chest'], secondary: [], load: 'bodyweight', tracking: 'assisted' } }), run = sets => recommend({ ex, sets, params, now, mode: 'hyper', rack: null });
  assert.ok(run(log(ago(60), 'dip', 30, [8, 8, 8])).weight > 30);
  assert.ok(run([...log(ago(6), 'dip', 30, [2, 2, 2]), ...log(ago(3), 'dip', 30, [2, 2, 2])]).weight > 30);
  assert.ok(!(run([...log(ago(9), 'dip', 2, [12, 12]), ...log(ago(3), 'dip', null, [8, 8])]).weight > 0));
});
test('Grosser Sprung: nie ein Gewicht über dem geschätzten Maximum', () => {
  const ex = exMap.get('bench'), sets = [...log(ago(7), 'bench', 16, [14, 14, 14]), ...log(ago(3), 'bench', 16, [14, 14, 14])];
  assert.equal(recommend({ ex, sets, params, now, mode: 'hyper', rack: [16, 24] }).weight, 16);
});

test('Unterstützte Übung: jeder Modus behält seine eigene Hilfe', () => {
  const ex = mk('dip', 'Assisted Dip', { meta: { primary: ['chest'], secondary: ['triceps'], load: 'bodyweight', tracking: 'assisted' }, movement_patterns: ['vertical_push'] });
  const sets = [9, 6].flatMap(d => log(ago(d), 'dip', 12, [5, 5], { dup_mode: 'kraft' })).concat(log(ago(3), 'dip', 26, [10, 10]));
  assert.equal(recommend({ ex, sets, params, now, mode: 'kraft', rack: null }).weight, 12);
  assert.equal(recommend({ ex, sets, params, now, mode: 'hyper', rack: null }).weight, 26);
});
