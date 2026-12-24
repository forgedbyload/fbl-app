// Berechnet die Punkte der Körperkarte aus den Pfaden in src/ui/musclemap.js und schreibt src/ui/bodydots.js.
// Je Muskel: gleichmässig verteilte Punkte (Mindestabstand), so sortiert, dass jeder Anfang der Liste den Muskel gleichmässig bedeckt.
// Damit ist der Rang eines Punktes zugleich seine Schwelle: Bei halbem Ziel leuchtet jeder zweite. Aufruf: node tools/bodydots.mjs
import fs from 'node:fs';
import { BACK, BODY, FRONT } from '../src/ui/musclepaths.js';

const GAP = 2.3, REST = 3.8, EDGE = 0.9; // Abstand im Muskel, in der Silhouette, zum Rand (Einheiten der Zeichnung)
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** Pfad (nur M, L, C, Z, absolut) als Vieleck. */
export function polygon(d) {
  const out = []; let p = [0, 0];
  for (const [, c, n] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const v = (n.match(/-?\d+(\.\d+)?/g) || []).map(Number);
    if (c === 'M' || c === 'L') for (let i = 0; i < v.length; i += 2) out.push(p = [v[i], v[i + 1]]);
    if (c === 'C') for (let i = 0; i < v.length; i += 6) {
      const [a, b, e, f, x, y] = v.slice(i, i + 6), q = p;
      for (let k = 1; k <= 12; k++) { const t = k / 12, u = 1 - t; out.push([u ** 3 * q[0] + 3 * u * u * t * a + 3 * u * t * t * e + t ** 3 * x, u ** 3 * q[1] + 3 * u * u * t * b + 3 * u * t * t * f + t ** 3 * y]); }
      p = [x, y];
    }
  }
  return out;
}
export const inside = (poly, x, y) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
const edge = (poly, x, y) => { let m = 1e9; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[j], [c, d] = poly[i], l = (c - a) ** 2 + (d - b) ** 2, t = l ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)) : 0; m = Math.min(m, Math.hypot(x - a - t * (c - a), y - b - t * (d - b))); } return m; };
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
function scatter(ok, gap, near = [], tries = 40000) {
  const out = [];
  for (let k = 0; k < tries; k++) { const p = [100 + rnd() * 72, 6 + rnd() * 396]; if (p[0] - 100 >= gap / 2 && ok(...p) && [...out, ...near].every(q => d2(p, q) >= gap * gap)) out.push(p); }
  return out;
}
function order(list) {
  const left = [...list], out = [], mid = [0, 1].map(i => list.reduce((a, p) => a + p[i], 0) / list.length), d = left.map(p => 1e6 - d2(p, mid));
  while (left.length) { let b = 0; for (let i = 1; i < left.length; i++) if (d[i] > d[b]) b = i; const q = left[b]; out.push(q); left.splice(b, 1); d.splice(b, 1); left.forEach((p, i) => { d[i] = Math.min(d[i], d2(p, q)); }); }
  return out;
}
const body = polygon(BODY), code = l => l.map(p => p.map(v => Math.round(v * 10)).join(' ')).join(' ');
const out = [FRONT, BACK].map(side => {
  const polys = Object.entries(side).map(([g, d]) => [g, polygon(d)]);
  const groups = Object.fromEntries(polys.map(([g, poly]) => [g, order(scatter((x, y) => inside(poly, x, y) && edge(poly, x, y) > EDGE, GAP))]));
  const rest = scatter((x, y) => (inside(body, x, y) || ((x - 100) / 14.5) ** 2 + ((y - 27) / 18.5) ** 2 < 1) && !polys.some(([, p]) => inside(p, x, y) || edge(p, x, y) < 1), REST, Object.values(groups).flat());
  return { groups: Object.fromEntries(Object.entries(groups).map(([g, l]) => [g, code(l)])), rest: code(rest) };
});
fs.writeFileSync(new URL('../src/ui/bodydots.js', import.meta.url), `// Erzeugt von tools/bodydots.mjs, nicht von Hand ändern. Zehntel-Einheiten, x y im Wechsel, nach Rang sortiert.\nexport const DOTS = ${JSON.stringify(out, null, 1)};\n`);
console.log(out.map(s => Object.entries(s.groups).map(([g, l]) => `${g} ${l.split(' ').length / 2}`).join(', ')).join('\n'));
