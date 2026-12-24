import test from 'node:test';
import assert from 'node:assert/strict';
import { columnSvg, lineGeometry, lineSvg, niceTicks, rangeBars, sparkline, timeTicks } from '../src/ui/charts.js';
import { fillShare, muscleMap } from '../src/ui/musclemap.js';
import { GROUP_KEYS } from '../src/engine/taxonomy.js';

const pts = [['2026-01-10', 30], ['2026-01-20', 32], ['2026-04-10', 31]].map(([date, value]) => ({ date, value, trend: value, mode: 'kraft', isPR: value === 32 }));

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
