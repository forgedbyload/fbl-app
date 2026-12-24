// Biomechanische Prüfung aller Übungen: Gliedlängen, Gelenkbereiche, Standfestigkeit, Bodenkontakt, Hantelbahn.
import { solve, com, angle, L, V } from './skeleton.js';
import { EXERCISES, phase, duration, weights } from './exercises.js';
let bad = 0;
export function check(id) {
  const ex = EXERCISES[id], err = new Set(), T = duration(ex), N = 60; let prev, vmax = 0; const el = [999, 0], kn = [999, 0], hp = [999, 0], bal = [9, -9]; let anchor;
  for (let i = 0; i <= N; i++) {
    const pose = ex.pose(phase(ex, (i / N) * T * .99999)), J = solve(pose), db = weights(pose, J);
    if (J.miss > .002) err.add(`Ziel ${(J.miss * 100).toFixed(1)} cm ausser Reichweite`);
    for (const k of ['L', 'R']) {
      for (const [a, b, l] of [['shoulder', 'elbow', L.upper], ['elbow', 'grip', L.fore + L.hand], ['hip', 'knee', L.thigh], ['knee', 'ankle', L.shank]]) if (Math.abs(V.len(V.sub(J[a + k], J[b + k])) - l) > 1e-3) err.add(`Gliedlänge ${a}`);
      const e = angle(J['shoulder' + k], J['elbow' + k], J['grip' + k]), q = angle(J['hip' + k], J['knee' + k], J['ankle' + k]), h = angle(J.chest, J.pelvis, V.add(J.pelvis, V.sub(J['knee' + k], J['hip' + k])));
      el[0] = Math.min(el[0], e); el[1] = Math.max(el[1], e); kn[0] = Math.min(kn[0], q); kn[1] = Math.max(kn[1], q); hp[0] = Math.min(hp[0], h); hp[1] = Math.max(hp[1], h);
      if (e < 30) err.add('Ellbogen überbeugt'); if (q < 35) err.add('Knie überbeugt'); if (h < 40) err.add('Hüfte überbeugt');
      const bend = V.cross(V.sub(J['knee' + k], J['hip' + k]), V.sub(J['ankle' + k], J['knee' + k])); if (bend[0] < -.01) err.add('Knie beugt nach vorn'); // Kniescheibe zeigt nach vorn
      for (const j of ['elbow', 'knee', 'grip']) if (J[j + k][1] < .02) err.add(`${j} unter dem Boden`);
      if (ex.stand !== false && Math.abs(J['ankle' + k][1] - L.ankle) > .002 && id !== 'bulgarian-split-squat') err.add('Fuss nicht am Boden');
    }
    if (ex.stand !== false) { const c = com(J, db.map(d => [d.c, 12])), f = J.ankleL[2]; bal[0] = Math.min(bal[0], c[2] - f); bal[1] = Math.max(bal[1], c[2] - f); }
    const a = [J.ankleL, J.ankleR]; if (ex.bar) a.splice(0, 2, J.gripL, J.gripR); if (!ex.alternate) { anchor ??= a; if (a.some((p, n) => V.len(V.sub(p, anchor[n])) > .002)) err.add('Stützpunkt gleitet'); }
    if (prev) vmax = Math.max(vmax, V.len(V.sub(J.gripL, prev)) / (T / N)); prev = J.gripL;
  }
  if (ex.stand !== false && id !== 'bulgarian-split-squat' && (bal[0] < -.05 || bal[1] > .17)) err.add('Schwerpunkt ausserhalb der Standfläche');
  const r = a => a.map(v => Math.round(v)).join('–');
  return { err: [...err], text: `${id.padEnd(22)} Ellbogen ${r(el).padEnd(8)} Knie ${r(kn).padEnd(8)} Hüfte ${r(hp).padEnd(8)} Lot ${ex.stand === false ? '–'.padEnd(11) : bal.map(v => (v * 100).toFixed(0)).join('…').padEnd(8) + ' cm'} v ${vmax.toFixed(1)} m/s` };
}
for (const id of Object.keys(EXERCISES)) { const r = check(id); if (r.err.length) bad++; console.log(`${r.err.length ? '✖' : '✔'} ${r.text}${r.err.length ? `\n    ${r.err.join(', ')}` : ''}`); }
if (process.argv[1]?.endsWith('check.mjs')) process.exit(bad ? 1 : 0);
