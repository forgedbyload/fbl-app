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

const DEV = [20, 30]; // Handgelenk seitlich: höchstens so viele Grad zum Daumen und zum kleinen Finger
/** Griffachse a so kippen, dass das Handgelenk seitlich höchstens bis DEV abknickt (v Unterarm). Bis zur Hälfte bleibt sie unverändert, danach nähert sie sich weich der Grenze. Freie Gewichte kippen mit, an festen Griffen liegt die Hand schräg. */
const within = (a, v, alt) => { const x = clamp(V.dot(a, v), -1, 1), t = Math.asin(x) / RAD, m = DEV[x > 0 ? 1 : 0], h = m / 2, w = Math.abs(t); if (w <= h) return a; const e = (h + h * (1 - Math.exp((h - w) / h))) * RAD * Math.sign(t); return V.add(V.mul(perp(a, v, alt), Math.cos(e)), V.mul(v, Math.sin(e))); };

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
 * hand 'r' (Drehung im Unterarm), 'bar' (Griffachse liegt auf der Verbindung beider Hände), 'ax' (Griffachse), 'frei' (Griffachse, aber quer zum Unterarm gehalten: das Gewicht dreht mit der Hand), 'fest' (starre Stange an der Hand: Sie behält die Griffachse, die Hand fasst schräg), 'flat' (Fingerrichtung und Handfläche).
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
    let prev = 9, best = 9, keep = null; const n = tgt ? 40 : 1; // Handgelenk und Griff beeinflussen sich, darum schrittweise; am Ende gilt die beste Näherung, nicht die letzte
    for (let k = 0; k < n; k++) { if (tgt && k === n - 1 && keep) wr = keep;
      const full = Q.arc(Q.rot(Rc, g.u0), u), up = Q.slerp(Q.id, full, .26); Rcl = Q.mul(Q.slerp(Q.id, full, .09), Q.mul(Rc, extra)); Rsh = Q.mul(up, Q.mul(Rc, extra));
      const p1 = V.add(base, Q.rot(Rcl, V.sub(bones[sb].h, bones[c].h))); sh = V.add(p1, Q.rot(Rsh, V.sub(g.sh, bones[sb].h)));
      if (tgt) { const r = twoBone(sh, wr, g.l1, g.l2, pole); u = r.u; v = r.v; lost = r.miss; }
      else { const f = perp(V.mul(pole, -1), u, V.cross(u, [1, 0, 0])), b = p[o + 6] * RAD; v = V.add(V.mul(u, Math.cos(b)), V.mul(f, Math.sin(b))); }
      const fd = V.dot(u, v) < .996 ? perp(v, u) : perp(V.mul(pole, -1), u, V.cross(u, [1, 0, 0])), hg = V.norm(V.cross(u, fd)), w = V.cross(hg, v); let a, d, ax;
      if (m.hand === 'flat') { d = V.norm([p[o + 11], p[o + 12], p[o + 13]]); const n = perp([p[o + 14], p[o + 15], p[o + 16]], d); a = V.mul(V.cross(n, d), g.sg); }
      else {
        a = m.hand === 'r' ? V.add(V.mul(w, Math.cos(p[o + 7] * RAD)), V.mul(hg, -s * Math.sin(p[o + 7] * RAD))) : /ax|frei|fest/.test(m.hand) ? V.norm([p[o + 14], p[o + 15], p[o + 16]]) : barAxis(sd);
        ax = m.hand === 'fest' && a; if (m.hand === 'frei') a = V.norm(V.sub(a, V.mul(v, V.dot(a, v) * .85))); else if (m.hand !== 'r') a = within(a, v, w);
        const vv = perp(v, a, w), pn = V.mul(V.cross(vv, a), g.sg), e = p[o + 8] * RAD; d = V.add(V.mul(vv, Math.cos(e)), V.mul(pn, -Math.sin(e))); if (m.hand === 'r') a = perp(a, d);
      }
      hd = Q.frames(g.d0, g.a0, d, a); plan[sd] = { u, v, fd, hg, hd, ax };
      if (tgt) { const next = V.sub(tgt, Q.rot(hd, V.add(V.mul(g.d0, grip[0]), V.mul(g.pn, grip[1])))), e = V.len(V.sub(next, wr)); if (e < best) { best = e; keep = wr; } if (e < 2e-5 || k === n - 1) { if (e > .002) lost = Math.max(lost, e); break; } wr = k > 5 || e > prev * .8 ? V.mix(wr, next, k > 24 ? .12 : k > 12 ? .25 : .45) : next; prev = e; }
    }
    miss[`arm${sd}`] = lost;
    const { fd, hg, ax } = plan[sd], par = Rsh, full = Q.frames(g.u0, g.bu, u, fd), fore = Q.frames(g.v0, V.cross(g.h0, g.v0), v, V.cross(hg, v)), swing = Q.mul(Q.arc(Q.rot(par, g.u0), u), par), half = Q.slerp(swing, full, .5), tw = Q.slerp(fore, hd, .55);
    Object.assign(plan[sd], { clavicle: Rcl, shoulder01: Rsh, upperarm01: Q.mul(Q.arc(Q.rot(half, g.u0), u), half), upperarm02: full, lowerarm01: fore, lowerarm02: Q.mul(Q.arc(Q.rot(tw, g.v0), v), tw), wrist: hd });
    const el = V.add(sh, V.mul(u, g.l1)), w2 = V.add(el, V.mul(v, g.l2)); Object.assign(J[sd], { shoulder: sh, elbow: el, wrist: w2, grip: V.add(w2, Q.rot(hd, V.add(V.mul(g.d0, grip[0]), V.mul(g.pn, grip[1])))), hand: { d: Q.rot(hd, g.d0), a: ax || Q.rot(hd, g.a0), n: Q.rot(hd, g.pn) } });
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
  // Gleiche Halbkugel wie der Elternknochen: Sonst mischen Nachbarpunkte gegenläufige Quaternionen und die Haut reisst
  for (let i = 0; i < bones.length; i++) { const a = R[bones[i].p], b = R[i]; if (a && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0) R[i] = [-b[0], -b[1], -b[2], -b[3]]; }
  return { R, T, J, miss, neck: I.neck01 };
}
// ── Haut ── Mischung um Drehzentren: Die Drehungen aller beteiligten Knochen werden als Quaternion gemischt, die Lage über das Drehzentrum c.
/** Punkt p mit Zentrum c und Gewichten [[Knochen, Anteil]] in der Haltung sol; dieselbe Rechnung wie im Shader von stage3d.js */
export function skin(rig, sol, p, c, w) {
  const q = [0, 0, 0, 0]; let o = [0, 0, 0];
  for (const [i, x] of w) { const r = sol.R[i]; for (let k = 0; k < 4; k++) q[k] += r[k] * x; o = V.add(o, V.mul(V.add(sol.T[i], Q.rot(r, V.sub(c, rig.bones[i].h))), x)); }
  const l = Math.hypot(...q); return V.add(o, Q.rot(q.map(x => x / l), V.sub(p, c)));
}
/** Wölbung der Muskeln in Metern je Seite: Ein Muskel wird dicker, wenn er sich verkürzt, und flacher, wenn er gedehnt ist. */
export function bulges(sol) {
  const f = (a, b, c) => 1 - Math.acos(clamp(V.dot(V.norm(V.sub(a, b)), V.norm(V.sub(c, b))), -1, 1)) / Math.PI, out = {}, neck = sol.T[sol.neck];
  for (const s of ['L', 'R']) {
    const j = sol.J[s], el = f(j.shoulder, j.elbow, j.wrist), kn = f(j.hip, j.knee, j.ankle), hp = f(neck, j.hip, j.knee), an = f(j.knee, j.ankle, j.toe) - .5, up = 1 - f(j.hip, j.shoulder, j.elbow); // 0 gestreckt … 1 ganz gebeugt; up: Arm unten 0, über Kopf 1
    out[s] = { biceps: .013 * el - .001, triceps: .006 * (1 - el) - .003 * el, forearms: .004 * el, quadriceps: .005 * (1 - kn), hamstrings: .009 * kn, calves: .004 * kn + .012 * clamp(an + .1, -.2, .5), gluteus_maximus: .007 * (1 - 2.2 * hp), gluteus_medius: .003, deltoid_lateral: .009 * up, deltoid_anterior: .007 * up, deltoid_posterior: .005 * up, trapezius_upper: .006 * up, latissimus_dorsi: .005 * (1 - up), pectoralis_major: .004 * (1 - up) };
  }
  return out;
}
/** Bezugssysteme für Geräte: Ursprung und Drehung. w, bar, mid, L, R (Hand), Lg, Rg (Hand, aber y zeigt nach oben), Lp, Rp, mp (hängende Last, die schwingt) oder ein Knochen (Punkte in Ruhelage). */
export function frameOf(rig, sol, f) {
  const { J, R, T } = sol; if (f === 'w') return { q: Q.id, o: [0, 0, 0] };
  const basis = (x, y) => Q.frames([1, 0, 0], [0, 1, 0], x, perp(y, x, [0, 0, 1]));
  if (f === 'bar' || f === 'mid') { const a = J.L.grip, b = J.R.grip, d = V.sub(a, b), x = V.len(d) > .03 ? V.norm(d) : V.mul(J.L.hand.a, -1); return { q: basis(x, f === 'bar' ? V.add(J.L.hand.d, J.R.hand.d) : [0, 1, 0]), o: V.mix(a, b, .5) }; }
  if (f.length === 2 && f[1] === 'p') { const g = hinge(sol, f); return { q: basis(g.x, V.mul(hang(rig, sol, f, g.x), -1)), o: g.o }; }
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
const WIDE = [.7, 1.1], SHORT = .32, G = 9.81; // kürzere Halte sind Umkehrpunkte: Dort wechselt die Richtung ohne Stillstand
/** Stützstellen: Zeit, Haltung und ob die Figur dort ruht. Kurze Halte schrumpfen auf ihre Mitte, lange behalten Anfang und Ende. */
const plans = new WeakMap();
function planOf(m) {
  let p = plans.get(m); if (p) return p;
  const kn = []; let t = 0; m.time.forEach(([h, d], i) => { if (m.via?.[i] || h <= SHORT) kn.push({ t: t + h / 2, k: i, stop: !m.via?.[i] }); else kn.push({ t, k: i, stop: 1, rest: 1 }, { t: t + h, k: i, stop: 1, rest: 1 }); t += h + d; });
  plans.set(m, p = { kn, T: t, v: kn.map(() => new Float64Array(SIZE)), a: kn.map(() => new Float64Array(SIZE)) });
  const n = kn.length, K = m.keys, gap = i => (kn[(i + 1) % n].t - kn[i].t + (i === n - 1 ? t : 0)) || 1e-6;
  // Geschwindigkeit und Beschleunigung an den Stützstellen. An einer Umkehr bleibt die Beschleunigung stehen, dadurch federt die Bewegung durch, statt einzufrieren.
  for (let i = 0; i < n; i++) { if (kn[i].rest) continue; const h = (i + n - 1) % n, j = (i + 1) % n, d1 = gap(h), d2 = gap(i); for (let c = 0; c < SIZE; c++) { const s1 = (K[kn[i].k][c] - K[kn[h].k][c]) / d1, s2 = (K[kn[j].k][c] - K[kn[i].k][c]) / d2; if (!s1 || !s2) continue; if (s1 * s2 < 0) p.a[i][c] = Math.sign(s2) * Math.min(6 * Math.abs(s1) / d1, 6 * Math.abs(s2) / d2); else if (!kn[i].stop) { p.v[i][c] = Math.sign(s1) * Math.min(Math.abs(s1 * d2 + s2 * d1) / (d1 + d2), 2.6 * Math.abs(s1), 2.6 * Math.abs(s2)); p.a[i][c] = 2 * (s2 - s1) / (d1 + d2); } } }
  // Richtungen: Weite Schwenks laufen auf dem Kreisbogen statt auf der Sehne, sonst schnellt der Arm durch die Schulter
  p.arcs = [...DIRS, ...['L', 'R'].flatMap(s => [...(m.mode[s].arm === 'fk' ? [ARM[s]] : []), ...(m.mode.legs[s].leg === 'fk' ? [LEG[s]] : [])])].map(o => arcOf(K, kn, gap, o)).filter(Boolean);
  // Flug: Zwischen Absprung und Landung wirkt nur die Schwerkraft auf die Höhe des Beckens
  for (const [from, to] of m.fly || []) { const a = kn.findIndex(x => x.k === from), b = kn.findIndex(x => x.k === to), D = (kn[b].t - kn[a].t + t) % t, y0 = K[from][1], y1 = K[to][1], v0 = (y1 - y0) / D + G * D / 2; p.fly = [...(p.fly || []), { t: kn[a].t, D, y0, v0 }]; p.v[a][1] = v0; p.v[b][1] = v0 - G * D; p.a[a][1] = p.a[b][1] = 0; }
  return p;
}
/** Weg einer Richtung (drei Zahlen ab o) über alle Stützstellen: Winkel je Abschnitt, Winkelgeschwindigkeit und -beschleunigung an den Enden. null, wenn kein Abschnitt weit schwenkt. */
function arcOf(K, kn, gap, o) {
  if (kn.some(x => Math.hypot(K[x.k][o], K[x.k][o + 1], K[x.k][o + 2]) < .01)) return null; // unbenutzte Richtung
  const n = kn.length, D = kn.map(x => V.norm([K[x.k][o], K[x.k][o + 1], K[x.k][o + 2]])), th = D.map((a, i) => Math.acos(clamp(V.dot(a, D[(i + 1) % n]), -1, 1))); if (Math.max(...th) < WIDE[0]) return null;
  const tan = (a, b) => perp(b, a, [0, 0, 1]), v = new Float64Array(n), a0 = new Float64Array(n), a1 = new Float64Array(n);
  for (let i = 0; i < n; i++) { const h = (i + n - 1) % n, j = (i + 1) % n, d1 = gap(h), d2 = gap(i), s1 = th[h] / d1, s2 = th[i] / d2; if (kn[i].rest || s1 < 1e-6 || s2 < 1e-6) continue; const c = V.dot(V.mul(tan(D[i], D[h]), -1), tan(D[i], D[j])); if (c > 0 && !kn[i].stop) v[i] = Math.min((s1 * d2 + s2 * d1) / (d1 + d2), 2.6 * s1, 2.6 * s2) * c; else if (c < 0) { a0[i] = Math.min(6 * s1 / d1, 6 * s2 / d2) * -c; a1[i] = -a0[i]; } }
  return { o, D, th, v, a0, a1 };
}
/** Köpfe, Wirbelsäule und Handgelenke folgen dem Antrieb etwas später (Sekunden), wie bei echten Bewegungen die Kette von innen nach aussen läuft. */
const LAG = new Float64Array(SIZE); [6, 7, 8].forEach(i => { LAG[i] = .025; }); [9, 10, 11].forEach(i => { LAG[i] = .07; }); [ARM.L + 8, ARM.R + 8].forEach(i => { LAG[i] = .04; });
/** Haltung zur Zeit t (Sekunden, läuft endlos) */
export function sample(m, t) {
  const K = m.keys; if (K.length < 2) return K[0];
  const p = planOf(m), { kn, T, v, a } = p, n = kn.length, out = new Float64Array(SIZE), wrap = x => ((x % T) + T) % T, soft = Math.min(1, T / 2.2);
  let lag = -1, i, j, d, B;
  const seek = l => { lag = l; let x = wrap(t - l); i = n - 1; for (let k = 0; k < n; k++) if (kn[k].t <= x) i = k; if (x < kn[0].t) x += T; j = (i + 1) % n; d = (kn[j].t - kn[i].t + (i === n - 1 ? T : 0)) || 1e-6; const u = (x - kn[i].t) / d, u2 = u * u, u3 = u2 * u, u4 = u3 * u, u5 = u4 * u, e = 10 * u3 - 15 * u4 + 6 * u5; B = [e, (u - 6 * u3 + 8 * u4 - 3 * u5) * d, (-4 * u3 + 7 * u4 - 3 * u5) * d, (.5 * u2 - 1.5 * u3 + 1.5 * u4 - .5 * u5) * d * d, (.5 * u3 - u4 + .5 * u5) * d * d]; };
  const fest = ['L', 'R'].some(s => m.mode[s].arm === 'ik' && m.mode[s].space === 'w'); // Hände an Stange oder Boden: Der Rumpf darf ihnen nicht nachlaufen
  for (let c = 0; c < SIZE; c++) { const l = fest && c < 9 ? 0 : LAG[c] * soft; if (l !== lag) seek(l); const q0 = K[kn[i].k][c], q1 = K[kn[j].k][c]; out[c] = q0 === q1 ? q0 : q0 + (q1 - q0) * B[0] + v[i][c] * B[1] + v[j][c] * B[2] + a[i][c] * B[3] + a[j][c] * B[4]; }
  for (const g of p.arcs) { // lag gilt je Zahl, für Richtungen ist er 0
    if (lag !== 0) seek(0); const th = g.th[i], w = clamp((th - WIDE[0]) / (WIDE[1] - WIDE[0]), 0, 1); if (!w) continue;
    const e = B[0] + (g.v[i] * B[1] + g.v[j] * B[2] + g.a0[i] * B[3] + g.a1[j] * B[4]) / th, A = g.D[i], T_ = perp(g.D[j], A, [0, 0, 1]), r = V.add(V.mul(A, Math.cos(th * e)), V.mul(T_, Math.sin(th * e))), l = Math.hypot(out[g.o], out[g.o + 1], out[g.o + 2]) || 1; for (let k = 0; k < 3; k++) out[g.o + k] = out[g.o + k] / l * (1 - w) + r[k] * w;
  }
  for (const f of p.fly || []) { const x = wrap(t - f.t); if (x < f.D) out[1] = f.y0 + f.v0 * x - G / 2 * x * x; }
  // Atmung: Brustkorb und Schultern heben sich einmal je Wiederholung
  const br = .5 - .5 * Math.cos(2 * Math.PI * t / T * Math.max(1, Math.round(T / 3.6))); if (!fest) { out[6] -= .9 * br; out[ARM.L + 9] += 1.1 * br; out[ARM.R + 9] += 1.1 * br; }
  for (const o of DIRS) { const l = Math.hypot(out[o], out[o + 1], out[o + 2]); if (l > 1e-4) for (let k = 0; k < 3; k++) out[o + k] /= l; }
  return out;
}
/** Figur zur Zeit t; merkt sich die Bewegung, damit hängende Lasten schwingen können. */
export const poseAt = (rig, m, t) => Object.assign(solve(rig, sample(m, t), m.mode), { move: m, t });

// ── Hängende Lasten ── Pendel am Griff, angetrieben von der Bewegung der Hand. Einmal je Bewegung über mehrere Schleifen gerechnet, bis es sich wiederholt.
const swings = new WeakMap(), ROD = .17, STEPS = 40;
const hinge = (sol, f) => { const J = sol.J; if (f === 'bp' || f === 'mp') { const a = J.L.grip, b = J.R.grip, x = V.sub(a, b); return { o: V.mix(a, b, .5), x: V.len(x) > .03 ? V.norm(x) : V.mul(J.L.hand.a, -1), d: V.norm(V.add(J.L.hand.d, J.R.hand.d)) }; } const j = J[f[0]]; return { o: j.grip, x: j.hand.a, d: j.hand.d }; };
function swingOf(rig, m, f) {
  const T = loopSeconds(m); if (!T || T > 12) return null;
  let e = swings.get(m); if (!e) swings.set(m, e = {}); if (e[f]) return e[f];
  const n = Math.ceil(T * STEPS), h = T / n, H = Array.from({ length: n }, (_, i) => hinge(solve(rig, sample(m, i * h), m.mode), f)), acc = H.map((_, i) => V.mul(V.add(V.sub(H[(i + 1) % n].o, V.mul(H[i].o, 2)), H[(i + n - 1) % n].o), 1 / h / h));
  const flat = acc.map((_, i) => [0, 1, 2].map(k => (acc[(i + n - 1) % n][k] + 2 * acc[i][k] + acc[(i + 1) % n][k]) / 4)); // Messrauschen der zweiten Ableitung
  let d = [0, -1, 0], w = [0, 0, 0]; const out = new Array(n), sub = 8, dt = h / sub, loops = Math.max(3, Math.ceil(5 / T));
  for (let r = 0; r < loops; r++) for (let i = 0; i < n; i++) {
    out[i] = d; const b = H[(i + 1) % n];
    for (let q = 0; q < sub; q++) { const x = V.norm(V.mix(H[i].x, b.x, q / sub)), hd = V.sub(b.d, H[i].d), pull = V.sub([0, -G, 0], V.mix(flat[i], flat[(i + 1) % n], q / sub)), lim = V.dot(d, V.mix(H[i].d, b.d, q / sub)); let f_ = V.add(V.mul(pull, 1 / ROD), V.mul(V.sub(w, V.mul(hd, 1 / h)), -13)); if (lim < .35) f_ = V.add(f_, V.mul(V.mix(H[i].d, b.d, q / sub), (.35 - lim) * 160)); // Reibung am Griff; das Handgelenk begrenzt den Ausschlag
      f_ = V.sub(f_, V.mul(d, V.dot(f_, d))); w = V.add(w, V.mul(f_, dt)); d = perp(V.add(d, V.mul(w, dt)), x, [0, -1, 0]); w = V.sub(w, V.mul(d, V.dot(w, d))); }
  }
  return (e[f] = { h, n, dirs: out });
}
/** Richtung vom Griff zur Last */
function hang(rig, sol, f, x) { const s = sol.move && swingOf(rig, sol.move, f); if (!s) return perp([0, -1, 0], x, sol.J[f === 'Rp' ? 'R' : 'L'].hand.d); const T = s.h * s.n, u = ((sol.t % T) + T) % T / s.h, i = Math.floor(u) % s.n; return perp(V.mix(s.dirs[i], s.dirs[(i + 1) % s.n], u - Math.floor(u)), x, [0, -1, 0]); }
/** Kompakte Form aus assets/figures in eine abspielbare Bewegung auflösen: erste Haltung ganz, weitere als Änderungen [Stelle, Wert, …]. */
export function unpack(c) {
  const keys = [Float64Array.from({ length: SIZE }, (_, i) => c.k[0][i] || 0)];
  for (const d of c.k.slice(1)) { const a = Float64Array.from(keys[0]); for (let i = 0; i < d.length; i += 2) a[d[i]] = d[i + 1]; keys.push(a); }
  const hand = t => { const [arm, space, hnd, grip] = t.split(' '); return { arm, space, hand: hnd === 'over' || hnd === 'under' ? 'bar' : hnd, over: hnd === 'over', grip: +grip }; }, leg = t => { const [l, space] = t.split(' '); return { leg: l, space }; };
  return { keys, time: c.t || [[0, 0]], via: c.v, fly: c.f, still: c.s ?? Math.min(1, keys.length - 1), mode: { L: hand(c.m[0]), R: hand(c.m[1]), legs: { L: leg(c.m[2]), R: leg(c.m[3]) } }, cam: c.c, props: c.p || [], muscles: c.u };
}
