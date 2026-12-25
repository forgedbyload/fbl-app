// Arme: Bizeps, Trizeps, Unterarme, Griffkraft und Tragen
import { barbell, band, ball, box, bench, cable, compile, cyl, dumbbells, incline, kettlebell, kettlebellTwo, modeOf, onIncline, oneDumbbell, plate, pose, rep, rig, ring, rope, settle, sit, split, stand, straightHandle, straps, supine, trapBar, wall, V } from '../lib.mjs';
import { solve } from '../../../src/engine/pose.js';

// ── Hilfen ──
const loesen = p => { const q = settle(p), c = compile(q); return { ...solve(rig, c.a, modeOf(c.m)), p: q }; };
const deg = Math.PI / 180, ruhe = n => rig.bones[rig.I[n]].h;
/** Hin und zurück über eine Mittelhaltung: Bogen statt Gerade, gleiches Mass in jeder Haltung */
const bogen = (a, m, b, { auf = .95, ab = 1.5, oben = .2, unten = .25, ...o } = {}) => ({ keys: [a, m, b, m], time: [[unten, auf / 2], [0, auf / 2], [oben, ab / 2], [0, ab / 2]], via: [0, 1, 0, 1], still: 2, ...o });
/** SZ-Stange: g Griffstelle, s Steigung an dieser Stelle (1 Daumen aussen höher, −1 innen höher) */
const sz = (g = .2, s = 1) => {
  const h = .02 * s, P = [[0, g > .15 ? -h : h], ...(g > .15 ? [[g - .15, -h * .2]] : []), [g - .055, h], [g + .055, -h], [g + .12, 0], [.62, 0]];
  return [...[-1, 1].flatMap(k => P.slice(1).map((b, i) => cyl([k * P[i][0], 0, P[i][1]], [k * b[0], 0, b[1]], .013, { f: 'bar' }))), ...[-1, 1].map(k => cyl([k * .42, 0, 0], [k * .47, 0, 0], .12, { f: 'bar' }))];
};
const lh = (o = {}) => barbell({ half: .85, plate: .15, ...o });
const kurz = (at, x = .22) => [...cable(at, 'bar'), ...straightHandle(x)];
/** Band vom Boden (unter den Füssen) in beide Hände */
const fussband = (x = .13, z = .03) => ['L', 'R'].flatMap(f => { const s = f === 'L' ? 1 : -1; return [...band(['w', x * s, .015, z], [f, 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f })]; });
/** Freier Arm hängt neben dem Körper */
const haengt = { up: [-.14, -1, .02], bend: 12, hand: 0, grip: 'loose' };
/** Rechte Hand liegt auf dem rechten Oberschenkel, t Anteil von der Hüfte zum Knie */
const aufRechts = (sol, t = .8, dick = .075) => { const { hip, knee } = sol.J.R, d = V.norm(V.sub(knee, hip)), n = V.norm(V.sub([0, 1, 0], V.mul(d, d[1]))); return { in: 'w', at: V.add(V.mix(hip, knee, t), V.mul(n, dick)), el: [-1, .2, -.4], hand: { flat: V.add(d, [.25, 0, 0]), palm: V.mul(n, -1) } }; };
/** Freie Hand an der Hüfte */
const huefte = { in: 'p', at: [-.165, 1.0, .06], el: [-1, 0, -.45], hand: { flat: [.35, -.35, .8], palm: [1, 0, 0] } };
/** Hebel einer Maschine: läuft aussen am Unterarm mit, Drehpunkt am Ellbogen */
const hebel = (sides = ['L', 'R'], x = .065) => sides.flatMap(s => { const k = s === 'L' ? x : -x, e = ruhe(`lowerarm01.${s}`), w = ruhe(`wrist.${s}`), f = `lowerarm01.${s}`, d = V.norm(V.sub(w, e)), g = V.add(w, V.mul(d, .085)); return [cyl(V.add(e, [k, 0, 0]), V.add(g, [k, 0, 0]), .017, { f }), cyl(V.add(e, [k * .75, 0, 0]), V.add(e, [k * 1.35, 0, 0]), .05, { f })]; });
/** Polster unter beiden (oder einem) Oberarmen einer gelösten Haltung */
const pult = (sol, { w = .3, x = 0, len = .17, von = .19, dick = .03, luft = .044, fuss = true } = {}) => {
  const { shoulder: a, elbow: b } = sol.J.L, u = V.norm([0, b[1] - a[1], b[2] - a[2]]), n = [0, u[2], -u[1]], c = V.add(V.add([x, a[1], a[2]], V.mul(u, von)), V.mul(n, -luft - dick)), ang = Math.atan2(-u[1], u[2]) / deg;
  return [box(c, [w, dick, len], { r: [ang, 0, 0] }), ...(fuss ? [box([x, c[1] / 2 - .03, c[2]], [.03, c[1] / 2 - .03, .03]), box([x, .02, c[2] - .05], [.22, .02, .03])] : [])];
};
const hocker = (h = .45, z = -.02, r = .16) => [box([0, h - .03, z], [r, .03, .16]), box([0, h / 2 - .03, z], [.03, h / 2 - .03, .03])];

// ── Bizepscurl ──
/** Curl mit Stange: Griffweite g bleibt über den ganzen Weg gleich. vor: so weit wandert der Ellbogen oben nach vorne; hg: Handgelenk je Haltung; mitte, ende: weitere Änderungen */
const stangenCurl = (basis, { g = .235, hand = 'under', winkel = [14, 78, 132], up = [.06, -1, .08], el = [0, -.1, -1], vor = 0, hg = [0, 0, 0], arme = {}, mitte = {}, ende = {}, ...o }) => {
  const w = { 'x:gripL': g * 100 }, frei = b => [b < 30 ? 'arms.up.0' : 'arms.el.0'];
  const a = loesen(pose(basis, { arms: { up, el, bend: winkel[0], hand, wrist: hg[0], ...arme } }, { want: { ...basis.want, ...w }, free: [...(basis.free || []), ...frei(winkel[0])] })).p, u = a.arms.up;
  const k = (i, v, mehr) => pose({ arms: { bend: winkel[i], wrist: hg[i], up: [u[0], u[1], u[2] + v] }, want: w, free: frei(winkel[i]) }, mehr);
  return bogen(a, k(1, vor * .25, mitte), k(2, vor, ende), o);
};
/** Im Stehen gleicht der Körper die Last vor dem Bauch aus: Er lehnt sich kaum sichtbar zurück, die Ellbogen wandern oben etwas nach vorne */
const STAND = { vor: .1, hg: [0, 5, -6], mitte: { lean: -1.6, pos: [0, .931, -.01] }, ende: { lean: -.8, pos: [0, .931, -.005] } };
const mische = (a, b, t) => a + (b - a) * t;
/** Curl mit freien Händen: Der Unterarm dreht von hand nach drehen, frueh ist der Anteil bis zur Mitte (klein, wo die Hanteln erst am Oberschenkel vorbei müssen) */
const freiArme = ({ hand = 85, drehen = hand, winkel = [12, 66, 132], up = [.19, -1, .07], hoch = [.14, -1, .15], frueh = .75, el }) => [{ up, bend: winkel[0], hand, ...(el ? { el } : {}) }, { up: V.mix(up, hoch, .35), bend: winkel[1], hand: mische(hand, drehen, frueh) }, { up: hoch, bend: winkel[2], hand: drehen }];
const freiCurl = (basis, { hand, drehen, winkel, up, hoch, frueh, el, mitte = {}, ende = {}, vor, hg, ...o } = {}) => { const [a, m, b] = freiArme({ hand, drehen, winkel, up, hoch, frueh, el }); return bogen(pose(basis, { arms: a }), { arms: m, ...mitte }, { arms: b, ...ende }, { cam: [38, 10], ...o }); };
/** Kurzhanteln hängen mit den Handflächen zum Körper und drehen beim Heben ein */
const DREHEN = { hand: 22, drehen: 90 };
const curlMit = (eq, basis = stand(), extra = {}) => {
  const o = { ...STAND, ...extra };
  if (eq === 'bb') return stangenCurl(basis, { cam: [38, 10], props: [lh()], ...o });
  if (eq === 'ez') return stangenCurl(basis, { cam: [38, 10], hand: 70, g: .2, props: [sz(o.g ?? .2)], ...o });
  if (eq === 'ca') return stangenCurl(basis, { cam: [52, 10], anchored: true, props: [kurz([0, .12, .85])], ...o });
  if (eq === 'kb') return stangenCurl(basis, { cam: [38, 10], g: .06, up: [0, -1, .3], winkel: [20, 66, 108], props: [kettlebellTwo('hang')], ...o });
  if (eq === 'k2') return freiCurl(basis, { winkel: [14, 64, 122], hoch: [.14, -1, .06], props: [kettlebell('L'), kettlebell('R')], ...o });
  if (eq === 'ba') return freiCurl(basis, { props: [fussband()], ...o });
  return freiCurl(basis, { ...DREHEN, props: [dumbbells()], ...o });
};
/** Sitz am Pult: Oberarme schräg nach vorne unten auf dem Polster */
const amPult = (steil = 48) => ({ ...sit(.45, .34, .25), lean: 14, nod: 8, arms: { in: 'w', up: [0, -Math.sin(steil * deg), Math.cos(steil * deg)], bend: 14 } });
const pultCurl = (eq, { hand = 'under', steil = 48, winkel = [14, 70, 118], ...o } = {}) => {
  const b = amPult(steil), up = b.arms.up, el = [0, up[1], -up[2]], sol = loesen(pose(b, { arms: { el } })), geraet = [hocker(), pult(sol)], cam = [62, 12];
  if (eq === 'db') return { keys: [pose(b, { arms: { el, bend: winkel[0], hand: 88 } }), { arms: { bend: winkel[2] } }], time: rep(.95, .2, 1.5, .25), cam, props: [geraet, dumbbells()], ...o };
  const g = eq === 'ez' ? .19 : .21, last = eq === 'bb' ? lh() : eq === 'ez' ? sz(g, hand === 'over' || hand < 0 ? -1 : 1) : eq === 'ca' ? kurz([0, .12, 1.15]) : [straightHandle(.27), hebel()];
  return { ...stangenCurl(b, { g, hand: eq === 'ez' && hand === 'under' ? 70 : hand, winkel, up, cam, props: [geraet, last], anchored: true, ...o }) };
};
const einPult = (eq, hand = 88) => {
  const steil = 48, b = amPult(steil), up = b.arms.up, el = [0, up[1], -up[2]], basis = pose(b, { arms: undefined, twist: -6, armL: { in: 'w', up, el, bend: 14, hand } }), sol = loesen(basis), pol = pult(sol);
  basis.armR = { in: 'w', at: [-.12, sol.J.L.shoulder[1] - .12, sol.J.L.shoulder[2] + .14], el: [-1, -1.2, 0], hand: { flat: [.8, -.4, .4], palm: [0, -.7, -.7] } };
  return { keys: [basis, { armL: { bend: 118 } }], time: rep(.95, .2, 1.5, .25), cam: [58, 12], anchored: true, props: [hocker(), pol, eq === 'ca' ? cable([.2, .12, 1.15], 'L') : dumbbells('L')] };
};
/** Bauchlage auf der Schrägbank, Füsse am Boden, Arme hängen senkrecht */
const spinne = () => ({ pos: [0, .84, -.18], lean: 42, nod: -5, legs: { at: [.17, 0, -.62], out: 6, heel: 40 }, want: { knee: 160 }, free: ['y'], arms: { in: 'w', up: [.03, -1, .02], el: [0, 0, -1] } });
const spinnenBank = () => { const { T, p } = loesen(spinne()), c = T[rig.I.spine03], a = p.lean * deg, n = [0, -Math.sin(a), Math.cos(a)], m = V.add(V.add(c, V.mul(n, .20)), [0, 0, 0]); return [box(m, [.14, .32, .035], { r: [p.lean, 0, 0] }), box([0, m[1] / 2 - .04, m[2] + .04], [.03, m[1] / 2 - .04, .03]), box([0, .02, m[2] + .04], [.24, .02, .03]), box([0, .04, m[2] - .3], [.03, .025, .34])]; };
const bankSitz = bench({ head: -.75, foot: .16 });
const schraeg = (winkel = 55) => pose(onIncline(winkel), { nod: 4, legs: { at: [.2, 0, .46], out: 10 }, arms: { in: 'w', up: [.16, -1, -.03], el: [0, 0, -1], bend: 10 } });

const gegen = a => ({ ...a, up: a.up.map((x, i) => (i ? x : -x)), ...(a.el ? { el: a.el.map((x, i) => (i ? x : -x)) } : {}) });
/** Erst links, dann rechts; der andere Arm hängt solange */
const abwechselnd = ([a, m, b], o) => ({ keys: [pose(stand(), { arms: a }), { armL: m, lean: -.8 }, { armL: b }, { armL: m, lean: -.8 }, {}, { armR: gegen(m), lean: -.8 }, { armR: gegen(b) }, { armR: gegen(m), lean: -.8 }], time: [0, 1].flatMap(() => [[.1, .44], [0, .44], [.15, .66], [0, .66]]), via: [0, 1, 0, 1, 0, 1, 0, 1], still: 2, ...o });
/** Nur der linke Arm arbeitet */
const einArm = (basis, [a, m, b], o) => bogen(pose(basis, { armL: a }), { armL: m }, { armL: b }, o);

const curls = {
  'biceps-curl': eq => (eq === 'ma' ? pultCurl('ma', { steil: 32, winkel: [14, 62, 112] }) : curlMit(eq)),
  'alternating-biceps-curl': () => abwechselnd(freiArme(DREHEN), { cam: [28, 10], props: [dumbbells()] }),
  'seated-biceps-curl': eq => curlMit(eq, sit(.45, .42, .09), { cam: [45, 10], props: [bankSitz, dumbbells()], hand: 0, up: [.36, -1, -.04], hoch: [.2, -1, .1], frueh: .3, mitte: {}, ende: {} }),
  'single-arm-biceps-curl': eq => einArm(pose(stand(), { armR: haengt }), freiArme(eq === 'kb' ? { winkel: [14, 64, 122], hoch: [.14, -1, .08] } : eq === 'ca' ? {} : DREHEN), { cam: [48, 10], anchored: eq === 'ca', props: [eq === 'ca' ? cable([.22, .12, .85], 'L') : eq === 'kb' ? kettlebell('L') : dumbbells('L')] }),
  'incline-biceps-curl': eq => freiCurl(pose(schraeg(), { legs: { at: [.14, 0, .46] } }), { ...(eq === 'ca' ? { hand: 88 } : DREHEN), frueh: .3, winkel: [10, 64, 128], up: [.24, -1, -.03], hoch: [.22, -1, -.03], el: [-.2, 0, -1], ab: 1.6, unten: .3, cam: [68, 10], anchored: true, props: [incline(55), eq === 'ca' ? ['L', 'R'].map(f => cable([f === 'L' ? .38 : -.38, .12, -.95], f)) : dumbbells()] }),
  'bayesian-curl': () => ({ keys: [pose(split(.5, 'R', .1), { lean: 6, legL: { heel: 25 }, armL: { up: [.05, -1, -.42], bend: 8, hand: 88 }, armR: haengt, want: { kneeR: 160 }, free: ['y'] }), { armL: { up: [.05, -1, -.3], bend: 128 } }], time: rep(1, .25, 1.4, .3), cam: [72, 10], anchored: true, props: [cable([.24, .15, -1.05], 'L')] }),
  'wide-grip-curl': eq => curlMit(eq, stand(), { g: eq === 'ez' ? .3 : .36, cam: [24, 10], ...(eq === 'ez' ? { props: [sz(.3)] } : {}) }),
  'close-grip-curl': eq => curlMit(eq, stand(), { g: .1, up: [-.1, -1, .12], cam: [24, 10], ...(eq === 'ez' ? { hand: 105, props: [sz(.1, -1)] } : {}) }),
  'strict-curl': eq => { const b = { ...stand(.13, 10), pos: [0, .925, -.13], lean: -3, nod: 3, want: { knee: 168 }, free: ['y'] }; const r = curlMit(eq, b, { cam: [58, 8], vor: 0, hoch: [.16, -1, .07], mitte: {}, ende: {} }); return { ...r, anchored: true, props: [r.props, wall(-.265)] }; },
  'drag-curl': eq => { const h = eq === 'bb'; return { keys: [pose(stand(), { arms: { at: [h ? .25 : .315, .785, h ? .165 : .13], el: [.1, 0, -1], hand: h ? 'under' : { ax: [1, 0, 0] } } }), { arms: { at: [h ? .25 : .29, 1.13, h ? .165 : .15] } }], time: rep(1, .2, 1.5, .25), cam: [68, 8], props: [h ? lh() : dumbbells()] }; },
  '21s-curl': eq => { const r = curlMit(eq, stand(), { winkel: [14, 88, 132] }), [a, m, b] = r.keys; return { ...r, keys: [a, m, {}, m, b, m, b, m], time: [[.12, .75], [.12, .75], [.12, .5], [0, .5], [.12, .6], [.12, .6], [.12, .55], [0, .6]], via: [0, 0, 0, 1, 0, 0, 0, 1], still: 1 }; },
  'high-cable-curl': () => ({ keys: [pose(stand(.16), { arms: { up: [1, .02, .06], el: [0, -1, -.15], bend: 10, hand: 88 } }), { arms: { bend: 126 } }], time: rep(1, .3, 1.3, .25), cam: [12, 8], anchored: true, props: [cable([1.25, 1.95, 0], 'L'), cable([-1.25, 1.95, 0], 'R')] }),
  'zottman-curl': () => ({ keys: [pose(stand(), { arms: { up: [.19, -1, .07], bend: 14, hand: 85 } }), { arms: { up: [.12, -1, .1], bend: 122 } }, { arms: { up: [.12, -1, .1], bend: 122, hand: -80 } }, { arms: { hand: -80 } }], time: [[.12, .95], [.12, .5], [.12, 1.3], [.12, .5]], cam: [30, 10], props: [dumbbells()] }),
  'waiter-curl': () => { const w = { 'x:gripL': 5 }, f = ['arms.el.0'], hand = { flat: [-.35, 0, 1], palm: [0, 1, 0] }; return bogen(pose(stand(), { arms: { up: [-.05, -1, .3], el: [0, 0, -1], bend: 40, hand } }, { want: w, free: ['arms.up.0'] }), { arms: { bend: 80 }, want: w, free: f }, { arms: { bend: 122 }, want: w, free: f }, { cam: [48, 8], props: [oneDumbbell('y', HANTEL)] }); },
};
// ── Schlingentrainer: Körper als starre Linie, Seillänge bleibt gleich ──
const nulls = (f, a, b) => { let fa = f(a); for (let i = 0; i < 40; i++) { const m = (a + b) / 2, x = f(m); if (x * fa > 0) { a = m; fa = x; } else b = m; } return (a + b) / 2; };
/** Gerader Körper, um th Grad geneigt (positiv nach vorne, Fersen heben sich) */
const linie = (th, z = 0) => { const v = th > 0, h = v ? Math.min(60, th * .9) : 0, l = .845; return { lean: th, pos: [0, .072 + l * Math.cos(th * deg) + (v ? .125 * Math.sin(h * deg) * .9 : 0), z + l * Math.sin(th * deg) + (v ? .125 * (1 - Math.cos(h * deg)) : 0)], legs: { at: [.08, 0, z], out: 4, heel: h, knee: [0, 0, 1] }, want: { knee: 173 }, free: ['y'] }; };
const schlinge = (th0, arme0, arme1, top, [lo, hi], o) => {
  const lang = (th, a) => { const g = loesen(pose(linie(th), { arms: a })).J.L.grip; return V.len(V.sub(g, top)); }, a1 = pose({ arms: arme0 }, { arms: arme1 }).arms, L = lang(th0, arme0), th1 = nulls(t => lang(t, a1) - L, lo, hi), k = linie(th1);
  const am = pose(a1, { bend: (arme0.bend + a1.bend) / 2, up: V.mix(arme0.up, a1.up, .5) }), m = linie(nulls(t => lang(t, am) - L, Math.min(th0, th1) - 4, Math.max(th0, th1) + 4)); // auch in der Mitte bleibt das Seil gleich lang
  return bogen(pose(linie(th0), { arms: arme0 }), { ...m, arms: am }, { ...k, arms: arme1 }, { anchored: true, props: [straps(top)], ...o });
};

// ── Bizeps aufgelegt ──
const seitlich = (e, x) => pose(e, { arms: undefined, armL: x });
const spinnenCurl = eq => { const b = spinne(), up = [.02, -1, .02], g = eq === 'ez' ? .19 : .21, o = { cam: [66, 8], anchored: true }; if (eq === 'db') return { keys: [pose(b, { arms: { up, bend: 10, hand: 88 } }), { arms: { bend: 128 } }], time: rep(.95, .25, 1.5, .25), ...o, props: [spinnenBank(), dumbbells()] }; return stangenCurl(b, { g, up, hand: eq === 'ez' ? 70 : 'under', winkel: [10, 70, 126], ...o, props: [spinnenBank(), eq === 'ez' ? sz(g) : lh()] }); };
/** Stehend hinter der Schrägbank, ein Oberarm liegt auf der Lehne */
const bankPult = () => {
  const w = 52, u = [0, -Math.sin(w * deg), Math.cos(w * deg)], el = [0, u[1], -u[2]], kante = [.45 + .8 * Math.sin(w * deg), -.12 - .8 * Math.cos(w * deg)];
  const b = { ...split(.55, 'R', .16), pos: [.0, .84, -.78], lean: 20, nod: 12, legR: { at: [-.2, 0, -.72], out: 6 }, legL: { at: [-.02, 0, -1.2], out: 6, heel: 42 }, armL: { in: 'w', up: u, el, bend: 14, hand: 88 }, armR: huefte };
  b.pos[0] = -.17; b.want = { 'y:shoulderL': kante[0] * 100 + 3.5, 'z:shoulderL': kante[1] * 100 - 5 }; b.free = ['y', 'z'];
  return { keys: [b, { armL: { bend: 120 } }], time: rep(.95, .2, 1.5, .25), cam: [62, 14], anchored: true, props: [incline(w), dumbbells('L')] };
};
/** Sitzend, Oberarm lehnt innen am Oberschenkel */
const konzentration = eq => {
  const b = { ...sit(.45, .3, .3), legs: { at: [.33, 0, .3], out: 28 }, lean: 44, flex: 12, twist: -4, nod: 14, armL: { in: 'w', up: [.03, -1, .1], el: [.3, 0, -1], bend: 12, hand: 82 } }, s0 = loesen(b), k = V.mix(s0.J.L.hip, s0.J.L.knee, .8);
  Object.assign(b, { want: { ...b.want, 'x:elbowL': k[0] * 100 - 10.5, 'z:elbowL': k[2] * 100 + 1, 'y:elbowL': k[1] * 100 + 1 }, free: ['y', 'armL.up.0', 'armL.up.2', 'lean'] });
  const s1 = loesen(b); b.armR = { ...aufRechts(s1, .88), el: [-1, -.5, -.5] };
  return { keys: [b, { armL: { bend: 128, el: [.5, 0, -1] } }], time: rep(.95, .3, 1.5, .25), cam: [eq === 'ca' ? -32 : 18, 12], anchored: true, props: [bench({ head: -.75, foot: .12 }), eq === 'ca' ? cable([.4, .12, 1.15], 'L') : dumbbells('L')] };
};
const aufgelegt = { 'preacher-curl': eq => pultCurl(eq), 'single-arm-preacher-curl': eq => einPult(eq), 'incline-bench-preacher-curl': bankPult, 'spider-curl': spinnenCurl, 'concentration-curl': konzentration };

// ── Hammer und Obergriff ──
const seil = (basis, at, [b0, b1], [x0, x1], o = {}) => { const el = basis.arms?.el || [0, -.1, -1], f = b => [b < 30 ? 'arms.up.0' : 'arms.el.0'], w = (x, b) => ({ want: { 'x:gripL': x }, free: f(b) }), m = (b0 + b1) / 2, h = o.dreh || [0, 0]; return bogen(pose(basis, { arms: { el, bend: b0, hand: h[0] } }, { want: { ...basis.want, 'x:gripL': x0 }, free: [...(basis.free || []), ...f(b0)] }), { arms: { bend: m, hand: mische(h[0], h[1], .3) }, ...w(mische(x0, x1, .3), m) }, { arms: { bend: b1, hand: h[1] }, ...w(x1, b1) }, { anchored: true, props: [rope(at), cable(at, 'mid', { handle: false })[1], cable(at, 'mid', { handle: false })[2]], ...o }); };
const hammer = {
  'hammer-curl': eq => (eq === 'ba' ? freiCurl(stand(), { ...STAND, hand: 0, props: [fussband()], cam: [50, 10] }) : freiCurl(stand(), { ...STAND, hand: 0, cam: [50, 10], winkel: [10, 64, eq === 'k2' ? 118 : 130], props: [eq === 'k2' ? ['L', 'R'].map(f => kettlebell(f, 'up')) : dumbbells()] })),
  'rope-hammer-curl': () => seil(pose(stand(), { arms: { up: [.05, -1, .1] } }), [0, .12, .85], [16, 128], [9, 11], { cam: [55, 10] }),
  'cross-body-hammer-curl': () => abwechselnd([{ up: [.15, -1, .07], el: [0, 0, -1], bend: 12, hand: 0 }, { up: [.12, -1, .14], el: [.5, 0, -1], bend: 62 }, { up: [.05, -1, .24], el: [.85, 0, -1], bend: 124 }], { cam: [22, 10], props: [dumbbells()] }),
  'incline-hammer-curl': () => freiCurl(pose(schraeg(), { legs: { at: [.14, 0, .46] } }), { hand: 0, winkel: [10, 64, 126], up: [.24, -1, -.03], hoch: [.2, -1, -.03], el: [0, 0, -1], ab: 1.6, unten: .3, cam: [68, 10], anchored: true, props: [incline(55), dumbbells()] }),
  'seated-hammer-curl': () => freiCurl(sit(.45, .42, .16), { hand: 0, cam: [52, 10], up: [.22, -1, 0], hoch: [.2, -1, .08], props: [bankSitz, dumbbells()] }),
  'preacher-hammer-curl': () => einPult('d1', 0),
};
const obergriff = {
  'reverse-curl': eq => (eq === 'bb' ? stangenCurl(stand(), { ...STAND, hg: [0, 0, 0], hand: 'over', winkel: [14, 72, 122], cam: [38, 10], props: [lh()] }) : eq === 'ez' ? stangenCurl(stand(), { ...STAND, hg: [0, 0, 0], hand: -70, g: .2, winkel: [14, 72, 122], cam: [38, 10], props: [sz(.2, -1)] }) : eq === 'ca' ? stangenCurl(stand(), { ...STAND, hg: [0, 0, 0], hand: 'over', winkel: [14, 72, 122], cam: [52, 10], anchored: true, props: [kurz([0, .12, .85])] }) : freiCurl(stand(), { ...STAND, hand: -80, winkel: [14, 64, 122], cam: [38, 10], props: [eq === 'ba' ? fussband() : dumbbells()] })),
  'reverse-preacher-curl': eq => pultCurl(eq, { hand: -70, winkel: [14, 66, 112] }),
};

// ── Trizeps liegend ──
const liegt = (h = .45, winkel = 0) => pose(winkel ? onIncline(winkel) : supine(h), { legs: { at: h ? [.25, 0, winkel ? .46 : .42] : [.15, 0, .46], out: 10 }, arms: { in: 'w' } });
const ruhehand = { in: 'c', at: [-.04, 1.06, .125], el: [-1, -.2, .1], hand: { flat: [1, .1, 0], palm: [0, 0, -1] } };
/** Kettlebell an den Hörnern, Kugel über den Fäusten */
const kbHoerner = () => [ball([0, .115, 0], .088, { f: 'bar' }), ring([0, .03, 0], [0, 0, 1], .055, .013, { f: 'bar' })];
/** Handflächen von unten gegen die obere Scheibe einer senkrechten Kurzhantel */
const HANTEL = [0, -.052, 0], tragen = { flat: [-.3, .2, -.9], palm: [0, 1, .15] };
const stirn = (eq, { h = .45, winkel = 0, kopf = -.12, ziel = 108, g = eq === 'ez' ? .1 : .2, ...o } = {}) => {
  const b = liegt(h, winkel), up = [0, 1, kopf], el = [0, -kopf, 1], bank = winkel ? incline(winkel) : h ? bench() : [], cam = winkel ? [70, 12] : [112, 16];
  if (eq === 'db') return { keys: [pose(b, { arms: { up: [.02, 1, kopf], el, bend: 8, hand: 0 } }), { arms: { bend: ziel } }], time: rep(1.5, .15, .95, .3), cam, anchored: true, props: [bank, dumbbells()], ...o };
  const ger = eq === 'ez' ? sz(g, g > .15 ? -1 : 1) : eq === 'bb' ? lh() : eq === 'kb' ? kbHoerner() : kurz([0, .3, -1.6]);
  return stangenCurl(b, { g: eq === 'kb' ? .055 : g, up, el, hand: eq === 'ez' ? -75 : eq === 'kb' ? 0 : 'over', winkel: [8, ziel * .55, ziel], auf: 1.5, ab: .95, unten: .3, cam, props: [bank, ger], anchored: true, ...o });
};
const liegend = {
  'skull-crusher': eq => stirn(eq), 'floor-skull-crusher': eq => stirn(eq, { h: 0, ziel: eq === 'db' ? 105 : 100 }), 'incline-skull-crusher': eq => stirn(eq, { winkel: 35, kopf: -.2, ziel: 112 }),
  'single-arm-skull-crusher': () => ({ keys: [seitlich(liegt(), { in: 'w', up: [.03, 1, -.12], el: [0, .12, 1], bend: 8, hand: 0 }), { armL: { bend: 108 } }].map((k, i) => (i ? k : pose(k, { armR: ruhehand }))), time: rep(1.5, .15, .95, .3), cam: [104, 16], props: [bench(), dumbbells('L')] }),
  'triceps-pullover': eq => { const d = eq === 'd1', w = { 'x:gripL': d ? 5 : 10 }, f = ['arms.el.0'], b = liegt(); return bogen(pose(b, { arms: { up: [-.2, 1, .1], el: [0, -.1, 1], bend: 10, hand: d ? tragen : -75 } }, { want: { ...b.want, ...w }, free: [...b.free, 'arms.up.0'] }), { arms: { up: [-.1, 1, -.55], el: [0, .5, 1], bend: 58 }, want: w, free: f }, { arms: { up: [-.05, .38, -1], el: [0, 1, .4], bend: 80 }, want: w, free: f }, { auf: 1.5, ab: 1.2, unten: .3, cam: [100, 12], props: [bench(), d ? oneDumbbell('y', HANTEL) : sz(.1, 1)] }); },
  'suspension-triceps-extension': () => schlinge(28, { up: [-.02, .35, 1], el: [0, -1, .3], bend: 8, hand: -88 }, { bend: 108 }, [.16, 2.35, .35], [28, 65], { auf: 1.5, ab: 1, oben: .15, unten: .3, still: 2, cam: [72, 8] }),
  'bodyweight-triceps-extension': () => { const want = (k, v, f = ['y', 'z', 'lean']) => ({ want: { knee: 173, hip: 167, ...(k ? { [k]: v } : {}) }, free: f }); return bogen({ lean: 42, pos: [0, .74, -.95], nod: -6, arms: { at: [.16, .95, 0], el: [0, -1, .7], hand: 'over' }, legs: { at: [.08, 0, -1.56], heel: 38, knee: [0, 0, 1] }, ...want('elbow', 172) }, { lean: 50, pos: [0, .66, -.87], nod: -2, ...want(null, 0, ['y', 'z']) }, { lean: 58, pos: [0, .57, -.8], nod: 4, ...want(null, 0, ['y', 'z']) }, { auf: 1.5, ab: 1, oben: .15, unten: .3, cam: [70, 8], anchored: true, props: [cyl([-.7, .95, 0], [.7, .95, 0], .016), ...[-1, 1].map(s => cyl([s * .7, 0, 0], [s * .7, 1.3, 0], .025, { q: .6 }))] }); },
};

// ── Trizeps über Kopf ──
const ueberKopf = (eq, basis, { winkel = [10, 68, 128], g, up = [0, 1, .06], el = [0, .06, 1], ...o } = {}) => {
  const d = eq === 'd1', x = g ?? (d ? .05 : eq === 'ez' ? .1 : .055), ger = d ? oneDumbbell('y', HANTEL) : eq === 'ez' ? sz(.1, 1) : eq === 'kb' ? kbHoerner() : [];
  return stangenCurl(basis, { g: x, up, el, hand: d ? tragen : eq === 'ez' ? -75 : 0, winkel, arme: { shrug: 14 }, auf: 1.5, ab: .95, unten: .3, cam: [68, 8], props: [ger], ...o });
};
const kopf = {
  'overhead-triceps-extension': eq => {
    if (eq === 'ca') { const at = [0, 1.15, -1.1], r = ueberKopf('kb', pose(split(.6, 'L', .1), { lean: 24, nod: -6, want: { kneeL: 145 }, free: ['y'] }), { g: .08, up: [0, 1, .12], el: [0, -.12, 1], anchored: true, cam: [66, 8], props: [rope(at), cable(at, 'mid', { handle: false }).slice(1)] }); return r; }
    if (eq === 'ba') return ueberKopf('kb', pose(split(.5, 'L', .1), { want: { kneeL: 160 }, free: ['y'] }), { g: .07, anchored: true, props: [['L', 'R'].flatMap(f => [...band(['w', -.1, .03, -.3], [f, 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f })])] });
    return ueberKopf(eq, stand(.15));
  },
  'single-arm-overhead-triceps-extension': eq => {
    const b = eq === 'd1' ? stand(.15) : pose(split(eq === 'ca' ? .6 : .5, 'R', .1), { lean: eq === 'ca' ? 18 : 0, want: { kneeR: eq === 'ca' ? 150 : 162 }, free: ['y'] });
    return { keys: [pose(b, { armL: { up: [.04, 1, .04], el: [.35, 0, 1], bend: 8, hand: -20, shrug: 14 }, armR: huefte }), { armL: { bend: 118 } }], time: rep(1.5, .15, .95, .3), cam: [58, 8], anchored: eq !== 'd1', props: [eq === 'd1' ? dumbbells('L') : eq === 'ca' ? cable([.2, 1.15, -1.1], 'L') : [...band(['w', .1, .03, -.28], ['L', 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f: 'L' })]] };
  },
  'seated-overhead-triceps-extension': eq => { const r = ueberKopf(eq, sit(.45, .42, .18)); return { ...r, props: [r.props, bankSitz] }; },
};

// ── Trizeps nach unten ──
const vorKabel = () => pose(stand(.12), { lean: 9, nod: 4, pos: [0, .925, -.04], want: { com: 1 }, free: ['z'] });
const runter = (o = {}) => stangenCurl(vorKabel(), { g: .13, hand: 'over', winkel: [108, 56, 7], up: [0, -1, .16], auf: .9, ab: 1.45, cam: [76, 10], anchored: true, props: [kurz([0, 2.1, .42], .2)], ...o });
/** Hohe Verankerung für ein Band */
const pfosten = x => [cyl([x, 0, .5], [x, 2.3, .5], .03, { o: 1 }), cyl([x, 2.2, .5], [x, 2.2, .42], .02)];
const unten = {
  'triceps-pushdown': eq => (eq === 'ba' ? { keys: [pose(vorKabel(), { arms: { up: [.03, -1, .16], bend: 108, hand: -70 } }), { arms: { bend: 7 } }], time: rep(.9, .2, 1.45, .25), cam: [62, 10], anchored: true, props: [pfosten(0), ['L', 'R'].flatMap(f => [...band(['w', 0, 2.2, .42], [f, 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f })])] } : runter()),
  'rope-triceps-pushdown': () => seil(pose(vorKabel(), { arms: { up: [0, -1, .16] } }), [0, 2.1, .42], [112, 8], [6, 21], { dreh: [0, -45], auf: .9, ab: 1.45, cam: [70, 10] }),
  'reverse-grip-triceps-pushdown': () => runter({ hand: 'under', g: .15 }),
  'single-arm-triceps-pushdown': eq => ({ keys: [pose(vorKabel(), { armL: { up: [.03, -1, .14], bend: 108, hand: -75 }, armR: huefte }), { armL: { bend: 7 } }], time: rep(.9, .2, 1.45, .25), cam: [70, 10], anchored: true, props: [eq === 'ca' ? cable([.22, 2.1, .42], 'L') : [pfosten(.22), band(['w', .22, 2.2, .42], ['L', 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f: 'L' })]] }),
  'machine-triceps-extension': () => { const steil = 38, b = pose(amPult(steil), { lean: 4, nod: 6 }), up = b.arms.up, el = [0, up[1], -up[2]], sol = loesen(pose(b, { arms: { el } })); return { keys: [pose(b, { arms: { el, bend: 118, hand: 0 } }), { arms: { bend: 10 } }], time: rep(1, .25, 1.3, .25), cam: [62, 12], anchored: true, props: [hocker(), box([0, .78, -.17], [.15, .26, .03]), box([0, .4, -.17], [.03, .13, .03]), pult(sol), hebel(), dumbbellsGriff()] }; },
};
function dumbbellsGriff() { return ['L', 'R'].map(f => cyl([-.06, 0, 0], [.06, 0, 0], .015, { f })); }

// ── Kickback ──
const kick = eq => {
  const b = { ...split(.62, 'R', .11), pos: [0, .8, -.1], lean: 58, nod: -14, armL: { in: 'w', up: [eq === 'd1' ? .28 : .2, .04, -1], el: [0, 1, 0], bend: 86, hand: 0 }, want: { kneeR: 138, com: 3 }, free: ['y', 'z'] }, s = loesen(b); b.armR = aufRechts(s, .78);
  return { keys: [b, { armL: { bend: 7 } }], time: rep(.9, .3, 1.4, .25), cam: [68, 10], anchored: eq !== 'd1', props: [eq === 'd1' ? dumbbells('L') : eq === 'ca' ? cable([.2, .5, 1.25], 'L') : [...band(['w', -.11, .1, .3], ['L', 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f: 'L' })]] };
};
const kickback = { 'triceps-kickback': kick, 'double-arm-triceps-kickback': () => ({ keys: [pose(stand(.14), { lean: 62, nod: -16, pos: [0, .82, -.2], arms: { in: 'w', up: [.3, .04, -1], el: [0, 1, 0], bend: 86, hand: 0 }, want: { knee: 145, com: 1 }, free: ['y', 'z'] }), { arms: { bend: 7 } }], time: rep(.9, .3, 1.4, .25), cam: [68, 10], props: [dumbbells()] }) };

// ── Unterarme ──
/** Sitzend, Unterarme liegen auf den Oberschenkeln, Hände ragen über die Knie */
const aufSchenkel = (hand, h = 0) => ({ ...sit(.45, .36, .15), legs: { at: [.16, 0, .36], out: 4 }, lean: 38, flex: 14, nod: 10, arms: { in: 'w', up: [.02, -1, .2], el: [0, -.2, -1], bend: 65, hand, wrist: 0 }, want: { 'low:glutes': 43.5, 'z:wrist': 43, 'y:wrist': 60.5 + h, 'y:elbow': 63.5 + h, 'x:gripL': 17 }, free: ['y', 'arms.up.2', 'arms.bend', 'lean', 'arms.el.0'] });
const handgelenk = (eq, ober) => { const s = ober ? -1 : 1, [a, b] = ober ? [-38, 44] : [42, -50], bar = eq !== 'db', h = bar ? (ober ? 'over' : 'under') : 88 * s; return { keys: [pose(aufSchenkel(h), { arms: { wrist: a } }), { arms: { wrist: b } }].map((k, i) => (i ? k : (({ p }) => pose(p, { arms: { wrist: a } }))(loesen(aufSchenkel(h, ober ? 1.5 : 0))))), time: rep(.8, .25, 1, .25), cam: [58, 14], anchored: eq === 'ca', props: [bench({ head: -.75, foot: .12 }), eq === 'bb' ? lh({ plate: .12, half: .75 }) : eq === 'ca' ? kurz([0, .12, 1.2]) : dumbbells()] }; };
const unterarm = {
  'wrist-curl': eq => handgelenk(eq, false), 'reverse-wrist-curl': eq => handgelenk(eq, true),
  'behind-the-back-wrist-curl': () => ({ keys: [pose(stand(.14), { arms: { up: [.05, -1, -.28], bend: 4, hand: 'over', wrist: 18 }, lean: 3 }), { arms: { wrist: -52 } }], time: rep(.8, .3, 1, .25), cam: [142, 8], props: [lh()] }),
  'wrist-roller': () => { // drei Umdrehungen aufwickeln, drei ablassen; die Scheibe steigt und sinkt mit
    const w = (l, r) => ({ armL: { wrist: l }, armR: { wrist: r } }), k = i => (i % 2 ? w(32, -30) : w(-30, 32)), path = [[0, 0, 0, 0], [3, 0, .15, 0], [6, 0, .3, 0], [9, 0, .15, 0], [11.999, 0, 0, 0]];
    return { keys: Array.from({ length: 12 }, (_, i) => (i ? k(i) : pose(stand(.14), { lean: -3, arms: { at: [.12, 1.32, .57], el: [.4, -1, 0], hand: 'over' } }, k(0)))), time: Array.from({ length: 12 }, (_, i) => [.06, i < 6 ? .42 : .5]), cam: [42, 8], props: [cyl([-.24, 0, 0], [.24, 0, 0], .018, { f: 'mid' }), { k: 'line', a: ['mid', 0, 0, 0], b: ['mid', 0, -.62, 0], path }, plate('mid', [0, 0, 1], .11, [0, -.7, 0]).map(s => ({ ...s, path }))] };
  },
  'forearm-pronation-and-supination': () => { const { p } = loesen(aufSchenkel(0)), a = p.arms; return { keys: [pose(p, { arms: undefined, armL: { ...a, hand: 80 }, armR: { hand: -86, grip: 'flat' } }), {}, {}].map((k, i) => (i === 1 ? { armL: { hand: 0 } } : i === 2 ? { armL: { hand: -80 } } : k)), time: [[.2, .6], [0, .6], [.2, 1.2]], via: [0, 1, 0], cam: [62, 18], props: [bench({ head: -.75, foot: .12 }), cyl([-.05, 0, 0], [.13, 0, 0], .015, { f: 'L' }), cyl([.12, 0, 0], [.2, 0, 0], .055, { f: 'L' })] }; },
};

// ── Griffkraft: Halteübungen ──
const seitArme = (x = .1) => ({ arms: { up: [x, -1, .03], bend: 5, hand: 0 } });
const griffkraft = {
  'plate-pinch-hold': () => ({ keys: [pose(stand(.14), seitArme(.2), { arms: { grip: 'flat' } })], cam: [28, 8], props: ['Lg', 'Rg'].flatMap(f => { const s = f === 'Lg' ? 1 : -1; return [cyl([0, -.17, -.012 * s], [0, -.17, .006 * s], .15, { f }), cyl([0, -.17, .01 * s], [0, -.17, .028 * s], .15, { f })]; }) }),
  'static-hold': eq => ({ keys: [pose(stand(.14), eq === 'bb' ? { arms: { up: [.1, -1, .18], bend: 6, hand: 'over' } } : seitArme(.14))], cam: [35, 8], props: [eq === 'bb' ? barbell({ half: .95, plate: .19 }) : dumbbells()] }),
  'towel-grip-hold': () => ({ keys: [pose(stand(.17), { arms: { up: [-.2, -1, .3], el: [.2, 0, -1], bend: 8, hand: 0 }, want: { 'x:gripL': 6 }, free: ['arms.up.0'] })], cam: [38, 8], props: [[-1, 1].map(s => cyl([s * .06, .07, 0], [s * .012, -.3, 0], .02, { f: 'mid' })), ring([0, -.32, 0], [0, 0, 1], .055, .013, { f: 'mid' }), ball([0, -.42, 0], .088, { f: 'mid' })] }),
  'hand-gripper': () => ({ keys: [pose(stand(), { armL: { up: [.1, -1, .15], bend: 96, hand: 0 }, armR: haengt })], cam: [30, 8], props: [cyl([-.075, -.01, .018], [.06, -.004, .006], .011, { f: 'L' }), cyl([-.075, .004, -.03], [.06, 0, -.012], .011, { f: 'L' }), ring([.075, 0, -.003], [0, 1, 0], .02, .006, { f: 'L' })] }),
};

// ── Tragen: Gehen auf der Stelle ──
/** Sechzehn Haltungen je Doppelschritt, u läuft von 0 bis 1, bei 0 setzt links die Ferse auf. Der Standfuss gleitet gleichmässig nach hinten und rollt über den Ballen ab, der Schwungfuss hebt sich im Bogen nach vorne. */
const weich = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const gehen = (arme, { schritt = .21, spur = .08, takt = 1.15, neig = 2, ...o } = {}) => {
  const N = 16, st = .62, fuss = u => { u = ((u % 1) + 1) % 1; if (u <= st) { const k = u / st; return { z: schritt * (1 - 2 * k), y: 0, heel: k < .16 ? -16 * (1 - weich(k / .16)) : 36 * weich((k - .6) / .44) }; } const k = (u - st) / (1 - st), v = .7 * schritt * k * (1 - k) * (1 - 2 * k); return { z: schritt * (2 * weich(k) - 1) - v, y: .055 * Math.sin(Math.PI * k), heel: mische(35, -16, weich(k * 1.1)) }; };
  // Gewicht über dem Standbein, das Becken sinkt zur Schwungseite leicht ab und dreht mit dem vorderen Bein; die Brust dreht dagegen, der Kopf bleibt ruhig
  const keys = Array.from({ length: N }, (_, i) => { const u = i / N, w = 2 * Math.PI * (u - .06), s = Math.sin(w), c = Math.cos(2 * Math.PI * u), leg = (f, x) => ({ at: [x, f.y, f.z], out: 4, heel: f.heel }); return { pos: [.022 * s, .916 - .009 * Math.cos(2 * w), 0], lean: neig, yaw: -5 * c, roll: 1.6 * s, side: -1.6 * s, twist: 7 * c, turn: -2 * c, legL: leg(fuss(u), spur), legR: leg(fuss(u + .5), -spur) }; });
  return { keys: keys.map((k, i) => pose(k, typeof arme === 'function' ? arme(i / N) : i ? {} : arme)), time: keys.map(() => [0, takt / N]), via: keys.map(() => 1), still: 0, cam: [38, 8], anchored: true, ...o };
};
const haengend = { up: [.13, -1, .0], bend: 6, hand: 0 }, oben = { up: [.06, 1, .0], el: [1, 0, .5], bend: 5, hand: -70, shrug: 14 };
/** Kettlebell in der Rackposition: Faust vor dem Schlüsselbein, Ellbogen an den Rippen, Kugel liegt aussen auf dem Unterarm */
const rack = eq => ({ in: 'c', at: eq === 'db' ? [.2, 1.40, .2] : [.11, 1.39, .2], el: [eq === 'db' ? .3 : .12, -1, .1], hand: eq === 'db' ? 0 : 25 });
const imRack = f => { const s = f === 'L' ? 1 : -1; return [ball([0, -.075, .115 * s], .085, { f }), ring([0, -.02, .035 * s], [0, .86, .5 * s], .05, .012, { f })]; };
/** Last links, der freie Arm schwingt gegen das rechte Bein */
const links = a => u => { const c = Math.cos(2 * Math.PI * u); return { armL: a, armR: { up: [-.16, -1, .03 + .2 * c], bend: 14 + 7 * c, hand: 0, grip: 'loose' } }; };
/** Hängende Lasten pendeln kaum merklich gegen die Schritte */
const beide = a => u => { const c = .035 * Math.cos(2 * Math.PI * u), [x, y, z] = a.up; return { armL: { ...a, up: [x, y, z - c] }, armR: { ...a, up: [-x, y, z + c] } }; };
const tragenUeb = {
  'farmers-walk': eq => gehen(eq === 'tb' ? { arms: { ...haengend, up: [.2, -1, 0] } } : beide({ ...haengend, up: [eq === 'k2' ? .18 : .15, -1, 0] }), { props: [eq === 'tb' ? trapBar() : eq === 'k2' ? [kettlebell('L'), kettlebell('R')] : dumbbells()] }),
  'suitcase-carry': eq => gehen(links({ ...haengend, up: [eq === 'kb' ? .18 : .15, -1, 0] }), { props: [eq === 'kb' ? kettlebell('L') : dumbbells('L')] }),
  'front-rack-carry': eq => gehen(eq === 'kb' ? links(rack(eq)) : { arms: rack(eq) }, { props: [eq === 'db' ? dumbbells() : eq === 'kb' ? imRack('L') : [imRack('L'), imRack('R')]] }),
  'overhead-carry': eq => gehen(eq === 'bb' ? { arms: { ...oben, up: [.38, 1, 0], hand: 'over' } } : eq === 'db' ? { arms: oben } : links(oben), { props: [eq === 'bb' ? lh({ half: .95 }) : eq === 'db' ? dumbbells() : eq === 'kb' ? kettlebell('L', 'rack') : dumbbells('L')] }),
  'goblet-carry': eq => gehen({ arms: eq === 'pl' ? { in: 'c', at: [.19, 1.27, .22], el: [.35, -1, -.2], hand: { ax: [0, 1, .15] } } : eq === 'kb' ? { in: 'c', at: [.06, 1.31, .23], el: [.2, -1, .1], hand: { ax: [.1, 1, 0] } } : { in: 'c', at: [.055, 1.33, .24], el: [.2, -1, .1], hand: { flat: [-.85, .1, .55], palm: [0, 1, 0] } } }, { props: [eq === 'pl' ? plate('mid', [0, 0, 1], .19) : eq === 'kb' ? kettlebellTwo('goblet') : oneDumbbell('y', HANTEL)] }),
  'cross-body-carry': eq => gehen({ armL: oben, armR: { up: [eq === 'kb' ? -.18 : -.15, -1, 0], bend: 6, hand: 0 } }, { props: [eq === 'kb' ? [kettlebell('L', 'rack'), kettlebell('R')] : dumbbells()] }),
  'bottoms-up-carry': () => gehen(links({ up: [.3, -1, .8], el: [0, -.8, -1], bend: 136, hand: 20 }), { props: [kettlebell('L', 'up')], cam: [8, 8] }),
  'bear-hug-carry': () => gehen({ arms: { in: 'c', at: [.03, 1.17, .4], el: [1, -.5, .3], hand: { flat: [-1, -.1, .05], palm: [0, 0, -1] } } }, { neig: -3, props: [cyl([0, .98, .25], [0, 1.4, .25], .125, { f: 'spine02' })] }),
};

curls['suspension-curl'] = () => schlinge(-38, { up: [-.03, .1, 1], el: [0, -1, .1], bend: 8, hand: 86 }, { up: [-.03, .22, 1], bend: 116 }, [.14, 2.35, .45], [-38, 5], { auf: 1.1, ab: 1.5, unten: .3, cam: [62, 8] });
export default { ...curls, ...aufgelegt, ...hammer, ...obergriff, ...liegend, ...kopf, ...unten, ...kickback, ...unterarm, ...griffkraft, ...tragenUeb };
