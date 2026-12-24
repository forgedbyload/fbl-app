import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { explain, CODES } from '../src/engine/explain.js';

const read = f => fs.readFileSync(new URL(`../src/engine/${f}.js`, import.meta.url), 'utf8');

test('jeder im Rechenkern verwendete Code hat einen Text', () => {
  const src = ['volume', 'progression', 'planner'].map(read).join('\n');
  const used = [...src.matchAll(/(?:why|explain|push)\('([a-z_0-9]+)'/g), ...src.matchAll(/mk\('[a-z]+', '([a-z_0-9]+)'/g)].map(m => m[1]);
  assert.ok(used.length > 40);
  for (const c of used) assert.ok(CODES.includes(c), c);
});
test('Texte: Schweizer Schreibweise, Einzahl, unbekannter Code ist ein Fehler', () => {
  assert.match(explain('redistribute', { group: 'back', sets: 1, weekday: 'sa' }), /1 Satz passt .* Samstag/);
  assert.match(explain('focus', { groups: ['chest', 'back', 'core'] }), /Brust, Rücken und Core/);
  assert.throws(() => explain('gibt_es_nicht'));
  assert.ok(!read('explain').includes('ß'));
});
