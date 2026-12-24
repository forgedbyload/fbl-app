import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from '../src/core/library.js';
import { starter, STARTER_EQUIPMENT, STARTER_EXTRA } from '../src/core/starter.js';

L.setLoader(async f => JSON.parse(fs.readFileSync(new URL(`../assets/library/${String(f).split('/').pop()}`, import.meta.url), 'utf8')));
test('Startbestand passt zu jeder Geräteauswahl und füllt jeden Trainingstag', async () => {
  const { list } = await L.loadLibrary(), keys = Object.keys(STARTER_EQUIPMENT);
  for (let m = 1; m < 16; m++) {
    if (!(m & 7)) continue; // eine Bank allein ist keine Auswahl
    const eq = [...keys, ...Object.keys(STARTER_EXTRA)].filter((_, i) => m & (1 << i)), r = starter(list, eq), ids = new Set(r.exercises.map(e => e.id));
    assert.ok(r.exercises.every(e => e.meta.needs.every(n => eq.includes(n))), eq.join());
    assert.equal(new Set(r.exercises.map(e => e.meta.library_id)).size, r.exercises.length, 'nichts doppelt');
    assert.equal(r.sessions.length, 6);
    for (const s of r.sessions) { assert.ok(s.exercise_ids.length >= 3, `${eq}: ${s.title} hat ${s.exercise_ids.length}`); assert.ok(s.exercise_ids.every(i => ids.has(i.exercise_id))); }
    assert.deepEqual(r.gaps, eq.join() === 'barbell' ? ['triceps'] : [], `${eq}: Lücken`); // Trizeps mit der Langhantel braucht eine Bank
  }
});
