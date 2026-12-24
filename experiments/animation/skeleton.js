// Skelett mit festen Gliedlängen (Drillis & Contini, Körpergrösse 1.78 m) und Zwei-Knochen-IK.
// x = seitlich, y = oben, z = Blickrichtung. Alle Längen in Metern.
export const L = { thigh: .436, shank: .438, upper: .331, fore: .26, hand: .075, trunk: .5, shoulder: .185, hip: .092, ankle: .075, foot: .17 };
export const V = {
  add: (a, b) => a.map((v, i) => v + b[i]), sub: (a, b) => a.map((v, i) => v - b[i]), mul: (a, s) => a.map(v => v * s), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: a => Math.hypot(...a), norm: a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, lerp: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  slerp(a, b, t) { a = V.norm(a); b = V.norm(b); const w = Math.acos(Math.max(-1, Math.min(1, V.dot(a, b)))); if (w < 1e-4) return a; const s = Math.sin(w); return V.norm(V.add(V.mul(a, Math.sin((1 - t) * w) / s), V.mul(b, Math.sin(t * w) / s))); },
};
export const angle = (a, b, c) => Math.acos(Math.max(-1, Math.min(1, V.dot(V.norm(V.sub(a, b)), V.norm(V.sub(c, b)))))) * 180 / Math.PI;
/** Mittelgelenk zwischen root und target; pole gibt die Beugerichtung vor. miss > 0: Ziel ausser Reichweite. */
export function ik(root, target, l1, l2, pole) {
  const d = V.sub(target, root), dist = V.len(d), max = (l1 + l2) * .9995, D = Math.min(dist, max), n = V.norm(d);
  const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const p = V.norm(V.sub(pole, V.mul(n, V.dot(pole, n))));
  return { mid: V.add(root, V.add(V.mul(n, a), V.mul(p, h))), end: V.add(root, V.mul(n, D)), miss: Math.max(0, dist - max) };
}
const mirror = (v, s) => [v[0] * s, v[1], v[2]];
const pick = (v, i) => (v && v.l ? (i ? v.r : v.l) : v); // {l, r} = Seiten verschieden

/**
 * Haltung → Gelenkpositionen. pose:
 *  pelvis [x,y,z], pitch (Rumpfneigung in Grad, + nach vorn, -90 = Rückenlage), curve (Beugung der oberen Wirbelsäule), look, shrug
 *  legs {ankle, knee(Pol), toe} | arms {upper, fore} (Richtungen) oder {grip, elbow(Pol)}
 *  Seitenwerte gelten für links (+x) und werden gespiegelt; {l, r} überschreibt je Seite.
 */
export function solve(pose) {
  const r = Math.PI / 180, dir = a => [0, Math.cos(a * r), Math.sin(a * r)], fwd = a => [0, -Math.sin(a * r), Math.cos(a * r)];
  const p1 = pose.pitch - (pose.curve || 0) / 2, p2 = pose.pitch + (pose.curve || 0) / 2;
  const J = { pelvis: pose.pelvis, waist: V.add(pose.pelvis, V.mul(dir(p1), L.trunk * .42)) };
  J.chest = V.add(J.waist, V.mul(dir(p2), L.trunk * .58)); J.up = dir(p2); J.fwd = fwd(p2); J.upLow = dir(p1);
  const look = pose.look ?? pose.pitch * .55; J.headUp = dir(look); J.headFwd = fwd(look);
  J.neck = V.add(J.chest, V.mul(J.up, .07)); J.head = V.add(J.neck, V.mul(dir((look + p2) / 2), .17));
  J.miss = 0;
  ['L', 'R'].forEach((k, i) => {
    const s = i ? -1 : 1, g = o => mirror(pick(o, i), s);
    const sh = J['shoulder' + k] = V.add(J.chest, V.add([L.shoulder * s, 0, 0], V.add(V.mul(J.up, pick(pose.shrug, i) || 0), V.mul(J.fwd, pose.protract || 0))));
    if (pose.arms.grip) {
      const q = ik(sh, g(pose.arms.grip), L.upper, L.fore + L.hand, g(pose.arms.elbow)); J['elbow' + k] = q.mid; J['grip' + k] = q.end; J.miss = Math.max(J.miss, q.miss);
    } else {
      J['elbow' + k] = V.add(sh, V.mul(V.norm(g(pose.arms.upper)), L.upper)); J['grip' + k] = V.add(J['elbow' + k], V.mul(V.norm(g(pose.arms.fore)), L.fore + L.hand));
    }
    J['wrist' + k] = V.lerp(J['elbow' + k], J['grip' + k], L.fore / (L.fore + L.hand));
    const hip = J['hip' + k] = V.add(J.pelvis, [L.hip * s, 0, 0]), leg = pose.legs;
    if (leg.ankle) { const q = ik(hip, g(leg.ankle), L.thigh, L.shank, g(leg.knee)); J['knee' + k] = q.mid; J['ankle' + k] = q.end; J.miss = Math.max(J.miss, q.miss); }
    else { J['knee' + k] = V.add(hip, V.mul(V.norm(g(leg.thigh)), L.thigh)); J['ankle' + k] = V.add(J['knee' + k], V.mul(V.norm(g(leg.shank)), L.shank)); }
    J['toe' + k] = V.add(J['ankle' + k], V.mul(V.norm(g(leg.toe)), L.foot));
  });
  return J;
}
/** Schwerpunkt aus Segmentmassen (Winter), optional mit Hanteln. */
export function com(J, loads = []) {
  const m = [], seg = (a, b, f, w) => m.push([V.lerp(J[a], J[b], f), w]);
  m.push([V.lerp(J.pelvis, J.chest, .5), .497], [J.head, .081]);
  for (const k of ['L', 'R']) { seg('shoulder' + k, 'elbow' + k, .436, .028); seg('elbow' + k, 'grip' + k, .5, .022); seg('hip' + k, 'knee' + k, .433, .1); seg('knee' + k, 'ankle' + k, .433, .0465); seg('ankle' + k, 'toe' + k, .4, .0145); }
  loads.forEach(([c, kg]) => m.push([c, kg / 75]));
  const W = m.reduce((s, x) => s + x[1], 0); return V.mul(m.reduce((s, [c, w]) => V.add(s, V.mul(c, w)), [0, 0, 0]), 1 / W);
}
