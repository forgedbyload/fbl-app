// Hüftbeuge und Hüftstreckung: Kreuzheben, Swings, Hip Thrust, Hüftbrücke, Rückenstrecken, Beinbeuger, Get-up und Kondition.
import { V, solve } from '../../../src/engine/pose.js';
import { ball, band, barbell, bench, box, cable, com, compile, cyl, dumbbells, kettlebell, kettlebellTwo, landmine, modeOf, oneDumbbell, pose, rep, rig, ring, rope, settle, smith, stand, step, straightHandle, trapBar } from '../lib.mjs';
const weg = l => l.flat(9).map(s => ({ ...s, o: 1 })), phase = (l, a, b) => l.flat(9).map(s => ({ ...s, on: [a, b] }));
const V0 = [0, 0, 1], VOR = { ax: V0 };           // Daumen nach vorne: neutraler Griff neben dem Körper
/** Band unter beiden Füssen, je Seite zwei Stränge bis zum Ziel (Vorgabe: Hand) */
const fussband = (x, ziel = s => [s, 0, 0, 0]) => ['L', 'R'].flatMap(s => [-.06, .06].flatMap(d => band(['w', (s === 'L' ? 1 : -1) * (x + d), .012, .05], ziel(s)))).concat(box([0, .008, .05], [x + .06, .008, .02]));
/** Griffweite, Griffart und Gerät je Kürzel. z ist die Bahn vor dem Schienbein, tief die Griffhöhe am Boden. */
const LAST = {
  bb: () => ({ x: .25, hand: 'over', z: .105, oben: .13, tief: .19, p: barbell() }),
  tb: () => ({ x: .33, hand: VOR, z: .04, oben: .03, tief: .19, p: trapBar() }),
  db: () => ({ x: .3, hand: VOR, z: .06, oben: .03, tief: .16, p: dumbbells() }),
  kb: () => ({ x: .045, hand: 'over', z: .09, oben: .15, tief: .215, p: kettlebellTwo('hang') }),
  k2: () => ({ x: .3, hand: VOR, z: .05, oben: .03, tief: .21, p: [kettlebell('L'), kettlebell('R')] }),
  sm: () => ({ x: .25, hand: 'over', z: .125, oben: .125, tief: .19, p: smith(.125) }),
  d1: () => ({ x: .03, hand: VOR, z: .09, oben: .15, tief: .31, p: oneDumbbell('y', [0, -.15, 0]) }),
  ba: () => ({ x: .25, hand: VOR, z: .08, oben: .05, tief: .2, p: fussband(.13) }),
};

/** Haltung zwischen zwei Haltungen, danach neu eingepasst: hält Hände und Körper auf derselben Bahn. */
const misch = (a, b, t) => (typeof a === 'number' && typeof b === 'number' ? a + (b - a) * t : Array.isArray(a) && Array.isArray(b) ? a.map((x, i) => misch(x, b[i], t)) : a && b && typeof a === 'object' && typeof b === 'object' ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, k in a && k in b ? misch(a[k], b[k], t) : a[k] ?? b[k]])) : a ?? b);
const fest = p => { const r = settle(p); if (r._rest) console.log('Einpassen:', r._rest); delete r._rest; return r; };
const ohne = ({ want, free, ...p }) => p; // ohne Bedingungen, damit sie nicht in die nächste Haltung wandern
const zw = (a, b, t, o = {}) => fest(pose(misch(fest(a), fest(b), t), o));

// ── Kreuzheben ── Start am Boden, über Kniehöhe in den Stand und auf demselben Weg zurück
// Die Haltungen dazwischen sind einzeln eingepasst, damit die Arme gestreckt bleiben und die Stange am Bein entlang läuft. pro: Die Schulterblätter geben unter der Last nach.
const heben = (eq, { breit = .13, out = 10, knie = 94, x, h = 0, start, last, mitte = 142, com: vor = -2, cam = [58, 8], dazu = [], stopp = 0, flex = 0 } = {}) => {
  const l = { ...LAST[eq](), ...last }, gx = x ?? l.x, y0 = start ?? l.tief, arm = (y, z, pro = 0) => ({ arms: { at: [gx, y, z], el: [.5, 0, -1], hand: l.hand, pro } }), frei = ['y', 'z', 'lean'];
  const want = (knee, elbow = 171) => ({ want: { elbow, com: vor, knee }, free: frei }), vorn = l.oben > .1 ? 1 : 0;
  const unten = fest(pose({ pos: [0, .56 + h, -.2], lean: 48, nod: -26, flex, legs: { at: [breit, h, 0], out } }, arm(y0, l.z, 10), want(knie)));
  const mitt = fest(pose(unten, { pos: [0, .74 + h, -.2], lean: 48, nod: -20, flex: 0 }, arm(Math.max(.47 + h, y0 + .06), l.z + vorn * .025, 8), want(mitte)));
  const hoch = fest(pose(unten, { pos: [0, .86 + h, -.1], lean: 25, nod: -10, flex: 0 }, arm(Math.max(.66 + h, y0 + .1), l.z * .3 + l.oben * .7 + (vorn && eq !== 'sm' ? .012 : 0), 4), want((mitte + 172) / 2)));
  const oben = fest(pose(unten, { pos: [0, .925 + h, 0], lean: 0, nod: 0, flex: 0 }, arm(.78 + h, l.oben), { want: { elbow: 171, knee: 172 }, free: ['y', 'arms.at.1'] }));
  const v = zw(unten, mitt, .5, want((knie + mitte) / 2)), m = zw(mitt, hoch, .5, want((mitte * 3 + 172) / 4)), o = zw(hoch, oben, .5, { want: { elbow: 171, knee: (mitte + 516) / 4 }, free: ['y', 'arms.at.1'] });
  if (stopp) { const halt = fest(pose(unten, { pos: [0, .68 + h, -.2], lean: 48, nod: -22, flex: 0 }, arm(.38 + h, l.z + .02, 9), want(130))), auf = zw(unten, halt, .5, want((knie + 130) / 2)); return { keys: [unten, auf, halt, m, hoch, o, oben, o, hoch, m, mitt, v], time: [[.25, .28], [0, .3], [stopp, .32], [0, .14], [0, .14], [0, .18], [.35, .2], [0, .17], [0, .16], [0, .16], [0, .26], [0, .3]], via: [0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1], still: 2, cam, props: [l.p, dazu] }; }
  return { keys: [unten, v, mitt, m, hoch, o, oben, o, hoch, m, mitt, v], time: [[.36, .34], [0, .22], [0, .14], [0, .13], [0, .13], [0, .2], [.35, .22], [0, .17], [0, .16], [0, .16], [0, .26], [0, .32]], via: [0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1], still: 0, cam, props: [l.p, dazu] };
};
const koffer = eq => { // Last nur links, rechter Arm hängt frei
  const s = heben(eq === 'd1' ? 'db' : 'k2', { last: { p: eq === 'd1' ? dumbbells('L') : kettlebell('L') }, cam: [35, 8] });
  s.keys.forEach(k => { k.armR = { grip: 'loose' }; }); return s;
};
const landmineHeben = () => {
  const s = heben('kb', { breit: .2, out: 18, x: .035, last: { z: .13, oben: .17, tief: .2 }, cam: [62, 10] });
  s.props = [weg(landmine([0, .03, 1.95])), [cyl([0, -.02, .09], [0, -.035, .14], .16, { f: 'mid' }), cyl([0, .01, -.05], [0, -.06, .3], .022, { f: 'mid' })]]; return s;
};

// ── Rumänisches Kreuzheben ── Beginn im Stand, Knie bleiben fast gleich, Hüfte nach hinten
const RDL = {
  bb: {}, sm: { p: () => smith(.13), z: [.13, .13, .13] }, db: { x: .19, hand: 'over', z: [.17, .165, .125], p: dumbbells }, kb: { x: .045, y: [.76, .36], z: [.16, .15, .12] }, k2: { x: .16, hand: 'over', z: [.2, .175, .13] },
  tb: { z: [.03, .035, .04], y: [.78, .34] }, d1: { x: .035, hand: { ax: [0, .2, 1] }, y: [.78, .44], z: [.16, .15, .12] }, ca: { x: .2, p: () => [cable([0, .25, 1.15], 'bar'), straightHandle()], z: [.15, .2, .18] }, ba: { x: .17, hand: 'over', p: () => fussband(.13), z: [.14, .14, .12] },
};
const rdl = (eq, { knie = 153, y, halt = .15, legs = {}, breit = .12, out = 8, cam = [62, 8], tempo = 1, flex = 0, vorn } = {}) => {
  const g = RDL[eq], l = LAST[eq]?.() || { hand: 'over' }, x = g.x ?? l.x, Y = [g.y?.[0] ?? .78, y ?? g.y?.[1] ?? .35], Z = (g.z || [.135, .145, .105]).map((z, i) => (vorn && eq === 'db' && !i ? z + .03 : z)), hand = g.hand || l.hand, frei = ['y', 'z', 'lean'];
  const arm = (h, z) => ({ arms: { at: [x, h, z], el: [.5, 0, -1], hand } }), kn = vorn ? 'kneeL' : 'knee', k = vorn ? [168, 158, 150] : [168, (168 + knie) / 2, knie], want = (knee, c = 0) => ({ want: { elbow: 171, com: vorn ? 7 : c, [kn]: knee }, free: frei });
  const oben = pose({ pos: [0, .925, 0], legs: { at: [breit, 0, 0], out } }, legs, arm(Y[0], Z[0]), { want: { elbow: 171, [kn]: k[0] }, free: ['y', 'arms.at.1'] });
  const mitte = pose({ pos: [0, .87, -.12], lean: 32, nod: -8 }, arm(Y[1] + (Y[0] - Y[1]) * .68, Z[1]), want(k[1]));
  const unten = pose({ pos: [0, .8, -.24], lean: 74, nod: -10, flex }, arm(Y[1], Z[2]), want(k[2]));
  const u = pose(ohne(oben), unten), m = pose(ohne(oben), mitte), a = zw(oben, m, .5, { want: { elbow: 171, [kn]: (k[0] + k[1]) / 2 }, free: ['y', 'lean'] }), b = zw(m, u, .5, want((k[1] + k[2]) / 2)); // Zwischenhaltungen halten Arme gestreckt und Last am Bein
  return { keys: [oben, a, mitte, b, unten, b, mitte, a], time: [[.3, .3 * tempo], [0, .26 * tempo], [0, .32 * tempo], [0, .42 * tempo], [halt, .36], [0, .24], [0, .18], [0, .24]], via: [0, 1, 1, 1, 0, 1, 1, 1], still: 4, cam, props: [(g.p || (() => l.p))()] };
};
const bstand = eq => rdl(eq, { vorn: 1, legs: { legL: { at: [.09, 0, .03], out: 4 }, legR: { at: [-.11, 0, -.23], out: 4, heel: 50 } }, cam: [66, 8] });

// ── Good Morning ── Last auf dem oberen Rücken
const AUFLAGE = { f: 'spine01', at: [0, 1.47, -.075] }, gurt = { arms: { in: 'c', at: [.36, 1.47, -.07], el: [.2, -1, -.35], hand: 'over' } };
const goodMorning = eq => {
  const arm = eq === 'ba' ? { arms: { in: 'c', at: [.12, 1.27, .2], el: [.15, -1, -.2], hand: { ax: [-.3, 1, -.2] } } } : gurt, nk = eq === 'sm' ? { 'z:neck': 5 } : { com: 1 };
  const oben = pose(stand(.17, 12), arm, { want: { knee: 168, ...(eq === 'sm' ? nk : {}) }, free: eq === 'sm' ? ['y', 'z'] : ['y'] });
  const unten = { pos: [0, .84, -.22], lean: eq === 'sm' ? 62 : 72, nod: -12, want: { knee: eq === 'sm' ? 148 : 152, ...nk }, free: ['y', 'z'] }, p = { bb: () => barbell(AUFLAGE), sm: () => smith(.02, AUFLAGE), ba: () => [fussband(.17, s => ['spine01', s === 'L' ? .1 : -.1, 1.47, -.04]), cyl([-.1, 1.475, -.07], [.1, 1.475, -.07], .016, { f: 'spine01' })] }[eq]();
  // Multipresse: die geführte Stange trägt mit, darum darf der Schwerpunkt hinter den Füssen liegen
  return { keys: [oben, unten], time: rep(1.4, .15, 1.1, .3), cam: [62, 8], props: [p], ...(eq === 'sm' ? { ok: ['balance'] } : {}) };
};
const sitzendGM = () => ({
  keys: [pose({ pos: [0, .54, 0], legs: { at: [.36, 0, .24], out: 38 }, want: { 'low:glutes': 43.5 }, free: ['y'] }, gurt), { lean: 45, nod: -12, pos: [0, .54, 0], want: { 'low:glutes': 43.5 }, free: ['y'] }],
  time: rep(1.4, .2, 1.1, .3), cam: [58, 10], props: [bench({ head: -.95, foot: .12 }), barbell(AUFLAGE)],
});
const pullThrough = eq => {
  const at = [0, .3, -1.35], a = (y, z, x = .06) => ({ arms: { at: [x, y, z], el: [.8, 0, -.6], hand: { ax: [-.15, .6, -.8] } } }), frei = ['y', 'z', 'lean'];
  const oben = pose(stand(.22, 16), { lean: 0, nod: 0 }, a(.77, .15), { want: { elbow: 170, knee: 170 }, free: ['y', 'arms.at.1'] }), mitte = pose({ pos: [0, .85, -.12], lean: 35, nod: -8 }, a(.66, .06), { want: { elbow: 170, com: 2, knee: 158 }, free: frei }), unten = pose(stand(.22, 16), { pos: [0, .78, -.26], lean: 72, nod: -10 }, a(.56, -.13), { want: { elbow: 168, com: 2, knee: 145 }, free: frei });
  return { keys: [unten, mitte, oben, mitte], time: [[.2, .4], [0, .45], [.4, .6], [0, .6]], via: [0, 1, 0, 1], still: 0, cam: [62, 10], anchored: true, props: eq === 'ca' ? [weg(cable(at, 'mid', { handle: false })), rope(at)] : [weg([box([0, .3, -1.4], [.03, .3, .03])]), ['L', 'R'].map(s => band(['w', ...at], [s, 0, 0, 0]))] };
};
const jefferson = eq => {
  const h = .3, l = { bb: { x: .22, hand: 'over', p: barbell({ plate: .13 }) }, kb: { x: .045, hand: 'over', p: kettlebellTwo('hang') }, d1: { x: .035, hand: { ax: [0, .2, 1] }, p: oneDumbbell('y', [0, -.15, 0]) }, bw: { x: .1, hand: { flat: [0, -1, .02], palm: [0, 0, -1] }, p: [] } }[eq], a = (y, z) => ({ arms: { at: [l.x, y, z], el: [.5, 0, -1], hand: l.hand } });
  const g = (o, y, z, com = eq === 'd1' ? 2 : 1) => pose(o, a(y + h, z), { want: { elbow: 170, knee: 171, com }, free: ['y', 'z', 'arms.at.1'] });
  const v = eq === 'kb' ? .05 : eq === 'd1' ? .03 : 0, u = v ? .24 : .14;
  return { keys: [pose({ legs: { at: [.08, h, 0], out: 4 } }, g({ pos: [0, .93 + h, 0], nod: 0, legs: { at: [.08, h, 0], out: 4 } }, .77, .14 + v)), g({ pos: [0, .92 + h, -.02], nod: 42, flex: 28, lean: 2 }, .7, .17 + v * .7), g({ pos: [0, .92 + h, -.07], nod: 48, flex: 62, lean: 22 }, .48, .16), g({ pos: [0, .91 + h, -.12], nod: 40, flex: 70, lean: eq === 'bw' ? 62 : 58 }, u, .13 + v * 1.6), g({ pos: [0, .92 + h, -.07], nod: 48, flex: 62, lean: 22 }, .48, .16), g({ pos: [0, .92 + h, -.02], nod: 42, flex: 28, lean: 2 }, .7, .17 + v * .7)],
    time: [[.3, .8], [0, .9], [0, .9], [.4, .9], [0, .9], [0, .8]], via: [0, 1, 1, 0, 1, 1], still: 3, cam: [68, 6], props: [box([0, h / 2, .03], [.2, h / 2, .16]), l.p] };
};

// ── Einbeinig ── Standbein links; der Schwerpunkt wird über den Standfuss geschoben
const einbein = p => { let q; for (let i = 0; i < 6; i++) { q = fest(p); const c = compile(q), m = com(solve(rig, c.a, modeOf(c.m))), f = q.legL.at, dx = f[0] - m[0], dz = f[2] + .04 - m[2]; if (Math.hypot(dx, dz) < .003) break; p = pose(p, { pos: [p.pos[0] + dx, q.pos[1], p.pos[2] + dz] }); } return q; };
const rdl1 = (eq, stuetze) => {
  const st = { legL: { at: [.05, 0, 0], out: 3 }, legR: { thigh: [-.03, -1, .04], bend: 48, toes: 12 } }, haengt = z => ({ up: [0, -1, z], in: 'w', bend: 4, el: [0, 0, -1] });
  const eins = eq === 'kb' || eq === 'd1' || eq === 'ca' || eq === 'lm', bb = eq === 'bb', griff = bb ? {} : eq === 'bw' ? { hand: 0, grip: 'loose' } : eq === 'lm' ? { hand: { ax: [1, 0, 0] } } : { hand: 0 };
  const armeOben = bb ? { arms: { at: [.25, .78, .14], el: [.5, 0, -1], hand: 'over' } } : { armL: { ...haengt(.02), up: [.24, -1, .02], ...griff, ...(eins ? { up: [.22, -1, .05], grip: 'loose' } : {}), ...(stuetze ? { up: undefined, in: 'w', at: [.52, .97, .22], el: [.2, -.3, -1], hand: { flat: [0, 0, 1], palm: [0, -1, 0] }, grip: 'flat' } : {}) }, armR: { ...haengt(eq === 'lm' ? .3 : .1), ...griff, up: [-.24, -1, eq === 'lm' ? .3 : .02] } };
  const armeUnten = bb ? { arms: { at: [.25, .4, .14] } } : { ...(stuetze ? {} : { armL: { up: eins ? [.75, -1, 0] : [.05, -1, -.32] } }), armR: { up: [eins ? .15 : -.05, -1, eq === 'lm' ? -.12 : -.32] } };
  if (stuetze) delete armeOben.armL.up;
  const wOben = bb ? { want: { kneeL: 168, elbow: 160 }, free: ['y', 'arms.at.1'] } : { want: { kneeL: 168 }, free: ['y'] };
  const oben = einbein(pose({ pos: [.03, .92, 0], lean: 0, nod: 0 }, st, armeOben, wOben)), unten = einbein(pose(oben, { pos: [.03, .84, -.1], lean: 80, nod: -8, legR: { thigh: [-.03, -1, .02], bend: 8, toes: 5 } }, armeUnten, bb ? { want: { kneeL: 155, elbow: 158 }, free: ['y', 'arms.at.1'] } : { want: { kneeL: 155 }, free: ['y'] }));
  const mitte = einbein(zw(oben, unten, .5, bb ? { arms: { at: [.25, .63, .15] }, want: { kneeL: 161, elbow: 160 }, free: ['y', 'lean'] } : { want: { kneeL: 161 }, free: ['y'] }));
  const g = { bw: [], db: dumbbells(), kb: kettlebell('R'), d1: dumbbells('R'), bb: barbell(), ca: [cable([-.2, .15, 1.35], 'R')], lm: [weg(landmine([-.2, .03, 1.9], ['R', 0, 0, 0])), cyl([0, -.01, .07], [0, -.03, .12], .14, { f: 'Rg' }), cyl([0, .015, -.06], [0, -.05, .22], .022, { f: 'Rg' })] }[eq];
  return { keys: [oben, mitte, unten, mitte], time: [[.3, .7], [0, .7], [.25, .55], [0, .5]], via: [0, 1, 0, 1], still: 2, cam: [68, 8], anchored: !!stuetze || eq === 'ca', props: [weg([g].flat().length && eq === 'ca' ? g : []), eq === 'ca' ? [] : g, stuetze ? [box([.55, .955, .22], [.07, .015, .16]), cyl([.55, .02, .22], [.55, .94, .22], .022), box([.55, .012, .22], [.16, .012, .16])] : []] };
};
const standwaage = () => ({ keys: [einbein({ pos: [.03, .88, -.05], lean: 84, nod: -14, legL: { at: [.05, 0, 0], out: 3 }, legR: { thigh: [-.02, -1, 0], bend: 4, toes: 30 }, arms: { up: [.12, 1, .12], in: 'c', bend: 6, hand: 0, grip: 'flat' }, want: { kneeL: 172 }, free: ['y'] })], cam: [72, 8] });

// ── Swings ── Die Hüfte treibt, die Arme sind ein Seil: Beim Aufschwung streckt sich die Hüfte früh und der Arm steigt aus dem Schwung weiter,
// beim Abschwung fällt erst der Arm, die Hüfte weicht spät zurück. Unter Zug liegt die Kugel in Verlängerung der Arme; das Handgelenk lässt sie beim Antreiben nachlaufen, oben steigen und hinten durchschwingen.
const amArm = (f = 'bar', x = 0, d = f.endsWith('p') ? -1 : 1) => [ball([x, .125 * d, 0], .088, { f }), ring([x, .035 * d, 0], [0, 0, 1], .052, .013, { f })];
const ZU = -.27, r2 = (x, y, z) => { const k = Math.sqrt(1 - x * x) / Math.hypot(y, z); return [x, y * k, z * k]; };
/** Phasen: Armwinkel (0 senkrecht, 90 waagrecht vorne), Neigung, Kniewinkel, Blick, Dauer bis zur nächsten Phase, Nachlauf der Kugel (+ nach vorne oben) */
const PHASEN = [[-50, 62, 142, -26, .15, -16], [-24, 52, 143, -22, .12, -18], [6, 31, 152, -14, .11, -16], [34, 9, 166, -5, .13, -10], [66, -4, 172, 0, .24, 0], [91, -4, 172, 0, .24, 8], [68, -3, 172, 0, .15, 14], [38, 2, 170, -2, .12, 12], [12, 13, 163, -8, .12, 6], [-14, 35, 152, -16, .14, -4]], OBEN = 5;
const richtung = (x, w) => r2(x, -Math.cos(w * Math.PI / 180), Math.sin(w * Math.PI / 180));
/** Haltung des Arms sd (oder 's' für beide) beim Armwinkel w */
const seilArm = (sd, x, w, hand, el = .4) => ({ ['arm' + sd]: { up: richtung(x, w), in: 'w', bend: w > 70 ? 9 : 4, el: [el, -Math.max(0, Math.sin(w * Math.PI / 180)), -(w > 100 ? Math.cos(w * Math.PI / 180) : Math.max(.05, Math.cos(w * Math.PI / 180)))], hand } });
/** hoch, tief: Armwinkel an den Umkehrpunkten; tempo streckt die Zeiten; arme(w, i): Haltung der Arme je Phase */
const swing = ({ breit = .2, out = 18, x = ZU, hand = 'over', hoch = 91, tief = -50, neige = 1, tempo = 1, nachlauf = 1, p = amArm(), arme = w => seilArm('s', x, w, hand), cam = [62, 8] } = {}) => {
  const keys = PHASEN.map(([w0, l, knee, nod, , wrist], i) => { const w = w0 > 0 ? w0 * hoch / 91 : w0 * tief / -50, lean = l > 0 ? l * neige : l; return pose(stand(breit, out), { pos: [0, .93 - Math.max(0, lean) * .0026, -Math.max(0, lean) * .0042], lean, nod, flex: lean < 0 ? -3 : 0, want: { knee, com: 0 }, free: ['y', 'z'] }, nachlauf ? { arms: { wrist } } : {}, arme(w, i)); });
  return { keys, time: PHASEN.map(q => [0, q[4] * tempo]), via: PHASEN.map(() => 1), still: OBEN, cam, props: [p] };
};
const PRON = { ax: [-1, 0, 0] }, PRONR = { ax: [1, 0, 0] };
/** Der freie Arm schwingt gegen die Last aus */
const freiArm = (sd, w) => { const s = sd === 'L' ? 1 : -1, z = -.12 + .42 * Math.sin(w * Math.PI / 180); return { ['arm' + sd]: { up: [.36 * s, -1, z], in: 'w', bend: 22 - 12 * Math.cos(w * Math.PI / 180), el: [.3 * s, 0, -1], hand: 0, wrist: 0, grip: 'loose' } }; };
const einarm = () => swing({ p: amArm('L', .02), arme: w => ({ ...seilArm('L', -.29, w, PRON), ...freiArm('R', w) }) });
const wechsel = () => { // oben schwebt die Kugel einen Moment, dort übernimmt die andere Hand
  const s = swing(), seite = (sd, i) => { const g = sd === 'L' ? 'R' : 'L', w = PHASEN[i][0], v = sd === 'L' ? 1 : -1, zu = Math.max(0, (w - 40) / 51); return { ...seilArm(sd, -.25 * v, w, sd === 'L' ? PRON : PRONR, .4 * v), ...pose(freiArm(g, w), { ['arm' + g]: { up: V.mix(freiArm(g, w)['arm' + g].up, richtung(.18 * v, w), zu), bend: 14, hand: g === 'L' ? PRON : PRONR, grip: 'grip' } }) }; };
  const ohne = k => { const { arms, ...r } = k; return r; }, k = (sd, i) => pose(ohne(s.keys[i]), seite(sd, i)), oben = pose(ohne(s.keys[OBEN]), seilArm('L', -.25, 91, PRON), seilArm('R', .25, 91, PRONR, -.4));
  const l = [[0, 'L'], [1, 'L'], [2, 'L'], [3, 'L'], [4, 'L'], [5], [6, 'R'], [7, 'R'], [8, 'R'], [9, 'R'], [0, 'R'], [1, 'R'], [2, 'R'], [3, 'R'], [4, 'R'], [5], [6, 'L'], [7, 'L'], [8, 'L'], [9, 'L']];
  return { keys: l.map(([i, sd]) => (sd ? k(sd, i) : oben)), time: l.map(([i]) => s.time[i]), via: l.map(() => 1), still: 5, cam: [50, 8], props: [phase(amArm('L', .04), 15, 5), phase(amArm('R', .04), 5, 15)] };
};
const ueberKopf = () => swing({ hoch: 174, tempo: 1.14 });
const deadStop = () => { // Kugel steht vor den Füssen: nach hinten ziehen, ein Swing, wieder absetzen
  const s = swing(), boden = pose(stand(.2, 18), { pos: [0, .66, -.27], lean: 66, nod: -26, arms: { up: r2(ZU, -1, .3), in: 'w', bend: 3, el: [.4, 0, -1], hand: 'over' }, want: { com: 1, 'y:grip': 20.5 }, free: ['y', 'z'] });
  return { ...s, keys: [boden, ...s.keys, s.keys[0]], time: [[.55, .4], ...s.time, [0, .42]], via: [0, ...s.via, 1], still: OBEN + 1 };
};
const seitlich = () => swing({ breit: .11, out: 6, tief: -42, neige: .78, nachlauf: 0, p: amArm('Lp'), cam: [38, 8], arme: w => ({ ...seilArm('L', .22, w, 0), ...freiArm('R', w) }) });
const bandSwing = () => { const s = swing({ p: [] }), at = [0, .25, -1.45], schritt = ['root', 0, .66, .0]; return { ...s, anchored: true, props: [weg([box([0, .25, -1.5], [.03, .25, .03])]), band(['w', ...at], schritt), band(schritt, ['L', 0, 0, 0]), band(schritt, ['R', 0, 0, 0])] }; };
const hantelAmArm = [cyl([0, .08, 0], [0, .23, 0], .015, { f: 'bar' }), cyl([0, -.01, 0], [0, .08, 0], .055, { f: 'bar' }), cyl([0, .22, 0], [0, .31, 0], .055, { f: 'bar' })];

// ── Hip Thrust ── Drehpunkt ist die Bankkante unter den Schulterblättern
const KANTE = [.42, -.35], quer = (h = .42, z = -.5, w = .6) => [box([0, h - .035, z], [w, .035, .15]), ...[-1, 1].flatMap(s => [box([s * (w - .15), h / 2 - .03, z], [.025, h / 2 - .04, .025]), box([s * (w - .15), .02, z], [.028, .02, .2])])];
const lehnt = (lean, o = {}) => { const a = lean * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), b = .29, t = -.093; return pose({ lean, pos: [0, KANTE[0] - b * c + t * s, KANTE[1] - b * s - t * c] }, o); };
const HUEFTE = { f: 'root', at: [0, .9, .155] }, amBecken = (x, z = .155, y = .9) => ({ arms: { in: 'p', at: [x, y, z], el: [1, .1, -.4], hand: 'over' } });
/** Last auf der Hüfte: [Armhaltung, Gerät]. boden: Hände liegen in Rückenlage flach am Boden */
const aufHuefte = (eq, boden) => ({
  bb: () => [amBecken(.3), [barbell(HUEFTE), cyl([-.17, .9, .155], [.17, .9, .155], .04, { f: 'root' })]],
  sm: () => [amBecken(.3), [smith(boden ? .1 : -.08, HUEFTE), cyl([-.17, .9, .155], [.17, .9, .155], .04, { f: 'root' })]],
  d1: () => [amBecken(.2, .175), [cyl([-.08, .9, .175], [.08, .9, .175], .016, { f: 'root' }), ...[-1, 1].map(s => cyl([s * .07, .9, .175], [s * .165, .9, .175], .06, { f: 'root' }))]],
  kb: () => [amBecken(.045, .225, 1.0), [ball([0, .9, .185], .088, { f: 'root' }), ring([0, .975, .21], [0, .3, 1], .055, .013, { f: 'root' })]],
  ma: () => [amBecken(.3), [cyl([-.24, .9, .165], [.24, .9, .165], .055, { f: 'root' }), cyl([-.4, .9, .165], [.4, .9, .165], .016, { f: 'root' }), ...[-1, 1].map(s => band(['root', s * .4, .9, .165], ['w', s * .4, .42, -.62])), ...[-1, 1].map(s => box([s * .4, .21, -.62], [.025, .21, .025])), box([0, .008, .4], [.3, .008, .16])]],
  ba: () => [boden ? { arms: { at: [.36, 0, .02], el: [1, .2, 0], hand: { flat: [0, 0, 1], palm: [0, -1, 0] } } } : { arms: { at: [.52, .42, -.46], el: [.6, .6, -.6], hand: { flat: [1, 0, .15], palm: [0, -1, 0] } } }, [cyl([-.17, .9, .125], [.17, .9, .125], .014, { f: 'root' }), ...[-1, 1].flatMap(s => [band(['w', s * .48, .03, -.02], ['root', s * .17, .9, .125]), band(['w', s * .48, .03, .06], ['root', s * .17, .88, .125]), box([s * .48, .03, .02], [.04, .03, .1])])]],
  bw: () => [boden ? { arms: { at: [.36, 0, .02], el: [1, .2, 0], hand: { flat: [0, 0, 1], palm: [0, -1, 0] } } } : { arms: { at: [.52, .42, -.46], el: [.6, .6, -.6], hand: { flat: [1, 0, .15], palm: [0, -1, 0] } } }, []],
})[eq]();
const SPREIZ = { legs: { in: 'w', thigh: [.72, -.35, .6], bend: 118, knee: [.7, .5, .5], toes: 5 } }; // Froschstellung, Fusssohlen aneinander
const froschFuss = (y, z, x = 6.5) => ({ want: { 'x:ankleL': x, 'y:ankleL': y, 'z:ankleL': z, 'y:toeL': 3 }, free: ['legs.thigh.0', 'legs.thigh.1', 'legs.thigh.2', 'legs.bend', 'legs.toes'] });
const FREIBEIN = { legR: { in: 'w', thigh: [-.05, .8, .6], bend: 68, knee: [0, 1, .4], toes: 15 } };
const thrust = (eq, { beine, halt = .5, art } = {}) => {
  const [arm, p] = aufHuefte(eq), b = beine || { legs: { at: [.16, 0, .37], out: 12 } }, frosch = art === 'frosch';
  const unten = lehnt(-40, pose(arm, frosch ? SPREIZ : b, { nod: 8 })), oben = lehnt(-90, { nod: 40 }), mitte = lehnt(-64, { nod: 21 }); // mitte hält die Schulterblätter auf der Kante, der Weg der Hüfte ist ein Bogen
  if (frosch) { Object.assign(unten, froschFuss(6, 26)); Object.assign(oben, froschFuss(6, 26)); return { keys: [unten, zw(unten, pose(unten, oben), .5, froschFuss(6, 26)), oben, zw(unten, pose(unten, oben), .5, froschFuss(6, 26))], time: [[.2, .4], [0, .4], [halt, .5], [0, .5]], via: [0, 1, 0, 1], still: 2, cam: [62, 16], props: [quer(), p] }; }
  return { keys: [unten, mitte, oben, mitte], time: [[.2, .42], [0, .38], [halt, .5], [0, .6]], via: [0, 1, 0, 1], still: 2, cam: [eq === 'ma' ? 50 : 62, 12], props: [eq === 'ma' ? [box([0, .32, -.5], [.24, .1, .15]), box([0, .11, -.5], [.05, .11, .1])] : quer(), p] };
};
const EINBEIN = pose({ legL: { at: [.1, 0, .37], out: 4 } }, FREIBEIN), BSTAND = { legL: { at: [.12, 0, .35], out: 8 }, legR: { at: [-.13, 0, .56], out: 8, heel: -28 } };

// ── Hüftbrücke ── Schultern und Kopf bleiben am Boden
const bruecke = (eq, { beine, fuss = .4, h = 0, hoch = -119, halt = .4, art, nur, zeit } = {}) => {
  const [arm, p] = aufHuefte(eq, true), anchored = true, frosch = art === 'frosch', b = beine || { legs: { at: [.12, h, fuss], out: 6 } };
  let unten = pose({ pos: [0, .1, 0], lean: -90, nod: 6 }, arm, frosch ? SPREIZ : b, { want: { 'low:trunk': -.6 }, free: ['y'] });
  let oben = pose({ pos: [0, .3, -.03], lean: hoch, nod: -90 - hoch + 8 }, { want: { 'low:back': -.6, 'z:shoulder': -46, 'low:head': -.6 }, free: ['y', 'z', 'nod'] });
  if (frosch) { oben = pose(fest(pose(ohne(unten), oben)), froschFuss(6, 25)); unten = pose(fest(unten), { legs: { thigh: [.75, .5, .45], bend: 132 } }, { want: { 'x:ankleL': 4.2, 'y:ankleL': 6, 'z:ankleL': 28, 'y:toeL': 6.5 }, free: froschFuss(0, 0).free }); const m = [zw(unten, oben, .33, froschFuss(6.8, 26, 5.3)), zw(unten, oben, .66, froschFuss(6.8, 25.5, 5.9))]; return { keys: [unten, ...m, oben, m[1], m[0]], anchored, time: [[.05, .16], [0, .13], [0, .16], [.15, .18], [0, .14], [0, .18]], via: [0, 1, 1, 0, 1, 1], still: 3, cam: [58, 14], props: [p] }; }
  if (nur) return { keys: [pose(ohne(unten), oben)], cam: [68, 10], props: [p] };
  return { keys: [unten, oben], anchored, time: zeit || [[.2, .7], [halt, .9]], cam: [66, 12], props: [p] };
};
const marsch = () => {
  const { keys: [k] } = bruecke('bw', { nur: 1, beine: { legs: { at: [.12, 0, .4], out: 6, knee: [0, 1, .25] } } }), auf = sd => pose(k, { ['leg' + sd]: { at: [sd === 'L' ? .12 : -.12, .56, .36], out: 6 } }), fest_ = pose(k, { legL: { at: [.12, 0, .4] }, legR: { at: [-.12, 0, .4] } });
  return { keys: [fest_, pose(fest_, auf('R')), fest_, pose(fest_, auf('L'))], time: [[.1, .55], [.2, .55], [.1, .55], [.2, .55]], cam: [60, 12] };
};

// ── Kickback ──
const VIER = { flat: [0, 0, 1], palm: [0, -1, 0] }, knieend = sd => ({ ['leg' + sd]: { in: 'w', thigh: [0, -1, 0], bend: 92, knee: [0, 0, 1], toes: 64 } });
const vierKick = eq => {
  const a = pose({ pos: [0, .47, 0], lean: 84, nod: -14, arms: { at: [.19, 0, .47], el: [.5, 0, -1], hand: VIER } }, knieend('L'), knieend('R'), { want: { 'low:kneeL': -.4 }, free: ['y'] });
  const p = eq === 'ba' ? [band(['foot.R', -.198, 0, .06], ['w', -.25, .02, .42]), band(['foot.R', -.198, 0, .06], ['w', -.18, .02, .42])] : [];
  return { keys: [pose(a, { legR: { thigh: [0, -.92, .4], bend: 116 } }), { legR: { thigh: [0, .16, -1], bend: 88, knee: [0, -1, 0], toes: 15 } }], time: rep(.8, .3, 1, .2), cam: [-62, 12], props: [p] };
};
const halteGriff = { arms: { at: [.18, 1.12, .44], el: [.5, -1, 0], hand: 'over' } }, stange = [cyl([-.3, 1.12, .44], [.3, 1.12, .44], .016)];
const stehKick = eq => {
  const a = einbein(pose({ pos: [.03, .92, 0], lean: 12, nod: -6, legL: { at: [.06, 0, 0], out: 4 }, legR: { thigh: [-.02, -1, .42], bend: 40, toes: -5 } }, halteGriff, { want: { kneeL: 166 }, free: ['y'] }));
  const b = einbein(pose(a, { lean: 24, nod: -12, legR: { thigh: [-.04, -1, -.42], bend: 14 }, want: { kneeL: 164 }, free: ['y'] })), an = ['lowerleg02.R', -.19, .13, .04], at = [-.1, .12, .95];
  const p = { ca: [weg(cable(at, an, { handle: false })), stange, cyl([-.19, .11, 0], [-.187, .15, 0], .055, { f: 'lowerleg02.R' })], ba: [weg([box([-.1, .25, 1], [.03, .25, .03])]), band(['w', ...at], ['lowerleg02.R', -.22, .13, 0]), band(['w', ...at], ['lowerleg02.R', -.16, .13, 0]), stange, [-1, 1].map(s => cyl([s * .3, 0, .44], [s * .3, 1.12, .44], .018))], ma: [stange, [-1, 1].map(s => cyl([s * .3, 0, .44], [s * .3, 1.12, .44], .022)), box([0, .92, .2], [.17, .1, .035]), cyl([0, .92, .23], [0, .92, .44], .02), cyl([-.3, .2, -.08], [-.08, .2, -.08], .045, { f: 'lowerleg02.R' }), band(['lowerleg02.R', -.31, .2, -.08], ['w', -.3, .86, .0]), cyl([-.3, .86, .02], [-.3, .86, .44], .02)] }[eq];
  return { keys: [a, b], time: rep(.9, .3, 1.1, .2), cam: [-68, 8], anchored: true, props: [p] };
};
const bauchHeben = () => ({ keys: [{ pos: [0, .11, 0], lean: 90, nod: -18, arms: { in: 'c', at: [.1, 1.62, .115], el: [1, -.2, .1], hand: { flat: [-1, 0, .3], palm: [0, -1, 0] } }, legs: { thigh: [.07, -1, 0], bend: 4, toes: 55 }, want: { 'low:trunk': -.8 }, free: ['y'] }, { legR: { thigh: [-.07, -1, -.36], bend: 6, toes: 45 } }], time: rep(.8, .5, 1, .3), cam: [-65, 14] });
const umgekehrt = eq => {
  const h = .9, a = pose({ pos: [0, h + .11, -.02], lean: 90, nod: -6, arms: eq === 'ma' ? { at: [.24, h - .1, .5], el: [1, .3, 0], hand: 'over' } : { at: [.165, h - .03, .5], el: [1, .3, 0], hand: { ax: [0, .2, 1] } }, legs: { in: 'w', thigh: [.05, -1, -.12], bend: 6, knee: [0, 0, 1], toes: 25 }, want: { 'low:back': h * 100 - .8 }, free: ['y'] });
  const p = eq === 'ma' ? [box([0, h - .04, .4], [.2, .04, .33]), cyl([-.32, h - .1, .5], [.32, h - .1, .5], .016), [-1, 1].flatMap(s => [cyl([s * .32, 0, .5], [s * .32, h - .06, .5], .025), cyl([s * .32, 0, -.1], [s * .32, h - .06, .02], .025), cyl([s * .32, .02, -.15], [s * .32, .02, .6], .02), band(['w', s * .3, h - .08, .05], ['lowerleg02.L', .07 + s * .3, .16, -.08])]), cyl([-.21, .16, -.08], [.35, .16, -.08], .045, { f: 'lowerleg02.L' })] : [bench({ h, head: -.06, foot: .85, w: .15 })];
  return { keys: [a, { legs: { thigh: [.05, .04, -1], bend: 4, knee: [0, -1, .1], toes: 40 } }], time: rep(.9, .4, 1.2, .2), cam: [112, 8], anchored: true, props: [p] };
};

// ── Rückenstrecken ── Drehpunkt ist das Hüftgelenk
const umHuefte = (y, z, lean) => ({ lean, pos: [0, y + .079 * Math.cos(lean * Math.PI / 180), z + .079 * Math.sin(lean * Math.PI / 180)] });
const GEKREUZT = { armL: { in: 'c', at: [-.115, 1.29, .16], el: [.5, -1, 1.1], hand: { ax: [-.5, .8, 0] }, grip: 'loose' }, armR: { in: 'c', at: [.1, 1.24, .195], el: [-.5, -1, 1.1], hand: { ax: [.5, .8, 0] }, grip: 'loose' } };
const AMKOPF = { arms: { in: 'h', at: [.115, 1.6, .03], el: [1, .1, -.1], hand: 0, grip: 'loose' } };
/** Rückenstreckerbank: art 'flach' (Beine waagrecht) oder 45 Grad */
const strecker = ({ winkel = 90, arm = GEKREUZT, tief = 68, flex = 0, einbein: ein, halten, gewicht = [], cam = [66, 10] } = {}) => {
  const w = winkel * Math.PI / 180, ax = [0, Math.cos(w), Math.sin(w)], vo = [0, -Math.sin(w), Math.cos(w)], J = winkel === 90 ? [0, .98, .05] : [0, .77, .1], P = (l, v) => J.map((x, k) => x + ax[k] * l + vo[k] * v), d = [.0, -ax[1], -ax[2]], kn = vo;
  const beine = { legs: { in: 'w', thigh: [.02, d[1], d[2]], bend: 4, knee: kn, toes: 0 } }, frei = ein ? { legR: { in: 'w', thigh: [-.03, d[1] + .12, d[2]], bend: 40, knee: kn, toes: 25 } } : {};
  const oben = pose(umHuefte(J[1], J[2], winkel), beine, frei, arm, { flex, nod: flex ? 12 : -4 }), r = { r: [winkel, 0, 0] };
  const p = [box(P(-.2, .155), [.2, .13, .035], r), cyl(P(-.70, -.095).map((x, k) => (k ? x : -.22)), P(-.70, -.095).map((x, k) => (k ? x : .22)), .035), box(P(-.875, .06), [.2, .014, .15], r), ...(winkel === 90 ? [cyl([0, 0, -.15], [0, .8, -.15], .03), cyl([0, .03, -.95], [0, .9, -.86], .025), cyl([0, .06, -.93], [0, .06, .1], .025), box([0, .02, .1], [.25, .02, .03]), box([0, .02, -.95], [.25, .02, .03])] : [cyl(P(-.2, .19), [0, .03, .12], .03), cyl([0, .04, -.62], [0, .04, .3], .025), box([0, .02, .3], [.25, .02, .03]), box([0, .02, -.62], [.25, .02, .03])])];
  if (halten) return { keys: [oben], cam, anchored: true, props: [p, gewicht] };
  return { keys: [oben, umHuefte(J[1], J[2], winkel + tief)], time: rep(1.3, .2, 1, .4), still: 0, cam, anchored: true, props: [p, gewicht] };
};
const mitScheibe = { arms: { in: 'c', at: [.155, 1.22, .175], el: [.8, -1, 0], hand: { ax: [0, 1, .2] } } }, SCHEIBE = cyl([0, 1.24, .15], [0, 1.24, .19], .15, { f: 'spine02' });
const mitHantel = { arms: { in: 'c', at: [.045, 1.27, .205], el: [.8, -1, 0], hand: { ax: [-1, .2, 0] } } }, KURZ = [cyl([-.15, 1.27, .205], [.15, 1.27, .205], .016, { f: 'spine02' }), ...[-1, 1].map(s => cyl([s * .085, 1.27, .205], [s * .175, 1.27, .205], .055, { f: 'spine02' }))];
const bauch = { pos: [0, .11, 0], lean: 90, legs: { thigh: [.08, -1, 0], bend: 4, toes: 55 }, want: { 'low:trunk': -.8 }, free: ['y'] };
const bauchHoch = () => ({ keys: [pose(bauch, AMKOPF, { nod: -18 }), { flex: -30, nod: -14, want: { 'low:any': -.8 }, free: ['y'] }], time: rep(.9, .5, 1.1, .3), cam: [68, 12] });
const superman = () => ({ keys: [pose(bauch, { nod: -20, arms: { up: [.2, 1, .12], bend: 6, hand: { flat: [0, 0, 1], palm: [0, -1, 0] } } }), { flex: -26, nod: -12, arms: { up: [.2, 1, -.12] }, legs: { thigh: [.08, -1, -.3], toes: 60 }, want: { 'low:any': -.8 }, free: ['y'] }], time: rep(.8, .7, 1, .3), cam: [68, 12] });
const schwimmer = () => {
  const a = (up, f, o) => ({ arms: { up, bend: 6, hand: { flat: f, palm: [0, -1, 0] }, el: [0, 0, -1] }, ...o }), k0 = pose(bauch, { flex: -20, nod: -12, want: { 'low:any': -.8 } }, a([.22, 1, 0], [.15, 0, 1])), k1 = a([1, .15, -.12], [1, 0, .1]), k2 = a([.36, -1, -.2], [.1, 0, -1]);
  return { keys: [k0, k1, k2, k1], time: [[.15, .7], [0, .7], [.15, .7], [0, .7]], via: [0, 1, 0, 1], still: 1, cam: [58, 28] };
};
const ballRuecken = () => {
  const a = { ...pose(AMKOPF, { pos: [0, .66, -.12], lean: 57, nod: -4, legs: { at: [.16, 0, -.86], heel: 40, knee: [0, -1, .4] }, want: { knee: 172 }, free: ['z'] }) };
  return { keys: [a, { flex: 40, lean: 58, nod: 6, pos: [0, .69, -.13], want: { knee: 166 }, free: ['z'] }], time: rep(1.2, .2, 1, .4), still: 0, cam: [72, 8], anchored: true, props: [ball([0, .3, .1], .3)] };
};
const ruckenMaschine = () => {
  const J = [.55, 0], a = pose(umHuefte(...J, 42), GEKREUZT, { nod: -8, legs: { at: [.15, .1, .5], out: 6 } });
  return { keys: [a, pose(umHuefte(...J, -14), { nod: 4 })], time: rep(1.1, .3, 1.3, .2), cam: [66, 10], anchored: true, props: [box([0, .43, .06], [.2, .04, .2]), box([0, .2, .06], [.05, .19, .05]), box([0, .62, -.19], [.18, .08, .03]), cyl([-.2, 1.33, -.17], [.2, 1.33, -.17], .055, { f: 'spine01' }), [-1, 1].map(s => band(['spine01', s * .23, 1.33, -.17], ['w', s * .23, .57, -.02])), cyl([-.23, .57, -.02], [-.2, .57, -.02], .035), cyl([.2, .57, -.02], [.23, .57, -.02], .035), box([0, .085, .53], [.24, .015, .14]), box([0, .035, .53], [.2, .035, .1]), box([0, .02, .2], [.04, .02, .5])] };
};

// ── Beinbeuger ──
const FERSE = 'lowerleg02.', rolle = (breit = .25) => cyl([.07 - breit, .17, -.08], [.07 + breit, .17, -.08], .045, { f: FERSE + 'L' }); // in Ruhe steht das Bein breiter als hier, daher .07
const liegend = eq => {
  const h = .6, a = pose({ pos: [0, h + .1, 0], lean: 90, nod: -12, arms: { at: [.2, h - .1, .52], el: [1, .4, 0], hand: { ax: [0, 0, 1] } }, legs: { in: 'w', thigh: [eq === 'd1' ? -.05 : .02, 0, -1], bend: 6, knee: [0, -1, 0], toes: 5 }, want: { 'low:trunk': h * 100 - .8 }, free: ['y'] });
  const at = [0, .3, -1.75], p = {
    ma: () => [rolle(), [-1, 1].map(s => band(['w', s * .25, h, -.43], [FERSE + 'L', .07 + s * .25, .17, -.08])), [-1, 1].map(s => cyl([s * .22, h, -.43], [s * .28, h, -.43], .04))],
    ca: () => [weg(cable(at, [FERSE + 'L', .07, .15, -.08], { handle: false })), rolle(.16)], ba: () => [weg([box([0, .25, -1.8], [.03, .25, .03])]), ['L', 'R'].map(s => band(['w', ...at], [FERSE + s, s === 'L' ? .19 : -.19, .13, -.05])), ['L', 'R'].map(s => cyl([s === 'L' ? .19 : -.19, .11, -.03], [s === 'L' ? .19 : -.19, .15, -.03], .055, { f: FERSE + s }))],
    d1: () => [cyl([.13, -.02, .04], [.13, .16, .04], .015, { f: 'foot.L' }), cyl([.13, -.1, .04], [.13, -.015, .04], .06, { f: 'foot.L' }), cyl([.13, .13, .04], [.13, .21, .04], .06, { f: 'foot.L' })],
  }[eq]();
  return { keys: [a, { legs: { bend: eq === 'd1' ? 92 : 118 } }], time: rep(1, .3, 1.3, .2), cam: [116, 12], anchored: true, props: [bench({ h, head: -.36, foot: .85, w: .17 }), p] };
};
const sitzend = eq => {
  const h = .55, a = pose({ pos: [0, h + .1, 0], lean: -10, nod: 6, arms: { at: [.27, h + .06, .12], el: [.4, 0, -1], hand: { ax: [0, 0, 1] } }, legs: { in: 'w', thigh: [.02, .02, 1], bend: 10, knee: [0, 1, 0], toes: 0 }, want: { 'low:glutes': h * 100 - 1.5 }, free: ['y'] });
  const at = [0, .35, 1.75], stuhl = [box([0, h - .035, .12], [.2, .035, .2]), box([0, h + .32, -.2], [.18, .3, .035], { r: [-10, 0, 0] }), box([0, h / 2 - .03, .1], [.05, h / 2 - .03, .05]), box([0, .02, .05], [.24, .02, .3])];
  const p = eq === 'ma' ? [rolle(), cyl([-.24, h + .235, .27], [.24, h + .235, .27], .05), [-1, 1].map(s => band(['w', s * .25, h + .06, .43], [FERSE + 'L', .07 + s * .25, .17, -.08])), [-1, 1].map(s => cyl([s * .22, h + .06, .43], [s * .28, h + .06, .43], .04))] : [weg([box([0, .25, 1.8], [.03, .25, .03])]), ['L', 'R'].map(s => band(['w', ...at], [FERSE + s, s === 'L' ? .19 : -.19, .13, -.05])), ['L', 'R'].map(s => cyl([s === 'L' ? .19 : -.19, .11, -.03], [s === 'L' ? .19 : -.19, .15, -.03], .055, { f: FERSE + s }))];
  return { keys: [a, { legs: { bend: 108 } }], time: rep(1, .3, 1.3, .2), cam: [62, 10], anchored: true, props: [stuhl, [-1, 1].map(s => cyl([s * .27, h + .06, .04], [s * .27, h + .06, .2], .015)), p] };
};
const stehend = eq => {
  const a = einbein(pose({ pos: [.03, .92, 0], lean: 8, nod: -4, legL: { at: [.06, 0, 0], out: 4 }, legR: { in: 'w', thigh: [-.02, -1, .06], bend: 34, knee: [0, 0, 1], toes: -8 } }, halteGriff, { want: { kneeL: 168 }, free: ['y'] })), an = [FERSE + 'R', -.19, .13, .04], at = [-.1, .12, 1.0], pfosten = [-1, 1].map(s => cyl([s * .3, 0, .44], [s * .3, 1.12, .44], .018));
  const p = { ma: [stange, pfosten, box([0, .74, .17], [.2, .09, .035]), cyl([-.3, .74, .2], [.3, .74, .2], .018), [-1, 1].map(s => cyl([s * .3, .74, .2], [s * .3, .74, .44], .018)), cyl([-.3, .17, -.08], [-.08, .17, -.08], .045, { f: FERSE + 'R' }), band(['w', -.26, .5, .03], [FERSE + 'R', -.31, .17, -.08]), cyl([-.3, .5, .03], [-.24, .5, .03], .04), cyl([-.29, .5, .03], [-.29, .5, .44], .015)], ca: [weg(cable(at, an, { handle: false })), stange, cyl([-.19, .11, -.0], [-.187, .15, -.0], .055, { f: FERSE + 'R' })], ba: [stange, pfosten, weg([box([-.1, .2, 1.05], [.03, .2, .03])]), band(['w', ...at], an), cyl([-.19, .11, -.0], [-.187, .15, -.0], .055, { f: FERSE + 'R' })] }[eq];
  return { keys: [a, { legR: { bend: 112 } }], time: rep(.9, .3, 1.2, .2), cam: [-66, 8], anchored: true, props: [p] };
};
/** Fuss mit angehobenen Zehen: Knöchel bei y, z und Fussneigung n (negativ) → Beinziel */
const knoechel = (x, y, z, n) => { const a = n * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return { legs: { at: [x, y - (.0715 * c - .055 * s), z + .055 - (.0715 * s + .055 * c)], heel: n, knee: [0, 1, .3], out: 0 } }; };
/** Punkt unter dem Knöchel (Weltabstand dy, dz) in Ruhelage des Fusses mit Neigung n */
const amFuss = (dy, dz, n) => { const a = -n * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = rig.bones[rig.I['foot.L']].h; return [k[0], k[1] + dy * c - dz * s, k[2] + dy * s + dz * c]; };
const ZURSEITE = { arms: { at: [.42, 0, -.2], el: [1, .2, 0], hand: { flat: [.3, 0, 1], palm: [0, -1, 0] } } };
const brueckenCurl = art => {
  const n = { ball: -72, scheibe: -18, schlinge: -70 }[art], y = { ball: .655, scheibe: .092, schlinge: .36 }[art], x = { ball: .08, scheibe: .1, schlinge: .09 }[art], [z0, z1] = { ball: [.69, .36], scheibe: [.72, .32], schlinge: [.78, .38] }[art], [l0, l1] = { ball: [-113, -128], scheibe: [-98, -118], schlinge: [-103, -122] }[art];
  const t = (l, z) => pose({ pos: [0, .3, 0], lean: l, nod: -90 - l + 8 }, knoechel(x, y, z, n), { want: { 'low:back': -.6, 'z:shoulder': -52, 'low:head': -.6 }, free: ['y', 'z', 'nod'] });
  const g = amFuss(-.355, 0, n), up = amFuss(-.088, .0, n), up2 = amFuss(-.074, .0, n), ziel = amFuss(.02, -.075, n), xr = rig.bones[rig.I['foot.L']].h[0];
  const p = { ball: [ball([xr - x, g[1], g[2]], .3, { f: 'foot.L' })], scheibe: ['L', 'R'].map(s => cyl([s === 'L' ? xr : -xr, up[1], up[2]], [s === 'L' ? xr : -xr, up2[1], up2[2]], .1, { f: 'foot.' + s })), schlinge: ['L', 'R'].flatMap(s => { const k = s === 'L' ? 1 : -1; return [band(['w', k * .09, 2.1, .62], ['foot.' + s, k * (xr - .05), ziel[1], ziel[2] + .05]), band(['w', k * .09, 2.1, .62], ['foot.' + s, k * (xr + .05), ziel[1], ziel[2] + .05]), ring([k * xr, .06, -.01], [0, 0, 1], .062, .013, { f: 'foot.' + s })]; }) }[art];
  return { keys: [pose(ZURSEITE, t(l0, z0)), t(l1, z1)], time: rep(1.1, .25, 1.3, .2), cam: [66, 10], anchored: true, props: [p] };
};
/** Knien mit fixierten Füssen: Körper bleibt von Knie bis Kopf gerade */
const ausKnie = (lean, y = .055, z = 0) => { const a = lean * Math.PI / 180, l = .415; return { lean, pos: [0, y + l * Math.cos(a), z + l * Math.sin(a)], legs: { in: 'w', thigh: [.0, -Math.cos(a), -Math.sin(a)], bend: 88 - lean, knee: [0, -Math.sin(a), Math.cos(a)], toes: 55 } }; };
const nordic = (hilfe = false) => {
  const M = .05, v = l => ausKnie(l, M + .055), hand = (y, z, x = .2) => ({ arms: { at: [x, y, z], el: [.7, -.6, -.5], hand: { flat: [0, .75, .65], palm: [0, -.65, .75] } } }), k0 = pose(v(2), hand(1.0, .35), { nod: -2 }), k1 = pose(v(36), hand(.68, .74), { nod: -8 }), k2 = pose(v(60), hand(.32, .84), { nod: -14, arms: { hand: { flat: [0, .3, .95], palm: [0, -.95, .3] } } }), k3 = pose(v(76), { nod: -18, arms: { at: [.24, 0, .78], el: [.8, .3, -.6], hand: { flat: [0, 0, 1], palm: [0, -1, 0] } } });
  const p = [box([0, M / 2, .02], [.22, M / 2, .14]), cyl([-.24, .17, -.4], [.24, .17, -.4], .045), [-1, 1].map(s => cyl([s * .26, 0, -.4], [s * .26, .2, -.4], .02))];
  if (hilfe) return { keys: [k0, k1, k2, k3, k2, k1], time: [[.3, .8], [0, .8], [0, .4], [.2, .4], [0, .7], [0, .7]], via: [0, 1, 1, 0, 1, 1], still: 1, cam: [66, 8], anchored: true, props: [p, weg([cyl([-.4, 2.2, -1.1], [.4, 2.2, -1.1], .02)]), [-1, 1].map(s => band(['w', s * .1, 2.2, -1.1], ['spine02', s * .17, 1.2, .0])), cyl([-.17, 1.2, .125], [.17, 1.2, .125], .016, { f: 'spine02' })] };
  return { keys: [k0, k1, k2, k3, k2, k1], time: [[.3, 1.0], [0, 1.0], [0, .4], [.2, .35], [0, .6], [0, .6]], via: [0, 1, 1, 0, 1, 1], still: 1, cam: [66, 8], anchored: true, props: [p] };
};
const ghr = () => {
  const y = .92, v = l => pose(ausKnie(l, y), GEKREUZT, { nod: -4, legs: { toes: 0 } }), p = [cyl([-.22, y - .145, .06], [.22, y - .145, .06], .09), cyl([-.22, y + .075, -.36], [.22, y + .075, -.36], .035), cyl([-.22, y - .12, -.36], [.22, y - .12, -.36], .035), box([0, y, -.52], [.2, .15, .014]), cyl([0, .03, .05], [0, y - .2, .06], .03), cyl([0, .03, -.54], [0, y - .1, -.54], .025), cyl([0, .04, -.55], [0, .04, .2], .025), box([0, .02, .2], [.26, .02, .03]), box([0, .02, -.55], [.26, .02, .03])];
  return { keys: [v(86), v(45), v(4), v(45)], time: [[.2, .6], [0, .6], [.3, .75], [0, .75]], via: [0, 1, 0, 1], still: 1, cam: [66, 8], anchored: true, props: [p] };
};

// ── Turkish Get-up ── Gewicht links, der Arm steht in jeder Haltung senkrecht; rechts wird gestützt
const HOCH = { armL: { up: [0, 1, 0], in: 'w', bend: 2, el: [1, 0, -.2], hand: { ax: [-1, 0, 0] } } };
const stuetz = (at, el = [-.4, -.2, -1], f = [-.75, 0, -.65]) => ({ armR: { at, el, hand: { flat: f, palm: [0, -1, 0] } } });
const getup = (eq, halb = false) => {
  const HAND = [-.57, 0, -.3], LF = { legL: { at: [.17, 0, .45], out: 8, knee: [.15, 1, .4] } }, lang = { legR: { at: [-.4, 0, .72], out: 14, heel: -72, knee: [-.2, 1, 0] } }, bw = eq === 'bw' ? { armL: { grip: 'fist' } } : {};
  const k = [
    pose({ pos: [0, .1, 0], lean: -90, nod: 4 }, HOCH, bw, LF, lang, stuetz([-.62, 0, -.18], [-.3, -.2, -1], [-.6, 0, .8]), { want: { 'low:trunk': -.6 }, free: ['y'] }),
    pose({ pos: [-.02, .12, .0], lean: -52, side: 14, twist: -30, nod: -4, turn: 34 }, HOCH, LF, lang, stuetz([-.5, 0, -.08], [-.2, -.6, -1], [-.25, 0, 1]), { want: { 'low:glutes': -.6, 'low:forearmR': -.4 }, free: ['y', 'armR.at.0'] }),
    pose({ pos: [-.02, .12, .0], lean: -17, side: 12, twist: -20, nod: -14, turn: 34 }, HOCH, LF, lang, stuetz(HAND), { want: { 'low:glutes': -.6 }, free: ['y'] }),
    pose({ pos: [-.03, .38, .04], lean: -30, roll: 14, side: 10, twist: -16, nod: -16, turn: 36 }, HOCH, LF, lang, stuetz(HAND), { want: { 'elbowR': 170 }, free: ['y'] }),
    pose({ pos: [-.05, .4, .05], lean: -12, roll: 34, side: 8, twist: -8, nod: -12, turn: 42 }, HOCH, LF, { legR: { at: [-.32, .15, .14], out: 4, heel: 15, knee: [-.3, .7, .7] } }, stuetz(HAND), { want: { 'elbowR': 169 }, free: ['roll'] }),
    pose({ pos: [-.06, .43, .05], lean: 4, roll: 42, side: 12, twist: 0, nod: -10, turn: 50 }, HOCH, LF, { legR: { at: [-.2, .012, -.46], out: -4, heel: 66, knee: [0, -.4, 1] } }, stuetz(HAND, [-.2, -.1, -1]), { want: { 'elbowR': 166, 'low:kneeR': -.6 }, free: ['y', 'roll'] }),
    pose({ pos: [0, .47, .06], lean: 0, roll: 0, side: 0, twist: 0, nod: 0, turn: 0 }, HOCH, LF, { legR: { at: [-.13, .012, -.49], out: 0, heel: 66, knee: [0, -.4, 1] } }, { armR: { at: [-.43, .38, .04], el: [-.5, 0, -1], hand: { flat: [-.05, -1, .1], palm: [1, 0, 0] } } }, { want: { 'low:kneeR': -.6 }, free: ['y'] }),
    pose({ pos: [0, .78, .2], lean: 10, nod: -4 }, HOCH, LF, { legR: { at: [-.13, 0, -.3], out: 0, heel: 50, knee: [0, .1, 1] } }, { armR: { at: [-.36, .78, .16], el: [-.5, 0, -1], hand: { flat: [-.05, -1, .1], palm: [1, 0, 0] } } }),
    pose({ pos: [.06, .9, .43], lean: 3, nod: 0 }, HOCH, LF, { legR: { at: [-.13, .1, .28], out: 2, heel: 20, knee: [0, .1, 1] } }, { armR: { at: [-.33, .81, .49], el: [-.5, 0, -1], hand: { flat: [-.05, -1, .1], palm: [1, 0, 0] } } }),
    pose({ pos: [.02, .93, .45], lean: 0, nod: 0 }, HOCH, LF, { legR: { at: [-.13, 0, .45], out: 8, heel: 0, knee: [0, .1, 1] } }, { armR: { at: [-.32, .83, .48], el: [-.5, 0, -1], hand: { flat: [-.05, -1, .1], palm: [1, 0, 0] } } }, { want: { kneeL: 171 }, free: ['y'] })];
  k.forEach((x, i) => { if (i > 6) x.legL.knee = [.15, .1, 1]; });
  const ab = zw(k[5], k[6], .38, { armR: { at: [-.52, .1, -.2] }, want: { elbowR: 168, 'low:kneeR': -.6 }, free: ['armR.at.1', 'y'] }); // die Hand löst sich erst, wenn der Rumpf schon steigt
  const p = eq === 'kb' ? kettlebell('L', 'kipp') : eq === 'd1' ? dumbbells('L') : [];
  if (halb) return { keys: [k[0], k[1], k[2], k[1]], time: [[.3, .9], [.25, .8], [.6, .8], [.2, 1]], still: 2, cam: [42, 14], anchored: true, props: [p] };
  k.splice(6, 0, ab); const T = [.8, .7, .6, .45, .45, .32, .5, .6, .45, .45], H = [.3, .2, .25, .15, 0, .2, 0, .25, 0, 0, .5];
  return { keys: [...k, ...k.slice(1, -1).reverse()], time: [...H.map((h, i) => [h, T[Math.min(i, 9)]]), ...[9, 8, 7, 6, 5, 4, 3, 2, 1].map(i => [H[i], T[i - 1]])], via: [0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0], still: 5, cam: [42, 12], anchored: true, props: [p] };
};
const armBar = () => { // Rolle um die Längsachse nach rechts: lean −90 (Rückenlage) bis −10 (Seitenlage)
  const g = (lean, bein, turn, o) => pose({ pos: [0, .12, 0], yaw: -90, roll: 90, lean, nod: 0, turn, armR: { up: [-.12, 1, .06], in: 'c', bend: 6, el: [-1, 0, -.2], hand: 0, grip: 'loose' }, legR: { thigh: [-.05, -1, .02], bend: 5, toes: 20 }, legL: bein, want: { 'low:any': -.8 }, free: ['y'] }, HOCH, o);
  const a = g(-90, { thigh: [.08, -.72, .7], bend: 100, toes: 20, knee: [.1, .7, .7] }, 0), b = g(-48, { thigh: [.02, -.6, .8], bend: 82, toes: 20, knee: [.0, .7, .7] }, 25), c = g(-8, { thigh: [-.28, -.62, .8], bend: 62, toes: 25, knee: [-.1, .7, .7] }, 48);
  return { keys: [a, b, c, b], time: [[.4, .9], [0, .9], [.9, .9], [0, .9]], via: [0, 1, 0, 1], still: 2, cam: [-38, 24], anchored: true, props: [kettlebell('L', 'kipp')] };
};

// ── Burpee und Verwandte ── Hände bleiben von der Hocke bis zum Aufrichten am selben Ort
const HZ = .34, PZ = HZ - 1.42, amBoden = { arms: { at: [.2, 0, HZ], el: [.7, .1, -.7], hand: { flat: [-.1, 0, 1], palm: [0, -1, 0] } } }, ab = { arms: { at: [.29, .815, .06], el: [.4, 0, -1], hand: { flat: [0, -1, .1], palm: [-1, 0, 0] } } }, ueber = y => ({ arms: { at: [.2, y, .06], el: [.6, 0, 1], hand: { flat: [0, 1, 0], palm: [-.3, 0, 1] } } });
const fuesse = (z, y = 0, heel = 0, knee = [.12, .15, 1]) => ({ legs: { at: [.13, y, z], out: 6, heel, knee } });
const B = {
  stand: pose({ pos: [0, .93, 0], lean: 0, nod: 0, flex: 0 }, ab, fuesse(0), { want: { knee: 170 }, free: ['y'] }),
  hocke: pose({ pos: [0, .52, -.17], lean: 47, flex: 48, nod: -20 }, amBoden, fuesse(0, 0, 34)),
  halb: pose({ pos: [0, .72, -.13], lean: 38, flex: 12, nod: -12 }, { arms: { at: [.26, .36, .26], el: [.6, 0, -1], hand: { flat: [0, -.8, .6], palm: [-.5, -.5, -.3] } } }, fuesse(0, 0, 8), { want: { elbow: 160 }, free: ['y'] }),
  auf: pose({ pos: [0, .74, -.1], lean: 26, flex: 8, nod: -10 }, { arms: { at: [.24, .98, .46], el: [.5, -.6, -.6], hand: { flat: [0, .25, 1], palm: [-.5, -.6, .2] } } }, fuesse(0, 0, 14)),
  sprung: pose({ pos: [0, .54, -.2], lean: 72, flex: 20, nod: -18 }, amBoden, fuesse(PZ * .55, .07, 60, [.05, -.6, 1])),
  stuetz: pose({ pos: [0, .5, HZ - .5], lean: 72, flex: 0, nod: -10 }, amBoden, fuesse(PZ, .014, 60, [0, -1, .25]), { want: { knee: 173, hip: 168, elbow: 171 }, free: ['y', 'z', 'lean'] }),
  tief: pose({ pos: [0, .16, HZ - .53], lean: 86, flex: -2, nod: -14 }, amBoden, fuesse(PZ, .014, 60, [0, -1, .25]), { want: { knee: 173, 'low:trunk': 1.5, hip: 168 }, free: ['y', 'z', 'lean'] }),
  luft: pose({ pos: [0, 1.12, .02], lean: 0, flex: -3, nod: 0 }, ueber(2.17), { legs: { at: [.12, .16, 0], out: 6, heel: 48, knee: [.12, .15, 1] } }, { want: { knee: 170, elbow: 164 }, free: ['y', 'arms.at.1'] }),
  landung: pose({ pos: [0, .82, -.1], lean: 22, flex: 4, nod: -8 }, { arms: { at: [.3, .98, .32], el: [.4, -.4, -1], hand: { flat: [0, -.3, 1], palm: [-1, 0, 0] } } }, fuesse(0), { want: { knee: 140, com: 0 }, free: ['y', 'z'] }),
};
const folge = (l, cam = [62, 10], o = {}) => ({ keys: l.map(x => x[0]), time: l.map(x => [x[1], x[2]]), via: l.map(x => (x[1] ? 0 : 1)), cam, air: true, ...o });
const RUNTER = [[B.stand, .15, .25], [B.halb, 0, .22], [B.hocke, .04, .16], [B.sprung, 0, .18], [B.stuetz, .06, .34]], RAUF = [[B.sprung, 0, .18], [B.hocke, .04, .3]];
/** Absprung auf den Fussspitzen und Haltungen im Flug: Höhe aus der Flugzeit D, die Füsse steigen mit dem Becken */
const ab_ = pose({ pos: [0, 1.0, .03], lean: 2, flex: -4, nod: -6 }, { arms: { at: [.24, 1.72, .46], el: [.9, -.4, .1], hand: { flat: [0, .8, .6], palm: [-.7, -.4, .4] } } }, fuesse(0, .014, 56), { want: { knee: 167 }, free: ['y'] });
const auf_ = pose({ pos: [0, .96, .0], lean: 7, flex: 0, nod: -8 }, { arms: { at: [.33, 1.42, .44], el: [.9, -.5, -.3], hand: { flat: [0, .4, 1], palm: [-.6, -.8, .1] } } }, fuesse(0, 0, 38), { want: { knee: 158 }, free: ['y'] });
const hoch_ = zw(B.auf, ab_, .5, { legs: { at: [.13, 0, 0] }, want: { knee: 124 }, free: ['y'] });
const flug = (a, b, D, f, o) => { const t = D * f, y = a.pos[1] + ((b.pos[1] - a.pos[1]) / D + 9.81 * D / 2) * t - 9.81 / 2 * t * t; return pose(a, { pos: [0, y, a.pos[2] + (b.pos[2] - a.pos[2]) * f] }, o(y - a.pos[1])); };
const burpee = () => {
  const D = .4, a = fest(ab_), b = fest(auf_), bein = (h, heel, y = 0) => ({ legs: { at: [.13, h + y, 0], heel } }), arm = (y, z) => ({ arms: { at: [.22, y, z], el: [.8, 0, .6], hand: { flat: [0, 1, 0], palm: [-.3, 0, 1] } } });
  const f = [flug(a, b, D, .18, h => pose(bein(h, 66, .012), arm(1.98, .34), { lean: 0 })), flug(a, b, D, .5, h => pose(bein(h, 66, .015), arm(2.24, .12), { lean: 0, flex: -5 })), flug(a, b, D, .82, h => pose(bein(h, 52, .02), arm(1.94, .36), { lean: 3 }))];
  return folge([...RUNTER, [B.tief, .06, .34], [B.stuetz, .04, .18], ...RAUF.with(1, [B.hocke, .04, .17]), [B.auf, 0, .09], [hoch_, 0, .07], [a, 0, D * .18], [f[0], 0, D * .32], [f[1], 0, D * .32], [f[2], 0, D * .18], [b, 0, .14], [B.landung, 0, .34]], undefined, { still: 4, fly: [[11, 15]] });
};
const kniebeugStuetz = () => folge([[B.stand, .2, .28], [B.halb, 0, .25], [B.hocke, .06, .17], [B.sprung, 0, .2], [B.stuetz, .3, .18], [B.sprung, 0, .2], [B.hocke, .06, .25], [B.halb, 0, .28]], undefined, { still: 4 });
const schrittBurpee = () => {
  const F = -.1, bein = (z, y, heel, knee = [.12, .15, 1]) => ({ at: [.13, y, z], out: 6, heel, knee }), sd = (l, r) => ({ legL: l, legR: { ...r, at: [-r.at[0], r.at[1], r.at[2]], knee: [-r.knee[0], r.knee[1], r.knee[2]] } });
  const vorn = bein(F, 0, 40), hinten = bein(PZ, .014, 60, [0, -1, .25]), heb = bein(PZ * .52, .07, 55, [.06, -.6, 1]), r = p => pose(p, { pos: [0, p.pos[1], p.pos[2] + F] }), S = ohne(fest(B.stuetz)), z0 = o => ({ arms: { at: [B[o].arms.at[0], B[o].arms.at[1], B[o].arms.at[2] + (o === 'hocke' ? 0 : F)] } });
  const steh = pose(r(B.stand), z0('stand'), sd(bein(F, 0, 0), bein(F, 0, 0))), halb = pose(r(B.halb), { lean: 36, flex: 30, arms: { at: [.26, .34, .22] }, want: { elbow: 146 } }, sd(bein(F, 0, 10), bein(F, 0, 10))), hock = pose(B.hocke, { pos: [0, .47, -.22], lean: 36, flex: 58 }, sd(vorn, vorn)), st = pose(B.stuetz, sd(hinten, hinten));
  const tiefer = zw(halb, hock, .55, { want: { elbow: 150 }, free: ['arms.at.1'] });
  const eins = (l, rr, frei) => pose(S, { pos: [0, .56, -.22], lean: 50, flex: 45, nod: -16 }, sd(l, rr), frei ? { want: { elbow: 170 }, free: ['y'] } : { want: { elbow: 170, [rr === hinten ? 'kneeR' : 'kneeL']: 172 }, free: ['y', 'z'] }), stz = (l, rr) => pose(S, { pos: [0, S.pos[1] + .03, S.pos[2]], lean: S.lean + 4 }, sd(l, rr), { want: { elbow: 170 }, free: ['lean'] });
  return folge([[steh, .2, .3], [halb, 0, .15], [tiefer, 0, .15], [hock, .08, .24], [eins(vorn, heb, 1), 0, .24], [eins(vorn, hinten), .05, .24], [stz(heb, hinten), 0, .24], [st, .3, .24], [stz(hinten, heb), 0, .24], [eins(hinten, vorn), .05, .24], [eins(heb, vorn, 1), 0, .24], [hock, .08, .15], [tiefer, 0, .15], [halb, 0, .3]], undefined, { still: 5 });
};
const burpeeKlimmzug = () => {
  const y = 2.24, an = { arms: { at: [.26, y, .06], el: [.8, -.5, .2], hand: { flat: [0, .9, .35], palm: [0, -.35, .9] } } }, frei = { legs: { at: [.1, .3, -.12], out: 4, heel: 60, knee: [.05, .1, 1] } };
  const hang = pose({ pos: [0, 1.22, .03], lean: 0, flex: 0, nod: -6 }, an, frei, { want: { elbow: 168, knee: 140 }, free: ['y', 'legs.at.1'] }), oben = pose({ pos: [0, 1.52, .0], lean: -8, flex: -6, nod: 0 }, an, frei, { want: { elbow: 40, knee: 130 }, free: ['y', 'legs.at.1'] });
  const unten = pose(B.landung, { arms: { at: [.3, 1.02, .4], el: [.4, -1, -.3], hand: { flat: [0, .3, 1], palm: [0, -1, .3] } } });
  return folge([...RUNTER, [B.tief, .06, .34], [B.stuetz, .04, .18], ...RAUF.with(1, [B.hocke, .04, .18]), [B.auf, 0, .1], [hoch_, 0, .07], [pose(ab_, { arms: { at: [.26, 2.0, .2] } }), 0, .14], [hang, .08, .6], [oben, .15, .6], [hang, .08, .32], [unten, .03, .35]], [58, 6], { still: 13, props: [cyl([-.7, y, .06], [.7, y, .06], .016), [-1, 1].map(s => cyl([s * .7, 0, .06], [s * .7, y, .06], .025, { q: .6 }))] });
};
const burpeeKiste = () => {
  const h = .45, z = .98, drauf = o => ({ legs: { at: [.14, h, z], out: 6, heel: 0, knee: [.12, .15, 1] } });
  const vorn = { arms: { at: [.22, h + .75, z + .38], el: [.5, -1, -.4], hand: { flat: [0, .1, 1], palm: [-1, 0, 0] } } }, D = .44, arm = (y, zz) => ({ arms: { at: [.24, y, zz], el: [.6, -1, -.4], hand: { flat: [0, .1, 1], palm: [-1, 0, 0] } } }), a = fest(pose(ab_, { pos: [0, 1, .08], lean: 14, flex: 0, nod: -12, want: { knee: 158 }, free: ['y'] }, { arms: { at: [.26, 1.56, .66] } }));
  const land = pose({ pos: [0, h + .56, z - .2], lean: 42, flex: 6, nod: -20 }, vorn, drauf(), { want: { knee: 90, com: 0 }, free: ['y', 'z'] }), steh = pose(B.stand, { pos: [0, h + .93, z], arms: { at: [.29, h + .79, z + .05] } }, drauf()), an = fest(pose(land, { pos: [0, h + .68, z - .14], lean: 34 }, { legs: { heel: 14 } }, arm(h + .86, z + .4), { want: { knee: 112 }, free: ['y'] }));
  const F = [flug(a, an, D, .22, y => pose(arm(1.62, .86), { legs: { at: [.13, y + .03, .1], heel: 62, knee: [.12, .3, 1] }, lean: 20 })), flug(a, an, D, .6, () => pose(arm(1.42, 1.12), { legs: { at: [.14, .62, .6], heel: 30, knee: [.12, .8, 1] }, lean: 36, flex: 10 }))];
  const eins = (p, l, r, o) => pose({ pos: p, lean: 6, flex: 0, nod: 10 }, { arms: { at: [.31, p[1] - .13, p[2] + .06], el: [.4, 0, -1], hand: { flat: [0, -1, .1], palm: [-1, 0, 0] } } }, { legs: { out: 6, knee: [.12, .15, 1] }, legL: { at: [.14, ...l], heel: l[2] || 0 }, legR: { at: [-.14, ...r], heel: r[2] || 0 } }, o);
  const f = (y, zz, hh = 0) => [y, zz, hh], fx = a => { for (const sd of ['legL', 'legR']) { a[sd].heel = a[sd].at[3] || 0; a[sd].at = a[sd].at.slice(0, 3); } return a; };
  const ab0 = fx(eins([.05, 1.3, .86], f(h, z), f(h + .08, .6, 25), { lean: 10 })), ab1 = fx(eins([.02, 1.14, .8], f(h, z), f(.28, .5, 25), { lean: 14 })), ab2 = fx(eins([-.03, .9, .5], f(h + .07, .62, 30), f(0, .46), { lean: 12 })), ab3 = fx(eins([-.03, .91, .4], f(.16, .42, 30), f(0, .46))), ab4 = fx(eins([0, .9, .24], f(0, .02, 20), f(0, .46, 25))), ab5 = fx(eins([.04, .92, .06], f(0, 0), f(.08, .2, 30)));
  return folge([...RUNTER, [B.tief, .06, .34], [B.stuetz, .04, .18], ...RAUF.with(1, [B.hocke, .04, .2]), [B.auf, 0, .1], [zw(B.auf, a, .5, { legs: { at: [.13, 0, 0] }, want: { knee: 122 }, free: ['y'] }), 0, .07], [a, 0, D * .22], [F[0], 0, D * .38], [F[1], 0, D * .4], [an, 0, .16], [land, .06, .4], [steh, .2, .28], [ab0, 0, .2], [ab1, 0, .26], [ab2, .02, .24], [ab3, 0, .22], [ab4, 0, .22], [ab5, 0, .24]], [66, 10], { still: 15, fly: [[11, 14]], props: [box([0, h / 2, z + .04], [.32, h / 2, .27])] });
};
const hampelmann = () => {
  const arm = (x, y, bend = 8) => ({ arms: { up: [x, y, .06], bend, el: [0, -.2, -1], hand: 0, grip: 'flat' } }), f = (x, y, heel, pos, knee) => pose({ pos: [0, pos, 0], legs: { at: [x, y, 0], out: 10, heel } }, knee ? { want: { knee }, free: ['y'] } : {});
  return { keys: [pose(f(.07, 0, 8, .92, 164), arm(.2, -1)), pose(f(.2, .05, 40, 1.02), arm(1, .05)), pose(f(.36, 0, 8, .85, 163), arm(.2, 1, 12)), pose(f(.2, .05, 40, 1.02), arm(1, .05))], time: [[.05, .24], [0, .24], [.05, .24], [0, .24]], via: [0, 1, 0, 1], still: 2, cam: [24, 8], air: true };
};
const kniehebe = () => {
  const s = sd => (sd === 'L' ? 1 : -1), k = (sd, hoch) => { const o = sd === 'L' ? 'R' : 'L'; return pose({ pos: [0, .95, 0], lean: 4, twist: -8 * s(sd) }, { ['leg' + sd]: { at: [.1 * s(sd), hoch ? .4 : .2, hoch ? .22 : -.06], heel: hoch ? 15 : 45, out: 0, knee: [0, .4, 1] }, ['leg' + o]: { at: [-.1 * s(sd), hoch ? 0 : .03, hoch ? -.02 : .02], heel: hoch ? 26 : 35, out: 0, knee: [0, .15, 1] }, ['arm' + sd]: { up: [.14 * s(sd), -1, hoch ? -.75 : -.1], bend: 88, el: [0, 0, -1], hand: 0, grip: 'loose' }, ['arm' + o]: { up: [-.14 * s(sd), -1, hoch ? .62 : .1], bend: 100, el: [0, -.3, -1], hand: 0, grip: 'loose' } }, hoch ? { want: { ['knee' + o]: 168 }, free: ['y'] } : { pos: [0, .985, 0] }); };
  return { keys: [k('L', 1), k('R', 0), k('R', 1), k('L', 0)], time: [[.02, .17], [0, .17], [.02, .17], [0, .17]], via: [0, 1, 0, 1], still: 0, cam: [55, 8], air: true };
};
const ballWurf = () => { // ganz strecken bis auf die Zehen, dann Rumpf und Hüfte beugen, die Arme folgen; der Ball verlässt die Hände auf Kniehöhe
  const R = .13, a = (y, z, x = R + .005) => ({ arms: { at: [x, y, z], el: [.8, -.4, -.3], hand: { flat: [-.15, .1, 1], palm: [-1, 0, 0] } } }), f = (heel = 0) => ({ legs: { at: [.2, 0, 0], out: 14, heel } }), k = (lean, flex, nod, knee, ...o) => pose({ pos: [0, .93 - lean * .004, -lean * .004], lean, flex, nod }, f(), { want: { knee, com: 0 }, free: ['y', 'z'] }, ...o);
  const hoch = pose({ pos: [0, .99, .02], lean: -3, flex: -13, nod: -4 }, f(36), { arms: { at: [R + .005, 1.95, -.02], el: [.8, -.2, .6], hand: { flat: [-.1, 1, .1], palm: [-1, 0, 0] } } }, { want: { elbow: 158, knee: 172 }, free: ['y', 'arms.at.1'] });
  const griff = k(60, 10, -24, 78, a(R + .03, .36)), heb = k(34, 4, -12, 118, a(.62, .36)), nach = k(56, 32, -8, 112, a(.46, .34, .19));
  const keys = [hoch, k(9, 14, 4, 160, f(14), a(1.8, .4)), k(32, 26, 2, 142, a(1.27, .68)), k(50, 32, -4, 122, a(.7, .56)), nach, griff, zw(griff, heb, .4, { want: { elbow: 166, knee: 94, com: -1 }, free: ['y', 'z', 'arms.at.1'] }), heb, k(8, 0, -2, 160, a(1.12, .33)), k(-1, -4, -6, 170, f(10), a(1.6, .39))];
  return { keys, time: [[.1, .13], [0, .1], [0, .09], [0, .13], [.12, .45], [.1, .16], [0, .16], [0, .24], [0, .24], [0, .3]], via: [0, 1, 1, 1, 0, 0, 1, 1, 1, 1], still: 0, cam: [55, 8], props: [phase([ball([0, 0, .03], R, { f: 'mid' })], 5, 3), phase([ball([0, 0, 0], R, { path: [[3, 0, .7, .59], [3.35, 0, .46, .56], [3.7, 0, R, .52], [4.05, 0, R + .05, .47], [4.3, 0, R, .43], [4.8, 0, R, .39]] })], 3, 5)] };
};
const wellen = () => {
  const k = (v, knee) => pose(stand(.2, 14), { pos: [0, .78, -.14], lean: 28, nod: -14, twist: -v * 35, want: { knee, com: 0 }, free: ['y', 'z'] }, { armL: { at: [.22, .9 + v, .36], el: [.5, -1, -.6], hand: { ax: [0, 1, .25] } }, armR: { at: [-.22, .9 - v, .36], el: [-.5, -1, -.6], hand: { ax: [0, 1, .25] } } });
  const seil = (a, b, x) => { const P = [[a, 0, 0, 0], [b, .65, -.24, -(x + x)], [a, 1.3, -.46, 0], [b, 1.95, -.66, -(x + x)]], z = ['w', x * .35, .03, 3.1]; return [...P.slice(1).map((q, i) => band(P[i], q)), band(P[3], z, .0)]; };
  return { keys: [k(.18, 130), k(0, 123), k(-.18, 130), k(0, 123)], time: [[0, .13], [0, .13], [0, .13], [0, .13]], via: [1, 1, 1, 1], still: 0, cam: [58, 12], props: [seil('Lg', 'Rg', .22), seil('Rg', 'Lg', -.22), weg([cyl([0, 0, 3.1], [0, .16, 3.1], .05)])] };
};
/** Laufzyklus am Ort: je Seite Beinhaltung [z, y, Ferse] in vier Phasen, zweite Seite um zwei Phasen versetzt */
const lauf = (P, basis, beinKnie) => [0, 1, 2, 3].map(i => { const f = (sd, [z, y, heel]) => ({ ['leg' + sd]: { at: [sd === 'L' ? .1 : -.1, y, z], heel, out: 0, knee: beinKnie } }); return pose(basis(i), f('L', P[i]), f('R', P[(i + 2) % 4])); });
const SCHLITTEN = z => [box([0, .05, z + .12], [.28, .025, .42]), ...[-1, 1].flatMap(s => [cyl([s * .22, .07, z], [s * .22, 1.02, z], .022), cyl([s * .24, .02, z - .3], [s * .24, .02, z + .56], .022)]), cyl([0, .07, z + .28], [0, .3, z + .28], .02), cyl([0, .08, z + .28], [0, .2, z + .28], .19)];
const schieben = () => {
  const keys = lauf([[.02, 0, 22], [-.42, 0, 45], [-.72, .02, 62], [-.3, .16, 40]], i => pose({ pos: [0, i % 2 ? .74 : .72, -.06], lean: 56, nod: -30, arms: { at: [.22, .84, .87], el: [.6, -.6, -.4], hand: { ax: [0, 1, 0] } } }), [0, -.1, 1]);
  return { keys, time: keys.map(() => [0, .24]), via: [1, 1, 1, 1], still: 0, cam: [68, 8], anchored: true, props: [SCHLITTEN(.87)] };
};
const ziehen = () => {
  const keys = lauf([[-.24, 0, 20], [.06, 0, 0], [.34, 0, -6], [.05, .07, 10]], i => pose({ pos: [0, .74, -.22], lean: -2, nod: 0, arms: { at: [.17, .86, .28], el: [.5, -1, -.3], hand: { ax: [0, .6, 1] } } }), [0, .1, 1]);
  return { keys, time: keys.map(() => [0, .3]), via: [1, 1, 1, 1], still: 0, cam: [60, 10], anchored: true, props: [SCHLITTEN(1.55), ['L', 'R'].map(s => band([s, 0, 0, 0], ['w', s === 'L' ? .22 : -.22, .35, 1.55]))] };
};

export default {
  'turkish-get-up': eq => getup(eq), 'half-turkish-get-up': eq => getup(eq, true), 'kettlebell-arm-bar': armBar,
  burpee, 'step-back-burpee': schrittBurpee, 'burpee-pull-up': burpeeKlimmzug, 'burpee-box-jump': burpeeKiste, 'squat-thrust': kniebeugStuetz, 'jumping-jack': hampelmann, 'high-knees': kniehebe,
  'medicine-ball-slam': ballWurf, 'battle-rope-waves': wellen, 'sled-push': schieben, 'backward-sled-drag': ziehen,
  'back-extension': eq => strecker(eq === 'pl' ? { arm: mitScheibe, gewicht: SCHEIBE } : {}), 'back-extension-hold': () => strecker({ halten: 1 }), 'single-leg-back-extension': () => strecker({ winkel: 45, einbein: 1, cam: [-66, 10] }),
  '45-degree-hip-extension': eq => strecker({ winkel: 45, flex: 26, tief: 62, ...(eq === 'd1' ? { arm: mitHantel, gewicht: KURZ } : {}) }),
  'lying-back-extension': bauchHoch, superman, 'prone-swimmer': schwimmer, 'stability-ball-back-extension': ballRuecken, 'machine-back-extension': ruckenMaschine,
  'lying-leg-curl': liegend, 'seated-leg-curl': sitzend, 'standing-leg-curl': stehend, 'stability-ball-leg-curl': () => brueckenCurl('ball'), 'slider-leg-curl': () => brueckenCurl('scheibe'), 'suspension-leg-curl': () => brueckenCurl('schlinge'),
  'nordic-hamstring-curl': () => nordic(), 'band-assisted-nordic-curl': () => nordic(true), 'glute-ham-raise': ghr,
  'hip-thrust': eq => thrust(eq), 'single-leg-hip-thrust': eq => thrust(eq, { beine: EINBEIN }), 'paused-hip-thrust': eq => thrust(eq, { halt: 2.2 }), 'b-stance-hip-thrust': eq => thrust(eq, { beine: BSTAND }), 'frog-hip-thrust': eq => thrust(eq, { art: 'frosch' }),
  'glute-bridge': eq => bruecke(eq), 'single-leg-glute-bridge': eq => bruecke(eq, { beine: pose({ legL: { at: [.1, 0, .4], out: 4 } }, FREIBEIN) }), 'glute-bridge-march': marsch, 'frog-pump': eq => bruecke(eq, { art: 'frosch', halt: .15, zeit: [[.05, .45], [.15, .5]] }),
  'feet-elevated-glute-bridge': eq => ({ ...bruecke(eq, { beine: { legs: { at: [.12, .45, .44], out: 6, knee: [0, 1, .15] } }, hoch: -124 }), props: [quer(.45, .52, .45)] }), 'glute-bridge-hold': eq => bruecke(eq, { nur: 1 }),
  'quadruped-glute-kickback': vierKick, 'standing-glute-kickback': stehKick, 'prone-hip-extension': bauchHeben, 'reverse-hyperextension': umgekehrt,
  'single-leg-romanian-deadlift': eq => rdl1(eq), 'supported-single-leg-romanian-deadlift': eq => rdl1(eq, true), 'warrior-iii-hold': standwaage,
  'kettlebell-swing': () => swing(), 'single-arm-kettlebell-swing': einarm, 'alternating-kettlebell-swing': wechsel, 'american-kettlebell-swing': ueberKopf,
  'double-kettlebell-swing': () => swing({ breit: .29, out: 22, x: -.2, hand: PRON, p: [amArm('L'), amArm('R')], cam: [50, 8] }), 'kettlebell-side-swing': seitlich, 'dead-stop-kettlebell-swing': deadStop, 'dumbbell-swing': () => swing({ p: hantelAmArm }), 'banded-hip-swing': bandSwing,
  'romanian-deadlift': eq => rdl(eq), 'paused-romanian-deadlift': eq => rdl(eq, { halt: 1.6 }), 'stiff-leg-deadlift': eq => rdl(eq, { knie: 168, y: .22 }), 'b-stance-romanian-deadlift': bstand,
  'good-morning': goodMorning, 'seated-good-morning': sitzendGM, 'cable-pull-through': pullThrough, 'jefferson-curl': jefferson,
  deadlift: eq => heben(eq, eq === 'tb' ? { knie: 84 } : eq === 'kb' ? { breit: .17, out: 14, knie: 94 } : {}),
  'sumo-deadlift': eq => heben(eq, { breit: .36, out: 38, knie: 86, com: -3.2, x: { bb: .15, kb: .045, d1: .03, k2: .11 }[eq], cam: [38, 8], last: { hand: { k2: VOR, d1: VOR }[eq] || 'over', z: .06, oben: eq === 'k2' ? .16 : .13 } }),
  'paused-deadlift': eq => heben(eq, { stopp: 1.3 }),
  'deficit-deadlift': eq => heben(eq, { h: .08, knie: 95, flex: 8, dazu: step(.08, .04, .2, .3) }),
  'rack-pull': eq => heben(eq, { start: .5, knie: 140, mitte: 152, dazu: [-1, 1].flatMap(s => [box([s * .5, .465, .08], [.03, .02, .3]), box([s * .5, .6, .36], [.03, .6, .03], { q: .6 }), box([s * .5, .6, -.2], [.03, .6, .03], { q: .6 })]) }),
  'snatch-grip-deadlift': eq => heben(eq, { x: .46, knie: 92, com: -3.5, flex: 8, cam: [42, 8] }),
  'suitcase-deadlift': koffer,
  'landmine-deadlift': landmineHeben,
  'banded-deadlift': eq => heben(eq, {}),
};
