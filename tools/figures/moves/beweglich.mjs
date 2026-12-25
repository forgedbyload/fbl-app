// Rotation, Antirotation, Dead Bug und die gesamte Beweglichkeit (Wirbelsäule, Hüfte, Beinrückseite, Schulter).
import { Q, V, ball, band, bench, box, cable, cyl, dumbbells, kettlebell, kettlebellTwo, medball, oneDumbbell, plate, pose, rep, rig, ring, sit, stand, straightHandle, supine, wall } from '../lib.mjs';

// ── Hilfen ──
const DEG = Math.PI / 180, HIP = [0, .929, 0], n = V.norm;
const root = p => Q.euler(p.lean || 0, p.yaw || 0, p.roll || 0);
/** Weltrichtung einer Richtung am Brustkorb */
const chestDir = (p, v) => { let q = root(p); const s = Q.euler((p.flex || 0) / 5, (p.twist || 0) / 5, (p.side || 0) / 5); for (let i = 0; i < 5; i++) q = Q.mul(q, s); return Q.rot(q, v); };
/** Becken aus beliebiger Drehung: Neigung, Drehung, Kippung */
const orient = q => { const x = Q.rot(q, [1, 0, 0]), y = Q.rot(q, [0, 1, 0]), z = Q.rot(q, [0, 0, 1]); return { lean: Math.asin(Math.max(-1, Math.min(1, -z[1]))) / DEG, yaw: Math.atan2(z[0], z[2]) / DEG, roll: Math.atan2(x[1], y[1]) / DEG }; };
/** Bein aus Weltrichtungen von Ober- und Unterschenkel */
const leg = (u, s, toes = 0, o = {}) => { u = n(u); s = n(s); const c = V.dot(u, s), q = V.sub(s, V.mul(u, c)); return { in: 'w', thigh: u, bend: Math.acos(Math.max(-1, Math.min(1, c))) / DEG, knee: V.len(q) < .02 ? [0, 0, 1] : V.mul(n(q), -1), toes, ...o }; };
/** Hüftmitte, wenn das Knie der Seite sd bei K liegt und der Oberschenkel in Richtung u zeigt */
const overKnee = (p, sd, K, u) => { const g = rig.side[sd]; return V.sub(V.sub(K, V.mul(n(u), g.m1)), Q.rot(root(p), V.sub(g.hp, HIP))); };
/** Oberschenkelrichtung zum festen Knie K bei gegebener Hüftmitte */
const toKnee = (p, sd, K) => n(V.sub(K, V.add(p.pos, Q.rot(root(p), V.sub(rig.side[sd].hp, HIP)))));
/** Beide Hände übereinander an einem Griff mit Achse ax (Daumen in Richtung ax) */
const grab = (c, ax, gap = .042, el) => { ax = n(ax); const h = s => ({ at: V.add(c, V.mul(ax, gap * s)), hand: { ax }, ...(el ? { el: [el[0] * s, el[1], el[2]] } : {}) }); return { armL: h(1), armR: h(-1) }; };
const alt = (move = 1, hold = .15) => [[hold, move], [hold, move]];
const flat = (dir, palm) => ({ flat: dir, palm });
const DOWN = flat([0, 0, 1], [0, -1, 0]);

// ── Rotation ──
/** Fuss am Boden bei Drehung des Beckens (yaw): Zehen a Grad nach aussen, turn dreht ihn auf dem Ballen nach links, der Ballen bleibt an Ort */
const foot = (sd, yaw, x, z, a, heel = 0, turn = 0) => { const s = sd === 'L' ? 1 : -1, r = d => [Math.sin(d * DEG) * .125, 0, Math.cos(d * DEG) * .125]; return { ['leg' + sd]: { at: V.sub(V.add([x * s, 0, z], r(a * s)), r(a * s + turn)), out: (a * s + turn - yaw) * s, heel } }; };
/** Beide Füsse beim Drehen: o von −1 (nach rechts, der linke Fuss dreht mit) bis 1 (nach links, der rechte dreht mit) */
const feet = (yaw, x, a, o, heel = 32, turn = 42) => ({ ...foot('L', yaw, x, 0, a, Math.max(0, -o) * heel, Math.min(0, o) * turn), ...foot('R', yaw, x, 0, a, Math.max(0, o) * heel, Math.max(0, o) * turn) });
const inHands = eq => ({ d1: () => oneDumbbell('x'), mb: () => medball('mid', .12), pl: () => plate('mid', [0, 0, 1], .16), kb: () => kettlebellTwo('goblet'), bw: () => [] })[eq]();
const REACH = { d1: .165, mb: .125, pl: .165, kb: .06, bw: .025 };
/** Beide Handflächen seitlich am Gewicht, Mitte c und Blickrichtung des Brustkorbs; Punkte im Brustkorb */
const press = (p, eq, c) => { const w = REACH[eq], h = s => ({ in: 'c', at: [c[0] + s * w, c[1], c[2]], el: [s * .9, -.7, -.2], hand: { flat: chestDir(p, [0, .15, 1]), palm: chestDir(p, [-s, 0, 0]) } }); return { armL: h(1), armR: h(-1) }; };
/** Hin und her mit eigener Zwischenhaltung je Richtung: Rumpf und Becken gehen voraus, Hände und Gewicht folgen */
const sway = (a, hin, b, her, t = .5, hold = .12) => ({ keys: [a, hin, b, her], via: [0, 1, 0, 1], time: [[hold, t], [0, t * .85], [hold, t], [0, t * .85]] });
const russian = eq => { // Schwerpunktprüfung kennt das sitzende Gesäss nicht als Auflage
  const k = (t, x, o = {}) => { const y = { mb: 1.25, kb: 1.31 }[eq] || 1.2, h = x ? 0 : .05, p = { pos: [0, .1, -.1], lean: -38, flex: 14, twist: t, turn: -t * .35, nod: 8, side: t * -.06 }; return pose(p, eq === 'bw' ? { arms: { in: 'c', at: [.03, 1.17 + h * .5, .3], el: [1, -.5, -.2], hand: 0, grip: 'fist' } } : press(p, eq, [x, y + h, .35 + h * .6]), { legs: { at: [.1, 0, .5], out: 4 }, want: { 'low:glutes': -1 }, free: ['y'] }, o); };
  return { ...sway(k(-54, -.07), k(10, 0), k(54, .07), k(-10, 0)), still: 2, cam: [38, 16], ok: ['balance'], props: inHands(eq) };
};
const obliqueTwist = () => {
  const k = (t, y, o = 0) => pose(feet(y, .17, 14, o, 14, 18), { twist: t, yaw: y, turn: -t * .3, pos: [t * .0004, .925, 0], arms: { in: 'c', at: [.03, 1.27, .2], el: [1, -.12, .1], hand: 0, grip: 'fist' } });
  return { ...sway(k(-48, -14, -1), k(4, 5), k(48, 14, 1), k(-4, -5), .48), still: 2, cam: [28, 12] };
};
/** Beide Handflächen seitlich am Gewicht: Mitte c, halbe Breite w, Hände drehen sich um y Grad nach links */
const ends = (c, y, w, f = .1) => { const x = [Math.cos(y * DEG), 0, -Math.sin(y * DEG)], d = [Math.sin(y * DEG), f, Math.cos(y * DEG)], h = s => ({ at: V.add(c, V.mul(x, w * s)), el: [s * .8, -.7, -.2], hand: flat(d, V.mul(x, -s)) }); return { armL: h(1), armR: h(-1) }; };
// Zug von der linken Seite: Festpunkt oben oder unten, Hände zusammen am Griff
const chop = (eq, up) => {
  const load = eq === 'd1' || eq === 'mb', a = [1.3, up ? .2 : 2.05, .1], legs = (y, o) => feet(y, .27, 14, o), E = [.5, -.8, -.2];
  const h = (c, y, ax) => (load ? ends(c, y, REACH[eq], .1) : grab(c, ax, .042, E)), g = load ? .9 : 1; // seitlich gefasste Gewichte liegen näher am Körper
  // Arme lang wie ein Hebel. Ziehen: Hüfte und Rumpf zuerst, die Hände kommen nach. Zurück: der Rumpf bremst, die Hände gehen voraus.
  const [s, e] = up ? [
    pose({ twist: 40, yaw: 26, lean: 30, flex: 16, pos: [.06, .76, -.07], nod: -12 }, legs(26, .7), h([.42, .62, .33 * g], 56, [.4, .7, .5])),
    pose({ twist: -40, yaw: -26, lean: 0, flex: -4, side: 6, pos: [-.06, .915, .02], nod: -12 }, legs(-26, -1), h([-.43 * g, 1.67, .34 * g], -56, [.45, .75, .5]))] : [
    pose({ twist: 42, yaw: 22, side: -6, pos: [.05, .915, 0], nod: -10 }, legs(22, .7), h([.4 * g, 1.64, .27 * g], 52, [-.45, .75, .5])),
    pose({ twist: -38, yaw: -28, lean: 28, flex: 16, pos: [-.05, .78, -.06] }, legs(-28, -1), h([-.39, .66, .33 * g], -52, [.35, .75, .5]))];
  const way = (tw, y, x, hy, o) => pose({ twist: tw, yaw: y, lean: 12, flex: 5, pos: [0, .86, -.03] }, legs(y, o), h([x, hy, .61 * g], x * 80, [.05, .8, .5])), hin = way(up ? 10 : 12, -12, .1, up ? 1.08 : 1.28, -.45), her = way(-4, 2, .04, up ? 1.16 : 1.14, -.15);
  return { keys: [s, hin, e, her], via: [0, 1, 0, 1], time: [[.2, .42], [0, .34], [.2, .62], [0, .62]], still: 2, cam: [20, 10], anchored: !load, props: load ? inHands(eq) : pull(eq, a) };
};
/** Kabelzug oder Band am Festpunkt a zur Mitte der Hände, dazu der Griff */
const pull = (eq, a) => [...(eq === 'ca' ? cable(a, 'mid').slice(0, 3) : [...band(['w', ...a], ['mid', 0, 0, 0]), box([a[0] + .04, a[1], a[2]], [.03, .05, .05]), cyl([a[0] + .06, 0, a[2]], [a[0] + .06, 2.15, a[2]], .03, { q: .6, o: 1 })]), cyl([-.14, 0, 0], [.055, 0, 0], .014, { f: 'L' })];
const horizontal = eq => {
  const k = (t, y, o) => pose(feet(y, .2, 12, o, 30, 38), { twist: t * .8, yaw: y, turn: -t * .15, pos: [t * .0005, .915, 0], ...Object.fromEntries(Object.entries(grab([0, 1.27, .575], [0, 1, 0], .042)).map(([a, v]) => [a, { ...v, in: 'c' }])) });
  return { keys: [k(56, 24, .6), k(6, -9, -.35), k(-56, -30, -1), k(0, -4, -.35)], via: [0, 1, 0, 1], time: [[.2, .42], [0, .36], [.25, .62], [0, .58]], still: 2, cam: [15, 18], anchored: true, props: pull(eq, [1.3, 1.27, .25]) };
};
const landmineRotation = () => {
  const P = [0, .04, 1.55], L = 1.72, k = (x, y, t, o) => { const c = [x, y, P[2] - Math.sqrt(L * L - x * x - (y - P[1]) ** 2)], ax = V.sub(c, P); return pose(feet(t * .5, .22, 14, t / 32, 30, 40), { twist: t, yaw: t * .5, lean: 4, ...grab(c, ax, .04, [.8, -.6, -.2]) }, o); };
  const l = k(.4, 1.08, 32, { pos: [.03, .885, -.05] }), r = k(-.4, 1.08, -32, { pos: [-.03, .885, -.05] });
  return { keys: [l, k(0, 1.42, 0), r, k(0, 1.42, 0)], via: [0, 1, 0, 1], time: [[.15, .6], [0, .6], [.15, .6], [0, .6]], still: 0, cam: [118, 14], anchored: true,
    props: [cyl([-L, 0, 0], [.12, 0, 0], .014, { f: 'L' }), cyl([-.26, 0, 0], [-.21, 0, 0], .15, { f: 'L' }), box([0, .03, P[2]], [.07, .03, .07])] };
};
// Rückenlage quer (Kopf bei −x): lean dreht den Körper um seine Längsachse
const wiper = () => {
  const k = t => ({ roll: 90, lean: -90 + t, twist: t, pos: [0, .12, 0], armL: { at: [-.44, 0, -.74], el: [-1, 0, 0], hand: flat([0, 0, -1], [0, -1, 0]) }, armR: { at: [-.44, 0, .74], el: [-1, 0, 0], hand: flat([0, 0, 1], [0, -1, 0]) }, legs: { thigh: [.02, .02, 1], bend: 4, toes: 25 }, want: { 'low:trunk': -.8 }, free: ['y'] });
  return { keys: [k(-58), k(58)], time: alt(1.5, .2), cam: [60, 24] };
};
const hangingWiper = () => {
  const C = Q.euler(-48, 0, 0), k = t => pose(orient(Q.mul(C, Q.axis([0, 1, 0], t))), { twist: -t, flex: 6, nod: 15, pos: [0, 1.62, .3], arms: { at: [.3, 2.3, 0], el: [.7, -.5, -.2], hand: 'over' }, legs: { thigh: [.02, .35, 1], bend: 5, toes: 30 }, want: { elbow: 170 }, free: ['y'] });
  return { keys: [k(-55), k(0), k(55), k(0)], via: [0, 1, 0, 1], time: [[.2, .65], [0, .65], [.2, .65], [0, .65]], still: 0, cam: [28, 6], air: true, props: [cyl([-.75, 2.3, 0], [.75, 2.3, 0], .016), ...[-1, 1].map(s => cyl([s * .75, 0, 0], [s * .75, 2.3, 0], .025, { q: .6, o: 1 }))] };
};
const rotThrow = () => {
  const c = [.6, 1.2, .3], W = 1.42, B = (p, a, b) => ball(p, .12, { on: [a, b] }), out = ends([.62, 1.2, .3], 72, .125), open = ends([.62, 1.18, .3], 72, .16);
  const base = pose({ pos: [0, .87, 0], twist: 5, lean: 6, ...feet(0, .26, 14, 0) }, ends([.02, 1.12, .36], 5, .125)), end = pose({ pos: [.07, .87, .02], twist: 36, yaw: 48, lean: 5, ...feet(48, .26, 14, 1, 45, 72) }, out), o = pose(end, open);
  const wind = pose({ pos: [-.1, .83, -.03], twist: -38, yaw: -26, lean: 12, ...feet(-26, .26, 14, -.6) }, ends([-.4, 1.0, .22], -56, .125)), drive = pose({ pos: [0, .84, 0], twist: -22, yaw: 24, lean: 10, ...feet(24, .26, 14, .6, 45, 72) }, ends([-.08, 1.08, .42], 2, .125));
  const catched = pose({ pos: [.03, .85, 0], twist: 26, yaw: 24, lean: 7, ...feet(24, .26, 14, .5, 45, 72) }, ends([.36, 1.14, .36], 50, .125)); // Ball auffangen: Arme und Hüfte geben nach
  return { keys: [base, wind, drive, end, o, o, o, o, o, catched], via: [0, 0, 1, 1, 0, 0, 0, 0, 0, 1],
    time: [[.1, .5], [.04, .2], [0, .16], [0, .06], [0, .06], [0, .06], [0, .09], [0, .09], [0, .2], [0, .4]], still: 3, cam: [12, 10], ok: ['reach'],
    props: [ball([0, 0, 0], .12, { f: 'mid', on: [8, 4] }), B([.88, 1.22, .3], 4, 5), B([W - .13, 1.23, .29], 5, 6), B([1.1, 1.22, .29], 6, 7), B([.85, 1.2, .3], 7, 8), box([W + .03, 1.1, .1], [.03, 1.1, .8], { q: .28, o: 1 })] };
};
// Voller Kreis: linke Hand vorne → links → hinten, dann übernimmt die rechte
const held = (l, on) => l.map(s => ({ ...s, on }));
const aroundWorld = () => {
  const L = { f: [.03, .88, .23], s1: [.38, .86, .1], s2: [.38, .87, -.1], b: [.03, .92, -.25] }, A = { f: [-1, 0, 0], s1: [-.3, 0, 1], s2: [.4, 0, 1], b: [1, 0, .2] }, m = v => [-v[0], v[1], v[2]];
  // Das Becken weicht der Kugel aus, die freie Hand wartet schon am Übergabepunkt
  const k = (l, r, x = 0, z = 0) => pose(stand(.13, 10), { pos: [x, .93, z], roll: x * 90, side: -x * 150, lean: -z * 90, armL: { at: L[l], el: [.35, -.3, -.9], hand: { ax: A[l] } }, armR: { at: m(L[r]), el: [-.35, -.3, -.9], hand: { ax: m(A[r]) } } });
  return { keys: [k('f', 'f', 0, -.018), k('s1', 's1', -.02), k('s2', 's2', -.022), k('b', 'b', 0, .018), k('s2', 's2', .022), k('s1', 's1', .02)], via: Array(6).fill(1), time: [[0, .34], [0, .27], [0, .34], [0, .34], [0, .27], [0, .34]], still: 1, cam: [35, 18], props: [held(kettlebell('L'), [0, 3]), held(kettlebell('R'), [3, 0])] };
};
// Acht um die Beine: Übergabe jeweils hinter dem Knie zwischen den Beinen hindurch
const figureEight = () => {
  const m = v => [-v[0], v[1], v[2]], P = { in: [-.13, .42, -.13], front: [.1, .5, .3], wait: [.02, .52, .16], out: [.5, .44, .1], back: [.4, .42, -.2], hand: [.15, .42, -.15] }, A = { in: [0, 0, 1], front: [-1, 0, .3], wait: [.1, .95, .45], out: [0, 0, 1], back: [.8, 0, .6], hand: [1, 0, .3] };
  const k = (l, r, t) => ({ pos: [0, .57, -.3], lean: 56, flex: 14, twist: t, nod: -20, legs: { at: [.31, 0, 0], out: 24 }, armL: { at: P[l], el: [.6, .1, -.8], hand: { ax: A[l] } }, armR: { at: m(P[r]), el: [-.6, .1, -.8], hand: { ax: m(A[r]) } } });
  const keys = [k('hand', 'in', 12), k('wait', 'front', 4), k('front', 'out', -8), k('in', 'back', -12), k('in', 'hand', -12), k('front', 'wait', -4), k('out', 'front', 8), k('back', 'in', 12)];
  return { keys, via: keys.map(() => 1), time: keys.map((_, i) => [0, i % 4 === 3 || i % 4 === 0 ? .32 : .36]), still: 6, cam: [30, 12], props: [held(kettlebell('R'), [0, 4]), held(kettlebell('L'), [4, 0])] };
};

// ── Antirotation ──
const pallof = (eq, { kneel, over, hold } = {}) => {
  const body = kneel ? pose({ pos: [0, .47, 0], legL: { at: [.12, 0, .36], out: 4 }, legR: leg([-.02, -1, .02], [0, -.02, -1], 60), want: { 'low:legs': -.5 }, free: ['y'] }) : pose(stand(.17, 10), { pos: [0, .915, 0] });
  const dy = kneel ? -.43 : 0, wt = eq === 'd1', h = (y, z) => (wt ? ['L', 'R'].reduce((o, d, i) => { const s = i ? -1 : 1; o['arm' + d] = { at: [s * .165, y + dy, z], el: [s, -.6, -.3], hand: flat([0, .2, 1], [-s, 0, 0]) }; return o; }, {}) : grab([0, y + dy, z], over ? [0, .75, .65] : [0, 1, 0], .042, [1, -.5, -.3]));
  const near = pose(body, h(1.2, .22)), far = over ? pose(h(2.0, .06), { arms: { shrug: 16 } }) : h(1.24, .57), a = [1.25, kneel ? .8 : 1.22, .3];
  const way = over && h(1.66, .4);
  return { ...(over ? { keys: [near, way, far, way], via: [0, 1, 0, 1], time: [[.3, .5], [0, .5], [1, .5], [0, .5]], still: 2 } : { keys: hold ? [pose(near, far)] : [near, far], time: rep(1, 1, 1, .3) }), cam: [wt ? 48 : -40, 12], anchored: !wt, props: wt ? oneDumbbell('x') : pull(eq, a) };
};

// ── Dead Bug ──
const bugBase = pose(supine(), { nod: 8, arms: { up: [.02, -.02, 1], bend: 6, hand: 0 }, legs: { thigh: [.03, 0, 1], bend: 90, toes: 5 } });
const armBack = { up: [.12, .98, .12], bend: 6 }, armBackR = { up: [-.12, .98, .12], bend: 6 }, legOut = { thigh: [.06, -1, .16], bend: 5, toes: 15 }, legOutR = { thigh: [-.06, -1, .16], bend: 5, toes: 15 };
const four = (b, x, y, move = 1.1) => ({ keys: [b, x, {}, y], time: [[.1, move], [.25, move * .9], [.1, move], [.25, move * .9]] });
const deadBug = eq => {
  if (eq === 'bw') return { ...four(bugBase, { armR: armBackR, legL: legOut }, { armL: armBack, legR: legOutR }), cam: [118, 18] };
  const b = eq === 'd1' ? pose(supine(), { nod: 8, arms: { at: [.165, .62, -.42], el: [1, -.3, .3], hand: flat([0, 1, 0], [-1, 0, 0]) }, legs: bugBase.legs }) : pose(supine(), { nod: 8, arms: { at: [.13, .6, -.38], el: [1, 0, .3], hand: 0 }, legs: bugBase.legs });
  return { ...four(b, { legL: legOut }, { legR: legOutR }), cam: [118, 18], props: eq === 'd1' ? oneDumbbell('x') : [band(['w', .13, .35, -1.55], ['L', 0, 0, 0]), band(['w', -.13, .35, -1.55], ['R', 0, 0, 0]), cyl([-.3, .35, -1.55], [.3, .35, -1.55], .02), ...[-1, 1].map(s => cyl([s * .3, 0, -1.55], [s * .3, .9, -1.55], .025))] };
};
const heelTap = () => ({ ...four(bugBase, { legL: { thigh: [.05, -.8, .9], bend: 88, toes: -5 }, want: { 'low:footL': 0 }, free: ['legL.thigh.2'] }, { legR: { thigh: [-.05, -.8, .9], bend: 88, toes: -5 }, want: { 'low:footR': 0 }, free: ['legR.thigh.2'] }, .9), cam: [118, 16] });
const bugPullover = eq => {
  const w = eq === 'kb' ? .06 : .165, H = (z, y, up) => ({ at: [w, y, z], el: [.8, .3, .6], hand: eq === 'kb' ? 0 : flat(up, [-1, 0, 0]) });
  const b = pose(supine(), { nod: 8, arms: H(-.4, eq === 'kb' ? .66 : .69, [0, 1, 0]), legs: bugBase.legs }), back = { arms: H(-1.05, eq === 'kb' ? .22 : .17, [0, .25, -1]) };
  if (eq === 'd1') return { ...four(b, { ...back, legL: legOut }, { ...back, legR: legOutR }, 1.2), cam: [118, 18], props: oneDumbbell('x') };
  // Die Kugel führt im Bogen über den Kopf, nicht durch ihn hindurch
  const over = { arms: H(-.84, .54, [0, .7, -.7]) }, half = s => ({ ...over, [s > 0 ? 'legL' : 'legR']: { thigh: [.045 * s, -.72, .72], bend: 46, toes: 8 } });
  return { keys: [b, half(1), { ...back, legL: legOut }, half(1), {}, half(-1), { ...back, legR: legOutR }, half(-1)], via: [0, 1, 0, 1, 0, 1, 0, 1], time: [[.1, .65], [0, .6], [.2, .55], [0, .55], [.1, .65], [0, .6], [.2, .55], [0, .55]], still: 2, cam: [118, 18], props: kettlebellTwo('goblet') };
};
const ballBug = () => {
  const r = .24, c = [0, .53, -.33], hand = s => { const d = n([s * .4, .5, -.75]); return { at: V.add(c, V.mul(d, r)), el: [s, 0, -.2], hand: flat([0, .8, .55], V.mul(d, -1)) }; };
  const b = pose(supine(), { nod: 8, armL: hand(1), armR: hand(-1), legs: { thigh: [.05, .02, 1], bend: 92, toes: 5 } });
  const aL = { armL: { at: [.26, .16, -.98], hand: flat([0, .1, -1], [0, 1, .1]) }, legR: legOutR }, aR = { armR: { at: [-.26, .16, -.98], hand: flat([0, .1, -1], [0, 1, .1]) }, legL: legOut };
  return { ...four(b, aL, aR), cam: [118, 18], props: [ball(c, r)] };
};

// ── Bodenhaltungen ──
const KY = .055, BACK = [0, -.02, -1], yR = (d, v) => Q.rot(Q.axis([0, 1, 0], d), v), mx = v => [-v[0], v[1], v[2]];
const hipJ = (p, sd) => V.add(p.pos, Q.rot(root(p), V.sub(rig.side[sd].hp, HIP)));
/** Bein der Seite sd zum Knöchel in der Welt, Knie zeigt nach pole; bezieht sich auf die Hüftmitte in p */
const legTo = (p, sd, ankle, pole, toes = 0, o) => { const g = rig.side[sd], h = hipJ(p, sd), d = V.sub(ankle, h), D = Math.min(V.len(d), g.m1 + g.m2 - .002), u = n(d), x = (g.m1 ** 2 - g.m2 ** 2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, g.m1 ** 2 - x * x)), q = n(V.sub(pole, V.mul(u, V.dot(pole, u)))), k = V.add(V.mul(u, x), V.mul(q, y)); return leg(k, V.sub(V.mul(u, D), k), toes, o); };
/** Vierfüsslerstand, Kopf bei +z, Knie bei z = 0; u Richtung der Oberschenkel */
const QH = { at: [.19, 0, .47], el: [.3, .2, -1], hand: DOWN };
const quad = (o = {}, u = [0, -1, 0]) => { const p = pose({ lean: 82, nod: -14, arms: QH }, o), k = n(u); return pose(p, { pos: overKnee(p, 'L', [.1085, KY, 0], k), legs: leg(k, BACK, 62) }); };
const still = (k, cam, muscles, o = {}) => ({ keys: [k], cam, ...(muscles ? { muscles } : {}), ...o });
const HIPS = { in: 'p', at: [.165, 1.0, .03], el: [1, 0, -.6], hand: flat([-.35, -.5, .8], [-1, -.1, -.2]) };
// Rückenlage und Seitenlage quer, Kopf bei −x
const across = (t, o) => pose({ roll: 90, lean: -90 + t, pos: [0, .12, 0], want: { 'low:trunk': -.8 }, free: ['y'] }, o);


// ── Wirbelsäule ──
const SEITE = t => ({ roll: 90 - 7 * Math.max(0, 1 - t / 50), want: { 'low:trunk': -.9 } }); // Schulter breiter als Becken: Die Längsachse steigt zum Kopf hin an
const SP = { erector_spinae: 1, multifidus: .8 };
// Welle vom Becken zum Kopf: Das Becken kippt zuerst, die Wirbelsäule folgt, der Kopf kommt zuletzt
const catCow = () => { const k = (lean, flex, nod, pro) => quad({ lean, flex, nod, arms: { pro }, want: { elbow: 170 }, free: ['lean'] }); return { keys: [k(62, 68, 34, 14), k(82, 6, 18, 0), k(99, -34, -34, -10), k(80, 26, -20, 4)], via: [0, 1, 0, 1], time: [[.32, .8], [0, .7], [.32, .8], [0, .7]], still: 0, cam: [90, 10], muscles: { ...SP, rectus_abdominis: .45 } }; };
const threadNeedle = () => {
  const end = quad({ lean: 112, flex: 14, twist: 56, nod: 8, turn: 25, tilt: 14, want: { 'low:head': 0 }, free: ['lean'], armR: { at: [.5, .06, .4], el: [-.3, .6, -.6], hand: flat([1, 0, 0], [0, 1, 0]) }, armL: { at: [.24, 0, .62] } });
  // Hand löst sich, öffnet kurz zur Seite und gleitet dann zwischen Hand und Knie hindurch
  const open = quad({ lean: 84, twist: -16, turn: -8, armR: { at: [-.34, .2, .4], el: [-.7, .3, -.6], hand: flat([-.3, -.4, .8], [.5, -.8, 0]) }, armL: { at: [.2, 0, .5] } }), in_ = quad({ lean: 94, flex: 10, twist: 22, nod: 4, turn: 8, armR: { at: [.02, .13, .3], el: [-.5, .6, -.6], hand: flat([.8, -.2, .5], [0, -.3, .9]) }, armL: { at: [.22, 0, .56] } });
  return { keys: [quad(), open, in_, end, in_], via: [0, 1, 1, 0, 1], time: [[.2, .55], [0, .6], [0, .6], [.8, .65], [0, .65]], still: 3, cam: [35, 18], muscles: { ...SP, rhomboids: .8, trapezius_middle: .6, deltoid_posterior: .6 } };
};
const KISSEN = z => [box([-.8, .065, z], [.12, .065, .17])]; // Kopf liegt in Seitenlage auf
const openBook = () => {
  const b = t => across(90, { ...SEITE(t), twist: t, turn: t * .3, tilt: 26 - t * .16, legL: leg([0, -.26, 1], [1, -.02, -.03], 10), legR: leg([0, -.015, 1], [1, 0, -.03], 10), armR: { at: [-.46, .05, .62], el: [-1, .5, -.2], hand: flat([0, 0, 1], [0, 1, 0]) }, armL: { up: [-.38, 0, 1], bend: 6, hand: 0, el: [0, -1, 0], grip: 'flat' } });
  const up = (t, u) => pose(b(t), { armL: { up: u } }); // der Arm führt über die Senkrechte, der Brustkorb dreht nach
  return { keys: [b(0), up(26, [.42, .02, .91]), up(66, [.95, .04, .3]), up(84, [1, .05, -.36]), up(58, [.95, .04, .3]), up(22, [.42, .02, .91])], via: [0, 1, 1, 0, 1, 1], time: [[.25, .65], [0, .55], [0, .6], [.9, .6], [0, .5], [0, .55]], still: 3, cam: [38, 26], props: KISSEN(.03), muscles: { ...SP, obliques: .8, pectoralis_major: .7 } };
};
const quadRotation = () => {
  const k = t => { const p = { lean: 82, twist: t }; return quad({ twist: t, turn: t * .2, armL: { in: 'h', at: [.075, 1.64, -.075], el: [1, .1, .1], hand: flat(chestDir(p, [-.9, .25, -.1]), chestDir(p, [-.1, 0, 1])) }, want: { elbowR: 168 }, free: ['lean'] }); };
  return { keys: [k(-32), k(56)], time: rep(1.3, .5, 1.2, .2), cam: [40, 14], muscles: { ...SP, obliques: .7, rhomboids: .5 } };
};
const broomstick = () => {
  const k = (y, z, o) => pose({ lean: 90, pos: [0, .11, 0], flex: -8, nod: -6, arms: { up: [.76, y, z], bend: 4, el: [.2, 0, 1], hand: 'over' }, legs: { thigh: [.08, -1, 0], toes: 60 }, want: { 'low:trunk': -.8 }, free: ['y'] }, o);
  const a = [k(.65, -.02), k(.5, -.42), k(.05, -.65), k(-.42, -.5)];
  return { keys: [a[0], a[1], a[2], a[3], a[2], a[1]], via: [0, 1, 1, 0, 1, 1], time: [[.3, .5], [0, .5], [0, .5], [.3, .5], [0, .5], [0, .5]], still: 2, cam: [62, 24], props: straightHandle(.8), muscles: { ...SP, trapezius_lower: .8, rhomboids: .8, deltoid_anterior: .5 } };
};
const foamRoller = () => {
  const k = f => ({ lean: f > 0 ? -58 : -46, flex: f, pos: [0, .1, 0], nod: 5, legs: { at: [.14, 0, .6], out: 6 }, arms: { in: 'h', at: [.075, 1.62, -.075], el: [1, .25, .35], hand: flat([-1, .1, -.2], [0, .9, .4]) }, want: { 'low:glutes': -.8 }, free: ['y'] });
  return { keys: [k(8), k(-36)], time: rep(1.3, .5, 1.2, .3), cam: [100, 10], ok: ['balance'], props: [cyl([-.32, .075, -.3], [.32, .075, -.3], .075)], muscles: SP };
};
const childs = () => { const u = [.2, -.42, .88], p = { lean: 72 }; return still(pose(p, { flex: 74, nod: 8, pos: overKnee(p, 'L', [.2, KY, 0], u), legs: leg(u, [-.12, -.02, -1], 66), arms: { at: [.17, 0, .72], el: [.6, .4, -.4], hand: DOWN }, want: { 'low:head': 0 }, free: ['flex'] }), [62, 14], { erector_spinae: 1, latissimus_dorsi: 1, gluteus_maximus: .5 }); };
const cobraK = (o = {}) => pose({ lean: 76, flex: -42, nod: -12, pos: [0, .12, 0], legs: leg([.07, -.05, -1], [.02, -.05, -1], 76), arms: { at: [.24, 0, .43], el: [.3, 0, -1], hand: DOWN }, want: { 'low:thighs': -.5 }, free: ['y'] }, o);
const cobra = () => still(cobraK(), [62, 10], { rectus_abdominis: 1, obliques: .6, hip_flexors: .6 });
const dog = o => pose({ lean: 130, flex: -8, nod: 6, pos: [0, .72, -.28], arms: { at: [.2, 0, .5], el: [.8, .5, 0], hand: DOWN }, legs: { at: [.11, 0, -.72], heel: 6 }, want: { knee: 173, elbow: 173 }, free: ['y', 'z'] }, o);
const spinalTwist = () => still(across(72, { twist: 70, turn: 34, legL: { thigh: [-.62, .1, 1], bend: 88, toes: 15 }, legR: { thigh: [-.02, -1, .16], bend: 6, toes: 20 }, armL: { at: [-.44, 0, -.76], el: [-1, 0, 0], hand: flat([0, 0, -1], [0, -1, 0]) }, armR: { at: [-.44, 0, .72], el: [-1, 0, 0], hand: flat([0, 0, 1], [0, -1, 0]) } }), [18, 40], { gluteus_medius: 1, gluteus_maximus: .8, obliques: .8, erector_spinae: .8 });
const HANG = { in: 'w', up: [.06, -1, .02], bend: 6, hand: -20, grip: 'loose' };
// Kopf zuerst, dann Wirbel für Wirbel, erst am Schluss kippt das Becken. Beim Aufrollen richtet sich das Becken zuerst auf, der Kopf zuletzt.
const rollDown = () => ({ keys: [pose(stand(.11, 8), { arms: HANG }), { nod: 34, flex: 12, pos: [0, .932, -.005] }, { nod: 38, flex: 46, lean: 6, pos: [0, .93, -.03], want: { com: 0 }, free: ['z'] }, { nod: 26, flex: 66, lean: 62, want: { com: 0, knee: 172 }, free: ['z', 'y'] }, { nod: 34, flex: 60, lean: 16, want: { com: 0, knee: 172 }, free: ['z', 'y'] }, { nod: 36, flex: 26, pos: [0, .93, -.015] }], via: [0, 1, 1, 0, 1, 1], time: [[.3, .6], [0, .8], [0, 1.1], [.5, 1.1], [0, .8], [0, .6]], still: 3, cam: [78, 8], muscles: { ...SP, hamstrings: .8, calves: .45 } });
const sideStretch = () => still(pose(stand(.13, 10), { side: 34, roll: 4, pos: [.05, .925, 0], tilt: 8, armL: { in: 'c', up: [.12, 1, .05], bend: 36, el: [1, 0, .2], hand: 0, grip: 'flat' }, armR: { in: 'w', up: [-.1, -1, .06], bend: 10, hand: 0, grip: 'flat' }, want: { comx: 0 }, free: ['x'] }), [14, 8], { obliques: 1, latissimus_dorsi: 1 });
// Hände und Fussballen bleiben an Ort, nur Hüfte und Brust bewegen sich
const dogFlow = () => {
  const legs = { at: [.11, .02, -.86], heel: 12 }, arms = { at: [.22, 0, .46], el: [.45, .1, -1] }, low = { legs: { heel: 74, knee: [0, -1, .2] } };
  const cobra = pose(low, { lean: 66, flex: -38, nod: -14, pos: [0, .17, .1], want: { knee: 171, elbow: 158 }, free: ['y', 'z', 'lean'] });
  // Vorwärts durch den Stütz, zurück zieht zuerst die Hüfte nach oben und der Kopf fällt zuletzt
  const plank = pose(low, { lean: 84, flex: -4, nod: -10, pos: [0, .42, .0], legs: { heel: 58 }, want: { knee: 171, elbow: 160 }, free: ['y', 'z'] }), hips = pose(low, { lean: 100, flex: 16, nod: -4, pos: [0, .52, -.12], legs: { heel: 44 }, want: { knee: 165, elbow: 124 }, free: ['y', 'z'] });
  return { keys: [dog({ legs, arms }), plank, cobra, hips], via: [0, 1, 0, 1], time: [[.45, .8], [0, .7], [.45, .75], [0, .8]], still: 0, cam: [68, 10], muscles: { erector_spinae: 1, hamstrings: .8, rectus_abdominis: .8, latissimus_dorsi: .6 } };
};
const kneeToChest = () => {
  const p = pose(supine(), { pos: [0, .1, 0], lean: -94, flex: 6, nod: 10 }), u = [.05, .62, -.75], s = [0, -.1, 1], k = V.add(hipJ(p, 'L'), V.mul(n(u), rig.side.L.m1)), h = V.add(k, [0, .02, .1]);
  return still(pose(p, { legL: leg(u, s, 10), legR: { thigh: [-.05, -1, .02], bend: 4, toes: 25 }, armL: { at: V.add(h, [.045, 0, 0]), el: [.45, -1, 0], hand: flat([-1, .1, .1], [0, -1, -.1]), grip: 'loose' }, armR: { at: V.add(h, [-.05, 0, .05]), el: [-.45, -1, 0], hand: flat([1, .1, .1], [0, -1, -.1]), grip: 'loose' } }), [112, 16], { gluteus_maximus: 1, erector_spinae: .8 });
};
const pelvicTilt = () => { const k = t => pose({ lean: -90 - t, flex: t * 1.05, nod: 6, pos: [0, .1, 0], legs: { at: [.12, 0, .42], out: 4 }, arms: { at: [.34, 0, -.02], el: [.6, 0, -.6], hand: DOWN }, want: { 'low:trunk': -.8 }, free: ['y'] }); return { keys: [k(-13), k(15)], time: rep(1, .5, 1, .4), cam: [90, 8], muscles: { ...SP, rectus_abdominis: .8, gluteus_maximus: .45 } }; };

// ── Hüfte ──
// 90/90-Sitz: vorderes Bein front, th Drehung des Beckens; Richtungen gelten im Becken
const box90 = (front, th, o = {}, lift = 0) => {
  const s = front === 'L' ? 1 : -1, r = front === 'L' ? 'R' : 'L', d = (x, y, z) => yR(th, [x * s, y, z]);
  return pose({ yaw: th, pos: [0, .11, 0], ['leg' + front]: leg(d(.38, -.085, .92), d(-.95, .02, .3), 12), ['leg' + r]: leg(d(-.9, -.12 + lift, .42), d(-.38, lift * .7, -.92), 30), want: { 'low:glutes': -.8 }, free: ['y'] }, o);
};
const floorHand = (sd, x, z, th = 0, f = [0, 0, 1], el = [.4, 0, -1]) => { const s = sd === 'L' ? 1 : -1; return { at: yR(th, [x, 0, z]), el: yR(th, [el[0] * s, el[1], el[2]]), hand: flat(yR(th, f), [0, -1, 0]) }; };
const behind = th => ({ armL: floorHand('L', .28, -.12, th, [1, 0, 0]), armR: floorHand('R', -.28, -.12, th, [-1, 0, 0]) });
/** Knie und Knöchel aus einer Haltung mit Weltrichtungen */
const joints = (p, sd) => { const l = p['leg' + sd], g = rig.side[sd], u = n(l.thigh), k = V.add(hipJ(p, sd), V.mul(u, g.m1)), q = V.mul(l.knee, -1), f = n(V.sub(q, V.mul(u, V.dot(u, q)))), b = l.bend * DEG; return { k, a: V.add(k, V.mul(V.add(V.mul(u, Math.cos(b)), V.mul(f, Math.sin(b))), g.m2)), toes: l.toes }; };
/** Zwischenhaltung: Becken gemischt, Knöchel und Knie laufen gerade von a nach b, h hebt das Knie */
const between = (a, b, t, o = {}, h = 0, ya) => { const m = (x, y) => (x || 0) + ((y || 0) - (x || 0)) * t, p = { pos: V.mix(a.pos, b.pos, t), lean: m(a.lean, b.lean), yaw: m(a.yaw, b.yaw), flex: m(a.flex, b.flex) }; for (const sd of ['L', 'R']) { const x = joints(a, sd), y = joints(b, sd), an = V.mix(x.a, y.a, t); if (ya) an[1] = Math.max(ya, an[1]); p['leg' + sd] = legTo(p, sd, an, V.sub(V.add(V.mix(x.k, y.k, t), [0, h, 0]), hipJ(p, sd)), m(x.toes, y.toes)); } return pose(p, o); };
const HIPROT = { gluteus_medius: 1, gluteus_maximus: .7, adductors: .7, hip_flexors: .6 };
// Stützhände hinter dem Körper sind stark gestreckt, Gesäss trägt (Schwerpunktprüfung kennt nur die Füsse)
const hipSwitch = () => {
  const up = { legL: leg([.42, .75, .5], [.16, -.2, .2], 0), legR: leg([-.42, .75, .5], [-.16, -.2, .2], 0) }, mid = pose(box90('L', 0, { lean: -20, ...behind(0) }), up);
  const lay = { want: { 'low:glutes': -.8 }, free: ['y'] }, A = box90('L', 32, { lean: -12, ...behind(16) }), B = box90('R', -32, { lean: -12, ...behind(-16) }), M = pose(mid, lay), arms = { armL: mid.armL, armR: mid.armR };
  const lift = { legL: { toes: -10 }, legR: { toes: -10 } }, a = between(A, M, .5, { ...arms, ...lay, ...lift }, .08, .13), b = between(B, M, .5, { ...arms, ...lay, ...lift }, .08, .13);
  return { keys: [A, a, M, b, B, b, M, a], via: [0, 1, 1, 1, 0, 1, 1, 1], time: Array.from({ length: 8 }, (_, i) => [i % 4 ? 0 : .35, .42]), still: 0, cam: [28, 24], ok: ['balance', 'handgelenk'], muscles: HIPROT };
};
const hipHover = () => { const a = { lean: 4, armL: { at: [.2, .24, .42], el: [.6, -.6, -.4], hand: { ax: [-.2, 1, 0] }, grip: 'loose' }, armR: { at: [-.02, .24, .42], el: [-.6, -.6, -.4], hand: { ax: [.2, 1, 0] }, grip: 'loose' } }; return { keys: [box90('L', 0, a), box90('L', 0, { ...a, side: -5 }, .26)], time: rep(.9, .8, 1, .4), cam: [-28, 16], ok: ['balance'], muscles: { gluteus_medius: 1, hip_flexors: .6, obliques: .45 } }; };
const stretch90 = () => still(box90('L', 0, { lean: 40, flex: 10, nod: -8, armL: floorHand('L', .3, .68), armR: floorHand('R', -.2, .68) }), [62, 16], { gluteus_maximus: 1, gluteus_medius: 1, adductors: .4 }, { ok: ['balance'] });
const shinBox = () => {
  const arms = { up: [.12, -.15, 1], bend: 20, hand: 0, grip: 'loose' }, a = box90('L', 0, { lean: 14, flex: 6, arms }), th = 34, uL = yR(th, [.3, -1, .02]), uR = yR(th, [-.3, -1, .02]), KL = V.add(hipJ({ ...a, pos: [0, .11, 0] }, 'L'), V.mul(n([.38, -.1, .92]), rig.side.L.m1)); KL[0] -= .1; KL[1] = KY; KL[2] -= .1;
  const e = { yaw: th, lean: -3, flex: 0 }; e.pos = overKnee(e, 'L', KL, uL);
  const E = pose(e, { arms: { ...arms, up: [.12, -.2, 1] }, legL: leg(uL, [-.95, -.03, -.35], 30), legR: leg(uR, [-.5, -.03, -.87], 45) }), z = [.25, .5, .75].map(t => between(a, E, t, { arms }, 0, .07)), up = { want: { 'low:legs': -.6 }, free: ['y'] };
  return { keys: [a, ...z.map(p => pose(p, up)), pose(E, up), ...z.reverse().map(p => pose(p, up))], via: [0, 1, 1, 1, 0, 1, 1, 1], time: Array.from({ length: 8 }, (_, i) => [i % 4 ? 0 : .3, .32]), still: 4, cam: [48, 14], ok: ['balance'], muscles: { gluteus_maximus: 1, gluteus_medius: .8, quadriceps: .45, adductors: .45 } };
};
/** Halb kniend: rechtes Knie am Boden bei K, Oberschenkel in Richtung u, linker Fuss vorne */
const halfKneel = (u, foot, o = {}, K = [-.11, KY, 0], shin = BACK) => { const p = pose({ lean: 0 }, o); return pose({ pos: overKnee(p, 'R', K, u), legR: leg(u, shin, 62), legL: { at: foot, out: 4 }, arms: HIPS }, o); };
const HF = { hip_flexors: 1, quadriceps: .7 };
const couch = () => still(halfKneel([0, -.84, -.54], [.12, 0, .3], { lean: 4, flex: -6, legR: { toes: 76 } }, [-.11, KY, -.3], [0, 1, -.1]), [78, 10], { quadriceps: 1, hip_flexors: 1 }, { props: wall(-.44) });
const hipFlexor = () => still(halfKneel([0, -.86, -.5], [.12, 0, .5], { lean: -4 }), [75, 10], HF);
const pigeon = () => still({ lean: 44, flex: -30, nod: -6, pos: [0, .14, 0], legL: leg([.5, -.17, .85], [-.96, -.02, .2], 15), legR: leg([-.04, -.17, -1], [0, 0, -1], 66), arms: { at: [.22, 0, .36], el: [.4, 0, -1], hand: DOWN }, want: { 'low:thighs': -.5 }, free: ['y'] }, [48, 16], { gluteus_maximus: 1, gluteus_medius: 1, hip_flexors: .7 });
const figureFour = () => {
  const p = pose(supine(), { pos: [0, .1, 0], lean: -96, flex: 10, nod: 14 }), uR = [-.02, .86, -.5], K = V.add(hipJ(p, 'R'), V.mul(n(uR), rig.side.R.m1)), T = V.add(hipJ(p, 'R'), V.mul(n(uR), .2));
  return still(pose(p, { legR: leg(uR, [0, -.05, 1], 5), legL: legTo(p, 'L', V.add(K, [-.03, .07, -.045]), [1, .25, .2], -5), armL: { at: V.add(T, [.045, -.03, .08]), el: [1, -.2, -.3], hand: flat([-1, .1, .1], [0, .3, -1]) }, armR: { at: V.add(T, [-.06, .02, .085]), el: [-1, -.2, -.3], hand: flat([1, .1, .1], [0, .3, -1]) } }), [72, 16], { gluteus_medius: 1, gluteus_maximus: 1 });
};
const butterfly = () => { const p = { lean: 8, flex: 8, pos: [0, .105, 0] }; return still(pose(p, { nod: 4, legL: legTo(p, 'L', [.075, .085, .36], [1, .06, .3], 15), legR: legTo(p, 'R', [-.075, .085, .36], [-1, .06, .3], 15), arms: { at: [.05, .1, .43], el: [1, .1, -.3], hand: { ax: [-.6, .5, -.5] } }, want: { 'low:glutes': -.8 }, free: ['y'] }), [25, 18], { adductors: 1 }, { ok: ['balance'] }); };
// Frosch: Knie weit aussen fest, Hüfte dz hinter den Knien
const frogK = (dz, lean = 90) => { const X = .44, dx = X - rig.side.L.hp[0], y = Math.sqrt(rig.side.L.m1 ** 2 - dx * dx - dz * dz), u = [dx, -y, dz], p = { lean, flex: 2 }; const pos = overKnee(p, 'L', [X, KY, 0], u); return pose(p, { nod: -16, pos, want: { 'low:forearms': -.4 }, free: ['flex'], legs: { ...leg(u, [.06, -.02, -1], 5), out: 72 }, arms: { at: [.19, 0, .5 + (.17 - dz) * .5], el: [.25, -1, -.5], hand: DOWN } }); };
const frog = () => still(frogK(.15, 80), [140, 22], { adductors: 1, gluteus_medius: .3 });
const frogRock = () => ({ keys: [frogK(-.02, 78), frogK(.17, 82)], time: rep(1, .3, 1, .2), cam: [125, 18], muscles: { adductors: 1, gluteus_medius: .3 } });
const lateralKneel = () => {
  const K = [-.11, KY, 0], leg2 = { at: [.68, 0, .06], out: 72, knee: [1, .2, .25] }, b = { ...halfKneel([0, -1, 0], [0, 0, 0], {}, K) }, u = [-.6, -.8, .02], e = { lean: 0, flex: 6 }; b.legL = leg2; b.pos = overKnee({}, 'R', K, [0, -1, 0]);
  return { keys: [b, pose(e, { pos: overKnee(e, 'R', K, u), legR: leg(u, [0, .05, -1], 58) })], time: rep(1.1, .5, 1, .3), cam: [18, 12], muscles: { adductors: 1, gluteus_medius: .4 } };
};
const rockBack = () => { const l = { at: [.85, 0, 0], out: 5, knee: [0, 1, .3] }, f = (u, o) => { const q = quad({ arms: { at: [.2, 0, .52] }, ...o }, u); q.legR = leg(u, [0, .03, -1], 60); delete q.legs; q.legL = l; return q; }, m = f([0, -.9, .4], { lean: 72, flex: 13 }); return { keys: [f([0, -1, 0]), m, f([0, -.66, .75], { lean: 58, flex: 30 }), m], via: [0, 1, 0, 1], time: [[.25, .65], [0, .65], [.4, .55], [0, .55]], still: 2, cam: [38, 16], muscles: { adductors: 1, hamstrings: .4 } }; };
const squatDeep = o => pose(stand(.2, 26), { lean: 20, flex: 22, nod: -20, pos: [0, .28, -.2], want: { 'low:feet': 0, com: 0 }, free: ['z'] }, o);
const deepSquat = () => still(squatDeep({ armL: { at: [.012, .66, .24], el: [1, -.6, 0], hand: flat([0, 1, .25], [-1, 0, 0]) }, armR: { at: [-.012, .66, .24], el: [-1, -.6, 0], hand: flat([0, 1, .25], [1, 0, 0]) }, want: { com: 0 } }), [42, 10], { adductors: 1, gluteus_maximus: .7, calves: .6 });
const deepRotation = () => {
  const b = squatDeep({ lean: 18, flex: 62, pos: [0, .3, -.2], arms: { at: [.09, 0, .4], el: [.5, .1, -.6], hand: DOWN }, want: { com: 1 } });
  const up = s => ({ twist: s * 62, side: s * 4, turn: s * 22, ['arm' + (s > 0 ? 'L' : 'R')]: { at: [s * .42, 1.1, -.02], el: [s, -.3, -.6], hand: flat([s * .15, 1, 0], [0, 0, 1]) } });
  const way = s => ({ twist: s * 30, turn: s * 11, ['arm' + (s > 0 ? 'L' : 'R')]: { at: [s * .56, .52, .34], el: [s * .6, .1, -.6], hand: flat([s * .6, .3, .8], [0, -.5, .5]) } });
  return { keys: [b, way(1), up(1), way(1), {}, way(-1), up(-1), way(-1)], via: [0, 1, 0, 1, 0, 1, 0, 1], time: [[.15, .5], [0, .55], [.5, .5], [0, .5], [.15, .5], [0, .55], [.5, .5], [0, .5]], still: 2, cam: [30, 12], muscles: { adductors: 1, erector_spinae: .8, obliques: .6, gluteus_maximus: .5 } };
};
// Tiefer Ausfallschritt links, rechtes Bein gestreckt auf dem Ballen
const lunge = o => pose({ lean: 34, flex: 49, nod: -18, pos: [0, .4, -.1], legL: { at: [.22, 0, .32], out: 8 }, legR: { at: [-.1, 0, -.92], heel: 58, knee: [0, -1, .3] }, armL: { at: [.05, 0, .4], el: [.5, 0, -1], hand: DOWN }, armR: { at: [-.2, 0, .4], el: [-.5, 0, -1], hand: DOWN }, want: { kneeR: 172 }, free: ['z'] }, o);
const greatest = () => ({ keys: [lunge(), lunge({ lean: 30, flex: 68, pos: [0, .37, -.1], armL: { at: [.0, .0, .5], el: [.35, -1, -.7] } }), lunge({ lean: 36, flex: 40, twist: 62, turn: 25, armR: { at: [-.14, 0, .4] }, armL: { at: [.34, 1.2, .16], el: [.6, 0, -1], hand: flat([.1, 1, 0], [.3, 0, 1]) }, want: { kneeR: 172, elbowL: 166 }, free: ['z', 'armL.at.1'] })], time: [[.2, .8], [.5, 1.1], [.6, 1]], still: 2, cam: [48, 12], muscles: { hip_flexors: 1, adductors: .8, erector_spinae: .7, gluteus_maximus: .6, hamstrings: .5 } });
const spiderman = () => {
  const plank = { lean: 74, nod: -10, flex: 0, pos: [0, .5, -.05], arms: { at: [.2, 0, .45], el: [.5, .1, -.8], hand: DOWN }, legs: { at: [.1, .015, -.92], heel: 56, knee: [0, -1, .2] }, want: { knee: 173, hip: 167, elbow: 172 }, free: ['y', 'z', 'lean'] };
  const go = { lean: 47, flex: 37, pos: [0, .48, -.03], legL: { at: [.3, .12, -.2], heel: 30, knee: [.7, .3, .8] } };
  return { keys: [plank, go, { lean: 25, flex: 54, nod: -28, pos: [0, .385, -.04], legL: { at: [.33, 0, .32], heel: 0, out: 10, knee: [.25, .4, 1] }, want: { kneeR: 172 }, free: ['z'] }, go], via: [0, 1, 0, 1], time: [[.36, .5], [0, .5], [.9, .5], [0, .5]], still: 2, cam: [55, 12], muscles: { hip_flexors: 1, adductors: .8, gluteus_maximus: .5 } };
};
const oneLeg = o => pose({ pos: [-.1, .925, 0], legR: { at: [-.11, 0, 0], out: 6 }, arms: HIPS }, o);
const hipCars = () => {
  const L = (u, s, o) => oneLeg({ legL: leg(u, s, 5), ...o }), k = [L([.06, -.92, .38], [0, -.9, -.42]), L([.05, .12, 1], [0, -1, .05]), L([.8, .15, .55], [.05, -1, .05]), L([.93, -.12, -.1], [.2, -.45, -.85], { roll: 4 }), L([.35, -.82, -.38], [.05, -.25, -1], { lean: 6 })];
  return { keys: k, via: [0, 1, 1, 1, 1], time: [[.2, .9], [0, .8], [0, .8], [0, .8], [0, .8]], still: 2, cam: [32, 10], muscles: { hip_flexors: 1, gluteus_medius: 1, gluteus_maximus: .6, adductors: .6 } };
};
/** Pendelbein aus der Hüfte: a Oberschenkel, b Unterschenkel (Grad vor der Senkrechten), x seitlich. Das Knie bleibt locker und läuft dem Oberschenkel nach. */
const pend = (a, b, x = .04, toes = 8) => leg([x, -Math.cos(a * DEG), Math.sin(a * DEG)], [x * .5, -Math.cos(b * DEG), Math.sin(b * DEG)], toes);
const swingFB = () => {
  const k = (l, lean, o) => oneLeg({ armR: { in: 'w', at: [-.56, 1.12, .06], el: [-.2, -.8, -.7], hand: flat([0, .5, .8], [-1, 0, 0]) }, armL: HIPS, legL: l, lean, flex: -lean * .5, roll: 3, ...o });
  return { keys: [k(pend(-26, -58, .06, 28), 7), k(pend(6, -54, .05, 4), 4), k(pend(42, -4, .04, -4), -1), k(pend(70, 58, .04, 6), -6), k(pend(44, 34, .04, 0), -3), k(pend(16, -26, .05, -6), 2)], via: Array(6).fill(1), time: [[0, .22], [0, .2], [0, .27], [0, .27], [0, .2], [0, .24]], still: 3, cam: [82, 8], props: [box([-.6, 1.05, 0], [.03, 1.05, .45], { q: .3, o: 1 })], muscles: { hip_flexors: 1, hamstrings: 1, gluteus_maximus: .6 } };
};
const swingLR = () => {
  const h = s => ({ in: 'w', at: [s * .2, 1.3, .5], el: [s * .5, -1, 0], hand: flat([0, 1, .1], [0, 0, 1]) });
  /** c Spreizung nach aussen, z Weg vor dem Standbein; das Becken weicht zur Gegenseite aus */
  const k = (c, z, o) => { const a = Math.sin(c * DEG), y = -Math.cos(c * DEG); return oneLeg({ lean: 5, armL: h(1), armR: h(-1), legL: leg([a, y, z], [a * .9, y, z * .45], 8), pos: [-.1 - a * .035, .925, 0], ...o }); };
  return { keys: [k(-34, .44, { roll: -2, side: 4 }), k(4, .3, { roll: 4 }), k(48, .1, { roll: 9, side: -7 }), k(10, .26, { roll: 5 })], via: Array(4).fill(1), time: Array(4).fill([0, .34]), still: 2, cam: [158, 8], props: wall(.5, 1.05, .6), muscles: { adductors: 1, gluteus_medius: 1 } };
};
const SIDE = { at: [.3, 0, -.02], el: [.6, 0, -.4], hand: DOWN };
const march = () => { const b = pose(supine(), { nod: 6, arms: SIDE, legs: { thigh: [.06, -1, .02], bend: 4, toes: 10 } }); return { keys: [b, { legL: { thigh: [.05, .5, .86], bend: 118, toes: -5 } }, {}, { legR: { thigh: [-.05, .5, .86], bend: 118, toes: -5 } }], time: [[.1, .85], [.2, .85], [.1, .85], [.2, .85]], cam: [112, 16], muscles: { hip_flexors: 1, rectus_abdominis: .45, quadriceps: .45 } }; };
const happyBaby = () => {
  const p = { lean: -122, flex: 34, nod: 6, pos: [0, .13, 0] }, u = [.5, .2, -.84], s = [.02, .97, -.25], A = V.add(V.add(hipJ(p, 'L'), V.mul(n(u), rig.side.L.m1)), V.mul(n(s), rig.side.L.m2)), h = V.add(A, [.055, .03, -.06]);
  return still(pose(p, { legs: leg(u, s, -8), arms: { at: h, el: [1, -.1, .1], hand: { ax: [0, .5, .85] } }, want: { 'low:trunk': -.8 }, free: ['y'] }), [62, 18], { adductors: 1, gluteus_maximus: .8 });
};
// Das abgespreizte vordere Bein misst in der Seitenansicht mehr Hüftbeugung, als im Gelenk entsteht
const lizard = () => still(lunge({ lean: 54, flex: 30, nod: -34, pos: [0, .3, -.12], legL: { at: [.3, 0, .3], out: 12 }, armL: { at: [.1, 0, .53], el: [.2, -1, -.5] }, armR: { at: [-.18, 0, .53], el: [-.2, -1, -.5] }, want: { kneeR: 172, 'low:forearms': -.3 }, free: ['z', 'flex'] }), [55, 12], { hip_flexors: 1, adductors: 1, gluteus_maximus: .5 }, { ok: ['hueft-beugung'] });

// ── Beinrückseite, Waden, Quadrizeps ──
const HAM = { hamstrings: 1, calves: .5, gluteus_maximus: .3 };
const elephant = () => { const k = s => { const a = s > 0 ? 'L' : 'R', b = s > 0 ? 'R' : 'L'; return { ...pose(stand(.11, 4), { lean: 96, flex: 56, nod: 20, pos: [0, .9, -.1], arms: { at: [.13, .0, .2], shrug: 12, el: [.5, .3, -.6], hand: DOWN }, ['leg' + a]: { heel: 42 }, ['leg' + b]: { heel: 0 } }), want: { ['knee' + b]: 173, com: 3 }, free: ['y', 'z'] }; }; return { keys: [k(1), k(-1)], time: [[.35, .8], [.35, .8]], cam: [58, 10], muscles: HAM }; };
const standFold = () => still(pose(stand(.1, 5), { lean: 84, flex: 46, nod: 22, pos: [0, .9, -.1], arms: { ...HANG, up: [.03, -1, 0] }, want: { knee: 173, com: 0 }, free: ['y', 'z'] }), [75, 8], HAM);
const seatFold = () => still({ lean: 38, flex: 36, nod: 6, pos: [0, .11, 0], legs: leg([.05, .01, 1], [.05, .01, 1], 0, { knee: [0, 1, 0] }), arms: { at: [.11, .16, .87], el: [.8, -.6, 0], hand: { ax: [-.3, 1, 0] } }, want: { 'low:any': -.8 }, free: ['y'] }, [68, 14], HAM, { ok: ['balance'] });
const lyingHam = eq => {
  const p = pose(supine(), { pos: [0, .1, 0], nod: 6 }), u = [.02, 1, eq === 'ba' ? -.2 : -.12], H = hipJ(p, 'L'), T = V.add(H, V.mul(n(u), .3)), base = { legL: leg(u, u, 0, { knee: [0, 0, -1] }), legR: { thigh: [-.04, -1, .02], bend: 4, toes: 15 } };
  if (eq === 'ba') { const S = V.add(H, V.mul(n(u), .94)); return still(pose(p, base, { arms: { at: [.1, .46, -.5], el: [1, -.5, .1], hand: { ax: [0, .8, .6] } } }), [80, 12], HAM, { props: ['L', 'R'].map((f, i) => band([f, 0, 0, 0], ['w', S[0] + (i ? -.045 : .045), S[1], S[2] - .06])).concat(cyl([S[0] - .045, S[1], S[2] - .06], [S[0] + .045, S[1], S[2] - .06], .014)) }); }
  return still(pose(p, { flex: 22, nod: 14 }, base, { armL: { at: V.add(T, [.045, -.04, .075]), el: [1, -.4, 0], hand: flat([-1, .15, 0], [0, 0, -1]) }, armR: { at: V.add(T, [-.05, 0, .085]), el: [-1, -.4, 0], hand: flat([1, .15, 0], [0, 0, -1]) } }), [80, 12], HAM);
};
const kneelHam = () => { const p = { lean: 57, flex: 24 }, u = [0, -.9, .44]; return still(pose(halfKneel(u, [.12, 0, .62], p), { nod: -8, legL: { heel: -42, out: 0, knee: [0, 1, .2] }, arms: { in: 'w', at: [.25, 0, .4], el: [.4, .3, -1], hand: DOWN }, want: { kneeL: 168 }, free: ['legL.at.2'] }), [72, 10], HAM); };
const pancake = () => still({ lean: 46, flex: 32, nod: -10, pos: [0, .11, 0], legs: leg([.8, .01, .6], [.8, .01, .6], 0, { knee: [0, 1, 0] }), arms: { at: [.2, 0, .82], el: [.6, .4, -.5], hand: DOWN }, want: { 'low:trunk': -.8 }, free: ['y'] }, [32, 20], { adductors: 1, hamstrings: 1 }, { ok: ['balance'] });
const wallHands = (z, y = 1.3, x = .2) => ({ at: [x, y, z], el: [.4, -1, 0], hand: flat([0, 1, .1], [0, 0, 1]) });
const calfWall = () => still({ lean: 17, pos: [0, .84, -.06], legL: { at: [.1, 0, .16], out: 0 }, legR: { at: [-.1, 0, -.56], out: 0 }, arms: wallHands(.6), want: { kneeR: 173 }, free: ['y'] }, [78, 8], { calves: 1 }, { props: wall(.6), anchored: true });
const soleus = () => still({ lean: 6, pos: [0, .74, -.12], legL: { at: [.1, 0, .22], out: 0 }, legR: { at: [-.1, 0, -.3], out: 0 }, arms: wallHands(.52, 1.18), want: { ankleR: 72 }, free: ['y'] }, [78, 8], { calves: 1 }, { props: wall(.52), anchored: true });
const kneeWall = () => { const W = .36, k = (u, lean) => ({ ...halfKneel(u, [.12, 0, .1], { lean, arms: { in: 'w', ...wallHands(W, .98) } }, [-.11, KY, -.3]) }); return { keys: [k([0, -1, -.05], 4), k([0, -.86, -.5], 8)], time: rep(.9, .5, .9, .3), cam: [80, 10], props: wall(W), anchored: true, muscles: { calves: 1 } }; };
const ankleCars = () => {
  const p = { lean: -14, flex: 16, nod: 10, pos: [0, .11, 0] }, u = [.06, .62, .78], T = V.add(hipJ(p, 'L'), V.mul(n(u), .3)), N = 8;
  const k = i => { const a = i / N * 2 * Math.PI; return pose(p, { legL: { ...leg(u, [0, .12, 1], 18 + 30 * Math.cos(a)), out: 26 * Math.sin(a) }, legR: { at: [-.13, 0, .5], out: 5 }, armL: { at: V.add(T, [.05, -.06, -.03]), el: [1, -.2, -.3], hand: flat([-1, 0, .1], [0, .75, .6]) }, armR: { at: V.add(T, [-.05, -.055, .0]), el: [-1, -.2, -.3], hand: flat([1, 0, .1], [0, .75, .6]) }, want: { 'low:glutes': -.8 }, free: ['y'] }); };
  return { keys: Array.from({ length: N }, (_, i) => k(i)), via: Array(N).fill(1), time: Array(N).fill([0, .36]), still: 2, cam: [52, 12], ok: ['balance'], muscles: { calves: 1, tibialis_anterior: .8 } };
};
const quadStretch = () => { const p = { pos: [-.09, .925, 0], lean: -3 }, u = [.03, -1, .02], s = [-.02, .91, -.41], A = V.add(V.add(hipJ(p, 'L'), V.mul(n(u), rig.side.L.m1)), V.mul(n(s), rig.side.L.m2)); return still(oneLeg({ ...p, legL: leg(u, s, 45), armL: { in: 'w', at: V.add(A, [.0, .05, -.075]), el: [.4, .2, -1], hand: { ax: [-1, 0, 0] } }, armR: { in: 'w', at: [-.56, 1.2, .16], el: [-.2, -1, -.4], hand: flat([0, .6, .8], [-1, 0, 0]) } }), [70, 8], { quadriceps: 1, hip_flexors: .6 }, { props: [box([-.6, 1.05, .05], [.03, 1.05, .45], { q: .3, o: 1 })] }); };

// ── Schulter, Handgelenk, Nacken ──
const halo = eq => {
  // Eng um den Kopf: vor dem Gesicht, neben dem Ohr, tief hinter dem Nacken. Kopf und Brust bleiben ruhig.
  const w = eq === 'pl' ? .14 : .055, N = 8, P = eq === 'pl' ? [[0, 1.42, .33], [.17, 1.54, .28], [.21, 1.78, .06], [.15, 1.72, -.17], [0, 1.65, -.23]] : [[0, 1.42, .29], [.18, 1.54, .22], [.26, 1.69, .01], [.15, 1.69, -.17], [0, 1.63, -.22]], pts = [...P, ...P.slice(1, 4).reverse().map(mx)];
  const k = (c, i) => { const back = Math.max(0, -c[2]) / .24, b = Math.max(0, Math.min(1, (.3 - c[2]) / .5)), up = -.8 + 1.7 * b, vor = .35 + .7 * Math.sin(b * Math.PI); return pose(stand(.14, 10), { nod: 0, arms: {}, armL: { at: [c[0] + w, c[1], c[2]], el: [.7, up, vor], hand: flat([Math.min(0, c[0]) * 2, .8, .5 - back], [-1, 0, 0]) }, armR: { at: [c[0] - w, c[1], c[2]], el: [-.7, up, vor], hand: flat([Math.max(0, c[0]) * 2, .8, .5 - back], [1, 0, 0]) }, pos: [0, .932, 0] }); };
  return { keys: pts.map(k), via: Array(N).fill(1), time: Array(N).fill([0, .36]), still: 2, cam: [35, 12], props: eq === 'pl' ? plate('mid', [0, .35, 1], .135) : [ball([0, .1, 0], .085, { f: 'mid' }), ring([0, .01, 0], [0, 0, 1], .055, .013, { f: 'mid' })], muscles: { deltoid_posterior: .8, deltoid_lateral: .7, deltoid_anterior: .7, rotator_cuff: 1, trapezius_upper: .5 } };
};
const passThrough = eq => {
  const x = eq === 'ba' ? .6 : .68, r = Math.sqrt(1 - x * x), k = d => pose(stand(.13, 10), { arms: { up: [x, -r * Math.cos(d * DEG), r * Math.sin(d * DEG)], bend: 4, el: [.3, -.3, -1], hand: 'over' } }), a = [8, 65, 122, 180, 236, 292].map(k);
  return { keys: [...a, ...a.slice(1, 5).reverse()], via: [0, 1, 1, 1, 1, 0, 1, 1, 1, 1], time: Array.from({ length: 10 }, (_, i) => [i % 5 ? 0 : .15, .32]), still: 3, cam: [48, 10], props: eq === 'ba' ? band(['L', 0, 0, 0], ['R', 0, 0, 0]) : straightHandle(.78), muscles: { pectoralis_major: .8, deltoid_anterior: 1, rotator_cuff: 1 } };
};
// Zwei Kreise je Schleife, der erste klein, der zweite gross
const armCircles = () => { const N = 14; return { keys: Array.from({ length: N }, (_, i) => { const a = i / N * 4 * Math.PI, r = .34 - .17 * Math.cos(i / N * 2 * Math.PI); return pose(stand(.13, 10), { arms: { up: [1, .05 + r * Math.cos(a), r * Math.sin(a)], bend: 4, el: [0, -1, -.3], hand: 0, grip: 'flat', shrug: 5 + 14 * r * Math.cos(a), pro: 14 * r * Math.sin(a) } }); }), via: Array(N).fill(1), time: Array(N).fill([0, .2]), cam: [40, 10], still: 7, muscles: { deltoid_lateral: 1, deltoid_anterior: .7, deltoid_posterior: .7, rotator_cuff: .7 } }; };
const shoulderCars = () => {
  const D = [[.12, -1, .02], [.1, -.35, .93], [.08, .55, .83], [.1, 1, -.02], [.62, .6, -.5], [.72, -.2, -.66], [.4, -.82, -.42]];
  return { keys: D.map((u, i) => pose(stand(.12, 10), { armL: { up: u, bend: 3, el: [.5, 0, -1], hand: { ax: chestDir({}, [[0, 0, 1], [0, 1, .3], [0, .5, -.8], [-.3, 0, -1], [-.5, 0, -.8], [-.4, -.9, 0], [-.6, -.5, .6]][i]) }, grip: 'fist' }, armR: { up: [-.14, -1, .02], bend: 8, hand: 0, grip: 'fist' } })), via: D.map((_, i) => i ? 1 : 0), time: D.map((_, i) => [i ? 0 : .2, .5]), still: 4, cam: [50, 10], muscles: { rotator_cuff: 1, deltoid_anterior: .8, deltoid_lateral: .8, deltoid_posterior: .8 } };
};
const doorway = () => still({ lean: 8, flex: -4, pos: [0, .9, .02], legL: { at: [.09, 0, .22], out: 4 }, legR: { at: [-.09, 0, -.34], out: 4, heel: 30 }, arms: { in: 'w', up: [1, .02, -.42], bend: 90, el: [0, -1, 0], hand: 90, grip: 'flat' } }, [30, 10], { pectoralis_major: 1, pectoralis_minor: 1, deltoid_anterior: .7 }, { anchored: true, props: [-1, 1].flatMap(s => [box([s * .535, 1.05, .06], [.09, 1.05, .05], { q: .6, o: 1 })]).concat(box([0, 2.14, .06], [.65, .05, .05], { q: .6, o: 1 })) });
const floorPec = () => still({ roll: 90, lean: 146, twist: 6, pos: [0, .15, 0], turn: -12, tilt: -14, armL: { at: [-.4, 0, .66], el: [1, .2, 0], hand: flat([-.1, 0, 1], [0, -1, 0]) }, armR: { at: [-.3, 0, -.32], el: [.3, 1, -.4], hand: flat([-1, 0, 0], [0, -1, 0]) }, legL: leg([1, -.06, .05], [1, -.02, -.02], 50), legR: legTo({ roll: 90, lean: 146, pos: [0, .15, 0] }, 'R', [.42, .085, .36], [.8, .8, 0], 0), want: { 'low:trunk': -.8 }, free: ['y'] }, [168, 34], { pectoralis_major: 1, deltoid_anterior: .8, pectoralis_minor: .6 });
const benchLat = () => { const p = { lean: 107, flex: -18, nod: -6 }, u = [0, -1, -.02]; return still(pose(p, { pos: overKnee(p, 'L', [.1085, KY, 0], u), legs: leg(u, BACK, 62), arms: { in: 'w', up: [-.02, .4, 1], bend: 122, el: [0, -.4, 1], hand: 0, grip: 'flat' } }), [78, 10], { latissimus_dorsi: 1, triceps: .6, teres_major: .7 }, { props: bench({ head: .62, foot: 1.6 }) }); };
const latHang = () => still({ pos: [.09, .84, -.1], roll: 8, side: 24, lean: 10, tilt: -6, twist: 8, armL: { at: [0, 2.02, .1], el: [.6, 0, -.6], hand: { ax: [-1, 0, 0] } }, armR: { in: 'p', at: [-.165, 1.0, .03], el: [-1, 0, -.6], hand: flat([.35, -.5, .8], [1, -.1, -.2]) }, legs: { at: [.09, 0, .02], out: 6 }, want: { elbowL: 172 }, free: ['y'] }, [12, 8], { latissimus_dorsi: 1, teres_major: .7, obliques: .5 }, { anchored: true, props: [cyl([-.6, 2.02, .1], [.6, 2.02, .1], .016), ...[-1, 1].map(s => cyl([s * .6, 0, .1], [s * .6, 2.02, .1], .025, { q: .6, o: 1 }))] });
const sleeper = () => still(across(78, { ...SEITE(0), twist: 0, tilt: 26, legL: leg([.35, -.26, .8], [1, -.02, -.3], 15), legR: leg([.35, -.03, .8], [1, 0, -.3], 15), armR: { at: [-.22, .21, .3], el: [-1, -.3, .6], hand: flat([.8, .6, 0], [.6, -.8, 0]) }, armL: { at: [-.27, .25, .29], el: [.3, 1, .4], hand: flat([0, -.4, 1], [.5, -.85, 0]) } }), [22, 16], { rotator_cuff: 1, deltoid_posterior: 1 }, { props: KISSEN(.03) });
const crossBody = () => still(pose(stand(.13, 10), { turn: 10, armL: { at: [-.31, 1.34, .32], el: [.3, -1, .4], hand: flat([-1, -.02, .1], [0, 0, -1]) }, armR: { at: [.03, 1.36, .27], el: [-.8, -1, .2], hand: flat([.45, .9, 0], [0, 0, -1]) } }), [12, 10], { deltoid_posterior: 1, rotator_cuff: .7, rhomboids: .5, trapezius_middle: .4 });
const tricepsStretch = () => still(pose(stand(.13, 10), { nod: 6, armL: { in: 'c', at: [.03, 1.36, -.135], el: [.35, 1, .1], hand: flat([-.15, -1, 0], [0, 0, 1]) }, armR: { in: 'c', at: [.17, 1.69, -.0], el: [-.6, 1, .1], hand: flat([.75, 0, -.6], [0, -1, 0]), grip: 'loose' } }), [155, 10], { triceps: 1, latissimus_dorsi: .5 });
const wristRock = () => ({ keys: [quad({ arms: { at: [.19, 0, .44] } }, [0, -1, .16]), quad({ arms: { at: [.19, 0, .44] }, lean: 78 }, [0, -1, -.3])], time: [[.15, .9], [.35, .9]], cam: [68, 12], muscles: { forearms: 1 } });
const neckSide = () => still(pose(sit(.45, .42, .14), { tilt: 36, nod: 2, arms: { in: 'w', at: [.17, .6, .3], el: [.5, -.4, -1], hand: DOWN } }), [18, 8], { trapezius_upper: 1 }, { props: [box([0, .22, -.02], [.2, .22, .2])] });
const angels = () => { const b = pose(supine(), { nod: 4, legs: { at: [.13, 0, .44], out: 5 }, arms: { up: [.78, -.62, .0], bend: 92, el: [.25, -1, -.12], hand: 90, grip: 'flat' } }); return { keys: [b, { arms: { up: [.42, .9, .02], bend: 22, el: [1, -.25, -.1] } }], time: rep(1.4, .2, 1.4, .3), cam: [140, 38], ok: ['balance'], muscles: { trapezius_lower: 1, rotator_cuff: .8, pectoralis_major: .6, latissimus_dorsi: .5 } }; };

export default {
  'russian-twist': russian, 'oblique-twist': obliqueTwist, 'high-to-low-woodchop': eq => chop(eq, false), 'low-to-high-woodchop': eq => chop(eq, true), 'horizontal-cable-rotation': horizontal, 'landmine-rotation': landmineRotation,
  'windshield-wiper': wiper, 'hanging-windshield-wiper': hangingWiper, 'rotational-medicine-ball-throw': rotThrow, 'around-the-world': aroundWorld, 'figure-eight': figureEight,
  'pallof-press': eq => pallof(eq), 'half-kneeling-pallof-press': eq => pallof(eq, { kneel: 1 }), 'overhead-pallof-press': eq => pallof(eq, { over: 1 }), 'pallof-hold': eq => pallof(eq, { hold: 1 }),
  'dead-bug': deadBug, 'dead-bug-heel-tap': heelTap, 'dead-bug-pullover': bugPullover, 'stability-ball-dead-bug': ballBug,
  'cat-cow': catCow,
  'thread-the-needle': threadNeedle,
  'open-book-rotation': openBook,
  'quadruped-thoracic-rotation': quadRotation,
  'prone-broomstick-t-spine-drill': broomstick,
  'foam-roller-thoracic-extension': foamRoller,
  'childs-pose': childs,
  'cobra-stretch': cobra,
  'downward-dog': () => still(dog(), [72, 8], { hamstrings: 1, calves: .8, latissimus_dorsi: .7, erector_spinae: .5 }),
  'supine-spinal-twist': spinalTwist,
  'standing-roll-down': rollDown,
  'standing-side-stretch': sideStretch,
  'down-dog-to-cobra-flow': dogFlow,
  'knee-to-chest-stretch': kneeToChest,
  'pelvic-tilt': pelvicTilt,
  '90-90-hip-switch': hipSwitch,
  '90-90-hip-hover': hipHover,
  '90-90-stretch': stretch90,
  'shin-box-get-up': shinBox,
  'couch-stretch': couch,
  'half-kneeling-hip-flexor-stretch': hipFlexor,
  'pigeon-stretch': pigeon,
  'figure-four-stretch': figureFour,
  'butterfly-stretch': butterfly,
  'frog-stretch': frog,
  'rocking-frog-stretch': frogRock,
  'half-kneeling-lateral-lunge': lateralKneel,
  'adductor-rock-back': rockBack,
  'deep-squat-hold': deepSquat,
  'deep-squat-with-rotation': deepRotation,
  'worlds-greatest-stretch': greatest,
  'spiderman-stretch': spiderman,
  'hip-cars': hipCars,
  'front-to-back-leg-swing': swingFB,
  'side-to-side-leg-swing': swingLR,
  'lying-hip-flexor-march': march,
  'happy-baby-pose': happyBaby,
  'lizard-stretch': lizard,
  'elephant-walk': elephant,
  'standing-forward-fold': standFold,
  'seated-forward-fold': seatFold,
  'supine-hamstring-stretch': lyingHam,
  'half-kneeling-hamstring-stretch': kneelHam,
  'pancake-stretch': pancake,
  'wall-calf-stretch': calfWall,
  'soleus-stretch': soleus,
  'knee-to-wall-ankle-mobilisation': kneeWall,
  'ankle-cars': ankleCars,
  'standing-quad-stretch': quadStretch,
  'halo': halo,
  'shoulder-pass-through': passThrough,
  'arm-circles': armCircles,
  'shoulder-cars': shoulderCars,
  'doorway-chest-stretch': doorway,
  'floor-pec-stretch': floorPec,
  'bench-lat-stretch': benchLat,
  'lat-hang-stretch': latHang,
  'sleeper-stretch': sleeper,
  'cross-body-shoulder-stretch': crossBody,
  'overhead-triceps-stretch': tricepsStretch,
  'wrist-rocks': wristRock,
  'neck-side-stretch': neckSide,
  'floor-angels': angels,
};
