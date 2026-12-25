// Skelett der 3D-Figur: aus einer Haltung (Zahlenreihe) entstehen Drehung und Lage aller Knochen. Reine Rechnung ohne DOM.
// Achsen: y oben, z Blickrichtung der stehenden Figur, x ihre linke Seite. Meter und Grad. Ruhehaltung ist das stehende Grundmodell.
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const RAD = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** Anteil von v quer zu d; ist v parallel, hilft die Ersatzrichtung. */
export const perp = (v, d, alt = [0, 0, 1]) => { let p = V.sub(v, V.mul(d, V.dot(v, d))); if (V.len(p) < 1e-3) p = V.sub(alt, V.mul(d, V.dot(alt, d))); if (V.len(p) < 1e-3) p = V.sub([1, 0, 0], V.mul(d, d[0])); return V.norm(p); };
/** Quaternionen [x, y, z, w] */
export const Q = {
  id: [0, 0, 0, 1],
  axis: (a, deg) => { const h = deg * RAD / 2, s = Math.sin(h); a = V.norm(a); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(h)]; },
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  inv: q => [-q[0], -q[1], -q[2], q[3]],
  rot: (q, v) => { const t = V.mul(V.cross(q, v), 2); return V.add(V.add(v, V.mul(t, q[3])), V.cross(q, t)); },
  arc: (a, b) => { const c = V.cross(a, b), w = 1 + V.dot(a, b); if (w < 1e-5) return Q.axis(perp([1, 0, 0], a, [0, 1, 0]), 180); const l = Math.hypot(c[0], c[1], c[2], w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; },
  slerp: (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = [-b[0], -b[1], -b[2], -b[3]]; d = -d; } let p = 1 - t, q = t; if (d < .9995) { const w = Math.acos(d), s = Math.sin(w); p = Math.sin((1 - t) * w) / s; q = Math.sin(t * w) / s; } const m = [0, 1, 2, 3].map(i => a[i] * p + b[i] * q), l = Math.hypot(...m); return m.map(x => x / l); },
  /** Drehung, die das Achsenpaar (d0, f0) auf (d, f) legt; f0 ⟂ d0, f ⟂ d */
  frames: (d0, f0, d, f) => { const a = Q.arc(d0, d), g = Q.rot(a, f0); return Q.mul(Q.axis(d, Math.atan2(V.dot(V.cross(g, f), d), V.dot(g, f)) / RAD), a); },
  euler: (x, y, z) => Q.mul(Q.axis([0, 1, 0], y), Q.mul(Q.axis([1, 0, 0], x), Q.axis([0, 0, 1], z))),
};

// ── Haltung als Zahlenreihe ──
// Becken: 0–2 Lage der Hüftmitte, 3 Neigung vor, 4 Drehung links, 5 Kippung · Wirbelsäule: 6 Beugung, 7 Seite, 8 Drehung · Kopf: 9 nicken, 10 kippen, 11 drehen
// je Arm 17: Ziel oder Richtung (3), Ellbogen zeigt nach (3), Beugung, Unterarmdrehung, Handgelenk, Schulter hoch, Schulter vor, Handrichtung (3), Griffachse oder Handfläche (3)
// je Bein 9: Ziel oder Richtung (3), Knie zeigt nach (3), Beugung, Fuss nach aussen, Fersenhub oder Streckung im Sprunggelenk
export const SIZE = 64, ARM = { L: 12, R: 29 }, LEG = { L: 46, R: 55 };
/** Stellen, die Richtungen sind und nach dem Mischen normiert werden */
export const DIRS = [...Object.values(ARM).flatMap(o => [o + 3, o + 11, o + 14]), ...Object.values(LEG).map(o => o + 3)];
export const HIP = [0, .929, 0], ANKLE = .0715, BALL = .125, HEEL = .055;
const FINGERS = { 0: [-12, -8, -4], 1: [62, 72, 42], 2: [24, 32, 20], 3: [78, 88, 55] }; // offen, Griff, locker, Faust
const THUMB = { 0: [[.75, .62, .1], [.85, .5, .05], [.9, .4, 0]], 1: [[.6, .4, .7], [.75, -.1, .65], [.75, -.55, -.1]], 2: [[.7, .5, .45], [.85, .2, .35], [.9, 0, .2]], 3: [[.55, .3, .8], [.6, -.4, .6], [.4, -.8, .2]] };
const GRIP = { 0: [.07, .03], 1: [.088, .03], 2: [.08, .035], 3: [.07, .03] }; // Abstand der Griffmitte vom Handgelenk: entlang der Hand, aus der Handfläche

/** Ruhemasse einmal je Skelett */
export function makeRig(bones) {
  const I = Object.fromEntries(bones.map((b, i) => [b.n, i])), h = n => bones[I[n]].h, side = {};
  for (const s of ['L', 'R']) {
    const n = x => h(`${x}.${s}`), sh = n('upperarm01'), el = n('lowerarm01'), wr = n('wrist'), hp = n('upperleg01'), kn = n('lowerleg01'), an = n('foot');
    const u0 = V.norm(V.sub(el, sh)), v0 = V.norm(V.sub(wr, el)), d0 = V.norm(V.sub(V.mix(n('finger2-1'), n('finger4-1'), .5), wr)), a0 = perp(V.sub(n('finger2-1'), n('finger5-1')), d0);
    let pn = V.cross(d0, a0); const sg = V.dot(pn, V.sub(bones[I[`finger3-3.${s}`]].t, h(`finger3-1.${s}`))) < 0 ? -1 : 1; pn = V.mul(pn, sg);
    const t0 = V.norm(V.sub(kn, hp)), k0 = V.norm(V.sub(an, kn)), hk = V.norm(V.cross(t0, [0, 0, -1]));
    side[s] = { s: s === 'L' ? 1 : -1, sh, u0, v0, d0, a0, pn, sg, h0: V.norm(V.cross(u0, v0)), bu: perp(v0, u0), l1: V.len(V.sub(el, sh)), l2: V.len(V.sub(wr, el)), hp, t0, k0, tb: V.cross(hk, t0), kb: V.cross(hk, k0), m1: V.len(V.sub(kn, hp)), m2: V.len(V.sub(an, kn)) };
  }
  return { bones, I, side, chest: I.spine01, order: bones.map(b => { const m = /^(.*)\.([LR])$/.exec(b.n); return { base: m ? m[1] : b.n, sd: m?.[2] }; }) };
}
/** Mittleres Gelenk zwischen a und c; p gibt an, wohin das Gelenk zeigt. */
function twoBone(a, c, l1, l2, p) {
  const d = V.sub(c, a), D = clamp(V.len(d), Math.abs(l1 - l2) + .01, (l1 + l2) * .9995), n = V.norm(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const m = V.add(a, V.add(V.mul(n, x), V.mul(perp(p, n), y))), e = V.add(a, V.mul(n, D)); return { u: V.norm(V.sub(m, a)), v: V.norm(V.sub(e, m)), miss: V.len(V.sub(c, e)) };
}
/**
 * Alle Knochen zu einer Haltung. mode: { L, R: { arm, hand, grip, space }, legs: { L, R } }
 * arm 'ik' (Griffmitte als Ziel) oder 'fk' (Richtung des Oberarms und Beugung), space w|c|p|h (Welt, Brustkorb, Becken, Kopf);
 * hand 'r' (Drehung im Unterarm), 'bar' (Griffachse liegt auf der Verbindung beider Hände), 'ax' (Griffachse), 'flat' (Fingerrichtung und Handfläche).
 */
export function solve(rig, p, mode) {
  const { bones, I } = rig, R = new Array(bones.length), T = new Array(bones.length), J = { L: {}, R: {} }, miss = {};
  const rootQ = Q.euler(p[3], p[4], p[5]), hip = [p[0], p[1], p[2]];
  const sp = Q.euler(p[6] / 5, p[8] / 5, p[7] / 5), nk = Q.euler(p[9] / 4, p[11] / 4, p[10] / 4);
  const frame = { w: null }, toWorld = (sp_, v, dir) => { if (sp_ === 'w') return v; const i = sp_ === 'p' ? 0 : sp_ === 'h' ? I.head : rig.chest; return dir ? Q.rot(R[i], v) : V.add(T[i], Q.rot(R[i], V.sub(v, bones[i].h))); }; void frame;
  const plan = {};
  const place = i => { const b = bones[i]; T[i] = b.p < 0 ? V.add(hip, Q.rot(rootQ, V.sub(b.h, HIP))) : V.add(T[b.p], Q.rot(R[b.p], V.sub(b.h, bones[b.p].h))); };
  // Rumpf und Kopf zuerst, weil Arme sich auf den Kopf beziehen dürfen
  for (let i = 0; i < bones.length; i++) { const { base, sd } = rig.order[i]; if (sd) continue; place(i); const par = bones[i].p < 0 ? rootQ : R[bones[i].p]; R[i] = base.startsWith('spine') ? Q.mul(par, sp) : /neck|head/.test(base) ? Q.mul(par, nk) : par; }
  // ── Arme ──
  const arm = (sd, barAxis) => {
    const o = ARM[sd], g = rig.side[sd], m = mode[sd], s = g.s, c = I[`clavicle.${sd}`], Rc = R[rig.chest], pole = V.norm(toWorld(m.space, [p[o + 3], p[o + 4], p[o + 5]], 1)), aim = [p[o], p[o + 1], p[o + 2]], tgt = m.arm === 'ik' ? toWorld(m.space, aim) : null;
    const grip = GRIP[m.grip], base = V.add(T[rig.chest], Q.rot(Rc, V.sub(bones[c].h, bones[rig.chest].h))), extra = Q.mul(Q.axis([0, 0, 1], p[o + 9] * s), Q.axis([0, 1, 0], -p[o + 10] * s)), sb = I[`shoulder01.${sd}`];
    let u = tgt ? V.norm(V.sub(tgt, V.add(base, Q.rot(Rc, V.sub(g.sh, bones[c].h))))) : V.norm(toWorld(m.space, aim, 1)), v = u, Rcl, Rsh, sh, hd, wr = tgt, lost = 0;
    let prev = 9; const n = tgt ? 28 : 1; // Handgelenk und Griff beeinflussen sich, darum schrittweise
    for (let k = 0; k < n; k++) {
      const full = Q.arc(Q.rot(Rc, g.u0), u), up = Q.slerp(Q.id, full, .26); Rcl = Q.mul(Q.slerp(Q.id, full, .09), Q.mul(Rc, extra)); Rsh = Q.mul(up, Q.mul(Rc, extra));
      const p1 = V.add(base, Q.rot(Rcl, V.sub(bones[sb].h, bones[c].h))); sh = V.add(p1, Q.rot(Rsh, V.sub(g.sh, bones[sb].h)));
      if (tgt) { const r = twoBone(sh, wr, g.l1, g.l2, pole); u = r.u; v = r.v; lost = r.miss; }
      else { const f = perp(V.mul(pole, -1), u, V.cross(u, [1, 0, 0])), b = p[o + 6] * RAD; v = V.add(V.mul(u, Math.cos(b)), V.mul(f, Math.sin(b))); }
      const fd = V.dot(u, v) < .996 ? perp(v, u) : perp(V.mul(pole, -1), u, V.cross(u, [1, 0, 0])), hg = V.norm(V.cross(u, fd)), w = V.cross(hg, v); let a, d;
      if (m.hand === 'flat') { d = V.norm([p[o + 11], p[o + 12], p[o + 13]]); const n = perp([p[o + 14], p[o + 15], p[o + 16]], d); a = V.mul(V.cross(n, d), g.sg); }
      else {
        a = m.hand === 'r' ? V.add(V.mul(w, Math.cos(p[o + 7] * RAD)), V.mul(hg, -s * Math.sin(p[o + 7] * RAD))) : m.hand === 'ax' ? V.norm([p[o + 14], p[o + 15], p[o + 16]]) : barAxis(sd);
        const vv = perp(v, a, w), pn = V.mul(V.cross(vv, a), g.sg), e = p[o + 8] * RAD; d = V.add(V.mul(vv, Math.cos(e)), V.mul(pn, -Math.sin(e))); if (m.hand === 'r') a = perp(a, d);
      }
      hd = Q.frames(g.d0, g.a0, d, a); plan[sd] = { u, v, fd, hg, hd };
      if (tgt) { const next = V.sub(tgt, Q.rot(hd, V.add(V.mul(g.d0, grip[0]), V.mul(g.pn, grip[1])))), e = V.len(V.sub(next, wr)); if (e < 2e-5 || k === n - 1) { if (e > .002) lost = Math.max(lost, e); break; } wr = k > 5 || e > prev * .8 ? V.mix(wr, next, k > 12 ? .25 : .45) : next; prev = e; }
    }
    miss[`arm${sd}`] = lost;
    const { fd, hg } = plan[sd], par = Rsh, full = Q.frames(g.u0, g.bu, u, fd), fore = Q.frames(g.v0, V.cross(g.h0, g.v0), v, V.cross(hg, v)), swing = Q.mul(Q.arc(Q.rot(par, g.u0), u), par), half = Q.slerp(swing, full, .5), tw = Q.slerp(fore, hd, .55);
    Object.assign(plan[sd], { clavicle: Rcl, shoulder01: Rsh, upperarm01: Q.mul(Q.arc(Q.rot(half, g.u0), u), half), upperarm02: full, lowerarm01: fore, lowerarm02: Q.mul(Q.arc(Q.rot(tw, g.v0), v), tw), wrist: hd });
    const el = V.add(sh, V.mul(u, g.l1)), w2 = V.add(el, V.mul(v, g.l2)); Object.assign(J[sd], { shoulder: sh, elbow: el, wrist: w2, grip: V.add(w2, Q.rot(hd, V.add(V.mul(g.d0, grip[0]), V.mul(g.pn, grip[1])))), hand: { d: Q.rot(hd, g.d0), a: Q.rot(hd, g.a0), n: Q.rot(hd, g.pn) } });
  };
  // Griffachse einer Stange: Verbindung beider Hände, notfalls die Schulterlinie
  const barAxis = sd => { const g = s => (mode[s].arm === 'ik' ? toWorld(mode[s].space, [p[ARM[s]], p[ARM[s] + 1], p[ARM[s] + 2]]) : J[s].grip), a = g('L'), b = g('R'), x = a && b && V.len(V.sub(a, b)) > .03 ? V.norm(V.sub(a, b)) : Q.rot(R[rig.chest], [1, 0, 0]); return V.mul(x, rig.side[sd].s * (mode[sd].over ? -1 : 1)); };
  arm('L', barAxis); arm('R', barAxis); if (mode.L.hand === 'bar' && mode.L.arm === 'fk') arm('L', barAxis);
  // ── Beine ──
  for (const sd of ['L', 'R']) {
    const o = LEG[sd], g = rig.side[sd], m = mode.legs[sd], s = g.s, hp = V.add(hip, Q.rot(rootQ, V.sub(g.hp, HIP))), aim = [p[o], p[o + 1], p[o + 2]], pole = V.norm(toWorld(m.space, [p[o + 3], p[o + 4], p[o + 5]], 1)); let u, v, foot, toes, lost = 0;
    if (m.leg === 'ik') {
      const at = toWorld(m.space, aim), flat0 = Q.axis([0, 1, 0], p[4] + p[o + 7] * s), face = Q.mul(Q.axis([0, 1, 0], p[4] * (m.space === 'w' ? 1 : 1) + p[o + 7] * s), Q.axis([1, 0, 0], p[o + 8])), z = p[o + 8] >= 0 ? BALL : -HEEL, flat = Q.axis([0, 1, 0], p[4] + p[o + 7] * s); foot = face; if (p[o + 8] > 0) toes = Q.mul(flat0, Q.axis([1, 0, 0], Math.max(0, p[o + 8] - 75)));
      const an = V.add(V.add(at, Q.rot(flat, [0, 0, z])), Q.rot(face, [0, ANKLE, -z])), r = twoBone(hp, an, g.m1, g.m2, pole); u = r.u; v = r.v; lost = r.miss;
    } else { u = V.norm(toWorld(m.space, aim, 1)); const b = p[o + 6] * RAD, f = perp(V.mul(pole, -1), u, V.cross([1, 0, 0], u)); v = V.add(V.mul(u, Math.cos(b)), V.mul(f, Math.sin(b))); }
    miss[`leg${sd}`] = lost;
    const f = V.dot(u, v) < .996 ? perp(v, u) : perp(V.mul(pole, -1), u, V.cross([1, 0, 0], u)), hg = V.norm(V.cross(u, f)), th = Q.frames(g.t0, g.tb, u, V.cross(hg, u)), sk = Q.frames(g.k0, g.kb, v, V.cross(hg, v));
    if (!foot) foot = Q.mul(sk, Q.mul(Q.axis([0, 1, 0], p[o + 7] * s), Q.axis([1, 0, 0], p[o + 8])));
    plan[`leg${sd}`] = { upperleg01: th, upperleg02: th, lowerleg01: sk, lowerleg02: sk, foot, toes: toes || foot };
    const kn = V.add(hp, V.mul(u, g.m1)), an = V.add(kn, V.mul(v, g.m2)); Object.assign(J[sd], { hip: hp, knee: kn, ankle: an, toe: V.add(an, Q.rot(foot, [0, -ANKLE, BALL])), heel: V.add(an, Q.rot(foot, [0, -ANKLE, -HEEL])) });
  }
  // ── Rest der Knochen ──
  for (let i = 0; i < bones.length; i++) {
    const { base, sd } = rig.order[i]; if (!sd) continue; place(i); const par = R[bones[i].p], q = plan[sd][base] || plan[`leg${sd}`][base]; if (q) { R[i] = q; continue; }
    const fi = /^finger(\d)-(\d)$/.exec(base); if (!fi) { R[i] = par; continue; }
    const f = +fi[1], j = +fi[2], g = rig.side[sd], k = mode[sd].grip;
    if (f === 1) { const b = bones[i], [x, y, z] = THUMB[k][j - 1]; R[i] = Q.mul(plan[sd].wrist, Q.arc(V.norm(V.sub(b.t, b.h)), V.norm(V.add(V.add(V.mul(g.d0, x), V.mul(g.a0, y)), V.mul(g.pn, z))))); }
    else R[i] = Q.mul(par, Q.axis(V.cross(g.d0, g.pn), FINGERS[k][j - 1] + (f === 5 && k ? 6 : 0)));
  }
  return { R, T, J, miss };
}
/** Bezugssysteme für Geräte: Ursprung und Drehung. w, bar, mid, L, R (Hand), Lg, Rg (Hand, aber y zeigt nach oben) oder ein Knochen (Punkte in Ruhelage). */
export function frameOf(rig, sol, f) {
  const { J, R, T } = sol; if (f === 'w') return { q: Q.id, o: [0, 0, 0] };
  const basis = (x, y) => Q.frames([1, 0, 0], [0, 1, 0], x, perp(y, x, [0, 0, 1]));
  if (f === 'bar' || f === 'mid') { const a = J.L.grip, b = J.R.grip, d = V.sub(a, b), x = V.len(d) > .03 ? V.norm(d) : V.mul(J.L.hand.a, -1); return { q: basis(x, f === 'bar' ? V.add(J.L.hand.d, J.R.hand.d) : [0, 1, 0]), o: V.mix(a, b, .5) }; }
  if (f === 'L' || f === 'R') return { q: basis(J[f].hand.a, J[f].hand.d), o: J[f].grip };
  if (f === 'Lg' || f === 'Rg') return { q: basis(perp(J[f[0]].hand.a, [0, 1, 0]), [0, 1, 0]), o: J[f[0]].grip };
  // Kettlebell beim Umsetzen und Reissen: hängt in Verlängerung des Unterarms und kippt auf den Handrücken, sobald er nach oben zeigt
  if (f === 'Lk' || f === 'Rk') { const j = J[f[0]], a = j.hand.a, v = perp(V.norm(V.sub(j.wrist, j.elbow)), a, j.hand.d), n = perp(V.mul(j.hand.n, -1), v), t = clamp(v[1] / .8, 0, 1), w = 120 * RAD * t * t * (3 - 2 * t); return { q: basis(a, V.mul(V.add(V.mul(v, Math.cos(w)), V.mul(n, Math.sin(w))), -1)), o: j.grip }; }
  const i = rig.I[f]; if (i === undefined) throw new Error(`Unbekanntes Bezugssystem ${f}`);
  return { q: R[i], o: V.sub(T[i], Q.rot(R[i], rig.bones[i].h)) };
}
export const toFrame = (fr, v) => V.add(fr.o, Q.rot(fr.q, v));

// ── Zeitverlauf ──
// Eine Bewegung ist eine geschlossene Folge von Haltungen: hold Sekunden halten, dann move Sekunden zur nächsten. via: ohne Halt durchlaufen.
export const loopSeconds = m => (m.keys.length < 2 ? 0 : m.time.reduce((s, [h, d]) => s + h + d, 0));
const easeIn = t => t * t * t * (t * (6 * t - 15) + 10);
/** Haltung zur Zeit t (Sekunden, läuft endlos) */
export function sample(m, t) {
  const K = m.keys, n = K.length; if (n < 2) return K[0]; let x = ((t % loopSeconds(m)) + loopSeconds(m)) % loopSeconds(m), i = 0;
  for (; i < n; i++) { const [h, d] = m.time[i]; if (x < h) return K[i]; x -= h; if (x < d) break; x -= d; }
  if (i === n) return K[0];
  const j = (i + 1) % n, d = m.time[i][1], u = x / d, va = m.via?.[i], vb = m.via?.[j], out = new Float64Array(SIZE);
  if (!va && !vb) { const e = easeIn(u); for (let k = 0; k < SIZE; k++) out[k] = K[i][k] + (K[j][k] - K[i][k]) * e; }
  else { // kubisch mit stetiger Geschwindigkeit in den Durchgangspunkten
    const a = K[(i + n - 1) % n], b = K[(j + 1) % n], da = m.time[(i + n - 1) % n][1], db = m.time[j][1], u2 = u * u, u3 = u2 * u;
    const slope = (l, c, r, d1, d2) => { const s1 = (c - l) / d1, s2 = (r - c) / d2; return s1 * s2 <= 0 ? 0 : 2 * s1 * s2 / (s1 + s2); };
    for (let k = 0; k < SIZE; k++) { const p = K[i][k], q = K[j][k], m0 = va ? slope(a[k], p, q, da, d) * d : 0, m1 = vb ? slope(p, q, b[k], d, db) * d : 0; out[k] = (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * q + (u3 - u2) * m1; }
  }
  for (const o of DIRS) { const l = Math.hypot(out[o], out[o + 1], out[o + 2]); if (l > 1e-4) for (let k = 0; k < 3; k++) out[o + k] /= l; }
  return out;
}
/** Kompakte Form aus assets/figures in eine abspielbare Bewegung auflösen: erste Haltung ganz, weitere als Änderungen [Stelle, Wert, …]. */
export function unpack(c) {
  const keys = [Float64Array.from({ length: SIZE }, (_, i) => c.k[0][i] || 0)];
  for (const d of c.k.slice(1)) { const a = Float64Array.from(keys[0]); for (let i = 0; i < d.length; i += 2) a[d[i]] = d[i + 1]; keys.push(a); }
  const hand = t => { const [arm, space, hnd, grip] = t.split(' '); return { arm, space, hand: hnd === 'over' || hnd === 'under' ? 'bar' : hnd, over: hnd === 'over', grip: +grip }; }, leg = t => { const [l, space] = t.split(' '); return { leg: l, space }; };
  return { keys, time: c.t || [[0, 0]], via: c.v, still: c.s ?? Math.min(1, keys.length - 1), mode: { L: hand(c.m[0]), R: hand(c.m[1]), legs: { L: leg(c.m[2]), R: leg(c.m[3]) } }, cam: c.c, props: c.p || [], muscles: c.u };
}
