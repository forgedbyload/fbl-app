// Werkzeugkasten für Übungsdateien (tools/figures/moves/*.mjs): Haltungen, Geräte, Übersetzung in Zahlen, Lösen von Bedingungen, Prüfung.
// Anleitung für Autoren: tools/figures/ANLEITUNG.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARM, BALL, HEEL, LEG, Q, SIZE, V, frameOf, loopSeconds, makeRig, perp, poseAt, sample, skin, solve, toFrame } from '../../src/engine/pose.js';
import { present, shifted } from '../../src/engine/props.js';
import { GROUPS, MUSCLES } from '../../src/engine/taxonomy.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/figures');
export const body = JSON.parse(fs.readFileSync(path.join(DIR, 'koerper.json'), 'utf8')), rig = makeRig(body.bones);
const bin = fs.readFileSync(path.join(DIR, 'koerper.bin')), SKIN = [];
for (let i = 0; i < body.dots; i += 9) { const o = i * 32, w = []; for (let k = 0; k < 6; k++) if (bin[o + 18 + k]) w.push([bin[o + 12 + k], bin[o + 18 + k] / 255]); SKIN.push({ p: [0, 2, 4].map(k => bin.readInt16LE(o + k) / 16000), c: [24, 26, 28].map(k => bin.readInt16LE(o + k) / 16000), w, bone: body.bones[bin[o + 12]].n }); }
const PART = { trunk: /^(root|spine|clavicle|shoulder|pelvis|upperleg01)/, back: /^(spine|clavicle|shoulder01)/, glutes: /^(root|pelvis|upperleg01)/, head: /^(head|neck0[23])/, feet: /^(foot|toes)/, footL: /^(foot|toes)\.L/, footR: /^(foot|toes)\.R/, knees: /^(upperleg02|lowerleg01)/, kneeL: /^(upperleg02|lowerleg01)\.L/, kneeR: /^(upperleg02|lowerleg01)\.R/, shins: /^lowerleg/, thighs: /^upperleg/, legs: /^(upperleg|lowerleg|foot|toes)/, forearms: /^(lowerarm|upperarm02)/, forearmL: /^(lowerarm|upperarm02).*L/, forearmR: /^(lowerarm|upperarm02).*R/, upperarms: /^upperarm/, hands: /^(wrist|finger)/, any: /./ };
const PROBE = solve(rig, Float64Array.from({ length: SIZE }, (_, i) => Math.sin(i * 7) * .8), { L: { arm: 'fk', space: 'c', hand: 'r', grip: 1 }, R: { arm: 'fk', space: 'c', hand: 'r', grip: 1 }, legs: { L: { leg: 'fk', space: 'p' }, R: { leg: 'fk', space: 'p' } } }); // Zufallshaltung für den Abgleich mit skin()
const SETS = Object.fromEntries(Object.entries(PART).map(([k, r]) => [k, SKIN.filter(s => r.test(s.bone))]));
// Wie skin() in pose.js, aber ausgeschrieben: Die Prüfung rechnet damit Millionen Punkte
const place = (sol, s) => {
  const O = (sol.O ??= sol.R.map((r, i) => V.sub(sol.T[i], Q.rot(r, body.bones[i].h)))), [cx, cy, cz] = s.c; let q0 = 0, q1 = 0, q2 = 0, q3 = 0, x = 0, y = 0, z = 0;
  for (const [i, w] of s.w) { const r = sol.R[i], o = O[i], g = w, tx = 2 * (r[1] * cz - r[2] * cy), ty = 2 * (r[2] * cx - r[0] * cz), tz = 2 * (r[0] * cy - r[1] * cx); q0 += r[0] * g; q1 += r[1] * g; q2 += r[2] * g; q3 += r[3] * g; x += w * (cx + r[3] * tx + r[1] * tz - r[2] * ty + o[0]); y += w * (cy + r[3] * ty + r[2] * tx - r[0] * tz + o[1]); z += w * (cz + r[3] * tz + r[0] * ty - r[1] * tx + o[2]); }
  const l = 1 / Math.sqrt(q0 * q0 + q1 * q1 + q2 * q2 + q3 * q3), dx = s.p[0] - cx, dy = s.p[1] - cy, dz = s.p[2] - cz; q0 *= l; q1 *= l; q2 *= l; q3 *= l; const tx = 2 * (q1 * dz - q2 * dy), ty = 2 * (q2 * dx - q0 * dz), tz = 2 * (q0 * dy - q1 * dx);
  return [x + dx + q3 * tx + q1 * tz - q2 * ty, y + dy + q3 * ty + q2 * tx - q0 * tz, z + dz + q3 * tz + q0 * ty - q1 * tx];
};
if (V.len(V.sub(place(PROBE, SKIN[7]), skin(rig, PROBE, SKIN[7].p, SKIN[7].c, SKIN[7].w))) > 1e-9) throw new Error('place() weicht von skin() ab');
export const lowest = (sol, part) => { let m = 9; for (const s of SETS[part]) { const y = place(sol, s)[1]; if (y < m) m = y; } return m; };

// ── Haltung in Worten → Zahlenreihe ──
const merge = (a, b) => { if (b === undefined) return a; if (Array.isArray(b) || typeof b !== 'object' || b === null || !a || typeof a !== 'object' || Array.isArray(a)) return structuredClone(b); const o = { ...a }; for (const k in b) o[k] = merge(a[k], b[k]); return o; };
/** Haltungen zusammensetzen; spätere Angaben gewinnen, Unterobjekte werden gemischt. */
export const pose = (...l) => l.reduce(merge, {});
const GRIPS = { flat: 0, grip: 1, loose: 2, fist: 3 };
const mirror = (v, s) => [v[0] * s, v[1], v[2]];
function limbs(p, kind) { const both = p[kind + 's'] || {}; return ['L', 'R'].map(sd => { const own = p[kind + sd] || {}, s = sd === 'R' ? -1 : 1, m = {}; for (const [k, v] of Object.entries(both)) m[k] = Array.isArray(v) ? mirror(v, s) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, Array.isArray(b) ? mirror(b, s) : b])) : v; const r = { ...m, ...own }; if (own.at) delete r[kind === 'arm' ? 'up' : 'thigh']; if (own.up || own.thigh) delete r.at; return r; }); }
export function compile(p) {
  const a = new Float64Array(SIZE), set = (o, v) => v.forEach((x, i) => { a[o + i] = x; }), mode = { legs: {} };
  set(0, p.pos || [0, .929, 0]); set(3, [p.lean || 0, p.yaw || 0, p.roll || 0, p.flex || 0, p.side || 0, p.twist || 0, p.nod || 0, p.tilt || 0, p.turn || 0]);
  limbs(p, 'arm').forEach((m, i) => {
    const sd = 'LR'[i], s = i ? -1 : 1, o = ARM[sd], ik = !!m.at, aim = m.at || V.norm(m.up || [.12 * s, -1, 0]), sp = m.in || (ik ? 'w' : 'c');
    let el = m.el; if (!el) { if (ik) el = [.35 * s, -.6, -.7]; else { el = V.cross([1, 0, 0], aim); if (V.len(el) < .25) el = V.add(el, [0, -.5, -.5]); } }
    set(o, aim); set(o + 3, V.norm(el)); const h = m.hand ?? 'n', w = m.wrist || 0;
    set(o + 6, [m.bend ?? 8, typeof h === 'number' ? h : 0, w, m.shrug || 0, m.pro || 0]);
    let hand = 'r', grip = GRIPS[m.grip ?? 'grip']; if (h === 'over' || h === 'under') hand = h; else if (h?.ax) { hand = h.frei ? 'frei' : 'ax'; set(o + 14, V.norm(h.ax)); } else if (h?.flat) { hand = 'flat'; grip = GRIPS[m.grip ?? 'flat']; set(o + 11, V.norm(h.flat)); set(o + 14, V.norm(h.palm)); }
    mode[sd] = `${ik ? 'ik' : 'fk'} ${sp} ${hand} ${grip}`;
  });
  limbs(p, 'leg').forEach((m, i) => {
    const sd = 'LR'[i], s = i ? -1 : 1, o = LEG[sd], ik = !!m.at, aim = m.at || V.norm(m.thigh || [.06 * s, -1, 0]), sp = m.in || (ik ? 'w' : 'p'); let kn = m.knee;
    if (!kn) { if (ik) { const y = ((p.yaw || 0) + (m.out || 0) * s) * Math.PI / 180; kn = [Math.sin(y), .15, Math.cos(y)]; } else { kn = V.cross(aim, [1, 0, 0]); if (V.len(kn) < .25) kn = V.add(kn, [0, .5, .5]); } }
    set(o, aim); set(o + 3, V.norm(kn)); set(o + 6, [m.bend ?? 4, m.out || 0, (ik ? m.heel : m.toes) || 0]); mode.legs[sd] = `${ik ? 'ik' : 'fk'} ${sp}`;
  });
  return { a, m: [mode.L, mode.R, mode.legs.L, mode.legs.R] };
}
export const modeOf = m => { const h = t => { const [arm, space, hand, grip] = t.split(' '); return { arm, space, hand: hand === 'over' || hand === 'under' ? 'bar' : hand, over: hand === 'over', grip: +grip }; }, l = t => { const [leg, space] = t.split(' '); return { leg, space }; }; return { L: h(m[0]), R: h(m[1]), legs: { L: l(m[2]), R: l(m[3]) } }; };

// ── Messwerte ──
const ang = (a, b, c) => Math.acos(Math.max(-1, Math.min(1, V.dot(V.norm(V.sub(a, b)), V.norm(V.sub(c, b)))))) * 180 / Math.PI;
const mean = l => l.reduce((a, b) => a + b, 0) / l.length, mid = (a, b) => V.mix(a, b, .5);
export function com(sol) { // Schwerpunkt aus groben Körperanteilen
  const { T, J } = sol, I = rig.I, l = [[.35, V.mix(T[I.spine05], T[I.spine01], .75)], [.14, mid(J.L.hip, J.R.hip)], [.08, V.add(T[I.head], Q.rot(sol.R[I.head], [0, .08, .02]))]];
  for (const s of ['L', 'R']) { const j = J[s]; l.push([.028, mid(j.shoulder, j.elbow)], [.022, V.mix(j.elbow, j.grip, .6)], [.1, V.mix(j.hip, j.knee, .43)], [.0465, V.mix(j.knee, j.ankle, .43)], [.0145, mid(j.heel, j.toe)]); }
  const m = l.reduce((a, x) => a + x[0], 0); return l.reduce((a, [w, v]) => V.add(a, V.mul(v, w / m)), [0, 0, 0]);
}
const both = (f, sd) => (sd ? f(sd) : (f('L') + f('R')) / 2);
/** Messwert nach Namen, siehe ANLEITUNG.md */
export function measure(sol, name) {
  const J = sol.J, m = /^(elbow|knee|hip|ankle)([LR])?$/.exec(name), neck = sol.T[rig.I.neck01];
  if (m) { const f = { elbow: s => ang(J[s].shoulder, J[s].elbow, J[s].wrist), knee: s => ang(J[s].hip, J[s].knee, J[s].ankle), hip: s => ang(neck, J[s].hip, J[s].knee), ankle: s => ang(J[s].knee, J[s].ankle, J[s].toe) }[m[1]]; const kind = { elbow: 'arm', knee: 'leg' }[m[1]]; return both(s => f(s) + (kind ? (sol.miss[kind + s] > .001 ? sol.miss[kind + s] * 400 : 0) : 0), m[2]); }
  let x; if ((x = /^low:(\w+)$/.exec(name))) return lowest(sol, x[1]) * 100;
  if (name === 'com' || name === 'comx') { const c = com(sol), k = name === 'com' ? 2 : 0; return (c[k] - mean(['L', 'R'].flatMap(s => [J[s].heel[k], J[s].toe[k]]))) * 100; }
  if ((x = /^([xyz]):(\w+?)([LR])?$/.exec(name))) { const k = 'xyz'.indexOf(x[1]), pt = { head: () => V.add(sol.T[rig.I.head], Q.rot(sol.R[rig.I.head], [0, .15, 0])), chin: () => V.add(sol.T[rig.I.head], Q.rot(sol.R[rig.I.head], [0, 0, .1])), neck: () => neck, chest: () => sol.T[rig.I.spine02] }[x[2]]; return (pt ? pt()[k] : both(s => J[s][x[2]][k], x[3])) * 100; }
  throw new Error(`Unbekannter Messwert ${name}`);
}
// ── Bedingungen lösen ──
const ALIAS = { x: 'pos.0', y: 'pos.1', z: 'pos.2' };
const getP = (o, k) => k.split('.').reduce((a, x) => a?.[x], o) ?? 0, setP = (o, k, v) => { const l = k.split('.'), e = l.pop(); let a = o; for (const x of l) a = a[x] ??= {}; a[e] = v; };
/** Passt die unter free genannten Angaben an, bis want erfüllt ist (Winkel in Grad, Längen in Zentimetern). */
export function settle(p, where = '') {
  const want = Object.entries(p.want || {}), free = (p.free || []).map(k => ALIAS[k] || k), out = structuredClone(p); delete out.want; delete out.free; if (!want.length) return out;
  if (!out.pos) out.pos = [0, .929, 0];
  const run = q => { const c = compile(q), s = solve(rig, c.a, modeOf(c.m)); return want.map(([k, v]) => measure(s, k) - v); }, step = k => (/^pos|\.at\./.test(k) ? .004 : /thigh|up\.|el\.|knee\./.test(k) ? .02 : 1), n = free.length;
  let e = run(out), best = Math.hypot(...e), lam = .01;
  for (let it = 0; it < 40 && best > .05; it++) {
    const J = free.map(k => { const q = structuredClone(out), h = step(k); setP(q, k, getP(q, k) + h); return run(q).map((x, i) => (x - e[i])); }); // je Schrittweite
    const A = free.map((_, i) => free.map((_, j) => J[i].reduce((s, x, k) => s + x * J[j][k], 0) + (i === j ? lam * (1 + J[i].reduce((s, x) => s + x * x, 0)) : 0))), b = free.map((_, i) => -J[i].reduce((s, x, k) => s + x * e[k], 0));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const f = A[j][i] / A[i][i]; for (let k = i; k < n; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; }
    const d = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) d[i] = (b[i] - A[i].reduce((s, x, k) => s + (k > i ? x * d[k] : 0), 0)) / A[i][i];
    const q = structuredClone(out); free.forEach((k, i) => setP(q, k, getP(q, k) + Math.max(-12, Math.min(12, d[i])) * step(k))); const f = run(q), l = Math.hypot(...f);
    if (l < best) { Object.assign(out, q); e = f; best = l; lam = Math.max(1e-4, lam / 3); } else { lam *= 5; if (lam > 1e5) break; }
  }
  out._rest = best > 1.5 ? `Bedingung verfehlt ${where}: ${want.map(([k, v], i) => `${k} ${(v + e[i]).toFixed(1)} statt ${v}`).join(', ')}` : null; return out;
}

// ── Körperhaltungen ── Ausgangspunkte, mit pose(...) ergänzen
export const stand = (w = .13, out = 12) => ({ pos: [0, .932, 0], legs: { at: [w, 0, 0], out } });
/** Schrittstellung: vorderes Bein links (front 'R' für rechts) */
export const split = (len = .75, front = 'L', w = .1) => { const a = { at: [front === 'L' ? w : -w, 0, len * .45], out: 4 }, b = { at: [front === 'L' ? -w : w, 0, -len * .55], out: 2, heel: 45 }; return { pos: [0, .85, 0], legL: front === 'L' ? a : b, legR: front === 'L' ? b : a }; };
/** Auf dem Rücken, Kopf bei −z; h Höhe der Unterlage */
export const supine = (h = 0) => ({ pos: [0, h + .1, 0], lean: -90, want: { 'low:trunk': h * 100 - .8 }, free: ['y'] });
/** Auf dem Bauch, Kopf bei +z */
export const prone = (h = 0) => ({ pos: [0, h + .11, 0], lean: 90, want: { 'low:trunk': h * 100 - .8 }, free: ['y'] });
/** Sitzend auf Höhe h, Füsse am Boden */
export const sit = (h = .45, feet = .42, w = .15) => ({ pos: [0, h + .09, 0], legs: { at: [w, 0, feet], out: 8 }, want: { 'low:glutes': h * 100 - 1.5 }, free: ['y'] });
export const feetFlat = (z = .55, w = .15) => ({ legs: { at: [w, 0, z], out: 6 } });

// ── Geräte ── Rückgabe ist immer eine Liste von Formen
export const box = (c, h, o = {}) => ({ k: 'box', f: 'w', c, h, ...o }), cyl = (a, b, r, o = {}) => ({ k: 'cyl', f: 'w', a, b, r, ...o }), ball = (c, r, o = {}) => ({ k: 'ball', f: 'w', c, r, ...o }), ring = (c, n, r, w, o = {}) => ({ k: 'tor', f: 'w', c, n, r, w, ...o });
const line = (a, b, o = {}) => ({ k: 'line', a, b, ...o });
/** Kurzhantel in einer oder beiden Händen, Griff liegt in der Hand */
export const dumbbells = (...hands) => (hands.length ? hands : ['L', 'R']).flatMap(f => [cyl([-.07, 0, 0], [.07, 0, 0], .015, { f }), cyl([.065, 0, 0], [.15, 0, 0], .055, { f }), cyl([-.15, 0, 0], [-.065, 0, 0], .055, { f })]);
/** Eine Kurzhantel mit beiden Händen gehalten. dir: 'y' senkrecht (Goblet, über Kopf), 'x' quer */
export const oneDumbbell = (dir = 'y', off = [0, 0, 0]) => { const i = 'xyz'.indexOf(dir), e = s => off.map((x, k) => x + (k === i ? s : 0)); return [cyl(e(-.07), e(.07), .015, { f: 'mid' }), cyl(e(.065), e(.15), .055, { f: 'mid' }), cyl(e(-.15), e(-.065), .055, { f: 'mid' })]; };
/** Langhantel zwischen den Händen (frame 'bar') oder an einem Knochen: at Mitte in Ruhelage */
export const barbell = ({ f = 'bar', at = [0, 0, 0], half = .95, plate = .19, plates = true, r = .014 } = {}) => { const e = x => [at[0] + x, at[1], at[2]]; return [cyl(e(-half), e(half), r, { f, q: 1 }), ...(plates ? [-1, 1].flatMap(s => [cyl(e(s * (half - .27)), e(s * (half - .215)), plate, { f })]) : [])]; };
export const ezBar = o => barbell({ half: .62, plate: .12, ...o });
export const trapBar = () => [cyl([-.95, 0, 0], [-.33, 0, 0], .014, { f: 'mid' }), cyl([.33, 0, 0], [.95, 0, 0], .014, { f: 'mid' }), ...[-1, 1].flatMap(s => [cyl([s * .33, 0, .3], [s * .33, 0, -.3], .014, { f: 'mid' }), cyl([0, 0, s * .42], [.33, 0, s * .3], .014, { f: 'mid' }), cyl([0, 0, s * .42], [-.33, 0, s * .3], .014, { f: 'mid' }), cyl([s * .66, 0, 0], [s * .72, 0, 0], .19, { f: 'mid' })])];
/** Multipresse: Stange in den Händen oder am Knochen, dazu zwei senkrechte Schienen bei z */
export const smith = (z = 0, o = {}) => [...barbell({ half: .72, plate: .17, ...o }), ...[-1, 1].map(s => cyl([s * .6, 0, z], [s * .6, 2.1, z], .02, { q: .7, o: 1 })), box([0, 2.12, z], [.64, .02, .02], { o: 1 })];
/** Kettlebell. hold 'hang' (hängt am Griff), 'rack' (vor der Schulter auf dem Unterarm), 'up' (Boden nach oben) */
export const kettlebell = (hand = 'L', hold = 'hang') => { const f = hold === 'hang' ? hand + 'p' : hold === 'kipp' ? hand + 'k' : hand, d = { hang: [0, -1, 0], kipp: [0, -1, 0], rack: [0, -.42, hand === 'L' ? 1 : -1], up: [0, 1, 0] }[hold], n = V.norm(d), c = V.mul(n, .125); return [ball(c, .085, { f }), ring(V.mul(n, .035), perp([0, 0, 1], n, [0, 1, 0]), .05, .012, { f })]; };
/** Kettlebell mit beiden Händen: 'goblet' (Griff an den Hörnern, Kugel unten), 'hang' */
export const kettlebellTwo = (hold = 'hang') => [ball([0, hold === 'goblet' ? -.09 : -.125, 0], .088, { f: hold === 'goblet' ? 'mid' : 'mp' }), ring([0, hold === 'goblet' ? 0 : -.035, 0], [0, 0, 1], .055, .013, { f: hold === 'goblet' ? 'mid' : 'mp' })];
export const plate = (f = 'mid', n = [0, 0, 1], r = .19, at = [0, 0, 0]) => [cyl(V.add(at, V.mul(V.norm(n), -.02)), V.add(at, V.mul(V.norm(n), .02)), r, { f })];
export const medball = (f = 'mid', r = .13, at = [0, 0, 0]) => [ball(at, r, { f })];
/** Flachbank, Liegefläche bei h. z von head bis foot (Kopf liegt bei −z) */
export const bench = ({ h = .45, head = -.92, foot = .18, w = .145 } = {}) => [box([0, h - .035, (head + foot) / 2], [w, .035, (foot - head) / 2]), ...[head + .15, foot - .13].flatMap(z => [box([0, h / 2 - .03, z], [.025, h / 2 - .04, .025]), box([0, .02, z], [.22, .02, .028])])];
/** Verstellbare Bank: Sitz bei h, Lehne ab z = −.12 um angle Grad (0 flach, 90 senkrecht) nach hinten oben */
export const incline = (angle = 30, { h = .45, len = .8, w = .145 } = {}) => { const a = angle * Math.PI / 180, d = [0, Math.sin(a), -Math.cos(a)], n = [0, Math.cos(a), Math.sin(a)], c = V.add(V.add([0, h, -.12], V.mul(d, len / 2)), V.mul(n, -.035)); return [box([0, h - .035, .06], [w, .035, .17]), box(c, [w, .035, len / 2], { r: [angle, 0, 0] }), box([0, h / 2 - .03, 0], [.025, h / 2 - .04, .025]), box([0, .02, .1], [.2, .02, .028]), box([0, .02, -.55], [.2, .02, .028]), box([0, .05, -.22], [.025, .025, .34])]; };
/** Rumpfhaltung passend zu incline(angle): Becken auf dem Sitz, Rücken an der Lehne */
export const onIncline = (angle = 30, h = .45) => ({ lean: angle - 90, pos: [0, h + .1, -.02], want: { 'low:glutes': h * 100 - 1.5 }, free: ['y'] });
export const step = (h = .4, z = 0, d = .2, w = .3) => [box([0, h / 2, z], [w, h / 2, d])];
export const pullupBar = (y = 2.25, z = 0, half = .75) => [cyl([-half, y, z], [half, y, z], .016), ...[-1, 1].map(s => cyl([s * half, 0, z], [s * half, y, z], .025, { q: .6 }))];
export const dipBars = (y = 1.1, x = .27) => [-1, 1].flatMap(s => [cyl([s * x, y, -.35], [s * x, y, .35], .018), cyl([s * x, 0, -.3], [s * x, y, -.3], .018), cyl([s * x, 0, .3], [s * x, y, .3], .018)]);
/** Seil vom Festpunkt zur Hand. at: Welt, tower: Säule zeichnen. to: 'L' | 'R' | 'mid' | 'bar' oder [Bezug, x, y, z] */
export const cable = (at, to = 'mid', { tower = true, handle = true } = {}) => { const t = Array.isArray(to) ? to : [to, 0, 0, 0], f = t[0]; return [line(['w', ...at], t), ...(tower ? [box([at[0], Math.max(1.05, at[1] / 2 + .1), at[2] + (at[2] >= 0 ? .09 : -.09)], [.05, Math.max(1.05, at[1] / 2 + .1), .05], { q: .6, o: 1 }), ball(at, .035)] : []), ...(handle && (f === 'L' || f === 'R') ? [cyl([-.06, 0, 0], [.06, 0, 0], .014, { f })] : [])]; };
export const straightHandle = (half = .25, f = 'bar') => [cyl([-half, 0, 0], [half, 0, 0], .014, { f })];
/** Trizepsseil: je ein kurzes Ende in jeder Hand, Knoten dazwischen am Seil */
export const rope = at => ['L', 'R'].flatMap(f => [cyl([-.08, 0, 0], [.06, 0, 0], .015, { f }), line(['w', ...at], [f, 0, 0, 0])]);
/** Band zwischen zwei Punkten, je [Bezug, x, y, z] */
export const band = (a, b, sag = 0) => [line(a, b, { sag, w: 1.7 })];
/** Schlingen oder Ringe an der Decke bei [x, y, z] je Seite */
export const straps = (top = [.12, 2.35, 0], { rings = false, at = ['L', 'R'] } = {}) => at.flatMap(f => { const s = f.endsWith('R') ? -1 : 1; return [line(['w', top[0] * s, top[1], top[2]], [f, 0, 0, 0]), ...(f.length > 1 ? [] : rings ? [ring([0, .1, 0], [0, 0, 1], .1, .014, { f: f + 'g' })] : [cyl([-.06, 0, 0], [.06, 0, 0], .015, { f })])]; });
export const wall = (z, h = 1.1, w = .75) => [box([0, h, z + Math.sign(z || 1) * .03], [w, h, .03], { q: .28, o: 1 })];
export const swissBall = (c, r = .3) => [ball(c, r)];
export const landmine = (pivot = [0, .03, 1.4], to = ['mid', 0, 0, 0]) => [line(['w', ...pivot], to), box(pivot, [.05, .03, .05])];
export const mat = (z0 = -1, z1 = 1, w = .32) => [box([0, .003, (z0 + z1) / 2], [w, .003, (z1 - z0) / 2], { q: .35 })];
/** Zeitverlauf: hin und zurück. down, hold, up, rest in Sekunden */
export const rep = (down = 1.2, hold = .2, up = .9, rest = .3) => [[rest, down], [hold, up]];

// ── Muskeln ──
const IN = Object.fromEntries(Object.keys(GROUPS).map(g => [g, Object.entries(MUSCLES).filter(([, m]) => m[1] === g).map(([k]) => k)]));
export function musclesOf(e) {
  if (/tibialis/.test(e.id)) return { tibialis_anterior: 1 }; // die Bibliothek kennt den Schienbeinmuskel nicht
  const u = {}, put = (gs, v) => gs.forEach(g => { const own = IN[g].filter(m => e.anatomy.includes(m)); (own.length ? own : IN[g]).forEach(m => { u[m] = Math.max(u[m] || 0, v); }); });
  put(e.secondary, .45); put(e.primary, 1); if (!e.primary.length) e.anatomy.forEach(m => { u[m] = 1; }); else e.anatomy.forEach(m => { u[m] ??= .45; }); return u;
}

// ── Arbeitende Seite ──
const ARM_M = new Set('pectoralis_major pectoralis_minor latissimus_dorsi trapezius_upper trapezius_middle trapezius_lower rhomboids teres_major deltoid_anterior deltoid_lateral deltoid_posterior rotator_cuff biceps triceps forearms'.split(' '));
const LEG_M = new Set('quadriceps hamstrings gluteus_maximus gluteus_medius calves hip_flexors adductors tibialis_anterior'.split(' '));
/** Haltungen und Dehnungen, bei denen die Bewegung die Seite nicht verrät */
const SIDE = { 'single-leg-wall-sit': 'L', '90-90-hip-hover': 'R', 'half-kneeling-lateral-lunge': 'L', 'shoulder-cars': 'L', 'front-foot-elevated-split-squat': 'L', 'dumbbell-front-foot-elevated-split-squat': 'L', 'one-arm-dead-hang': 'L', 'split-squat-hold': 'L', 'dumbbell-split-squat-hold': 'L', 'warrior-iii-hold': 'L', 'supine-spinal-twist': 'R', 'standing-side-stretch': 'L', 'knee-to-chest-stretch': 'L', '90-90-stretch': 'L', 'couch-stretch': 'R', 'half-kneeling-hip-flexor-stretch': 'R', 'pigeon-stretch': 'L', 'figure-four-stretch': 'L', 'lizard-stretch': 'R', 'spiderman-stretch': 'R', 'worlds-greatest-stretch': 'R', 'supine-hamstring-stretch': 'L', 'band-supine-hamstring-stretch': 'L', 'half-kneeling-hamstring-stretch': 'L', 'wall-calf-stretch': 'R', 'soleus-stretch': 'R', 'knee-to-wall-ankle-mobilisation': 'L', 'standing-quad-stretch': 'L', 'floor-pec-stretch': 'L', 'lat-hang-stretch': 'L', 'sleeper-stretch': 'R', 'cross-body-shoulder-stretch': 'L', 'overhead-triceps-stretch': 'L', 'neck-side-stretch': 'L', 'adductor-rock-back': 'L', 'ankle-cars': 'L', 'hip-cars': 'L', 'front-to-back-leg-swing': 'L', 'side-to-side-leg-swing': 'L', 'side-plank': 'R', 'dumbbell-side-plank': 'R', 'knee-side-plank': 'R', 'star-side-plank': 'R' };
/** Einseitige Übungen färben nur die arbeitende Seite: Wert +2 = nur links, +4 = nur rechts. Massgebend ist, welche Seite sich deutlich mehr bewegt. */
function sided(move, spec, e) {
  if (!e.unilateral && !spec.side && !SIDE[e.id]) return move.muscles;
  const all = spec.side || SIDE[e.id], w = { L: { arm: 0, leg: 0, foot: 0 }, R: { arm: 0, leg: 0, foot: 0 } }, first = {}, T = loopSeconds(move);
  if (!all && !e.mobility) for (let i = 0; i < 16; i++) { const s = solve(rig, sample(move, T * i / 16), move.mode), q = Q.inv(s.R[rig.chest]); for (const k of ['L', 'R']) { const j = s.J[k], v = { u: Q.rot(q, V.norm(V.sub(j.elbow, j.shoulder))), d: Q.rot(q, j.hand.d), e: measure(s, `elbow${k}`), n: measure(s, `knee${k}`), h: measure(s, `hip${k}`), f: measure(s, `ankle${k}`), t: Q.rot(Q.inv(s.R[0]), V.norm(V.sub(j.knee, j.hip))) }, a = (first[k] ??= v); w[k].arm = Math.max(w[k].arm, ang(v.u, [0, 0, 0], a.u) + Math.abs(v.e - a.e) + ang(v.d, [0, 0, 0], a.d) * .5); w[k].leg = Math.max(w[k].leg, ang(v.t, [0, 0, 0], a.t) * 1.5 + Math.abs(v.n - a.n) * .5); w[k].foot = Math.max(w[k].foot, Math.abs(v.f - a.f)); } }
  const pick = (n, f, min) => all || (w.L[n] > min && w.L[n] > w.R[n] * f ? 'L' : w.R[n] > min && w.R[n] > w.L[n] * f ? 'R' : null), arm = pick('arm', 2, 8), leg = pick('leg', 1.35, 6), foot = pick('foot', 2, 6);
  return Object.fromEntries(Object.entries(move.muscles).map(([m, v]) => { const s = ARM_M.has(m) ? arm : m === 'calves' && !leg ? foot : LEG_M.has(m) ? leg : all && m === 'obliques' ? all : null; return [m, s ? v + (s === 'L' ? 2 : 4) : v]; }));
}

// ── Prüfung ──
const inside = (s, p) => {
  s.bb ??= (() => { const l = s.k === 'box' ? [V.len(s.h), s.c] : s.k === 'ball' ? [s.r, s.c] : s.k === 'cyl' ? [V.len(V.sub(s.a, s.b)) / 2 + s.r, mid(s.a, s.b)] : [0, [0, 0, 0]]; return l; })(); const d0 = V.len(V.sub(p, s.bb[1])) - s.bb[0]; if (d0 > .05) return -d0; // Eindringtiefe eines Punktes in eine Form (Meter, positiv = innen), p im Bezugssystem der Form
  if (s.k === 'box') { const q = Q.rot(Q.inv(s.r ? Q.euler(...s.r) : Q.id), V.sub(p, s.c)); return Math.min(...[0, 1, 2].map(k => s.h[k] - Math.abs(q[k]))); }
  if (s.k === 'ball') return s.r - V.len(V.sub(p, s.c));
  if (s.k === 'cyl') { const d = V.sub(s.b, s.a), l = V.len(d), x = V.dot(V.sub(p, s.a), d) / l, r = V.len(V.sub(V.sub(p, s.a), V.mul(d, x / l))); return Math.min(x, l - x, s.r - r); }
  return -9;
};
const TRUNK = [['spine05', .150, .105], ['spine03', .150, .105], ['spine02', .165, .115], ['spine01', .160, .105]];
/** Fehler und Hinweise zu einer übersetzten Bewegung. air: Sprung oder Hang ohne Kontakt erlaubt; ok: Liste geduldeter Hinweise (Wortanfang) */
/** Flugphasen einer Bewegung als [Beginn, Ende] in Sekunden. Dort ist das Bein ganz gestreckt und die Füsse folgen dem Körper, ein verfehltes Fussziel ist richtig. */
const flights = m => { const T = [0]; for (const [h, d] of m.time || []) T.push(T.at(-1) + h + d); return (m.fly || []).map(([a, b]) => [T[a], T[b]]); };
export function check(m, spec) {
  const err = new Set(), warn = new Map(), note = (k, v, txt) => { if (!warn.has(k) || warn.get(k)[0] < v) warn.set(k, [v, txt]); }, total = loopSeconds(m), N = m.keys.length < 2 ? 1 : Math.max(8, m.keys.length * 3), copy = m.props.map(s => ({ ...s })), worldAll = copy.filter(s => s.f === 'w' && !s.path), heldAll = copy.filter(s => /^(L|R|Lg|Rg|Lk|Rk|Lp|Rp|mp|bp|mid|bar)$/.test(s.f));
  for (let i = 0; i < N; i++) {
    const t = total * i / N, world = worldAll.filter(s => present(s, t, total)), held = heldAll.filter(s => present(s, t, total)), sol = poseAt(rig, m, t), J = sol.J, at = ` (t ${(t).toFixed(1)} s)`, pts = SKIN.map(s => ({ s, q: place(sol, s) }));
    for (const [k, v] of Object.entries(sol.miss)) if (v > .015 && !(k.startsWith('leg') && flights(m).some(([a, b]) => t >= a && t <= b))) note(`reach-${k}`, v, `${k} erreicht das Ziel nicht, es fehlen ${(v * 100).toFixed(1)} cm${at}`);
    let low = 9, lowB; for (const { s, q } of pts) if (q[1] < low) { low = q[1]; lowB = s.bone; } if (low < -.02) note('boden', -low, `${lowB} steckt ${(-low * 100).toFixed(1)} cm im Boden${at}`);
    let gap = low; for (const w of world) for (const { s, q } of pts) { const d = inside(w, q); if (-d < gap) gap = -d; if (d > .035 && !/finger|wrist/.test(s.bone)) note(`geraet-${s.bone.split('.')[0]}`, d, `${s.bone} steckt ${(d * 100).toFixed(1)} cm im Gerät (${w.k})${at}`); }
    for (const l of m.props.filter(s => s.k === 'line')) if (!l.a[0].includes('w') || !l.b[0].includes('w')) gap = Math.min(gap, spec.anchored ? 0 : gap); if (gap > .03 && !spec.air) note('schwebt', gap, `Körper schwebt ${(gap * 100).toFixed(1)} cm über jeder Auflage${at}`);
    const fr = {}; for (const h of held) { const f = (fr[h.f] ??= frameOf(rig, sol, h.f)), iq = Q.inv(f.q); for (const { s, q } of pts) { if (/finger|wrist|lowerarm/.test(s.bone)) continue; const d = inside(h, Q.rot(iq, V.sub(q, f.o))); if (d > .02) note(`last-${s.bone.split('.')[0]}`, d, `Gewicht steckt ${(d * 100).toFixed(1)} cm in ${s.bone}${at}`); } if (h.k === 'cyl' && !spec.dropped) for (const e of [h.a, h.b]) { const y = toFrame(f, e)[1]; if (y < (h.r > .03 ? h.r * .5 : 0) - .03) note('last-boden', -y + .1, `Gewicht reicht in den Boden${at}`); } }
    for (const s of ['L', 'R']) {
      for (const [n, p] of [['Hand', J[s].grip], ['Handgelenk', J[s].wrist], ['Ellbogen', J[s].elbow]]) for (const [b, w, d] of TRUNK) { const j = rig.I[b], q = Q.rot(Q.inv(sol.R[j]), V.sub(p, sol.T[j])), c = b === 'spine01' ? [0, 1.40, .01] : b === 'spine02' ? [0, 1.28, .01] : b === 'spine03' ? [0, 1.13, .02] : [0, 1.0, .02], r = V.sub(q, V.sub(c, rig.bones[j].h)); if (Math.abs(r[1]) < .07) { const k = 1 - Math.hypot(r[0] / w, r[2] / d); if (k > .12) note(`koerper-${n}`, k, `${n} ${s} steckt im Rumpf (${b}, ${(k * d * 100).toFixed(1)} cm)${at}`); } }
      const kn = 180 - measure(sol, `knee${s}`), el = 180 - measure(sol, `elbow${s}`); if (kn > 158) note('knie', kn, `Knie ${s} ${kn.toFixed(0)}° gebeugt, höchstens 155${at}`); if (el > 152) note('ellbogen', el, `Ellbogen ${s} ${el.toFixed(0)}° gebeugt, höchstens 150${at}`);
      const th = Q.rot(Q.inv(sol.R[0]), V.norm(V.sub(J[s].knee, J[s].hip))), fl = Math.atan2(th[2], -th[1]) * 180 / Math.PI; if (th[1] < .9 && fl < -48) note('hueft-streckung', -fl, `Hüfte ${s} ${(-fl).toFixed(0)}° überstreckt${at}`); if (fl > 140) note('hueft-beugung', fl, `Hüfte ${s} ${fl.toFixed(0)}° gebeugt${at}`);
      const wr = ang(J[s].elbow, J[s].wrist, V.add(J[s].wrist, J[s].hand.d)); if (wr < (m.mode[s].hand === 'flat' ? 78 : 95)) note('handgelenk', 180 - wr, `Handgelenk ${s} ${(180 - wr).toFixed(0)}° abgeknickt${at}`);
    }
    const feet = Math.max(J.L.heel[1], J.L.toe[1], J.R.heel[1], J.R.toe[1]) < .05 && lowest(sol, 'hands') > .06 && !world.some(w => pts.some(({ s, q }) => !/^foot|^toes|lowerleg02/.test(s.bone) && inside(w, q) > -.02));
    if (feet && !spec.anchored && !spec.air) { const c = com(sol), X = ['L', 'R'].flatMap(s => [J[s].heel, J[s].toe]), z = X.map(p => p[2]), d = Math.max(Math.min(...z) - .02 - c[2], c[2] - Math.max(...z) - .05, 0); if (d > .02) note('balance', d, `Schwerpunkt ${(d * 100).toFixed(1)} cm ausserhalb der Füsse${at}`); }
  }
  // Dicht abgetastet, weil schnelle Fehler zwischen den groben Zeitpunkten durchrutschen: Hände am Griff, Stange am Kopf
  const bars = m.props.filter(s => s.k === 'cyl' && s.r <= .03 && !s.on && /^(w|bar|mid)$/.test(s.f)), airborne = flights(m), HD = rig.I.head;
  if (total) for (let i = 0, n = Math.ceil(total * 25); i < n; i++) { const t = total * i / n, sol = poseAt(rig, m, t), at = ` (t ${t.toFixed(2)} s)`, hc = V.add(sol.T[HD], Q.rot(sol.R[HD], [0, .09, .01]));
    for (const [k, v] of Object.entries(sol.miss)) if (v > .02 && !(k.startsWith('leg') && airborne.some(([a, b]) => t >= a && t <= b))) note(`reach-${k}`, v, `${k} erreicht das Ziel nicht, es fehlen ${(v * 100).toFixed(1)} cm${at}`);
    for (const s of bars) { const f = frameOf(rig, sol, s.f), a = toFrame(f, s.a), d = V.sub(toFrame(f, s.b), a), u = Math.max(0, Math.min(1, V.dot(V.sub(hc, a), d) / (V.dot(d, d) || 1))), e = V.len(V.sub(hc, V.add(a, V.mul(d, u)))); if (e < .09) note('kopf', .2 - e, `Stange geht ${(e * 100).toFixed(1)} cm an der Kopfmitte vorbei${at}`); } }
  for (let i = 0; i < m.keys.length && m.keys.length > 1; i++) { const a = m.keys[i], b = m.keys[(i + 1) % m.keys.length]; for (const [sd, o] of [...Object.entries(ARM), ...Object.entries(LEG)]) for (const [off, ik] of [[0, 1], [3, 0]]) { const arm = o < 46, md = arm ? m.mode[sd].arm : m.mode.legs[sd].leg; if (ik && md === 'ik') continue; const d = ang(V.add([0, 0, 0], a.slice(o + off, o + off + 3)), [0, 0, 0], [...b.slice(o + off, o + off + 3)]); if (d > 135) note(`dreh-${o + off}`, d, `${arm ? 'Arm' : 'Bein'} ${sd}: Richtung ändert sich zwischen Haltung ${i} und ${(i + 1) % m.keys.length} um ${d.toFixed(0)}°, Zwischenhaltung nötig`); } }
  const ok = spec.ok || []; return { err: [...err], warn: [...warn.values()].map(x => x[1]).filter((x, i) => !ok.some(o => [...warn.keys()][i].startsWith(o))), keys: [...warn.keys()] };
}

// ── Ganze Übung ──
const r3 = x => { const y = Math.round(x * 1000) / 1000; return y === 0 ? 0 : y; }, round = o => (typeof o === 'number' ? r3(o) : Array.isArray(o) ? o.map(round) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, round(v)])) : o);
/** spec → { move (abspielbar), pack (kompakt), problems } */
export function make(spec, entry, where = entry.id) {
  const problems = [], list = []; let last = {}; if (!spec?.keys?.length) throw new Error(`${where}: keys fehlt`);
  spec.keys.forEach((k, i) => { const p = settle(i ? pose(list[0], { want: undefined, free: undefined }, k) : k, `Haltung ${i}`); if (p._rest) problems.push(p._rest); delete p._rest; list.push(p); last = p; }); void last;
  const c = list.map(compile), m = c[0].m; c.forEach((x, i) => { if (x.m.join() !== m.join()) problems.push(`Haltung ${i} wechselt die Art der Gliedersteuerung (${x.m} statt ${m})`); });
  const lang = (spec.props || []).flat(Infinity).some(s => s.k === 'cyl' && /^[LR]$/.test(s.f) && V.len(V.sub(s.a, s.b)) > .35); if (lang) for (const i of [0, 1]) m[i] = m[i].replace(' ax ', ' fest '); // Landmine und Hebel hängen starr an der Hand
  const keys = c.map(x => x.a), time = keys.length < 2 ? [[0, 0]] : spec.time || rep(); if (time.length !== keys.length) problems.push(`time braucht ${keys.length} Paare`);
  const start = i => time.slice(0, i).reduce((s, [h, d]) => s + h + d, 0), props = (spec.props || []).flat(Infinity).map(s => ({ ...s, ...(s.on ? { on: s.on.map(start) } : {}), ...(s.path ? { path: s.path.map(([k, ...p]) => [start(Math.floor(k)) + (k % 1) * (time[Math.floor(k)] || [0, 0]).reduce((a, b) => a + b, 0), ...p]) } : {}) })), move = { keys, time, via: spec.via, fly: spec.fly, still: spec.still ?? Math.min(1, keys.length - 1), mode: modeOf(m), props, muscles: spec.muscles || musclesOf(entry), cam: null };
  if (move.muscles.transversus_abdominis) { const { transversus_abdominis: v, ...rest } = move.muscles; move.muscles = { ...rest, rectus_abdominis: Math.max(rest.rectus_abdominis || 0, Math.min(v, .45)) }; } // liegt tief und zeichnete sonst ein loses Band
  move.muscles = sided(move, spec, entry);
  // Bildausschnitt: Kugel um alle Gelenke, gehaltene Gewichte und Geräte
  const P = [], N = keys.length < 2 ? 1 : 12; for (const at of [...Array(N).keys()].map(i => loopSeconds(move) * i / N).concat(keys.map((_, i) => start(i) + time[i][0] / 2))) { const sol = poseAt(rig, move, at); for (const s of ['L', 'R']) for (const j of ['shoulder', 'elbow', 'grip', 'hip', 'knee', 'toe', 'heel']) P.push(sol.J[s][j]); for (const s of ['L', 'R']) P.push(V.add(sol.J[s].wrist, V.mul(sol.J[s].hand.d, move.mode[s].hand === 'flat' ? .19 : .1))); P.push(V.add(sol.T[rig.I.head], Q.rot(sol.R[rig.I.head], [0, .17, 0])));
    for (const s of props) { if (s.o || s.k === 'line') continue; const f = shifted(frameOf(rig, sol, s.f), s, at, loopSeconds(move)), pt = s.k === 'cyl' ? [s.a, s.b] : s.k === 'box' ? [[-1, -1, -1], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]].map(e => V.add(s.c, Q.rot(s.r ? Q.euler(...s.r) : Q.id, e.map((x, k) => x * s.h[k])))) : [s.c]; for (const q of pt) { const w = toFrame(f, q); if (s.f !== 'w' && s.k === 'cyl' && s.r < .03) P.push(V.mix(w, f.o, .25)); else P.push(w); } } }
  const lo = [0, 1, 2].map(k => Math.min(...P.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...P.map(p => p[k]))), ctr = lo.map((x, k) => (x + hi[k]) / 2), rad = Math.max(...P.map(p => V.len(V.sub(p, ctr)))) + .07; move.cam = [...(spec.cam || [35, 14]), ...ctr, rad].map(r3);
  const chk = check(move, spec); problems.push(...chk.err, ...chk.warn);
  const k = keys.map(a => Array.from(a, r3)), pack = { m, k: [k[0], ...k.slice(1).map(a => a.flatMap((x, i) => (x === k[0][i] ? [] : [i, x])))], ...(keys.length > 1 ? { t: time } : {}), ...(spec.fly ? { f: spec.fly } : {}), ...(spec.via ? { v: spec.via.map(x => (x ? 1 : 0)) } : {}), ...(spec.still !== undefined ? { s: spec.still } : {}), c: move.cam, p: round(props), u: move.muscles };
  return { move, pack, problems };
}
export { BALL, HEEL, Q, V };
