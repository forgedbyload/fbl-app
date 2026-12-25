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
const unterLast = (knie, lean, o = {}) => pose(hocke(knie, lean, { want: { com: -4, 'z:grip': FUSS }, free: ['y', 'z', 'lean'] }), o);
/** Werte zweier gelöster Haltungen mischen, t von 0 bis 1 */
const zwischen = (a, b, t) => (typeof a === 'number' && typeof b === 'number' ? a + (b - a) * t : Array.isArray(a) && Array.isArray(b) ? a.map((x, i) => zwischen(x, b[i], t)) : a && b && typeof a === 'object' && typeof b === 'object' ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, k in a && k in b ? zwischen(a[k], b[k], t) : a[k] ?? b[k]])) : a ?? b);
/** Halbe Höhe als Zwischenhaltung: Beim Ablassen weicht die Hüfte früh zurück, beim Aufstehen steigt sie der Brust etwas voraus. Last ('z:grip') oder Schwerpunkt bleiben über dem Fuss. */
const fluss = (spec, was = 'com') => {
  const [st, tief] = spec.keys, [[ruhe, ab], [halt, auf]] = spec.time, a = settle(st), b = settle(dazu(st, tief)), m = (miss(a, was) + miss(b, was)) / 2;
  const halb = n => settle({ ...zwischen(a, b, .5), lean: (a.lean || 0) + (b.lean - (a.lean || 0)) * n, want: { [was]: m }, free: ['z'] });
  return { ...spec, keys: [st, halb(.62), tief, halb(.74)], time: [[ruhe, ab / 2], [0, ab / 2], [halt, auf / 2], [0, auf / 2]], via: [0, 1, 0, 1], still: 2 };
};
const obenLast = { lean: 3, nod: -2, want: { 'z:grip': FUSS, knee: 170 }, free: ['z', 'y'] }; // Stange steht über der Fussmitte

// Lage der Stange im Brustkorb
const HOCH = [0, 1.47, -.075], TIEF = [0, 1.415, -.115], VORNE = [0, 1.435, .118];
const armeHinten = { arms: { in: 'c', at: [.36, 1.47, -.07], el: [.2, -1, -.35], hand: 'over' } };
const armeTief = { arms: { in: 'c', at: [.42, 1.415, -.11], el: [.2, -1, -.55], hand: 'over' } };
/** Stange liegt auf den vorderen Schultern, Oberarme fast waagrecht nach vorne, Handflächen oben, die Finger halten nur mit */
const armeFront = { arms: { in: 'c', up: [-.2, -.26, 1], bend: 144, el: [-1.14, -1, .15], hand: -39, wrist: 78, grip: 'loose', shrug: 5, pro: 16 } };
const goblet = { arms: { in: 'c', at: [.045, 1.37, .21], el: [.12, -1, .5], hand: { ax: [0, 1, 0] } } };
const vorgestreckt = { arms: { in: 'w', up: [.12, .02, 1], bend: 8, hand: -80, grip: 'flat' } }, haengend = { arms: { in: 'w', up: [.12, -1, .02], bend: 6 } };
const amBein = { arms: { in: 'w', up: [.16, -1, .05], bend: 14, grip: 'loose' } };
const gobletLast = eq => (eq === 'kb' ? kettlebellTwo('goblet') : oneDumbbell('y', [0, -.075, 0]));
const TAKT = rep(1.4, .15, 1, .3), KAM = [50, 10];
/** Keil unter den Fersen: Trittfläche mit Neigung w, Ballen am Boden */
const keil = (w, b = .3) => { const l = .115, s = Math.sin(rad(w)), c = Math.cos(rad(w)); return [box([0, l * s - .012 * c, .125 - l * c - .012 * s], [b, .012, l * .95], { r: [w, 0, 0] }), box([0, .02, -.085], [b, .02, .012])]; };

// ── Kniebeugen mit Last hinten ──
const rueck = (o = {}) => { const st = pose(stand(.17, o.out ?? 16), o.arme || armeHinten, obenLast, o.oben); return fluss({ keys: [st, unterLast(o.knie ?? 48, o.lean ?? 34, o.unten)], time: o.time || TAKT, cam: o.cam || KAM, props: [o.gewicht || barbell({ f: 'spine01', at: HOCH }), o.props || []] }, o.nach || 'z:grip'); };
const kasten = (h, z, w = .24) => [box([0, h - .03, z], [w, .03, .19]), ...[-1, 1].flatMap(s => [-1, 1].map(k => box([s * (w - .03), h / 2 - .03, z + k * .15], [.018, h / 2 - .03, .018])))];
const nebenKoerper = { arms: { in: 'w', up: [.2, -1, .02], bend: 6, hand: 0 } };
const boxSquat = (st, props, lean = 38, com = -11) => { const tief = pose(hocke(80, lean), { pos: [0, .53, -.33], want: { knee: null, com, 'low:glutes': 42.5 }, free: ['y', 'z'] }), z = settle(dazu(st, tief)).pos[2]; return fluss({ keys: [st, tief], time: rep(1.6, .7, 1, .3), cam: [62, 10], props: [props, kasten(.44, z - .05)] }); };
const sicherheitsbuegel = [barbell({ f: 'spine01', at: HOCH }), ...[-1, 1].flatMap(s => [cyl([s * .115, 1.475, -.07], [s * .115, 1.475, .07], .028, { f: 'spine01' }), cyl([s * .115, 1.475, .07], [s * .115, 1.4, .235], .014, { f: 'spine01' })])];
const griffSSB = { arms: { in: 'c', at: [.115, 1.415, .205], el: [.3, -1, .1], hand: 0 } };

const rueckenlast = {
  'back-squat': eq => rueck(eq === 'sm' ? { gewicht: smith(.035, { f: 'spine01', at: HOCH }) } : {}),
  'low-bar-squat': () => rueck({ arme: armeTief, lean: 46, knie: 56, gewicht: barbell({ f: 'spine01', at: TIEF }), cam: [66, 10] }),
  'paused-back-squat': () => rueck({ time: rep(1.4, 2, 1, .3) }),
  'box-squat': eq => boxSquat(pose(stand(.21, 20), eq === 'bb' ? armeHinten : { arms: { in: 'w', up: [.3, -1, -.12], bend: 6, hand: 0 } }, eq === 'bb' ? obenLast : {}), eq === 'bb' ? barbell({ f: 'spine01', at: HOCH }) : dumbbells()),
  'pin-squat': () => { const st = pose(stand(.17, 16), armeHinten, obenLast), tief = dazu(st, unterLast(52, 34)), y = miss(tief, 'y:grip') / 100 - .036;
    return { ...rueck({ knie: 52, time: rep(1.4, .8, .9, .3) }), props: [barbell({ f: 'spine01', at: HOCH }), [-1, 1].flatMap(s => [cyl([s * .56, y, -.32], [s * .56, y, .38], .022), cyl([s * .56, 0, .38], [s * .56, 1.75, .38], .025, { q: .4 }), cyl([s * .56, 0, -.32], [s * .56, 1.75, -.32], .025, { q: .6 })])] }; },
  'heel-elevated-squat': eq => { const st = pose(stand(.12, 8), { legs: { heel: 16 } }), arme = eq === 'bb' ? armeHinten : eq === 'db' ? nebenKoerper : eq === 'kb' ? goblet : vorgestreckt;
    return fluss({ keys: [pose(st, arme, eq === 'bb' ? obenLast : { want: { com: 0, knee: 170 }, free: ['y', 'z'] }), eq === 'bb' ? unterLast(44, 22) : hocke(43, eq === 'db' ? 24 : 16)], time: TAKT, cam: [62, 8], props: [keil(16), eq === 'bb' ? barbell({ f: 'spine01', at: HOCH }) : eq === 'db' ? dumbbells() : eq === 'kb' ? gobletLast('kb') : []] }, eq === 'bb' ? 'z:grip' : 'com'); },
  'safety-bar-squat': () => rueck({ arme: griffSSB, gewicht: sicherheitsbuegel, nach: 'com', lean: 28, oben: { want: { 'z:grip': null, com: -1 }, free: ['y', 'z'] }, unten: { want: { 'z:grip': null }, free: ['y', 'z'] }, cam: [44, 12] }),
  'tempo-squat': eq => (eq === 'bb' ? rueck({ time: rep(3.5, .3, 1, .3) }) : gobletSquat('kb', { time: rep(3.5, .3, 1, .3) })),
  'dumbbell-squat': () => fluss({ keys: [pose(stand(.15, 14), nebenKoerper), hocke(52, 34)], time: TAKT, cam: KAM, props: [dumbbells()] }),
  'machine-squat': () => maschinenKniebeuge(),
  'belt-squat': () => guertel(),
};
// Kniebeugenmaschine: Rückenpolster und Schulterpolster an einem Hebel, dessen Drehpunkt hinten oben liegt; Fussplatte leicht ansteigend
const maschinenKniebeuge = () => {
  const st = { pos: [0, .95, -.12], lean: -10, legs: { at: [.16, .06, .2], out: 12, heel: -10 }, arms: { in: 'c', at: [.2, 1.33, .2], el: [.5, -1, .1], hand: 0 }, want: { knee: 168 }, free: ['y'] };
  return { keys: [st, { pos: [0, .5, -.13], lean: 6, nod: -6, want: { knee: 64 }, free: ['y'] }], time: TAKT, cam: [58, 10], anchored: true,
    props: [box([0, .028, .2], [.34, .02, .24], { r: [-10, 0, 0] }), box([0, 1.16, -.155], [.16, .3, .03], { f: 'spine03' }), ...[-1, 1].flatMap(s => [box([s * .13, 1.485, -.01], [.045, .03, .1], { f: 'spine01' }), cyl([s * .2, 1.44, -.13], [s * .2, 1.33, .2], .013, { f: 'spine01' })]), cyl([-.2, 1.44, -.14], [.2, 1.44, -.14], .02, { f: 'spine01' }),
      [-1, 1].map(s => band(['spine01', s * .2, 1.44, -.14], ['w', s * .2, .92, -1.2])), cyl([-.24, .92, -1.2], [.24, .92, -1.2], .03), [-1, 1].map(s => box([s * .2, .45, -1.2], [.03, .45, .03])), [-1, 1].map(s => box([s * .2, .02, -.55], [.03, .02, .68]))] };
};
// Belt Squat: Last hängt am Gürtel zwischen den Beinen an einem Seil durch die Standfläche, Hände führen am Bügel
const guertel = () => {
  const st = pose(stand(.2, 18), { pos: [0, 1.03, .02], legs: { at: [.2, .1, 0] }, arms: { at: [.24, 1.04, .46], el: [.3, -1, -.3], hand: 'over' }, want: { knee: 170, com: 0 }, free: ['y', 'z'] });
  return fluss({ keys: [st, hocke(56, 22, { pos: [0, .55, -.2], want: { com: -4 } })], time: TAKT, cam: [52, 10], anchored: true,
    props: [[-1, 1].map(s => box([s * .24, .05, .04], [.13, .05, .3])), cyl([-.32, 1.04, .46], [.32, 1.04, .46], .016), [-1, 1].map(s => cyl([s * .32, 0, .46], [s * .32, 1.04, .46], .02, { q: .7 })), box([0, .985, -.01], [.172, .022, .128], { f: 'root' }), band(['root', 0, .97, .12], ['w', 0, .05, .06])] });
};

// ── Kniebeugen mit Last vorne ──
const goblets = (eq, o = {}) => ({ keys: [pose(stand(.17, 20), goblet, { want: { com: -2, knee: 170 }, free: ['y', 'z'] }, o.oben), hocke(o.knie ?? 45, o.lean ?? 20, { want: { com: -3 } })], time: o.time || TAKT, cam: o.cam || KAM, props: [gobletLast(eq), o.props || []] }), gobletSquat = (eq, o) => fluss(goblets(eq, o));
const rackKH = g => ({ in: 'c', at: [.225, 1.49, .165], el: [.2, -1, 1.2], hand: { ax: gedreht([0, .1, -1], g) } }), rackKB = { in: 'c', at: [.105, 1.42, .2], el: [.2, -1, .7], hand: 0 };
const frontSquat = eq => {
  if (eq === 'kb') return gobletSquat('kb');
  const st = pose(stand(.17, 18), eq === 'db' ? { arms: rackKH(0) } : eq === 'k2' ? { arms: rackKB } : armeFront), last = eq === 'bb' || eq === 'sm';
  return fluss({ keys: [pose(st, last ? pose(obenLast, { lean: 0, want: { 'z:grip': 7 } }) : { want: { com: -2, knee: 170 }, free: ['y', 'z'] }), last ? unterLast(45, 18, { want: { com: -6, 'z:grip': 7 } }) : hocke(46, 18, { want: { com: -3 }, ...(eq === 'db' ? { arms: rackKH(21) } : {}) })], time: TAKT, cam: KAM,
    props: eq === 'db' ? dumbbells() : eq === 'k2' ? kbRack('L', 'R') : eq === 'sm' ? smith(.07, { f: 'spine01', at: VORNE }) : barbell({ f: 'spine01', at: VORNE }) }, last ? 'z:grip' : 'com');
};
const frontlast = {
  'front-squat': frontSquat,
  'goblet-squat': eq => gobletSquat(eq),
  'paused-goblet-squat': eq => gobletSquat(eq, { time: rep(1.3, 2.5, 1, .3) }),
  'heel-elevated-goblet-squat': eq => gobletSquat(eq, { oben: { legs: { at: [.12, 0, 0], out: 8, heel: 16 } }, knie: 42, lean: 12, props: keil(16), cam: [62, 8] }),
  'goblet-box-squat': eq => boxSquat(pose(stand(.19, 18), goblet, { want: { com: -2, knee: 170 }, free: ['y', 'z'] }), gobletLast(eq), 26),
  '1-5-rep-goblet-squat': eq => { const g = gobletSquat(eq), [oben, ab, tief, auf] = g.keys; return { ...g, keys: [oben, ab, tief, hocke(104, 18, { pos: [0, .7, -.12], want: { com: -3 } }), tief, auf], time: [[.3, .65], [0, .65], [.1, .65], [.1, .7], [.1, .5], [0, .5]], via: [0, 1, 0, 0, 0, 1] }; },
  'zercher-squat': () => fluss({ keys: [pose(stand(.18, 18), { arms: { in: 'c', up: [.12, -.86, .5], bend: 112, hand: 60, grip: 'fist' }, want: { com: -3, knee: 170 }, free: ['y', 'z'] }), hocke(50, 26, { want: { com: -4 } })], time: TAKT, cam: KAM, props: [barbell({ f: 'spine01', at: [0, 1.17, .185] })] }),
  'landmine-squat': () => fluss({ keys: [pose(stand(.17, 18), { lean: 6, arms: { in: 'c', at: [.045, 1.3, .24], el: [.4, -1, .1], hand: { ax: [0, .6, -.8] } }, want: { com: 5, knee: 170 }, free: ['y', 'z'] }), hocke(50, 22, { want: { com: -8 }, arms: { at: [.045, 1.32, .2] } })], time: TAKT, cam: [62, 10], anchored: true, props: [landmine([0, .04, 1.75]), plate('mid', [0, -.55, 1], .17, [0, -.12, .22])] }),
  'single-arm-racked-squat': eq => fluss({ keys: [pose(stand(.17, 18), { armL: eq === 'kb' ? rackKB : rackKH(0), armR: { up: [-.9, -.12, .35], bend: 10, hand: -60, grip: 'fist' }, want: { com: -1, knee: 170 }, free: ['y', 'z'] }), hocke(47, 20, { want: { com: -2 }, ...(eq === 'kb' ? {} : { armL: rackKH(23) }) })], time: TAKT, cam: [38, 10], props: eq === 'kb' ? kbRack('L') : dumbbells('L') }),
  'overhead-squat': eq => { const w = eq === 'bb' ? .5 : .14, h = eq === 'bb' ? 'over' : -90; return fluss({ keys: [pose(stand(.18, 20), { arms: { in: 'w', up: [w, 1, 0], bend: 4, hand: h, shrug: 14 }, want: { 'z:grip': FUSS, com: 0, knee: 170 }, free: ['y', 'z', 'arms.up.2'] }), hocke(47, 26, { flex: -3, nod: -18, want: { 'z:grip': FUSS }, free: ['y', 'z', 'arms.up.2'] })], time: TAKT, cam: KAM, props: eq === 'bb' ? barbell() : eq === 'db' ? dumbbells() : kbRack('L', 'R') }); },
};

// ── Sumo ──
const sumoHaltung = (eq, o = {}) => {
  const w = .36, out = 42, arme = eq === 'bb' || eq === 'sm' ? armeHinten : eq === 'bw' ? { arms: { in: 'c', at: [.03, 1.27, .23], el: [1, -.5, .1], hand: { flat: [-.1, .9, .3], palm: [-1, 0, 0] } } } : { arms: { in: 'w', up: [eq === 'kb' ? -.2 : -.12, -1, .12], bend: 4, hand: eq === 'kb' ? 'over' : { ax: [0, 0, 1] } } };
  const last = eq === 'bb' || eq === 'sm', hoch = o.hoch || 0;
  return { keys: [pose(stand(w, out), { pos: [0, .87 + hoch, 0], legs: { at: [w, hoch, 0] } }, arme, last ? obenLast : { want: { knee: 170, com: 0 }, free: ['y', 'z'] }), pose(last ? unterLast(o.knie ?? 62, 18) : hocke(o.knie ?? 62, 12, { want: { com: -1 } }), { pos: [0, .5 + hoch, -.1] })], time: TAKT, cam: [28, 10],
    props: [eq === 'bb' ? barbell({ f: 'spine01', at: HOCH }) : eq === 'sm' ? smith(.035, { f: 'spine01', at: HOCH }) : eq === 'bw' ? [] : eq === 'kb' ? kettlebellTwo('hang') : oneDumbbell('y', [0, -.075, 0]), hoch ? [-1, 1].map(s => box([s * (w + .04), hoch / 2, .04], [.13, hoch / 2, .2])) : []] };
};
const sumo = (eq, o) => fluss(sumoHaltung(eq, o), eq === 'bb' || eq === 'sm' ? 'z:grip' : 'com');
const breit = {
  'sumo-squat': eq => sumo(eq),
  'sumo-squat-pulse': eq => { const g = sumoHaltung(eq); return { ...g, keys: [settle(dazu(g.keys[0], g.keys[1])), pose(g.keys[1], { want: { knee: 86 } })], time: [[.05, .45], [.05, .45]], still: 0 }; },
  'deficit-sumo-squat': eq => sumo(eq, { hoch: .2, knie: 52 }),
};

// ── Ohne Gewicht ──
/** Einbeiniger Stand: verschiebt das Becken, bis der Schwerpunkt über [x, z] liegt; want (z. B. kneeL) wird dabei über die Hüfthöhe gehalten */
const steh = (p, [x, z], runden = 14) => { let q = settle(p); for (let i = 0; i < runden; i++) { const c = com(lage(q)); q = settle({ ...q, pos: [q.pos[0] + (x === null ? 0 : (x - c[0]) * 1.2), q.pos[1], q.pos[2] + (z - c[2]) * 1.2], want: p.want, free: p.free }); } return q; };
const kopfHaende = g => ({ arms: { in: 'h', at: [.055, 1.63, -.075], el: [1, .15, -.1], hand: { flat: gedreht([-1, .35, 0], g), palm: gedreht([0, 0, 1], g) }, grip: 'loose' } });
const ohneGewicht = {
  'bodyweight-squat': () => fluss({ keys: [pose(stand(.16, 18), amBein, { arms: { grip: 'flat' } }), hocke(48, 28, pose(vorgestreckt, { want: { com: -1 } }))], time: rep(1.2, .15, .9, .3), cam: KAM }),
  'banded-squat': () => fluss({ keys: [pose(stand(.17, 14), { arms: { in: 'c', at: [.19, 1.35, .2], el: [.2, -1, .5], hand: -50, grip: 'fist' } }), hocke(50, 26)], time: TAKT, cam: [40, 10], props: [[-1, 1].flatMap(s => [band(['w', s * .17, .01, .05], [s > 0 ? 'L' : 'R', 0, 0, 0]), band([s > 0 ? 'L' : 'R', 0, 0, 0], ['spine01', s * .13, 1.475, .0]), band(['spine01', s * .13, 1.475, 0], ['spine01', 0, 1.45, -.1])]), band(['w', -.17, .01, .05], ['w', .17, .01, .05])] }),
  // Arme nach hinten ziehen, beim Absenken hinter dem Körper zum Boden führen, unten nach vorne durchschwingen und mit dem Schwung aufstehen
  'hindu-squat': () => { const unten = { lean: 22, flex: 8, nod: -14, pos: [0, .42, -.1], legs: { heel: 50 }, arms: { up: [.16, -1, -.42], bend: 6 }, want: { knee: 44, com: 8 }, free: ['y', 'z'] };
    return { keys: [pose(stand(.11, 6), vorgestreckt, { arms: { up: [.1, -.08, 1] } }), { lean: 4, pos: [0, .9, -.02], arms: { up: [.22, -.9, -.6], bend: 100 }, want: { knee: 160, com: 0 }, free: ['y', 'z'] }, { lean: 24, flex: 5, nod: -14, pos: [0, .7, -.12], legs: { heel: 14 }, arms: { up: [.2, -.85, -.65], bend: 30 }, want: { knee: 92, com: 2 }, free: ['y', 'z'] }, unten, pose(unten, { lean: 20, arms: { up: [.13, -1, .3], bend: 8 }, want: { knee: 48 } }), { lean: 22, flex: 4, nod: -12, pos: [0, .72, -.1], legs: { heel: 16 }, arms: { up: [.1, -.5, 1], bend: 8 }, want: { knee: 104, com: 3 }, free: ['y', 'z'] }],
      time: [[.1, .4], [0, .4], [0, .4], [0, .28], [0, .32], [0, .42]], via: [0, 1, 1, 1, 1, 1], still: 3, cam: [66, 8] }; },
  'suspension-squat': () => fluss({ keys: [pose(stand(.16, 16), { arms: { in: 'w', up: [.12, -.9, .3], bend: 86, hand: 0 }, want: { knee: 170, com: -5 }, free: ['y', 'z'] }), hocke(48, 24, { arms: { up: [.06, .62, 1], bend: 8 }, want: { com: -6 } })], time: TAKT, cam: [62, 8], anchored: true, props: [straps([.1, 2.35, 1.25]), cyl([-.4, 2.35, 1.25], [.4, 2.35, 1.25], .02)] }),
  'prisoner-squat': () => fluss({ keys: [pose(stand(.17, 18), kopfHaende(0)), hocke(49, 28, kopfHaende(14))], time: TAKT, cam: [44, 10] }),
  'sissy-squat': () => ({ keys: [pose(stand(.1, 5), { legs: { heel: 20 }, armL: { at: [.46, 1.02, .12], el: [.3, -.5, -1], hand: { ax: [0, 1, 0] } }, armR: { at: [.08, 1.3, .14], in: 'c', el: [-1, -.7, 0], hand: { flat: [1, .35, 0], palm: [0, 0, -1] } }, want: { knee: 170, com: 6 }, free: ['y', 'z'] }),
    { lean: -48, nod: 14, pos: [0, .52, -.05], legs: { heel: 50 }, armR: { hand: { flat: gedreht([1, .35, 0], -45), palm: gedreht([0, 0, -1], -45) } }, want: { knee: 66, hip: 166, com: 6 }, free: ['y', 'z', 'lean'] }], time: rep(1.6, .2, 1.2, .3), cam: [-62, 8], anchored: true, props: [cyl([.46, 0, .12], [.46, 1.7, .12], .025), box([.46, .02, .12], [.14, .02, .2])] }),
  'wall-ball': () => { const halten = { arms: { in: 'c', at: [.13, 1.3, .27], el: [.5, -1, 0], hand: { flat: [-.15, .9, .35], palm: [-1, 0, .1] } } };
    const g = 9.81, y0 = 2.04, h = 2.46, y1 = 1.63, v = Math.sqrt(2 * g * (h - y0)), T = v / g + Math.sqrt(2 * (h - y1) / g), bahn = Array.from({ length: 11 }, (_, i) => { const u = i / 10, t = u * T, wand = v / g / T; return [2 + u * .999, 0, y0 + v * t - g / 2 * t * t, u < wand ? .34 + .15 * u / wand : .49 - .17 * (u - wand) / (1 - wand)]; }); // Wurfparabel bis zur Wand und zurück
    return { keys: [hocke(48, 22, pose(stand(.18, 20), halten, { lean: 22, pos: [0, .5, -.2], want: { com: -4 } })), { lean: 6, flex: 0, nod: -22, pos: [0, .95, 0], legs: { heel: 12 }, arms: { at: [.13, 1.36, .27] }, want: { knee: 156, com: 2 }, free: ['y', 'z'] },
      { lean: 4, flex: -4, nod: -28, pos: [0, 1, .06], legs: { heel: 38 }, arms: { at: [.13, 1.95, .2], el: [.7, -.2, .5], hand: { flat: [-.1, .85, .5], palm: [-1, 0, 0] } }, want: { knee: 170, com: 7 }, free: ['y', 'z'] }, { lean: 4, flex: 0, nod: -22, pos: [0, .95, 0], legs: { heel: 8 }, arms: { at: [.13, 1.62, .27], el: [.6, -.7, .2] }, want: { knee: 156, com: 1 }, free: ['y', 'z'] }],
      time: [[.1, .5], [0, .22], [.3, T - .3], [0, .85]], via: [0, 1, 0, 1], still: 2, cam: [128, 8], props: [ball([0, .03, .01], .125, { f: 'mid', on: [3, 2] }), ball([0, 0, 0], .125, { f: 'w', on: [2, 3], path: bahn }), wall(.62, 1.35, .7), ring([0, 2.45, .615], [0, 0, 1], .16, .01, { q: .8 })] }; },
};

// ── Sprünge ──
// Ausholen, Hüfte und Knie strecken, Fussballen zuletzt vom Boden, freier Fall, Landung auf dem Ballen, erst danach der tiefste Punkt. Die Dauer der Phasen folgt aus der Flugzeit.
const G = 9.81, FREI = ['y', 'z'], locker = { hand: 0, grip: 'loose' };
const schwung = { arms: { in: 'w', up: [.16, -1, .05], bend: 14, ...locker } }, zurueck = { arms: { up: [.2, -.8, -.75], bend: 12 } }, unten = { arms: { up: [.16, -1, .12], bend: 22 } }, vor = { arms: { up: [.12, .12, 1], bend: 28 } }, hochA = { arms: { up: [.16, .8, .7], bend: 24 } }, sanft = { arms: { up: [.22, -.6, .8], bend: 38 } };
const tiefH = (z = 0, knie = 88, o = {}) => pose({ lean: 40, flex: 6, nod: -24, pos: [0, .62, z - .15], want: { knee: knie, com: 0 }, free: FREI }, zurueck, o);
/** Mitten im Abstossen: Die Hüfte ist schon weit gestreckt, die Knie folgen, die Fersen lösen sich */
const druckH = (z = 0, o = {}) => pose({ lean: 19, flex: 1, nod: -14, pos: [0, .84, z - .03], legs: { heel: 8 }, want: { knee: 130, com: 4 }, free: FREI }, unten, o);
const absprung = (z = 0, o = {}) => pose({ lean: 4, flex: -4, nod: -8, pos: [0, 1, z + .07], legs: { heel: 52 }, want: { knee: 170, com: 9 }, free: FREI }, vor, o);
const landung = (z = 0, o = {}) => pose({ lean: 14, flex: 1, nod: -10, pos: [0, .95, z], legs: { heel: 26 }, want: { knee: 152, com: 5 }, free: FREI }, vor, o);
const abfedern = (z = 0, knie = 96, o = {}) => pose({ lean: 36, flex: 5, nod: -22, pos: [0, .65, z - .15], want: { knee: knie, com: 0 }, free: FREI }, sanft, o);
/** Fusshöhen einer Haltung ändern: f(Höhe) */
const fussHoehe = (q, f) => { const r = { ...q }; for (const k of ['legs', 'legL', 'legR']) if (r[k]?.at) r[k] = { ...r[k], at: [r[k].at[0], f(r[k].at[1], k), r[k].at[2]] }; return r; };
/** Flug von Haltung a nach b in D Sekunden. mitten: [Anteil der Flugzeit, Änderung, Füsse so viel näher am Becken]. Becken im freien Fall, die Füsse wandern mit. */
const flug = (a, b, D, mitten) => {
  const v = (b.pos[1] - a.pos[1]) / D + G * D / 2, sinkt = G * D - v, l = [[0], ...mitten, [1]];
  const keys = mitten.map(([u, o = {}, ran = 0]) => { const t = u * D, y = a.pos[1] + v * t - G / 2 * t * t, q = pose(zwischen(a, b, u), o), y0 = a.pos[1] + (b.pos[1] - a.pos[1]) * u; q.pos[1] = y; return fussHoehe(q, h => y - (y0 - h) + ran); });
  return { v, sinkt, keys: [a, ...keys], time: l.slice(0, -1).map(([u], i) => [0, (l[i + 1][0] - u) * D]) };
};
/** Zeiten für das Abstossen von tief über druck nach ab, so dass am Ende die Abfluggeschwindigkeit v erreicht ist */
const stoss = (tief, druck, ab, v) => { const h = ab.pos[1] - tief.pos[1], T = 2 * h / v, t = T * Math.sqrt(Math.max(.1, (druck.pos[1] - tief.pos[1]) / h)); return [t, T - t]; };
/** Zeit vom Aufsetzen bis zum tiefsten Punkt, wenn die Fallgeschwindigkeit gleichmässig gebremst wird */
const bremse = (lan, tief, v) => Math.min(.34, 2 * (lan.pos[1] - tief.pos[1]) / v);
/** Leicht gebeugt im Steigen und Sinken, die Füsse hängen */
const haengt = (arme, knapp = .03) => [[.14, { legs: { heel: 56 } }, .01], [.5, { lean: 3, flex: -3, legs: { heel: 46 }, ...arme }, knapp], [.86, {}, .004]];
/** Ganzer Sprung auf der Stelle oder auf eine Kiste. rest: Haltungen nach dem Abfedern als [Haltung, halten, Dauer, durchlaufen] */
const sprung = (st, o, spec = {}) => {
  const k = x => settle(dazu(st, x)), tief = k(o.tief), druck = k(o.druck), ab = k(o.ab), lan = k(o.lan), weich = k(o.weich), f = flug(ab, lan, o.D, o.mitten), [t1, t2] = stoss(tief, druck, ab, f.v), rest = o.rest || [];
  const n = f.keys.length; return { keys: [st, tief, druck, ...f.keys, lan, weich, ...rest.map(r => r[0])], time: [[.36, .46], [0, t1], [0, t2], ...f.time, [0, bremse(lan, weich, f.sinkt)], [.06, o.auf ?? .6], ...rest.map(r => [r[1], r[2]])], via: [0, 1, 1, ...f.keys.map(() => 1), 1, 0, ...rest.map(r => r[3] || 0)], fly: [[3, 3 + n]], still: 3 + Math.ceil(n / 2), air: true, ...spec };
};
const stelle = (st, D, arme, o = {}, spec) => sprung(st, { tief: tiefH(0, o.knie ?? 84, o.fest), druck: druckH(0, o.fest), ab: absprung(0, o.fest), lan: landung(0, o.fest), weich: abfedern(0, o.weich ?? 92, o.fest), D, mitten: o.mitten || haengt(arme) }, spec);
/** Füsse einer Haltung nach vorne versetzen und auf eine Höhe stellen */
const fuesse = (w, y, z, heel) => ({ legs: { at: [w, y, z], ...(heel === undefined ? {} : { heel }) } });
const beide = (l, r) => ({ legL: { at: [l[3] ?? .13, l[0], l[1]], out: 8, heel: l[2] || 0 }, legR: { at: [r[3] ?? -.13, r[0], r[1]], out: 8, heel: r[2] || 0 } });
const kiste = (h, z, d = .24) => [box([0, h / 2, z], [.32, h / 2, d], { q: .7 })];
/** Rückweg von der Kiste: rechter Fuss rückwärts hinunter, linker folgt */
const hinunter = (h, z) => [[pose({ lean: 14, nod: -4, pos: [.05, h + .84, z - .14], ...beide([h, z], [h + .06, z - .42, 25]) }, amBein), 0, .45, 1], [pose({ lean: 20, nod: 4, pos: [.01, .84, z - .44], ...beide([h, z], [0, z - .66, 32]) }, amBein), .05, .4, 0], [pose({ lean: 6, pos: [-.05, .93, z - .64], ...beide([h + .05, z - .42, 25], [0, z - .72]) }, amBein), 0, .45, 1]];
const kastensprung = () => { const h = .5, z = .8, st = pose(stand(.13, 8), schwung), auf = f => fuesse(.14, h, z, f);
  return sprung(st, { tief: tiefH(0, 84), druck: druckH(0, { lean: 24, want: { com: 7 } }), ab: absprung(0, { lean: 12, want: { com: 13 } }), D: .46, mitten: [[.14, { legs: { heel: 58 } }, 0], [.5, { lean: 22, flex: 8, nod: -18, legs: { heel: 34 }, arms: { up: [.14, .55, 1], bend: 25 } }, .2], [.84, { legs: { heel: 8 } }, .07]],
    lan: pose(landung(z, { lean: 30, flex: 5, nod: -20, pos: [0, h + .75, z - .08], want: { knee: 116, com: 2 } }), auf(12)), weich: pose(abfedern(z, 88, { pos: [0, h + .62, z - .15] }), auf(0)), auf: .55, rest: [[pose({ lean: 2, pos: [0, h + .93, z] }, auf(0), amBein), .25, .4], ...hinunter(h, z)] }, { cam: [62, 10], props: kiste(h, z) }); };
const einbeinKasten = () => { const h = .3, z = .72, frei = (y, zz, heel = 20) => ({ legR: { at: [-.12, y, zz], out: 4, heel } }), steht = (y, zz, heel = 0) => ({ legL: { at: [.1, y, zz], out: 6, heel } }), stL = (p, x, zz) => steh(pose(schwung, p), [x, zz]);
  const st = stL({ pos: [.06, .93, 0], ...steht(0, 0), ...frei(.2, -.12), want: { kneeL: 168 }, free: ['y'] }, .1, .035), tief = stL({ lean: 38, flex: 6, nod: -22, pos: [.06, .66, -.12], ...steht(0, 0), ...frei(.16, -.24), ...zurueck, want: { kneeL: 98 }, free: ['y'] }, .1, .045);
  return sprung(st, { tief, druck: stL(pose({ lean: 22, flex: 1, nod: -14, pos: [.06, .84, -.02], ...steht(0, 0, 8), ...frei(.3, -.02, 14), want: { kneeL: 134 }, free: ['y'] }, unten), .1, .08), ab: pose({ lean: 10, nod: -8, pos: [.06, 1, .1], ...steht(0, 0, 52), ...frei(.5, .16, 10), want: { kneeL: 171 }, free: ['y'] }, vor), D: .36,
    mitten: [[.16, { legL: { heel: 58 } }, .02], [.52, { lean: 20, flex: 6, nod: -14, legL: { heel: 34 }, arms: { up: [.14, .45, 1], bend: 25 } }, .09], [.84, { legL: { heel: 14 } }, .03]],
    lan: stL(pose({ lean: 24, flex: 4, nod: -16, pos: [.06, h + .82, z - .06], ...steht(h, z, 14), ...frei(h + .22, z - .06), want: { kneeL: 132 }, free: ['y'] }, vor), .1, z + .06), weich: stL(pose({ lean: 36, flex: 6, nod: -22, pos: [.06, h + .66, z - .12], ...steht(h, z), ...frei(h + .16, z - .2), want: { kneeL: 98 }, free: ['y'] }, sanft), .1, z + .035),
    rest: [[pose({ lean: 2, pos: [0, h + .93, z], ...beide([h, z], [h, z]) }, amBein), .25, .35], ...hinunter(h, z)] }, { cam: [58, 10], props: kiste(h, z) }); };
const weitsprung = () => { const a = -.65, b = .65, schritt = (l, r, z, dauer = .32, y = .905) => [pose({ lean: 4, pos: [0, y, z], ...beide(l, r) }, amBein), 0, dauer, 1], st = pose(stand(.13, 8), schwung, { pos: [0, .932, a] }, fuesse(.13, 0, a));
  return sprung(st, { tief: pose(tiefH(a, 80, { lean: 48 }), fuesse(.13, 0, a, 0)), druck: { ...pose({ lean: 42, flex: 0, nod: -26, pos: [0, .78, a + .17], legs: { heel: 22 }, want: { knee: 128 }, free: ['y'] }, unten) }, ab: pose({ lean: 32, flex: -5, nod: -22, pos: [0, .86, a + .46], legs: { heel: 48 }, want: { knee: 168 }, free: ['y'] }, vor), D: .46,
    mitten: [[.14, { legs: { at: [.13, 0, a + .1], heel: 58 } }, .02], [.48, { lean: 20, flex: 2, nod: -12, legs: { at: [.13, 0, -.02], heel: 36 }, arms: { up: [.14, .75, .8], bend: 12 } }, .22], [.84, { lean: 34, flex: 13, nod: -16, legs: { at: [.13, 0, b - .06], heel: -12 }, arms: { up: [.14, .05, 1], bend: 12 } }, .1]],
    lan: pose({ lean: 36, flex: 14, nod: -16, pos: [0, .72, b - .34], want: { knee: 124 }, free: ['y'] }, fuesse(.13, 0, b, -8), { arms: { up: [.14, -.25, 1], bend: 14 } }), weich: abfedern(b, 74, { ...fuesse(.14, 0, b, 0), want: { com: -2 }, lean: 42 }), auf: .55,
    rest: [[pose({ pos: [0, .932, b] }, fuesse(.13, 0, b, 0), amBein), .2, .3], schritt([0, b], [.09, .3, 25], .5), schritt([0, b, 34], [0, 0, 0], .32, .32, .868), schritt([.09, -.02, 25], [0, 0], 0), schritt([0, a], [0, 0, 34], -.33, .36, .868)] }, { cam: [72, 10] }); };
const tiefsprung = () => { const h = .4, zb = -.42, v = .25, st = pose({ pos: [0, h + .932, zb], lean: 0 }, beide([h, zb], [h, zb]), schwung), k = x => settle(dazu(st, x)), auf = (y, z, heel) => beide([y, z, heel], [y, z, heel]);
  const kipp = k(pose({ lean: 5, nod: 8, pos: [-.02, h + .885, zb + .16] }, beide([h + .02, .02, 0], [h, zb, 26]), amBein)), rauf = k(pose({ lean: 14, nod: -4, pos: [0, .9, v - .03] }, auf(0, v, 28), { want: { knee: 148, com: 5 }, free: FREI }, { arms: { up: [.3, -.95, -.3], bend: 14 } })), tief = k(pose({ lean: 28, flex: 5, nod: -16, pos: [0, .72, v - .12] }, auf(0, v, 6), { want: { knee: 112, com: 3 }, free: FREI }, zurueck)), druck = k(pose(druckH(v), auf(0, v, 14))), ab = k(pose(absprung(v), auf(0, v, 52))), lan = k(pose(landung(v), auf(0, v, 26))), weich = k(pose(abfedern(v), auf(0, v)));
  const fall = Math.sqrt(2 * (kipp.pos[1] - rauf.pos[1]) / G), f1 = flug(kipp, rauf, fall, [[.72, { ...beide([.2, .18, 30], [.3, .06, 36]), lean: 7, nod: 2 }]]); f1.keys[1] = { ...f1.keys[1], ...beide([f1.keys[1].pos[1] - .94, .19, 30], [f1.keys[1].pos[1] - .89, .08, 34]) }; // beide Füsse hängen unter dem Körper
  const f2 = flug(ab, lan, .5, [[.14, beide([0, v, 56], [0, v, 56]), 0], [.5, { ...beide([0, v - .02, 46], [0, v - .02, 46]), lean: 3, ...hochA }, .03], [.86, beide([0, v, 30], [0, v, 30]), .004]]), [t1, t2] = stoss(tief, druck, ab, f2.v);
  return { keys: [st, ...f1.keys, rauf, tief, druck, ...f2.keys, lan, weich, pose({ pos: [0, .932, v] }, auf(0, v), amBein), pose({ lean: 8, pos: [.03, .93, v - .08] }, beide([0, v], [h + .06, -.12, 0]), amBein), pose({ lean: 26, nod: 6, pos: [-.02, .92, -.06] }, beide([0, v - .02, 30], [h, zb + .04, 0]), amBein), pose({ lean: 14, pos: [-.05, h + .84, zb + .06] }, beide([h + .07, -.02, 10], [h, zb, 0]), amBein)],
    time: [[.36, .42], ...f1.time, [0, .1], [0, t1], [0, t2], ...f2.time, [0, bremse(lan, weich, f2.sinkt)], [.06, .55], [.15, .35], [0, .35], [.05, .5], [0, .4]], via: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 1], fly: [[1, 3], [6, 10]], still: 8, cam: [64, 9], air: true, props: kiste(h, zb - .06, .27) }; };
/** Ausfallschritt: vorne L oder R, h Höhe des hinteren Knies in cm */
const pumpen = { arms: { in: 'w', bend: 85, ...locker } }, armV = (v, a = .7, b = -.6) => (v === 'L' ? { armL: { up: [.15, -.8, b] }, armR: { up: [-.12, -.75, a] } } : { armL: { up: [.12, -.75, a] }, armR: { up: [-.15, -.8, b] } });
const schere = (v, vorne, hinten) => (v === 'L' ? beide(vorne, hinten) : beide(hinten, vorne));
const wechselsprung = () => {
  const lage = (v, p, vorne, hinten, a, b) => settle(pose({ ...pumpen, ...schere(v, vorne, hinten), ...armV(v, a, b), free: FREI }, p)), g = v => (v === 'L' ? 'R' : 'L');
  const tief = v => lage(v, { lean: 8, flex: 2, nod: -6, pos: [0, .52, -.02], want: { ['knee' + v]: 88, ['low:knee' + g(v)]: 6 } }, [0, .36], [0, -.44, 46]);
  const ab = v => lage(v, { lean: 2, nod: -4, pos: [0, .88, -.02], want: { ['knee' + v]: 160 }, free: ['y'] }, [0, .3, 40], [0, -.36, 52], .1, .05);
  const lan = v => lage(v, { lean: 5, nod: -4, pos: [0, .86, -.02], want: { ['knee' + v]: 148 }, free: ['y'] }, [0, .34, 14], [0, -.42, 50], .5, -.4);
  const halb = v => { const w = g(v), a = ab(v), b = lan(w), t = tief(v), t2 = tief(w), f = flug(a, b, .4, [[.18, { legL: { heel: 54 }, legR: { heel: 54 } }, .01], [.5, { lean: 3, ...schere(v, [0, .06, 34], [0, -.12, 62]), ...armV(v, .1, .05) }, .1], [.8, { legL: { heel: w === 'L' ? 20 : 54 }, legR: { heel: w === 'R' ? 20 : 54 } }, .02]]); f.keys[2] = fussHoehe(f.keys[2], (h, k) => f.keys[2].pos[1] - .78 + (k === 'leg' + v ? 0 : .06)); // das hintere Bein zieht höher durch
    return { keys: [t, ...f.keys, b], time: [[.04, 2 * (a.pos[1] - t.pos[1]) / f.v], ...f.time, [0, bremse(b, t2, f.sinkt)]] }; };
  const l = halb('L'), r = halb('R'), n = l.keys.length, via = l.keys.map((_, i) => (i ? 1 : 0)); return { keys: [...l.keys, ...r.keys], time: [...l.time, ...r.time], via: [...via, ...via], fly: [[1, n - 1], [n + 1, 2 * n - 1]], still: 0, cam: [62, 8], air: true };
};
/** Skater: Sprung von Bein zu Bein, das freie Bein kreuzt hinten. s Seite des Standbeins (1 links, −1 rechts) */
const skater = () => {
  const bein = (s, stand_, frei) => (s > 0 ? { legL: stand_, legR: frei } : { legR: stand_, legL: frei }), arm = (s, a, b) => ({ arms: { in: 'w', bend: 40, ...locker }, [s > 0 ? 'armL' : 'armR']: { up: a.map((x, i) => (i ? x : x * s)) }, [s > 0 ? 'armR' : 'armL']: { up: b.map((x, i) => (i ? x : x * s)) } }), kn = (s, w) => ({ want: { ['knee' + (s > 0 ? 'L' : 'R')]: w }, free: ['y'] });
  const tief = s => settle({ lean: 38, flex: 8, nod: -26, roll: 0, side: -s * 8, twist: s * -14, pos: [s * .46, .66, -.12], ...bein(s, { at: [s * .5, 0, 0], out: 6, heel: 0 }, { at: [s * .56, .1, -.46], out: -10, heel: 62, knee: [s * .1, -.6, 1] }), ...arm(s, [.35, -.6, -.75], [.3, -.6, .8]), ...kn(s, 104) });
  const ab = s => settle({ lean: 16, flex: 0, nod: -12, roll: s * 9, side: 0, twist: 0, pos: [s * .2, .86, -.04], ...bein(s, { at: [s * .5, 0, 0], out: 6, heel: 46 }, { at: [s * .02, .2, -.1], out: 4, heel: 36, knee: [0, 0, 1] }), ...arm(s, [.7, -.75, .25], [-.75, -.7, 0]), ...kn(s, 168) });
  const lan = s => settle({ lean: 24, flex: 3, nod: -16, roll: s * -5, side: 0, twist: s * -4, pos: [s * .36, .88, -.06], ...bein(s, { at: [s * .5, 0, 0], out: 6, heel: 20 }, { at: [s * .08, .2, -.22], out: 0, heel: 50, knee: [0, 0, 1] }), ...arm(s, [.6, -.8, -.2], [-.3, -.75, .45]), ...kn(s, 146) });
  const halb = s => { const t = tief(s), a = ab(s), b = lan(-s), f = flug(a, b, .36, [[.16, {}, .02], [.5, { legL: { heel: 46 }, legR: { heel: 46 } }, .02]]); return { keys: [t, ...f.keys, b], time: [[.05, 2 * (a.pos[1] - t.pos[1]) / f.v], ...f.time, [0, bremse(b, tief(-s), f.sinkt) + .04]] }; };
  const l = halb(1), r = halb(-1), n = l.keys.length, via = l.keys.map((_, i) => (i ? 1 : 0)); return { keys: [...l.keys, ...r.keys], time: [...l.time, ...r.time], via: [...via, ...via], fly: [[1, n - 1], [n + 1, 2 * n - 1]], still: 0, cam: [18, 10], air: true };
};
/** Federnde Hüpfer aus den Fussgelenken, D Flugzeit */
const huepfer = (D, arme, oben = arme) => {
  const st = settle(pose(stand(.09, 6), { lean: 4, legs: { heel: 12 }, want: { knee: 150, com: 6 }, free: FREI }, arme)), k = x => settle(dazu(st, x)), ab = k(pose({ lean: 2, pos: [0, 1, .06], legs: { heel: 46 }, want: { knee: 171, com: 7 }, free: FREI }, oben)), lan = k(pose({ lean: 2, pos: [0, .97, .05], legs: { heel: 32 }, want: { knee: 166, com: 7 }, free: FREI }, oben)), f = flug(ab, lan, D, [[.2, { legs: { heel: 50 } }, .012], [.55, { legs: { heel: 42 } }, .012], [.85, { legs: { heel: 36 } }, .004]]);
  return { keys: [st, ...f.keys, lan], time: [[0, 2 * (ab.pos[1] - st.pos[1]) / f.v], ...f.time, [0, bremse(lan, st, f.sinkt)]], via: [1, 1, 1, 1, 1, 1], fly: [[1, 5]], still: 3, air: true };
};
const seilArme = { arms: { in: 'c', up: [.42, -1, -.28], bend: 58, hand: 65 } };
/** Springseil: Bogen zwischen den Händen, der sich je Sprung einmal dreht (w Startwinkel, 0 unter den Füssen) */
const seil = (b, tief, w) => Array.from({ length: 22 }, (_, i) => { const p = k => { const x = 2 * k / 22 - 1, d = tief * (1 - x ** 4); return [x * b, -d * Math.cos(rad(w)), -d * Math.sin(rad(w))]; }; return cyl(p(i), p(i + 1), .007, { f: 'mid', spin: 1, o: 1 }); });
const seilspringen = () => { const h = huepfer(.27, seilArme), dauer = h.time.reduce((s, x) => s + x[1], 0), scheitel = h.time[0][1] + .135; // am höchsten Punkt liegt das Seil unter den Füssen
  return { ...h, cam: [34, 6], props: [cyl([-.09, 0, 0], [.05, 0, 0], .013, { f: 'L' }), cyl([-.09, 0, 0], [.05, 0, 0], .013, { f: 'R' }), seil(.34, 1.0, 360 * (1 - scheitel / dauer))] }; };
const hantelRuhig = { arms: { in: 'w', up: [.2, -1, .02], bend: 6, hand: 0, grip: 'grip' } };
const spruenge = {
  'jump-squat': eq => (eq === 'db' ? stelle(pose(stand(.15, 12), hantelRuhig), .36, {}, { fest: hantelRuhig }, { cam: [48, 8], props: dumbbells() }) : mitArmen(stelle(pose(stand(.15, 12), schwung), .5, hochA, {}, { cam: [48, 8] }), 150)),
  'box-jump': () => mitArmen(kastensprung(), 110), 'broad-jump': () => mitArmen(weitsprung(), 115), 'depth-jump': () => mitArmen(tiefsprung(), 130, 1), 'single-leg-box-jump': () => mitArmen(einbeinKasten(), 100),
  'jumping-lunge': wechselsprung, 'skater-jump': skater,
  'tuck-jump': () => mitArmen(stelle(pose(stand(.13, 8), schwung), .56, {}, { knie: 86, mitten: [[.07, { legs: { heel: 55 } }, .015], [.5, { lean: 12, flex: 24, nod: -10, legs: { at: [.12, 0, .18], heel: 20 }, arms: { up: [.24, -.35, .9], bend: 46 } }, .44], [.88, { legs: { heel: 34 } }, .01]] }, { cam: [58, 8] }), 100),
  'pogo-jump': () => ({ ...huepfer(.33, { arms: { in: 'c', up: [.2, -1, -.1], bend: 74, ...locker } }, { arms: { in: 'c', up: [.2, -1, .22], bend: 84, ...locker } }), cam: [52, 6] }),
  'jump-rope': seilspringen,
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
  const fest = art === 'halt', arme = eq === 'kb' ? pose(goblet, { arms: { at: [.045, 1.42, .33] } }) : eq === 'tr' ? { arms: { in: 'w', up: [.12, -.9, .3], bend: 86, hand: 0 } } : fest ? { armR: { at: [-.42, 1.02, .3], el: [-.4, -1, -.3], hand: { ax: [0, 1, 0] } }, armL: { in: 'w', up: [.1, -.35, 1], bend: 12, hand: -80, grip: 'flat' } } : pose(vorgestreckt, { arms: { up: [.1, -.5, 1] } });
  const st = einbein(freiVorne([-.02, -1, .75], 8), arme, eq === 'tr' || fest ? { lean: 2 } : {}), tief = { lean: eq === 'tr' || fest ? 18 : 24, flex: 18, nod: -20, pos: [.04, .4, -.16], legR: { thigh: [.02, .06, 1], bend: 6 }, want: { kneeL: eq === 'tr' || fest ? 52 : 50 }, free: ['y'], ...(eq === 'tr' ? { arms: { up: [.06, .62, 1], bend: 8 } } : fest || eq === 'kb' ? {} : { arms: { up: [.08, .04, 1] } }) };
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
  const h = o.h ?? .42, z = o.z ?? .46, [arm0, last] = stufenLast(eq), arm = o.knie && eq === 'db' ? { arms: { ...arm0.arms, up: [.32, -1, .02] } } : arm0, schwing = eq === 'bw' ? [{ arms: { bend: 45 }, armL: { up: [.15, -1, -.45] }, armR: { up: [-.15, -1, .45] } }, { arms: { bend: 45 }, armL: { up: [.15, -1, o.knie ? .75 : .15] }, armR: { up: [-.15, -1, o.knie ? -.55 : .1] } }] : [{}, {}], knieR = [0, .1, 1];
  const unten = settle(pose({ lean: o.lean ?? 20, flex: 3, nod: -10, pos: [0, .87, o.pz ?? .1], legL: { at: [.11, h, z], out: 6, heel: 0 }, legR: { at: [-.12, 0, -.06], out: 5, heel: 12, knee: knieR }, want: { kneeR: 164 }, free: ['y'] }, arm, schwing[0]));
  // Erst schiebt das hintere Bein den Körper über den vorderen Fuss, dann löst es sich; beim Absteigen setzt es auf dem Ballen auf
  const schub = settle(dazu(unten, pose({ lean: (o.lean ?? 20) + (h > .5 ? 0 : 10), nod: -14, pos: [.06, .95, (o.pz ?? .1) + .15], legR: { heel: 52 }, want: { kneeR: 164 }, free: ['y'] }, schwing[0])));
  const halb = pose({ lean: (o.lean ?? 20) + 8, pos: [.1, h + .66, z - .13], legR: { at: [-.12, h + .1, z - .44], heel: 48 } }), oben = o.knie ? { lean: 1, flex: 0, nod: 0, pos: [.1, h + .92, z + .02], legR: { at: [-.11, h + .44, z + .27], heel: 5, out: 0 }, want: { kneeL: 171 }, free: ['y'] } : { lean: 2, flex: 0, nod: 0, pos: [.0, h + .93, z + .01], legR: { at: [-.11, h, z], heel: 0 } };
  return { keys: [unten, schub, halb, pose(oben, schwing[1]), pose(halb, { legR: { at: [-.12, h + (h > .5 ? .06 : .12), z - (h > .5 ? .58 : .5)], heel: 36 } }), schub], time: [[.2, .35], [0, .32], [0, .5], [.3, .65], [0, .42], [0, .4]], via: [0, 1, 1, 0, 1, 1], still: o.still ?? 0, ...(o.knie ? { side: 'L' } : {}), cam: o.cam || [58, 10], props: [step(h, z + .03, .21, .3).map(b => ({ ...b, q: .7 })), last] };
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
  'step-up': eq => stufe(eq), 'high-step-up': eq => stufe(eq, { h: .6, z: .44, lean: 26, pz: .06 }), 'step-up-to-knee-drive': eq => stufe(eq, { knie: true, still: 3 }),
  'lateral-step-up': eq => seitlich(eq), 'step-down': abwaerts, 'peterson-step-up': peterson,
};
/** Beidarmiger Schwung mit eigenem Zeitverlauf: von hinten beim Ausholen über die ganze Streckung bis über den Kopf im Scheitel, danach sinkend bis zum Auffangen.
 *  Die Beinhaltungen liegen um den Absprung nur Hundertstel auseinander, an sie gebunden würden die Arme schnellen. */
const mitArmen = (spec, oben = 125, flug = 0) => {
  const { keys, time, fly: { [flug]: [a, b] } } = spec, n = keys.length, t = time.reduce((l, [h, d]) => [...l, l.at(-1) + h + d], [0]).slice(0, n), tief = a - 2, fang = b + 1, scheitel = (t[a] + t[b]) / 2, glatt = u => u * u * (3 - 2 * u);
  const winkel = i => (t[i] <= scheitel ? -44 + (oben + 44) * glatt((t[i] - t[tief]) / (scheitel - t[tief])) : oben + (48 - oben) * glatt((t[i] - scheitel) / (t[fang] - scheitel)));
  return { ...spec, keys: keys.map((k, i) => { if (i < tief || i > fang) return k; const w = winkel(i) * Math.PI / 180, { armL, armR, ...rest } = k; void armL; void armR; return pose(rest, { arms: { in: 'w', up: [.16, -Math.cos(w), Math.sin(w)], el: [0, -Math.sin(w), -Math.cos(w)], bend: 14 + 12 * Math.sin(Math.max(0, w)) } }); }) };
};
export default { ...rueckenlast, ...frontlast, ...breit, ...ohneGewicht, ...spruenge, ...pressen, ...einbeinig, ...waende, ...beinstrecken, ...stufen };
