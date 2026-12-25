// Schultern und Fliegende: fly, rear-delt, y-raise, press-overhead, pike-press, handstand, lateral-raise, front-raise, upright-row, cuff.
// Bei einarmigen Übungen arbeitet immer die linke Seite, sie steht der Kamera näher.
import { frameOf, solve } from '../../../src/engine/pose.js';
import { Q, V, band, barbell, bench, box, cable, compile, cyl, dumbbells, ezBar, incline, kettlebellTwo, mat, modeOf, onIncline, plate, pose, prone, rep, rig, rope, settle, sit, smith, stand, step, straps, supine, wall } from '../lib.mjs';

// ── Helfer ──
/** Haltung lösen: { p: Haltung ohne Bedingungen, s: gelöstes Skelett } */
const loese = p => { const q = settle(p); delete q._rest; const c = compile(q); return { p: q, s: solve(rig, c.a, modeOf(c.m)) }; };
/** Weltpunkt im Bezugssystem f einer Haltung, damit Hebel und Stangen starr an der Hand hängen */
const inRahmen = (s, f, w) => { const r = frameOf(rig, s, f); return Q.rot(Q.inv(r.q), V.sub(w, r.o)); };
const griffe = (...f) => (f.length ? f : ['L', 'R']).map(x => cyl([-.065, 0, 0], [.065, 0, 0], .016, { f: x }));
const zug = (at, to = 'L', o) => cable(at, to, o).map(x => (x.f === 'w' ? { ...x, o: 1 } : x)), huefte = { armR: { in: 'p', at: [-.185, .99, .03], el: [-1, .1, -.45], hand: { flat: [.25, -.55, .8], palm: [1, -.2, -.1] } } }, locker = { armR: { up: [-.13, -1, .02], bend: 12, grip: 'loose' } };
const pfosten = (at, to) => [...cable(at, to, { tower: false }), cyl([at[0], 0, at[2]], [at[0], 2, at[2]], .022, { q: .7, o: 1 })];
const fussband = (hand, foot = hand) => [cyl([-.06, 0, 0], [.06, 0, 0], .014, { f: hand }), ...band([`foot.${foot}`, foot === 'L' ? .15 : -.15, .015, .06], [hand, 0, 0, 0])];
/** Brustgestützt auf der Schrägbank, Blick nach +z. w Winkel des Polsters zur Waagrechten */
const brust = (w = 38, hy = .8) => { const a = w * Math.PI / 180, d = [0, Math.sin(a), Math.cos(a)], n = [0, Math.cos(a), -Math.sin(a)], H = [0, hy, 0], c = V.add(V.add(H, V.mul(n, -.165)), V.mul(d, .2));
  return { p: { pos: H, lean: 90 - w, nod: -12, legs: { at: [.2, 0, -.36], heel: 32, out: 6 } }, props: [box(c, [.13, .035, .33], { r: [-w, 0, 0] }), cyl([0, .04, c[2]], [0, c[1] - .05, c[2]], .03), box([0, .02, c[2] + .35], [.2, .02, .028]), box([0, .02, c[2] - .25], [.2, .02, .028]), box([0, .03, c[2] + .05], [.025, .02, .3])] }; };
const vorgebeugt = (lean = 68, knie = 150) => ({ pos: [0, .84, -.22], lean, flex: 4, nod: -22, legs: { at: [.13, 0, 0], out: 8 }, want: { knee: knie, com: 0 }, free: ['y', 'z'] });
const knien = { pos: [0, .5, 0], legs: { thigh: [.12, -1, 0], in: 'w', bend: 90, toes: 74 }, want: { 'low:any': 0 }, free: ['y'] };
const lehne = (h = .5, z = -.125, top = .75) => [box([0, h - .035, .06], [.17, .035, .2]), box([0, h + .1 + top / 2, z], [.15, top / 2, .035]), box([0, h / 2 - .03, 0], [.035, h / 2 - .04, .035]), box([0, .02, -.05], [.2, .02, .28])];

/** Wie onIncline, aber der Rücken liegt an: Der Sitz rückt je nach Winkel nach hinten */
const lehnen = (w, legs) => pose(onIncline(w), { pos: [0, .55, -.02 - (w > 70 ? .023 : w > 40 ? .047 : .055)], legs });
/** Von a nach b über Zwischenhaltungen m(t), hin und zurück; ab, halt, auf, ruhe in Sekunden. Gegen Ende liegen sie dichter, dort dreht der Körper am schnellsten */
const weg = (a, m, b, ab, halt, auf, ruhe, T = [.45, .74, .92]) => { const k = T.map(m), n = T.length + 1; return { keys: [a, ...k, b, ...k.toReversed()], time: Array.from({ length: 2 * n }, (_, i) => [i === 0 ? ruhe : i === n ? halt : 0, (i < n ? ab : auf) / n]), via: Array.from({ length: 2 * n }, (_, i) => (i % n ? 1 : 0)), still: n }; };

// ── Fliegende ──
// Weiter Bogen um die Schulter: Der Ellbogen bleibt bei 150 bis 160 Grad, die Schulterblätter bleiben hinten
const zu = { up: [.16, 0, 1], bend: 20, el: [1, 0, 0], hand: 90, pro: -7 }, offen = { up: [1, -.1, -.14], bend: 28, el: [0, 0, -1], hand: 90, pro: -10 };
const flyZeit = rep(1.4, .15, 1.1, .25);
const bruecke = h => pose(h, { lean: h.lean + 3.5, flex: -7, nod: (h.nod || 0) + 3 }); // leichtes Hohlkreuz, Becken und Schultern bleiben auf der Bank
const fly = (haltung, props, cam, mehr = {}) => ({ keys: [pose(bruecke(haltung), { arms: zu }), { arms: offen }], time: flyZeit, cam, props, ...mehr });
const fuesse = { legs: { at: [.26, 0, .42], out: 14 } };
const negativ = () => { const w = 18, a = w * Math.PI / 180, d = [0, -Math.sin(a), -Math.cos(a)], n = [0, Math.cos(a), -Math.sin(a)], O = [0, .64, 0], auf = (s, h) => V.add(O, V.add(V.mul(d, s), V.mul(n, h)));
  return { p: { lean: -90 - w, pos: auf(0, .1), nod: 8, legs: { thigh: [.1, .12, 1], in: 'w', bend: 88, knee: [0, 1, .3], toes: -5 } },
    props: [box(auf(.38, -.035), [.145, .035, .52], { r: [-w, 0, 0] }), cyl([-.24, .56, .31], [.24, .56, .31], .055), cyl([-.24, .33, .505], [.24, .33, .505], .045), cyl([0, .03, .39], [0, .56, .39], .025), box([0, .02, .39], [.22, .02, .03]), cyl([0, .03, -.55], [0, .38, -.55], .025), box([0, .02, -.55], [.22, .02, .03]), box([0, .05, -.08], [.025, .025, .46])] }; };
const kabelstand = { ...stand(.11, 6), pos: [0, .9, -.02], lean: 8, nod: -4, legL: { at: [.11, 0, .2], out: 5 }, legR: { at: [-.11, 0, -.28], out: 8, heel: 25 } };
const kreuz = (a, b, rollen, cam) => ({ keys: [pose(kabelstand, { arms: { el: [0, .1, -1], hand: 90, bend: 24, pro: -10, ...a } }), { arms: { el: [1, 0, 0], bend: 20, hand: 90, pro: -4, ...b } }], time: rep(1.1, .25, 1.4, .2), cam, anchored: true, props: [zug(rollen, 'L'), zug([-rollen[0], rollen[1], rollen[2]], 'R')] });
const butterfly = () => { const p = pose(sit(.5, .42, .17), { arms: { ...offen, up: [1, -.16, .06], bend: 24 } }), { s } = loese(p), sch = s.J.L.shoulder, h = sd => { const g = sd === 'L' ? 1 : -1, d = inRahmen(s, sd, [sch[0] * g, sch[1] + .42, sch[2]]), k = inRahmen(s, sd, V.add(s.J[sd].grip, [0, .42, 0])); return [cyl(V.mul(k, -.25), k, .016, { f: sd }), cyl(k, d, .02, { f: sd })]; };
  return { keys: [p, { arms: { ...zu, up: [.12, -.16, 1] } }], time: rep(1.1, .3, 1.4, .2), cam: [42, 16], props: [lehne(), h('L'), h('R'), box([0, sch[1] + .44, -.02], [.28, .03, .05]), cyl([0, .05, -.24], [0, sch[1] + .44, -.24], .03), box([0, sch[1] + .44, -.13], [.03, .03, .12])] }; };
/** Handziel auf der Kugel um den Aufhängepunkt: Schlingen behalten ihre Länge */
const amSeil = (A, L, s = -1) => (x, y) => [x, y, A[2] + s * Math.sqrt(Math.max(0, L * L - (x - A[0]) ** 2 - (y - A[1]) ** 2))];
/** Die Hände laufen auf dem Kreis der Schlinge. Zwischenhaltungen halten die Arme lang, sonst knickt der Ellbogen unterwegs ein */
const schlingenfly = (A, y0, dy, x, lean, rings) => { const z0 = .02, L = V.len(V.sub(A, [.12, y0, z0])), auf = t => { const X = .12 + (x - .12) * t; return [X, A[1] - Math.sqrt(L * L - (X - A[0]) ** 2) + dy * t, z0]; };
  const bein = { at: [.08, 0, -1.22], heel: 50, knee: [0, -1, .2] }, bei = t => ({ lean: lean + 14 * t, pos: [0, y0 + .15 - .17 * t, -.6 + .1 * t], arms: { at: t ? auf(t) : [.12, y0, z0], el: V.mix([1, .3, 0], [0, 1, -.4], t) }, legs: { heel: 50 + 2 * t }, want: { knee: 174, hip: 167, elbow: 160 - 8 * t }, free: ['y', 'z', 'lean'] });
  return { ...weg(pose({ nod: -8, legs: bein, arms: { hand: { ax: [0, .5, .85] } } }, bei(0)), bei, bei(1), 1.5, .1, 1.2, .3), cam: [48, 12], props: [straps(A, { rings })] }; };

// ── Hintere Schulter ──
const haengt = { up: [.06, -1, 0], in: 'w', bend: 18, el: [1, 0, 0], hand: 90, pro: 8 }, seitlich = { up: [1, -.04, 0], bend: 22, el: [0, 1, 0], pro: -4 };
const hebZeit = rep(1, .25, 1.3, .2), einseitig = (p, a, b) => [pose(p, { armL: a }), { armL: b }];
const reverse = (p, props, cam, mehr) => ({ keys: [pose(p, { arms: { ...haengt, ...mehr?.start } }), { arms: seitlich }], time: hebZeit, cam, props });
/** Rechte Hand stützt sich auf dem rechten Oberschenkel knapp über dem Knie ab */
const aufKnie = p => { const { p: q, s } = loese(p), k = V.mix(s.J.R.knee, s.J.R.hip, .2); return pose(q, { armR: { at: V.add(k, [0, .075, .02]), el: [-1, .2, -.4], hand: { flat: [.35, -.45, .8], palm: [0, -1, -.4] } } }); };
const flach = { up: [.02, 0, 1], bend: 8, el: [1, 0, 0], hand: 0, pro: 12 };
const gesicht = { up: [1, .08, .08], bend: 112, el: [0, -1, -.3], hand: 55, pro: -14 };
/** hoch: Die Hände steigen über Kopf. Dann bestimmt die Neigung des Körpers den Weg, die Hand liegt dort, wo sich Schlingenkreis und Armkreis schneiden */
const zurueck = (y0, x1, y1, ax0, ax1, el1, hoch) => { const A = [.12, 2.35, .95], z = amSeil(A, 1.5), bei = t => { const x = .1 + (x1 - .1) * (hoch ? Math.sqrt(t) : t), y = y0 + (y1 - y0) * t; return { lean: -36 + 22 * t, pos: [0, .78 + .12 * t, -.4 + .3 * t], arms: { at: z(x, y), el: V.mix([1, -.2, 0], el1, t), hand: { ax: V.mix(ax0, ax1, t) }, pro: 12 - 24 * t }, legs: { heel: -30 + 20 * t }, want: { knee: 172, hip: 167, elbow: 168 - 8 * t }, free: ['y', 'z', 'lean'] }; };
  const fuss = { legs: { at: [.1, 0, .12] } }, a = pose(fuss, bei(0)), arm = s => V.len(V.sub(s.J.L.grip, s.J.L.shoulder)), [u, o] = hoch ? [loese(a), loese(pose(a, bei(1)))] : [];
  const steigt = t => { const k = pose(bei(t), { lean: u.p.lean + (o.p.lean - u.p.lean) * t, want: { elbow: undefined }, free: ['y', 'z'] }); delete k.want.elbow; const S = loese(pose(fuss, k)).s.J.L.shoulder, d = arm(u.s) + (arm(o.s) - arm(u.s)) * t, x = k.arms.at[0], ab = y => Math.abs(V.len(V.sub(z(x, y), S)) - d); let y = y1 + .15; while (y > y0 && ab(y - .002) < ab(y)) y -= .002; k.arms.at = z(x, y); return k; };
  return { ...weg(a, hoch ? steigt : bei, bei(1), 1.1, .25, 1.5, .2, hoch ? [.04, .16, .42, .72] : undefined), cam: [128, 10], anchored: true, props: [straps(A)] }; };

// ── Y-Heben ──
const bauch = (a, b) => ({ keys: [pose(prone(), { nod: -16, legs: { thigh: [.07, -1, 0], toes: 55 }, arms: { in: 'w', bend: 5, hand: { ax: [0, 1, 0] }, grip: 'flat', ...a } }), { flex: -7, nod: -12, arms: b }], time: rep(.9, .5, 1.1, .3), cam: [118, 26], props: [mat(-1, 1)] });

const uebungen = {
  'chest-fly': eq => (eq === 'db' ? fly(pose(supine(.45), fuesse), [bench(), dumbbells()], [128, 24]) : fly(pose(supine(.45), fuesse), [bench(), zug([1.35, .3, -.47], 'L'), zug([-1.35, .3, -.47], 'R')], [128, 24])),
  'incline-chest-fly': eq => fly(lehnen(32, { at: [.24, 0, .42], out: 12 }), [incline(32), eq === 'db' ? dumbbells() : [zug([1.35, .3, -.42], 'L'), zug([-1.35, .3, -.42], 'R')]], [58, 14]),
  'decline-chest-fly': () => { const n = negativ(); return fly(n.p, [n.props, dumbbells()], [62, 16]); },
  'floor-chest-fly': () => fly(pose(supine(), { legs: { at: [.16, 0, .5], out: 6 } }), [mat(-.95, .75), dumbbells()], [128, 26], { keys: [pose(bruecke(supine()), { legs: { at: [.16, 0, .5], out: 6 }, arms: zu }), { arms: { ...offen, up: [1, -.18, -.02], bend: 32 } }] }),
  'single-arm-floor-fly': () => ({ keys: einseitig(pose(supine(), { legs: { at: [.16, 0, .5], out: 6 }, armR: { up: [-.8, -.75, -.06], bend: 6, el: [0, 0, -1], hand: { flat: [-.7, 0, .7], palm: [0, -1, 0] } } }), zu, { ...offen, up: [1, -.18, -.02], bend: 32 }), time: flyZeit, cam: [118, 28], props: [mat(-.95, .75), dumbbells('L')] }),
  'kneeling-chest-fly': () => ({ keys: [pose(knien, { arms: { ...offen, up: [1, -.12, .05], bend: 22 } }), { arms: { ...zu, up: [.14, -.05, 1] } }], time: rep(1, .2, 1.3, .2), cam: [40, 12], props: [mat(-.7, .4), dumbbells()] }),
  'pec-deck-fly': butterfly,
  'cable-crossover': () => kreuz({ up: [1, -.12, -.12] }, { up: [.08, -.12, 1] }, [1.45, 1.4, -.25], [38, 12]),
  'high-to-low-cable-fly': () => kreuz({ up: [1, .22, .02], el: [0, .35, -1] }, { up: [.06, -.85, .6], el: [1, 0, 0] }, [1.4, 2.1, -.25], [38, 12]),
  'low-to-high-cable-fly': () => kreuz({ up: [.8, -.72, -.1], el: [0, 0, -1] }, { up: [.05, .38, 1], el: [1, 0, 0] }, [1.4, .22, -.25], [38, 12]),
  'single-arm-cable-fly': () => ({ keys: einseitig(pose(kabelstand, huefte), { ...offen, up: [1, -.12, -.12] }, { ...zu, up: [-.14, -.1, 1] }), time: rep(1.1, .25, 1.4, .2), cam: [28, 14], anchored: true, props: [zug([1.45, 1.4, -.25], 'L')] }),
  'standing-chest-fly': () => ({ ...kreuz({ up: [1, -.1, -.05] }, { up: [.1, -.1, 1] }, [1, 1, 1], [40, 12]), props: [pfosten([.95, 1.38, -.95], 'L'), pfosten([-.95, 1.38, -.95], 'R')] }),
  'suspension-fly': () => schlingenfly([.2, 2.35, .02], .6, 0, .75, 50, false),
  'ring-fly': () => schlingenfly([.2, 2.35, .02], .3, 0, .75, 62, true),

  'reverse-fly': eq => reverse(vorgebeugt(), eq === 'db' ? dumbbells() : eq === 'ca' ? [zug([-1.25, .22, .3], 'L'), zug([1.25, .22, .3], 'R')] : [fussband('L', 'R'), fussband('R', 'L')], [38, 12]),
  'chest-supported-reverse-fly': () => { const b = brust(); return reverse(b.p, [b.props, dumbbells()], [142, 20]); },
  'seated-reverse-fly': () => reverse(pose(sit(.45, .36, .07), { lean: 38, flex: 34, nod: -20 }), [bench({ head: -.75, foot: .2 }), dumbbells()], [48, 14], { start: { up: [.2, -1, .1], bend: 25, pro: 0 } }),
  'reverse-pec-deck': () => { const p = pose(sit(.5, .3, .26), { lean: 4, arms: { up: [.1, -.06, 1], bend: 10, el: [1, 0, 0], hand: 90, pro: 10 } }), { s } = loese(p), sch = s.J.L.shoulder, h = sd => { const g = sd === 'L' ? 1 : -1, k = inRahmen(s, sd, V.add(s.J[sd].grip, [0, .4, 0])), d = inRahmen(s, sd, [sch[0] * g, sch[1] + .4, sch[2]]); return [cyl(V.mul(k, -.25), k, .016, { f: sd }), cyl(k, d, .02, { f: sd })]; };
    return { keys: [p, { arms: { up: [1, -.06, -.05], bend: 12, el: [0, 0, -1], pro: -14 } }], time: hebZeit, cam: [140, 16], props: [box([0, .465, -.02], [.16, .035, .19]), box([0, .22, -.02], [.035, .2, .035]), box([0, .94, .2], [.12, .14, .04]), cyl([0, .03, .32], [0, sch[1] + .42, .32], .03), box([0, sch[1] + .42, .17], [.03, .03, .15]), box([0, sch[1] + .42, .02], [.27, .03, .05]), box([0, .02, .15], [.2, .02, .28]), h('L'), h('R')] }; },
  'cable-rear-delt-fly': () => ({ keys: [pose(stand(.13, 8), { arms: { up: [-.32, .02, 1], bend: 8, el: [1, 0, 0], hand: 90, pro: 12 } }), { arms: { up: [1, .03, -.1], bend: 10, el: [0, 0, -1], pro: -14 } }], time: hebZeit, cam: [145, 16], anchored: true, props: [zug([-1.15, 1.5, .95], 'L'), zug([1.15, 1.5, .95], 'R')] }),
  'single-arm-reverse-fly': eq => ({ keys: einseitig(aufKnie(vorgebeugt()), haengt, seitlich), time: hebZeit, cam: [30, 12], props: [eq === 'd1' ? dumbbells('L') : zug([-1.25, .22, .3], 'L')] }),
  'suspension-reverse-fly': () => zurueck(1.42, .73, 1.42, [0, 1, -.5], [0, 1, 0], [.1, -.2, -1]),
  'band-pull-apart': () => ({ keys: [pose(stand(.13, 8), { arms: flach }), { arms: { up: [1, .02, .2], bend: 6, el: [0, 0, -1], hand: 0, pro: -16 }, flex: -3 }], time: hebZeit, cam: [38, 14], props: [band(['L', 0, 0, 0], ['R', 0, 0, 0])] }),
  'face-pull': eq => (eq === 'db' ? { keys: [pose(vorgebeugt(72), { arms: { up: [.05, .28, 1], bend: 8, el: [1, 0, 0], hand: 90, pro: 12 } }), { arms: gesicht }], time: hebZeit, cam: [48, 14], props: [dumbbells()] }
    : { keys: [pose(stand(.13, 8), { lean: -4, legL: { at: [.12, 0, .16] }, legR: { at: [-.12, 0, -.16], out: 10 }, arms: { up: [-.12, .14, 1], bend: 6, el: [1, 0, 0], hand: 90, pro: 12 } }), { arms: gesicht }], time: hebZeit, cam: [48, 12], anchored: true, props: eq === 'ca' ? [rope([0, 1.62, 1.35]), zug([0, 1.62, 1.35], 'mid').slice(1)] : [pfosten([0, 1.6, 1.35], 'L'), band(['w', 0, 1.6, 1.35], ['R', 0, 0, 0]), griffe('R')] }),
  'side-lying-reverse-fly': () => ({ keys: einseitig(seitlage(), { up: [-.32, -.04, 1], bend: 10, el: [1, 0, 0], hand: 90 }, { up: [1, -.02, .12], bend: 10, el: [0, 0, -1] }), time: hebZeit, cam: [24, 18], props: [mat(-.35, .5, .95), dumbbells('L')] }),
  'standing-outward-extension': () => ({ keys: [pose(stand(.12, 8), { pos: [0, .92, -.05], lean: 20, nod: -12, arms: { up: [-.05, -1, .22], in: 'w', bend: 10, el: [.6, 0, -1], hand: 45 } }), { arms: { up: [.75, -.62, -.62], bend: 5, el: [.3, .5, -1], hand: 20 } }], time: hebZeit, cam: [140, 12], props: [dumbbells()] }),
  'rear-delt-row': eq => (eq === 'db' ? { keys: [pose(vorgebeugt(), { arms: { up: [.1, -1, 0], in: 'w', bend: 6, el: [1, 0, 0], hand: 0, pro: 12 } }), { arms: { up: [1, .06, -.05], bend: 88, el: [0, 1, 0], pro: -14 } }], time: hebZeit, cam: [40, 12], props: [dumbbells()] }
    : (() => { const { p, s } = loese(vorgebeugt()), c = s.J.L.shoulder; return { keys: [pose(p, { arms: { at: [.42, c[1] - .46, c[2]], el: [1, .3, -.1], hand: 'over', pro: 12 }, want: { elbow: 168 }, free: ['arms.at.1'] }), { arms: { at: [.42, c[1] - .235, c[2] + .01], el: [1, .9, -.1], pro: -14 } }], time: hebZeit, cam: [40, 12], props: [barbell()] }; })()),

  'prone-y-raise': () => bauch({ up: [.5, -.1, .87], el: [1, 0, -.5] }, { up: [.5, .3, .87] }),
  'prone-t-raise': () => bauch({ up: [1, -.1, .02], el: [0, 0, -1] }, { up: [1, .34, -.03] }),
  'prone-w-raise': () => bauch({ up: [.85, -.1, -.5], bend: 100, el: [-.2, 0, -1] }, { up: [.8, .36, -.52], el: [-.2, 0, -1] }),
  'incline-y-raise': () => { const b = brust(); return { keys: [pose(b.p, { arms: { up: [.05, -1, .05], in: 'w', bend: 6, el: [1, 0, -.1], hand: { ax: [0, .1, 1] } } }), { arms: { up: [.5, .52, .82], el: [1, -.4, -.4], hand: { ax: [0, 1, -.4] } } }], time: hebZeit, cam: [135, 14], props: [b.props, dumbbells()] }; },
  'standing-y-raise': eq => ({ keys: [pose(stand(.12, 8), { arms: { up: [.05, -.85, .5], bend: 6, el: [1, 0, -.2], hand: { ax: [0, .5, .85] } } }), { arms: { up: [.55, 1, .28], el: [1, -.5, 0], hand: { ax: [0, .3, -1] }, shrug: 10 } }], time: hebZeit, cam: [40, 8], anchored: eq === 'ca', props: eq === 'ca' ? [zug([.22, .22, 1.15], 'L'), zug([-.22, .22, 1.15], 'R')] : [fussband('L'), fussband('R')] }),
  'suspension-y-raise': () => zurueck(1.42, .4, 1.86, [0, 1, -.5], [0, .3, -1], [1, 0, -.4], true),
};
/** Rechte Seitenlage, Kopf bei −x, linke Seite oben, Blick nach +z; rechter Arm liegt unter dem Kopf */
function seitlage() { return { pos: [0, .16, 0], roll: 90, legL: { thigh: [0, -1, .5], bend: 50, in: 'p' }, legR: { thigh: [0, -1, .35], bend: 45, in: 'p' }, tilt: 0, armR: { up: [.3, 1, .4], bend: 5, el: [0, 0, 1], hand: { flat: [-1, 0, .1], palm: [0, 1, 0] } }, want: { 'low:trunk': 2.4 }, free: ['y'] }; }
// ── Schulterdrücken ── Griffe im Bezug des Brustkorbs, so gelten sie im Stehen, Sitzen und Knien
const rack = eq => (eq === 'bb' || eq === 'ez' || eq === 'sm' ? { in: 'c', at: [eq === 'ez' ? .29 : .31, 1.462, .165], el: [.55, -1, .3], hand: 'over' }
  : eq === 'k2' || eq === 'kb' ? { in: 'c', at: [.215, 1.455, .195], el: [.5, -1, .15], hand: { ax: [-.5, 0, -.85], frei: 1 } } : { in: 'c', at: [.39, 1.54, .06], el: [1, -1, .25], hand: { ax: [-1, 0, -.5], frei: 1 } });
const hoch = eq => (eq === 'bb' || eq === 'ez' || eq === 'sm' ? { at: [eq === 'ez' ? .28 : .31, 1.94, .03], el: [1, -.2, .2], shrug: 14 } : { at: [eq === 'ba' ? .3 : .21, 1.98, .03], el: [1, -.2, .2], hand: { ax: [-1, 0, -.08], frei: 1 }, shrug: 14 });
/** Halber Weg freier Gewichte: Die Hand bleibt über dem Ellbogen, der Unterarm senkrecht. Erst weiter oben laufen die Hände zusammen */
const halb = eq => (eq === 'k2' || eq === 'kb' ? { at: [.33, 1.69, .12], el: [1, -.8, .45], hand: { ax: [-.9, 0, -.5], frei: 1 }, shrug: 5 } : { at: [.37, 1.71, .08], el: [1, -.8, .45], hand: { ax: [-1, 0, -.3], frei: 1 }, shrug: 5 });
/** Freie Gewichte beim strengen Drücken: Hände unten auf Höhe von Kinn bis Ohr, Oberarme knapp unter der Waagrechten und rund 30 Grad vor der Körperebene */
const frei = eq => /^(db|d1|ca|ba)$/.test(eq), tief = eq => (frei(eq) ? { ...rack(eq), at: [.385, 1.62, .165], el: [1, -1, .6] } : rack(eq)), weiter = eq => (frei(eq) ? { ...halb(eq), at: [.35, 1.79, .125], el: [1, -.8, .6] } : halb(eq));
const fest = stand(.14, 10), steil = { lean: 2, pos: [0, .932, .008] }; // steil: Kopf und Brust schieben sich oben unter die Last
/** Endstellung oben: Arme gestreckt, Last senkrecht über dem Schultergelenk, im Stehen zugleich über dem Mittelfuss */
const ueber = (haltung, arm, extra = {}, n = 'arms') => { const h = pose(haltung, extra, { [n]: arm }), { s } = loese(h), sd = n === 'armR' ? 'R' : 'L'; return pose(extra, { [n]: arm, want: { ['elbow' + (n === 'arms' ? '' : sd)]: 170, ['z:grip' + (n === 'arms' ? '' : sd)]: s.J[sd].shoulder[2] * 100 + 2 }, free: [n + '.at.1', n + '.at.2', ...(extra.free || [])] }); };
const vorbei = { lean: -5, nod: -8, arms: { at: [.29, 1.69, .185], el: [.8, -.7, .4], shrug: 4 } };
const kugel = (h, hold = 'rack') => { const s = h === 'L' ? 1 : -1, d = hold === 'up' ? [0, 1, 0] : V.norm([0, -.42, s]), k = V.mul(d, .125); return [{ k: 'ball', f: h, c: k, r: .085 }, { k: 'tor', f: h, c: V.mul(d, .035), n: hold === 'up' ? [0, 0, 1] : V.norm([0, s, .42]), r: .05, w: .012 }]; };
const last = eq => ({ bb: () => barbell(), ez: () => ezBar(), db: () => dumbbells(), d1: () => dumbbells('L'), k2: () => [kugel('L'), kugel('R')], kb: () => kugel('L'), ba: () => [fussband('L'), fussband('R')] })[eq]();
/** Grundbewegung: Eine Stange weicht dem Gesicht aus, freie Gewichte steigen in leichtem Bogen */
const druck = (eq, haltung, cam, { props = [], ruhe = .25, oben = {}, start = {}, mitte = {}, ...mehr } = {}) => { const st = eq === 'bb' || eq === 'ez', p = pose(haltung, { arms: tief(eq) }, start), m = st ? pose(vorbei, { lean: (haltung.lean || 0) - 5 }, haltung === fest ? {} : { lean: haltung.lean || 0 }, { arms: { at: [rack(eq).at[0], 1.69, .185] } }) : pose({ arms: weiter(eq) }, mitte);
  return { keys: [p, m, ueber(p, pose(hoch(eq), oben), haltung === fest ? steil : {}), m], time: [[ruhe, .45], [0, .5], [.25, .6], [0, .6]], via: [0, 1, 0, 1], still: 2, cam, props: [props, last(eq)], ...mehr }; };
/** Einarmig links, die andere Seite aus haltung */
const druck1 = (haltung, props, cam, { eq = 'd1', unten = tief(eq), mitte = {}, oben = {}, ...mehr } = {}) => { const p = pose(haltung, { armL: unten }), m = { armL: pose(weiter(eq), mitte), side: 2 }; return { keys: [p, m, ueber(p, pose(hoch(eq), oben), haltung.legs?.at ? { ...steil, side: 3 } : { side: 3 }, 'armL'), m], time: [[.25, .45], [0, .5], [.25, .6], [0, .6]], via: [0, 1, 0, 1], still: 2, side: 'L', cam, props, ...mehr }; };
const lehnbank = lehnen(80, { at: [.2, 0, .42], out: 10 }), boden = { pos: [0, .1, 0], lean: -1, legs: { thigh: [.3, .085, 1], in: 'w', bend: 7, knee: [0, 1, 0], toes: -4 }, want: { 'low:glutes': -.8 }, free: ['y'] };
const halbkniend = { pos: [0, .5, 0], legL: { thigh: [.1, -1, .02], in: 'w', bend: 90, toes: 74 }, legR: { at: [-.13, 0, .37], out: 4 }, want: { 'low:kneeL': 0 }, free: ['y'] };
/** Eintauchen mit aufrechtem Rumpf: Schultern und Last sinken senkrecht. Danach strecken sich die Beine bis auf die Ballen */
const sinken = (knee, start) => ({ pos: [0, .84, 0], lean: 1, want: { knee, 'z:shoulder': loese(start).s.J.L.shoulder[2] * 100 }, free: ['y', 'z'] }), streckung = { pos: [0, .985, .015], lean: -2, legs: { heel: 26 } };
/** Schwungdrücken und Stossen: Eintauchen, Streckung der Beine mit der Last noch auf den Schultern, erst dann drücken die Arme.
 *  Beim Stossen taucht der Körper unter die Last und fängt sie mit gebeugten Knien. Am Ende federn die Knie das Gewicht ab */
const schwung = (eq, jerk) => { const eins = eq === 'kb' || eq === 'd1', st = eq === 'bb', n = eins ? 'armL' : 'arms', r = rack(eq), w = a => ({ [n]: a }), start = pose(fest, eins ? huefte : {}, w(r)), m = st ? pose(vorbei, { arms: { at: [r.at[0], 1.69, .185] } }) : w(halb(eq));
  const keys = [start, sinken(128, start), pose(streckung, w({ at: [r.at[0], r.at[1] + .035, r.at[2]] }), st ? { nod: -6 } : {}), pose(m, jerk ? { pos: [0, .935, .005], lean: -1, legs: { heel: 14 } } : { pos: [0, .955, .01], lean: -3, legs: { heel: 9 } }),
    ...(jerk ? [ueber(start, hoch(eq), { pos: [0, .84, -.01], lean: 4, want: { knee: 128, 'z:hip': -5 }, free: ['y', 'z'] }, n), ueber(start, hoch(eq), steil, n)] : [ueber(start, hoch(eq), steil, n)]), m, sinken(152, start)];
  return { keys, time: jerk ? [[.35, .38], [0, .2], [0, .11], [0, .2], [.12, .55], [.35, .55], [0, .42], [0, .34]] : [[.35, .38], [0, .2], [0, .13], [0, .26], [.35, .55], [0, .42], [0, .34]], via: jerk ? [0, 0, 1, 1, 0, 0, 1, 0] : [0, 0, 1, 1, 0, 1, 0], still: 4, cam: [42, 10], props: last(eq) }; };
const ausfallstoss = () => { const r = rack('bb'), start = pose(stand(.13, 10), { arms: r, legL: { at: [.13, 0, 0], heel: 0 }, legR: { at: [-.13, 0, 0], heel: 0 } }), f = (l, r2) => ({ legL: { at: [.13, l[1], l[0]], heel: l[2] }, legR: { at: [-.13, r2[1], r2[0]], heel: r2[2], out: -4 } });
  const oben = x => ueber(start, hoch('bb'), x), hinten = -.56;
  return { keys: [start, sinken(126, start), pose(streckung, { nod: -6, arms: { at: [.31, 1.5, .165] }, legL: { heel: 26 }, legR: { heel: 26 } }),
    pose(vorbei, f([.15, .05, 0], [-.28, .05, 38]), { pos: [0, .9, 0], lean: -3, arms: { at: [.31, 1.74, .185] } }),
    oben({ ...f([.29, 0, 0], [hinten, 0, 50]), pos: [0, .77, 0], lean: 1, want: { kneeL: 122, 'z:hip': -1 }, free: ['y', 'z'] }),
    oben({ ...f([.13, .05, 0], [hinten, 0, 50]), pos: [0, .8, -.06], lean: 2 }), oben({ ...f([.02, 0, 0], [hinten, 0, 50]), pos: [0, .84, -.08], lean: 2 }),
    oben({ ...f([.01, 0, 0], [-.25, .06, 34]), pos: [0, .905, -.03], lean: 2 }), oben(steil), pose(vorbei, { arms: { at: [.31, 1.69, .185] } }), sinken(152, start)],
    time: [[.35, .38], [0, .19], [0, .12], [0, .2], [.36, .26], [0, .24], [0, .26], [0, .28], [.35, .55], [0, .42], [0, .34]], via: [0, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0], still: 4, cam: [62, 10], props: barbell(), ok: ['schwebt'] /* kurzer Sprung in die Schrittstellung */ }; };
/** Stange im Bodengelenk: Griffweg auf der Kugel um den Drehpunkt, Stange starr an der linken Hand */
const mine = (hx, y0, z0, y1, P) => { const L = Math.hypot(hx - P[0], y0 - P[1], z0 - P[2]), g = y => [hx, y, P[2] + Math.sign(z0 - P[2]) * Math.sqrt(L * L - (y - P[1]) ** 2 - (hx - P[0]) ** 2)], ax = p => V.norm(V.mul(V.sub(p, P), Math.sign(P[2]) || 1)); return { L, a: g(y0), b: g(y1), ax }; };
const landmine1 = () => { const P = [.21, .04, 1.95], m = mine(.21, 1.42, .2, 1.74, P); return { keys: [pose({ pos: [0, .9, -.02], lean: 5, legL: { at: [.12, 0, -.3], heel: 22, out: 6 }, legR: { at: [-.12, 0, .16], out: 6 } }, huefte, { armL: { at: m.a, el: [.4, -1, -.2], hand: { ax: m.ax(m.a) } } }), { lean: 13, pos: [0, .9, .04], armL: { at: m.b, shrug: 8, pro: 12, hand: { ax: m.ax(m.b) } }, want: { elbowL: 168 }, free: ['lean'] }], time: [[.25, .85], [.2, 1.15]], cam: [62, 10], props: stange(m.L) }; };
const stange = (L, z = 0) => [cyl([.05, 0, z], [-L, 0, z], .02, { f: 'L', q: 1 }), cyl([-.17, 0, z], [-.13, 0, z], .16, { f: 'L' })], drehpunkt = P => [box([P[0], .025, P[2]], [.09, .025, .09])];
const landmine2 = () => { const P = [.03, .04, 1.95], m = mine(.03, 1.38, .24, 1.68, P); return { keys: [pose(stand(.17, 10), { lean: 4, pos: [0, .92, -.03], arms: { at: m.a, el: [.7, -1, 0], hand: { ax: m.ax(m.a) } } }), { lean: 12, pos: [0, .92, 0], arms: { at: m.b, el: [1, -.8, 0], pro: 12, hand: { ax: m.ax(m.b) } }, want: { elbow: 166 }, free: ['lean'] }], time: [[.25, .85], [.2, 1.15]], cam: [48, 10], props: [stange(m.L, .03), drehpunkt([0, 0, 1.95])] }; };
const viking = eq => { const vorne = eq === 'lm', P = [.27, vorne ? .07 : 1.25, vorne ? 2 : -1.25], m = mine(.27, 1.48, .17, vorne ? 1.82 : 1.975, P), dir = p => V.norm(vorne ? V.sub(p, P) : V.sub(P, p));
  const keys = [pose(stand(.17, 10), { lean: vorne ? 4 : -2, pos: [0, .92, -.02], arms: { at: m.a, el: [.5, -1, .1], hand: { ax: dir(m.a) } } }), { lean: vorne ? 9 : 0, arms: { at: m.b, el: [1, -.6, .1], hand: { ax: dir(m.b) }, shrug: 12 }, nod: -5, ...(vorne ? { want: { elbow: 168 }, free: ['lean'] } : {}) }];
  const props = vorne ? [griffe(), cyl([-.13, 0, 0], [.07, 0, 0], .016, { f: 'L' }), cyl([-.13, 0, 0], [.07, 0, 0], .016, { f: 'R' }), cyl([-.13, 0, 0], [-.13, 0, -.54], .018, { f: 'L' }), cyl([-.05, 0, -.27], [-m.L, 0, -.27], .02, { f: 'L' }), cyl([-.27, 0, -.27], [-.23, 0, -.27], .17, { f: 'L' }), drehpunkt([0, 0, 2])]
    : [...['L', 'R'].map(f => cyl([-.08, 0, 0], [m.L, 0, 0], .02, { f })), cyl([-.4, 1.25, -1.25], [.4, 1.25, -1.25], .035), ...[-.4, .4].map(x => box([x, .63, -1.25], [.035, .63, .035])), box([0, .02, -1.25], [.45, .02, .2]), cyl([m.L * .72, 0, 0], [m.L * .72, 0, -.54], .02, { f: 'L' }), cyl([m.L * .72, 0, -.04], [m.L * .72, 0, .0], .15, { f: 'L' })];
  return { keys, time: [[.25, .85], [.2, 1.15]], cam: vorne ? [50, 12] : [60, 10], props }; };
const ablage = y => [...[-1, 1].flatMap(s => [cyl([s * .52, 0, -.3], [s * .52, 2.05, -.3], .025, { q: .8 }), box([s * .52, .02, -.1], [.03, .02, .4]), cyl([s * .52, y - .032, -.3], [s * .52, y - .032, .32], .018)]), cyl([-.52, 2.05, -.3], [.52, 2.05, -.3], .02)];

Object.assign(uebungen, {
  'overhead-press': eq => druck(eq, fest, [40, 8]),
  'seated-shoulder-press': eq => (eq === 'sm' ? (() => { const b = pose(lehnbank, { arms: { ...rack('bb'), in: 'w', at: [.33, 1.08, .03], el: [.6, -1, .1] } }), z = .03; return { keys: [b, { arms: { at: [.33, 1.5, z], el: [1, -.2, .2], shrug: 12 }, want: { elbow: 170 }, free: ['arms.at.1'] }], time: [[.25, .9], [.2, 1.2]], cam: [48, 10], props: [incline(80), smith(z)] }; })() : druck(eq, lehnbank, [48, 10], { props: [incline(80)] })),
  'shoulder-press': () => ({ keys: [pose(sit(.5, .42, .18), { arms: { at: [.33, 1.09, .06], el: [.7, -1, .1], hand: { ax: [-1, 0, 0] } } }), { arms: { at: [.33, 1.52, .06], el: [1, -.2, .2], shrug: 12 }, want: { elbow: 166 }, free: ['arms.at.1'] }], time: [[.2, .9], [.2, 1.2]], cam: [48, 12],
    props: [lehne(), [-1, 1].flatMap(s => [cyl([s * .24, 0, 0], [s * .4, 0, 0], .017, { f: 'mid' }), cyl([s * .42, 0, 0], [s * .42, 0, -.4], .02, { f: 'mid' }), cyl([s * .42, 0, 0], [s * .38, 0, 0], .017, { f: 'mid' }), cyl([s * .34, .03, -.34], [s * .34, 1.85, -.34], .025)]), cyl([-.42, 0, -.4], [.42, 0, -.4], .02, { f: 'mid' }), cyl([-.34, 1.85, -.34], [.34, 1.85, -.34], .025), box([0, .02, -.34], [.4, .02, .04])] }),
  'neutral-grip-shoulder-press': () => druck('db', fest, [40, 8], { start: { arms: { at: [.3, 1.6, .2], el: [.3, -1, .35], hand: { ax: [0, 0, -1] } } }, mitte: { arms: { at: [.28, 1.78, .15], el: [1, -.8, .7], hand: { ax: [-.1, 0, -1] } } }, oben: { hand: { ax: [0, .1, -1] } } }),
  'single-arm-overhead-press': eq => druck1(pose(fest, huefte), eq === 'ca' ? [zug([.75, .2, -.35], 'L')] : last(eq), [38, 8], { eq, anchored: eq === 'ca' }),
  'alternating-shoulder-press': eq => { const R = v => ({ ...v, at: [-v.at[0], v.at[1], v.at[2]], el: [-v.el[0], v.el[1], v.el[2]], hand: { ...v.hand, ax: [-v.hand.ax[0], v.hand.ax[1], v.hand.ax[2]] } }), r = tief(eq), p = pose(fest, { armL: r, armR: R(r) }), ml = { armL: weiter(eq), side: 2 }, mr = { armR: R(weiter(eq)), side: -2 };
    return { keys: [p, ml, ueber(p, hoch(eq), { ...steil, side: 3 }, 'armL'), ml, {}, mr, ueber(p, R(hoch(eq)), { ...steil, side: -3 }, 'armR'), mr], time: [[.1, .4], [0, .45], [.15, .5], [0, .5], [.1, .4], [0, .45], [.15, .5], [0, .5]], via: [0, 1, 0, 1, 0, 1, 0, 1], still: 2, cam: [30, 8], props: last(eq) }; },
  'arnold-press': () => { const m = { arms: { at: [.37, 1.6, .09], el: [1, -1, .1], hand: { ax: [-.3, 0, -1] }, shrug: 4 } }, p = pose(lehnbank, { arms: { in: 'c', at: [.14, 1.45, .23], el: [.2, -1, .5], hand: { ax: [1, 0, 0], frei: 1 } } }); return { keys: [p, m, ueber(p, hoch('db')), m], time: [[.25, .55], [0, .55], [.2, .65], [0, .65]], via: [0, 1, 0, 1], still: 1, cam: [40, 10], props: [incline(80), dumbbells()] }; },
  'z-press': eq => (eq === 'kb' ? druck1(pose(boden, { armR: { at: [-.36, .02, .1], el: [-.5, .3, -1], hand: { flat: [-.3, 0, 1], palm: [0, -1, 0] } } }), last('kb'), [46, 14], { eq }) : druck(eq, boden, [46, 14])),
  'push-press': eq => schwung(eq), 'push-jerk': eq => schwung(eq, true), 'split-jerk': ausfallstoss,
  'half-kneeling-overhead-press': eq => druck1(pose(halbkniend, huefte), [mat(-.65, .6), last(eq)], [52, 10], { eq }),
  'tall-kneeling-overhead-press': eq => (eq === 'kb' ? druck1(pose(knien, huefte), [mat(-.7, .4), last(eq)], [42, 10], { eq }) : druck(eq, knien, [42, 10], { props: [mat(-.7, .4)] })),
  'landmine-press': () => { const l = landmine1(); return { ...l, props: [l.props, drehpunkt([.21, 0, 1.95])] }; }, 'two-hand-landmine-press': landmine2, 'viking-press': viking,
  'bottoms-up-press': () => druck1(pose(fest, huefte), kugel('L', 'up'), [36, 8], { unten: { in: 'c', at: [.25, 1.47, .155], el: [.3, -1, .25], hand: { ax: [-.35, 0, -1], frei: 1 } }, mitte: { at: [.34, 1.68, .13], hand: { ax: [-.6, 0, -.85] } }, oben: { hand: { ax: [-.8, 0, -.6] } } }),
  'bradford-press': () => { const a = { in: 'c', at: [.36, 1.44, .16], el: [.5, -1, .3], hand: 'over' }, o = { lean: -1, arms: { at: [.36, 1.86, .035], el: [1, -.8, 0], shrug: 8 } }, v = { lean: -5, nod: -8, arms: { at: [.36, 1.68, .19], el: [.8, -.9, .3], shrug: 4 } }, h = { nod: 12, flex: 2, arms: { at: [.36, 1.69, -.115], el: [.9, -.9, -.1], shrug: 4 } }; // knapp über den Kopf, vorne und hinten im Bogen daran vorbei
    return { keys: [pose(fest, { arms: a }), v, o, h, { nod: 14, flex: 3, arms: { at: [.36, 1.47, -.13], el: [.7, -1, -.15] } }, h, o, v], time: [[.15, .42], [0, .4], [0, .4], [0, .42], [.15, .42], [0, .4], [0, .4], [0, .42]], via: [0, 1, 1, 1, 0, 1, 1, 1], still: 2, cam: [58, 10], props: barbell() }; },
  'paused-overhead-press': eq => druck(eq, fest, [40, 8], { ruhe: 1.4 }),
  'overhead-pin-press': () => { const d = druck('bb', fest, [46, 10], { ruhe: .8, start: { arms: { at: [.29, 1.5, .165] } } }), y = loese(d.keys[0]).s.J.L.grip[1]; return { ...d, props: [barbell({ half: 1 }), ablage(y)] }; },
});
// ── Handstand und Pike ── Hände bei z = 0, Finger nach +z (Wandseite); kopfüber zeigt das Gesicht nach −z
const auf = (x = .22, z = 0) => ({ at: [x, 0, z], el: [.55, .1, -1], hand: { flat: [.12, 0, 1], palm: [0, -1, 0] } }), beinhoch = { thigh: [.05, -1, 0], bend: 3, toes: 48 };
const hand0 = { pos: [0, 1.05, .05], lean: 183, nod: -14, arms: { ...auf(), shrug: 14 }, legs: beinhoch };
const wandstand = { ...hand0, lean: 191, want: { elbow: 172, 'z:heel': 36 }, free: ['y', 'z'] }, wandtief = { lean: 188, pos: [0, .74, .12], nod: -24, arms: { shrug: 0 }, want: { 'low:head': .5, 'z:heel': 35.5, elbow: 78 }, free: ['y', 'z', 'lean'] };
const hspu = () => ({ keys: [wandstand, wandtief], time: [[.3, 1.4], [.15, 1.1]], cam: [118, 8], props: [wall(.42, 1.05)] });
const pike = (h, fz, lean, zs, zh) => ({ keys: [{ pos: [0, .9, -.45], lean, flex: 6, nod: 14, arms: auf(.23), legs: { at: [.1, h, fz], heel: 52, knee: [0, -.3, 1] }, want: { elbow: 171, knee: 170, 'z:shoulder': zs }, free: ['y', 'z', 'lean'] }, { pos: [0, .72, -.2], lean: lean - 6, nod: -16, want: { 'low:head': 1.5, 'z:head': zh, knee: 168 }, free: ['y', 'z', 'lean'] }], time: rep(1.3, .1, .9, .3), cam: [66, 10], props: h ? step(h, fz - .02, .2, .32) : [] });
const negativer = () => {
  const hoch0 = { ...wandstand, legs: { ...beinhoch } }, { p } = loese(hoch0);
  return { keys: [p, wandtief, { pos: [0, .66, -.1], lean: 158, nod: -20, arms: { shrug: 0 }, legs: { thigh: [.1, -.2, 1], bend: 80, toes: 20 }, want: { 'low:head': 1, elbow: 85 }, free: ['y', 'z'] },
    { pos: [0, .78, -.36], lean: 138, nod: 6, legs: { thigh: [.1, .55, 1], bend: 30, toes: -12 }, want: { elbow: 160, 'low:feet': .2, 'z:shoulder': -14 }, free: ['y', 'z', 'lean'] },
    { pos: [0, .95, -.12], lean: 165, nod: 0, legL: { thigh: [.05, -1, .25], bend: 12 }, legR: { thigh: [-.05, -.25, 1], bend: 45, toes: 30 }, want: { elbow: 170 }, free: ['y'] }],
    time: [[.5, 3], [.15, .5], [0, .6], [.35, .55], [0, .5]], via: [0, 0, 1, 0, 1], still: 1, cam: [114, 8], props: [wall(.42, 1.05)] }; };
/** Wall Walk: Füsse links von uns an der Wand (−z), Kopf weg von der Wand; Hände und Füsse wechseln sich ab */
const wandlauf = () => { const W = 0, N = 9, g = { shrug: 6 }, stufe = i => { const lean = i ? 76 + (i - 1) * 13.2 : 72, y = 54.5 + i * .3, { p, s } = loese({ pos: [0, .3 + i * .08, .9 - i * .09], lean, nod: -14, arms: { up: [.1, 0, 1] }, legs: { thigh: [.05, -1, 0], bend: 3, toes: 12 }, want: { 'y:shoulder': y, 'z:toe': W * 100 + 1 }, free: ['y', 'z'] });
    const z = s.J.L.shoulder[2] - .01, d = i && i < N - 1 ? .055 : 0, links = i % 2 === 1, fuss = (sd, frei) => ({ ['leg' + sd]: { thigh: [sd === 'L' ? .05 : -.05, -1, frei ? .22 : 0], bend: frei ? 28 : 3, toes: 12 } }), hand = (sd, vor) => ({ ['arm' + sd]: { ...g, at: [sd === 'L' ? .2 : -.2, d && vor ? .035 : 0, z + (d && vor ? -d : d)], el: [sd === 'L' ? .5 : -.5, .2, -1], hand: { flat: [0, 0, 1], palm: [0, -1, 0] } } });
    return { pos: p.pos, lean, nod: -14, ...hand('L', links), ...hand('R', !links), ...fuss('L', d && !links), ...fuss('R', d && links) }; };
  const k = Array.from({ length: N }, (_, i) => stufe(i)), keys = [...k, ...k.slice(1, -1).reverse()], steht = i => i === 0 || i === N - 1;
  return { keys, time: keys.map((_, i) => (i === 0 ? [.4, .45] : i === N - 1 ? [.9, .45] : [0, .45])), via: keys.map((_, i) => (steht(i) ? 0 : 1)), still: 5, cam: [66, 12], props: [wall(-.03, 1.05)] }; };
const kraehe = () => ({ keys: [{ pos: [0, .42, -.34], lean: 49, flex: 43, nod: -36, arms: { at: [.19, 0, .14], el: [.75, .25, -1], hand: { flat: [.15, 0, 1], palm: [0, -1, 0] } }, legs: { in: 'w', thigh: [.55, -.01, .8], bend: 129, knee: [.4, .8, .5], toes: 5 }, want: { 'low:feet': 0 }, free: ['y'] },
  { pos: [0, .56, -.12], lean: 92, flex: 42, nod: -58, legs: { thigh: [.42, -.55, .42], bend: 142, knee: [.5, 0, 1], toes: 55 }, want: { elbow: 98 }, free: ['y'] }], time: [[.3, 1.1], [1.8, 1.1]], cam: [58, 12] });

// ── Seitheben ──
// Die Arme steigen rund 25 Grad vor der Körperebene, dort liegt das Schulterblatt. Weiche Ellbogen (rund 20 Grad), oben bleiben die Oberarme knapp unter der Waagrechten
const haeng = { up: [.13, -1, .06], bend: 16, el: [0, 0, -1], hand: 0 }, waag = { up: [1, -.19, .46], bend: 22, el: [.2, 0, -1] };
const seit = (p, props, cam = [30, 10], { a = haeng, b = waag, zeit = rep(.9, .15, 1.3, .2), ...mehr } = {}) => ({ keys: [pose(p, { arms: a }), { arms: b }], time: zeit, cam, props, ...mehr });
const seit1 = (p, props, cam = [24, 10], { a = haeng, b = waag, ...mehr } = {}) => ({ keys: einseitig(p, a, b), time: rep(.9, .15, 1.3, .2), cam, props, ...mehr });
const hocker = [box([0, .415, 0], [.16, .035, .2]), box([0, .2, 0], [.035, .19, .035]), box([0, .02, 0], [.2, .02, .2])];
const seitmaschine = () => { const a = { up: [.24, -1, 0], bend: 90, el: [0, 0, -1], hand: 0 }, p = pose(sit(.5, .42, .17), { arms: a }), { s } = loese(p), pol = sd => { const g = sd === 'L' ? 1 : -1, f = `upperarm02.${sd}`, J = s.J[sd], u = V.norm(V.sub(J.elbow, J.shoulder)), n = [g * -u[1] * g, u[0] * g, 0], out = V.mul([Math.abs(n[0]) * g, Math.abs(u[0]), 0], 1), w = v => inRahmen(s, f, v), abs = v => V.add(w(v), rig.bones[rig.I[f]].h.map(() => 0)); const e = V.add(V.add(J.shoulder, V.mul(u, .23)), V.mul(out, .085)), d = [J.shoulder[0], J.shoulder[1], -.27];
    return [cyl(abs(V.add(e, [0, 0, -.06])), abs(V.add(e, [0, 0, .13])), .045, { f }), cyl(abs(V.add(e, [0, 0, -.05])), abs([e[0], e[1], -.27]), .017, { f }), cyl(abs([e[0], e[1], -.27]), abs(d), .02, { f })]; };
  const y = s.J.L.shoulder[1], x = s.J.L.shoulder[0]; return seit(p, [lehne(.5, -.125, .6), pol('L'), pol('R'), cyl([-x - .05, y, -.3], [x + .05, y, -.3], .03), cyl([0, .03, -.3], [0, y, -.3], .03)], [34, 12], { a, b: { up: [1, .0, 0], el: [0, 0, -1] } }); };
const angelehnt = eq => { const x = -.455, p = { pos: [.17, .9, 0], roll: -19, tilt: 10, legL: { at: [-.06, 0, 0], out: 6 }, legR: { at: [-.2, 0, 0], out: 6 }, armR: { at: [x, 1.2, .03], el: [0, -1, -.3], hand: { ax: [0, 1, 0] } }, want: { kneeR: 173 }, free: ['y'] };
  return seit1(p, [cyl([x, 0, .03], [x, 2, .03], .022), box([x, .02, .03], [.15, .02, .15]), eq === 'd1' ? dumbbells('L') : zug([x - .02, .2, .16], 'L').filter(s => s.k !== 'box')], [22, 10], { a: { ...haeng, in: 'w', up: [.1, -1, .06], el: [0, 0, -1] }, b: { up: [1, -.12, .4] }, anchored: true }); };
const schraegseit = () => { const w = 42, a = w * Math.PI / 180, d = [-Math.cos(a), Math.sin(a), 0], n = [Math.sin(a), Math.cos(a), 0], H = [0, .66, 0], c = V.add(V.add(H, V.mul(n, -.2)), V.mul(d, .27));
  return seit1({ pos: H, roll: 90 - w, tilt: -12, legL: { at: [.52, 0, .16], out: 8 }, legR: { at: [.46, 0, -.12], out: 8 }, armR: { up: [-.25, -.25, 1], bend: 70, el: [-.6, -1, 0], grip: 'loose' }, want: { kneeL: 160 }, free: ['y'] }, [box(c, [.36, .035, .16], { r: [0, 0, -w] }), cyl([c[0], .03, 0], [c[0], c[1] - .04, 0], .03), box([c[0] - .28, .02, 0], [.028, .02, .2]), box([c[0] + .28, .02, 0], [.028, .02, .2]), box([c[0], .04, 0], [.3, .02, .025]), dumbbells('L')], [18, 14], { a: { ...haeng, up: [.12, -1, .3] }, b: { up: [1, -.17, .34] } }); };

// ── Frontheben ──
const vornab = { up: [.06, -1, .3], bend: 14, el: [1, 0, 0], hand: 0 }, vornauf = { up: [.06, -.08, 1] };
const front = eq => { const w = { db: .02, bb: .06, pl: -.07, ca: -.02, ba: .02, kb: -.27 }[eq], a = { ...vornab, up: [w, -1, eq === 'kb' ? .5 : eq === 'db' ? .3 : .17], ...(eq === 'pl' ? { hand: 90 } : eq === 'bb' || eq === 'ca' ? { hand: 'over' } : {}) };
  const ge = { db: () => dumbbells(), bb: () => barbell({ plate: .13 }), pl: () => plate('bar', [0, 1, 0], .18), kb: () => kettlebellTwo('hang'), ba: () => [fussband('L'), fussband('R')], ca: () => [zug([0, .2, -.95], 'bar'), cyl([-.27, 0, 0], [.27, 0, 0], .015, { f: 'bar' })] }[eq]();
  return { keys: [pose(stand(eq === 'ca' ? .2 : .14, 10), { arms: a }), { lean: -2, arms: { up: [w, eq === 'kb' ? .12 : -.07, 1] } }], time: rep(.9, .15, 1.3, .2), cam: [48, 10], props: ge, anchored: eq === 'ca' }; };

// ── Aufrechtes Rudern ──
const aufrecht = eq => { const x = { bb: .24, db: .2, ez: .17, ca: .19, kb: .05, ba: .17, sm: .24 }[eq], bar = /bb|ez|ca|sm/.test(eq), z = { kb: .24, db: .19 }[eq] || .165;
  const ge = { bb: () => barbell(), db: () => dumbbells(), ez: () => ezBar(), ca: () => [zug([0, .2, .75], 'bar'), cyl([-.27, 0, 0], [.27, 0, 0], .015, { f: 'bar' })], kb: () => kettlebellTwo('hang'), ba: () => [fussband('L'), fussband('R')], sm: () => smith(z) }[eq]();
  return { keys: [pose(stand(.14, 10), { arms: { at: [x, .84, z], el: [1, .1, -.1], hand: bar ? 'over' : { ax: [-1, 0, 0] } }, want: { elbow: 168 }, free: ['arms.at.1'] }), { arms: { at: [x, 1.2, z], el: [1, .5, -.05], shrug: 9 } }], time: rep(.9, .15, 1.2, .2), cam: [38, 10], props: ge, anchored: eq === 'ca' }; };

// ── Rotatorenmanschette ── Oberarm ruht, der Unterarm zeigt nach −el
const dreh = (p, up, von, nach, props, cam, mehr) => ({ keys: einseitig(p, { up, bend: 90, el: V.mul(von, -1), hand: 0 }, { el: V.mul(nach, -1) }), time: rep(1, .25, 1.3, .25), cam, props, ...mehr });
const zugart = (eq, at) => (eq === 'ca' ? zug(at, 'L') : pfosten(at, 'L'));
const ellbogenAufKnie = () => { const u = { pos: [0, .54, 0], lean: 14, flex: 26, nod: -8, legL: { at: [.15, .45, .53], out: 6 }, legR: { at: [-.32, 0, .3], out: 22 }, armR: { at: [-.34, .53, .2], el: [-1, .1, -.8], hand: { flat: [-.2, -.15, 1], palm: [0, -1, -.15] } }, want: { 'low:glutes': 43.5 }, free: ['y'] }; const { p, s } = loese(u), k = V.add(s.J.L.knee, [0, .068, .01]); let best = null;
  for (let l = -12; l < 25; l++) for (let f = 0; f < 35; f += 5) { const c = compile({ ...p, lean: l, flex: f }), q = solve(rig, c.a, modeOf(c.m)), e = Math.abs(V.len(V.sub(k, q.J.L.shoulder)) - .272); const g = e + (Math.abs(l) + f) * 3e-4 + (k[2] < q.J.L.shoulder[2] + .1 ? 1 : 0); if (!best || g < best[0]) best = [g, l, f, V.norm(V.sub(k, q.J.L.shoulder))]; }
  return dreh({ ...p, lean: best[1], flex: best[2] }, best[3], [-.85, -.35, .3], [.4, 1, .25], [bench({ head: -.45, foot: .72, w: .2 }), dumbbells('L')], [40, 12], {}); };

Object.assign(uebungen, {
  'pike-push-up': () => pike(0, -.78, 146, -16, 9), 'elevated-pike-push-up': () => pike(.45, -.8, 158, -4, 13), 'wall-handstand-push-up': hspu, 'negative-handstand-push-up': negativer,
  'freestanding-handstand-push-up': () => ({ keys: [{ ...hand0, want: { elbow: 172 }, free: ['y'] }, { pos: [0, .76, .1], lean: 178, flex: -10, nod: -20, arms: { shrug: 0 }, legs: { thigh: [.05, -1, -.12] }, want: { 'low:head': .5, elbow: 78 }, free: ['y', 'z'] }], time: [[.4, 1.4], [.15, 1.1]], cam: [62, 8] }),
  'wall-handstand-hold': () => ({ keys: [wandstand], cam: [118, 8], props: [wall(.42, 1.05)] }),
  'chest-to-wall-handstand': () => ({ keys: [{ ...hand0, lean: 174, nod: -8, want: { elbow: 172, 'z:toe': -21 }, free: ['y', 'z'] }], cam: [58, 8], props: [wall(-.24, 1.05)] }),
  'freestanding-handstand': () => ({ keys: [{ ...hand0, lean: 180, pos: [0, 1.05, .04], legs: { ...beinhoch, toes: 60 }, want: { elbow: 172 }, free: ['y'] }], cam: [52, 8] }),
  'wall-walk': wandlauf, 'crow-pose': kraehe,
  'overhead-hold': eq => (eq === 'kb' ? { keys: [pose(fest, huefte, { armL: { ...rack('kb'), ...hoch('kb') } }, ueber(pose(fest, huefte, { armL: rack('kb') }), hoch('kb'), steil, 'armL'))], side: 'L', cam: [34, 8], props: last('kb') } : { keys: [pose(fest, { arms: rack(eq) }, ueber(pose(fest, { arms: rack(eq) }), hoch(eq), steil))], cam: [34, 8], props: last(eq) }),

  'lateral-raise': eq => (eq === 'ma' ? seitmaschine() : seit(stand(.12, 8), eq === 'db' ? dumbbells() : eq === 'ba' ? [fussband('L'), fussband('R')] : [zug([-1.1, .2, .2], 'L'), zug([1.1, .2, .2], 'R')], [30, 10], { anchored: eq === 'ca', ...(eq === 'ca' ? { a: { ...haeng, up: [.05, -1, .22] } } : {}) })),
  'seated-lateral-raise': () => seit(pose(sit(.45, .4, .13), {}), [hocker, dumbbells()], [30, 10], { a: { ...haeng, up: [.24, -1, -.04] } }),
  'single-arm-lateral-raise': eq => seit1(pose(stand(.12, 8), huefte), eq === 'd1' ? dumbbells('L') : eq === 'ba' ? fussband('L') : zug([-1, .2, .2], 'L'), [24, 10], eq === 'ca' ? { a: { ...haeng, up: [-.02, -1, .24] }, anchored: true } : {}),
  'leaning-lateral-raise': angelehnt, 'incline-lateral-raise': schraegseit,
  'side-lying-lateral-raise': () => seit1(seitlage(), [mat(-.35, .5, .95), dumbbells('L')], [22, 16], { a: { ...haeng, up: [.2, -1, .04], bend: 6 }, b: { up: [1, -.32, .2], bend: 6 } }),
  'chest-supported-lateral-raise': () => { const b = brust(58, .9); return seit(b.p, [b.props, dumbbells()], [38, 14], { a: { ...haeng, in: 'w', up: [.08, -1, 0] }, b: { up: [1, -.17, .3] } }); },
  'bent-arm-lateral-raise': () => seit(stand(.12, 8), dumbbells(), [34, 12], { a: { ...haeng, up: [.12, -1, .02], bend: 88 }, b: { up: [1, -.17, .36], bend: 88 } }),
  'lateral-raise-partials': () => seit(stand(.12, 8), dumbbells(), [28, 10], { b: { up: [.62, -1, .3], bend: 18 }, zeit: rep(.55, .05, .65, .1) }),
  'full-range-lateral-raise': () => { const m = { arms: { up: [1, .05, .36], hand: 60, shrug: 4 } }; return { keys: [pose(stand(.12, 8), { arms: haeng }), m, { arms: { up: [.22, 1, .06], bend: 10, el: [.5, 0, -1], hand: 110, shrug: 14 } }, m], time: [[.25, .75], [0, .75], [.15, .9], [0, .9]], via: [0, 1, 0, 1], still: 2, cam: [26, 10], props: dumbbells() }; },

  'front-raise': front,
  'alternating-front-raise': () => { const sp = (a, s) => ({ ...a, up: [a.up[0] * s, a.up[1], a.up[2]], ...(a.el ? { el: [a.el[0] * s, a.el[1], a.el[2]] } : {}) }), a = { ...vornab, up: [.04, -1, .3] }, b = { up: [.03, -.08, 1] }; return { keys: [pose(stand(.14, 10), { armL: a, armR: sp(a, -1) }), { armL: b }, {}, { armR: sp(b, -1) }], time: [[.1, .85], [.1, 1.05], [.1, .85], [.1, 1.05]], cam: [42, 10], props: dumbbells() }; },
  'single-arm-front-raise': eq => ({ keys: einseitig(pose(stand(.14, 10), huefte), { ...vornab, up: [.06, -1, eq === 'ca' ? -.02 : .3] }, vornauf), time: rep(.9, .15, 1.3, .2), cam: [52, 10], anchored: eq === 'ca', props: eq === 'ca' ? zug([.32, .2, -.95], 'L') : dumbbells('L') }),
  'incline-front-raise': () => ({ keys: [pose(lehnen(48, { at: [.2, 0, .42], out: 10 }), { arms: { ...vornab, in: 'w', up: [.3, -1, -.06] } }), { arms: { up: [.16, .5, 1] } }], time: rep(1, .15, 1.4, .2), cam: [62, 12], props: [incline(48), dumbbells()] }),
  'upright-row': aufrecht,

  'standing-external-rotation': eq => dreh(pose(stand(.12, 8), locker), [.14, -1, .04], [-.8, 0, .6], [.8, 0, .6], zugart(eq, [-1.05, 1.08, .32]), [22, 22], { anchored: true }),
  'standing-internal-rotation': eq => dreh(pose(stand(.12, 8), locker), [.14, -1, .04], [.8, 0, .6], [-.8, 0, .6], zugart(eq, [1.15, 1.08, .32]), [22, 22], { anchored: true }),
  'seated-external-rotation': ellbogenAufKnie,
  'side-lying-external-rotation': () => dreh(seitlage(), [.16, -1, .05], [-.45, 0, .9], [.9, 0, .45], [mat(-.35, .5, .95), dumbbells('L')], [26, 18]),
  '90-90-external-rotation': eq => dreh(pose(stand(.13, 8), huefte), [1, .0, .04], [0, -.1, 1], [0, 1, -.05], eq === 'd1' ? dumbbells('L') : zugart(eq, [.46, 1.15, 1.35]), [58, 12], { anchored: eq !== 'd1' }),
  'cuban-press': eq => { const bar = eq === 'bb', H = bar ? 'over' : 0, a = { up: [bar ? .55 : .2, -1, .16], bend: bar ? 6 : 10, el: [1, 0, 0], hand: H, ...(bar ? {} : { up: [.2, -1, .34] }) }, zieh = { arms: { up: [1, 0, .06], bend: 90, el: [0, 1, 0] } }, vor = { arms: { up: [1, 0, .06], bend: 90, el: [0, 0, -1] } }, hochw = { arms: { up: [1, 0, .06], bend: 90, el: [0, -1, -.08] } }, oben = { arms: { up: [bar ? .52 : .32, 1, .02], bend: bar ? 8 : 16, el: [1, -.2, 0], shrug: 12 } };
    return { keys: [pose(stand(.14, 10), { arms: a }), zieh, vor, hochw, oben, hochw, vor, zieh], time: [[.2, .8], [.1, .4], [0, .4], [.1, .8], [.2, .9], [.05, .45], [0, .45], [.05, .8]], via: [0, 0, 1, 0, 0, 0, 1, 0], still: 3, cam: [34, 12], props: bar ? barbell({ plate: .1, half: .85 }) : dumbbells() }; },
  'wall-slide': () => ({ keys: [{ pos: [0, .9, 0], nod: 4, legs: { at: [.13, 0, .2], out: 8 }, arms: { up: [.9, -.42, -.12], bend: 112, el: [0, -1, .12], hand: 0, grip: 'flat' }, want: { knee: 168 }, free: ['y'] }, { arms: { up: [.42, 1, -.1], bend: 22, el: [1, -.3, .1], shrug: 8 } }], time: rep(1.3, .2, 1.4, .3), cam: [36, 10], anchored: true, props: [wall(-.125, 1.1, .8)] }),
});
export default uebungen;
