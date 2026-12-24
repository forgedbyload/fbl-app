import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { progressCurves, ringData, stimulus } from '../src/engine/curves.js';
import { addZones, closeGaps, emphasis, gapSize, zonesFrom, zonesOf, zoneVolume } from '../src/engine/zones.js';
import { resolveMeta } from '../src/engine/taxonomy.js';
import { weekHistory } from '../src/engine/volume.js';
import { loadLibrary, setLoader, toExercise } from '../src/core/library.js';
import { ago, exercises, exMap, log, mk, now, params, sessions, TODAY } from './fixtures.js';

const main = (ex, g) => Object.entries(emphasis(ex)[g]).sort((a, b) => b[1] - a[1])[0][0];
const even = (ex, g) => new Set(Object.values(emphasis(ex)[g])).size === 1;
const chest = { meta: { primary: ['chest'], secondary: ['triceps'], sub: 'press_h' } };

test('Schwerpunkt der Brust folgt der Bankneigung', () => {
  for (const [name, zone] of [['DB Incline Bench Press', 'upper'], ['Schrägbankdrücken (Langhantel)', 'upper'], ['DB Bench Press', 'mid'], ['Bankdrücken', 'mid'], ['Negativbankdrücken', 'lower'], ['Barrenstütz / Dips', 'lower'],
    ['Decline Push-Up', 'upper'], ['Incline Push-Up', 'lower'], ['Liegestütz mit erhöhten Füssen', 'upper'], ['Crossover von oben nach unten', 'lower']]) assert.equal(main(mk('x', name, chest), 'chest'), zone, name);
});
test('Trizeps: Drücken trifft die kurzen Köpfe, Strecken den langen', () => {
  assert.equal(main(mk('a', 'DB Bench Press', chest), 'triceps'), 'short');
  for (const n of ['DB Tricep Overhead Extension', 'DB Tricep Kickback', 'Trizepsdrücken (Kabelzug)']) assert.equal(main(mk('b', n, { meta: { primary: ['triceps'], sub: 'triceps' } }), 'triceps'), 'long', n);
});
test('Weitere belegte Schwerpunkte', () => {
  const m = (name, primary, o = {}) => mk('x', name, { meta: { primary, ...o } });
  assert.equal(main(m('Shrugs', ['back'], { sub: 'shrug' }), 'back'), 'traps');
  assert.equal(main(m('Klimmzug', ['back'], { sub: 'pull_v' }), 'back'), 'lats');
  assert.equal(main(m('Kreuzheben', ['back'], { sub: 'hinge' }), 'back'), 'low');
  assert.equal(main(m('Beinstrecker', ['quads'], { sub: 'quad_iso' }), 'quads'), 'rf');
  assert.equal(main(m('Wadenheben sitzend', ['calves']), 'calves'), 'soleus');
  assert.equal(main(m('Hammer Curl', ['biceps'], { sub: 'curl' }), 'biceps'), 'brach');
  assert.equal(main(m('Schrägbank-Sit-up', ['core'], { sub: 'core_flex' }), 'core'), 'rectus', 'Schrägbank heisst nicht schräge Bauchmuskeln');
});
test('Ohne belegten Schwerpunkt zählt jede Zone gleich', () => {
  assert.ok(even(mk('x', 'Plank', { meta: { primary: ['core'], sub: 'core_iso' } }), 'core'));
  assert.ok(even(mk('x', 'Eigene Übung', { meta: { primary: ['back'] } }), 'back'));
  const z = zonesFrom(mk('x', 'Eigene Übung', { meta: { primary: ['chest'], secondary: ['back'] } }), 4, params);
  assert.deepEqual([z.chest, z.back.lats, z.back.low], [{ upper: 4, mid: 4, lower: 4 }, 2, 2], 'Nebenmuskel: halb so viel, gleich verteilt');
});
test('Ganze Bibliothek: vollständige, gültige Gewichte', async () => {
  setLoader(async u => JSON.parse(fs.readFileSync(u)));
  for (const e of (await loadLibrary()).list) {
    const x = toExercise(e); x.m = resolveMeta(x);
    for (const [g, w] of Object.entries(emphasis(x))) { assert.deepEqual(Object.keys(w), zonesOf(g)); assert.equal(Math.max(...Object.values(w)), 1, e.name); assert.ok(Object.values(w).every(v => v > 0)); }
  }
});
test('Zonenvolumen: Wochenschnitt, ohne Aufwärmsätze, nur im Zeitraum', () => {
  const sets = [...log(ago(3), 'bench', 30, [8, 8]), ...log(ago(3), 'bench', 15, [12], { set_type: 'warmup' }), ...log(ago(40), 'bench', 30, [8])];
  const z = zoneVolume({ sets, exMap, from: ago(27), to: TODAY, params, per: 4 });
  assert.deepEqual(z.chest, { upper: .25, mid: .5, lower: .375 });
});
test('Vorschläge schliessen Lücken und achten auf Geräte', () => {
  const none = zoneVolume({ sets: [], exMap, from: TODAY, to: TODAY, params }), list = closeGaps({ exercises, now: none, params, equipment: ['dumbbell'] });
  assert.equal(list.length, 3);
  assert.ok(list.every(x => x.ex.m.needs.every(n => n === 'dumbbell')));
  let cur = none, size = gapSize(none, params);
  for (const x of list) { cur = addZones(cur, x.gives); const s = gapSize(cur, params); assert.ok(s < size); size = s; }
  const full = Object.fromEntries(Object.entries(none).map(([g, z]) => [g, Object.fromEntries(Object.keys(z).map(k => [k, 40]))]));
  assert.deepEqual(closeGaps({ exercises, now: full, params }), []); assert.equal(gapSize(full, params), 0);
});
test('Obere Brust fehlt: Schrägbank vor Flachbank', () => {
  const ex = [mk('flat', 'DB Bench Press'), mk('inc', 'DB Incline Bench Press')], z = addZones(zonesFrom(ex[0], 8, params), zonesFrom(ex[0], 0, params));
  for (const g of ['triceps', 'front_delts']) for (const k in z[g]) z[g][k] = 40;
  assert.equal(closeGaps({ exercises: ex, now: z, params, n: 1 })[0].ex.id, 'inc');
});

test('Kurven: Reihenfolge nach Plan, Schwelle und Start bei null', () => {
  const sets = [60, 50, 40, 30, 20, 10].flatMap((d, i) => [...log(ago(d), 'bench', 30 + i, [8]), ...log(ago(d), 'hammer', 12, [10])]).concat(log(ago(4), 'row', 30, [8]), [6, 5, 4, 3, 2].flatMap(d => log(ago(d), 'lat', 8, [12])));
  const list = progressCurves({ exercises, sessions, sets, params, now: TODAY }), by = id => list.find(c => c.ex.id === id);
  assert.equal(list[0].ex.id, 'row'); assert.equal(list[0].need, 4); assert.equal(list[0].curve, null);
  assert.equal(by('bench').plan, 2, 'archivierte Sessions zählen nicht');
  assert.equal(by('lat').need, 0); assert.equal(by('lat').curve, null, 'fünf Trainings in fünf Tagen genügen nicht');
  assert.equal(by('hammer').plan, 0); assert.equal(by('catcow'), undefined);
  const c = by('bench').curve; assert.equal(c.rel(0), 0); assert.ok(c.rel(c.today) > .05); assert.ok(c.ahead && Math.abs(c.rel(c.today + .01) - c.rel(c.today)) < .001, 'kein Sprung zwischen Verlauf und Prognose');
});
test('Unterstützte Übung: weniger Hilfe zeigt nach oben', () => {
  const dip = mk('dip', 'Assisted Dip', { meta: { primary: ['chest'], tracking: 'assisted', load: 'bodyweight' } }), sets = [50, 40, 30, 20, 10].flatMap((d, i) => log(ago(d), 'dip', 30 - i * 3, [8]));
  const c = progressCurves({ exercises: [dip], sessions: [], sets, params, now: TODAY })[0].curve;
  assert.equal(c.rel(0), 0); assert.ok(c.rel(c.end) > .1); assert.equal(c.ahead, false);
});
test('Trainingsreiz: Aufbau, Erhalt, Pause', () => {
  assert.deepEqual(stimulus([0, 6, 6, 6, 0, 0, 0, 0, 0], params), [0, 1, 1, 1, 1, 1, 1, 0, 0]);
  assert.deepEqual(stimulus([8, 8, 1, 1, 1, 1], params), [2, 2, 2, 1, 1, 1]);
  const weeks = weekHistory({ sets: log(ago(8), 'bench', 30, [8, 8, 8, 8, 8, 8]), exMap, weeks: 3, now, params }), flat = v => Object.fromEntries(Object.keys(params.targets).map(g => [g, v]));
  const ring = ringData({ weeks, future: flat(10), ahead: 4, params });
  assert.equal(ring.length, 6); assert.deepEqual(ring.map(r => r.cells.length), Array(6).fill(7)); assert.equal(ring.find(r => r.key === 'legs').cells.at(-1).state, 2);
  assert.equal(new Set(ring[0].cells.map(c => c.start)).size, 7);
  assert.equal(ringData({ weeks, future: flat(0), ahead: 5, params }).find(r => r.key === 'chest').cells.at(-1).state, 0);
});
