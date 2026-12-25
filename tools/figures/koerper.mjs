// Baut aus dem CC0-Grundmodell von MakeHuman den Körper der 3D-Figur: assets/figures/koerper.json und koerper.bin.
// node tools/figures/koerper.mjs [<Ordner mit den MakeHuman-Dateien>]   Vorgabe: tools/figures/makehuman (nicht eingecheckt, wird bei Bedarf geladen)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ORDER, muscleOf } from './muskeln.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(here, '../../assets/figures'), D = process.argv[2] || path.join(here, 'makehuman'), DIST = .0064;
const BASE = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/', T = 'targets/macrodetails/';
const SRC = ['3dobjs/base.obj', 'rigs/default.mhskel', 'rigs/default_weights.mhw', ...['universal-male-young-maxmuscle-averageweight', 'universal-male-young-averagemuscle-averageweight', 'caucasian-male-young', 'african-male-young', 'asian-male-young', 'proportions/male-young-maxmuscle-averageweight-idealproportions'].map(f => `${T}${f}.target`)];
fs.mkdirSync(D, { recursive: true });
for (const f of SRC) { const t = path.join(D, path.basename(f)); if (!fs.existsSync(t)) { const r = await fetch(BASE + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); fs.writeFileSync(t, Buffer.from(await r.arrayBuffer())); } }
const rd = f => fs.readFileSync(path.join(D, f), 'utf8');
// ── Netz ──
const P = [], quads = []; let g = '';
for (const l of rd('base.obj').split('\n')) { const t = l.trim().split(/\s+/); if (t[0] === 'v') P.push([+t[1], +t[2], +t[3]]); else if (t[0] === 'g') g = t[1]; else if (t[0] === 'f' && (g === 'body' || /^helper-[lr]-eye$/.test(g))) quads.push(t.slice(1).map(x => parseInt(x) - 1)); }
const target = (f, w) => { for (const l of rd(f + '.target').split('\n')) { if (!l || l[0] === '#') continue; const [i, x, y, z] = l.trim().split(/\s+/).map(Number); P[i][0] += x * w; P[i][1] += y * w; P[i][2] += z * w; } };
target('universal-male-young-maxmuscle-averageweight', .78); target('universal-male-young-averagemuscle-averageweight', .22);
for (const e of ['caucasian', 'african', 'asian']) target(`${e}-male-young`, 1 / 3);
target('male-young-maxmuscle-averageweight-idealproportions', .7);
// ── Skelett ── Meter, Boden bei y = 0
const rig = JSON.parse(rd('default.mhskel')), W = JSON.parse(rd('default_weights.mhw')).weights;
const minY = Math.min(...new Set(quads.flat().map(i => P[i][1]))); P.forEach(p => { p[1] -= minY; for (let k = 0; k < 3; k++) p[k] *= .1; });
const joint = n => { const v = rig.joints[n]; return [0, 1, 2].map(k => v.reduce((s, i) => s + P[i][k], 0) / v.length); };
const keep = n => /^(root|spine0\d|neck0\d|head|clavicle|shoulder01|upperarm0\d|lowerarm0\d|wrist|finger\d-\d|pelvis|upperleg0\d|lowerleg0\d|foot)(\.[LR])?$/.test(n), parent = n => { let p = rig.bones[n].parent; while (p && !keep(p)) p = rig.bones[p].parent; return p; };
const names = [], visit = n => { if (names.includes(n)) return; const p = parent(n); if (p) visit(p); names.push(n); }; Object.keys(rig.bones).filter(keep).forEach(visit); names.push('toes.L', 'toes.R'); // alle Zehen gemeinsam
const up = n => { const t = /^toe\d-\d\.([LR])$/.exec(n || ''); if (t) return names.indexOf(`toes.${t[1]}`); while (n && !keep(n)) n = rig.bones[n].parent; return n ? names.indexOf(n) : -1; };
const mean = l => [0, 1, 2].map(k => l.reduce((s, p) => s + p[k], 0) / l.length);
const bones = names.map(n => (n.startsWith('toes') ? { n, p: names.indexOf(n.replace('toes', 'foot')), h: mean([2, 3, 4].map(i => joint(rig.bones[`toe${i}-1.${n.at(-1)}`].head))).map(x => +x.toFixed(4)), t: mean([2, 3, 4].map(i => joint(rig.bones[`toe${i}-1.${n.at(-1)}`].tail))).map(x => +x.toFixed(4)) } : { n, p: up(rig.bones[n].parent), h: joint(rig.bones[n].head).map(x => +x.toFixed(4)), t: joint(rig.bones[n].tail).map(x => +x.toFixed(4)) }));
let wt = P.map(() => new Map()); for (const [n, l] of Object.entries(W)) { const b = up(n); for (const [i, w] of l) wt[i].set(b, (wt[i].get(b) || 0) + w); }
// Gewichte am Rumpf über die Nachbarn glätten, sonst reisst die Haut an Schulter und Hüfte
const near = P.map(() => new Set()); for (const q of quads) q.forEach((a, k) => { const b = q[(k + 1) % q.length]; near[a].add(b); near[b].add(a); });
for (let it = 0; it < 6; it++) wt = wt.map((m, i) => { if (!near[i].size || P[i][1] > 1.5 || P[i][1] < .6 || Math.abs(P[i][0]) > .3) return m; const o = new Map(), add = (w, f) => { for (const [b, v] of w) o.set(b, (o.get(b) || 0) + v * f); }; add(m, .5); for (const j of near[i]) add(wt[j], .5 / near[i].size); return o; });
// ── Eine Stufe Catmull-Clark ──
const key = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a), edges = new Map(), vf = new Map(), ve = new Map(), pts = [], wts = [], id = new Map(), push = (p, w) => { pts.push(p); wts.push(w); return pts.length - 1; };
const avg = l => [0, 1, 2].map(k => l.reduce((s, p) => s + p[k], 0) / l.length), mixW = l => { const m = new Map(); for (const w of l) for (const [b, v] of w) m.set(b, (m.get(b) || 0) + v / l.length); return m; };
const F = quads.map(q => ({ q, c: avg(q.map(i => P[i])), w: mixW(q.map(i => wt[i])) }));
F.forEach((f, fi) => f.q.forEach((a, k) => { const b = f.q[(k + 1) % f.q.length], e = key(a, b); if (!edges.has(e)) edges.set(e, { a, b, f: [] }); edges.get(e).f.push(fi); (vf.get(a) || vf.set(a, []).get(a)).push(fi); }));
for (const [k, e] of edges) for (const v of [e.a, e.b]) (ve.get(v) || ve.set(v, []).get(v)).push(k);
for (const [v, fs_] of vf) { const es = ve.get(v).map(k => edges.get(k)), rim = es.filter(e => e.f.length < 2), n = fs_.length; let p; if (rim.length) { const m = avg(rim.map(e => avg([P[e.a], P[e.b]]))); p = P[v].map((x, k) => x * .5 + m[k] * .5); } else { const q = avg(fs_.map(i => F[i].c)), r = avg(es.map(e => avg([P[e.a], P[e.b]]))); p = P[v].map((x, k) => (q[k] + 2 * r[k] + (n - 3) * x) / n); } id.set(v, push(p, wt[v])); }
for (const e of edges.values()) e.id = push(e.f.length < 2 ? avg([P[e.a], P[e.b]]) : avg([P[e.a], P[e.b], F[e.f[0]].c, F[e.f[1]].c]), mixW([wt[e.a], wt[e.b]]));
const tris = []; for (const f of F) { const c = push(f.c, f.w); f.q.forEach((v, k) => { const n = f.q[(k + 1) % f.q.length], pr = f.q[(k + f.q.length - 1) % f.q.length], A = id.get(v), B = edges.get(key(v, n)).id, E = edges.get(key(v, pr)).id; tris.push(A, B, c, A, c, E); }); }
const sub = (a, b) => a.map((x, k) => x - b[k]), cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = pts.map(() => [0, 0, 0]);
for (let i = 0; i < tris.length; i += 3) { const [a, b, c] = tris.slice(i, i + 3), n = cross(sub(pts[b], pts[a]), sub(pts[c], pts[a])); for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q][k] += n[k]; }
N.forEach(n => { const l = Math.hypot(...n) || 1; n.forEach((x, k) => { n[k] = x / l; }); });
// ── Punkte mit Mindestabstand ──
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, cum = []; let sum = 0; for (let i = 0; i < tris.length; i += 3) { sum += Math.hypot(...cross(sub(pts[tris[i + 1]], pts[tris[i]]), sub(pts[tris[i + 2]], pts[tris[i]]))); cum.push(sum); }
const grid = new Map(), cell = (x, y, z) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512, dots = [];
for (let c = 0, n = Math.round(sum / 2 / DIST ** 2 * 9); c < n; c++) {
  const r = rnd() * sum; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; } let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
  const w = [1 - u - v, u, v], tri = tris.slice(lo * 3, lo * 3 + 3), mix = A => [0, 1, 2].map(k => tri.reduce((s, q, j) => s + A[q][k] * w[j], 0)), p = mix(pts), q = p.map(x => Math.floor(x / DIST)); let ok = true;
  for (let x = -1; x < 2 && ok; x++) for (let y = -1; y < 2 && ok; y++) for (let z = -1; z < 2 && ok; z++) for (const o of grid.get(cell(q[0] + x, q[1] + y, q[2] + z)) || []) if ((o[0] - p[0]) ** 2 + (o[1] - p[1]) ** 2 + (o[2] - p[2]) ** 2 < DIST ** 2) { ok = false; break; }
  if (!ok) continue; const k = cell(...q); (grid.get(k) || grid.set(k, []).get(k)).push(p); const m = new Map(); tri.forEach((t, j) => { for (const [b, x] of wts[t]) m.set(b, (m.get(b) || 0) + x * w[j]); }); dots.push({ p, n: mix(N), w: m });
}
{ // Achsel und seitliche Brust dehnen sich bei gehobenem Arm: dort liegen zusätzliche Punkte in den Lücken, die erst dann erscheinen
  const D = DIST * .56, zone = p => p[1] > 1.14 && p[1] < 1.4 && Math.abs(p[0]) > .1 && Math.abs(p[0]) < .27, all = dots.map(d => d.p).filter(zone); let hit = 0;
  for (let i = 0; i < tris.length; i += 3) { const t = tris.slice(i, i + 3), w3 = t.map(k => wts[k]), arm = w3.reduce((s, w) => s + [...w].reduce((a, [b, x]) => a + (/upperarm|shoulder|clavicle/.test(names[b]) ? x : 0), 0), 0) / 3; if (!t.every(k => zone(pts[k])) || arm < .04 || arm > .96) continue; const A = Math.hypot(...cross(sub(pts[t[1]], pts[t[0]]), sub(pts[t[2]], pts[t[0]]))) / 2;
    for (let k = Math.ceil(A / D ** 2 * 6); k > 0; k--) { let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = [1 - u - v, u, v], mix = M => [0, 1, 2].map(c => t.reduce((s, q, j) => s + M[q][c] * w[j], 0)), p = mix(pts); if (all.some(o => (o[0] - p[0]) ** 2 + (o[1] - p[1]) ** 2 + (o[2] - p[2]) ** 2 < D * D)) continue; all.push(p); hit++; const m = new Map(); t.forEach((q, j) => { for (const [b, x] of wts[q]) m.set(b, (m.get(b) || 0) + x * w[j]); }); dots.push({ p, n: mix(N), w: m, extra: 1 }); } }
  console.log(hit, 'Zusatzpunkte');
}
// Der siebte Einfluss wird von allen abgezogen: So fällt er stetig weg und die Haut reisst nicht an Gewichtsgrenzen.
// ── Ausgabe ── je Punkt 32 Byte: Lage int16×3 (Einheit 1/16000 m), Muskel uint8, Hose uint8, Normale int8×3, Wölbung uint8, Knochen uint8×6, Gewichte uint8×6, Drehzentrum int16×3, Deckung des Muskels uint8, frei
const REC = 32;
const cn = vf.size, coarse = F.flatMap(f => { const q = f.q.map(v => id.get(v)); return [q[0], q[1], q[2], q[0], q[2], q[3] ?? q[2]]; }), rec = Buffer.alloc((dots.length + cn) * REC + coarse.length * 2), muscle = muscleOf(bones), count = {};
const shorts = p => p[1] < .985 + p[2] * .06 && p[1] > .70 - Math.abs(p[0]) * .12 && Math.abs(p[0]) < .32;
const six = w => { const all = [...w].sort((a, b) => b[1] - a[1]), cut = all[6]?.[1] || 0, l = all.slice(0, 6).map(([b, x]) => [b, x - cut + 1e-6]), s = l.reduce((a, x) => a + x[1], 0) || 1; return l.map(([b, x]) => [b, x / s]); };
const list = [...dots, ...Array.from({ length: cn }, (_, i) => ({ p: pts[i], n: N[i], w: wts[i] }))]; list.forEach(d => { d.l = six(d.w); });
// Drehzentren (Le und Hodgins 2016, «Optimized Centers of Rotation»): Jeder Punkt dreht um die Mitte aller Hautstücke mit ähnlicher Gewichtung,
// also ungefähr um die Achse des Glieds. So behält ein gebeugtes oder verdrehtes Gelenk sein Volumen.
{
  const by = new Map(), SIG = .1, pk = (a, b) => (a < b ? a * 256 + b : b * 256 + a);
  for (let i = 0; i < coarse.length; i += 3) { const t = coarse.slice(i, i + 3), A = Math.hypot(...cross(sub(pts[t[1]], pts[t[0]]), sub(pts[t[2]], pts[t[0]]))) / 2; if (!A) continue; const c = avg(t.map(k => pts[k])), l = six(mixW(t.map(k => wts[k]))).filter(x => x[1] > .01); for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const k = pk(l[a][0], l[b][0]), [u, v] = l[a][0] < l[b][0] ? [l[a][1], l[b][1]] : [l[b][1], l[a][1]]; (by.get(k) || by.set(k, []).get(k)).push([u, v, A, ...c]); } }
  for (const d of list) { let sw = 0; const c = [0, 0, 0], l = d.l.filter(x => x[1] > .01); for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const [u, v] = l[a][0] < l[b][0] ? [l[a][1], l[b][1]] : [l[b][1], l[a][1]]; for (const [x, y, A, p, q, r] of by.get(pk(l[a][0], l[b][0])) || []) { const e = (u * y - v * x) / SIG, s = A * u * v * x * y * Math.exp(-e * e); sw += s; c[0] += s * p; c[1] += s * q; c[2] += s * r; } } d.c = sw > 1e-12 ? c.map(x => x / sw) : d.p; }
}
// Muskelfelder: Ränder über die Nachbarn glätten, dann je Punkt die Deckung im Umkreis (weicher Rand) und die Nähe zum Muskelbauch (Wölbung)
{
  const G = .02, cells = new Map(), kc = (x, y, z) => ((x + 200) * 512 + y + 200) * 512 + z + 200, at = p => p.map(x => Math.floor(x / G)), D = dots.length;
  dots.forEach((d, i) => { d.m = muscle(d.p, d.n.map(x => x / (Math.hypot(...d.n) || 1)), d.l.map(([b, x]) => [names[b], x])); const k = kc(...at(d.p)); (cells.get(k) || cells.set(k, []).get(k)).push(i); });
  const around = (p, r, f) => { const c = at(p), n = Math.ceil(r / G); for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) for (const j of cells.get(kc(c[0] + x, c[1] + y, c[2] + z)) || []) { const q = dots[j], e = Math.hypot(q.p[0] - p[0], q.p[1] - p[1], q.p[2] - p[2]); if (e < r) f(q, e); } };
  for (let it = 0; it < 3; it++) { const next = dots.map(d => { const v = new Map(); around(d.p, .015, (q, e) => { if (q.n[0] * d.n[0] + q.n[1] * d.n[1] + q.n[2] * d.n[2] > 0) v.set(q.m, (v.get(q.m) || 0) + 1 - e / .02); }); let b = d.m, s = (v.get(d.m) || 0) * 1.05; for (const [m, x] of v) if (x > s) { s = x; b = m; } return b; }); next.forEach((m, i) => { dots[i].m = m; }); }
  const share = (d, r) => { let a = 0, b = 0; around(d.p, r, (q, e) => { const w = 1 - e / r; b += w; if (q.m === d.m) a += w; }); return b ? a / b : 0; };
  for (const d of dots) { d.edge = d.m ? Math.min(1, Math.max(0, (share(d, .02) - .45) / .45)) : 0; d.belly = d.m ? Math.min(1, Math.max(0, (share(d, .05) - .35) / .5)) : 0; }
  for (let i = D; i < list.length; i++) { const d = list[i]; let e0 = 9; d.m = 0; d.belly = 0; d.edge = 0; around(d.p, .02, (q, e) => { if (e < e0) { e0 = e; d.m = q.m; d.belly = q.belly; } }); }
  // Die Wölbung selbst glätten, damit an Muskelgrenzen keine Stufe entsteht
  for (let it = 0; it < 2; it++) { const b = dots.map(d => { let s = 0, w = 0; around(d.p, .018, (q, e) => { const k = 1 - e / .018; w += k; if (q.m === d.m) s += k * q.belly; }); return w ? s / w : 0; }); b.forEach((x, i) => { dots[i].belly = x; }); }
}
list.forEach((d, i) => {
  const o = i * REC, l = d.l, s = 1, nl = Math.hypot(...d.n) || 1; let rest = 255;
  d.p.forEach((x, k) => rec.writeInt16LE(Math.round(x * 16000), o + k * 2)); d.n.forEach((x, k) => rec.writeInt8(Math.round(x / nl * 127), o + 8 + k));
  rec[o + 6] = d.m; rec[o + 11] = Math.round(d.belly * 255); rec[o + 30] = Math.round(d.edge * 255); rec[o + 31] = d.extra ? 255 : 0; d.c.forEach((x, k) => rec.writeInt16LE(Math.round(x * 16000), o + 24 + k * 2));
  if (i < dots.length) { const m = d.m; count[ORDER[m - 1] || '–'] = (count[ORDER[m - 1] || '–'] || 0) + 1; rec[o + 7] = shorts(d.p) ? 1 : 0; }
  l.forEach(([b, x], k) => { const q = Math.round(x / s * 255); rec[o + 12 + k] = b; rec[o + 18 + k] = q; rest -= q; }); rec[o + 18] += rest;
});
coarse.forEach((x, i) => rec.writeUInt16LE(x, (dots.length + cn) * REC + i * 2));
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'koerper.bin'), rec);
fs.writeFileSync(path.join(OUT, 'koerper.json'), JSON.stringify({ dots: dots.length, mesh: cn, idx: coarse.length, muscles: ORDER, bones }));
console.log(dots.length, 'Punkte,', cn, 'Ecken,', (rec.length / 1024).toFixed(0), 'KB'); console.log(Object.entries(count).map(([k, v]) => `${k} ${v}`).join(', '));
