// Rumpf: Crunch, Beinheben, Stütz (still und bewegt), Rollout, Seitstütz, Seitbeugen
import { Q, V, ball, band, box, cable, compile, cyl, dumbbells, kettlebell, lowest, medball, modeOf, oneDumbbell, plate, pose as misch, pullupBar, rep, rig, rope, stand, swissBall, barbell, com } from '../lib.mjs';
import { solve } from '../../../src/engine/pose.js';

// ── Rechenhilfen ──
/** Wie pose aus lib, aber wer von Ziel (at) auf Winkel (up, thigh) wechselt oder umgekehrt, beginnt das Glied neu */
const neu = (a, b) => { const o = { ...a }; for (const k of ['arms', 'armL', 'armR', 'legs', 'legL', 'legR']) if (o[k] && b?.[k] && ((o[k].at && (b[k].up || b[k].thigh)) || (b[k].at && (o[k].up || o[k].thigh)))) delete o[k]; return misch(o, b); };
const pose = (...l) => l.reduce(neu, {});
const RAD = Math.PI / 180, sin = a => Math.sin(a * RAD), cos = a => Math.cos(a * RAD), SD = ['L', 'R'];
const loese = p => { const c = compile(p); return solve(rig, c.a, modeOf(c.m)); };
const lies = (o, k) => k.split('.').reduce((a, x) => a?.[x], o) ?? 0, setze = (o, k, v) => { const l = k.split('.'), e = l.pop(); let a = o; for (const x of l) a = a[x] ??= {}; a[e] = v; };
/** Passt die Angaben free an, bis alle Reste f(sol) verschwinden (Zentimeter oder Grad). Anders als want auch für schräge Unterlagen, Bälle und Schlingen. */
function fit(p, free, f) {
  let [q, best] = suche(p, free, f); // bleibt die Suche stecken, von leicht verschobenen Stellen erneut beginnen
  for (let i = 0; i < 8 && best > .3; i++) { const v = structuredClone(q); free.forEach((k, j) => setze(v, k, lies(v, k) + Math.sin(i * 7.3 + j * 2.1) * (/^pos|\.at\./.test(k) ? .04 : /thigh|up|el|knee/.test(k) ? .1 : 6))); const [w, b] = suche(v, free, f); if (b < best) { q = w; best = b; } }
  if (best > 1.5) console.log(`rumpf.mjs: Rest ${best.toFixed(1)} bei ${free} (${f(loese(q)).map(x => x.toFixed(1))})`); return q;
}
function suche(p, free, f) {
  let q = structuredClone(p); const n = free.length, step = k => (/^pos|\.at\./.test(k) ? .003 : /thigh|\.up\.|\.el\.|knee\./.test(k) ? .02 : 1); let e = f(loese(q)), best = Math.hypot(...e), lam = .01;
  for (let it = 0; it < 60 && best > .04; it++) {
    const J = free.map(k => { const r = structuredClone(q); setze(r, k, lies(r, k) + step(k)); return f(loese(r)).map((x, i) => x - e[i]); });
    const A = J.map((a, i) => J.map((b, j) => a.reduce((s, x, k) => s + x * b[k], 0) + (i === j ? lam * (.2 + a.reduce((s, x) => s + x * x, 0)) : 0))), b = J.map(a => -a.reduce((s, x, k) => s + x * e[k], 0));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const m = A[j][i] / A[i][i]; for (let k = i; k < n; k++) A[j][k] -= m * A[i][k]; b[j] -= m * b[i]; }
    const d = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) d[i] = (b[i] - A[i].reduce((s, x, k) => s + (k > i ? x * d[k] : 0), 0)) / A[i][i];
    const r = structuredClone(q); free.forEach((k, i) => setze(r, k, lies(r, k) + Math.max(-10, Math.min(10, d[i])) * step(k))); const g = f(loese(r)), l = Math.hypot(...g);
    if (l < best) { q = r; e = g; best = l; lam = Math.max(1e-5, lam / 4); } else { lam *= 5; if (lam > 1e7) break; }
  }
  return [q, best];
}
/** Tiefster Hautpunkt in cm, quer zu einer um a Grad geneigten Unterlage (Fussende oben) */
const tief = (sol, teil, a = 0) => { if (!a) return lowest(sol, teil) * 100; const q = Q.axis([1, 0, 0], a); return lowest({ R: sol.R.map(r => Q.mul(q, r)), T: sol.T.map(t => Q.rot(q, t)) }, teil) * 100; };
/** Punkt des stehenden Körpers an einem Knochen in Weltkoordinaten */
const an = (sol, f, v) => { const i = rig.I[f]; return V.add(sol.T[i], Q.rot(sol.R[i], V.sub(v, rig.bones[i].h))); };
const richt = (sol, f, v) => Q.rot(sol.R[rig.I[f]], v);
const armLang = (sol, s, k = .995) => (V.len(V.sub(sol.J[s].wrist, sol.J[s].shoulder)) + sol.miss['arm' + s] - k * (rig.side.L.l1 + rig.side.L.l2)) * 100;
const beinLang = (sol, s, k = .997) => (V.len(V.sub(sol.J[s].ankle, sol.J[s].hip)) + sol.miss['leg' + s] - k * (rig.side.L.m1 + rig.side.L.m2)) * 100;
/** Beugung der Hüfte gegenüber dem Becken in Grad, stehend 0 */
const huefte = (sol, s) => { const t = Q.rot(Q.inv(sol.R[0]), V.sub(sol.J[s].knee, sol.J[s].hip)); return Math.atan2(t[2], -t[1]) / RAD; };
/** Offene Hände, deren Finger- und Handflächenrichtung in einem Knochen angegeben sind (linke Seite, rechts gespiegelt) */
const flach = (p, f, flat, palm, seiten = SD) => { const sol = loese(p), o = structuredClone(p); for (const s of seiten) { const m = v => richt(sol, f, [v[0] * (s === 'R' ? -1 : 1), v[1], v[2]]); o['arm' + s] = { ...(o['arm' + s] || {}), hand: { flat: m(flat), palm: m(palm) } }; } return o; };
const SPIEGEL = v => [-v[0], v[1], v[2]];
/** Haltung links und rechts vertauschen */
const spiegeln = p => {
  const o = structuredClone(p); if (o.pos) o.pos[0] *= -1; for (const k of ['yaw', 'roll', 'side', 'twist', 'tilt', 'turn']) if (o[k]) o[k] *= -1;
  const um = m => { if (!m) return m; const r = {}; for (const [k, v] of Object.entries(m)) r[k] = Array.isArray(v) ? SPIEGEL(v) : v && typeof v === 'object' ? um(v) : v; return r; };
  for (const g of ['arm', 'leg']) { const l = um(p[g + 'R']), r = um(p[g + 'L']); delete o[g + 'L']; delete o[g + 'R']; if (l) o[g + 'L'] = l; if (r) o[g + 'R'] = r; } return o;
};
const strich = (a, b) => ({ k: 'line', a, b });

// ── Rückenlage ──
const KOPF = { in: 'h', at: [.1, 1.61, -.015], el: [1, .1, -.25], grip: 'flat' };
const kopfhand = (p, seiten) => flach(p, 'head', [-.6, .5, -.63], [-.75, 0, .66], seiten);
/** Liegend, unterer Rücken am Boden */
const boden = (p, h = 0) => fit(p, ['pos.1'], s => [tief(s, 'trunk') - h * 100 + .8]);
const LIEGEN = { pos: [0, .1, 0], lean: -93, flex: 9, nod: 12, legs: { at: [.12, 0, .5], out: 4 }, arms: KOPF };
const lage = (...a) => boden(pose(LIEGEN, ...a));
const SCHEIBE = { in: 'c', at: [.085, 1.32, .178], el: [1, -.5, .1], grip: 'flat' }, aufScheibe = p => flach(p, 'spine01', [-.9, .4, .05], [0, 0, -1]), scheibe = () => plate('spine01', [0, 0, 1], .15, [0, 1.31, .155]);
/** Last auf der Brust: [Arme, Geräte] */
const brustlast = eq => ({ pl: [SCHEIBE, scheibe()], d1: [{ in: 'c', at: [.1, 1.33, .185], el: [.8, -.7, .1], hand: { ax: [0, 1, 0] } }, oneDumbbell('x')], mb: [{ in: 'c', at: [.13, 1.31, .22], el: [.8, -.7, 0], hand: 0, grip: 'loose' }, medball('spine01', .12, [0, 1.31, .235])] }[eq]);
/** Wirbel für Wirbel auf- und abrollen: Zuerst hebt sich der Kopf, dann der Brustkorb, das Becken kippt zuletzt; abwärts legt sich der Kopf zuletzt ab. P baut die Haltung aus den Rumpfwinkeln. */
const aufrollen = (P, a, b) => { const z = (l, f, nod) => P({ ...b, lean: a.lean + (b.lean - a.lean) * l, flex: a.flex + (b.flex - a.flex) * f, twist: (b.twist || 0) * f, nod }); return { keys: [P(a), z(.12, .34, b.nod + 5), P(b), z(.4, .45, b.nod + 2)], time: [[.2, .42], [0, .5], [.25, .6], [0, .55]], via: [0, 1, 0, 1], still: 2 }; };
const FLACH = { lean: -93, flex: 9, nod: 4 };
const crunch = eq => { const l = brustlast(eq), a = l ? { arms: l[0] } : {}, k = p => (eq === 'pl' ? aufScheibe(p) : l ? p : kopfhand(p)); return { ...aufrollen(q => k(lage(a, q)), FLACH, { lean: -97, flex: 41, nod: 12 }), cam: [65, 12], props: l ? l[1] : [] }; };
const TISCH = { legs: { thigh: [.08, 1, .05], in: 'w', bend: 88, knee: [0, .3, -1], toes: 10 } };
const beineHoch = () => { return { ...aufrollen(q => kopfhand(lage(TISCH, q)), { ...FLACH, lean: -95 }, { lean: -99, flex: 42, nod: 12 }), cam: [65, 12] }; };
const zehen = () => { const l = { legs: { thigh: [.04, 1, .02], in: 'w', bend: 5, knee: [0, 0, -1], toes: 5 } }, arm = z => ({ arms: { up: [-.02, z, 1], bend: 6, hand: 0, grip: 'flat' } }); return { keys: [lage(l, { lean: -95 }, arm(.02)), lage(l, { lean: -101, flex: 56, nod: 12 }, arm(.42))], time: rep(.9, .2, 1, .2), cam: [65, 10] }; };
const fahrrad = () => {
  const re = { legL: { thigh: [.06, .93, -.12], bend: 118, knee: [0, .4, -1], in: 'w', toes: 25 }, legR: { thigh: [-.05, .34, 1], bend: 8, knee: [0, 1, -.3], in: 'w', toes: 30 } }, a = kopfhand(lage(re, { lean: -98, flex: 46, twist: 38, nod: 12 }));
  return { keys: [a, spiegeln(a)], time: [[.12, .75], [.12, .75]], cam: [55, 16], still: 0 };
};
const schraeg = () => { // linker Knöchel auf dem rechten Knie, rechter Ellbogen führt zum linken Knie
  const b = { legL: { thigh: [.62, .6, .5], in: 'w', bend: 92, knee: [1, .5, 0], toes: 0 }, legR: { at: [-.12, 0, .46], out: 0 }, armL: { at: [.62, .01, -.22], el: [0, -.3, 1], in: 'w', hand: { flat: [1, 0, .1], palm: [0, -1, 0] }, grip: 'flat' } };
  return { ...aufrollen(q => kopfhand(lage(b, q), ['R']), FLACH, { lean: -96, flex: 42, twist: 34, nod: 10 }), cam: [35, 24] };
};
const fersen = () => {
  const a = lage({ lean: -96, flex: 36, nod: 14, side: 0, legs: { at: [.16, 0, .4], out: 8 }, arms: { up: [.34, -1, .42], bend: 6, el: [1, 0, -.2], hand: 0, grip: 'flat' } }), b = lage(a, { side: -24 }), c = lage(a, { side: 24 });
  return { keys: [b, a, c, a], time: [[.15, .5], [0, .5], [.15, .5], [0, .5]], via: [0, 1, 0, 1], cam: [28, 34], still: 0 };
};
const situp = eq => { const l = brustlast(eq), a = l ? { arms: l[0] } : {}, k = p => (eq === 'pl' ? aufScheibe(p) : l ? p : kopfhand(p)), F = { legs: { at: [.13, 0, .5] } }, mitte = k(lage(F, a, { lean: -72, flex: 46, nod: 14 })); return { keys: [k(lage(F, a)), mitte, k(lage(F, a, { lean: -20, flex: 34, nod: 6 })), mitte], time: [[.2, .5], [0, .55], [.15, .65], [0, .6]], via: [0, 1, 0, 1], still: 2, cam: [65, 10], props: l ? l[1] : [] }; };
// Schrägbank: Kopf unten, Knie über der Kante, Rolle auf dem Spann. Liegefläche verläuft durch y = h bei z = 0
const brett = (a, h, von, bis, w = .15) => { const d = [0, sin(a), cos(a)], n = [0, cos(a), -sin(a)], P = (t, u = 0) => V.add([0, h, 0], V.add(V.mul(d, t), V.mul(n, u))); return { P, props: [box(P((von + bis) / 2, -.035), [w, .035, (bis - von) / 2], { r: [-a, 0, 0] }), cyl([0, 0, P(bis)[2] - .1], P(bis - .1, -.07), .025), cyl([0, 0, P(von)[2] + .15], P(von + .15, -.07), .025), ...[P(bis)[2] - .1, P(von)[2] + .15].map(z => box([0, .02, z], [.24, .02, .03]))] }; };
const schraegSitup = eq => {
  const A = 20, H = .6, b = brett(A, H, -.86, .36), l = brustlast(eq), k = p => (eq === 'pl' ? aufScheibe(p) : l ? p : kopfhand(p)), B = { arms: l ? l[0] : KOPF, legs: { thigh: [.05, sin(A) + .06, cos(A)], in: 'w', bend: 82, knee: [0, 1, .3], toes: -5 } };
  const lg = q => fit(pose(LIEGEN, B, q), ['pos.1'], s => [tief(s, 'trunk', A) - H * cos(A) * 100 + 1.2]), m = k(lg({ lean: -92, flex: 46, nod: 14 })), s = loese(lg({ lean: -90 - A })).J, f = s.L.ankle, u = V.norm(V.sub(s.L.ankle, s.L.knee)), r = V.add(V.add(f, V.mul(u, -.07)), [0, u[2] * .1, -u[1] * .1]);
  return { keys: [k(lg({ lean: -90 - A - 2 })), m, k(lg({ lean: -36, flex: 36, nod: 6 })), m], time: [[.2, .55], [0, .6], [.15, .7], [0, .65]], via: [0, 1, 0, 1], still: 2, cam: [65, 8], props: [b.props, cyl([-.28, r[1], r[2]], [.28, r[1], r[2]], .045), cyl(b.P(.3, -.05), [0, r[1], r[2]], .02), l ? l[1] : []] };
};
const LANG = { arms: { up: [.12, 1, -.1], bend: 6, el: [1, 0, 0], hand: 0, grip: 'flat' } };
const klapp = () => { const a = lage({ arms: LANG.arms, lean: -96, flex: 10, legs: { thigh: [.05, .1, 1], in: 'w', bend: 5, knee: [0, 1, 0], toes: 35 } }), b = lage({ arms: { up: [.02, .22, 1] }, lean: -52, flex: 42, nod: 4, legs: { thigh: [.04, 1, .72], in: 'w', bend: 6, knee: [0, .6, -1], toes: 35 } }); return { keys: [a, pose(a, b)], time: rep(.95, .15, 1.1, .2), cam: [70, 8] }; };
const klappKnie = () => { const a = lage({ arms: LANG.arms, lean: -96, flex: 10, legs: { thigh: [.05, .1, 1], in: 'w', bend: 5, knee: [0, 1, 0], toes: 30 } }), b = lage({ arms: { up: [.28, -.45, 1], bend: 8 }, lean: -44, flex: 40, nod: 2, legs: { thigh: [.05, 1, .35], in: 'w', bend: 112, knee: [0, 1, 0], toes: 20 } }); return { keys: [a, pose(a, b)], time: rep(.9, .15, 1, .2), cam: [70, 8] }; };
const klappEin = () => {
  const unten = { thigh: [.05, .02, 1], in: 'w', bend: 4, knee: [0, 1, 0], toes: 20 }, r = m => ({ ...m, thigh: SPIEGEL(m.thigh) }), a = lage({ lean: -93, flex: 4, arms: LANG.arms, legL: unten, legR: r(unten) });
  const b = pose(a, lage({ lean: -62, flex: 44, nod: 4, arms: { up: [-.04, .15, 1] }, legL: { ...unten, thigh: [.0, 1, .85], knee: [0, .85, -1] }, legR: r(unten) }), {}); return { keys: [a, b, a, spiegeln(b)], time: [[.15, .85], [.12, 1], [.15, .85], [.12, 1]], cam: [70, 10] };
};
const mcgill = () => { // linke Hand unter der Lendenwirbelsäule, rechtes Bein gestreckt
  const b = { lean: -88, flex: 0, legL: { at: [.12, 0, .45], out: 3 }, legR: { thigh: [-.05, .05, 1], in: 'w', bend: 3, knee: [0, 1, 0], toes: 10 }, armL: { in: 'w', at: [.06, .012, -.17], el: [1, .35, -.2], hand: { flat: [-1, 0, .1], palm: [0, -1, 0] }, grip: 'flat' }, armR: { in: 'w', at: [-.42, .01, .1], el: [-1, 0, -.2], hand: { flat: [-.1, 0, 1], palm: [0, -1, 0] }, grip: 'flat' } };
  return { keys: [lage(b), lage(b, { flex: 13, nod: 8 })], time: [[.3, .7], [1.6, .8]], cam: [70, 10] };
};
// ── Crunch am Gerät ──
const ROLLZEIT = { time: [[.2, .45], [0, .5], [.25, .65], [0, .6]], via: [0, 1, 0, 1], still: 2 };
/** Knien, Oberschenkel um a Grad nach hinten geneigt (Hüfte hinter den Knien), Unterschenkel am Boden */
const knie = (a, w = .06) => ({ legs: { thigh: [w, -cos(a), sin(a)], in: 'w', bend: 91 + a, knee: [0, 0, 1], toes: 68 } });
const kabelKnie = () => {
  const A = [0, 2.1, .75], arm = { arms: { in: 'h', at: [.115, 1.6, .1], el: [.35, -1, .6], hand: { ax: [0, 1, .2] } } }, h = p => { const s = loese(p), o = structuredClone(p); o.arms.hand = { ax: richt(s, 'head', [0, 1, .15]) }; return o; };
  const a = h(fit(pose({ pos: [0, .5, 0], lean: 14, flex: 10, nod: 5 }, knie(10), arm), ['pos.1'], s => [tief(s, 'shins')])), b = h(fit(pose({ pos: [0, .5, -.05], lean: 34, flex: 66, nod: 20 }, knie(18), arm), ['pos.1', 'pos.2'], s => [tief(s, 'shins'), (s.J.L.knee[2] - loese(a).J.L.knee[2]) * 100])), m = h(fit(pose(mitte(a, b, .45), { lean: 17, nod: 20 }), ['pos.1', 'pos.2'], s => [tief(s, 'shins'), (s.J.L.knee[2] - loese(a).J.L.knee[2]) * 100])); return { keys: [a, m, b, m], ...ROLLZEIT, cam: [70, 8], anchored: true, props: [cable(A, 'mid', { handle: false }).slice(1), rope(A)] };
};
const kabelStand = () => { // Rücken zum Turm, Seil neben den Ohren
  const A = [0, 2.1, -.6], arm = { arms: { in: 'h', at: [.13, 1.57, .07], el: [.35, -1, .6], hand: { ax: [0, 1, -.3] } } }, h = p => { const s = loese(p), o = structuredClone(p); o.arms.hand = { ax: richt(s, 'head', [0, 1, -.35]) }; return o; }, B = pose(stand(.14, 8), { legs: { at: [.14, 0, .05] } }, arm);
  const bein = (q, y) => h(fit(pose(B, q), ['pos.1'], s => [beinLang(s, 'L', y)])); return { keys: [bein({ lean: 2, flex: 4, pos: [0, .93, .02] }, .99), bein({ lean: 4, flex: 34, nod: 18, pos: [0, .92, -.02] }, .985), bein({ lean: 14, flex: 64, nod: 18, pos: [0, .9, -.06] }, .975), bein({ lean: 4, flex: 34, nod: 18, pos: [0, .92, -.02] }, .985)], ...ROLLZEIT, cam: [62, 8], anchored: true, props: [cable(A, 'mid', { handle: false }).slice(1), rope(A)] };
};
const ballCrunch = () => { // unterer Rücken auf dem Ball, Oberschenkel fast waagrecht, Füsse unter den Knien
  const c = [0, .3, 0], W = ['spine04', 'spine03', 'spine02'], P = q => kopfhand(fit(pose({ pos: [0, .59, .22], legs: { at: [.16, 0, .6], out: 6 }, arms: KOPF }, q), ['lean'], s => [(Math.min(...W.map(w => V.len(V.sub(s.T[rig.I[w]], c)))) - .335) * 100]));
  return { ...aufrollen(P, { lean: -56, flex: -34, nod: -4 }, { lean: -60, flex: 12, nod: 14 }), cam: [68, 10], props: swissBall(c) };
};
const maschine = () => { // Drehpunkt auf Bauchhöhe, Griffe neben dem Kopf
  const S = .5, B = { pos: [0, S + .09, 0], legs: { at: [.13, 0, .44], out: 4 }, arms: { in: 'c', at: [.24, 1.5, .17], el: [.35, -.6, 1], hand: 0 } }, P = q => fit(pose(B, q), ['pos.1'], s => [tief(s, 'glutes') - S * 100 + 1.5]), D = [.3, S + .22, .0], f = 'spine01';
  return { keys: [P({ lean: -8, flex: 4 }), P({ lean: 4, flex: 58, nod: 12 })], time: rep(1, .25, 1.3, .2), cam: [58, 8], props: [box([0, S - .035, .05], [.2, .035, .21]), box([0, S / 2 - .04, .02], [.04, S / 2 - .035, .04]), box([0, .02, .02], [.24, .02, .3]), box([0, S + .27, -.2], [.15, .2, .03], { r: [-8, 0, 0] }), box([0, .5, -.27], [.03, .5, .03]), box([0, 1.33, .16], [.19, .05, .035], { f }), ...[1, -1].flatMap(s => [cyl([s * .23, 1.43, .17], [s * .23, 1.58, .17], .014, { f }), cyl([s * .23, 1.58, .17], [s * .3, 1.6, .06], .014, { f }), cyl([s * .3, 1.6, .06], [s * .3, 1.2, .02], .016, { f }), strich([f, s * .3, 1.2, .02], ['w', s * D[0], D[1], D[2]]), box([s * .3, S + .1, 0], [.02, .13, .03])])] };
};

// ── Beinheben liegend ──
const SEITLICH = { arms: { at: [.25, .012, .1], el: [1, .1, -.1], in: 'w', hand: { flat: [0, 0, 1], palm: [0, -1, 0] }, grip: 'flat' } };
/** Gestreckte Beine, a Grad über dem Boden, w seitlich */
const lang = (a, w = .05, toes = 25) => ({ thigh: [w, sin(a), cos(a)], in: 'w', bend: 4, knee: [0, cos(a), -sin(a)], toes });
const beinheben = () => ({ keys: [lage(SEITLICH, { lean: -96, flex: 11, nod: 4, legs: lang(7) }), lage(SEITLICH, { lean: -104, flex: 20, nod: 4, legs: lang(88) })], time: rep(1.1, .15, 1.6, .15), cam: [75, 10] });
/** Oberer Rücken bleibt liegen, das Becken rollt ab: Kontakt am Rücken, Nacken an fester Stelle */
const rollen = (p, nacken, a = 0, h = 0) => fit(p, ['pos.1', 'pos.2'], s => [tief(s, 'trunk', a) - h * 100 * cos(a) + .8, (s.T[rig.I.neck01][2] - nacken) * 100]);
const reverse = () => { const a = lage(SEITLICH, TISCH, { lean: -95, flex: 8, nod: 4 }), n = loese(a).T[rig.I.neck01][2]; return { keys: [a, rollen(pose(a, { lean: -132, flex: 46, pos: [0, .2, 0], legs: { thigh: [.08, .85, -.52], bend: 100, knee: [0, -.3, -1] } }), n)], time: rep(1, .2, 1.3, .2), cam: [75, 10] }; };
const reverseSchraeg = () => {
  const A = -22, H = .62, b = brett(A, H, -.86, .12), g = b.P(-.8, .05), n = [0, cos(A), -sin(A)], d = [0, sin(A), cos(A)], q = pose({ pos: [0, H + .1, 0], lean: -90 - A - 5, flex: 9, nod: 6, arms: { at: [.13, g[1], g[2]], el: [1, .5, -.2], hand: 'over' }, legs: { thigh: [.08, n[1], n[2]], in: 'w', bend: 88, knee: [0, -d[1], -d[2]], toes: 10 } });
  const a = fit(q, ['pos.1'], s => [tief(s, 'trunk', A) - H * cos(A) * 100 + 1]), z = loese(a).T[rig.I.neck01][2];
  return { keys: [a, rollen(pose(a, { lean: -136 - A, flex: 50, pos: [0, H + .2, -.04], legs: { thigh: [.08, .85, -.35], bend: 100, knee: [0, -.3, -1] } }), z, A, H)], time: rep(1, .2, 1.3, .2), cam: [75, 8], props: [b.props, cyl([-.24, g[1], g[2]], [.24, g[1], g[2]], .018), cyl([0, g[1], g[2]], b.P(-.8, -.05), .018)] };
};
const flattern = () => { const a = lage(SEITLICH, { lean: -98, flex: 18, nod: 12, legL: lang(26, .05, 35), legR: lang(9, -.05, 35) }); return { keys: [a, pose(a, { legL: lang(9, .05, 35), legR: lang(26, -.05, 35) })], time: [[0, .32], [0, .32]], cam: [70, 12], still: 0 }; };
const scheren = () => {
  const a = lage(SEITLICH, { lean: -98, flex: 18, nod: 12, legL: lang(24, .34, 30), legR: lang(24, -.34, 30) }), x = (l, h) => pose(a, { legL: lang(l, -.03, 30), legR: lang(h, .03, 30) });
  return { keys: [a, x(33, 16), a, x(16, 33)], time: [[0, .45], [.05, .45], [0, .45], [.05, .45]], cam: [38, 30] };
};
const kreisen = () => { const B = pose(SEITLICH, { lean: -99, flex: 14, nod: 4 }), k = (a, x) => { const g = lang(a, 0, 30); return lage(B, { legL: { ...g, thigh: [x + .03, sin(a), cos(a)] }, legR: { ...g, thigh: [x - .03, sin(a), cos(a)] } }); }; return { keys: [k(72, 0), k(45, .42), k(16, 0), k(45, -.42)], time: [[0, .7], [0, .7], [0, .7], [0, .7]], via: [1, 1, 1, 1], cam: [48, 20], still: 1 }; };
const absenken = () => { const a = lage(SEITLICH, { lean: -98, flex: 11, nod: 4, legL: lang(86), legR: lang(86, -.05) }); return { keys: [a, pose(a, { legR: lang(6, -.05) })], time: rep(1.5, .15, 1, .2), cam: [75, 10] }; };
const drache = () => { // nur Schultern und Kopf liegen auf der Bank
  const h = .45, B = { pos: [0, .8, .3], flex: 6, arms: { at: [.165, h - .03, -.66], el: [.5, 1, -.4], hand: { ax: [0, 0, -1] } }, legs: { thigh: [.02, -1, .0], bend: 3, toes: 35 } }, k = (l, n) => fit(pose(B, { lean: l, nod: n }), ['pos.1', 'pos.2'], s => [tief(s, 'trunk') - h * 100 + 1.2, (s.T[rig.I.neck01][2] + .52) * 100]);
  return { keys: [k(-158, 50), k(-104, 14)], time: rep(1.7, .15, 1.2, .25), cam: [75, 8], props: [box([0, h - .035, -.42], [.145, .035, .5]), ...[-.78, -.06].flatMap(z => [box([0, h / 2 - .03, z], [.025, h / 2 - .04, .025]), box([0, .02, z], [.22, .02, .028])])] };
};
const sitzTuck = () => { const h = .45, B = { pos: [0, h + .09, .02], arms: { at: [.165, h - .03, -.24], el: [.3, .1, -1], hand: { ax: [0, 0, 1] } } }, k = q => fit(pose(B, q), ['pos.1'], s => [tief(s, 'glutes') - h * 100 + 1.4]); return { keys: [k({ lean: -42, flex: 10, nod: 8, legs: lang(-6, .04, 25) }), k({ lean: -28, flex: 30, nod: 6, legs: { thigh: [.05, .78, .8], in: 'w', bend: 118, knee: [0, 1, 0], toes: 15 } })], time: rep(.9, .2, 1.1, .2), cam: [70, 8], props: [box([0, h - .035, -.42], [.145, .035, .54]), ...[-.8, -.04].flatMap(z => [box([0, h / 2 - .03, z], [.025, h / 2 - .04, .025]), box([0, .02, z], [.22, .02, .028])])] }; };
// ── Beinheben hängend und am Barren ──
const HANG = { pos: [0, 1.25, 0], arms: { at: [.24, 2.25, 0], el: [.7, -.3, .6], hand: 'over' }, legs: { thigh: [.03, -1, .03], in: 'w', bend: 8, knee: [0, .2, 1], toes: 25 } };
/** Hang: Arme gestreckt, Schwerpunkt unter der Stange */
const hang = (...q) => fit(pose(HANG, ...q), ['pos.1', 'pos.2'], s => [armLang(s, 'L'), com(s)[2] * 100]);
const ZUG = [[.25, .5], [0, .5], [.2, .65], [0, .7]]; // die Beine heben zuerst, das Becken rollt am Schluss ein
const haengend = art => () => {
  const a = hang({ flex: 3 }), S = { time: ZUG, via: [0, 1, 0, 1], still: 2, cam: [62, 4], air: true, props: pullupBar(2.25) };
  if (art === 'schraeg') { // Becken dreht zur Seite, der Brustkorb bleibt zur Stange gerichtet
    const c = cos(42), s = sin(42), dir = (x, y, z) => [x * c + z * s, y, z * c - x * s], m = { ...HANG.legs, bend: 108, toes: 15, knee: dir(0, 1, 0) }, u = pose(a, { legL: HANG.legs, legR: { ...HANG.legs, thigh: SPIEGEL(HANG.legs.thigh) } });
    const k = fit(pose(HANG, { yaw: 42, twist: -42, side: 8, roll: 4, lean: -24, flex: 28, nod: 6, legL: { ...m, thigh: dir(.05, .42, 1) }, legR: { ...m, thigh: dir(-.05, .42, 1) } }), ['pos.0', 'pos.1', 'pos.2', 'roll'], s => [armLang(s, 'L', .985), armLang(s, 'R', .985), com(s)[0] * 100, com(s)[2] * 100]);
    return { ...S, keys: [u, k, u, spiegeln(k)], time: [[.2, .95], [.15, 1.2], [.2, .95], [.15, 1.2]], via: undefined, still: 1, cam: [28, 4] };
  }
  if (art === 'knie') { const m = hang({ lean: -9, flex: 10, nod: 4, legs: { thigh: [.05, -.5, 1], bend: 88, knee: [0, 1, .3], toes: 15 } }); return { ...S, keys: [a, m, hang({ lean: -30, flex: 32, nod: 6, legs: { thigh: [.05, .42, 1], bend: 112, knee: [0, 1, 0], toes: 15 } }), m] }; }
  if (art === 'bein') { const m = hang({ lean: -11, flex: 9, nod: 4, legs: { thigh: [.03, -.85, 1], bend: 7, knee: [0, 1, .3] } }); return { ...S, keys: [a, m, hang({ lean: -34, flex: 30, nod: 4, legs: { thigh: [.03, .12, 1], bend: 5, knee: [0, 1, 0] } }), m] }; }
  const W = { arms: { at: [.3, 2.25, 0] } }, m = hang(W, { lean: -40, flex: 34, nod: 4, legs: { thigh: [0, .15, 1], bend: 5, knee: [0, 1, 0] } });
  const b = fit(pose(HANG, W, { pos: [0, 1.5, -.35], lean: -92, flex: 62, nod: 8, legs: { thigh: [-.01, 1, .35], bend: 7, knee: [0, .4, -1], toes: 30 } }), ['pos.1', 'pos.2', 'lean', 'flex', 'legs.thigh.2'], s => [armLang(s, 'L'), com(s)[2] * 100, (s.J.L.toe[1] - 2.2) * 100, (s.J.L.toe[2] - .03) * 100, (huefte(s, 'L') - 118) / 3]);
  return { ...S, keys: [hang(W, { flex: 3 }), m, b, m], time: [[.2, .5], [0, .5], [.1, .6], [0, .65]], via: [0, 1, 0, 1], still: 2 };
};
const barren = bein => () => { // Unterarme auf den Polstern, Rücken an der Lehne
  const h = 1.24, B = { pos: [0, 1.1, 0], arms: { at: [.24, h + .055, .3], el: [.1, -1, -.2], hand: { ax: [0, 1, 0] } }, legs: HANG.legs }, k = q => fit(pose(B, q), ['pos.1', 'arms.at.2'], s => [(s.J.L.elbow[1] - h - .047) * 100, (s.J.L.elbow[2] - s.J.L.shoulder[2]) * 100]), a = k({});
  const b = k(bein ? { lean: -26, flex: 26, nod: 4, legs: { thigh: [.03, .1, 1], bend: 5, knee: [0, 1, 0] }, pos: [0, 1.1, .03] } : { lean: -28, flex: 32, nod: 6, legs: { thigh: [.05, .42, 1], bend: 112, knee: [0, 1, 0], toes: 15 }, pos: [0, 1.1, .04] }), z = a.arms.at[2];
  const m = k(bein ? { lean: -8, flex: 8, nod: 4, legs: { thigh: [.03, -.85, 1], bend: 7, knee: [0, 1, .3] }, pos: [0, 1.1, .01] } : { lean: -8, flex: 10, nod: 4, legs: { thigh: [.05, -.5, 1], bend: 88, knee: [0, 1, .3], toes: 15 }, pos: [0, 1.1, .01] }), fest = p => pose(p, { arms: { at: a.arms.at } });
  return { keys: [a, fest(m), fest(b), fest(m)], time: ZUG, via: [0, 1, 0, 1], still: 2, cam: [58, 6], air: true, props: [box([0, 1.2, -.19], [.16, .3, .03]), ...[1, -1].flatMap(s => [box([s * .25, h - .03, .12], [.055, .03, .19]), cyl([s * .24, h - .02, z], [s * .24, h + .13, z], .016), cyl([s * .25, h - .05, .24], [s * .25, h - .05, -.24], .02), cyl([s * .25, .03, -.24], [s * .25, h + .2, -.24], .025), cyl([s * .25, .03, -.3], [s * .25, .03, .4], .025)]), cyl([-.25, 1.2, -.24], [.25, 1.2, -.24], .02)] };
};
// ── Stütz ──
const HANDFLACH = { flat: [.08, 0, 1], palm: [0, -1, 0] }, HOCH = { pos: [0, .45, 0], lean: 72, nod: -8, arms: { at: [.2, 0, .47], el: [.7, 0, -.7], hand: HANDFLACH }, legs: { at: [.09, .01, -.95], heel: 66, knee: [0, -1, .3] } };
const ueber = (s, sd = 'L') => (s.J[sd].shoulder[2] - s.J[sd].wrist[2]) * 100;
/** Hoher Stütz in gerader Linie, Schultern über den Händen */
const hoch = (...q) => fit(pose(HOCH, ...q), ['pos.1', 'pos.2', 'lean', 'legs.at.2'], s => [armLang(s, 'L'), ueber(s), beinLang(s, 'L'), huefte(s, 'L') - 1]);
/** Gestreckte Arme, Schultern dz cm vor den Händen, Becken in vorgegebener Neigung */
const gestuetzt = (p, dz, free = [], f = () => []) => fit(p, ['pos.1', 'pos.2', ...free], s => [armLang(s, 'L'), ueber(s) - dz, ...f(s)]);
// Fussschlaufe unter dem Rist, Aufhängung oben bei z
const SCHLAUFE = [.2, .115, .075], schlaufen = (y, z) => ['L', 'R'].flatMap(s => { const g = s === 'L' ? 1 : -1, f = 'foot.' + s; return [cyl([g * .145, .115, .08], [g * .255, .115, .08], .014, { f }), ...[.145, .255].map(x => strich(['w', g * .12, y, z], [f, g * x, .115, .08]))]; });
const riemen = (s, y, z, l) => (V.len(V.sub(an(s, 'foot.L', SCHLAUFE), [.12, y, z])) - l) * 100;
/** Zwischenhaltungen, in denen Hände, Schlingen oder Ball ihre Lage genau halten: hin über drei Stellen und gleich zurück */
const gefuehrt = (a, b, f) => { const m = [.22, .5, .78].map(t => f(mitte(a, b, t))); return { keys: [a, ...m, b, ...[...m].reverse()], time: [[.2, .4], [0, .22], [0, .22], [0, .4], [.2, .45], [0, .26], [0, .26], [0, .45]], via: [0, 1, 1, 1, 0, 1, 1, 1], still: 4 }; };
const imSeil = pike => () => {
  const Y = 2.2, L = 1.98, B = pose(HOCH, { lean: 84, legs: { thigh: [.03, -1, 0], in: 'p', bend: 4, knee: [0, .2, 1], toes: 20 } }), Z = -.72, a = fit(B, ['pos.1', 'pos.2', 'lean'], s => [armLang(s, 'L'), ueber(s), riemen(s, Y, Z, L)]);
  const b = pike ? fit(pose(a, { pos: [0, .95, -.02], lean: 128, flex: 14, nod: 4, legs: { thigh: [.03, -.4, 1], bend: 5, knee: [0, 1, .4] } }), ['pos.1', 'pos.2', 'lean', 'legs.thigh.1'], s => [armLang(s, 'L'), ueber(s) + 3, riemen(s, Y, Z, L), huefte(s, 'L') - 82])
    : fit(pose(a, { pos: [0, .62, -.1], lean: 78, flex: 44, nod: -14, legs: { thigh: [.05, .3, 1], bend: 118, toes: 15, knee: [0, 1, .3] } }), ['pos.1', 'pos.2', 'legs.thigh.1', 'legs.bend', 'lean'], s => [armLang(s, 'L'), ueber(s) + 1, riemen(s, Y, Z, L), (s.J.L.ankle[1] - s.J.L.knee[1]) * 100 - 3]);
  const halten = q => fit(q, ['pos.1', 'pos.2', pike ? 'lean' : 'legs.bend'], s => [armLang(s, 'L'), ueber(s), riemen(s, Y, Z, L)]);
  return { ...gefuehrt(a, b, halten), cam: [62, 10], props: schlaufen(Y, Z) };
};
/** Punkt in Ruhelage eines Knochens zu einem Weltpunkt */
const inKnochen = (sol, f, p) => { const i = rig.I[f]; return V.add(rig.bones[i].h, Q.rot(Q.inv(sol.R[i]), V.sub(p, sol.T[i]))); };
const aufBall = pike => () => { // Spann liegt auf dem Ball, der Ball rollt mit den Füssen
  const R = .27, B = pose(HOCH, { lean: 92, legs: { thigh: [.0, -1, 0], in: 'p', bend: 4, knee: [0, .2, 1], toes: 62 } }), a = fit(B, ['pos.1', 'pos.2', 'lean'], s => [armLang(s, 'L'), ueber(s), (an(s, 'foot.L', [.2, .1, .05])[1] - 2 * R - .012) * 100]), sa = loese(a), p = an(sa, 'foot.L', [.2, .1, .05]), c = inKnochen(sa, 'foot.L', [0, R, p[2]]), mitte_ = s => (an(s, 'foot.L', c)[1] - R) * 100;
  const b = pike ? fit(pose(a, { pos: [0, 1.1, -.05], lean: 138, flex: 14, nod: 4, legs: { thigh: [.0, -.3, 1], bend: 5, toes: 48, knee: [0, 1, .4] } }), ['pos.1', 'pos.2', 'lean', 'legs.thigh.1'], s => [armLang(s, 'L'), ueber(s) + 2, mitte_(s), huefte(s, 'L') - 82])
    : fit(pose(a, { pos: [0, .88, .12], lean: 94, flex: 50, nod: -14, legs: { thigh: [.02, .5, .8], bend: 118, toes: 60, knee: [0, 1, .3] } }), ['pos.1', 'pos.2', 'legs.thigh.1', 'legs.bend', 'lean'], s => [armLang(s, 'L'), ueber(s) + 1, mitte_(s), (s.J.L.knee[1] - s.J.L.ankle[1]) * 100 + 7]);
  const halten = q => fit(q, ['pos.1', 'pos.2', pike ? 'lean' : 'legs.bend'], s => [armLang(s, 'L'), ueber(s), mitte_(s)]);
  return { ...gefuehrt(a, b, halten), cam: [62, 10], props: [ball(c, R, { f: 'foot.L' })] };
};
/** Gleitscheiben unter den Fussballen */
const scheiben = () => [['toes.L', 1], ['toes.R', -1]].map(([f, g]) => cyl([g * .21, -.014, .14], [g * .21, .002, .14], .1, { f }));
const gleiten = () => { const a = hoch({ legs: { at: [.09, .013, -.95] } }), b = gestuetzt(pose(a, { pos: [0, .55, -.1], lean: 66, flex: 42, nod: -14, legs: { at: [.09, .013, -.34], heel: 70, knee: [0, 0, 1] } }), 1); return { ...gefuehrt(a, b, q => fit(q, ['pos.1', 'pos.2', 'lean'], s => [armLang(s, 'L'), ueber(s), Math.max(0, .19 - s.J.L.knee[1]) * 100])), cam: [62, 12], props: scheiben() }; }; // die Hüfte steigt früh, damit die Knie frei unter dem Körper durchkommen

// ── Unterarmstütz und Halteübungen ──
const FAUST = { ax: [0, 1, 0] }, UNTER = { pos: [0, .3, 0], lean: 80, nod: -6, arms: { at: [.18, .054, .8], el: [.15, -1, 0], hand: FAUST, grip: 'fist' }, legs: { at: [.09, .01, -.95], heel: 66, knee: [0, -1, .3] } };
const ellbogen = (s, dz = 0, h = 0, sd = 'L') => [(s.J[sd].elbow[1] - h) * 100 - 4.6, (s.J[sd].elbow[2] - s.J[sd].shoulder[2]) * 100 - dz];
/** Unterarmstütz in gerader Linie; dz: Ellbogen so viele cm vor der Schulter, hg: Streckung der Hüfte */
const unter = (p = {}, dz = 0, hg = 1, h = 0) => fit(pose(UNTER, p), ['pos.1', 'pos.2', 'lean', 'legs.at.2'], s => [...ellbogen(s, dz, h), beinLang(s, 'L'), huefte(s, 'L') - hg]);
const halt = (p, cam = [62, 10], o = {}) => ({ keys: [p], cam, ...o });
const plank = eq => halt(unter(), undefined, { props: eq === 'pl' ? plate('spine02', [0, .02, 1], .17, [0, 1.17, -.122]) : [] });
const knieStuetz = () => halt(fit(pose(UNTER, { lean: 70, legs: { thigh: [.05, -1, .02], in: 'p', bend: 72, knee: [0, 0, 1], toes: 60 } }), ['pos.1', 'pos.2', 'lean', 'legs.bend'], s => [...ellbogen(s), tief(s, 'knees'), tief(s, 'feet')]));
const rkc = () => halt(unter({ flex: 13, nod: -4, arms: { at: [.07, .054, .8], el: [.25, -1, 0] }, legs: { at: [.05, .01, -.95] } }, -3, -7), [48, 10]);
const einBein = () => { const a = unter(), l = a.lean; return halt(pose(a, { legL: a.legs, legR: { thigh: [-.05, -cos(l + 12), -sin(l + 12)], in: 'w', bend: 3, knee: [0, -1, .3], toes: 15 } }), [100, 10]); };
const erhoeht = () => { const h = .4, a = unter({ lean: 92, legs: { at: [.09, h, -.95], heel: 66 } }); return halt(a, undefined, { props: [box([0, h / 2, a.legs.at[2] - .02], [.3, h / 2, .2])] }); };
const ballStuetz = () => { const R = .3, a = unter({ lean: 65, arms: { at: [.075, 2 * R + .03, .8], el: [.5, -1, 0] } }, 0, 1, 2 * R - .02), e = loese(a).J.L; return halt(a, [58, 10], { props: swissBall([0, R, (e.elbow[2] + e.wrist[2]) / 2 + .02], R) }); };
const stuetzImSeil = () => { const a = fit(pose(UNTER, { lean: 88, legs: { thigh: [.03, -1, 0], in: 'p', bend: 4, knee: [0, .2, 1], toes: 20 } }), ['pos.1', 'pos.2', 'lean'], s => [...ellbogen(s), (an(s, 'foot.L', SCHLAUFE)[1] - .24) * 100]); return halt(a, undefined, { props: schlaufen(2.2, an(loese(a), 'foot.L', SCHLAUFE)[2]) }); };
/** Schiffchen, um w Grad nach hinten gekippt */
const schiff = w => fit({ pos: [0, .1, -.9 * w * RAD], lean: -101 - w, flex: 26, nod: 6, arms: { up: [.1, 1, .02], bend: 4, el: [1, 0, 0], hand: 0, grip: 'flat' }, legs: lang(18 + w, .02, 35) }, ['pos.1'], s => [tief(s, 'any') + .8]);
const hollow = () => halt(schiff(0), [70, 8]), hollowRock = () => ({ keys: [schiff(-11), schiff(0), schiff(11), schiff(0)], time: [[0, .4], [0, .4], [0, .4], [0, .4]], via: [0, 1, 0, 1], still: 1, cam: [70, 8] });
/** Vierfüsslerstand auf Zehen, Knie knapp über dem Boden; Hände bei z .47 */
const baer = (p = {}) => fit(pose(HOCH, { pos: [0, .52, 0], lean: 84, flex: 6, nod: -12, legs: { at: [.1, .018, -.4], heel: 58, knee: [0, 0, 1] } }, p), ['pos.1', 'pos.2', 'lean', 'legs.at.2'], s => [armLang(s, 'L'), ueber(s), (s.J.L.knee[1] - .105) * 100, (s.J.L.knee[2] - s.J.L.hip[2]) * 100]);
const lsitz = tuck => () => { const h = .24, x = .26; return halt(fit({ pos: [0, .4, 0], lean: -6, flex: 12, nod: 2, arms: { at: [x, h, 0], el: [.3, 0, -1], hand: { ax: [0, 0, 1] }, shrug: -8 }, legs: tuck ? { thigh: [.05, .7, 1], in: 'w', bend: 122, knee: [0, 1, 0], toes: 25 } : lang(1, .02, 40) }, ['pos.1', 'pos.2'], s => [armLang(s, 'L', .997), com(s)[2] * 100]), [58, 10], { air: true, props: [1, -1].flatMap(s => [cyl([s * x, h, -.15], [s * x, h, .15], .017), ...[-.13, .13].flatMap(z => [cyl([s * x, .02, z], [s * x, h, z], .014), cyl([s * x - .07, .014, z], [s * x + .07, .014, z], .014)])]) }); };

// ── Bewegter Stütz ──
/** Becken um die Körperlängsachse drehen (Grad, + nach links); der Brustkorb folgt um brust Grad */
const laengs = (p, w, brust = 0) => { const q = Q.mul(Q.euler(p.lean, p.yaw || 0, p.roll || 0), Q.axis([0, 1, 0], w)), z = Q.rot(q, [0, 0, 1]), y = Q.rot(q, [0, 1, 0]), x = Q.rot(q, [1, 0, 0]); return pose(p, { lean: Math.asin(-z[1]) / RAD, yaw: Math.atan2(z[0], z[2]) / RAD, roll: Math.atan2(x[1], y[1]) / RAD, twist: (p.twist || 0) - w + brust }); };
/** Lage des Beckens nahe an der Senkrechten wählen: gleiche Drehung, stetige Winkel */
const nah = (p, v) => { const o = structuredClone(p); if (Math.abs((o.yaw || 0) - (v.yaw || 0)) > 90) { o.lean = 180 - o.lean; o.yaw += o.yaw > 0 ? -180 : 180; o.roll += o.roll > 0 ? -180 : 180; } return o; };
/** Mitte zweier Haltungen */
const mitte = (p, q, t = .5) => (typeof (p ?? q) === 'number' ? (p ?? 0) + ((q ?? 0) - (p ?? 0)) * t : Array.isArray(p) && Array.isArray(q) ? p.map((x, i) => mitte(x, q[i], t)) : p && q && typeof p === 'object' ? Object.fromEntries([...new Set([...Object.keys(p), ...Object.keys(q)])].map(k => [k, mitte(p[k], q[k], t)])) : p ?? q);
const kippen = (p, w, brust = 0) => { const o = nah(laengs(p, w, brust), p), l = p.legL || p.legs, r = p.legR || { ...p.legs, at: SPIEGEL(p.legs.at), knee: SPIEGEL(p.legs.knee) }; return { ...o, legL: { ...l, out: (l.out || 0) - o.yaw }, legR: { ...r, out: (r.out || 0) + o.yaw } }; }; // die Füsse drehen nicht mit
const zeiten = (n, h, d) => Array.from({ length: n }, () => [h, d]);
const tippen = () => {
  const a = hoch({ legs: { at: [.2, .01, -.95] } }), s = loese(a), v = richt(s, 'spine01', [0, 0, 1]), R = V.add(s.J.R.shoulder, V.add(V.mul(v, .1), [.02, 0, 0])), hin = pose(a, { pos: [-.03, a.pos[1], a.pos[2]], armL: { at: R, el: [.5, -1, .1], hand: { flat: [-.95, .1, .3], palm: V.mul(v, -1) } }, armR: { ...a.arms, at: [-.2, 0, a.arms.at[2]], el: [-.7, 0, -.7], hand: { flat: [-.08, 0, 1], palm: [0, -1, 0] } } });
  const g = pose(a, { armR: hin.armR, armL: { ...a.arms } }); return { keys: [g, hin, g, spiegeln(hin)], time: [[.12, .5], [.25, .5], [.12, .5], [.25, .5]], cam: [38, 12] };
};
/** Knie zur Brust: Fuss vorn bei z = vz und x = vx, w dreht das Becken */
const klettern = (art) => () => {
  const a = hoch({ legs: { at: [.09, .01, -.95] } }), kreuz = art === 'kreuz', hinten = a.legs.at[2], b0 = fit(pose(a, { legL: { ...a.legs }, legR: { ...a.legs, at: [-.09, 0, hinten] } }), ['pos.1', 'pos.2', 'lean'], s => [armLang(s, 'L'), ueber(s) - 1, huefte(s, 'L') - 5]);
  const vor = { at: [kreuz ? .04 : -.1, .05, kreuz ? -.27 : -.3], heel: 66, knee: [kreuz ? .7 : -.1, kreuz ? -.1 : .1, 1] }, dreh = w => (kreuz ? kippen(b0, w) : b0), rechts = pose(dreh(14), { legR: vor }), links = spiegeln(rechts), heb = (p, l, r) => pose(p, { legL: l, legR: r });
  if (art === 'langsam' || kreuz) { const m = pose(dreh(7), { legR: { at: [-.1, .13, -.55], heel: 70, knee: [0, -.3, 1] } }), n = spiegeln(m), t = kreuz ? .26 : .5; return { keys: [b0, m, rechts, m, b0, n, links, n], time: [[.06, t], [0, t], [kreuz ? .08 : .3, t], [0, t], [.06, t], [0, t], [kreuz ? .08 : .3, t], [0, t]], via: [0, 1, 0, 1, 0, 1, 0, 1], still: 2, cam: [55, 12] }; }
  const mL = heb(b0, { at: [.09, .14, -.5], heel: 70, knee: [0, -.2, 1] }, { at: [-.09, .1, -.62], heel: 72, knee: [0, -.2, 1] }); return { keys: [rechts, mL, links, spiegeln(mL)], time: zeiten(4, .03, .17).map((t, i) => (i % 2 ? [0, .17] : t)), via: [0, 1, 0, 1], still: 0, cam: [62, 10] };
};
const flachUnter = { hand: HANDFLACH, grip: 'flat' };
const aufAb = () => { // rechter Arm führt: Hand aufsetzen, hochdrücken, wieder auf die Unterarme
  const x = .19, A0 = unter({ arms: { ...flachUnter, at: [x, 0, .8] }, legs: { at: [.16, .01, -.95] } }), zE = loese(A0).J.L.elbow[2], z = A0.arms.at[2], uL = { at: [x, 0, z], el: [.15, -1, 0], ...flachUnter }, hL = { at: [x, 0, zE + .01], el: [.7, 0, -.7], ...flachUnter }, m = o => ({ ...o, at: SPIEGEL(o.at), el: SPIEGEL(o.el), hand: { flat: SPIEGEL(o.hand.flat), palm: o.hand.palm } });
  const luft = o => ({ ...o, at: [x + .02, .1, (z + zE) / 2], el: [.7, -.3, -.5] }), A = pose(A0, { armL: uL, armR: m(uL) }), C = fit(pose(A, { lean: 72, pos: [0, .45, 0], armL: hL, armR: m(hL) }), ['pos.1', 'pos.2', 'lean'], s => [armLang(s, 'L'), beinLang(s, 'L'), huefte(s, 'L') - 1]);
  const kipp = (p, w) => fit(pose(p, { twist: -w }), ['pos.1', 'pos.2'], s => [(s.J.L.elbow[1]) * 100 - 6, beinLang(s, 'L', .99)]), B = kipp(pose(A, { pos: [0, A.pos[1] + .05, A.pos[2]], armR: m(hL) }), 13), A1 = pose(A, { twist: -6, armR: m(luft(uL)) }), B1 = pose(C, { pos: V.mix(B.pos, C.pos, .6), lean: (B.lean + C.lean) / 2, twist: -5, armL: luft(uL) });
  const D = spiegeln(B), C1 = spiegeln(B1), D1 = spiegeln(A1); return { keys: [A, A1, B, B1, C, C1, D, D1], time: [[.25, .3], [0, .3], [.02, .3], [0, .35], [.25, .3], [0, .35], [.02, .3], [0, .3]], via: [0, 1, 0, 1, 0, 1, 0, 1], still: 2, cam: [50, 12] };
};
const armVor = () => { const a = unter({ legs: { at: [.18, .01, -.95] } }), s = loese(a).J.L, lA = { ...a.arms }, rA = { ...a.arms, at: SPIEGEL(a.arms.at), el: SPIEGEL(a.arms.el) }, g = pose(a, { armL: lA, armR: rA }), b = pose(g, { pos: [-.03, a.pos[1], a.pos[2]], armL: { at: [.17, s.shoulder[1] + .06, s.shoulder[2] + .56], el: [.6, -1, 0] } }); return { keys: [g, b, g, spiegeln(b)], time: [[.15, .6], [.5, .6], [.15, .6], [.5, .6]], cam: [48, 12] }; };
const durchziehen = eq => { const kb = eq === 'kb', y = kb ? .212 : .058, a = hoch({ legs: { at: [.21, .01, -.95] } }), z = a.arms.at[2], L = { ...a.arms }, R = x => ({ at: [x, y, z - (kb ? .24 : .19)], el: x > 0 ? [-.3, -1, -.4] : [-.7, .1, -.7], hand: { ax: [0, 0, 1] }, grip: 'grip' }), k = (x, w) => fit(pose(a, { twist: w, pos: [.03, a.pos[1] - .03, a.pos[2]], armL: L, armR: R(x) }), ['pos.1', 'pos.2', 'lean'], s => [Math.max(armLang(s, 'R', .985), armLang(s, 'L')), ueber(s), beinLang(s, 'R')]); return { keys: [k(.25, 17), k(-.3, 0)], time: [[.3, 1], [.3, 1]], cam: [35, 14], props: kb ? kettlebell('R', 'hang') : dumbbells('R') }; };
const huefteDrehen = () => { // dichte Haltungen, weil die Drehung um die waagrechte Längsachse in Neigung, Drehung und Kippung krumm verläuft
  const a = unter({ legs: { at: [.07, .01, -.95] } }), W = [38, 28, 19, 12, 7, 3.4, 0], N = W.length, M = 2 * (N - 1), k = W.map(w => (w ? fit(kippen(a, w), ['pos.1', 'pos.2'], s => [(s.J.L.elbow[1] + s.J.R.elbow[1]) * 50 - 4.8, (s.J.L.elbow[2] + s.J.R.elbow[2] - s.J.L.shoulder[2] - s.J.R.shoulder[2]) * 50]) : kippen(a, 0))), hin = [...k, ...k.slice(1, N - 1).reverse().map(spiegeln)];
  return { keys: [...hin, spiegeln(k[0]), ...[...hin.slice(1)].reverse()], time: Array.from({ length: 2 * M }, (_, i) => { const n = i % M; return [n ? 0 : .12, [.18, .11, .08, .06, .05, .05][Math.min(n, M - 1 - n)]]; }), via: Array.from({ length: 2 * M }, (_, i) => (i % M ? 1 : 0)), still: 0, cam: [40, 14] };
};
const saege = eq => {
  if (eq === 'sl') { const y = { legs: { at: [.09, .013, -.95] } }, a = unter(y, -7, 1, .013), ab = dz => fit(pose(UNTER, a), ['pos.1', 'pos.2', 'lean', 'legs.at.2'], s => [...ellbogen(s, dz, .013), beinLang(s, 'L'), huefte(s, 'L') - 1]); return { keys: [a, ab(20)], time: rep(1.1, .15, 1.1, .15), cam: [66, 8], props: scheiben() }; }
  const Y = 2.2, L = 1.96, Z = -.8, k = dz => fit(pose(UNTER, { lean: 88, legs: { thigh: [.03, -1, 0], in: 'p', bend: 4, knee: [0, .2, 1], toes: 20 } }), ['pos.1', 'pos.2', 'lean'], s => [...ellbogen(s, dz, .013), riemen(s, Y, Z, L)]); return { keys: [k(-7), k(20)], time: rep(1.1, .15, 1.1, .15), cam: [66, 8], props: schlaufen(Y, Z) };
};
const hampeln = () => { const a = hoch({ legs: { at: [.07, .01, -.95] } }), z = a.legs.at[2], m = pose(a, { pos: [0, a.pos[1] + .008, a.pos[2]], legs: { at: [.21, .05, z + .02] } }), b = pose(a, { legs: { at: [.36, .018, z + .05] } }); return { keys: [a, m, b, m], time: [[.06, .2], [0, .2], [.06, .2], [0, .2]], via: [0, 1, 0, 1], still: 2, cam: [130, 24] }; };
const vogelHund = () => {
  const K = { thigh: [.02, -1, 0], in: 'w', bend: 96, knee: [0, 0, 1], toes: 76 }, B = { pos: [0, .48, 0], lean: 84, flex: 4, nod: -10, arms: HOCH.arms, legL: K, legR: { ...K, thigh: SPIEGEL(K.thigh) } }, a0 = fit(B, ['pos.1', 'lean', 'arms.at.2'], s => [armLang(s, 'L'), ueber(s), tief(s, 'shins')]), a = pose(a0, { armL: { ...a0.arms }, armR: { ...a0.arms, at: SPIEGEL(a0.arms.at), el: SPIEGEL(a0.arms.el), hand: { flat: SPIEGEL(HANDFLACH.flat), palm: [0, -1, 0] } } }), S = loese(a).J.L.shoulder;
  const b = pose(a, { pos: [-.0, a.pos[1], a.pos[2]], armL: { at: [.17, S[1] + .06, S[2] + .58], el: [.8, -.6, 0], hand: { flat: [0, .05, 1], palm: [-1, -.2, 0] } }, legR: { thigh: [-.04, .06, -1], bend: 4, knee: [0, -1, .1], toes: 5 } });
  const m = pose(b, { armL: { at: [.18, S[1] - .39, S[2] + .4], el: [.8, 0, -.6], hand: { flat: [0, -.6, .8], palm: [-.8, -.5, -.3] } }, legR: { thigh: [-.04, -.72, -.7], bend: 46, knee: [0, -.6, .8], toes: 40 } }), n = spiegeln(m), t = [[.15, .4], [0, .5], [.7, .5], [0, .45]]; // Arm und Bein schwingen im Bogen, nicht auf der Geraden
  return { keys: [a, m, b, m, a, n, spiegeln(b), n], time: [...t, ...t], via: [0, 1, 0, 1, 0, 1, 0, 1], still: 2, cam: [58, 10] };
};
const krabbeln = () => { // zwei Schritte vor, zwei zurück; Hand und gegenüberliegender Fuss gehen zusammen
  const g = baer(), H = g.arms.at[2], F = g.legs.at[2], st = (k, A, B, hA = 0, hB = 0) => pose(g, { pos: [0, g.pos[1] - .006, g.pos[2] + k], armL: { ...g.arms, at: [.2, hA, H + A] }, armR: { ...g.arms, at: [-.2, hB, H + B], el: [-.7, 0, -.7], hand: { flat: SPIEGEL(HANDFLACH.flat), palm: [0, -1, 0] } }, legL: { ...g.legs, at: [.1, .018 + hB * .7, F + B] }, legR: { ...g.legs, at: [-.1, .018 + hA * .7, F + A] } });
  const u = .15, S0 = st(-u, -u * 1.5, -u * .5), m0 = st(-u / 2, 0 - u * .5, -u * .5, .07, 0), S1 = st(0, u * .5, -u * .5), m1 = st(u / 2, u * .5, u * .5, 0, .07), S2 = st(u, u * .5, u * 1.5); return { keys: [S0, m0, S1, m1, S2, m1, S1, m0], time: zeiten(8, 0, .26).map((t, i) => (i % 2 ? t : [.04, .26])), via: [0, 1, 0, 1, 0, 1, 0, 1], still: 2, cam: [48, 14] };
};
const raupe = () => {
  const hd = (x, y, z) => ({ at: [x, y, z], el: [x > 0 ? .7 : -.7, 0, -.7], hand: { flat: [Math.sign(x) * .08, 0, 1], palm: [0, -1, 0] }, grip: 'flat' }), fz = -.55, F = { legs: { at: [.1, 0, fz], out: 3 } };
  const steh = pose(F, { pos: [0, .93, fz + .02], armL: { at: [.27, .8, fz + .05], el: [.3, 0, -1], hand: { flat: [0, -1, .1], palm: [-1, 0, 0] }, grip: 'flat' }, armR: { at: [-.27, .8, fz + .05], el: [-.3, 0, -1], hand: { flat: [0, -1, .1], palm: [1, 0, 0] }, grip: 'flat' } });
  const P0 = hoch(), D = P0.arms.at[2] - P0.legs.at[2], dz = fz - P0.legs.at[2], plank_ = pose(steh, { pos: [0, P0.pos[1], P0.pos[2] + dz], lean: P0.lean, flex: 0, nod: P0.nod, legs: { ...P0.legs, at: [.1, .01, fz] }, armL: hd(.2, 0, fz + D), armR: hd(-.2, 0, fz + D) });
  const st = (l, r) => { const t = Math.min(1, ((l + r) / 2 - .3) / (D - .3)); return fit(pose(steh, { pos: [0, .9 - .4 * t, fz - .08 + .8 * t], lean: 112 - 38 * t, flex: 50 * (1 - t), nod: 14 - 22 * t, legs: { at: [.1, .01 * t, fz], heel: 66 * t ** 1.3, knee: [0, .15 - .7 * t, 1] }, armL: hd(.2, 0, fz + l), armR: hd(-.2, 0, fz + r) }), ['pos.1', 'pos.2', 'lean'], s => [beinLang(s, 'L', .985), armLang(s, l > r ? 'L' : 'R', .985), (s.J.L.shoulder[2] + s.J.R.shoulder[2] - s.J.L.wrist[2] - s.J.R.wrist[2]) * 50 + 5 * (1 - t)]); };
  const f0 = st(.32, .32), s1 = st(.75, .32), s2 = st(.75, 1.14), s3 = st(D, 1.14), auf = (p, q, sd) => { const m = mitte(p, q); m['arm' + sd].at[1] = .07; return m; }, hin = [auf(f0, s1, 'L'), s1, auf(s1, s2, 'R'), s2, auf(s2, s3, 'L'), s3, auf(s3, plank_, 'R')];
  const g0 = fit(pose(mitte(steh, f0, .72), { pos: [0, .92, fz - .1] }), ['pos.1'], s => [beinLang(s, 'L', .985)]), gs = loese(g0).J, g = pose(g0, { armL: { at: V.add(gs.L.shoulder, [.02, -.36, .17]) }, armR: { at: V.add(gs.R.shoulder, [-.02, -.36, .17]) } });
  return { keys: [steh, g, f0, ...hin, plank_, ...[...hin].reverse(), f0, g], time: [[.25, .4], [0, .4], ...hin.map((_, i) => [i % 2 ? .02 : 0, .22]), [0, .22], [.4, .22], ...hin.map((_, i) => [i % 2 ? .02 : 0, .22]), [.05, .4], [0, .45]].slice(0, 20), via: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], still: 10, cam: [70, 10] };
};
// ── Rollout ──
/** Kniend, Oberschenkel um a Grad geneigt (negativ: Hüfte vor den Knien), Knie bei z 0, Hände auf Höhe h */
const knieRoll = (a, q, h, x) => { const B = pose({ pos: [0, .45, -.1], arms: { at: [x, h, .6], el: [.8, .2, -.5], hand: 'over' }, legs: knie(a).legs }, q); return fit(B, ['pos.1', 'pos.2', 'arms.at.2'], s => [tief(s, 'shins'), s.J.L.knee[2] * 100, armLang(s, 'L')]); };
const ROLLE = () => [cyl([-.028, 0, 0], [.028, 0, 0], .1, { f: 'bar' }), cyl([-.17, 0, 0], [.17, 0, 0], .015, { f: 'bar' })], R_ = { time: rep(1.5, .15, 1.3, .3), cam: [68, 8] };
const hinUndHer = ([a, m, b]) => ({ keys: [a, m, b, m], time: [[.3, .8], [0, .8], [.15, .7], [0, .7]], via: [0, 1, 0, 1], still: 2 });
const rollKeys = (h, x) => { const tiefer = (p, y) => fit(p, ['pos.1', 'pos.2', 'arms.at.2', 'lean'], s => [tief(s, 'shins'), s.J.L.knee[2] * 100, armLang(s, 'L'), (s.J.L.shoulder[1] - y) * 100]); return [tiefer(knieRoll(8, { lean: 44, flex: 30, nod: -8 }, h, x), h + .5), tiefer(knieRoll(-26, { lean: 58, flex: 18, nod: -6 }, h, x), h + .34), tiefer(knieRoll(-56, { lean: 70, flex: 6, nod: -4 }, h, x), h + .17)]; };
const roller = () => ({ ...R_, ...hinUndHer(rollKeys(.1, .1)), props: ROLLE() }), stangenRoll = () => ({ ...R_, ...hinUndHer(rollKeys(.19, .27)), props: barbell() });
const rollerStehend = () => {
  const B = { pos: [0, .85, -.15], nod: 0, arms: { at: [.1, .1, .4], el: [.8, .2, -.5], hand: 'over' }, legs: { at: [.1, 0, 0], out: 3, knee: [0, .1, 1] } }, bein = s => [beinLang(s, 'L', .988), armLang(s, 'L')];
  const a = fit(pose(B, { lean: 100, flex: 44, nod: 10, legs: { heel: 0 } }), ['pos.1', 'pos.2', 'lean'], s => [...bein(s), ueber(s) + 4]), m = fit(pose(B, { pos: [0, .75, .25], lean: 92, flex: 24, arms: { at: [.1, .1, 1.05] }, legs: { heel: 34, knee: [0, -.2, 1] } }), ['pos.1', 'pos.2', 'lean'], s => [...bein(s), ueber(s) + 26]);
  const b = fit(pose(B, { pos: [0, .3, .85], lean: 80, flex: 5, nod: -4, arms: { at: [.1, .1, 1.85] }, legs: { at: [.1, .01, 0], heel: 66, knee: [0, -1, .3] } }), ['pos.1', 'pos.2', 'lean', 'arms.at.2'], s => [...bein(s), huefte(s, 'L') - 2, (s.J.L.shoulder[1] - .27) * 100]);
  const zw = t => fit(mitte(m, b, t), ['pos.1', 'pos.2'], bein), n = [.3, .7].map(zw);
  return { keys: [a, m, ...n, b, ...[...n].reverse(), m], time: [[.3, .8], [0, .4], [0, .4], [0, .45], [.15, .4], [0, .35], [0, .35], [0, .75]], via: [0, 1, 1, 1, 0, 1, 1, 1], still: 4, cam: [68, 8], ok: ['balance'], props: ROLLE() }; // die Rolle trägt mit, der Schwerpunkt liegt darum vor den Füssen
};
const ballRoll = () => { // Unterarme liegen auf dem Ball, der Ball rollt mit
  const R = .3, y = 2 * R + .045, k = (a, q) => fit(pose({ pos: [0, .45, -.05], arms: { at: [.09, y, .7], el: [.25, -1, 0], hand: FAUST, grip: 'fist' }, legs: knie(a).legs }, q), ['pos.1', 'pos.2', 'arms.at.2', 'lean'], s => [tief(s, 'shins'), s.J.L.knee[2] * 100, (s.J.L.elbow[1] - y) * 100, (s.J.L.elbow[2] - s.J.L.shoulder[2]) * 100 - q.vor]);
  const a = k(2, { lean: 12, flex: 8, nod: -4, vor: 5 }), b = k(-38, { lean: 48, flex: 4, nod: -4, vor: 24 }), m1 = k(-22, { lean: 30, flex: 6, nod: -4, vor: 15 }), s = loese(a), m = V.mix(s.J.L.elbow, s.J.L.wrist, .5); for (const p of [a, m1, b]) delete p.vor; return { ...R_, ...hinUndHer([a, m1, b]), props: [ball(inKnochen(s, 'lowerarm01.L', [0, R, m[2]]), R, { f: 'lowerarm01.L' })] };
};
const fallout = () => { // Schlingen hängen vor dem Körper, gerade Linie von den Füssen bis zu den Schultern
  const Y = 2.35, Z = .61, L = 1.5, k = (l, y, z) => fit({ pos: [0, .8, .4], lean: l, nod: -4, arms: { at: [.16, y, z], el: [.8, -.3, -.3], hand: { ax: [-1, 0, 0] } }, legs: { at: [.1, 0, 0], heel: Math.max(8, l - 12), knee: [0, -.3, 1] } }, ['pos.1', 'pos.2', 'arms.at.1', 'arms.at.2'], s => [beinLang(s, 'L'), huefte(s, 'L') - 1, armLang(s, 'L'), (V.len(V.sub(s.J.L.grip, [.16, Y, Z])) - L) * 100]);
  return { ...R_, keys: [k(28, .95, 1.16), k(52, 1.16, 1.53)], cam: [62, 8], anchored: true, props: SD.flatMap((h, i) => [strich(['w', i ? -.16 : .16, Y, Z], [h, 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .016, { f: h })]) };
};
// ── Seitstütz ── rechte Seite unten, Kopf bei −x, Blick nach +z
const SEITE = { pos: [0, .3, 0], roll: 66, armR: { at: [-.45, .054, .33], el: [0, -1, -.1], hand: FAUST, grip: 'fist' }, armL: { in: 'p', at: [.17, 1.0, .02], el: [1, .3, -.4], hand: 20, grip: 'flat' }, legL: { thigh: [-.06, -1, 0], bend: 3, toes: 0 }, legR: { thigh: [.06, -1, 0], bend: 3, toes: 0 } };
const stuetzR = s => [(s.J.R.elbow[1]) * 100 - 4.6, (s.J.R.elbow[0] - s.J.R.shoulder[0]) * 100], seit = (q = {}, teil = 'footR', extra = [], f = () => []) => fit(pose(SEITE, q), ['pos.1', 'roll', 'armR.at.0', 'armR.at.2', ...extra], s => [...stuetzR(s), tief(s, teil), (s.J.R.elbow[2] - s.J.R.shoulder[2]) * 100, ...f(s)]);
const KH_HUEFTE = { armL: { in: 'p', at: [.235, .98, .05], el: [.8, .4, -.5], hand: { ax: [0, 0, 1] }, grip: 'grip' } }, S_ = { cam: [22, 10] };
const seitstuetz = eq => ({ ...S_, keys: [seit(eq === 'd1' ? KH_HUEFTE : {})], props: eq === 'd1' ? dumbbells('L') : [] });
const seitKnie = () => ({ ...S_, keys: [seit({ roll: 62, legL: { thigh: [-.06, -1, .05], bend: 90, toes: 40 }, legR: { thigh: [.06, -1, .05], bend: 90, toes: 40 } }, 'kneeR')] });
const seitHeben = () => {
  const a = seit(), s = loese(a).J.R, k = (y, side, roll) => { const b = fit(pose(a, { pos: [a.pos[0], y, 0], roll, side }), ['pos.0', 'pos.1', 'roll', 'side', 'legR.thigh.0'], t => [(t.J.R.elbow[1] - s.elbow[1]) * 100, (t.J.R.shoulder[0] - s.shoulder[0]) * 100, (t.J.R.ankle[0] - s.ankle[0]) * 100, (t.J.R.ankle[1] - s.ankle[1]) * 100, (t.J.R.hip[1] - y) * 100]); return pose(b, { legL: { thigh: [b.legR.thigh[0] - .12, -1, 0] } }); };
  return { ...S_, keys: [k(.115, -18, 78), k(s.hip[1] + .03, 6, 62)], time: rep(1, .25, 1.1, .1) };
};
const stern = () => ({ ...S_, keys: [seit({ legL: { thigh: [.62, -1, 0], bend: 3 }, armL: { in: 'w', up: [.05, 1, 0], bend: 5, hand: 0, grip: 'flat', el: [0, 0, -1] } })] });
const seitDrehung = eq => {
  const g = eq === 'd1' ? { hand: { ax: [1, 0, 0] }, grip: 'grip' } : { hand: { flat: [0, 1, 0], palm: [0, 0, 1] }, grip: 'flat' }, a0 = seit(), S = loese(a0).J, oben = { at: [S.L.shoulder[0] + .02, S.L.shoulder[1] + .6, -.02], el: [.7, 0, .5], ...g }, a = pose(a0, { armL: { ...oben, in: 'w' }, turn: 12 });
  const fuss = S.R.ankle, b = fit(pose(a, { twist: -46, flex: 8, turn: -4, nod: 6, armL: { at: [S.R.shoulder[0] + .24, .12, eq === 'd1' ? -.12 : -.05], el: [.3, -.2, 1], ...(eq === 'd1' ? {} : { hand: { flat: [.2, -.55, -.8], palm: [0, .8, -.55] } }) } }), ['pos.0', 'pos.1', 'pos.2', 'roll', 'yaw', 'lean'], s => [(s.J.R.elbow[1]) * 100 - 4.6, ...[0, 2].map(k => (s.J.R.shoulder[k] - S.R.elbow[k]) * 100), ...[0, 1, 2].map(k => (s.J.R.ankle[k] - fuss[k]) * 100)]);
  const bogen = (t, w) => { let p = mitte(a, b, t); const d = [.12, cos(w), sin(w)]; for (let i = 0; i < 3; i++) p = pose(p, { armL: { at: V.add(loese(p).J.L.shoulder, V.mul(V.norm(d), .565)), el: V.mix([.8, .3, -.2], [.3, -.2, 1], t), ...(eq === 'd1' ? {} : { hand: { flat: d, palm: [0, -sin(w), cos(w)] } }) } }); return p; }, m = [[.2, 45], [.5, 95], [.8, 145]].map(x => bogen(...x)); // der Arm zieht fast gestreckt einen Bogen vor der Brust
  return { ...S_, keys: [a, ...m, b, ...[...m].reverse()], time: [[.3, .4], [0, .28], [0, .28], [0, .32], [.2, .35], [0, .3], [0, .3], [0, .42]], via: [0, 1, 1, 1, 0, 1, 1, 1], still: 0, cam: [20, 6], props: eq === 'd1' ? dumbbells('L') : [] };
};
const seitRudern = eq => {
  const a0 = seit(), S = loese(a0).J.L.shoulder, A = [S[0] + .1, .55, 1.35], g = { in: 'w', hand: { ax: [0, 1, 0] }, grip: 'grip' }, a = pose(a0, { armL: { at: [S[0] + .05, S[1] - .03, S[2] + .54], el: [.5, .3, -.4], pro: 14, ...g }, twist: -8 }), b = pose(a, { armL: { at: [S[0] + .2, S[1] - .03, S[2] + .13], el: [.45, .25, -1], pro: -14 }, twist: 5 });
  return { ...S_, keys: [a, b], time: rep(.9, .2, 1.2, .2), cam: [58, 12], props: eq === 'ca' ? cable(A, 'L') : [band(['w', ...A], ['L', 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f: 'L' }), cyl([A[0], 0, A[2] + .03], [A[0], 1.2, A[2] + .03], .03, { q: .7 }), box([A[0], .01, A[2] + .03], [.18, .01, .18])] };
};
// ── Seitbeugen ── Gewicht links
const seitbeugen = eq => {
  const zug = eq === 'ca' || eq === 'ba', B = pose(stand(.13, 8), { armR: { in: 'h', at: [-.1, 1.61, -.015], el: [-1, .1, -.25], grip: 'flat' }, armL: { up: [zug || eq === 'kb' ? .24 : .16, -1, .02], in: 'w', bend: 6, el: [0, 0, -1], hand: 0 } }), k = q => { const p = fit(pose(B, q), ['pos.0', 'pos.1'], s => [com(s)[0] * 100, (Math.max(beinLang(s, 'L', .99), beinLang(s, 'R', .99))) * 1]), t = loese(p); return pose(p, { armR: { hand: { flat: richt(t, 'head', [.6, .5, -.63]), palm: richt(t, 'head', [.75, 0, .66]) } } }); };
  const P = { d1: () => dumbbells('L'), kb: () => kettlebell('L', 'hang'), ca: () => cable([.75, .12, .02], 'L'), pl: () => plate('Lg', [0, 0, 1], .16, [0, -.13, 0]), ba: () => [cyl([-.06, 0, 0], [.06, 0, 0], .015, { f: 'L' }), ...[-.05, .05].map(x => band(['w', .15, .01, .07 + x * .6], ['L', x, 0, 0]))].flat() }[eq]();
  return { keys: [k({ side: 6, tilt: 0 }), k({ side: -34, roll: -7, tilt: -8 })], time: rep(1.3, .15, 1.1, .2), cam: [22, 8], props: P, anchored: zug };
};
const bank45 = () => { // seitlich auf der Hyperextension-Bank, rechte Hüfte am Polster
  const w = 45, d = [-sin(w), cos(w), 0], n = [-cos(w), -sin(w), 0], B = { pos: [0, .92, 0], roll: w, legL: { thigh: [-.05, -1, .1], bend: 3 }, legR: { thigh: [.05, -1, -.1], bend: 3 }, armL: { in: 'c', at: [-.12, 1.33, .15], el: [.7, -.6, .5], hand: { flat: [-1, .3, 0], palm: [0, 0, -1] }, grip: 'flat' }, armR: { in: 'c', at: [.12, 1.27, .17], el: [-.7, -.6, .5], hand: { flat: [1, .3, 0], palm: [0, 0, -1] }, grip: 'flat' } };
  const welt = p => { const s = loese(p), o = structuredClone(p); o.armL.hand = { flat: richt(s, 'spine01', [-1, .3, 0]), palm: richt(s, 'spine01', [0, 0, -1]) }; o.armR.hand = { flat: richt(s, 'spine01', [1, .3, 0]), palm: richt(s, 'spine01', [0, 0, -1]) }; return o; };
  const a = welt(pose(B, { side: 40, roll: w + 5 })), b = welt(pose(B, { side: -10 })), s = loese(b).J, pol = V.add(s.R.hip, V.add(V.mul(d, -.03), V.mul(n, .12))), sohle = V.add(V.mix(s.L.ankle, s.R.ankle, .5), V.mul(d, -.095));
  return { keys: [a, b], time: rep(1.1, .2, 1.3, .2), cam: [14, 8], ok: ['balance'], props: [box(pol, [.04, .11, .17], { r: [0, 0, w] }), box(sohle, [.13, .012, .22], { r: [0, 0, w] }), cyl(V.add(pol, V.mul(n, .03)), [pol[0] - .02, .04, 0], .025), cyl([sohle[0] + .1, .03, 0], [pol[0] - .25, .03, 0], .025), cyl(sohle, [sohle[0] + .04, .03, 0], .022), ...[[sohle[0] + .1, .03], [pol[0] - .25, .03]].map(([x, y]) => cyl([x, y, -.24], [x, y, .24], .025))] };
};
const windmuehle = eq => { // Gewicht links oben, Füsse nach rechts gedreht, Hüfte schiebt nach links hinten
  const F = { legL: { at: [.19, 0, -.05], out: -38 }, legR: { at: [-.19, 0, .07], out: 42 } }, L = { in: 'w', up: [.0, 1, 0], bend: 4, el: [1, 0, -.4], shrug: 12, hand: { ax: [.5, 0, .86] } }, kopf = { turn: 50, tilt: 0, nod: -18 };
  const a = fit(pose({ pos: [.03, .92, 0], yaw: -14 }, F, { armL: L, armR: { in: 'w', up: [-.2, -1, .15], bend: 6, hand: 0, grip: 'flat', el: [0, 0, -1] }, ...kopf, twist: 8, side: 2 }), ['pos.1'], s => [beinLang(s, 'L', .99)]);
  const b = fit(pose(a, { pos: [.1, .82, -.12], yaw: -44, lean: 74, flex: 4, twist: 62, side: 0, turn: 74, nod: -4, armR: { up: [-.02, -1, -.26], bend: 4 } }), ['pos.0', 'pos.1', 'pos.2'], s => [beinLang(s, 'L', .992), beinLang(s, 'R', .988), (com(s)[2] - .03) * 100]), blick = p => { let g = p, m = -9; for (let t = 0; t <= 80; t += 10) for (let n = -35; n <= 20; n += 5) for (let k = -20; k <= 20; k += 10) { const q = pose(p, { turn: t, nod: n, tilt: k }), y = richt(loese(q), 'head', [0, 0, 1])[1] - (Math.abs(n) + Math.abs(k)) * .002; if (y > m) { m = y; g = q; } } return g; }; // Kopf dreht zum Gewicht
  return { keys: [a, blick(b)], time: rep(1.5, .3, 1.4, .3), cam: [25, 8], props: eq === 'kb' ? kettlebell('L', 'rack') : dumbbells('L') };
};

/** Liegende Übungen: der Rücken trägt, die Lage der Füsse ist für das Gleichgewicht ohne Bedeutung */
const liegend = l => Object.fromEntries(Object.entries(l).map(([k, f]) => [k, (...a) => { const s = f(...a); return { ...s, ok: ['balance', ...(s.ok || [])] }; }]));

/** Fehlende Winkel ausschreiben, sonst erbt eine Haltung sie von der ersten */
const voll = l => Object.fromEntries(Object.entries(l).map(([k, f]) => [k, (...a) => { const s = f(...a); return { ...s, keys: s.keys.map(p => ({ lean: 0, yaw: 0, roll: 0, flex: 0, side: 0, twist: 0, nod: 0, tilt: 0, turn: 0, ...p })) }; }]));

export default voll({
  ...liegend({ crunch, 'legs-up-crunch': beineHoch, 'toe-touch-crunch': zehen, 'bicycle-crunch': fahrrad, 'oblique-crunch': schraeg, 'heel-touch': fersen, 'sit-up': situp, 'decline-sit-up': schraegSitup, 'v-up': klapp, 'tuck-up': klappKnie, 'single-leg-v-up': klappEin, 'mcgill-curl-up': mcgill, 'stability-ball-crunch': ballCrunch }),
  ...liegend({ 'lying-leg-raise': beinheben, 'reverse-crunch': reverse, 'decline-reverse-crunch': reverseSchraeg, 'flutter-kick': flattern, 'scissor-kick': scheren, 'leg-circles': kreisen, 'single-leg-lowering': absenken, 'dragon-flag': drache, 'seated-knee-tuck': sitzTuck }),
  'hanging-knee-raise': haengend('knie'), 'hanging-leg-raise': haengend('bein'), 'toes-to-bar': haengend('stange'), 'hanging-oblique-knee-raise': haengend('schraeg'), 'captains-chair-knee-raise': barren(false), 'captains-chair-leg-raise': barren(true),
  'suspension-knee-tuck': imSeil(false), 'suspension-pike': imSeil(true), 'stability-ball-knee-tuck': aufBall(false), 'stability-ball-pike': aufBall(true), 'slider-knee-tuck': gleiten,
  plank, 'high-plank': () => halt(hoch()), 'knee-plank': knieStuetz, 'rkc-plank': rkc, 'long-lever-plank': () => halt(unter({}, 21)), 'single-leg-plank': einBein, 'feet-elevated-plank': erhoeht, 'stability-ball-plank': ballStuetz, 'suspension-plank': stuetzImSeil,
  ...liegend({ 'hollow-hold': hollow, 'hollow-rock': hollowRock }), 'bear-plank-hold': () => halt(baer()), 'l-sit': lsitz(false), 'tuck-l-sit': lsitz(true),
  'plank-shoulder-tap': tippen, 'mountain-climber': klettern('schnell'), 'cross-body-mountain-climber': klettern('kreuz'), 'slow-mountain-climber': klettern('langsam'), 'plank-up-down': aufAb, 'plank-arm-reach': armVor, 'plank-pull-through': durchziehen, 'plank-hip-dip': huefteDrehen, 'body-saw': saege, 'plank-jack': hampeln, 'bird-dog': vogelHund, 'bear-crawl': krabbeln, inchworm: raupe,
  'ab-wheel-rollout': roller, 'standing-ab-wheel-rollout': rollerStehend, rollout: eq => (eq === 'gb' ? ballRoll() : stangenRoll()), 'suspension-fallout': fallout,
  'side-plank': seitstuetz, 'knee-side-plank': seitKnie, 'side-plank-hip-raise': seitHeben, 'star-side-plank': stern, 'side-plank-rotation': seitDrehung, 'side-plank-row': seitRudern, 'side-bend': seitbeugen, '45-degree-side-bend': bank45, windmill: windmuehle,
  'kneeling-cable-crunch': kabelKnie, 'standing-cable-crunch': kabelStand, 'machine-crunch': maschine,
});
