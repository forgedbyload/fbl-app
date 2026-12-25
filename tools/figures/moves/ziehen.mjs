// Zugübungen: Rudern, Latzug, Klimmzug, Hängen, Überzüge, Schulterheben. Haltung 0 = gedehnt, Haltung 1 = angezogen; einarmig arbeitet die linke Seite.
import { V, ball, band, barbell, bench, box, cable, compile, cyl, dumbbells, ezBar, incline, kettlebell, kettlebellTwo, mat, measure, modeOf, oneDumbbell, pose, prone, pullupBar, rep, rig, settle, sit, smith, stand, step, straightHandle, straps, supine, trapBar } from '../lib.mjs';
import { frameOf, solve, toFrame } from '../../../src/engine/pose.js';

// ── Helfer ──
const fix = (...l) => { const p = settle(pose(...l)); if (p._rest) throw new Error(p._rest); delete p._rest; return p; };
const sol = p => { const c = compile(p); return solve(rig, c.a, modeOf(c.m)); };
const on = (p, bone, pt) => toFrame(frameOf(rig, sol(p), bone), pt); // Punkt am Körper (Ruhelage) → Welt
const sh = (p, s = 'L') => sol(p).J[s].shoulder;
const ZUG = rep(.9, .25, 1.3, .2), LANG = .565; // Schulter bis Griffmitte bei fast gestrecktem Arm
const reach = (from, to, l = LANG) => V.add(from, V.mul(V.norm(V.sub(to, from)), l));
/** Hand so weit verschieben (Achse i), bis der Arm fast gestreckt ist */
const strecke = (p, k = 'arms', i = 1, e = 166) => fix(p, { want: { [k === 'arms' ? 'elbow' : `elbow${k.slice(3)}`]: e }, free: [`${k}.at.${i}`] });
const NEU = { ax: [0, 0, 1] }; // Handflächen zueinander, Griff waagrecht nach vorne
const FREI = { ...NEU, frei: 1 }; // Kurzhantel oder Kettlebell in einer Hand: bleibt quer zum Unterarm
const alt4 = (s0, m, h, z, r) => [[r, m], [h, z], [r, m], [h, z]];
const thighHand = (b, s = 'R', y = .66) => { const k = s === 'L' ? 1 : -1; return { at: on(b, `upperleg02.${s}`, [.105 * k, y, .105]), el: [k, .1, -.7], hand: { flat: [-.25 * k, -.55, .6], palm: [0, -.8, -.5] } }; };
const hipHand = (s = 'R') => { const k = s === 'L' ? 1 : -1; return { in: 'p', at: [.175 * k, .99, .02], el: [k, 0, -.35], hand: { flat: [-.45 * k, -.5, .7], palm: [-k, -.1, 0] } }; };

// ── Ablauf ── Das Schulterblatt zieht zuerst, dann beugt der Ellbogen; beim Ablassen streckt erst der Arm, zuletzt gleitet das Schulterblatt nach.
const misch = (a, b, t) => { if (typeof b === 'number') return (a ?? 0) + (b - (a ?? 0)) * t; if (Array.isArray(b)) return Array.isArray(a) ? b.map((x, i) => a[i] + (x - a[i]) * t) : b; if (b && typeof b === 'object') return a ? Object.fromEntries(Object.keys({ ...a, ...b }).map(k => [k, k in b ? misch(a[k], b[k], t) : a[k]])) : b; return a ?? b; };
const ARME = ['arms', 'armL', 'armR'], blatt = (a, b) => ARME.filter(k => ['shrug', 'pro'].some(x => (a[k]?.[x] ?? 0) !== (b[k]?.[x] ?? 0)));
/** Haltung zwischen a (gedehnt) und b (gezogen): Schulterblatt zum Anteil t, alles andere nur so weit, dass der Ellbogen um weg Grad gebeugt ist */
const voraus = (a, b, t, weg) => {
  const arme = blatt(a, b), bei = f => { const p = misch(a, b, f); for (const k of arme) for (const x of ['shrug', 'pro']) if (p[k][x] !== undefined) p[k][x] = misch(a[k]?.[x], b[k][x], t); return p; };
  const weit = k => measure(sol(a), k) - measure(sol(b), k), sd = weit('elbowL') >= weit('elbowR') ? 'elbowL' : 'elbowR', w = p => measure(sol(p), sd), e0 = w(a); if (e0 - w(b) < 25) return bei(.07);
  let lo = 0, hi = .45; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (w(bei(m)) > e0 - weg) lo = m; else hi = m; } return bei(hi);
};
/** Ergänzt jede Wiederholung (Haltungspaar gedehnt, gezogen) um Vorspannung und Ausklang. auf, ab: zusätzliche Haltung auf dem Hin- und Rückweg [Anteil der Strecke, Anteil der Zeit, Änderung] */
const fluss = ({ auf, ab, ...m }) => {
  if (m.via || m.keys.length < 2 || m.keys.length % 2) return m;
  const erste = fix(m.keys[0]), l = m.keys.map((k, i) => (i ? fix(erste, k) : erste)), keys = [], time = [], via = [], add = (k, t, v = 0) => { keys.push(k); time.push(t); via.push(v); };
  for (let i = 0; i < l.length; i += 2) {
    const a = l[i], b = l[i + 1], z = l[(i + 2) % l.length], [h0, d0] = m.time[i], [h1, d1] = m.time[i + 1], zw = ([f, , o]) => { const p = misch(a, b, f); return fix(p, typeof o === 'function' ? o(p) : o); };
    const arm = blatt(a, b)[0]; if (!arm || (b[arm].at && ['elbowL', 'elbowR'].every(e => measure(sol(a), e) - measure(sol(b), e) < 25))) return m; // reine Schulterblattübung
    const u = auf?.[1] ?? 1, v = ab?.[1] ?? 0;
    add(a, [h0, d0 * .34]); add(voraus(a, b, .5, 16), [0, d0 * (u - .34)], 1); if (auf) add(zw(auf), [0, d0 * (1 - u)], 1);
    add(b, [h1, d1 * (ab ? v : .72)]); if (ab) add(zw(ab), [0, d1 * (.72 - v)], 1); add(voraus(z, b, .35, 16), [0, d1 * .28], 1);
  }
  return { ...m, keys, time, via, still: (m.still ?? 1) === 1 ? (auf ? 3 : 2) : m.still };
};

// ── Vorgebeugt ──
const hinge = (lean = 58, knee = 152, w = .13, o = {}) => fix(stand(w, 10), { lean, flex: -4, nod: -18, pos: [0, .86, -.2], want: { knee, com: -2 }, free: ['y', 'z'] }, o);
/** Rudern aus ruhigem Körper b: x Griffbreite unten, to Ziel am Bauch [aussen, Höhe, vor] im stehenden Körper, from Zugrichtung (Umlenkung) */
const ziehe = (b, { x = .24, to = [.24, 1.08, .17], el = [.35, 1, -.6], el1 = el, hand = 'over', hand1 = hand, from, l = LANG, pro = 12, sides, endY, endZ, startY } = {}) => {
  const s = sh(b), t = on(b, 'spine03', to), a0 = from ? reach([x, s[1], s[2]], from, l) : [x, s[1] - Math.sqrt(l * l - (x - s[0]) ** 2), s[2] + .01], k = sides || 'arms'; a0[0] = x; if (startY) a0[1] = startY; if (endY) t[1] = endY; if (endZ) t[2] = endZ;
  const p0 = pose(b, { [k]: { at: a0, el, hand, pro, shrug: 2 } });
  return [startY ? p0 : strecke(p0, k, from ? 2 : 1), { [k]: { at: t, el: el1, hand: hand1, pro: -18, shrug: -4 } }];
};
const last = (eq, z) => ({ bb: () => barbell(), ez: () => ezBar(), db: () => dumbbells(), k2: () => [kettlebell('L'), kettlebell('R')], kb: () => kettlebellTwo('hang'), sm: () => smith(z), d1: () => dumbbells('L') })[eq]();
const bandFuss = () => ['L', 'R'].map(s => band(['w', s === 'L' ? .13 : -.13, .012, .04], [s, 0, 0, 0]));

const vorgebeugt = (eq, o = {}) => {
  const b = hinge(o.lean ?? 58), z = sh(b)[2], c = { cam: o.cam || [62, 14], time: ZUG };
  if (eq === 'ca') return { ...c, anchored: true, keys: ziehe(b, { from: [0, .12, 1.5], el: [.45, -.5, -.75], el1: [.35, .5, -1], ...o }), props: [cable([0, .12, 1.5], 'bar'), straightHandle(.34)] };
  if (eq === 'sm') return { ...c, keys: ziehe(b, { endZ: z - .08, ...o }).map((k, i) => (i ? k : pose(k, { arms: { at: [k.arms.at[0], k.arms.at[1] + .015, z - .08] } }))), props: smith(z - .08) };
  if (eq === 'kb') return { ...c, keys: ziehe(b, { x: .035, to: [.035, 1.07, .215], hand: 'over', el: [.8, 1, -.5], ...o }), props: last(eq) };
  if (eq === 'db' || eq === 'k2' || eq === 'ba') return { ...c, keys: ziehe(b, { x: .24, to: [eq === 'k2' ? .28 : .25, 1.08, .1], hand: FREI, ...o }), props: eq === 'ba' ? [bandFuss(), ...['L', 'R'].map(f => cyl([-.06, 0, 0], [.06, 0, 0], .014, { f }))] : last(eq) };
  return { ...c, keys: ziehe(b, o), props: last(eq) };
};
const unter = eq => vorgebeugt(eq, { lean: 48, x: .2, to: [.2, 1.05, .17], hand: 'under', el: [.12, 1, -.8], ...(eq === 'db' ? { hand: { ax: [1, 0, 0], frei: 1 } } : {}) });
const weit = eq => vorgebeugt(eq, { lean: 66, x: .4, l: .55, to: [.4, 1.24, .16], el: [1, .75, -.1], cam: [40, 16], ...(eq === 'db' ? { x: .3, to: [.43, 1.2, .14], hand: { ax: [-1, 0, -.25], frei: 1 } } : {}) });
const pendlay = () => { const b = fix(stand(.14, 10), { lean: 86, flex: -4, nod: -28, pos: [0, .78, -.25], want: { 'y:shoulder': 81.5, com: -1 }, free: ['y', 'z'] }); return { keys: ziehe(b, { x: .32, startY: .2, l: .55, pro: 14, to: [.32, 1.14, .17], el: [.6, 1, -.4] }), time: rep(.65, .1, .85, .6), cam: [62, 14], props: barbell() }; };

// Stange der Landmine: starr an der linken Hand, dreht um den Fusspunkt
const TP = [0, .04, -1.35], dir = (a, b) => V.norm(V.sub(b, a));
const tbar = () => {
  const b = hinge(52, 145, .22, { legs: { out: 14 } }), k = ziehe(b, { x: .055, to: [.055, 1.1, .2], el: [.35, 1, -.7], hand: NEU }), ax = at => ({ ax: dir(TP, [0, at[1], at[2]]) });
  k[0].arms.hand = ax(k[0].arms.at); k[1].arms.hand = ax(k[1].arms.at); const f = 'L', o = -.055, u = -.045;
  return { keys: k, time: ZUG, cam: [58, 14], props: [cyl([-1.55, u, o], [.42, u, o], .017, { f }), cyl([.27, u, o], [.33, u, o], .13, { f }), cyl([-.05, 0, 0], [.07, 0, 0], .014, { f }), cyl([-.05, 0, 0], [.07, 0, 0], .014, { f: 'R' }), box([0, .03, TP[2] - .05], [.09, .03, .09])] };
};
const meadows = () => {
  const b = fix({ pos: [0, .8, -.08], lean: 64, flex: -4, nod: -18, legR: { at: [-.12, 0, .3], out: 5 }, legL: { at: [.14, 0, -.36], out: 12, heel: 20 }, want: { kneeR: 128, com: 0 }, free: ['y', 'z'] }), P = [1.95, .04, .2], s = sh(b);
  const a0 = [.23, s[1] - .565, s[2]], a1 = on(b, 'spine03', [.3, 1.07, .06]), h = a => ({ ax: V.mul(dir(a, P), -1) }), f = 'L';
  return { keys: [pose(b, { armL: { at: a0, el: [.7, 1, -.5], hand: h(a0), pro: 16 }, armR: thighHand(b) }), { armL: { at: a1, hand: h(a1), pro: -18 }, twist: 5 }], time: ZUG, cam: [28, 16], props: [cyl([-1.72, 0, 0], [.09, 0, 0], .018, { f }), cyl([-.2, 0, 0], [-.14, 0, 0], .15, { f }), box([P[0] + .02, .03, P[2]], [.09, .03, .09])] };
};
const trap = () => { const b = hinge(48, 140, .12), k = ziehe(b, { x: .33, l: .56, to: [.33, 1.02, .05], el: [.25, 1, -.8], hand: NEU }), z = k[0].arms.at[2] - .06; k[0].arms.at[2] = z; k[1].arms.at[2] = z - .04; return { keys: k, time: ZUG, cam: [50, 16], props: trapBar() }; };
const wechsel = (b, L0, L1, R0, R1, extra = [{}, {}]) => [pose(b, { armL: L0, armR: R0 }), { armL: L1, ...extra[0] }, {}, { armR: R1, ...extra[1] }];
const mir = a => { const m = v => [-v[0], v[1], v[2]], h = a.hand; return { ...a, at: m(a.at), ...(a.el ? { el: m(a.el) } : {}), ...(h?.ax ? { hand: { ...h, ax: m(h.ax) } } : {}) }; };
const gorilla = () => {
  const b = fix(stand(.34, 22), { lean: 82, flex: -4, nod: -24, pos: [0, .68, -.25], want: { 'y:shoulder': 80.5, com: 0 }, free: ['y', 'z'] }), z = sh(b)[2];
  const a0 = { at: [.13, .212, z - .02], el: [.5, .8, -.6], hand: NEU, pro: 6 }, a1 = { at: on(b, 'spine03', [.14, 1.24, .15]), pro: -18 };
  return { keys: wechsel(b, a0, a1, mir(a0), mir(a1), [{ twist: 8 }, { twist: -8 }]), time: alt4(0, .7, .15, .9, .15), cam: [38, 14], props: [kettlebell('L'), kettlebell('R')] };
};
const renegade = eq => {
  const y = eq === 'k2' ? .212 : .058, b0 = { lean: 70, pos: [0, .5, 0], nod: -14, legs: { at: [.22, .012, -.92], heel: 62, knee: [0, -1, .2] }, arms: { at: [.17, y, .5], el: [.4, .2, -1], hand: NEU, pro: 6 }, want: { knee: 173, hip: 170, elbow: 170 }, free: ['y', 'z', 'lean'] }, b = fix(b0);
  const a0 = { ...b.arms, pro: 6 }, a1 = { at: on(b, 'spine03', [.24, 1.09, .07]), el: [.3, 1, -.5], pro: -16 }; delete b.arms;
  return { keys: wechsel(b, a0, a1, mir(a0), mir(a1), [{ twist: 5 }, { twist: -5 }]), time: alt4(0, .8, .2, 1, .2), cam: [52, 14], props: last(eq) };
};
const alternierend = eq => { const b = hinge(58), [p, q] = ziehe(b, { x: .24, to: [eq === 'k2' ? .28 : .25, 1.08, .1], hand: FREI }), a0 = p.arms, a1 = { at: q.arms.at, pro: -18, shrug: -4 }; return { keys: wechsel(b, a0, a1, mir(a0), mir(a1)), time: alt4(0, .75, .15, 1, .1), cam: [48, 14], props: last(eq) }; };

// ── Einarmig ──
/** Rechtes Knie und rechte Hand auf der Bank, linker Fuss am Boden */
const aufBank = ({ h = .45, lean = 80, foot = .34, twist = 0 } = {}) => fix({ pos: [.11, h + .39, 0], lean, flex: -4, twist, nod: -20, legR: { thigh: [0, -1, .02], in: 'w', bend: 92, toes: 58, knee: [0, 0, 1] }, legL: { at: [foot, 0, -.12], out: 6 }, want: { 'low:kneeR': h * 100 - .8 }, free: ['y'] });
const stuetz = (b, h, z = 0) => { const s = sh(b, 'R'); return { at: [-.03, h, s[2] + z], el: [-.5, 0, -1], hand: { flat: [.1, 0, 1], palm: [0, -1, 0] } }; };
const einarm = (b, armR, { to = [.23, 1.05, .05], pro = 16, startY, props, time = ZUG, cam = [68, 14], ex = {}, x = .02, hand = FREI, zug, ...o } = {}) => {
  const s = sh(b), a0 = zug ? reach(s, zug) : [s[0] + x, startY ?? s[1] - LANG, s[2]], t = on(b, 'spine03', to);
  const p0 = pose(b, { armR, armL: { at: a0, el: [.3, 1, -.6], hand, pro } });
  return { keys: [startY ? p0 : strecke(p0, 'armL', zug ? 2 : 1), { armL: { at: t, pro: -18, shrug: -4 }, ...ex }], time, cam, props, ...o };
};
const bankZ = h => bench({ h, head: -.42, foot: .78 });
const rudernBank = eq => { const b = aufBank(); return einarm(b, stuetz(b, .45), { x: .05, to: [eq === 'kb' ? .3 : .26, 1.07, .1], props: [bankZ(.45), eq === 'kb' ? kettlebell('L') : dumbbells('L')] }); };
const splitBeuge = (lean = 56, o = {}) => fix({ pos: [0, .8, -.1], lean, flex: -4, nod: -18, legR: { at: [-.11, 0, .26], out: 5 }, legL: { at: [.13, 0, -.4], out: 10, heel: 22 }, want: { kneeR: 130, com: 0 }, free: ['y', 'z'] }, o);
const rudernSplit = eq => { const b = splitBeuge(); return einarm(b, thighHand(b), { x: .09, to: [.31, 1.08, .05], cam: [58, 12], props: eq === 'kb' ? kettlebell('L') : dumbbells('L') }); };
const grosseHantel = (f, r = .085, l = .19) => [cyl([-.07, 0, 0], [.07, 0, 0], .016, { f }), cyl([.065, 0, 0], [l, 0, 0], r, { f }), cyl([-l, 0, 0], [-.065, 0, 0], r, { f })];
const kroc = () => {
  const b = fix({ pos: [.1, .8, -.25], lean: 66, flex: 2, twist: -8, nod: -22, legR: { at: [-.06, 0, -.12], out: 5 }, legL: { at: [.3, 0, -.5], out: 12 }, want: { kneeR: 140, kneeL: 158 }, free: ['y', 'z'] });
  return einarm(b, stuetz(b, .45, .1), { x: .05, to: [.28, 1.07, .08], pro: 25, time: rep(.55, .08, .75, .08), ex: { twist: 14, lean: 62 }, props: [bench({ h: .45, head: .02, foot: 1.0 }), grosseHantel('L')], cam: [62, 14] });
};
const deadStop = () => { const h = .38, b = aufBank({ h, lean: 91, twist: -6 }); return einarm(b, stuetz(b, h), { startY: .105, x: .07, to: [.33, 1.1, .12], pro: 22, time: rep(.75, .15, 1, .65), ex: { twist: 0 }, props: [bankZ(h), grosseHantel('L', .1, .16)] }); };
const kabelTief = () => { const b = splitBeuge(42), P = [.2, .15, 1.45]; return einarm(b, thighHand(b), { zug: P, to: [.22, 1.06, .06], cam: [62, 12], anchored: true, props: cable(P, 'L') }); };
const stehendEinarm = eq => {
  const b = fix({ pos: [0, .9, -.05], lean: 4, legR: { at: [-.11, 0, .2], out: 5 }, legL: { at: [.12, 0, -.26], out: 12, heel: 8 }, want: { kneeR: 160, com: 0 }, free: ['y', 'z'] }), P = [.18, 1.2, 1.5], s = sh(b);
  return { keys: [strecke(pose(b, { twist: -8, armL: { at: V.add(reach(s, P), [-.02, 0, .05]), el: [.25, -1, -.3], hand: { ax: [0, 1, .15] }, pro: 18 }, armR: hipHand('R') }), 'armL', 2), { twist: 6, armL: { at: [.24, 1.13, .1], el: [.3, -.5, -1], pro: -20 } }], time: ZUG, cam: [58, 10], anchored: true,
    props: eq === 'ca' ? cable(P, 'L') : [band(['w', ...P], ['L', 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f: 'L' }), cyl([.18, 0, 1.54], [.18, 2.1, 1.54], .035, { o: 1, q: .6 }), ball(P, .03)] };
};

// ── Brustgestützt ──
const flip = l => l.flat(Infinity).map(s => ({ ...s, ...(s.c ? { c: [s.c[0], s.c[1], -s.c[2]] } : {}), ...(s.r?.length ? { r: [-s.r[0], s.r[1], s.r[2]] } : {}), ...(s.a ? { a: [s.a[0], s.a[1], -s.a[2]], b: [s.b[0], s.b[1], -s.b[2]] } : {}) }));
/** Bäuchlings auf der Lehne einer Schrägbank (Winkel a), Lehne steigt nach vorne; s Abstand der Hüfte vom unteren Ende */
const aufLehne = (a = 40, s = .34, dist = .125) => { const r = a * Math.PI / 180, d = [0, Math.sin(r), Math.cos(r)], n = [0, Math.cos(r), -Math.sin(r)], p = V.add(V.add([0, .45, .12], V.mul(d, s)), V.mul(n, dist)); return fix({ pos: p, lean: 90 - a, nod: -14, legs: { at: [.27, 0, p[2] - .52], out: 8, heel: 28 } }); };
const lehneUnten = (a, z) => .45 + (z - .12) * Math.tan(a * Math.PI / 180) - .07 / Math.cos(a * Math.PI / 180);
const gestuetzt = eq => {
  const a = 42, b = aufLehne(a), c = { time: ZUG, cam: [122, 16] };
  if (eq === 'bb') { const z = sh(b)[2] - .03, k = ziehe(b, { x: .33, l: .55, el: [.7, 1, -.4], endZ: z, endY: lehneUnten(a, z) - .03 }); k[0].arms.at[2] = z; return { ...c, cam: [62, 14], keys: k, props: [flip(incline(a)), barbell()] }; }
  return { ...c, keys: ziehe(b, { x: .23, to: [.26, 1.09, .03], hand: FREI }), props: [flip(incline(a)), eq === 'kb' ? [kettlebell('L'), kettlebell('R')] : dumbbells()] };
};
const gestuetztWeit = () => { const b = aufLehne(38); return { keys: ziehe(b, { x: .28, l: .55, to: [.44, 1.15, .13], el: [1, .8, -.1], hand: { ax: [-1, 0, -.25], frei: 1 } }), time: ZUG, cam: [150, 18], props: [flip(incline(38)), dumbbells()] }; };
const seal = eq => {
  const h = .86, b = fix(prone(h), { nod: -8, legs: { thigh: [.06, -1, 0], toes: 50, bend: 4 } }), bk = bench({ h, head: -.75, foot: .5 });
  if (eq === 'bb') return { keys: ziehe(b, { x: .36, l: .55, to: [.36, 1.2, .17], el: [.8, 1, -.3], endY: h - .07 - .035 }), time: ZUG, cam: [58, 8], props: [bk, barbell()] };
  return { keys: ziehe(b, { x: .25, to: [.27, 1.1, .125], hand: FREI }), time: ZUG, cam: [58, 8], props: [bk, dumbbells()] };
};
const sitzBrust = () => fix(sit(.48, .3, .2), { lean: 3, legs: { out: 14 } });
const kreis = (P, a, y, z) => { const r = V.len(V.sub(a, P)), d = V.norm(V.sub([a[0], y, z], P)); return V.add(P, V.mul(d, r)); }; // Hebel behält seine Länge
const maschine = () => {
  // Hebel hängen an der Querachse P, der senkrechte Griff liegt in ihrer Verlängerung
  const b = sitzBrust(), z = b.pos[2], P = [.29, 1.8, .34], s = sh(b), h = a => ({ ax: dir(a, P) }), p0 = strecke(pose(b, { arms: { at: [.27, .92, s[2] + .5], el: [.35, -.6, -.6], hand: { ax: [0, 1, 0] }, pro: 20 } }), 'arms', 2, 160), a0 = p0.arms.at, a1 = kreis(P, a0, .84, .1), l = V.len(V.sub(a0, P)); p0.arms.hand = h(a0);
  return { keys: [p0, { arms: { at: a1, hand: h(a1), el: [.35, -.3, -1], pro: -20, shrug: -4 } }], time: ZUG, cam: [122, 12], anchored: true, props: [box([0, .445, z - .02], [.17, .035, .17]), cyl([0, 0, z], [0, .41, z], .035), box([0, .92, z + .19], [.12, .16, .035]), cyl([0, 0, z + .72], [0, 1.8, z + .72], .03, { q: .8 }), cyl([0, .92, z + .22], [0, .92, z + .72], .025), cyl([0, .04, z - .1], [0, .04, z + .72], .03),
    cyl([-.33, 1.8, P[2]], [.33, 1.8, P[2]], .022), cyl([0, 1.8, P[2]], [0, 1.8, z + .72], .022), ['L', 'R'].map(f => [cyl([-.08, 0, 0], [.08, 0, 0], .018, { f }), cyl([.07, 0, 0], [l, 0, 0], .014, { f })])] };
};
const tbarPolster = () => {
  // Zwei Hebel laufen vor dem Polster im Drehpunkt zusammen, die Griffe liegen in ihrer Verlängerung
  const a = 45, b = aufLehne(a, .36), P = [.03, .28, 1.55], s = sh(b), h = x => ({ ax: dir(x, P) }), p0 = strecke(pose(b, { arms: { at: [.2, s[1] - .5, s[2] + .06], el: [.4, 1, -.5], hand: NEU, pro: 12 } })), a0 = p0.arms.at, a1 = kreis(P, a0, s[1] - .2, s[2] - .13); p0.arms.hand = h(a0);
  const l = flip(incline(a)).filter(q => !(q.c[1] > .4 && q.c[1] < .43 && q.h[2] < .2)), R = V.len(V.sub(a0, P));
  return { keys: [p0, { arms: { at: a1, hand: h(a1), pro: -18, shrug: -4 } }], time: ZUG, cam: [62, 14], props: [l, ['L', 'R'].map(f => [cyl([-.08, 0, 0], [R, 0, 0], .016, { f }), cyl([.3, 0, 0], [.35, 0, 0], .1, { f })]), box([0, .14, 1.55], [.05, .14, .05])] };
};

// ── Sitzend am Kabel ──
const SITZ = .36, ruderSitz = () => fix(sit(SITZ), { lean: 6, nod: -4, legs: { at: [.13, .16, .78], out: 4, heel: -68 } });
const ruderBank = () => [box([0, SITZ - .035, -.02], [.17, .035, .3]), box([0, SITZ / 2 - .04, -.02], [.04, SITZ / 2 - .04, .2]), box([0, .27, .8], [.24, .15, .012], { r: [-22, 0, 0] })];
const kabelSitz = ({ x = .05, to = [.05, 1.06, .19], hand = { ax: [0, 1, .25] }, el = [.3, -.4, -1], griff, cam = [122, 12] }) => {
  const b = ruderSitz(), P = [0, .62, 1.55], s = sh(pose(b, { lean: 12 })), a0 = reach([x, s[1], s[2]], P, LANG + .02), t = on(pose(b, { lean: -3 }), 'spine03', to);
  return { keys: [pose(b, { lean: 12, arms: { at: a0, el, hand, pro: 20 }, want: { elbow: 166 }, free: ['arms.at.2'] }), { lean: -3, arms: { at: t, pro: -20, shrug: -4 } }], time: ZUG, cam, anchored: true, props: [ruderBank(), cable(P, 'mid'), griff] };
};
const vGriff = ['L', 'R'].map(f => cyl([-.06, 0, 0], [.06, 0, 0], .014, { f })).concat([cyl([-.05, .06, 0], [.05, .06, 0], .012, { f: 'mid' }), cyl([-.05, -.06, 0], [.05, -.06, 0], .012, { f: 'mid' })]);
const kabelSitzEin = () => {
  const b = ruderSitz(), P = [.18, .62, 1.55], s = sh(pose(b, { lean: 12, twist: -10 }));
  return { keys: [pose(b, { lean: 12, twist: -10, armL: { at: reach(s, P, LANG + .03), el: [.3, -.5, -1], hand: { ax: [0, 1, .2] }, pro: 20 }, armR: { in: 'w', ...thighHand(pose(b, { lean: 6 }), 'R', .68) }, want: { elbowL: 168 }, free: ['armL.at.2'] }), { lean: -4, twist: 6, armL: { at: on(pose(b, { lean: -4 }), 'spine03', [.23, 1.07, .1]), pro: -20, shrug: -4 } }], time: ZUG, cam: [62, 12], anchored: true, props: [ruderBank(), cable(P, 'L')] };
};
const bandSitz = () => {
  const b = fix(sit(.022), { lean: 4, nod: -4, legs: { at: [.09, 0, .83], out: 4, heel: -78, knee: [.1, 1, .2] }, pos: [0, .09, 0] }), s = sh(b), F = [.09, .12, .85];
  return { keys: [pose(b, { lean: 10, arms: { at: reach(s, [.12, .3, .85], LANG), el: [.3, -.3, -1], hand: { ax: [0, 1, .3] }, pro: 18 }, want: { elbow: 169 }, free: ['arms.at.2'] }), { lean: 0, want: { 'low:any': -.5 }, free: ['y'], arms: { at: on(pose(b, { lean: 0 }), 'spine03', [.24, 1.13, .1]), pro: -20, shrug: -4 } }], time: ZUG, cam: [58, 14], anchored: true, props: [mat(-.4, 1), ['L', 'R'].map(f => [band(['w', f === 'L' ? F[0] : -F[0], F[1], F[2]], [f, 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f })]), cyl([-.13, F[1], F[2]], [.13, F[1], F[2]], .012)] };
};

// ── Umgekehrtes Rudern ──
const stange = (y, half = .75) => [cyl([-half, y, 0], [half, y, 0], .016), ...[-1, 1].flatMap(s => [cyl([s * half, 0, 0], [s * half, y, 0], .025, { q: .6 }), box([s * half, .02, 0], [.025, .02, .25], { q: .6 })])];
/** Körper gerade, Fersen fest bei (y, z), Hände fest bei at; e Ellbogenwinkel oben */
const invers = ({ y = .9, foot = [.08, 0, .93], heel = -45, x = .3, hand = 'over', hand1 = hand, el = [.8, -.6, .1], tief = 16 }) => [
  { lean: -72, pos: [0, .35, .3], nod: 6, arms: { at: [x, y, 0], el, hand, pro: 10, shrug: 6 }, legs: { at: foot, heel, knee: [0, 1, .15] }, want: { knee: 173, hip: 166.8, elbow: 171 }, free: ['y', 'z', 'lean'] },
  { lean: -55, pos: [0, .6, .4], nod: 4, arms: { pro: -20, shrug: -6, hand: hand1 }, want: { knee: 173, hip: 166.8, 'y:chest': y * 100 - tief }, free: ['y', 'z', 'lean'] }];
const invertiert = o => ({ keys: invers(o), time: ZUG, cam: [58, 12], props: [stange(o.y ?? .9), o.props || []] });
/** Zurückgelehnt an Schlingen: Fersen am Boden, Seillänge L bleibt gleich. T Aufhängung, th0/th1 Neigung aus der Senkrechten */
const gelehnt = ({ T, th0, foot = .1, knee = 172, one, to = [.22, 1.12, .13], hand0 = 'n', hand1, el = [.45, -.8, -.5], heel = -20 }) => {
  const body = th => fix({ lean: -th, pos: [0, .07 + .8 * Math.cos(th * Math.PI / 180), -.8 * Math.sin(th * Math.PI / 180)], legs: { at: [foot, 0, 0], out: 5, heel, knee: [0, .4, 1] }, want: { knee, hip: 167 }, free: ['y', 'z'] });
  const k = one ? 'armL' : 'arms', ex = one ? { armR: hipHand('R') } : {}, b0 = body(th0), p0 = strecke(pose(b0, { [k]: { at: reach(sh(b0), T, LANG - .04), el, hand: hand0, pro: 14, shrug: 4 }, ...ex }), k, 2), a0 = p0[k].at, L = V.len(V.sub(T, a0)); let lo = 2, hi = th0 - 8;
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (V.len(V.sub(T, on(body(m), 'spine03', to))) > L) hi = m; else lo = m; } // so weit aufrichten, bis das Seil gleich lang ist
  const b1 = body((lo + hi) / 2), a1 = on(b1, 'spine03', to);
  return [p0, { ...b1, [k]: { at: a1, el, hand: hand1 || hand0, pro: -20, shrug: -4 } }];
};
const schlingen = (one = false) => ({ keys: gelehnt({ T: one ? [.16, 2.35, .62] : [.12, 2.35, .62], th0: one ? 40 : 48, foot: one ? .2 : .1, one, hand0: { ax: [0, .8, -.6] }, hand1: { ax: [0, 1, 0] } }), time: ZUG, cam: [62, 8], anchored: true, props: straps(one ? [.16, 2.35, .62] : [.12, 2.35, .62], one ? { at: ['L'] } : {}) });
const ringe = () => ({ keys: invers({ y: 1.05, x: .22, foot: [.09, 0, .76], heel: -40, hand: { ax: [-1, 0, 0] }, hand1: { ax: [-.3, 0, .95] }, el: [.6, -.8, .1], tief: 17 }), time: ZUG, cam: [58, 10], props: straps([.22, 2.4, 0], { rings: true }) });
const tuer = () => {
  const T = [0, 1.02, .28], k = gelehnt({ T: [.05, 1.02, .28], th0: 34, foot: .1, knee: 160, to: [.17, 1.06, .16], hand0: { ax: [0, 1, .2] }, heel: 0, el: [.35, -.6, -.8] });
  return { keys: k, time: ZUG, cam: [118, 10], anchored: true, props: [box([0, 1.02, .37], [.42, 1.02, .02], { q: .35, o: 1 }), cyl([0, 1.02, .35], [0, 1.02, .27], .014), cyl([-.02, 1.02, .28], [.1, 1.02, .28], .014), ['L', 'R'].map(f => [band(['w', ...T], [f, 0, 0, 0]), cyl([-.09, 0, 0], [.07, 0, 0], .019, { f })])] };
};

// ── Latzug ──
/** Umlenkrolle an einem Ausleger, Säule steht hinter dem Kniepolster */
const latTurm = (P, to = 'mid') => [cable(P, to, { tower: false }), ball(P, .035), cyl([P[0], P[1] + .05, P[2]], [0, P[1] + .05, .8], .025, { q: .8 }), box([0, 1.15, .84], [.045, 1.15, .045], { q: .6 })];
const latSitz = () => fix(sit(.48, .34, .15), { lean: -6 });
const latBank = [box([0, .445, 0], [.17, .035, .17]), cyl([0, 0, 0], [0, .41, 0], .035), cyl([-.24, .69, .24], [.24, .69, .24], .055), cyl([0, .1, .5], [0, .69, .5], .025), cyl([0, .69, .24], [0, .69, .5], .02), cyl([0, .04, 0], [0, .04, .5], .03)];
const latGriff = (b, b1, { x, x1 = x, hand, el, y1 = 1.33, z1 = .2, z0 = .1, shrug = 20, streck = 166 }) => [pose(b, { arms: { at: [x, 1.55, z0], el, hand, shrug }, want: { elbow: streck }, free: ['arms.at.1'] }), { ...b1, arms: { at: on(pose(b, b1), 'spine01', [x1, y1, z1]), el, shrug: -8, pro: -14 } }];
const latzug = ({ griff, cam = [145, 8], ...o }) => ({ keys: latGriff(latSitz(), { lean: -18, flex: -5, nod: 4 }, o), time: ZUG, cam, anchored: true, props: [latBank, latTurm([0, 2.25, .16]), griff] });
const latStange = (h = .55) => [cyl([-h + .12, 0, 0], [h - .12, 0, 0], .014, { f: 'bar' }), ...[-1, 1].map(s => cyl([s * (h - .12), 0, 0], [s * h, 0, 0], .016, { f: 'bar' }))];
const latEin = () => {
  const b = latSitz(), P = [.2, 2.25, .16], b1 = { lean: -10, side: -4, twist: 4 };
  return { keys: [pose(b, { armL: { at: [.2, 1.55, .1], el: [.6, -.6, .5], hand: { ax: [-1, 0, 0] }, shrug: 22 }, armR: thighHand(b, 'R', .72), want: { elbowL: 163 }, free: ['armL.at.1'] }), { ...b1, armL: { at: on(pose(b, b1), 'spine01', [.26, 1.33, .13]), el: [.5, -1, -.4], hand: { ax: [-.2, 0, 1] }, shrug: -8, pro: -14 } }], time: ZUG, cam: [142, 8], anchored: true, props: [latBank, latTurm(P, 'L')] };
};
const knien = (o = {}) => fix({ pos: [0, .42, 0], legs: { thigh: [.12, -1, .06], in: 'w', bend: 92, toes: 58, knee: [0, 0, 1] }, want: { 'low:any': 0 }, free: ['y'] }, o);
const latKnie = eq => {
  const b = knien({ lean: 4 }), o = eq === 'ca' ? { x: .36, hand: 'over', el: [1, -.6, .2], z0: .2 } : { x: .24, x1: .3, hand: { ax: [-1, 0, 0] }, el: [1, -.6, .1], z0: .2, z1: .14 };
  return { keys: latGriff(b, { lean: -6, flex: -4 }, o), time: ZUG, cam: [140, 8], anchored: true, props: [mat(-.6, .4), eq === 'ca' ? [cable([0, 2.15, .45], 'mid'), latStange(.5)] : [['L', 'R'].map(f => [band(['w', 0, 2.15, .45], [f, 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f })]), cyl([-.4, 2.15, .45], [.4, 2.15, .45], .02, { o: 1 })]] };
};
const latMaschine = () => {
  // Zwei Hebelarme um eine Achse vor dem Sitz, die Griffe liegen in ihrer Verlängerung
  const b = latSitz(), b1 = { lean: -10, flex: -4 }, P = [.38, 1.45, 1.05], h = a => ({ ax: dir(a, P) }), p0 = strecke(pose(b, { arms: { at: [.38, 1.5, .1], el: [1, -.6, .2], hand: NEU, shrug: 20 } }), 'arms', 1, 168), a0 = p0.arms.at, a1 = kreis(P, a0, on(pose(b, b1), 'spine01', [0, 1.44, .1])[1], .2), R = V.len(V.sub(a0, P)), Z = P[2]; p0.arms.hand = h(a0);
  return { keys: [p0, { ...b1, arms: { at: a1, hand: h(a1), el: [.9, -1, -.1], shrug: -8, pro: -14 } }], time: ZUG, cam: [145, 10], anchored: true, props: [latBank, ['L', 'R'].map(f => [cyl([-.08, 0, 0], [.08, 0, 0], .018, { f }), cyl([.08, 0, 0], [R, 0, 0], .015, { f })]), cyl([-.38, P[1], Z], [.38, P[1], Z], .025), [.38, -.38].map(x => cyl([x, .02, Z], [x, P[1], Z], .028, { q: .7 })), cyl([0, .04, .4], [0, .04, Z], .03), cyl([-.38, .04, Z], [.38, .04, Z], .03)] };
};

// ── Klimmzug ──
const BAR = 2.25;
/** Hang mit Ziel e im Ellbogen; Beine leicht angewinkelt */
const hangen = (o = {}) => pose({ pos: [0, 1.25, -.02], nod: -4, arms: { at: [.29, BAR, 0], el: [.8, -.5, .3], hand: 'over', shrug: 20 }, legs: { thigh: [.05, -1, .06], bend: 22, toes: 25 }, want: { elbow: 166 }, free: ['y'] }, o);
const hoch = (e = 48, { zc = -16, ...o } = {}) => pose({ lean: -12, flex: -8, nod: -2, pos: [0, 1.62, -.1], arms: { shrug: -8, pro: -12 }, want: o.c2b ? { 'y:chest': BAR * 100 - 8, 'z:chest': -14 } : { elbow: e, 'z:chest': zc }, free: ['y', 'z'] }, o);
/** Der Körper zieht sich um die Stange herum: Brust und Kopf weichen nach hinten aus, die Beine pendeln etwas nach vorne; der Rückweg verläuft steiler */
const UM = { auf: [.56, .62, p => ({ lean: p.lean - 7, 'legs': beine(p, .1), want: { 'z:chest': -21 }, free: ['z'] })], ab: [.6, .36, p => ({ lean: p.lean - 3, want: { 'z:chest': -19 }, free: ['z'] })] };
const beine = (p, d) => (p.legs?.thigh && p.legs.in !== 'w' ? { thigh: [p.legs.thigh[0], p.legs.thigh[1], p.legs.thigh[2] + d] } : {});
const kz = (a, b = {}, o = {}) => ({ ...UM, keys: [hangen(a), hoch(b.e, b)], time: rep(1, .2, 1.4, .3), cam: [150, 6], air: true, props: [pullupBar(BAR)], ...o });
const parallel = z => [cyl([-.75, BAR, z], [.75, BAR, z], .016), ...[-1, 1].map(s => cyl([s * .24, BAR, z], [s * .24, BAR, -.12], .016)), ...[-1, 1].map(s => cyl([s * .75, 0, z], [s * .75, BAR, z], .025, { q: .6 }))];
const assistiert = () => {
  // Kniepolster fährt mit, beide Unterschenkel liegen waagrecht darauf
  const L = { thigh: [0, -1, .05], in: 'w', bend: 87, toes: 40, knee: [0, 0, 1] }, f = 'lowerleg01.L';
  return { ...UM, keys: [hangen({ legs: L }), hoch(50, { lean: -6 })], time: rep(1, .2, 1.4, .3), cam: [135, 8], air: true, props: [pullupBar(BAR), box([-.1, .4, .085], [.21, .15, .028], { f }), cyl([-.1, .4, .11], [-.1, .4, .45], .028, { f })] };
};
const bandHilfe = () => ({ ...kz({ legs: { thigh: [.05, -1, .75], bend: 95, toes: 20 }, legR: { thigh: [-.05, -1, .02], bend: 14, toes: 25 } }, {}, { cam: [58, 8] }), props: [pullupBar(BAR), band(['w', .02, BAR, 0], ['lowerleg01.L', .06, .43, .055]), band(['w', .06, BAR, 0], ['lowerleg01.L', .15, .43, .055])] });
const negativ = () => { const k = kz({}, {}, { cam: [150, 6] }); return { ...k, still: 1, time: [[.25, .8], [.5, 3.6]] }; };
const archer = () => {
  const a = hangen({ arms: { at: [.5, BAR, 0], el: [.9, -.4, .2] } }), up = s => ({ lean: -8, pos: [.24 * s, 1.56, -.1], roll: -6 * s, arms: { shrug: 0 }, want: { [s > 0 ? 'elbowL' : 'elbowR']: 50, [s > 0 ? 'elbowR' : 'elbowL']: 165 }, free: ['x', 'y'] });
  return { keys: [a, up(1), {}, up(-1)], time: alt4(0, 1, .2, 1.2, .2), cam: [165, 4], air: true, props: pullupBar(BAR, 0, .85) };
};
const LS = { thigh: [.06, 0, 1], in: 'w', bend: 3, toes: 35, knee: [0, 1, 0] };
const tuecher = () => ({ ...kz({ arms: { at: [.2, 2.2, 0], hand: { ax: [0, .75, .65] }, el: [.7, -.5, .3] } }, { e: 54, arms: { hand: { ax: [0, .6, .8] } } }), props: [pullupBar(2.52), ['L', 'R'].map((f, i) => { const x = i ? -.2 : .2; return [cyl([x, 2.03, .01], [x, 2.53, .01], .022), cyl([x, 1.98, -.01], [x, 2.53, -.01], .022)]; })] });
const ringKz = () => ({ ...kz({ arms: { at: [.2, BAR, 0], hand: { ax: [-1, 0, .1] }, el: [.8, -.5, .3] } }, { e: 50, arms: { at: [.24, BAR, 0], hand: { ax: [-.15, 0, 1] }, el: [.6, -.7, .2] } }), props: straps([.22, 2.95, 0], { rings: true }) });
const muscleUp = ring => {
  // Schwung vor der Stange, Hohlspannung hinter ihr, Hüftstoss zur Stange, hoher Zug, Umsetzen, Stütz; zurück fällt der Körper in den nächsten Schwung. An den Ringen ist der Schwung kleiner (g).
  const y = BAR + .05, x = ring ? .25 : .33, g = ring ? .6 : 1, N = { ax: [0, 0, 1] }, unten = { hand: ring ? { ax: [-.5, 0, 1] } : 'over' }, oben = { hand: ring ? N : 'over' };
  const legs = (z, bend, toes = 35) => ({ thigh: [.04, -1, z], bend, toes }), k = (dy, z, o) => pose({ pos: [0, y + dy, z], arms: { at: [x, y, 0], el: [.7, -.6, .1], shrug: 0 }, free: ['y', 'z'] }, o);
  const stuetzTief = (l, bend) => k(-.28, -.24, { lean: 32, flex: 12, nod: 4, arms: { el: [.5, .7, -1], ...oben }, legs: legs(l, bend), want: { 'y:shoulder': y * 100 + 20, 'z:shoulder': -3 } });
  const kippen = z => k(-.42, -.3, { lean: 8, flex: 12, nod: 4, arms: { el: [1, .3, -.7], ...oben }, legs: legs(z, 18), want: { 'y:shoulder': y * 100 + 4, 'z:shoulder': -19 } }); // Brust rollt über die Stange, Ellbogen aussen herum
  return { keys: [
    k(-1.02, .1, { lean: 13 * g, flex: -18 * g, nod: -10, arms: { shrug: 16, ...unten }, legs: legs(-.34 * g, 16), want: { elbow: 166, 'z:shoulder': 13 * g } }),
    k(-.95, -.12, { lean: -22 * g, flex: 14 * g, nod: 8, arms: { shrug: 4, pro: 8, ...unten }, legs: legs(.42 * g, 5), want: { elbow: 166, 'z:shoulder': -21 * g } }),
    k(-.7, -.1, { lean: -40 * g - 4, flex: 8, nod: 6, arms: { shrug: -6, ...unten }, legs: legs(.8 * g, 12), want: { elbow: 124, 'z:shoulder': -34 * g - 6 } }),
    k(-.6, -.2, { lean: -20, flex: 2, nod: 6, arms: { shrug: -6, pro: -10, ...oben }, legs: legs(.42 * g, 16), want: { elbow: 73, 'z:chest': ring ? -22 : -27 } }),
    kippen(.42), stuetzTief(.4, 20),
    k(.12, -.1, { lean: 8, arms: { el: [.4, .2, -1], shrug: -6, ...oben }, legs: legs(-.02, 6), want: { elbow: 170, 'z:shoulder': 3 } }),
    stuetzTief(.28, 14), kippen(.3),
    k(-.6, -.2, { lean: -16, flex: 2, arms: { ...oben }, legs: legs(.3, 16), want: { elbow: 77, 'z:chest': ring ? -24 : -28 } }),
    k(-.95, -.14, { lean: -18 * g, flex: 8 * g, nod: 4, arms: { shrug: 8, ...unten }, legs: legs(.3 * g, 8), want: { elbow: 160, 'z:shoulder': -22 * g } })],
  time: [[0, .46], [0, .26], [0, .2], [0, .17], [0, .19], [0, .5], [.35, .55], [0, .28], [0, .24], [0, .42], [0, .5]], via: [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1], still: 6, cam: [60, 6], air: true, props: ring ? straps([x, y + .9, 0], { rings: true }) : pullupBar(y) };
};
const commando = () => {
  // Stange längs (z), linke Hand vorne, rechte dahinter
  const a = { pos: [0, 1.25, 0], nod: -4, armL: { at: [.0, BAR, .09], el: [.9, -.5, .2], hand: { ax: [0, 0, -1] }, shrug: 18 }, armR: { at: [0, BAR, -.03], el: [-.9, -.5, .2], hand: { ax: [0, 0, -1] }, shrug: 18 }, legs: { thigh: [.05, -1, .1], bend: 45, toes: 25 }, want: { elbow: 170 }, free: ['y'] };
  a.armL.hand = { ax: [0, 0, 1] }; a.armR.hand = { ax: [0, 0, 1] };
  const up = s => ({ pos: [.18 * s, 1.6, s < 0 ? -.13 : -.05], lean: -6, armL: { shrug: -4, el: s > 0 ? [.2, -1, .8] : [.7, -1, -.2] }, armR: { shrug: -4, el: s < 0 ? [-.2, -1, .8] : [-.7, -1, -.2] }, want: { 'y:shoulder': BAR * 100 - 23 }, free: ['y'] });
  return { keys: [a, up(1), {}, up(-1)], time: alt4(0, 1, .2, 1.2, .25), cam: [35, 6], air: true, props: [cyl([0, BAR, -.8], [0, BAR, .8], .016), ...[-1, 1].map(s => cyl([0, 0, s * .8], [0, BAR, s * .8], .025, { q: .6 }))] };
};

// ── Hängen und Schulterblattzug ──
const steif = { legs: { thigh: [.04, -1, .02], bend: 6, toes: 40 }, want: { elbow: 171 } };
const hangEin = () => ({ keys: [hangen({ ...steif, arms: undefined, pos: [-.13, 1.2, 0], roll: -5, side: -4, armL: { at: [0, BAR, 0], el: [.8, -.4, .2], hand: { ax: [-1, 0, 0] }, shrug: 25 }, armR: { up: [-.22, -1, .02], in: 'w', bend: 10 }, want: { elbow: 171, elbowL: 172, 'x:hip': -9 }, free: ['x', 'y'] })], cam: [155, 6], air: true, props: pullupBar(BAR) });
const scapZug = () => ({ keys: [hangen({ ...steif, arms: { shrug: 25 }, want: { elbow: 172 } }), { lean: -10, flex: -8, arms: { shrug: -14, pro: -16 }, want: { elbow: 172, 'z:hip': 4 }, free: ['y', 'z'] }], time: rep(.7, .6, .9, .4), cam: [165, 6], air: true, props: pullupBar(BAR) });
const scapLat = () => { const b = latSitz(); return { keys: [pose(b, { arms: { at: [.34, 1.55, .1], el: [.8, -.5, .3], hand: 'over', shrug: 25 }, want: { elbow: 172 }, free: ['arms.at.1'] }), { lean: -9, flex: -5, arms: { shrug: -14, pro: -16 }, want: { elbow: 172 }, free: ['arms.at.1'] }], time: rep(.7, .6, .9, .4), cam: [160, 8], anchored: true, props: [latBank, latTurm([0, 2.25, .16]), latStange(.55)] }; };

// ── Überzüge ── gestreckte Arme auf einem Bogen, Richtung im Brustkorb (vorne = zur Decke)
const ueberzug = (eq, boden) => {
  const b = boden ? fix(supine(0), { legs: { at: [.14, 0, .5], out: 6 } }) : fix(supine(.45), { legs: { at: [.27, 0, .42], out: 14 } }), stab = eq === 'bb' || eq === 'ez', X = stab ? .02 : -.3, hand = stab ? 'over' : eq === 'kb' ? 60 : { flat: [-.8, .35, -.5], palm: [.1, 1, .3] };
  const arm = (y, z, h) => ({ arms: { up: V.norm([X, y, z]), bend: 14, el: [1, -.1, -.1], hand: h } });
  const h1 = hand?.flat ? { flat: [-.75, 0, -.65], palm: [.05, 1, 0] } : hand, tief = boden ? [1, .34] : [1, -.06];
  return { keys: [pose(b, arm(.03, 1, hand), { arms: { pro: 6 } }), { ...arm(...tief, h1), arms: { ...arm(...tief, h1).arms, shrug: 14, pro: 0 } }], time: rep(1.4, .25, 1.1, .2), cam: [112, 14], props: [boden ? mat(-1, .7) : bench({ head: -.78, foot: .18 }), eq === 'bb' ? barbell({ half: .7, plate: .13 }) : eq === 'ez' ? ezBar() : eq === 'kb' ? kettlebellTwo('goblet') : oneDumbbell('y', [0, -.052, 0])] };
};
const latdruecken = eq => {
  const b = hinge(28, 158, .12, { nod: -10 }), P = [0, 2.2, 1.05], arm = (y, z) => ({ arms: { up: V.norm([0, y, z]), bend: 14, el: [1, 0, -.3], hand: 'over' } });
  return { keys: [pose(b, arm(.95, .6), { arms: { shrug: 14, pro: 8 } }), { ...arm(-1, .37), arms: { ...arm(-1, .37).arms, shrug: -8, pro: -6 }, lean: 18 }], time: rep(1, .3, 1.4, .2), cam: [58, 10], anchored: true, props: eq === 'ca' ? [cable(P, 'mid'), straightHandle(.28)] : [['L', 'R'].map(f => [band(['w', ...P], [f, 0, 0, 0]), cyl([-.06, 0, 0], [.06, 0, 0], .014, { f })]), cyl([-.4, 2.2, 1.05], [.4, 2.2, 1.05], .02, { o: 1 })] };
};
const latdrueckenEin = () => { const b = hinge(28, 158, .12, { nod: -10 }), P = [.2, 2.2, 1.05]; return { keys: [pose(b, { armL: { up: V.norm([0, .85, .75]), bend: 14, el: [1, 0, -.3], hand: -80, shrug: 14, pro: 8 }, armR: hipHand('R') }), { lean: 18, armL: { up: V.norm([.1, -1, .15]), shrug: -8, pro: -6, hand: -60 } }], time: rep(1, .3, 1.4, .2), cam: [58, 10], anchored: true, props: cable(P, 'L') }; };
const ueberzugMaschine = () => {
  // Ellbogenpolster und Griffstange drehen um eine Achse auf Schulterhöhe
  const b = fix(sit(.48, .4, .15), { lean: -8 }), arm = (y, z, shrug) => ({ arms: { up: V.norm([.02, y, z]), bend: 60, el: [.12, -z, y], hand: 'over', shrug } }) /* Unterarme laufen dem Oberarm um 60 Grad voraus */, S = sh(b), X = .4;
  return { keys: [pose(b, arm(1, .35, 16)), arm(.1, 1, 4), { flex: 4, ...arm(-1, .4, -8) }, arm(.1, 1, 4)], time: [[.2, .55], [0, .55], [.3, .7], [0, .7]], via: [0, 1, 0, 1], still: 2, cam: [60, 10], anchored: true, props: [box([0, .445, 0], [.18, .035, .19]), cyl([0, 0, 0], [0, .41, 0], .04), box([0, .86, -.21], [.17, .36, .035], { r: [-8, 0, 0] }), cyl([-X, 0, 0], [X, 0, 0], .015, { f: 'bar' }),
    ['L', 'R'].map((f, i) => { const k = i ? -1 : 1, e = rig.bones[rig.I[`lowerarm01.${f}`]].h; return [ball(e, .058, { f: `upperarm02.${f}` }), cyl([X * k, S[1], S[2]], [(X + .04) * k, S[1], S[2]], .07), cyl([(X + .06) * k, 0, S[2]], [(X + .06) * k, S[1] + .03, S[2]], .022, { q: .7 }), { k: 'line', a: ['w', X * k, S[1], S[2]], b: ['bar', X * k, 0, 0] }]; })] };
};

// ── Schulterheben ──
const HOCH = rep(.7, .45, .9, .3);
const heben = (b, arms, props, o = {}) => ({ keys: [pose(b, { arms: { shrug: -6, ...arms } }), { nod: -2, arms: { shrug: 25, ...(o.auf || {}) } }], time: HOCH, cam: o.cam || [28, 8], props, ...(o.anchored ? { anchored: true } : {}) });
const schulterheben = eq => {
  const b = fix(stand(.12, 8), { nod: 0 }), vorne = { up: [.12, -1, .2], bend: 6, hand: 'over' }, seite = { up: [.24, -1, .02], bend: 6, in: 'c', hand: 0 };
  if (eq === 'bb') return heben(b, vorne, barbell()); if (eq === 'sm') return heben(b, vorne, smith(.13)); if (eq === 'tb') return heben(b, { ...seite, up: [.32, -1, .02] }, trapBar());
  if (eq === 'db') return heben(b, seite, dumbbells()); if (eq === 'k2') return heben(b, { ...seite, up: [.3, -1, .02] }, last('k2')); if (eq === 'kb') return heben(b, { up: [-.24, -1, .3], bend: 6, hand: 'over' }, kettlebellTwo('hang'));
  if (eq === 'ca') return heben(b, { ...vorne, up: [.05, -1, .28] }, [cable([0, .12, .85], 'mid'), straightHandle(.3)], { anchored: true, cam: [50, 8] });
  return heben(b, { ...seite, up: [.2, -1, .02] }, [bandFuss(), ['L', 'R'].map(f => cyl([-.06, 0, 0], [.06, 0, 0], .014, { f }))]);
};
const hebenHinten = eq => heben(fix(stand(.12, 8), { lean: 3 }), { up: [.12, -1, -.32], bend: 4, hand: 'over', el: [.3, 0, -1] }, eq === 'sm' ? smith(-.18) : barbell(), { cam: [150, 10] });
const hebenLehne = () => { const b = aufLehne(45), a = { in: 'w', up: [.08, -1, 0], bend: 6, hand: 0, el: [.3, 0, -1] }; return { keys: [pose(b, { arms: { ...a, shrug: -4, pro: 18 } }), { arms: { shrug: 22, pro: -20 } }], time: HOCH, cam: [140, 16], props: [flip(incline(45)), dumbbells()] }; };
const hebenKopf = eq => { const b = fix(stand(.13, 8)); return { keys: [pose(b, { arms: { up: [eq === 'bb' ? .32 : .12, 1, -.02], bend: 5, el: [1, 0, 0], shrug: -10, hand: eq === 'bb' ? 'over' : { ax: [-1, 0, 0] } } }), { arms: { shrug: 22 } }], time: HOCH, cam: [150, 6], props: eq === 'bb' ? barbell() : dumbbells() }; };

const ZEILEN = {
  'bent-over-row': eq => vorgebeugt(eq), 'underhand-bent-over-row': unter, 'pendlay-row': pendlay, 't-bar-row': tbar, 'meadows-row': meadows, 'wide-grip-bent-over-row': weit, 'trap-bar-row': trap, 'gorilla-row': gorilla, 'renegade-row': renegade, 'alternating-bent-over-row': alternierend,
  'single-arm-row': rudernBank, 'single-arm-row-split-stance': rudernSplit, 'kroc-row': kroc, 'dead-stop-row': deadStop, 'single-arm-low-cable-row': kabelTief, 'standing-single-arm-row': stehendEinarm,
  'chest-supported-row': gestuetzt, 'chest-supported-wide-row': gestuetztWeit, 'seal-row': seal, 'machine-row': maschine, 'chest-supported-t-bar-row': tbarPolster,
  'seated-cable-row': () => kabelSitz({ griff: vGriff }), 'wide-grip-seated-cable-row': () => kabelSitz({ x: .4, to: [.4, 1.14, .19], hand: 'over', el: [1, -.25, -.7], griff: latStange(.5), cam: [135, 14] }), 'underhand-seated-cable-row': () => kabelSitz({ x: .2, to: [.2, 1.05, .19], hand: 'under', el: [.15, -.6, -1], griff: straightHandle(.3) }), 'single-arm-seated-cable-row': kabelSitzEin, 'seated-row': bandSitz,
  'inverted-row': () => invertiert({}), 'feet-elevated-inverted-row': () => invertiert({ y: .98, foot: [.08, .45, 1.13], heel: -75, props: step(.45, 1.17, .2, .28) }), 'underhand-inverted-row': () => invertiert({ x: .22, hand: 'under', el: [.3, -1, .3] }), 'suspension-row': () => schlingen(), 'single-arm-suspension-row': () => schlingen(true), 'ring-row': ringe, 'towel-door-row': tuer,
  'lat-pulldown': () => latzug({ x: .42, hand: 'over', el: [1, -.6, .1], griff: latStange(.58) }), 'close-grip-lat-pulldown': () => latzug({ x: .05, hand: { ax: [0, 0, 1] }, el: [.7, -.8, .4], y1: 1.3, griff: vGriffHoch() }), 'neutral-grip-lat-pulldown': () => latzug({ x: .24, hand: { ax: [0, 0, 1] }, el: [.6, -.9, .2], y1: 1.32, z1: .17, griff: parallelGriff() }), 'underhand-lat-pulldown': () => latzug({ x: .2, streck: 168, hand: 'under', el: [.25, -1, .3], y1: 1.3, griff: latStange(.5), cam: [135, 8] }), 'single-arm-lat-pulldown': latEin, 'kneeling-lat-pulldown': latKnie, 'machine-lat-pulldown': latMaschine,
  'pull-up': () => kz(), 'chin-up': () => kz({ arms: { at: [.2, BAR, 0], el: [.3, -.8, .6], hand: 'under' } }, { e: 44 }, { cam: [142, 6] }), 'neutral-grip-pull-up': () => kz({ arms: { at: [.24, BAR, 0], el: [.5, -.7, .5], hand: NEU } }, { e: 47.5, zc: -14.5 }, { props: parallel(.45) }), 'wide-grip-pull-up': () => kz({ arms: { at: [.46, BAR, 0], el: [1, -.5, .1] } }, { e: 70, zc: -13 }, { props: pullupBar(BAR, 0, .85), cam: [160, 6] }), 'close-grip-pull-up': () => kz({ arms: { at: [.09, BAR, 0], el: [.8, -.6, .5] } }, { e: 46 }),
  'assisted-pull-up': assistiert, 'band-assisted-pull-up': bandHilfe, 'negative-pull-up': negativ, 'chest-to-bar-pull-up': () => kz({ arms: { at: [.32, BAR, 0] } }, { e: 44, lean: -20, flex: -14, nod: -8, c2b: 1 }), 'paused-pull-up': () => kz({}, {}, { time: rep(1, 2, 1.4, .3) }), 'archer-pull-up': archer, 'l-sit-pull-up': () => kz({ legs: LS, pos: [0, 1.25, -.06] }, { lean: -8 }, { cam: [122, 6] }), 'towel-pull-up': tuecher, 'ring-pull-up': ringKz, 'bar-muscle-up': () => muscleUp(false), 'ring-muscle-up': () => muscleUp(true), 'commando-pull-up': commando,
  'dead-hang': () => ({ keys: [hangen({ ...steif, arms: { at: [.24, BAR, 0], shrug: 25 } })], cam: [150, 6], air: true, props: pullupBar(BAR) }), 'active-hang': () => ({ keys: [hangen({ ...steif, lean: -8, flex: -6, arms: { at: [.24, BAR, 0], shrug: -12, pro: -14 } })], cam: [150, 6], air: true, props: pullupBar(BAR) }), 'one-arm-dead-hang': hangEin, 'flexed-arm-hang': () => ({ keys: [pose(hangen({ arms: { at: [.2, BAR, 0], hand: 'under', el: [.3, -.8, .6] } }), hoch(44))], cam: [130, 6], air: true, props: pullupBar(BAR) }),
  'scapular-pull-up': scapZug, 'scapular-pulldown': scapLat,
  pullover: eq => ueberzug(eq), 'floor-pullover': eq => ueberzug(eq, true), 'straight-arm-pulldown': latdruecken, 'single-arm-straight-arm-pulldown': latdrueckenEin, 'machine-pullover': ueberzugMaschine,
  shrug: schulterheben, 'behind-the-back-shrug': hebenHinten, 'incline-shrug': hebenLehne, 'overhead-shrug': hebenKopf,
};
export default Object.fromEntries(Object.entries(ZEILEN).map(([k, f]) => [k, (eq, e) => fluss(f(eq, e))]));
function vGriffHoch() { return [...['L', 'R'].map(f => cyl([-.07, 0, 0], [.07, 0, 0], .014, { f })), ...[-1, 1].flatMap(s => [cyl([-.05, 0, s * .07], [0, .1, 0], .01, { f: 'mid' }), cyl([.05, 0, s * .07], [0, .1, 0], .01, { f: 'mid' })])]; }
function parallelGriff() { return [...['L', 'R'].map(f => cyl([-.07, 0, 0], [.07, 0, 0], .014, { f })), cyl([-.24, 0, .07], [-.24, .05, .0], .01, { f: 'mid' }), cyl([.24, 0, .07], [.24, .05, 0], .01, { f: 'mid' }), cyl([-.4, .05, 0], [.4, .05, 0], .013, { f: 'mid' })]; }
