// Geräte der 3D-Figur: aus Grundformen entstehen verdeckende Flächen und gleichmässig verteilte Punkte. Reine Rechnung ohne DOM.
// Form: { k: 'box'|'cyl'|'ball'|'tor'|'line', f: Bezugssystem (pose.js frameOf), … , q: Punktdichte 0–1, on: Zeitfenster }
//   box  c Mitte, h halbe Kanten, r [x, y, z] Drehung in Grad     cyl  a, b Enden, r Radius
//   ball c Mitte, r Radius     tor  c Mitte, n Achse, r Ring, w Dicke, arc [von, bis] Grad     line a, b je [Bezugssystem, x, y, z], sag Durchhang
import { Q, V, perp } from './pose.js';

// Versetztes Raster mit kleiner, fester Streuung: gleichmässig, ohne Streifen
const JIT = Float32Array.from({ length: 1024 }, (_, i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1) * .25);
/** Wachsender Zahlenpuffer: sechs Werte je Punkt (Lage, Normale), ohne Zwischenlisten. */
class Buf {
  constructor() { this.a = new Float32Array(6144); this.n = 0; }
  put(x, y, z, u, v, w) { if (this.n + 6 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } const a = this.a, n = this.n; a[n] = x; a[n + 1] = y; a[n + 2] = z; a[n + 3] = u; a[n + 4] = v; a[n + 5] = w; this.n = n + 6; }
  done() { return this.a.subarray(0, this.n); }
}
function sheet(w, h, density, at) { const d = Math.sqrt(1 / density), nx = Math.max(1, Math.round(w / d)), ny = Math.max(1, Math.round(h / (d * .9))); for (let j = 0, i = 0; j < ny; j++) for (let k = 0; k < nx; k++, i++) at((k + .5 + (j % 2 ? .25 : -.25) + JIT[i & 1023]) / nx, (j + .5 + JIT[(i * 7 + 389) & 1023]) / ny); }
const GOLD = Math.PI * (3 - Math.sqrt(5));
/** Maschen und Punkte einer Form in ihrem Bezugssystem. density in Punkten je Quadratmeter. */
function shape(s, density, out) {
  const dens = density * (s.q ?? 1), P = out.p, quad = (pts, nor) => { const b = out.v.length / 6; pts.forEach((p, i) => out.v.push(...p, ...(nor[i] || nor[0]))); out.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  if (s.k === 'box') {
    const q = s.r ? Q.euler(...s.r) : Q.id;
    for (let x = 0; x < 3; x++) for (const g of [-1, 1]) {
      const u = (x + 1) % 3, w = (x + 2) % 3, at = (a, b) => { const p = [0, 0, 0]; p[x] = g * s.h[x]; p[u] = a * s.h[u]; p[w] = b * s.h[w]; return V.add(s.c, Q.rot(q, p)); }, e = [0, 0, 0]; e[x] = g; const n = Q.rot(q, e);
      quad(g > 0 ? [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)] : [at(-1, -1), at(-1, 1), at(1, 1), at(1, -1)], [n]);
      const o = at(-1, -1), A = V.sub(at(1, -1), o), B = V.sub(at(-1, 1), o); sheet(2 * s.h[u], 2 * s.h[w], dens, (a, b) => P.put(o[0] + A[0] * a + B[0] * b, o[1] + A[1] * a + B[1] * b, o[2] + A[2] * a + B[2] * b, n[0], n[1], n[2]));
    }
  } else if (s.k === 'cyl') {
    const d = V.sub(s.b, s.a), l = V.len(d), x = V.norm(d), y = perp([0, 1, 0], x), z = V.cross(x, y), N = s.r > .03 ? 24 : 10, dir = a => V.add(V.mul(y, Math.cos(a)), V.mul(z, Math.sin(a)));
    for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI, m = dir(a), n = dir(b), r = v => V.mul(v, s.r); quad([V.add(s.a, r(m)), V.add(s.a, r(n)), V.add(s.b, r(n)), V.add(s.b, r(m))], [m, n, n, m]); for (const [c, g] of [[s.a, -1], [s.b, 1]]) { const k = V.mul(x, g); quad([c, V.add(c, r(m)), V.add(c, r(n)), c], [k]); } }
    sheet(2 * Math.PI * s.r, l, dens, (a, b) => { const c = Math.cos(a * 2 * Math.PI), e = Math.sin(a * 2 * Math.PI), n0 = y[0] * c + z[0] * e, n1 = y[1] * c + z[1] * e, n2 = y[2] * c + z[2] * e; P.put(s.a[0] + d[0] * b + n0 * s.r, s.a[1] + d[1] * b + n1 * s.r, s.a[2] + d[2] * b + n2 * s.r, n0, n1, n2); });
    if (s.r > .012) for (const [c, g] of [[s.a, -1], [s.b, 1]]) for (let i = 0, n = Math.round(Math.PI * s.r * s.r * dens); i < n; i++) { const R = s.r * Math.sqrt((i + .5) / n), C = R * Math.cos(i * GOLD), S = R * Math.sin(i * GOLD); P.put(c[0] + y[0] * C + z[0] * S, c[1] + y[1] * C + z[1] * S, c[2] + y[2] * C + z[2] * S, x[0] * g, x[1] * g, x[2] * g); }
  } else if (s.k === 'ball') {
    const N = 16, M = 10, at = (a, b) => { const y = Math.cos(b), r = Math.sin(b); return [r * Math.cos(a), y, r * Math.sin(a)]; }, on = n => V.add(s.c, V.mul(n, s.r));
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const n = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => at(a / N * 2 * Math.PI, b / M * Math.PI)); quad(n.map(on), n); }
    for (let i = 0, k = Math.round(4 * Math.PI * s.r * s.r * dens); i < k; i++) { const n = at(i * GOLD, Math.acos(1 - 2 * (i + .5) / k)); P.put(...on(n), ...n); }
  } else if (s.k === 'tor') {
    const x = V.norm(s.n), y = perp([0, 1, 0], x, [0, 0, 1]), z = V.cross(x, y), [f, t] = (s.arc || [0, 360]).map(a => a * Math.PI / 180), N = 28, M = 8;
    const at = (a, b) => { const o = V.add(V.mul(y, Math.cos(a)), V.mul(z, Math.sin(a))), n = V.add(V.mul(o, Math.cos(b)), V.mul(x, Math.sin(b))); return [V.add(V.add(s.c, V.mul(o, s.r)), V.mul(n, s.w)), n]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => at(f + (t - f) * a / N, b / M * 2 * Math.PI)); quad(c.map(k => k[0]), c.map(k => k[1])); }
    sheet((t - f) * s.r, 2 * Math.PI * s.w, dens, (a, b) => { const [p, n] = at(f + (t - f) * a, b * 2 * Math.PI); P.put(p[0], p[1], p[2], n[0], n[1], n[2]); });
  }
}
/** Alle Geräte einer Übung, nach Bezugssystem gebündelt: [{ f, v (Lage, Normale), i, p (Lage, Normale) }] */
export function buildProps(props, density = 9000) {
  const m = new Map(); for (const s of props) { if (s.k === 'line') continue; const k = JSON.stringify([s.f, s.on, s.path, s.spin]); if (!m.has(k)) m.set(k, { f: s.f, on: s.on, path: s.path, spin: s.spin, v: [], i: [], p: new Buf() }); shape(s, density, m.get(k)); }
  return [...m.values()].map(g => ({ ...g, p: g.p.done() }));
}
/** Ist ein Gerät mit Zeitfenster `on` [von, bis] (Sekunden in der Schleife, darf über das Ende laufen) zur Zeit t da? */
export const present = (s, t, loop) => { if (!s.on || !loop) return true; const x = ((t % loop) + loop) % loop, [a, b] = s.on; return a <= b ? x >= a && x < b : x >= a || x < b; };
/** Lage eines Geräts zur Zeit t: path [[Sekunde, x, y, z], …] verschiebt es (Wurf), spin dreht es so oft je Schleife um die x-Achse (Springseil). */
export function shifted(fr, s, t, loop) {
  if (!loop || (!s.path && !s.spin)) return fr; const x = ((t % loop) + loop) % loop; let { q, o } = fr;
  if (s.path) { const p = s.path, i = Math.max(1, p.findIndex(k => k[0] >= x) < 0 ? p.length - 1 : p.findIndex(k => k[0] >= x)), a = p[i - 1], b = p[i], u = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0] || 1))); o = V.add(o, Q.rot(q, V.mix(a.slice(1), b.slice(1), u))); }
  if (s.spin) q = Q.mul(q, Q.axis([1, 0, 0], 360 * s.spin * x / loop));
  return { q, o };
}
export const lines = props => props.filter(s => s.k === 'line');
