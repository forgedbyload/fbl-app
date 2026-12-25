// Kniebeugen und verwandte Beinübungen: Rücken-, Front- und breite Kniebeugen, Sprünge, Beinpresse, einbeinige Kniebeugen, Step-ups, Wandsitzen, Beinstrecker
import { Q, V, ball, band, barbell, box, cable, com, compile, cyl, dumbbells, kettlebellTwo, landmine, measure, modeOf, oneDumbbell, plate, pose as misch, rep, rig, ring, settle, smith, stand, step, straps, wall } from '../lib.mjs';
import { frameOf, solve, toFrame } from '../../../src/engine/pose.js';

// ── Hilfen ──
/** Wie pose aus lib, aber null streicht ein geerbtes Ziel */
const pose = (...l) => { const p = misch(...l); if (p.want) for (const k in p.want) if (p.want[k] === null) delete p.want[k]; return p; };
const FUSS = 3.5, rad = g => g * Math.PI / 180; // Fussmitte bei z = 3.5 cm vor dem Knöchel
/** Gelöste Haltung, um Geräte danach auszurichten: miss(p, 'y:grip') in cm, ort(p, 'bar', [x, y, z]) in Metern */
const lage = p => { const c = compile(settle(p)); return solve(rig, c.a, modeOf(c.m)); };
const miss = (p, was) => measure(lage(p), was);
const ort = (p, f, v = [0, 0, 0]) => toFrame(frameOf(rig, lage(p), f), v);
const dazu = (a, b) => pose(settle(a), b); // zweite Haltung wie in make() aus der ersten bilden
/** Richtung im Brustkorb als Weltrichtung bei Rumpfneigung g */
const gedreht = (v, g) => Q.rot(Q.axis([1, 0, 0], g), v);
/** Kettlebell auf dem Handrücken abgelegt (Rack oder über Kopf). Im Bezugssystem der linken Hand zeigt z zum Handrücken, rechts aus der Handfläche. */
const kbRack = (...h) => h.flatMap(f => { const n = V.norm([0, -.55, f === 'L' ? 1 : -1]); return [ball(V.mul(n, .13), .083, { f }), ring(V.mul(n, .035), [0, n[2], -n[1]], .05, .012, { f })]; });
/** Tiefe Hocke. knie Innenwinkel, com Schwerpunkt; mit last: 'z:grip' über der Fussmitte bestimmt die Rumpfneigung */
const hocke = (knie, lean, o = {}) => pose({ lean, flex: 3, nod: -lean * .6, pos: [0, .5, -.2], want: { knee: knie, com: 0 }, free: ['y', 'z'] }, o);
const unterLast = (knie, lean, o = {}) => pose(hocke(knie, lean, { want: { com: -1, 'z:grip': FUSS }, free: ['y', 'z', 'lean'] }), o);
const obenLast = { lean: 3, nod: -2, want: { 'z:grip': FUSS, knee: 170 }, free: ['z', 'y'] }; // Stange steht über der Fussmitte

// Lage der Stange im Brustkorb
const HOCH = [0, 1.47, -.075], TIEF = [0, 1.415, -.115], VORNE = [0, 1.435, .118];
const armeHinten = { arms: { in: 'c', at: [.36, 1.47, -.07], el: [.2, -1, -.35], hand: 'over' } };
const armeTief = { arms: { in: 'c', at: [.42, 1.415, -.11], el: [.2, -1, -.55], hand: 'over' } };
const armeFront = { arms: { in: 'c', at: [.27, 1.45, .118], el: [.3, -.55, 1], hand: 'over', wrist: 55, grip: 'loose', shrug: 8 } };
const goblet = { arms: { in: 'c', at: [.045, 1.33, .215], el: [.35, -1, .1], hand: { ax: [0, 1, 0] } } };
const vorgestreckt = { arms: { in: 'w', up: [.12, .02, 1], bend: 8, hand: -80, grip: 'flat' } }, haengend = { arms: { in: 'w', up: [.12, -1, .02], bend: 6 } };
const amBein = { arms: { in: 'w', up: [.16, -1, .05], bend: 14, grip: 'loose' } };
const gobletLast = eq => (eq === 'kb' ? kettlebellTwo('goblet') : oneDumbbell('y', [0, -.075, 0]));
const TAKT = rep(1.4, .15, 1, .3), KAM = [50, 10];
/** Keil unter den Fersen: Trittfläche mit Neigung w, Ballen am Boden */
const keil = (w, b = .3) => { const l = .115, s = Math.sin(rad(w)), c = Math.cos(rad(w)); return [box([0, l * s - .012 * c, .125 - l * c - .012 * s], [b, .012, l * .95], { r: [w, 0, 0] }), box([0, .02, -.085], [b, .02, .012])]; };

// ── Kniebeugen mit Last hinten ──
const rueck = (o = {}) => { const st = pose(stand(.17, o.out ?? 16), o.arme || armeHinten, obenLast, o.oben); return { keys: [st, unterLast(o.knie ?? 58, o.lean ?? 34, o.unten)], time: o.time || TAKT, cam: o.cam || KAM, props: [o.gewicht || barbell({ f: 'spine01', at: HOCH }), o.props || []], ...o.spec }; };
const kasten = (h, z, w = .24) => [box([0, h - .03, z], [w, .03, .19]), ...[-1, 1].flatMap(s => [-1, 1].map(k => box([s * (w - .03), h / 2 - .03, z + k * .15], [.018, h / 2 - .03, .018])))];
const nebenKoerper = { arms: { in: 'w', up: [.2, -1, .02], bend: 6, hand: 0 } };
const boxSquat = (st, props, lean = 38, com = -11) => { const tief = pose(hocke(80, lean), { pos: [0, .53, -.33], want: { knee: null, com, 'low:glutes': 42.5 }, free: ['y', 'z'] }), z = settle(dazu(st, tief)).pos[2]; return { keys: [st, tief], time: rep(1.6, .7, 1, .3), cam: [62, 10], props: [props, kasten(.44, z - .05)] }; };
const sicherheitsbuegel = [barbell({ f: 'spine01', at: HOCH }), ...[-1, 1].flatMap(s => [cyl([s * .115, 1.475, -.07], [s * .115, 1.475, .07], .028, { f: 'spine01' }), cyl([s * .115, 1.475, .07], [s * .115, 1.4, .235], .014, { f: 'spine01' })])];
const griffSSB = { arms: { in: 'c', at: [.115, 1.415, .205], el: [.3, -1, .1], hand: 0 } };

const rueckenlast = {
  'back-squat': eq => rueck(eq === 'sm' ? { gewicht: smith(.035, { f: 'spine01', at: HOCH }) } : {}),
  'low-bar-squat': () => rueck({ arme: armeTief, lean: 46, knie: 66, gewicht: barbell({ f: 'spine01', at: TIEF }), cam: [66, 10] }),
  'paused-back-squat': () => rueck({ time: rep(1.4, 2, 1, .3) }),
  'box-squat': eq => boxSquat(pose(stand(.21, 20), eq === 'bb' ? armeHinten : { arms: { in: 'w', up: [.3, -1, -.12], bend: 6, hand: 0 } }, eq === 'bb' ? obenLast : {}), eq === 'bb' ? barbell({ f: 'spine01', at: HOCH }) : dumbbells()),
  'pin-squat': () => { const st = pose(stand(.17, 16), armeHinten, obenLast), tief = dazu(st, unterLast(64, 34)), y = miss(tief, 'y:grip') / 100 - .036;
    return { ...rueck({ knie: 64, time: rep(1.4, .8, .9, .3) }), props: [barbell({ f: 'spine01', at: HOCH }), [-1, 1].flatMap(s => [cyl([s * .56, y, -.32], [s * .56, y, .38], .022), cyl([s * .56, 0, .38], [s * .56, 1.75, .38], .025, { q: .4 }), cyl([s * .56, 0, -.32], [s * .56, 1.75, -.32], .025, { q: .6 })])] }; },
  'heel-elevated-squat': eq => { const st = pose(stand(.12, 8), { legs: { heel: 16 } }), arme = eq === 'bb' ? armeHinten : eq === 'db' ? nebenKoerper : eq === 'kb' ? goblet : vorgestreckt;
    return { keys: [pose(st, arme, eq === 'bb' ? obenLast : { want: { com: 0, knee: 170 }, free: ['y', 'z'] }), eq === 'bb' ? unterLast(56, 22) : hocke(54, eq === 'db' ? 20 : 16)], time: TAKT, cam: [62, 8], props: [keil(16), eq === 'bb' ? barbell({ f: 'spine01', at: HOCH }) : eq === 'db' ? dumbbells() : eq === 'kb' ? gobletLast('kb') : []] }; },
  'safety-bar-squat': () => rueck({ arme: griffSSB, gewicht: sicherheitsbuegel, lean: 28, oben: { want: { 'z:grip': null, com: -1 }, free: ['y', 'z'] }, unten: { want: { 'z:grip': null }, free: ['y', 'z'] }, cam: [44, 12] }),
  'tempo-squat': eq => (eq === 'bb' ? rueck({ time: rep(3.5, .3, 1, .3) }) : { ...gobletSquat('kb'), time: rep(3.5, .3, 1, .3) }),
  'dumbbell-squat': () => ({ keys: [pose(stand(.15, 14), nebenKoerper), hocke(64, 34)], time: TAKT, cam: KAM, props: [dumbbells()] }),
  'machine-squat': () => maschinenKniebeuge(),
  'belt-squat': () => guertel(),
};
// Kniebeugenmaschine: Rückenpolster und Schulterpolster an einem Hebel, dessen Drehpunkt hinten oben liegt; Fussplatte leicht ansteigend
const maschinenKniebeuge = () => {
  const st = { pos: [0, .95, -.12], lean: -10, legs: { at: [.16, .06, .2], out: 12, heel: -10 }, arms: { in: 'c', at: [.2, 1.33, .2], el: [.5, -1, .1], hand: 0 }, want: { knee: 168 }, free: ['y'] };
  return { keys: [st, { pos: [0, .5, -.2], lean: 4, nod: -4, want: { knee: 70 }, free: ['y'] }], time: TAKT, cam: [58, 10], anchored: true,
    props: [box([0, .028, .2], [.34, .02, .24], { r: [-10, 0, 0] }), box([0, 1.16, -.155], [.16, .3, .03], { f: 'spine03' }), ...[-1, 1].flatMap(s => [box([s * .13, 1.485, -.01], [.045, .03, .1], { f: 'spine01' }), cyl([s * .2, 1.44, -.13], [s * .2, 1.33, .2], .013, { f: 'spine01' })]), cyl([-.2, 1.44, -.14], [.2, 1.44, -.14], .02, { f: 'spine01' }),
      [-1, 1].map(s => band(['spine01', s * .2, 1.44, -.14], ['w', s * .2, .92, -1.2])), cyl([-.24, .92, -1.2], [.24, .92, -1.2], .03), [-1, 1].map(s => box([s * .2, .45, -1.2], [.03, .45, .03])), [-1, 1].map(s => box([s * .2, .02, -.55], [.03, .02, .68]))] };
};
// Belt Squat: Last hängt am Gürtel zwischen den Beinen an einem Seil durch die Standfläche, Hände führen am Bügel
const guertel = () => {
  const st = pose(stand(.2, 18), { pos: [0, 1.03, .02], legs: { at: [.2, .1, 0] }, arms: { at: [.24, 1.04, .46], el: [.6, -.6, -.4], hand: 'over' }, want: { knee: 170, com: 0 }, free: ['y', 'z'] });
  return { keys: [st, hocke(70, 22, { pos: [0, .6, -.2], want: { com: -4 } })], time: TAKT, cam: [52, 10], anchored: true,
    props: [[-1, 1].map(s => box([s * .24, .05, .04], [.13, .05, .3])), cyl([-.32, 1.04, .46], [.32, 1.04, .46], .016), [-1, 1].map(s => cyl([s * .32, 0, .46], [s * .32, 1.04, .46], .02, { q: .7 })), box([0, .985, -.01], [.172, .022, .128], { f: 'root' }), band(['root', 0, .97, .12], ['w', 0, .05, .06])] };
};

// ── Kniebeugen mit Last vorne ──
const gobletSquat = (eq, o = {}) => ({ keys: [pose(stand(.17, 20), goblet, { want: { com: -2, knee: 170 }, free: ['y', 'z'] }, o.oben), hocke(o.knie ?? 58, o.lean ?? 20, { want: { com: -3 }, ...o.unten })], time: o.time || TAKT, cam: o.cam || KAM, props: [gobletLast(eq), o.props || []] });
const rackKH = g => ({ in: 'c', at: [.225, 1.49, .165], el: [.35, -1, .5], hand: { ax: gedreht([0, .1, -1], g) } }), rackKB = { in: 'c', at: [.125, 1.35, .185], el: [.4, -1, .1], hand: 0 };
const frontSquat = eq => {
  if (eq === 'kb') return gobletSquat('kb');
  const st = pose(stand(.17, 18), eq === 'db' ? { arms: rackKH(0) } : eq === 'k2' ? { arms: rackKB } : armeFront), last = eq === 'bb' || eq === 'sm';
  return { keys: [pose(st, last ? pose(obenLast, { lean: 0 }) : { want: { com: -2, knee: 170 }, free: ['y', 'z'] }), last ? unterLast(58, 18, { want: { com: -4, 'z:grip': 6 } }) : hocke(60, 18, { want: { com: -3 }, ...(eq === 'db' ? { arms: rackKH(21) } : {}) })], time: TAKT, cam: KAM,
    props: eq === 'db' ? dumbbells() : eq === 'k2' ? kbRack('L', 'R') : eq === 'sm' ? smith(.05, { f: 'spine01', at: VORNE }) : barbell({ f: 'spine01', at: VORNE }) };
};
const frontlast = {
  'front-squat': frontSquat,
  'goblet-squat': eq => gobletSquat(eq),
  'paused-goblet-squat': eq => gobletSquat(eq, { time: rep(1.3, 2.5, 1, .3) }),
  'heel-elevated-goblet-squat': eq => gobletSquat(eq, { oben: { legs: { at: [.12, 0, 0], out: 8, heel: 16 } }, knie: 52, lean: 12, props: keil(16), cam: [62, 8] }),
  'goblet-box-squat': eq => boxSquat(pose(stand(.19, 18), goblet, { want: { com: -2, knee: 170 }, free: ['y', 'z'] }), gobletLast(eq), 26),
  '1-5-rep-goblet-squat': eq => { const g = gobletSquat(eq); return { ...g, keys: [g.keys[0], g.keys[1], hocke(108, 18, { pos: [0, .7, -.12], want: { com: -3 } }), g.keys[1]], time: [[.3, 1.2], [.15, .7], [.1, .7], [.15, 1.1]] }; },
  'zercher-squat': () => ({ keys: [pose(stand(.18, 18), { arms: { in: 'c', up: [.12, -.86, .5], bend: 112, hand: 60, grip: 'fist' }, want: { com: -3, knee: 170 }, free: ['y', 'z'] }), hocke(64, 26, { want: { com: -4 } })], time: TAKT, cam: KAM, props: [barbell({ f: 'spine01', at: [0, 1.17, .185] })] }),
  'landmine-squat': () => ({ keys: [pose(stand(.17, 18), { lean: 6, arms: { in: 'c', at: [.045, 1.3, .24], el: [.4, -1, .1], hand: { ax: [0, .6, -.8] } }, want: { com: 2, knee: 170 }, free: ['y', 'z'] }), hocke(62, 24, { want: { com: 1 } })], time: TAKT, cam: [62, 10], anchored: true, props: [landmine([0, .04, 1.75]), plate('mid', [0, -.55, 1], .17, [0, -.12, .22])] }),
  'single-arm-racked-squat': eq => ({ keys: [pose(stand(.17, 18), { armL: eq === 'kb' ? rackKB : rackKH(0), armR: { up: [-.9, -.12, .35], bend: 10, hand: -60, grip: 'fist' }, want: { com: -1, knee: 170 }, free: ['y', 'z'] }), hocke(62, 20, { want: { com: -2 }, ...(eq === 'kb' ? {} : { armL: rackKH(23) }) })], time: TAKT, cam: [38, 10], props: eq === 'kb' ? kbRack('L') : dumbbells('L') }),
  'overhead-squat': eq => { const w = eq === 'bb' ? .5 : .14, h = eq === 'bb' ? 'over' : -90; return { keys: [pose(stand(.18, 20), { arms: { in: 'w', up: [w, 1, 0], bend: 4, hand: h, shrug: 14 }, want: { 'z:grip': FUSS, com: 0, knee: 170 }, free: ['y', 'z', 'arms.up.2'] }), hocke(62, 26, { flex: -3, nod: -18, want: { 'z:grip': FUSS }, free: ['y', 'z', 'arms.up.2'] })], time: TAKT, cam: KAM, props: eq === 'bb' ? barbell() : eq === 'db' ? dumbbells() : kbRack('L', 'R') }; },
};

// ── Sumo ──
const sumo = (eq, o = {}) => {
  const w = .36, out = 42, arme = eq === 'bb' || eq === 'sm' ? armeHinten : eq === 'bw' ? { arms: { in: 'c', at: [.03, 1.27, .23], el: [1, -.5, .1], hand: { flat: [-.1, .9, .3], palm: [-1, 0, 0] } } } : { arms: { in: 'w', up: [eq === 'kb' ? -.2 : -.12, -1, .12], bend: 4, hand: eq === 'kb' ? 'over' : { ax: [0, 0, 1] } } };
  const last = eq === 'bb' || eq === 'sm', hoch = o.hoch || 0;
  return { keys: [pose(stand(w, out), { pos: [0, .87 + hoch, 0], legs: { at: [w, hoch, 0] } }, arme, last ? obenLast : { want: { knee: 170, com: 0 }, free: ['y', 'z'] }), pose(last ? unterLast(o.knie ?? 74, 18) : hocke(o.knie ?? 72, 12, { want: { com: -1 } }), { pos: [0, .5 + hoch, -.1] })], time: TAKT, cam: [28, 10],
    props: [eq === 'bb' ? barbell({ f: 'spine01', at: HOCH }) : eq === 'sm' ? smith(.035, { f: 'spine01', at: HOCH }) : eq === 'bw' ? [] : eq === 'kb' ? kettlebellTwo('hang') : oneDumbbell('y', [0, -.075, 0]), hoch ? [-1, 1].map(s => box([s * (w + .04), hoch / 2, .04], [.13, hoch / 2, .2])) : []] };
};
const breit = {
  'sumo-squat': eq => sumo(eq),
  'sumo-squat-pulse': eq => { const g = sumo(eq); return { ...g, keys: [settle(dazu(g.keys[0], g.keys[1])), pose(g.keys[1], { want: { knee: 94 } })], time: [[.05, .45], [.05, .45]], still: 0 }; },
  'deficit-sumo-squat': eq => sumo(eq, { hoch: .2, knie: 60 }),
};

// ── Ohne Gewicht ──
/** Einbeiniger Stand: verschiebt das Becken, bis der Schwerpunkt über [x, z] liegt; want (z. B. kneeL) wird dabei über die Hüfthöhe gehalten */
const steh = (p, [x, z], runden = 14) => { let q = settle(p); for (let i = 0; i < runden; i++) { const c = com(lage(q)); q = settle({ ...q, pos: [q.pos[0] + (x === null ? 0 : (x - c[0]) * 1.2), q.pos[1], q.pos[2] + (z - c[2]) * 1.2], want: p.want, free: p.free }); } return q; };
const kopfHaende = g => ({ arms: { in: 'h', at: [.055, 1.63, -.075], el: [1, .15, -.1], hand: { flat: gedreht([-1, .35, 0], g), palm: gedreht([0, 0, 1], g) }, grip: 'loose' } });
const ohneGewicht = {
  'bodyweight-squat': () => ({ keys: [pose(stand(.16, 18), amBein, { arms: { grip: 'flat' } }), hocke(56, 28, pose(vorgestreckt, { want: { com: -1 } }))], time: rep(1.2, .15, .9, .3), cam: KAM }),
  'banded-squat': () => ({ keys: [pose(stand(.17, 14), { arms: { in: 'c', at: [.19, 1.35, .2], el: [.5, -1, 0], hand: -50, grip: 'fist' } }), hocke(62, 28)], time: TAKT, cam: [40, 10], props: [[-1, 1].flatMap(s => [band(['w', s * .17, .01, .05], [s > 0 ? 'L' : 'R', 0, 0, 0]), band([s > 0 ? 'L' : 'R', 0, 0, 0], ['spine01', s * .13, 1.475, .0]), band(['spine01', s * .13, 1.475, 0], ['spine01', 0, 1.45, -.1])]), band(['w', -.17, .01, .05], ['w', .17, .01, .05])] }),
  'hindu-squat': () => ({ keys: [pose(stand(.11, 6), vorgestreckt, { arms: { up: [.1, -.08, 1] } }), { lean: 22, flex: 8, nod: -14, pos: [0, .42, -.1], legs: { heel: 50 }, arms: { up: [.16, -1, -.42], bend: 6 }, want: { knee: 44, com: 8 }, free: ['y', 'z'] }], time: rep(.9, .05, .8, .1), cam: [66, 8] }),
  'suspension-squat': () => ({ keys: [pose(stand(.16, 16), { arms: { in: 'w', up: [.12, -.8, .5], bend: 78, hand: 0 }, want: { knee: 170, com: -4 }, free: ['y', 'z'] }), hocke(56, 24, { arms: { up: [.06, .28, 1], bend: 10 }, want: { com: -9 } })], time: TAKT, cam: [62, 8], anchored: true, props: [straps([.1, 2.35, 1.25]), cyl([-.4, 2.35, 1.25], [.4, 2.35, 1.25], .02)] }),
  'prisoner-squat': () => ({ keys: [pose(stand(.17, 18), kopfHaende(0)), hocke(60, 28, kopfHaende(14))], time: TAKT, cam: [44, 10] }),
  'sissy-squat': () => ({ keys: [pose(stand(.1, 5), { legs: { heel: 20 }, armL: { at: [.46, 1.02, .12], el: [.3, -.5, -1], hand: { ax: [0, 1, 0] } }, armR: { at: [.08, 1.3, .14], in: 'c', el: [-1, -.7, 0], hand: { flat: [1, .35, 0], palm: [0, 0, -1] } }, want: { knee: 170, com: 6 }, free: ['y', 'z'] }),
    { lean: -48, nod: 14, pos: [0, .52, -.05], legs: { heel: 50 }, armR: { hand: { flat: gedreht([1, .35, 0], -45), palm: gedreht([0, 0, -1], -45) } }, want: { knee: 66, hip: 166, com: 6 }, free: ['y', 'z', 'lean'] }], time: rep(1.6, .2, 1.2, .3), cam: [-62, 8], anchored: true, props: [cyl([.46, 0, .12], [.46, 1.7, .12], .025), box([.46, .02, .12], [.14, .02, .2])] }),
  // Der Ball bleibt in den Händen, weil Geräte nicht frei fliegen können; gezeigt werden Hocke, Abwurf auf den Ballen und Fangen
  'wall-ball': () => { const halten = { arms: { in: 'c', at: [.13, 1.3, .27], el: [.5, -1, 0], hand: { flat: [-.15, .9, .35], palm: [-1, 0, .1] } } };
    return { keys: [hocke(56, 22, pose(stand(.18, 20), halten, { lean: 22, pos: [0, .5, -.2], want: { com: -4 } })), { lean: 6, flex: 0, nod: -22, pos: [0, .95, 0], legs: { heel: 0 }, arms: { at: [.13, 1.36, .27] }, want: { knee: 168, com: -1 }, free: ['y', 'z'] },
      { lean: 4, flex: -4, nod: -28, pos: [0, 1, .06], legs: { heel: 38 }, arms: { at: [.13, 1.95, .2], el: [.7, -.2, .5], hand: { flat: [-.1, .85, .5], palm: [-1, 0, 0] } }, want: { knee: 172, com: 7 }, free: ['y', 'z'] }, { lean: 4, flex: 0, nod: -22, pos: [0, .95, 0], legs: { heel: 0 }, arms: { at: [.13, 1.62, .27], el: [.6, -.7, .2] }, want: { knee: 168, com: -1 }, free: ['y', 'z'] }],
      time: [[.1, .55], [0, .25], [.3, .4], [0, .85]], via: [0, 1, 0, 1], still: 2, cam: [128, 8], props: [ball([0, .03, .01], .125, { f: 'mid', on: [3, 2] }), ball([0, 0, 0], .125, { f: 'w', on: [2, 3], path: [[2, 0, 2.04, .34], [2.12, 0, 2.2, .38], [2.28, 0, 2.38, .44], [2.42, 0, 2.45, .49], [2.55, 0, 2.38, .47], [2.75, 0, 2.12, .41], [2.9, 0, 1.82, .35], [3, 0, 1.63, .32]] }), wall(.62, 1.35, .7), ring([0, 2.45, .615], [0, 0, 1], .16, .01, { q: .8 })] }; },
};

// ── Sprünge ──
const schwung = { arms: { in: 'w', up: [.16, -1, .05], bend: 14, hand: 0, grip: 'loose' } }, zurueck = { arms: { up: [.18, -.75, -.7], bend: 10 } }, vor = { arms: { up: [.12, -.3, 1], bend: 25 } }, hochA = { arms: { up: [.16, .55, .85], bend: 30 } }, sanft = { arms: { up: [.18, -.55, .85], bend: 40 } };
const ausholen = (z = 0, knie = 92, o = {}) => pose({ lean: 40, flex: 6, nod: -22, pos: [0, .62, z - .15], want: { knee: knie, com: 0 }, free: ['y', 'z'] }, zurueck, o);
const absprung = (z = 0, o = {}) => pose({ lean: 6, flex: -4, nod: -8, pos: [0, 1, z + .07], legs: { heel: 52 }, want: { knee: 172, com: 9 }, free: ['y', 'z'] }, vor, o);
const flug = (hoehe, z = 0, o = {}) => pose({ lean: 3, flex: -4, nod: -6, pos: [0, 1 + hoehe, z + .02], legs: { at: [.14, hoehe, z - .06], heel: 48 }, want: { knee: 152 }, free: ['legs.at.1'] }, hochA, o);
const landung = (z = 0, o = {}) => pose({ lean: 14, nod: -10, pos: [0, .95, z], legs: { heel: 24 }, want: { knee: 142, com: 5 }, free: ['y', 'z'] }, vor, o);
const abfedern = (z = 0, knie = 98, o = {}) => pose({ lean: 34, flex: 5, nod: -20, pos: [0, .65, z - .15], want: { knee: knie, com: 0 }, free: ['y', 'z'] }, sanft, o);
/** Kurz nach dem Abheben: gleiche Haltung wie im Absprung, der ganze Körper 9 cm höher, damit die Füsse mitkommen */
const abheben = (st, ab, dy = .1, dz = 0) => { const q = settle(dazu(st, ab)), l = b => ({ ...b, at: [b.at[0], b.at[1] + dy * .9, b.at[2] + dz] }); return { ...q, pos: [q.pos[0], q.pos[1] + dy, q.pos[2] + dz], ...(q.legL ? { legL: l(q.legL), legR: l(q.legR) } : { legs: l(q.legs) }) }; };
/** Füsse einer Haltung nach vorne versetzen und auf eine Höhe stellen */
const fuesse = (w, y, z, heel) => ({ legs: { at: [w, y, z], ...(heel === undefined ? {} : { heel }) } });
const einFuss = (seite, y, z, heel = 0, w = .13) => ({ ['leg' + seite]: { at: [seite === 'L' ? w : -w, y, z], out: 8, heel } });
const beide = (l, r) => ({ legL: { at: [l[3] ?? .13, l[0], l[1]], out: 8, heel: l[2] || 0 }, legR: { at: [r[3] ?? -.13, r[0], r[1]], out: 8, heel: r[2] || 0 } });
/** Ausfallschritt: vorne L oder R, h Höhe des hinteren Knies in cm */
const ausfall = (v, h) => { const L = v === 'L'; return { lean: 6, pos: [0, .52, -.02], ...beide(L ? [0, .36] : [0, -.44, 46], L ? [0, -.44, 46] : [0, .36]), arms: { in: 'w', bend: 85, hand: 0, grip: 'loose' }, armL: { up: L ? [.15, -.8, -.6] : [.12, -.75, .7] }, armR: { up: L ? [-.12, -.75, .7] : [-.15, -.8, -.6] }, want: { ['knee' + v]: 88, ['low:knee' + (L ? 'R' : 'L')]: h }, free: ['y', 'z'] }; };
const wechsel = v => { const L = v === 'L', a = ausfall(v, 6), arm = { arms: { in: 'w', bend: 85, hand: 0, grip: 'loose' }, armL: { up: [.15, -1, .1] }, armR: { up: [-.15, -1, .1] } };
  return [a, { ...pose(a, { lean: 3, pos: [0, .9, 0], ...beide(L ? [0, .36, 28] : [0, -.44, 42], L ? [0, -.44, 42] : [0, .36, 28]) }), want: { ['knee' + v]: 158 }, free: ['y'] }, { lean: 3, pos: [0, 1.18, 0], ...beide([.27, L ? .06 : -.1, 45], [.27, L ? -.1 : .06, 45]), ...arm }]; };
/** Skater: Landung auf dem Bein der Seite s (1 links, −1 rechts), das andere kreuzt hinten */
const skater = s => { const L = s > 0, st = L ? 'L' : 'R', fr = L ? 'R' : 'L'; return { lean: 38, flex: 8, nod: -26, roll: 0, side: -s * 8, twist: s * -14, pos: [s * .46, .66, -.12], ['leg' + st]: { at: [s * .5, 0, 0], out: 6, heel: 0 }, ['leg' + fr]: { at: [s * .56, .1, -.46], out: -10, heel: 62, knee: [s * .1, -.6, 1] }, arms: { in: 'w', bend: 40, hand: 0, grip: 'loose' }, ['arm' + st]: { up: [s * .35, -.6, -.75] }, ['arm' + fr]: { up: [s * .3, -.6, .8] }, want: { ['knee' + st]: 108 }, free: ['y'] }; };
const skaterFlug = s => ({ lean: 16, nod: -10, pos: [0, 1.0, -.02], legL: { at: [s > 0 ? .34 : .3, s > 0 ? .1 : .2, s > 0 ? -.05 : .02], out: 6, heel: 42 }, legR: { at: [s > 0 ? -.3 : -.34, s > 0 ? .2 : .1, s > 0 ? .02 : -.05], out: 6, heel: 42 }, arms: { in: 'w', bend: 40, hand: 0, grip: 'loose' }, armL: { up: [.75, -.7, .1] }, armR: { up: [-.75, -.7, .1] } });
const seilArme = { arms: { in: 'c', up: [.42, -1, -.28], bend: 58, hand: 65 } };
const huepfer = (h, arme) => [pose(stand(.09, 6), { lean: 3, legs: { heel: 14 }, want: { knee: 156, com: 7 }, free: ['y', 'z'] }, arme), { lean: 2, pos: [0, 1, .06], legs: { heel: 46 }, want: { knee: 172, com: 7 }, free: ['y', 'z'] }, { lean: 2, pos: [0, 1 + h, .06], legs: { at: [.09, h - .01, 0], heel: 40 }, want: { knee: 168 }, free: ['legs.at.1'] }];
/** Springseil: Bogen zwischen den Händen, der sich je Sprung einmal dreht und beim höchsten Punkt unter den Füssen liegt (w Startwinkel) */
const seil = (b, tief, w) => Array.from({ length: 22 }, (_, i) => { const p = k => { const x = 2 * k / 22 - 1, d = tief * (1 - x ** 4); return [x * b, -d * Math.cos(rad(w)), -d * Math.sin(rad(w))]; }; return cyl(p(i), p(i + 1), .007, { f: 'mid', spin: 1, o: 1 }); });
const kiste = (h, z, d = .24) => [box([0, h / 2, z], [.32, h / 2, d], { q: .7 })];
/** Rückweg von der Kiste: rechter Fuss rückwärts hinunter, linker folgt */
const hinunter = (h, z) => [{ lean: 14, nod: -4, pos: [.05, h + .84, z - .14], ...beide([h, z], [h + .06, z - .42, 25]), ...amBein }, { lean: 20, nod: 4, pos: [.01, .84, z - .44], ...beide([h, z], [0, z - .66, 32]), ...amBein }, { lean: 6, pos: [-.05, .93, z - .64], ...beide([h + .05, z - .42, 25], [0, z - .72]), ...amBein }];
const kastensprung = () => { const h = .5, z = .8; return { keys: [pose(stand(.13, 8), schwung), ausholen(0, 88), absprung(0, { lean: 14, want: { com: 13 } }), pose({ lean: 30, flex: 10, nod: -20, pos: [0, 1.28, .42], ...fuesse(.13, .62, .38, 20) }, { arms: { up: [.14, .3, 1], bend: 25 } }), abfedern(z, 84, fuesse(.14, h, z, 0)), pose({ lean: 2, pos: [0, h + .93, z] }, fuesse(.13, h, z, 0), amBein), ...hinunter(h, z)].map((k, i) => (i ? pose(k, i === 4 ? { pos: [0, h + .6, z - .15] } : {}) : k)),
  time: [[.25, .5], [.03, .22], [0, .26], [0, .24], [.15, .55], [.25, .35], [0, .45], [.05, .4], [0, .4]], via: [0, 0, 1, 1, 0, 0, 1, 0, 1], still: 4, cam: [62, 10], air: true, props: kiste(h, z) }; };
const einbeinKasten = () => { const h = .3, z = .72, frei = (y, zz) => ({ legR: { at: [-.12, y, zz], out: 4, heel: 20 } }), stL = (p, x, zz) => steh(pose({ arms: { in: 'w', hand: 0, grip: 'loose', bend: 20, up: [.16, -1, .05] } }, p), [x, zz]);
  const a = stL({ pos: [.06, .93, 0], legL: { at: [.1, 0, 0], out: 6, heel: 0 }, ...frei(.2, -.12), want: { kneeL: 168 }, free: ['y'] }, .1, .035), b = stL({ lean: 36, flex: 6, nod: -20, pos: [.06, .66, -.12], legL: { at: [.1, 0, 0], out: 6, heel: 0 }, ...frei(.16, -.22), ...zurueck, want: { kneeL: 104 }, free: ['y'] }, .1, .045);
  return { keys: [a, b, pose(a, { lean: 12, pos: [.06, 1, .1], legL: { heel: 52 }, legR: { at: [-.12, .5, .16], heel: 10 }, ...vor, want: { kneeL: 172 }, free: ['y'] }), pose(a, { lean: 22, flex: 6, nod: -14, pos: [.05, 1.14, .42], legL: { at: [.11, .42, .36], heel: 22 }, legR: { at: [-.12, .56, .45] }, arms: { up: [.14, .3, 1], bend: 25 } }), stL({ lean: 34, flex: 6, nod: -20, pos: [.06, h + .66, z - .12], legL: { at: [.11, h, z], out: 6, heel: 0 }, legR: { at: [-.12, h + .16, z - .16], out: 4, heel: 20 }, ...sanft, want: { kneeL: 104 }, free: ['y'] }, .1, z + .035), pose(a, { pos: [0, h + .93, z], legL: { at: [.11, h, z] }, legR: { at: [-.12, h, z], heel: 0 } }), ...hinunter(h, z)],
    time: [[.25, .5], [.03, .24], [0, .22], [0, .22], [.2, .5], [.25, .35], [0, .4], [.05, .35], [0, .4]], via: [0, 0, 1, 1, 0, 0, 1, 0, 1], still: 4, cam: [58, 10], air: true, props: kiste(h, z) }; };
const weitsprung = () => { const a = -.65, b = .65, schritt = (l, r, z, y = .915) => pose({ lean: 4, pos: [0, y, z], ...beide(l, r) }, amBein);
  return { keys: [pose(stand(.13, 8), schwung, { pos: [0, .932, a] }, fuesse(.13, 0, a)), ausholen(a, 82, { lean: 48, arms: { up: [.18, -.7, -.7] } }), pose({ lean: 34, flex: -6, nod: -20, pos: [0, .84, a + .5], legs: { heel: 46 }, want: { knee: 168 }, free: ['y'] }, vor, { arms: { up: [.12, -.3, 1], bend: 12 } }), pose({ lean: 24, nod: -10, pos: [0, 1.12, .1] }, fuesse(.13, .38, -.12, 30), { arms: { up: [.14, .75, .8], bend: 12 } }), pose({ lean: 36, flex: 14, nod: -14, pos: [0, .82, b - .42] }, fuesse(.13, .1, b - .02, -14), { arms: { up: [.14, -.1, 1], bend: 12 } }), abfedern(b, 76, { ...fuesse(.14, 0, b, 0), want: { com: -2 }, lean: 40 }), pose({ pos: [0, .932, b] }, fuesse(.13, 0, b, 0), amBein),
    schritt([0, b], [.09, .3, 25], .52), schritt([0, b, 34], [0, 0, 0], .3, .89), schritt([.09, -.02, 25], [0, 0], 0), schritt([0, a], [0, 0, 34], -.35, .89)],
    time: [[.25, .5], [.03, .26], [0, .24], [0, .24], [0, .22], [.25, .5], [.2, .3], [0, .3], [0, .3], [0, .3], [0, .4]], via: [0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1], still: 3, cam: [72, 10], air: true }; };
const tiefsprung = () => { const h = .4, zb = -.42, v = .25, auf = (l, r) => beide(l, r); const oben = pose({ pos: [0, h + .932, zb], lean: 0 }, auf([h, zb], [h, zb]), schwung), ab = pose(absprung(v), auf([0, v, 52], [0, v, 52])); return { keys: [oben, pose({ lean: 6, nod: 10, pos: [-.03, h + .87, zb + .13] }, auf([h - .02, -.02, -10], [h, zb, 12]), amBein), pose({ lean: 8, nod: 4, pos: [0, 1.04, .12] }, auf([.13, .2, 30], [.18, .05, 38]), { arms: { up: [.3, -.9, -.2], bend: 15 } }), pose({ lean: 16, nod: -8, pos: [0, .9, v - .04] }, auf([0, v, 20], [0, v, 20]), { want: { knee: 148, com: 5 }, free: ['y', 'z'] }, zurueck), pose({ lean: 28, flex: 5, nod: -16, pos: [0, .72, v - .12] }, auf([0, v, 4], [0, v, 4]), { want: { knee: 116, com: 3 }, free: ['y', 'z'] }, zurueck),
    ab, abheben(oben, ab), pose({ lean: 3, flex: -4, nod: -6, pos: [0, 1.38, v + .06] }, auf([.4, v - .05, 45], [.4, v - .05, 45]), hochA), pose(landung(v), auf([0, v, 24], [0, v, 24])), pose(abfedern(v), auf([0, v], [0, v])), pose({ pos: [0, .932, v] }, auf([0, v], [0, v]), amBein),
    pose({ lean: 8, pos: [.03, .93, v - .08] }, auf([0, v], [h + .06, -.12, 0]), amBein), pose({ lean: 26, nod: 6, pos: [-.02, .92, -.06] }, auf([0, v - .02, 30], [h, zb + .04, 0]), amBein), pose({ lean: 14, pos: [-.05, h + .84, zb + .06] }, auf([h + .07, -.02, 10], [h, zb, 0]), amBein)],
    time: [[.3, .4], [0, .22], [0, .2], [0, .13], [0, .2], [0, .06], [0, .21], [0, .26], [0, .2], [.12, .5], [.15, .35], [0, .35], [.05, .5], [0, .35]], via: [0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 1], still: 7, cam: [64, 9], air: true, props: kiste(h, zb - .06, .27) }; };
const SPRUNGTAKT = { time: [[.39, .5], [.02, .24], [0, .06], [0, .2], [0, .25], [0, .2], [.08, .5]], via: [0, 0, 1, 1, 1, 1, 0], still: 4, air: true };
const sprung = (st, ab, ...rest) => [st, rest[0], ab, abheben(st, ab), ...rest.slice(1)];
const spruenge = {
  'jump-squat': eq => { const fest = eq === 'db' ? { arms: { in: 'w', up: [.2, -1, .02], bend: 6, hand: 0, grip: 'grip' } } : {}, h = eq === 'db' ? .2 : .32; return { keys: sprung(pose(stand(.15, 12), schwung, fest), absprung(0, fest), ausholen(0, 84, fest), flug(h, 0, fest), landung(0, fest), abfedern(0, 92, fest)), ...SPRUNGTAKT, cam: [48, 8], props: eq === 'db' ? dumbbells() : [] }; },
  'box-jump': kastensprung, 'broad-jump': weitsprung, 'depth-jump': tiefsprung, 'single-leg-box-jump': einbeinKasten,
  'jumping-lunge': () => { const l = wechsel('L'), r = wechsel('R'); return { keys: [l[0], l[1], l[2], r[1], r[0], r[1], r[2], l[1]], time: [[.1, .28], [0, .17], [0, .17], [0, .28], [.1, .28], [0, .17], [0, .17], [0, .28]], via: [0, 1, 1, 1, 0, 1, 1, 1], still: 0, cam: [62, 8], air: true }; },
  'tuck-jump': () => ({ keys: sprung(pose(stand(.13, 8), schwung), absprung(0), ausholen(0, 92), pose({ lean: 12, flex: 26, nod: -8, pos: [0, 1.34, .02], legs: { at: [.12, .92, .16], heel: 18 } }, { arms: { up: [.22, -.45, .8], bend: 48 } }), landung(0), abfedern(0, 96)), ...SPRUNGTAKT, time: [[.25, .5], [.02, .24], [0, .06], [0, .24], [0, .3], [0, .2], [.08, .5]], cam: [58, 8] }),
  'skater-jump': () => ({ keys: [skater(1), skaterFlug(1), skater(-1), skaterFlug(-1)], time: [[.12, .36], [0, .36], [.12, .36], [0, .36]], via: [0, 1, 0, 1], still: 0, cam: [18, 10], air: true }),
  'pogo-jump': () => ({ keys: huepfer(.13, { arms: { in: 'c', up: [.2, -1, .1], bend: 78, hand: 0, grip: 'loose' } }), time: [[0, .12], [0, .16], [0, .16]], via: [1, 1, 1], still: 2, cam: [52, 6], air: true }),
  'jump-rope': () => ({ keys: huepfer(.07, seilArme), time: [[0, .13], [0, .15], [0, .15]], via: [1, 1, 1], still: 2, cam: [34, 6], air: true, props: [cyl([-.09, 0, 0], [.05, 0, 0], .013, { f: 'L' }), cyl([-.09, 0, 0], [.05, 0, 0], .013, { f: 'R' }), seil(.34, 1.0, 126)] }),
};

// ── Beinpresse ──
/** Fuss mit der Ferse auf Punkt p, Sohle um w Grad gekippt (−90 senkrechte Platte, −135 Platte einer 45°-Beinpresse) */
const sohle = (x, [y, z], w, out = 0) => ({ at: [x + .055 * Math.sin(rad(out)) * Math.sign(x || 1), y, z + .055 * Math.cos(rad(out))], out, heel: w });
/** Weltpunkt in Ruhelage eines Knochens, damit ein Gerät am Knochen hängt */
const amKnochen = (p, f, v) => { const fr = frameOf(rig, lage(p), f); return Q.rot(Q.inv(fr.q), V.sub(v, fr.o)); };
/** Platte in Weltkoordinaten der Haltung p (Mitte c, Achsen gedreht um x: w), am Knochen f befestigt */
const platteAn = (p, f, c, h, w = 0) => { const fr = frameOf(rig, lage(p), f), q = Q.mul(Q.inv(fr.q), Q.axis([1, 0, 0], w)), m = amKnochen(p, f, c); /* Drehung in die Winkel von Q.euler (y, x, z) zurückrechnen */ const z = Q.rot(q, [0, 0, 1]), x = Q.rot(q, [1, 0, 0]), y = Q.rot(q, [0, 1, 0]), rx = Math.asin(-z[1]), ry = Math.atan2(z[0], z[2]), rz = Math.atan2(x[1], y[1]); return box(m, h, { f, r: [rx, ry, rz].map(a => a * 180 / Math.PI) }); };
const presse = (o = {}) => {
  const hoch = o.hoch ?? 0, w = .13, out = 6, hy = .4, d = Math.SQRT1_2, H = (s, t) => [hy + d * s + d * t, d * s - d * t], bein = s => sohle(w, H(s, -.2 + hoch), -135, out), eins = o.eins;
  const st = { pos: [0, hy, 0], lean: -52, nod: 14, arms: { at: [.25, .33, .06], el: [.5, .2, -1], hand: { ax: [0, .25, 1] } } }, mit = s => (eins ? { ...st, legL: bein(s), legR: { at: [-.2, 0, .5], out: 10 } } : { ...st, legs: bein(s) });
  const knie = o.knie ?? 72, suche = z => { let a = .25, b = .86; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (miss(mit(m), 'kneeL') < z) a = m; else b = m; } return (a + b) / 2; }, sT = suche(168), sB = suche(knie), oben = mit(sT);
  const mitte = H(sT + .022, -.09), schiene = s => [cyl([s * .33, .1 + .02, .02], [s * .33, .12 + d * 1.35, .02 + d * 1.35], .02, { q: .8 }), cyl([s * .33, 0, .86], [s * .33, .92, .86], .02, { q: .7 })];
  return { keys: [oben, mit(sB)], time: rep(1.4, .15, 1.1, .3), cam: [106, 12], anchored: true, props: [platteAn(oben, 'foot.L', [0, ...mitte], [.27, .02, .27], 45 + 180),
    box([0, hy + .3 * Math.sin(rad(38)) - .15 * Math.cos(rad(38)), -.3 * Math.cos(rad(38)) - .15 * Math.sin(rad(38))], [.17, .03, .42], { r: [38, 0, 0] }), box([0, hy - .15, .1], [.17, .03, .13], { r: [-8, 0, 0] }), box([0, .12, .08], [.05, .12, .05]), ...[-1, 1].flatMap(schiene), ...[-1, 1].map(s => cyl([s * .25, .33, -.03], [s * .25, .33, .15], .014)), cyl([-.33, .12, .02], [.33, .12, .02], .02)] };
};
const hackSquat = () => {
  const g = 34, u = [0, Math.cos(rad(g)), -Math.sin(rad(g))], n = [0, Math.sin(rad(g)), Math.cos(rad(g))], fuss = [.1, .42], hy = [.92, -.1], st = { lean: -g, nod: 12, pos: [0, ...hy], legs: sohle(.15, fuss, -24, 10), arms: { in: 'c', at: [.21, 1.36, .19], el: [.5, -1, .1], hand: 0 } };
  const auf = t => ({ ...st, pos: [0, hy[0] - u[1] * t, hy[1] - u[2] * t] }), suche = z => { let a = -.2, b = .7; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (miss(auf(m), 'knee') > z) a = m; else b = m; } return (a + b) / 2; }, t0 = suche(166), t1 = suche(66), hinten = (t, h) => V.add(V.add([0, ...hy], V.mul(u, t)), V.mul(n, h));
  return { keys: [auf(t0), auf(t1)], time: TAKT, cam: [66, 10], anchored: true, props: [box([0, fuss[0] - .012 + .13 * Math.sin(rad(24)), fuss[1] + .1], [.3, .02, .22], { r: [-24, 0, 0] }), box([0, 1.18, -.15], [.17, .34, .03], { f: 'spine03' }),
    ...[-1, 1].flatMap(s => [box([s * .13, 1.485, -.01], [.045, .03, .1], { f: 'spine01' }), cyl([s * .21, 1.46, -.12], [s * .21, 1.36, .2], .013, { f: 'spine01' }), cyl(V.add(hinten(-.95, -.24), [s * .25, 0, 0]), V.add(hinten(.75, -.24), [s * .25, 0, 0]), .022, { q: .8 }), cyl([s * .25, 0, hinten(.7, -.24)[2]], V.add(hinten(.7, -.24), [s * .25, 0, 0]), .022, { q: .7 }), cyl([s * .25, .03, fuss[1] + .25], [s * .25, .03, hinten(.7, -.24)[2]], .02, { q: .7 })]), cyl([-.25, 1.46, -.17], [.25, 1.46, -.17], .02, { f: 'spine01' })] };
};
const pressen = { 'leg-press': () => presse(), 'high-foot-leg-press': () => presse({ hoch: .17, knie: 78 }), 'single-leg-leg-press': () => presse({ eins: true }), 'hack-squat': hackSquat };

// ── Einbeinige Kniebeugen ── links steht
const STAND = { legL: { at: [.07, 0, 0], out: 5, heel: 0 } }, MITTE = [.07, .035];
const einbein = (rechts, arme, o = {}) => steh(pose({ pos: [.03, .93, 0], want: { kneeL: 170 }, free: ['y'] }, STAND, arme, { legR: rechts }, o), MITTE);
const freiVorne = (v, bend = 6) => ({ in: 'w', thigh: v, bend, toes: -5 });
const pistol = (eq, art) => {
  const fest = art === 'halt', arme = eq === 'kb' ? pose(goblet, { arms: { at: [.045, 1.42, .33] } }) : eq === 'tr' ? { arms: { in: 'w', up: [.12, -.8, .5], bend: 78, hand: 0 } } : fest ? { armR: { at: [-.42, 1.02, .3], el: [-.4, -1, -.3], hand: { ax: [0, 1, 0] } }, armL: { in: 'w', up: [.1, -.35, 1], bend: 12, hand: -80, grip: 'flat' } } : pose(vorgestreckt, { arms: { up: [.1, -.5, 1] } });
  const st = einbein(freiVorne([-.02, -1, .75], 8), arme, eq === 'tr' || fest ? { lean: 2 } : {}), tief = { lean: eq === 'tr' || fest ? 18 : 24, flex: 18, nod: -20, pos: [.04, .4, -.16], legR: { thigh: [.02, .06, 1], bend: 6 }, want: { kneeL: eq === 'tr' || fest ? 52 : 50 }, free: ['y'], ...(eq === 'tr' ? { arms: { up: [.06, .3, 1], bend: 10 } } : fest || eq === 'kb' ? {} : { arms: { up: [.08, .04, 1] } }) };
  return { keys: [st, steh(dazu(st, tief), [.07, eq === 'tr' || fest ? -.06 : .025])], time: rep(1.7, .15, 1.3, .3), cam: [58, 8], anchored: eq === 'tr' || fest, props: eq === 'kb' ? kettlebellTwo('goblet') : eq === 'tr' ? [straps([.1, 2.35, 1.25]), cyl([-.4, 2.35, 1.25], [.4, 2.35, 1.25], .02)] : fest ? [cyl([-.42, 0, .3], [-.42, 1.6, .3], .025), box([-.42, .02, .3], [.14, .02, .2])] : [] };
};
const hinterHalten = q => { const f = ort(q, 'foot.R', [-.198, .055, .12]); return { armR: { in: 'w', at: f, el: [-.6, -.1, -1], pro: -12, hand: { ax: [-1, 0, 0] } } }; };
const einbeinig = {
  'pistol-squat': eq => pistol(eq),
  'assisted-pistol-squat': eq => pistol(eq, eq === 'tr' ? '' : 'halt'),
  'single-leg-box-squat': eq => { const st = einbein(freiVorne([-.02, -1, .4], 10), eq === 'db' ? { arms: rackKH(4) } : pose(vorgestreckt, { arms: { up: [.1, -.5, 1] } }), { lean: 4 }), tief = settle(dazu(st, { lean: 36, flex: 4, nod: -22, pos: [.05, .53, -.33], legR: { thigh: [0, -.12, 1], bend: 14 }, want: { kneeL: 86, 'low:glutes': 42.5 }, free: ['y', 'z'], ...(eq === 'db' ? { arms: rackKH(39) } : { arms: { up: [.08, .04, 1] } }) }));
    // Beim Absitzen liegt der Schwerpunkt kurz hinter dem Fuss, das Gesäss berührt dann bereits die Bank
    return { keys: [st, tief], time: rep(1.5, .4, 1.1, .3), cam: [60, 9], props: [eq === 'db' ? dumbbells() : [], kasten(.44, tief.pos[2] - .06)] }; },
  'shrimp-squat': () => { const basis = pose({ armL: { in: 'w', up: [.1, -.2, 1], bend: 8, hand: -80, grip: 'flat' }, armR: { at: [-.12, .75, -.2], el: [-.6, -.1, -1], pro: -12, hand: { ax: [-1, 0, 0] } } }), st0 = einbein({ in: 'w', thigh: [-.02, -1, -.18], bend: 140, toes: 35 }, basis, { lean: 8 }), st = steh(pose(st0, hinterHalten(st0), { want: { kneeL: 168 }, free: ['y'] }), MITTE);
    const t0 = steh(dazu(st, { lean: 22, flex: 4, nod: -12, pos: [.04, .5, -.2], legR: { thigh: [-.02, -1, -.07], bend: 152 }, armL: { up: [.08, .05, 1] }, want: { 'low:kneeR': 1.5 }, free: ['y'] }), MITTE), t = steh(dazu(st, pose(t0, hinterHalten(t0), { want: { 'low:kneeR': 1.5 }, free: ['y'] })), MITTE);
    return { keys: [st, pose(t, hinterHalten(t))], time: rep(1.7, .15, 1.3, .3), cam: [104, 8] }; },
  'skater-squat': eq => { const last = eq === 'db', arme = { arms: { in: 'w', up: [.12, -1, last ? .12 : .1], bend: 8, hand: last ? 0 : -60, grip: last ? 'grip' : 'flat' } }, st = einbein({ in: 'w', thigh: [-.02, -1, -.05], bend: 55, toes: 25 }, arme, { lean: 5 });
    return { keys: [st, steh(dazu(st, { lean: 42, flex: 5, nod: -26, pos: [.04, .5, -.2], legR: { thigh: [-.02, -.92, -.38], bend: 88, toes: 30 }, arms: { up: [.1, last ? -.12 : 0, 1] }, want: { 'low:kneeR': 4 }, free: ['y'] }), MITTE)], time: rep(1.6, .15, 1.2, .3), cam: [70, 8], props: last ? dumbbells() : [] }; },
};

// ── Wandsitzen ──
const wandsitz = (eq, einzeln) => {
  const arme = eq === 'd1' ? goblet : eq === 'pl' ? { arms: { at: [.17, .66, .1], el: [.8, -.4, -.4], hand: { ax: [0, .35, 1] } } } : { arms: { in: 'w', up: [.2, -1, -.02], bend: 8, hand: 20, grip: 'loose' } };
  const p = settle(pose({ pos: [0, .512, -.36], lean: -2, legs: { at: [.12, 0, 0], out: 5 } }, arme, einzeln ? { legR: { in: 'w', thigh: [-.02, .02, 1], bend: 6, toes: -5, at: undefined } } : {}, { want: { kneeL: 90 }, free: ['z'] }));
  if (einzeln) { delete p.legs; p.legL = { at: [.09, 0, 0], out: 4 }; }
  const hinten = Math.min(...['spine03', 'spine02', 'spine01'].map(b => ort(p, b, [0, b === 'spine03' ? 1.12 : b === 'spine02' ? 1.2 : 1.36, -.115])[2]));
  return { keys: [p], cam: [62, 8], ok: ['balance'], /* die Wand trägt mit */ props: [wall(hinten, 1, .6), eq === 'd1' ? gobletLast('d1') : eq === 'pl' ? cyl([0, .625, .02], [0, .66, .02], .19) : []] };
};
const spanisch = () => { const p = settle({ pos: [0, .53, -.36], lean: 10, nod: -4, legs: { at: [.14, 0, 0], out: 8 }, arms: { in: 'w', up: [.1, .02, 1], bend: 8, hand: -80, grip: 'flat' }, want: { knee: 88, 'y:hip': 53 }, free: ['y', 'z'] }), J = lage(p).J, k = V.add(J.L.knee, [0, -.075, -.055]), z = 1.15;
  return { keys: [p], cam: [58, 8], anchored: true, props: [cyl([0, 0, z], [0, 1.5, z], .035, { q: .7 }), ring([0, k[1], z], [0, 1, 0], .05, .01), ...[0, -.018].flatMap(dy => [...[-1, 1].flatMap(s => [band(['w', s * (k[0] + .06), k[1] + dy, k[2] + .03], ['w', s * .045, k[1] + dy, z])]), band(['w', -k[0] - .06, k[1] + dy, k[2] + .03], ['w', -k[0] + .02, k[1] + dy, k[2]]), band(['w', k[0] + .06, k[1] + dy, k[2] + .03], ['w', k[0] - .02, k[1] + dy, k[2]]), band(['w', -k[0] + .02, k[1] + dy, k[2]], ['w', k[0] - .02, k[1] + dy, k[2]])])] }; };
const waende = { 'wall-sit': eq => wandsitz(eq), 'single-leg-wall-sit': () => wandsitz('bw', true), 'spanish-squat-hold': spanisch };

// ── Beinstrecker ──
const strecker = (eq, einzeln) => {
  const h = .56, sitz = settle({ pos: [0, h + .09, 0], lean: -10, nod: 6, legs: { in: 'w', thigh: [.03, .02, 1], bend: 98, toes: 0 }, arms: { at: [.215, h + .01, .06], el: [.5, .1, -1], hand: { ax: [0, 0, 1] } }, want: { 'low:glutes': h * 100 - 1 }, free: ['y'] });
  const unten = einzeln ? { ...sitz, legs: undefined, legL: { in: 'w', thigh: [.03, .02, 1], bend: 98, toes: 0 }, legR: { in: 'w', thigh: [-.03, .02, 1], bend: 98, toes: 0 } } : sitz; if (einzeln) delete unten.legs;
  const oben = einzeln ? { legL: { bend: 6 } } : { legs: { bend: 6 } }, J = lage(unten).J, kn = J.L.knee, an = J.L.ankle, polster = (b, x0, x1) => { const a = [0, an[1] + .075, an[2] + .085]; return cyl(amKnochen(unten, b, [x0, a[1], a[2]]), amKnochen(unten, b, [x1, a[1], a[2]]), .045, { f: b }); };
  const stuhl = [box([0, h - .035, .1], [.19, .035, .25]), box([0, h + .33, -.178], [.18, .32, .03], { r: [-10, 0, 0] }), box([0, h / 2 - .035, .02], [.04, h / 2 - .035, .12]), box([0, .02, .02], [.2, .02, .26])], griffe = [-1, 1].map(s => cyl([s * .215, h + .01, -.02], [s * .215, h + .01, .14], .014));
  const seil = s => { const f = s > 0 ? 'lowerleg02.L' : 'lowerleg02.R', x = lage(unten).J[s > 0 ? 'L' : 'R'].ankle, p = amKnochen(unten, f, [x[0], x[1] + .06, x[2] - .045]); return [f, ...p]; }, manschette = s => { const f = s > 0 ? 'lowerleg02.L' : 'lowerleg02.R', x = lage(unten).J[s > 0 ? 'L' : 'R'].ankle; return ring(amKnochen(unten, f, [x[0], x[1] + .06, x[2] - .005]), [0, 1, 0], .05, .012, { f }); }, seiten = einzeln ? [1] : [-1, 1];
  const props = eq === 'ma' ? [stuhl, griffe, polster('lowerleg02.L', einzeln ? .02 : -.2, .2), [einzeln ? .2 : .235].flatMap(x => { const f = 'lowerleg01.L', a = amKnochen(unten, f, [x, kn[1], kn[2]]), b = amKnochen(unten, f, [x, an[1] + .075, an[2] + .085]); return [cyl(a, b, .016, { f }), cyl(amKnochen(unten, 'lowerleg02.L', [.12, an[1] + .075, an[2] + .085]), amKnochen(unten, 'lowerleg02.L', [x, an[1] + .075, an[2] + .085]), .016, { f: 'lowerleg02.L' })]; }), cyl([.17, kn[1], kn[2]], [.27, kn[1], kn[2]], .035)]
    : [stuhl, griffe, seiten.map(manschette), seiten.map(s => (eq === 'ca' ? cable([einzeln ? .11 : 0, .14, -.95], seil(s), { tower: s > 0, handle: false }) : band(['w', s * .11, .1, -.24], seil(s))))];
  return { keys: [unten, oben], time: rep(1.3, .15, 1, .5).reverse().map(([a, b], i) => (i ? [.35, 1.3] : [.2, .9])), cam: [64, 10], anchored: true, props };
};
const nordisch = w => ({ lean: -w, nod: w * .28, pos: [0, .39, 0], legs: { thigh: [.12, -1, 0], bend: 90 + w, toes: 78 - w * .1 }, arms: { in: 'c', at: [-.05, 1.29, .15], el: [1, -.8, .1], hand: 0 } });
const beinstrecken = {
  'leg-extension': eq => strecker(eq), 'single-leg-leg-extension': eq => strecker(eq, true),
  // Der Schwerpunkt wandert über die Unterschenkel nach hinten, die Fläche von Knie bis Fuss trägt
  'reverse-nordic-curl': () => { const a = w => pose(nordisch(w), { want: { 'low:shins': 1.2, 'z:knee': 15 }, free: ['y', 'z'] }), arme = { armL: { in: 'c', at: [-.1, 1.27, .15], el: [1, -1, .1], hand: { flat: [-1, .5, 0], palm: [0, 0, -1] } }, armR: { in: 'c', at: [.1, 1.31, .125], el: [-1, -1, .1], hand: { flat: [1, .5, 0], palm: [0, 0, -1] } }, arms: null }, dr = w => ({ armL: { hand: { flat: gedreht([-1, .5, 0], -w), palm: gedreht([0, 0, -1], -w) } }, armR: { hand: { flat: gedreht([1, .5, 0], -w), palm: gedreht([0, 0, -1], -w) } } });
    return { keys: [pose(a(0), arme), pose(a(27), dr(27), { arms: null }), pose(a(52), dr(52), { arms: null }), pose(a(27), dr(27), { arms: null })], time: [[.4, 1], [0, 1], [.2, .75], [0, .75]], via: [0, 1, 0, 1], still: 2, cam: [74, 8], ok: ['balance'], props: [box([0, -.004, -.1], [.26, .012, .4], { q: .5 })] }; },
  'terminal-knee-extension': eq => { const st = { lean: 5, pos: [.02, .9, .02], legL: { at: [.1, 0, .06], out: 3 }, legR: { at: [-.11, 0, -.14], out: 6 }, arms: { in: 'p', at: [.185, 1.0, .02], el: [1, .1, -.6], hand: { flat: [-.4, -.3, 1], palm: [-1, 0, .1] } } }, a = settle({ ...st, want: { kneeL: 138, comx: 1 }, free: ['y', 'x'] }), b = settle({ ...st, lean: 1, pos: [.03, .93, .02], want: { kneeL: 174, comx: 1 }, free: ['y', 'x'] }), k = lage(a).J.L.knee, f = 'lowerleg01.L', p = s => [f, ...amKnochen(a, f, [k[0] + s * .055, k[1] - .05, k[2] - .03])], z = 1.15, y = k[1] - .04;
    return { keys: [a, { ...b }], time: [[.25, .7], [.6, .9]], cam: [66, 8], anchored: true, props: [eq === 'ca' ? cable([.1, y, z], [f, ...amKnochen(a, f, [k[0], k[1] - .05, k[2] + .13])], { handle: false }) : [cyl([.1, 0, z], [.1, 1.4, z], .03, { q: .7 }), ring([.1, y, z], [0, 1, 0], .045, .01)], [-1, 1].map(s => band(p(s), eq === 'ca' ? [f, ...amKnochen(a, f, [k[0], k[1] - .05, k[2] + .13])] : ['w', .1 + s * .04, y, z])), ring(amKnochen(a, f, [k[0], k[1] - .05, k[2] - .005]), [0, 1, .25], .068, .009, { f, arc: [90, 270] })] }; },
};

// ── Step-ups ── linker Fuss steht auf der Erhöhung
const stufenLast = eq => (eq === 'bb' ? [armeHinten, barbell({ f: 'spine01', at: HOCH })] : eq === 'kb' ? [goblet, kettlebellTwo('goblet')] : eq === 'db' ? [nebenKoerper, dumbbells()] : [amBein, []]);
const stufe = (eq, o = {}) => {
  const h = o.h ?? .42, z = o.z ?? .46, [arm, last] = stufenLast(eq), schwing = eq === 'bw' ? [{ arms: { bend: 45 }, armL: { up: [.15, -1, -.45] }, armR: { up: [-.15, -1, .45] } }, { arms: { bend: 45 }, armL: { up: [.15, -1, o.knie ? .75 : .15] }, armR: { up: [-.15, -1, o.knie ? -.55 : .1] } }] : [{}, {}], knieR = [0, .1, 1];
  const unten = settle(pose({ lean: o.lean ?? 20, flex: 3, nod: -10, pos: [0, .87, o.pz ?? .1], legL: { at: [.11, h, z], out: 6, heel: 0 }, legR: { at: [-.12, 0, -.06], out: 5, heel: 12, knee: knieR }, want: { kneeR: 164 }, free: ['y'] }, arm, schwing[0]));
  const halb = pose({ lean: (o.lean ?? 20) + 6, pos: [.05, h + .66, z - .13], legR: { at: [-.12, h + .1, z - .44], heel: 48 } }), oben = o.knie ? { lean: 1, flex: 0, nod: 0, pos: [.06, h + .92, z + .02], legR: { at: [-.11, h + .44, z + .27], heel: 5, out: 0 }, want: { kneeL: 171 }, free: ['y'] } : { lean: 2, flex: 0, nod: 0, pos: [.0, h + .93, z + .01], legR: { at: [-.11, h, z], heel: 0 } };
  return { keys: [unten, halb, pose(oben, schwing[1]), pose(halb, { legR: { at: [-.12, h + .1, z - .44], heel: 36 } })], time: [[.25, .55], [0, .55], [.3, .65], [0, .7]], via: [0, 1, 0, 1], still: o.still ?? 0, cam: o.cam || [58, 10], props: [step(h, z + .03, .21, .3).map(b => ({ ...b, q: .7 })), last] };
};
/** Seitlich neben der Erhöhung: linker Fuss oben, rechter tippt den Boden an */
const seitlich = (eq, h = .32) => { const last = stufenLast(eq)[1], arme = eq === 'bw' ? pose(vorgestreckt, { arms: { up: [.12, -.95, .3] } }) : { arms: { in: 'w', up: [.26, -1, .02], bend: 6, hand: 0 } };
  const unten = steh(pose({ lean: 26, flex: 4, nod: -14, pos: [.02, .85, -.05], legL: { at: [.17, h, 0], out: 6, heel: 0 }, legR: { at: [-.13, 0, -.02], out: 6, heel: 0 }, want: { kneeR: 160 }, free: ['y'] }, arme, eq === 'bw' ? { arms: { up: [.1, -.25, 1] } } : {}), [null, .03]);
  return { keys: [unten, steh(dazu(unten, pose({ lean: 3, flex: 0, nod: 0, pos: [.12, h + .93, 0], legR: { at: [-.06, h + .04, -.02], heel: 0 }, want: { kneeL: 171 }, free: ['y'] }, arme)), [.13, .035])], time: [[.25, 1], [.25, 1.3]], still: 0, cam: [32, 9], props: [step(h, .04, .2, .24).map(b => ({ ...b, c: [.27, h / 2, .04], q: .7 })), last] }; };
const abwaerts = eq => { const h = .32, last = eq === 'db' ? dumbbells() : [], arme = eq === 'db' ? { arms: { in: 'w', up: [.24, -1, -.04], bend: 6, hand: 0 } } : pose(vorgestreckt, { arms: { up: [.12, -.95, .25] } });
  const st = steh(pose({ lean: 3, pos: [.05, h + .93, 0], legL: { at: [.08, h, 0], out: 4, heel: 0 }, legR: { at: [-.1, h + .06, .2], out: 3, heel: -4 }, want: { kneeL: 170 }, free: ['y'] }, arme), [.07, .04]), t = steh(dazu(st, pose({ lean: 26, flex: 4, nod: -14, pos: [.04, h + .6, -.1], legR: { at: [-.1, .01, .34], heel: -22 }, want: { kneeR: 162 }, free: ['y'] }, eq === 'bw' ? { arms: { up: [.1, -.15, 1] } } : {})), [.06, .05]);
  return { keys: [st, t], time: rep(1.7, .15, 1.1, .3), cam: [60, 9], props: [step(h, -.03, .19, .28).map(b => ({ ...b, q: .7 })), last] }; };
const peterson = () => { const h = .14, haende = { arms: { in: 'p', at: [.185, 1.0, .02], el: [1, .1, -.6], hand: { flat: [-.4, -.3, 1], palm: [-1, 0, .1] } } };
  const unten = steh(pose({ lean: 6, pos: [.02, .87, .06], legL: { at: [.12, h, -.12], out: 0, heel: 46 }, legR: { at: [-.12, 0, .04], out: 4, heel: 0 }, want: { kneeR: 168 }, free: ['y'] }, haende), [null, .06]);
  return { keys: [unten, steh(dazu(unten, { lean: 2, pos: [.09, h + .93, -.08], legL: { heel: 0 }, legR: { at: [-.1, h + .015, .0], heel: 0 }, want: { kneeL: 172 }, free: ['y'] }), [.1, -.08])], time: [[.25, .9], [.3, 1.3]], still: 0, cam: [68, 8], props: [step(h, -.06, .2, .2).map(b => ({ ...b, c: [.2, h / 2, -.06] }))] }; };
const stufen = {
  'step-up': eq => stufe(eq), 'high-step-up': eq => stufe(eq, { h: .6, z: .44, lean: 26, pz: .06 }), 'step-up-to-knee-drive': eq => stufe(eq, { knie: true, still: 2 }),
  'lateral-step-up': eq => seitlich(eq), 'step-down': abwaerts, 'peterson-step-up': peterson,
};
export default { ...rueckenlast, ...frontlast, ...breit, ...ohneGewicht, ...spruenge, ...pressen, ...einbeinig, ...waende, ...beinstrecken, ...stufen };
