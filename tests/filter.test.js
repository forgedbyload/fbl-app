import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { expand } from '../src/core/library.js';
import { FACETS, KEYS, countFilter, emptyFilter, facetCounts, groupRows, matches, traits } from '../src/engine/filter.js';
import { resolveMeta } from '../src/engine/taxonomy.js';

const list = expand(JSON.parse(fs.readFileSync(new URL('../assets/library/index.json', import.meta.url), 'utf8'))), have = new Set(['dumbbell', 'bench']);
const f = x => ({ ...emptyFilter(), ...x }), ids = x => list.filter(e => matches(e, f(x), have));

test('Jede Übung hat gültige Merkmale, die der Filter kennt', () => {
  for (const e of list) { const t = traits(e); for (const k of KEYS) for (const v of t[k]) assert.ok(FACETS[k].opts[v], `${e.id}: ${k} ${v}`); assert.ok(t.gear.length && t.kind.length && t.level.length, e.id); }
});
test('Innerhalb eines Merkmals genügt eines, dazwischen gelten alle', () => {
  const chest = ids({ muscle: ['chest'] }), both = ids({ muscle: ['chest', 'back'] }), db = ids({ muscle: ['chest'], gear: ['dumbbell'] });
  assert.ok(both.length > chest.length && db.length < chest.length && db.length > 5);
  assert.ok(db.every(e => e.primary.includes('chest') && e.needs.includes('dumbbell')));
  assert.ok(ids({ mine: true }).every(e => e.needs.every(n => have.has(n)))); assert.equal(ids({}).length, list.length);
  assert.ok(ids({ gear: ['none'] }).every(e => !e.needs.length)); assert.ok(ids({ gear: ['cable'] }).length && ids({ gear: ['band'] }).length);
});
test('Trefferzahl je Option stimmt mit dem Ergebnis nach dem Tipp überein', () => {
  const now = f({ muscle: ['back'], level: ['1', '2'], mine: true }), c = facetCounts(list, now, have);
  for (const k of KEYS) for (const v of Object.keys(FACETS[k].opts)) assert.equal(c[k].get(v) || 0, list.filter(e => matches(e, { ...now, [k]: [v] }, have)).length, `${k} ${v}`);
  assert.equal(countFilter(now), 4);
});
test('Varianten werden zusammengefasst, eigene Übungen gleich gefiltert', () => {
  const g = groupRows(list); assert.equal(g.length, new Set(list.map(e => e.row)).size); assert.equal(g.flat().length, list.length);
  const own = { id: 'x', name: 'DB Bench Press', movement_patterns: ['horizontal_push'], muscle_groups_anatomical: ['pectoralis_major'], dup_modes: ['kraft'] }; own.m = resolveMeta(own);
  assert.ok(matches(own, f({ muscle: ['chest'], gear: ['dumbbell'], pattern: ['horizontal_push'], kind: ['compound'] }), have)); assert.ok(!matches(own, f({ gear: ['barbell'] }), have));
});
