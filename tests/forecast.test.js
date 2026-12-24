import test from 'node:test';
import assert from 'node:assert/strict';
import { forecast, goalStep, reachedOn, suggestGoal } from '../src/engine/forecast.js';
import { params, ago, TODAY } from './fixtures.js';

const series = (n, fn, step = 7) => Array.from({ length: n }, (_, i) => ({ date: ago((n - 1 - i) * step), value: fn(i) }));
const run = (points, now = TODAY) => forecast({ points, now, params });

test('Voraussetzungen: genug Einheiten, genug Zeitraum, nicht veraltet', () => {
  assert.deepEqual(run(series(4, () => 40)), { ok: false, reason: 'few', need: 2 });
  assert.equal(run(series(8, () => 40, 2)).reason, 'short');
  assert.equal(run(series(8, () => 40).map(p => ({ ...p, date: ago(60 + 7 * (7 - series(8, () => 0).findIndex(q => q.date === p.date))) }))).reason, 'old');
  assert.equal(run([]).ok, false);
});
test('Band: geordnet, wächst mit der Zeit, Zuwachs flacht ab', () => {
  const f = run(series(16, i => 40 * 1.006 ** i)), a = f.at(4), b = f.at(13), c = f.at(26);
  for (const q of [a, b, c]) assert.ok(q.low < q.mid && q.mid < q.high);
  assert.ok(c.high / c.low > a.high / a.low); assert.ok(b.mid > a.mid && c.mid > b.mid);
  assert.ok((c.mid - b.mid) / 13 < (b.mid - f.level) / 13);
});
test('Eigener Trend zählt mehr, je mehr Daten es gibt; ein Ausreisser kippt nichts', () => {
  const up = i => 40 * Math.exp(0.012 * i);
  assert.ok(run(series(20, up)).rate > run(series(7, up)).rate);
  assert.ok(run(series(20, up)).rate < 1.2);
  const base = run(series(14, () => 40)), odd = run(series(14, i => (i === 13 ? 55 : 40)));
  assert.ok(Math.abs(odd.level - base.level) < 0.01);
});
test('Ziel: Termin und Chance passen zusammen', () => {
  const f = run(series(16, i => 40 * 1.006 ** i)), goal = f.at(20).mid;
  assert.ok(Math.abs(f.weeksTo(goal) - 20) < 0.01); assert.ok(Math.abs(f.chance(goal, 20) - 0.5) < 0.001);
  assert.ok(Math.abs(f.chance(f.at(20).high, 20) - 0.1) < 0.002);
  assert.ok(f.chance(goal * 1.1, 20) < f.chance(goal, 20)); assert.equal(f.weeksTo(f.level * 0.9), 0);
  assert.equal(f.weeksTo(400), null); assert.equal(run(series(20, i => 60 * 0.98 ** i)).weeksTo(70), null);
});
test('Vorschlag liegt über dem Bestwert, Erreichen zählt erst ab dem Setzen', () => {
  const f = run(series(16, i => 40 * 1.006 ** i));
  assert.ok(suggestGoal({ fc: f, record: 60, metric: 'e1rm' }) === 61); assert.equal(suggestGoal({ fc: { ok: false }, record: 47, metric: 'hold' }), 50); assert.equal(goalStep('hold'), 5);
  const pts = [{ date: ago(20), value: 52 }, { date: ago(3), value: 51 }];
  assert.equal(reachedOn({ value: 50, at: ago(10) }, pts), ago(3)); assert.equal(reachedOn({ value: 52, at: ago(10) }, pts), null);
});
