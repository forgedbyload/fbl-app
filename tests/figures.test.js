import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { expand } from '../src/core/library.js';
import { frameOf, loopSeconds, makeRig, sample, solve, unpack } from '../src/engine/pose.js';
import { buildProps } from '../src/engine/props.js';

const read = f => JSON.parse(fs.readFileSync(new URL(`../assets/${f}`, import.meta.url), 'utf8'));
const { shapes, moves } = read('figures/moves.json'), meta = read('figures/koerper.json'), rig = makeRig(meta.bones), list = expand(read('library/index.json'));
const open = id => unpack({ ...moves[id], p: moves[id].p.map(i => shapes[i]) });

test('Jede Bibliotheksübung hat eine Figur, es gibt keine überzähligen', () => {
  const ids = new Set(list.map(e => e.id));
  assert.deepEqual(list.filter(e => !moves[e.id]).map(e => e.id), []); assert.deepEqual(Object.keys(moves).filter(id => !ids.has(id)), []);
});
test('Körperdatei passt zur Beschreibung', () => {
  const n = fs.statSync(new URL('../assets/figures/koerper.bin', import.meta.url)).size; assert.equal(n, (meta.dots + meta.mesh) * 32 + meta.idx * 2);
});
test('Alle Bewegungen sind gültig, geschlossen und in der Zeit begrenzt', () => {
  const known = new Set(meta.muscles);
  for (const { id, mobility } of list) {
    const m = open(id), T = loopSeconds(m); assert.ok(m.cam.length === 6 && m.cam.every(Number.isFinite) && m.cam[5] < 2.5, `${id}: Kamera`);
    assert.ok(Object.keys(m.muscles).length, `${id}: Muskeln`); for (const k of Object.keys(m.muscles)) assert.ok(known.has(k), `${id}: ${k}`);
    if (m.keys.length > 1) assert.ok(T > .4 && T < (mobility ? 40 : 30), `${id}: ${T} s`);
    for (const t of T ? [0, T * .3, T * .5, T * .8] : [0]) { const s = solve(rig, sample(m, t), m.mode); assert.ok(s.R.flat().every(Number.isFinite) && s.T.flat().every(Number.isFinite), id); for (const p of m.props) if (p.f) assert.ok(frameOf(rig, s, p.f).o.every(Number.isFinite), `${id}: ${p.f}`); }
    if (T) { const cuts = [0]; for (const [h, d] of m.time) cuts.push(cuts.at(-1) + h, cuts.at(-1) + h + d); for (const c of cuts) { const a = sample(m, (c + T + 1e-6) % T), b = sample(m, (c + T - 1e-6) % T); assert.ok(a.every((x, i) => Math.abs(x - b[i]) < .02), `${id}: Sprung bei ${c.toFixed(2)} s`); } }
  }
});
test('Geräte ergeben Flächen und Punkte in vernünftiger Menge', () => {
  for (const { id } of list) { const g = buildProps(open(id).props), n = g.reduce((s, x) => s + x.p.length / 6, 0); assert.ok(n < 120000, `${id}: ${n} Punkte`); for (const x of g) assert.ok(x.p.every(Number.isFinite) && x.v.every(Number.isFinite), id); }
});
test('Handgelenke knicken seitlich nie weiter ab als möglich, freie Gewichte drehen beim Drücken mit', () => {
  const RAD = Math.PI / 180, dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), rev = (id, n = 16) => { const m = open(id), T = loopSeconds(m); return Array.from({ length: T ? n : 1 }, (_, i) => ({ m, J: solve(rig, sample(m, T * i / n), m.mode).J })); };
  const quer = ({ J }, s) => { const v = J[s].wrist.map((x, i) => x - J[s].elbow[i]); return Math.asin(dot(J[s].hand.a, v) / Math.hypot(...v)) / RAD; };
  for (const { id } of list) for (const r of rev(id, 8)) for (const s of ['L', 'R']) { if (!/^(ax|bar|frei)$/.test(r.m.mode[s].hand)) continue; const q = quer(r, s); assert.ok(q > -21 && q < 31, `${id}: Handgelenk ${s} ${q.toFixed(0)} Grad`); }
  for (const id of ['dumbbell-bench-press', 'dumbbell-incline-bench-press', 'dumbbell-decline-bench-press', 'dumbbell-alternating-bench-press', 'dumbbell-floor-press', 'dumbbell-overhead-press', 'dumbbell-seated-shoulder-press']) {
    const l = rev(id, 40), a = l.map(r => r.J.L.hand.a); let w = 0; for (const x of a) for (const y of a) w = Math.max(w, Math.acos(Math.min(1, dot(x, y))) / RAD);
    assert.ok(w > 15 && w < 60, `${id}: Hantel dreht ${w.toFixed(0)} Grad`); for (const r of l) assert.ok(Math.abs(quer(r, 'L')) < 8, `${id}: Handgelenk nicht gerade`);
  }
});
