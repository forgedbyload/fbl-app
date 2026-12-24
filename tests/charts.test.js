import test from 'node:test';
import assert from 'node:assert/strict';
import { columnSvg, lineGeometry, lineSvg, niceTicks, rangeBars, smoothPath, sparkline, timeTicks } from '../src/ui/charts.js';
import { fillShare, muscleMap } from '../src/ui/musclemap.js';
import { GROUP_KEYS } from '../src/engine/taxonomy.js';

const pts = [['2026-01-10', 30], ['2026-01-20', 32], ['2026-04-10', 31]].map(([date, value]) => ({ date, value, mode: 'kraft', isPR: value === 32 }));

test('Achsenwerte umschliessen die Daten mit runden Schritten', () => {
  assert.deepEqual(niceTicks(0, 20, 4), [0, 5, 10, 15, 20]);
  for (const [a, b] of [[33.2, 45.6], [5, 5], [0, 0], [1032, 3336], [0.1, 0.4]]) {
    const t = niceTicks(a, b);
    assert.ok(t[0] <= a && t.at(-1) >= b && t.length >= 2 && t.length <= 7, `${a}-${b}: ${t}`);
  }
});

test('Ganzzahlige Achse für Wiederholungen', () => {
  for (const [a, b] of [[12, 12], [8, 10], [5, 40]]) assert.ok(niceTicks(a, b, 4, true).every(Number.isInteger));
});

test('Zeitachse ist massstäblich: Abstände entsprechen Tagen', () => {
  const g = lineGeometry({ points: pts, width: 360 }), [a, b, c] = g.pos.map(p => p.x);
  assert.ok(Math.abs((b - a) / (c - b) - 10 / 80) < 1e-9);
  assert.ok(a >= g.L && c <= 360 - g.R);
});

test('Glatte Kurve trifft alle Punkte und schwingt nie über benachbarte Werte hinaus', () => {
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let run = 0; run < 200; run++) {
    let x = 0; const p = Array.from({ length: 12 }, () => ({ x: x += 1 + rnd() * 40, y: rnd() < .2 ? 50 : rnd() * 100 }));
    const segs = smoothPath(p).split('C').slice(1).map(s => s.split(' ').map(Number));
    assert.equal(segs.length, 11);
    segs.forEach(([, y1, , y2, ex, ey], i) => {
      const lo = Math.min(p[i].y, p[i + 1].y) - .11, hi = Math.max(p[i].y, p[i + 1].y) + .11;
      assert.ok(Math.abs(ex - p[i + 1].x) < .06 && Math.abs(ey - p[i + 1].y) < .06);
      for (let t = 0; t <= 1; t += .1) { const u = 1 - t, y = u ** 3 * p[i].y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * ey; assert.ok(y >= lo && y <= hi); }
    });
  }
  assert.equal(smoothPath([{ x: 1, y: 1 }]), '');
  assert.doesNotMatch(smoothPath([{ x: 1, y: 1 }, { x: 1, y: 5 }, { x: 3, y: 2 }]), /NaN|Infinity/);
});

test('Zeitbeschriftung bleibt lesbar, auch über Jahre', () => {
  assert.ok(timeTicks('2020-01-01', '2026-12-31').length <= 7);
  assert.equal(timeTicks('2026-01-03', '2026-01-20').length, 2);
  assert.equal(timeTicks('2026-01-03', '2026-01-03').length, 1);
});

test('Diagramme erzeugen bei jeder Breite gültige Koordinaten', () => {
  for (const width of [340, 380, 640]) {
    for (const points of [pts, pts.slice(0, 1)]) assert.doesNotMatch(String(lineSvg({ points, width })), /NaN|Infinity|undefined/);
    assert.doesNotMatch(String(columnSvg({ width, target: [4, 8], weeks: [{ start: '2026-01-05', value: 0 }, { start: '2026-01-12', value: 0.3 }, { start: '2026-01-19', value: 12 }] })), /NaN|Infinity|undefined/);
  }
  assert.equal(String(sparkline([1])), '');
  assert.doesNotMatch(String(sparkline([5, 5, 5])), /NaN/);
});

test('Bezeichnungen werden maskiert', () => {
  const s = String(rangeBars([{ key: 'x', label: '<b>', direct: 3, indirect: 1, target: [2, 6], status: 'ok' }]));
  assert.ok(!s.includes('<b>') && s.includes('&lt;b&gt;'));
});

test('Körperkarte zeigt alle Gruppen und füllt nach Zielanteil', () => {
  assert.equal(fillShare(4, [8, 14]), 0.5);
  assert.equal(fillShare(20, [8, 14]), 1);
  const s = String(muscleMap(Object.fromEntries(GROUP_KEYS.map(k => [k, { total: k === 'chest' ? 8 : 0, target: [8, 14] }]))));
  for (const k of GROUP_KEYS) assert.ok(s.includes(`data-key="${k}"`), k);
  assert.equal(s.match(/muscle l4/g).length, 1);
});
