// Drücken: Bank flach, schräg und negativ, Boden, stehend, Liegestütze, Dips, enges Drücken
import { Q, V, ball, band, barbell, bench, box, cable, cyl, dipBars, dumbbells, ezBar, incline, landmine, mat, onIncline, pose, rep, ring, settle, sit, smith, stand, step, straps, supine, wall } from '../lib.mjs';

const fest = p => { const o = settle(p); delete o._rest; return o; };
const D = Math.PI / 180, S = ['L', 'R'], vz = s => (s === 'L' ? 1 : -1);

// ── Rückenlage auf Bank, Schrägbank, Negativbank, Boden ──
// Winkel w der Unterlage; punkt(entlang, vor) liefert Höhe und Tiefe eines Punktes am Rumpf: entlang ab Hüfte zum Kopf, vor ab Körpermitte
const BEINE = { at: [.27, 0, .42], out: 14 };
const LAGE = {
  flach: { w: 0, p: fest(pose(supine(.45), { legs: BEINE })), g: () => bench(), cam: [122, 22] },
  schraeg: { w: 30, p: fest(pose(onIncline(30), { legs: { at: [.24, 0, .42], out: 14 } })), g: () => incline(30), cam: [62, 16] },
  leicht: { w: 15, p: fest(pose(onIncline(15), { legs: { at: [.25, 0, .42], out: 14 } })), g: () => incline(15), cam: [66, 18] },
  boden: { w: 0, p: fest(pose(supine(0), { legs: { at: [.16, 0, .42], out: 6 } })), g: () => mat(-.95, .75), cam: [118, 20] },
};
{ // Negativbank: Liegefläche fällt zum Kopf hin um 15 Grad, Unterschenkel hinter Rollen
  const w = -15, r = [w, 0, 0], d = [0, Math.sin(w * D), -Math.cos(w * D)], n = [0, Math.cos(w * D), Math.sin(w * D)], h = [0, .6, 0], c = V.add(V.add(h, V.mul(d, .27)), V.mul(n, -.137));
  LAGE.negativ = { w, p: { pos: h, lean: w - 90, legs: { thigh: [.2, -1, .12], bend: 78, toes: -5 } }, cam: [112, 14], g: () => [
    box(c, [.145, .035, .54], { r }), box([0, .2, -.62], [.025, .17, .025]), box([0, .02, -.62], [.22, .02, .028]), box([0, .28, .2], [.025, .26, .025]), box([0, .02, .2], [.22, .02, .028]),
    S.map(s => cyl([vz(s) * .03, .2, .1], [vz(s) * .19, .2, .1], .045, { f: 'lowerleg01.' + s })), S.map(s => cyl([vz(s) * .03, .36, -.105], [vz(s) * .19, .36, -.105], .045, { f: 'lowerleg01.' + s }))] };
}
const punkt = (l, entlang, vor) => { const a = l.w * D, p = l.p.pos; return [p[1] + entlang * Math.sin(a) + vor * Math.cos(a), p[2] - entlang * Math.cos(a) + vor * Math.sin(a)]; };
const GRIFF = { ober: { ax: [-1, 0, 0] }, neutral: { ax: [0, 0, -1] }, schraeg: { ax: [-1, 0, -.45] }, stange: 'over', ball: { flat: [0, 1, 0], palm: [-1, 0, 0] } };
/** Kugel einer Kettlebell zwischen den Handflächen, Griff nach oben */
const kugel = () => [ball([0, 0, 0], .088, { f: 'mid' }), ring([0, .115, 0], [0, 0, 1], .05, .012, { f: 'mid' })];
const freieHand = l => { const q = Q.axis([1, 0, 0], l.w - 90); return { in: 'p', at: [-.07, 1.04, .125], el: [-1, -.1, -.6], hand: { flat: Q.rot(q, [.95, -.25, 0]), palm: Q.rot(q, [0, 0, -1]) } }; };
/** Kettlebell liegt auf dem Handrücken und Unterarm (Frontablage und Drücken) */
const ablage = s => { const n = V.norm([0, -.42, vz(s)]); return [ball(V.mul(n, .125), .085, { f: s }), ring(V.mul(n, .035), [0, -n[2], n[1]], .05, .012, { f: s })]; };
/** Gewicht je Gerät: Griff, Abstand oben und unten, Höhe unten über der Körpermitte, Ort am Rumpf */
const LAST = {
  bb: { h: 'stange', o: .36, u: .36, vor: .135, am: .30, g: () => barbell() },
  db: { h: 'ober', o: .16, u: .42, vor: .15, am: .31, g: () => dumbbells() },
  sm: { h: 'stange', o: .34, u: .34, vor: .135, am: .32, senk: 1, g: z => smith(z) },
  ez: { h: 'stange', o: .15, u: .15, vor: .135, am: .3, g: () => ezBar() },
  ca: { h: 'ober', o: .14, u: .42, vor: .14, am: .33, g: (z, y, one) => (one ? ['L'] : S).map(s => cable([vz(s) * 1.15, .3, z], s)), fix: 1, cam: [160, 26] },
  ba: { h: 'ober', o: .22, u: .4, vor: .14, am: .31, g: (z, y, one) => (one ? ['L'] : S).map(s => [band(['w', vz(s) * .15, .39, z - .02], [s, 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .015, { f: s })]), fix: 1 },
  kb: { h: 'ball', o: .088, u: .088, vor: .215, am: .28, el: [1, -.6, .7], g: () => kugel() },
  k2: { h: 'schraeg', o: .2, u: .4, vor: .15, am: .32, g: () => S.map(ablage) },
  d1: { h: 'ober', o: .19, u: .42, vor: .15, am: .31, g: () => dumbbells('L') },
};
LAST.k1 = { ...LAST.k2, g: () => ablage('L') };
/** Drücken in Rückenlage. l Unterlage, q Gewicht, o: { eins, zeit, el, beine, cam, stopp, last: Änderungen am Gewicht } */
function druecken(l, eq, o = {}) {
  if (o.beine) l = { ...l, p: { ...l.p, legs: o.beine } };
  const g = { ...LAST[eq], ...o.last }, [uy, uz] = punkt(l, g.am, g.vor), [sy, sz] = punkt(l, .45, .02), oz = g.senk ? uz : sz + .02, el = o.el || g.el || [.75, -.7, .5], hand = GRIFF[g.h];
  const arm = { at: [g.o, sy + .56, oz], el, hand }, haupt = pose(l.p, { arms: arm }), eins = o.eins ? { armR: freieHand(l) } : {}, k = o.eins ? 'armL' : 'arms', e = o.eins ? { elbowL: 169 } : { elbow: 169 };
  if (o.eins) { delete haupt.arms; haupt.armL = arm; }
  const oben = fest(pose(haupt, eins, { want: e, free: [k + '.at.1'] }));
  const unten = { [k]: { at: [g.u, uy + (o.stopp || 0), uz], ...(o.unten || {}) }, ...(o.untenWant ? { want: o.untenWant, free: [k + '.at.1'] } : {}) };
  return { keys: [oben, unten], time: o.zeit || rep(1.3, .15, .9, .3), cam: o.cam || (g.cam && l.cam[0] > 90 ? g.cam : l.cam), props: [o.geraet ? o.geraet() : l.g(), g.g(uz, uy, o.eins)], ...(g.fix ? { anchored: true } : {}) };
}
const PAUSE = rep(1.3, 1.5, .9, .3), NEUTRAL = { h: 'neutral', o: .19, u: .27 }, ENG = [.35, -.6, 1];
const ein = eq => (eq === 'kb' ? 'k1' : eq);

/** Abwechselnd: eine Hantel bleibt oben */
const wechsel = () => { const b = druecken(LAGE.flach, 'db', { last: { o: .2 } }), [h, u] = b.keys, m = s => ({ at: [vz(s) * u.arms.at[0], u.arms.at[1], u.arms.at[2]] }); return { ...b, keys: [h, { armL: { ...seite(h.arms, 'L'), ...m('L') } }, {}, { armR: { ...seite(h.arms, 'R'), ...m('R') } }], time: [[.15, 1.1], [.1, .8], [.15, 1.1], [.1, .8]] }; };
// Brücke: Schultern am Boden, Hüfte oben, Unterschenkel senkrecht
const bruecke = fest({ pos: [0, .34, 0], lean: -117, flex: 6, nod: 32, legs: { at: [.16, 0, .36], out: 6 }, want: { 'low:back': -.6 }, free: ['y'] });
LAGE.bruecke = { ...LAGE.boden, p: { ...bruecke, pos: bruecke.pos } };
const boden = (eq, o = {}) => druecken(LAGE.boden, eq, { ...o, last: { am: .3, vor: .22, ...(eq === 'kb' ? { vor: .26, el: [1, -1, .3] } : {}), ...o.last }, untenWant: { 'low:upperarms': 0 } });

// ── Maschinen im Sitzen ── Griffe laufen auf seitlichen Schienen entlang des Drückwegs
const griffe = (x, weg) => S.map(s => [cyl([vz(s) * (weg.x - .07), 0, 0], [vz(s) * x, 0, 0], .018, { f: 'mid' }), cyl(V.add([vz(s) * x, 0, 0], V.mul(weg.d, -.06)), V.add([vz(s) * x, 0, 0], V.mul(weg.d, .06)), .036, { f: 'mid' })]);
function schienen(von, bis, x = .46) {
  const d = V.norm(V.sub([0, bis[1], bis[2]], [0, von[1], von[2]])), a = V.add([0, von[1], von[2]], V.mul(d, -.12)), b = V.add([0, bis[1], bis[2]], V.mul(d, .12));
  return [griffe(x, { x: von[0], d }), S.map(s => { const X = p => [vz(s) * x, p[1], p[2]], steil = Math.abs(d[1]) > .9; return [cyl(X(a), X(b), .018), ...(steil ? [cyl([vz(s) * x, 0, a[2]], X(a[1] < b[1] ? a : b), .025)] : [cyl([vz(s) * x, 0, a[2]], X(a), .025), cyl([vz(s) * x, 0, b[2]], X(b), .025)]), box([vz(s) * x, .02, (a[2] + b[2]) / 2], [.03, .02, Math.max(.22, Math.abs(a[2] - b[2]) / 2 + .04)])]; })];
}
const sitz = (lehne, h) => { const a = lehne * D, c = V.add(V.add([0, h + .09, -.02], V.mul([0, Math.sin(a), -Math.cos(a)], .33)), V.mul([0, Math.cos(a), Math.sin(a)], -.15)); return [box([0, h - .04, .08], [.19, .04, .2]), box(c, [.16, .035, .4], { r: [lehne, 0, 0] }), box([0, h / 2 - .04, .02], [.04, h / 2 - .04, .04]), box([0, .02, 0], [.26, .02, .28])]; };
function maschine({ lehne = 82, von, bis, el = [1, -.35, -.3], hand = { ax: [-1, 0, 0] }, cam = [48, 12], h = .48, u, zeit = rep(.9, .2, 1.3, .2) }) {
  const p = fest(pose(sit(h, .42, .19), { lean: lehne - 90, pos: [0, h + .09, -.02], arms: { at: von, el, hand } }));
  return { keys: [p, pose({ arms: { at: bis } }, u)], time: zeit, cam, props: [sitz(lehne, h), schienen(von, bis)] };
}

// ── Stehend ──
const schritt = { pos: [0, .885, .03], lean: 8, legL: { at: [.11, 0, .3], out: 4 }, legR: { at: [-.11, 0, -.34], out: 8, heel: 28 }, want: { com: 2 }, free: ['z'] };
const stehend = (eq, eins) => {
  const von = [.3, 1.2, .24], bis = [eins ? .17 : .1, 1.27, .62], hand = { ax: [-1, 0, 0] }, el = [1, -.25, -.4], L = { at: von, el, hand }, R = eins ? { in: 'p', at: [-.17, .985, .04], el: [-1, 0, -.5], hand: { flat: [.5, -.3, .8], palm: [1, 0, 0] } } : 0, stehen = fest(eins ? pose(schritt, { legL: { at: [.11, 0, -.34], out: 8, heel: 28 }, legR: { at: [-.11, 0, .3], out: 4, heel: 0 } }) : schritt);
  const k = eins ? 'armL' : 'arms', p = pose(stehen, eins ? { armL: L, armR: R } : { arms: L });
  return { keys: [p, { [k]: { at: bis } }], time: rep(.9, .2, 1.3, .2), cam: [48, 12], anchored: true, props: (eins ? ['L'] : S).map(s => eq === 'ca' ? cable([vz(s) * .55, 1.3, -1.1], s) : [band(['w', vz(s) * .4, 1.25, -1.1], [s, 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .015, { f: s }), cyl([vz(s) * .4, 0, -1.1], [vz(s) * .4, 1.7, -1.1], .025, { q: .7, o: 1 })]) };
};

// ── Liegestütz ── Hände bei z .46, Fussballen bei z −.8
const flach = (d = [-.08, 0, 1]) => ({ flat: d, palm: [0, -1, 0] }), RAUS = [.75, .1, -.7], NAH = [.2, .1, -1];
const STUETZ = { lean: 70, pos: [0, .45, 0], nod: -12, arms: { at: [.23, 0, .46], el: RAUS, hand: flach() }, legs: { at: [.08, .015, -.92], heel: 62, knee: [0, -1, .2] } };
const GERADE = { knee: 174, hip: 166 }, YZL = ['y', 'z', 'lean'];
/** Oben gestreckt; o ändert die Grundhaltung, w die Bedingungen */
const lsOben = (o = {}, w = {}) => fest(pose(STUETZ, o, { want: { ...GERADE, elbow: 171, ...w }, free: YZL }));
/** Unten: Brust tief Zentimeter über dem Boden */
const lsUnten = (tief = 6, u = {}, w = {}) => pose({ pos: [0, .18, .05], lean: 82, want: { ...GERADE, ...(tief > 40 ? { elbow: tief } : { 'low:trunk': tief }), ...w }, free: YZL }, u);
const ls = (o = {}, tief = 6, x = {}) => ({ keys: [lsOben(o), lsUnten(tief, x.u, x.w)], time: x.zeit || rep(1.2, .1, .8, .2), cam: x.cam || [60, 12], props: x.props || [], ...x.spec });
/** Beide Seiten einzeln ausschreiben, damit sie sich unabhängig ändern lassen */
const seite = (o, s) => { const f = v => (Array.isArray(v) ? [v[0] * vz(s), v[1], v[2]] : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, f(x)])) : v); return f(o); };
const einzeln = p => { const { arms, legs, ...r } = p; return { ...r, ...(arms ? { armL: pose(seite(arms, 'L'), p.armL), armR: pose(seite(arms, 'R'), p.armR) } : {}), ...(legs ? { legL: pose(seite(legs, 'L'), p.legL), legR: pose(seite(legs, 'R'), p.legR) } : {}) }; };
/** Haltung links-rechts spiegeln (nur ausgeschriebene Seiten) */
const spiegel = p => { const n = x => (x === undefined ? undefined : -x), r = { ...p, pos: [-p.pos[0], p.pos[1], p.pos[2]], yaw: n(p.yaw), roll: n(p.roll), side: n(p.side), twist: n(p.twist), tilt: n(p.tilt), turn: n(p.turn) }; for (const k of ['arm', 'leg']) { r[k + 'L'] = seite(p[k + 'R'], 'R'); r[k + 'R'] = seite(p[k + 'L'], 'R'); } return r; };
const griffU = (y = .12) => S.map(s => [cyl([vz(s) * .22, y, .37], [vz(s) * .22, y, .55], .017), [.37, .55].map(z => [cyl([vz(s) * .22, 0, z], [vz(s) * .22, y, z], .014), cyl([vz(s) * .15, .012, z], [vz(s) * .29, .012, z], .012)])]);
const KNIE = { thigh: [.1, -1, 0], bend: 78, toes: 25 };
const knie = () => { const p = { lean: 60, pos: [0, .3, 0], nod: -12, arms: STUETZ.arms, legs: KNIE }; return { keys: [fest({ ...p, want: { elbow: 171, 'low:knees': 0, 'z:knee': -38 }, free: YZL }), { pos: [0, .17, .02], lean: 78, want: { elbow: 72, 'low:knees': 0, 'z:knee': -38 }, free: YZL }], time: rep(1.2, .1, .8, .2), cam: [60, 12] }; };
// Hände auf Kiste, Wand; Füsse auf Kiste
const erhoeht = (h, z, hz, o = {}) => ({ arms: { at: [.23, h, hz], el: RAUS, hand: flach() }, legs: { at: [.08, .015, z] }, ...o });
const wandStuetz = () => { const o = { lean: 12, pos: [0, .92, -.2], nod: -4, arms: { at: [.22, 1.34, .36], el: [.7, -.9, -.3], hand: { flat: [.05, 1, 0], palm: [0, 0, 1] } }, legs: { at: [.1, 0, -.3], heel: 8, out: 4 } }; return { keys: [fest({ ...o, want: { knee: 173, hip: 166, elbow: 170 }, free: YZL }), { lean: 24, legs: { heel: 22 }, want: { knee: 173, hip: 166, elbow: 62 }, free: YZL }], time: rep(1.2, .1, .8, .2), cam: [112, 8], anchored: true, props: [wall(.36)] }; };
/** Körper seitlich über einen Arm geschoben, der andere bleibt gestreckt */
const archer = { arms: { at: [.52, 0, .44], el: [.4, .3, -1], hand: flach([.75, 0, .7]) }, legs: { at: [.16, .015, -.9] } };
const zurSeite = s => ({ pos: [vz(s) * .25, .19, .05], lean: 82, want: { knee: 170, 'low:trunk': 7, ['elbow' + (s === 'L' ? 'R' : 'L')]: 170 }, free: ['y', 'z', 'lean', 'x'] });
const einarmig = () => { const o = einzeln(pose(STUETZ, { legs: { at: [.34, .015, -.88] }, pos: [0, .45, 0], armL: { at: [.12, 0, .46], el: [.6, .1, -.9], hand: flach([0, 0, 1]) } })); o.armR = { in: 'p', at: [-.03, 1.03, -.125], el: [-1, .1, .15], hand: { flat: [.9, 0, -.4], palm: [0, -1, 0] } };
  return { keys: [fest({ ...o, twist: 0, want: { knee: 174, hip: 163, elbowL: 171 }, free: YZL }), { pos: [0, .2, .04], lean: 82, want: { knee: 173, hip: 163, 'low:trunk': 9 }, free: YZL }], time: rep(1.4, .1, 1.1, .3), cam: [45, 14] }; };
const sprung = () => { const o = lsOben(), klatsch = { pos: [0, o.pos[1] + .06, o.pos[2]], lean: o.lean - 6, want: { knee: 173, hip: 166, 'y:shoulder': 64 }, free: YZL, arms: { at: [.012, .16, .5], el: [1, .1, -.3], hand: { flat: [0, -.35, 1], palm: [-1, -.15, 0] } } };
  return { keys: [o, lsUnten(7), { arms: { at: [.23, .012, .47] }, pos: [0, o.pos[1] + .02, o.pos[2]], want: { knee: 173, hip: 166, elbow: 171 }, free: YZL }, klatsch], time: [[.15, .8], [.05, .38], [0, .2], [.04, .3]], via: [0, 0, 1, 0], still: 3, cam: [50, 12], air: true }; };
const spiderman = () => { const o = einzeln(lsOben()), u = pose(einzeln(fest(pose(lsOben(), lsUnten(7)))), { legL: { at: [.4, .09, -.27], heel: 12, out: 35, knee: [1, .05, .7] } }); return { keys: [o, u, o, spiegel(u)], time: [[.1, 1.1], [.15, .9], [.1, 1.1], [.15, .9]], cam: [38, 20], ok: ['hueft'] /* Oberschenkel fast rechtwinklig abgespreizt, der Winkel nach vorne ist dort nicht bestimmbar */ }; };
const tippen = () => { const w = { legs: { at: [.2, .015, -.92] } }, o = einzeln(lsOben(w)), u = einzeln(fest(pose(lsOben(w), lsUnten(6)))), t = pose(o, { pos: [.05, o.pos[1], o.pos[2]], armR: { at: [.17, .47, .44], el: [-.6, -.8, .2], hand: { flat: [.9, .45, .1], palm: [.1, .5, -.8] } } }); return { keys: [o, u, o, t, spiegel(t)], time: [[.1, 1], [.1, .75], [.05, .45], [.25, .8], [.25, .45]], still: 3, cam: [28, 14] }; };
/** Drehung um die eigene Längsachse in Beckenwinkel umrechnen: Neigung l, Drehung t nach links */
const laengs = (l, t) => { const q = Q.mul(Q.axis([1, 0, 0], l), Q.axis([0, 1, 0], t)), f = Q.rot(q, [0, 0, 1]), x = Q.rot(q, [1, 0, 0]), y = Q.rot(q, [0, 1, 0]); return { lean: -Math.asin(f[1]) / D, yaw: Math.atan2(f[0], f[2]) / D, roll: Math.atan2(x[1], y[1]) / D }; };
const tStuetz = () => {
  const basis = { ...STUETZ, legs: { thigh: [.06, -1, 0], bend: 4, toes: -8 }, want: { elbow: 171, 'low:feet': 0, 'z:toe': -80 }, free: YZL }, o = einzeln(fest(basis)), u = einzeln(fest({ ...basis, pos: [0, .18, .05], lean: 82, want: { 'low:trunk': 6, 'low:feet': 0, 'z:toe': -80 } }));
  const weg = [[.23, 0, .46], [.36, .16, .5], [.52, .55, .5], [.32, 1.15, .44], [-.1, 1.45, .42]], finger = [[-.08, 0, 1], [.5, -.4, .8], [1, .1, .3], [.6, 1, 0], [0, 1, 0]], innen = [[0, -1, 0], [0, -1, -.3], [.1, -.6, .8], [.4, -.2, .9], [1, 0, .2]];
  const dreh = i => { const k = i / 4, t = 88 * k; return fest(pose(o, laengs(o.lean - 4 * k, t), { pos: [-.15 * k, .5, o.pos[2]], armL: { at: weg[i], el: i < 3 ? [.6, .2, -.8] : [0, -.2, -1], hand: { flat: finger[i], palm: innen[i] } }, legL: { thigh: [.06 - .2 * k, -1, .1 * k] }, legR: { thigh: [-.06 + .06 * k, -1, -.1 * k] }, want: { elbowR: 171, 'low:feet': 1, 'z:toe': -80 }, free: ['y', 'z', k > .6 ? 'roll' : 'lean'] })); }, [m1, m2, m3, e] = [1, 2, 3, 4].map(dreh);
  return { keys: [o, u, o, m1, m2, m3, e, m3, m2, m1], time: [[.05, 1.1], [.05, .8], [0, .22], [0, .22], [0, .25], [0, .35], [.5, .35], [0, .25], [0, .22], [0, .25]], via: [0, 0, 1, 1, 1, 1, 0, 1, 1, 1], still: 6, cam: [40, 12] };
};
const einBein = () => { const o = lsOben(), r = { thigh: [-.06, -1, -.3], bend: 5, toes: 35 }, f = p => { const q = einzeln(p); q.legR = r; return q; }, w = { kneeL: 174, hipL: 166 }, z = { ...f(o), want: { ...w, elbow: 171 }, free: YZL }; return { keys: [fest(z), { pos: [0, .18, .05], lean: 82, want: { ...w, 'low:trunk': 6 }, free: YZL }], time: rep(1.2, .1, .8, .2), cam: [68, 12] }; };
const hindu = () => { const b = { arms: { at: [.23, 0, .5], el: NAH, hand: flach() }, legs: { at: [.18, .015, -.78], heel: 40, knee: [0, 0, 1] } };
  return { keys: [fest(pose(b, { pos: [0, .82, -.25], lean: 128, nod: 5, want: { knee: 173, elbow: 171 }, free: ['y', 'z'] })), { pos: [0, .3, 0], lean: 92, nod: -10, legs: { heel: 60 }, want: { knee: 172, 'low:trunk': 5 }, free: ['y', 'z'] }, { pos: [0, .22, .08], lean: 56, flex: -30, nod: -22, legs: { heel: 72 }, want: { knee: 172, elbow: 163 }, free: ['y', 'z'] }, { pos: [0, .34, .02], lean: 72, flex: -14, nod: -12, legs: { heel: 64 }, want: { knee: 172, elbow: 165 }, free: ['y', 'z'] }, { pos: [0, .5, -.05], lean: 92, flex: 4, legs: { heel: 55 }, want: { knee: 172, elbow: 158 }, free: ['y', 'z'] }], time: [[.25, .9], [0, .8], [.35, .4], [0, .3], [0, .5]], via: [0, 1, 0, 1, 1], still: 2, cam: [75, 10], ok: ['handgelenk'] /* in der Kobra stehen die Schultern leicht vor den Händen */ }; };
const planche = { arms: { at: [.22, 0, .26], el: [.45, .5, -1], hand: flach([.9, 0, -.35]) }, legs: { heel: 75 } };
// Hände in Griffen: Schlingen und Ringe hängen senkrecht, Medizinball unter der Brust
const HAENGT = .32, haengend = (hand, x) => ({ arms: { at: [x, HAENGT, .46], el: [.6, .1, -.8], hand }, legs: { at: [.08, .015, -.88] } });
const MB = .13;

// ── Dips ──
const HOLM = 1.15, HX = .27;
const DIP = { pos: [0, HOLM + .1, 0], arms: { at: [HX, HOLM, 0], el: [.35, .1, -1], hand: { ax: [0, 0, 1] } }, legs: { thigh: [.05, -1, -.08], in: 'w', bend: 75, toes: 40 }, want: { elbow: 171 }, free: ['y'] };
const BRUST = { oben: { lean: 16, flex: 10, nod: 0, pos: [0, HOLM + .1, -.09] }, unten: { lean: 34, flex: 14, nod: -14, pos: [0, HOLM - .15, -.2], arms: { el: [.6, .1, -.9] }, want: { elbow: 84 }, free: ['y'] } };
const TRI = { oben: { lean: 3, pos: [0, HOLM + .1, 0] }, unten: { lean: 9, pos: [0, HOLM - .15, .02], arms: { el: [.1, .1, -1] }, want: { elbow: 86 }, free: ['y'] } };
const dip = (a, x = {}) => ({ keys: [fest(pose(DIP, a.oben, x.o)), pose(a.unten, x.u)], time: rep(1.3, .1, 1, .3), cam: [58, 8], air: true, props: [dipBars(HOLM, HX), x.props || []] });

export default {
  // Bankdrücken
  'bench-press': eq => druecken(LAGE.flach, eq),
  'chest-press': () => maschine({ von: [.29, 1.0, .2], bis: [.29, 1.02, .55] }),
  'single-arm-bench-press': eq => druecken(LAGE.flach, ein(eq), { eins: 1 }),
  'neutral-grip-bench-press': () => druecken(LAGE.flach, 'db', { last: NEUTRAL, el: ENG }),
  'wide-grip-bench-press': () => druecken(LAGE.flach, 'bb', { last: { o: .48, u: .48, am: .34 }, el: [1, -.8, .2] }),
  'paused-bench-press': eq => druecken(LAGE.flach, eq, { zeit: PAUSE }),
  'feet-up-bench-press': eq => druecken(LAGE.flach, eq, { beine: { thigh: [.05, -.1, 1], bend: 95, toes: 15 } }),
  'larsen-press': () => druecken(LAGE.flach, 'bb', { beine: { thigh: [.16, -1, .08], bend: 5, toes: 25 } }),
  'spoto-press': () => druecken(LAGE.flach, 'bb', { stopp: .05, zeit: rep(1.3, 1.2, .9, .3) }),
  'alternating-bench-press': wechsel,
  'dumbbell-squeeze-press': () => druecken(LAGE.flach, 'db', { last: { h: 'neutral', o: .058, u: .058, vor: .175, am: .29 }, el: [1, -.5, .8] }),
  // Schrägbank
  'incline-bench-press': eq => druecken(LAGE.schraeg, eq, { last: { am: .39 } }),
  'incline-chest-press': () => maschine({ lehne: 60, von: [.28, 1.05, .08], bis: [.28, 1.3, .3] }),
  'single-arm-incline-bench-press': eq => druecken(LAGE.schraeg, ein(eq), { eins: 1, last: { am: .39 } }),
  'neutral-grip-incline-bench-press': () => druecken(LAGE.schraeg, 'db', { last: { ...NEUTRAL, am: .38 }, el: ENG }),
  'low-incline-bench-press': eq => druecken(LAGE.leicht, eq, { last: { am: .36 } }),
  'paused-incline-bench-press': eq => druecken(LAGE.schraeg, eq, { last: { am: .39 }, zeit: PAUSE }),
  // Negativbank
  'decline-bench-press': eq => druecken(LAGE.negativ, eq, { last: { am: .27 } }),
  'decline-chest-press': () => maschine({ lehne: 82, von: [.3, .93, .2], bis: [.3, .76, .48], el: [1, .1, -.6] }),
  // Boden
  'floor-press': eq => boden(eq),
  'single-arm-floor-press': eq => boden(ein(eq), { eins: 1 }),
  'neutral-grip-floor-press': () => boden('db', { last: NEUTRAL, el: ENG }),
  'glute-bridge-floor-press': eq => druecken(LAGE.bruecke, eq, { last: { am: .3, vor: .2, ...(eq === 'kb' ? { am: .33, vor: .23, el: [1, -1.2, .2] } : {}) }, untenWant: eq === 'kb' ? undefined : { 'low:upperarms': 0 } }),
  // Stehend
  'standing-chest-press': eq => stehend(eq),
  'standing-single-arm-chest-press': eq => stehend(eq, 1),
  'landmine-chest-press': () => ({ keys: [pose(stand(.16, 10), { lean: 6, arms: { at: [.035, 1.2, .27], el: [.6, -1, 0], hand: { flat: [-.3, .8, .5], palm: [-1, 0, 0] } }, want: { com: 1 }, free: ['z'] }), { arms: { at: [.035, 1.52, .55] } }], time: rep(.9, .2, 1.2, .2), cam: [55, 10], props: [landmine([0, .03, 1.75]), cyl([0, .02, -.04], [0, -.12, .14], .025, { f: 'mid' }), cyl([0, -.15, .18], [0, -.18, .22], .17, { f: 'mid' })] }),
  'svend-press': () => ({ keys: [pose(stand(.14, 10), { arms: { at: [.03, 1.27, .24], el: [1, -.25, 0], hand: { flat: [0, .35, 1], palm: [-1, 0, 0] } } }), { arms: { at: [.03, 1.3, .6] } }], time: rep(1.1, .4, 1.2, .2), cam: [50, 12], props: S.map(s => cyl([vz(s) * .002, 0, .02], [vz(s) * .026, 0, .02], .11, { f: 'mid' })) }),
  // Liegestütze
  'push-up': () => ls(),
  'knee-push-up': knie,
  'incline-push-up': () => ls(erhoeht(.45, -.86, .4, { lean: 45, pos: [0, .75, -.1] }), 72, { u: { pos: [0, .55, 0], lean: 58 }, props: step(.45, .5, .2, .4), cam: [62, 10] }),
  'wall-push-up': wandStuetz,
  'decline-push-up': () => ls({ lean: 88, legs: { at: [.08, .415, -.92] }, arms: { at: [.23, 0, .55] } }, 68, { u: { pos: [0, .35, .05], lean: 100, nod: -26 }, props: step(.4, -.86, .2, .3), cam: [62, 10] }),
  'wide-push-up': () => ls({ arms: { at: [.42, 0, .42], el: [1, .1, -.35], hand: flach([.35, 0, 1]) } }, 6, { u: { arms: { el: [.6, 1, -.4] } }, cam: [40, 16] }),
  'close-grip-push-up': () => ls({ arms: { at: [.15, 0, .42], el: NAH, hand: flach([0, 0, 1]) } }, 6, { cam: [48, 14] }),
  'diamond-push-up': () => ls({ arms: { at: [.062, 0, .37], el: [.7, .1, -.8], hand: flach([-.62, 0, .8]) } }, 7, { cam: [35, 20] }),
  'paused-push-up': () => ls({}, 6, { zeit: rep(1.2, 2, .8, .2) }),
  'hand-release-push-up': () => { const o = lsOben({ arms: { at: [.24, 0, .42] } }), ab = fest(pose(o, lsUnten(-.5, { nod: -26, arms: { el: [.7, .7, -.7] } }))); return { keys: [o, ab, pose(ab, { arms: { at: [.27, .1, .42], el: [.6, 1, -.6], hand: { flat: [-.08, -.45, 1] } } }), ab], time: [[.2, 1.2], [.1, .3], [.35, .3], [.1, .9]], still: 2, cam: [55, 10] }; },
  'deficit-push-up': () => ls({ arms: { at: [.22, .135, .46], el: [.6, .1, -.8], hand: { ax: [0, 0, 1] } } }, 47, { props: griffU(), cam: [50, 10] }),
  'archer-push-up': () => ({ keys: [lsOben(archer), zurSeite('L')], time: rep(1.4, .1, 1.1, .3), cam: [25, 16] }),
  'typewriter-push-up': () => ({ keys: [lsOben(archer), zurSeite('L'), zurSeite('R')], time: [[.3, 1.3], [.2, 1.3], [.2, 1.1]], cam: [20, 16] }),
  'one-arm-push-up': einarmig,
  'plyometric-push-up': sprung,
  'spiderman-push-up': spiderman,
  'shoulder-tap-push-up': tippen,
  't-push-up': tStuetz,
  'single-leg-push-up': einBein,
  'hindu-push-up': hindu,
  'pseudo-planche-push-up': () => ls(planche, 8, { spec: { ok: ['handgelenk'] }, /* Vorlage über den Händen verlangt starke Streckung im Handgelenk */ u: { legs: { heel: 75 } }, cam: [65, 12] }),
  'resisted-push-up': () => ls({}, 6, { props: [band(['L', 0, 0, 0], ['spine01', .17, 1.33, -.1]), band(['spine01', .17, 1.33, -.1], ['spine01', -.17, 1.33, -.1]), band(['spine01', -.17, 1.33, -.1], ['R', 0, 0, 0])], cam: [50, 18] }),
  'suspension-push-up': () => ls(haengend({ ax: [-1, 0, 0] }, .24), 30, { props: straps([.24, 2.3, .5]), cam: [55, 10], u: { pos: [0, .35, .05], lean: 72, arms: { at: [.27, HAENGT, .46] } } }),
  'ring-push-up': () => ls(haengend({ ax: [-.45, 0, 1] }, .2), 30, { props: straps([.24, 2.3, .46], { rings: true }), cam: [55, 10], u: { pos: [0, .35, .05], lean: 72, arms: { at: [.25, HAENGT, .44], hand: { ax: [-.3, 0, 1] } } } }),
  'medicine-ball-push-up': () => ls({ arms: { at: [.088, MB + .095, .4], el: [.6, .1, -.9], hand: { flat: [-.05, -.1, 1], palm: [-.68, -.73, 0] } } }, 74, { props: [ball([0, MB, .4], MB)], u: { pos: [0, .33, .05], lean: 74 }, cam: [48, 12] }),
  'scapular-push-up': () => { const o = lsOben({ arms: { pro: 25 } }); return { keys: [o, { arms: { pro: -25 }, want: { knee: 174, hip: 166, elbow: 167 }, free: YZL }], time: rep(.8, .4, .8, .4), cam: [70, 10] }; },
  // Dips
  'chest-dip': () => dip(BRUST),
  'triceps-dip': () => dip(TRI),
  'assisted-dip': () => dip(TRI, { o: { legs: { bend: 88 } }, props: [box([0, .42, .03], [.2, .035, .13], { f: 'lowerleg01.L' }), cyl([0, .42, .05], [0, .98, .05], .025, { f: 'lowerleg01.L' }), box([0, HOLM + .1, .55], [.05, HOLM + .1, .05], { q: .7, o: 1 })] }),
  'band-assisted-dip': () => dip(TRI, { o: { legs: { bend: 88 } }, props: S.map(s => [band(['w', vz(s) * HX, HOLM, .1], ['lowerleg01.' + s, vz(s) * .15, .47, .07])]).concat([band(['lowerleg01.L', .15, .47, .07], ['lowerleg01.R', -.15, .47, .07])]) }),
  'ring-dip': () => ({ ...dip(BRUST, { o: { lean: 8, flex: 4, pos: [0, HOLM + .1, -.03], arms: { at: [.24, HOLM, 0], hand: { ax: [.55, 0, 1] } } }, u: { lean: 24, flex: 10, pos: [0, HOLM - .15, -.12], arms: { at: [.27, HOLM, 0], hand: { ax: [0, 0, 1] } } } }), props: straps([.27, 2.5, 0], { rings: true }) }),
  'negative-dip': () => { const H = .36, b = pose(DIP, TRI.oben, { legs: { thigh: undefined } }), l = z => ({ at: [.1, H, z], heel: 10, knee: [0, .1, 1] }), k = { ...b, legs: l(.0) }; const o = fest({ ...k, want: { elbow: 171 }, free: ['y'] }), haengt = { at: [.09, H + .1, -.3], heel: 45 }; return { keys: [pose(o, { legs: haengt }), { ...pose(TRI.unten), legs: { at: [.09, H + .1, -.42], heel: 60 } }, { ...pose(TRI.unten), legs: l(.05) }, { legs: l(.05) }], time: [[.3, 3.2], [.15, .5], [.1, .9], [.1, .4]], still: 1, cam: [58, 8], air: true, props: [dipBars(HOLM, HX), step(H, .1, .16, .2)] }; },
  'bench-dip': () => { const p = { lean: 0, pos: [0, .55, -.02], arms: { at: [.2, .45, -.17], el: [.15, .1, -1], hand: { flat: [0, -.25, 1], palm: [0, -1, 0] } }, legs: { at: [.1, 0, .73], heel: -25 } }; return { keys: [fest({ ...p, want: { elbow: 170 }, free: ['y'] }), { lean: 4, pos: [0, .3, .02], want: { elbow: 88 }, free: ['y'] }], time: rep(1.2, .1, .9, .3), cam: [62, 10], props: [box([0, .415, -.3], [.55, .035, .145]), S.map(s => [box([vz(s) * .42, .2, -.3], [.025, .19, .025]), box([vz(s) * .42, .02, -.3], [.028, .02, .2])])] }; },
  'seated-dip-machine': () => maschine({ lehne: 86, von: [.27, .95, .1], bis: [.27, .66, .12], el: [.2, 0, -1], hand: { ax: [0, 0, 1] }, cam: [55, 10] }),
  // Enges Drücken
  'close-grip-bench-press': eq => druecken(LAGE.flach, eq, { last: eq === 'db' ? { h: 'neutral', o: .12, u: .2, am: .28 } : { o: .19, u: .19, am: .28, ...(eq === 'ez' ? { o: .15, u: .15 } : {}) }, el: ENG }),
  'jm-press': eq => druecken(LAGE.flach, eq, { last: { o: .2, u: .2, am: eq === 'sm' ? .42 : .43, vor: .24 }, el: [.4, .2, 1], zeit: rep(1.4, .15, 1, .3) }),
  'tate-press': () => druecken(LAGE.flach, 'db', { last: { o: .17, u: .085, am: .36, vor: .29 }, el: [1, .1, .1], unten: { hand: { ax: [-.35, -1, 0] } } }),
};
