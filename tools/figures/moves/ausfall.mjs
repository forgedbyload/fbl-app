// Ausfallschritte, Split Squats, Waden, Schienbein, Abduktion, Adduktion, Hüftbeugen, olympisches Heben und Kombinationen
import { Q, V, ball, band, barbell, bench, box, cable, cyl, dumbbells, kettlebell, kettlebellTwo, mat, medball, oneDumbbell, plate, pose, rep, ring, settle, smith, stand, step, supine, wall } from '../lib.mjs';

// ── Haltungen der Arme mit Gerät ── liefern { p: Haltung, g: Geräte }
// Kettlebell vor der Schulter oder über Kopf: Kugel liegt aussen am Unterarm (die Handflächenachse z ist links und rechts gegengleich)
const kbArm = f => { const s = f === 'L' ? 1 : -1; return [ball([0, -.07, .118 * s], .085, { f }), ring([0, -.02, .035 * s], [0, .86, .5 * s], .05, .012, { f })]; };
const HAENGEND = { up: [.14, -1, 0], in: 'w', bend: 6, hand: 0 };
/** Griffmitte vor der Schulter im stehenden Körper: Faust auf Höhe des Schlüsselbeins, Ellbogen vor den Rippen; Langhantel auf den Schultern */
const RACK = { kb: [.13, 1.39, .225], db: [.225, 1.49, .18], bb: [.27, 1.485, .125] };
const haltung = {
  huefte: () => ({ p: { arms: { in: 'p', at: [.165, .985, .035], el: [1, .1, -.55], hand: { flat: [-.45, -.45, .8], palm: [-1, 0, -.3] }, grip: 'loose' } }, g: [] }),
  brust: () => ({ p: { arms: { in: 'c', at: [.03, 1.27, .24], el: [.6, -1, 0], hand: 20, grip: 'loose' } }, g: [] }),
  seite: eq => ({ p: { arms: eq === 'k2' ? pose(HAENGEND, { up: [.21, -1, 0] }) : HAENGEND }, g: eq === 'k2' ? [kettlebell('L'), kettlebell('R')] : dumbbells() }),
  eineSeite: (eq, s = 'R') => ({ p: { arms: pose(HAENGEND, { up: [.22, -1, .02] }), [s === 'R' ? 'armL' : 'armR']: { up: [s === 'R' ? .45 : -.45, -1, 0], bend: 12, grip: 'loose' } }, g: eq === 'kb' ? kettlebell(s) : dumbbells(s) }),
  ruecken: () => ({ p: { arms: { in: 'c', at: [.36, 1.47, -.07], el: [.2, -1, -.35], hand: 'over' } }, g: barbell({ f: 'spine01', at: [0, 1.47, -.075] }) }),
  goblet: eq => ({ p: { arms: { in: 'c', at: [.045, 1.33, .215], el: [.35, -1, .1], hand: { ax: [0, 1, 0] } } }, g: eq === 'kb' ? kettlebellTwo('goblet') : oneDumbbell('y', [0, -.075, 0]) }),
  rack: eq => ({ p: { arms: { in: 'c', at: eq === 'k2' ? RACK.kb : RACK.db, el: eq === 'k2' ? [.4, -1, .2] : [.35, -1, .5], hand: 0 } }, g: eq === 'k2' ? [kbArm('L'), kbArm('R')] : dumbbells() }),
};
haltung.ueberkopf = eq => {
  if (eq === 'bb') return { p: { arms: { in: 'c', at: [.42, 1.99, -.02], el: [1, -.3, -.2], hand: 'over', shrug: 14 } }, g: barbell() };
  if (eq === 'pl') return { p: { arms: { in: 'c', at: [.165, 1.96, .03], el: [1, -.2, .1], hand: { flat: [0, 1, .05], palm: [-1, 0, 0] }, shrug: 14 } }, g: plate('mid', [0, 0, 1], .165) };
  if (eq === 'kb') return { p: { arms: { up: [.06, 1, .02], bend: 5, el: [1, 0, .3], hand: 0, shrug: 14 }, armL: { up: [.5, -1, 0], bend: 14, el: [0, 0, -1], hand: 0, shrug: 0, grip: 'loose' } }, g: kbArm('R') };
  return { p: { arms: { up: [.1, 1, .02], bend: 5, el: [1, 0, .3], hand: 60, shrug: 14 } }, g: dumbbells() };
};
const mit = (h, spec) => ({ ...spec, keys: [pose(spec.keys[0], h.p), ...spec.keys.slice(1)], props: [h.g, spec.props || []] });
const tragen = (eq, kb = 'goblet', k2 = 'rack') => (eq === 'bw' ? haltung.huefte() : eq === 'bb' || eq === 'sm' ? haltung.ruecken() : eq === 'db' ? haltung.seite(eq) : eq === 'k2' ? haltung[k2](eq) : haltung[kb](eq));

// ── Bausteine ──
/** Ganze Haltung spiegeln (links ↔ rechts) */
const neg = v => v && [-v[0], v[1], v[2]], tausch = k => k.replace(/([LR])(?=$|\.)/, x => (x === 'L' ? 'R' : 'L'));
const glied = m => m && Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Array.isArray(v) ? neg(v) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, neg(b)])) : v]));
const spiegel = p => { const q = { ...p }; for (const k of ['yaw', 'roll', 'side', 'twist', 'tilt', 'turn']) if (p[k]) q[k] = -p[k]; if (p.pos) q.pos = neg(p.pos); for (const t of ['arm', 'leg']) for (const [a, b] of [['L', 'R'], ['R', 'L']]) { delete q[t + a]; if (p[t + b]) q[t + a] = glied(p[t + b]); } if (p.want) q.want = Object.fromEntries(Object.entries(p.want).map(([k, v]) => [tausch(k), k === 'comx' ? -v : v])); if (p.free) q.free = p.free.map(tausch); return q; };
const ohne = ({ want, free, ...p }) => p, doppelt = l => [...l, ...l];
/** Folge für die linke Seite, danach dieselbe Folge gespiegelt. Änderungen beziehen sich auf die erste Haltung. */
const wechsel = keys => { const voll = keys.map((k, i) => (i ? pose(ohne(keys[0]), k) : k)); return [...voll, ...voll.map(spiegel)]; };
/** Mittelwert zweier Haltungen; fehlende Zahlen zählen als 0 */
const misch = (a, b, t) => (Array.isArray(a) && Array.isArray(b) ? a.map((x, i) => misch(x, b[i], t)) : typeof (a ?? b) === 'number' ? (a ?? 0) + ((b ?? 0) - (a ?? 0)) * t : a && b && typeof a === 'object' && typeof b === 'object' ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, misch(a[k], b[k], t)])) : a ?? b);
/** Folge [Haltung, via, [halten, Bewegung]]: Wo der Arm vorher und nachher gestreckt ist, bleibt er es auch dazwischen. Die Hände laufen sonst auf der Geraden, die Schultern auf einem Bogen. */
const straff = (l, W = 'elbow', frei = 'arms.at.1') => { const voll = k => settle(k === l[0][0] ? k : pose(ohne(l[0][0]), { nod: 0 }, k)); return l.flatMap((e, i) => { const n = l[(i + 1) % l.length], a = e[0].want?.[W], b = n[0].want?.[W]; if (!(a >= 145 && b >= 145)) return [e]; const [h, d] = e[2], { _rest, ...m } = misch(voll(e[0]), voll(n[0]), .5); return [[e[0], e[1], [h, d / 2]], [{ ...m, want: { [W]: (a + b) / 2 }, free: [frei] }, 1, [0, d / 2]]]; }); };
const halten = s => ({ ...s, keys: [pose(ohne(s.keys[0]), s.keys[1])], time: undefined });
/** Bank quer hinter oder neben der Figur */
const querbank = (z, h = .45, w = .5) => [box([0, h - .035, z], [w, .035, .145]), ...[-1, 1].flatMap(s => [box([s * (w - .12), h / 2 - .03, z], [.025, h / 2 - .04, .025]), box([s * (w - .12), .02, z], [.028, .02, .2])])];
const schienen = z => smith(z, { f: 'spine01', at: [0, 1.47, -.075] }).slice(3);

// ── Split Squat ── vorderes Bein links, Füsse bleiben stehen
const vorn = (z, y = 0) => ({ at: [.1, y, z], out: 4 }), hinten = (z, heel = 45, y = 0) => ({ at: [-.1, y, z], out: 2, heel });
const splitSquat = (eq, o = {}) => {
  const { a = .3, b = -.5, y = 0, lean = 5, knie = 83, tief = 3, oben = 160, hoch = .82, heel = 56, h0 = 46, props = [], kb, k2, cam = [58, 8] } = o;
  return mit(tragen(eq, kb, k2), {
    keys: [{ pos: [0, hoch + y / 2, -.05], lean, legL: vorn(a, y), legR: hinten(b, h0), want: { kneeL: oben }, free: ['y'] },
      { pos: [0, .47 + y / 2, -.07], legR: hinten(b, heel), nod: -4, want: { kneeL: knie, 'low:kneeR': tief }, free: ['y', 'z'] }],
    time: rep(1.3, .2, 1, .25), cam, props: [eq === 'sm' ? schienen(-.15) : [], props],
  });
};
// Hinterer Fuss mit dem Rist auf der Bank: Bein über Winkel, der Knöchel bleibt auf der Auflage
const erhoeht = (eq, { schlaufe } = {}) => {
  const zb = -.62, hb = schlaufe ? .4 : .42, kn = (z, y) => ({ 'z:ankleR': z * 100, 'y:ankleR': y * 100 });
  return mit(tragen(eq, 'eineSeite', 'seite'), {
    keys: [{ pos: [0, .86, -.02], lean: 6, legL: vorn(.12), legR: { in: 'w', thigh: [-.04, -1, -.25], knee: [0, -.2, 1], bend: 65, toes: 45 }, want: { kneeL: 162, ...kn(zb + .1, hb + .07) }, free: ['y', 'legR.thigh.2', 'legR.bend'] },
      { pos: [0, .55, -.1], lean: 16, nod: -10, legR: { bend: 95, thigh: [-.04, -1, -.1], toes: 40 }, want: { kneeL: 86, ...kn(zb + (schlaufe ? -.02 : .1), hb + .07) }, free: ['y', 'legR.thigh.2', 'legR.bend'] }],
    time: rep(1.4, .2, 1.1, .25), cam: [62, 8],
    props: [schlaufe ? [band(['w', -.1, 2.35, zb], ['foot.R', -.2, .16, .07]), ring([-.2, .075, .07], [0, 0, 1], .08, .012, { f: 'foot.R' })] : querbank(zb, hb), eq === 'sm' ? schienen(-.1) : []],
  });
};

// ── Ausfallschritt ── Folge je Seite: Stand, Gewicht über dem Standbein, Fuss in der Luft, aufgesetzt, tief, wieder aufgesetzt, Luft
const STAND = { pos: [0, .932, 0], legL: { at: [.1, 0, 0], out: 5 }, legR: { at: [-.1, 0, 0], out: 5 } };
const VIA = [0, 1, 1, 1, 0, 1, 1], ZEIT = [[.14, .2], [0, .22], [0, .22], [0, .55], [.12, .42], [0, .22], [0, .34]];
const tief = (o = {}) => ({ want: { ['knee' + (o.v || 'L')]: o.knie || 84, ['low:knee' + (o.v === 'R' ? 'L' : 'R')]: o.tief ?? 3 }, free: ['y', 'z'] });
/** Linkes Bein geht nach vorne und drückt sich zurück */
const nachVorne = (o = {}) => { const l = .79, lean = o.lean ?? 5; return [{ ...STAND, lean: 0 },
  { pos: [-.04, .926, .015], lean: lean / 4, legL: { heel: 16 } },
  { pos: [-.045, .915, .13], lean: lean / 2, legL: { at: [.1, .15, .36], heel: -4 }, legR: { heel: 14 } },
  { pos: [-.01, .76, .36], lean, legL: { at: [.1, 0, l], heel: -7 }, legR: { heel: 44 } },
  { pos: [0, .47, .42], lean, nod: -4, legL: { at: [.1, 0, l], heel: 0 }, legR: { heel: 53 }, ...tief(), ...o.unten },
  { pos: [0, .77, .33], lean, legL: { at: [.1, 0, l], heel: 0 }, legR: { heel: 42 } },
  { pos: [-.045, .91, .1], lean: lean / 2, legL: { at: [.1, .14, .3], heel: 6 }, legR: { heel: 8 } }]; };
/** Rechtes Bein geht nach hinten, das linke bleibt stehen. y: Höhe der Stufe */
const zurueck = (o = {}) => { const l = -.79, lean = o.lean ?? 8, y = o.y || 0, L = { at: [.1, y, 0] }; return [pose(STAND, { pos: [0, .932 + y, 0], lean: 0, legL: L, legR: { at: [-.1, y, 0] } }),
  { pos: [.04, .926 + y, 0], lean: lean / 4, legR: { at: [-.1, y, 0], heel: 18 } },
  { pos: [.045, .895 + y, -.05], lean, legR: { at: [-.1, y + .1, -.32], heel: 30 } },
  { pos: [.01, .755 + y * .7, -.3], lean, legR: { at: [-.1, 0, l], heel: 48 } },
  { pos: [0, .47 + y / 2, -.36], lean, nod: -4, legR: { at: [-.1, 0, l], heel: 53 }, ...tief({ knie: y ? 72 : 84 }), ...o.unten },
  { pos: [0, .765 + y * .7, -.27], lean, legR: { at: [-.1, 0, l], heel: 48 } },
  { pos: [.045, .9 + y, -.03], lean, legR: { at: [-.1, y + .1, -.3], heel: 28 } }]; };
const schritt = (h, keys, o = {}) => mit(h, { keys: wechsel(keys), via: doppelt(VIA), time: doppelt(ZEIT), still: 4, cam: [60, 8], ...o });

// Am Ort dargestellt: der Boden gleitet unter der Figur durch, das hintere Bein schwingt ohne Zwischenhalt nach vorne
const gehend = h => mit(h, { keys: wechsel([
  { pos: [0, .47, -.07], lean: 5, legL: { at: [.1, 0, .3], out: 4, heel: 0 }, legR: { at: [-.1, 0, -.49], out: 4, heel: 53 }, want: { kneeL: 84, 'low:kneeR': 3 }, free: ['y', 'z'] },
  { pos: [.04, .912, .02], lean: 5, legL: { at: [.1, 0, -.03] }, legR: { at: [-.1, .2, .06], heel: 18 } },
  { pos: [0, .765, -.06], lean: 5, legL: { at: [.1, 0, -.42], heel: 42 }, legR: { at: [-.1, 0, .3], heel: 0 } }]),
  via: doppelt([0, 1, 1]), time: doppelt([[.12, .6], [0, .42], [0, .5]]), still: 0, cam: [60, 8] });
/** Multipresse: Stange bleibt in der Schiene, Füsse stehen etwas davor, nur ein Bein arbeitet */
const zurueckSchiene = () => mit(haltung.ruecken(), { keys: [{ pos: [0, .905, -.03], lean: 4, legL: { at: [.1, 0, .2], out: 4 }, legR: { at: [-.1, 0, .2], out: 4, heel: 0 } },
  { pos: [0, .87, -.03], legR: { at: [-.1, .1, -.12], heel: 30 } }, { pos: [0, .73, -.03], legR: { at: [-.1, 0, -.53], heel: 48 } },
  { pos: [0, .47, -.03], legR: { at: [-.1, 0, -.53], heel: 53 }, nod: -4, want: { 'low:kneeR': 3 }, free: ['y'] },
  { pos: [0, .74, -.03], legR: { at: [-.1, 0, -.53], heel: 48 } }, { pos: [0, .87, -.03], legR: { at: [-.1, .1, -.1], heel: 28 } }],
  via: VIA.with(1, 1).slice(1).with(0, 0), time: [[.2, .32], ...ZEIT.slice(2)], still: 3, cam: [60, 8], anchored: true, props: schienen(-.1) });
const scheibe = (sd, flach) => cyl([sd === 'L' ? .2 : -.2, 0, flach ? .035 : .125], [sd === 'L' ? .2 : -.2, .012, flach ? .035 : .125], flach ? .12 : .09, { f: flach ? 'foot.' + sd : 'toes.' + sd });
const gleiten = () => mit(haltung.huefte(), { keys: [pose(STAND, { legR: { at: [-.1, .012, -.02], heel: 8 } }),
  { pos: [0, .47, -.36], lean: 8, nod: -4, legR: { at: [-.1, .012, -.79], heel: 53 }, ...tief({ tief: 4 }) }], time: rep(1.4, .15, 1.1, .3), cam: [60, 8], props: scheibe('R') });
const imSchlingentrainer = () => mit(haltung.brust(), { keys: [{ pos: [0, .9, .02], lean: 4, legL: { at: [.1, 0, 0], out: 4 }, legR: { in: 'w', thigh: [-.04, -1, -.05], knee: [0, -.2, 1], bend: 70, toes: 40 }, want: { kneeL: 166, 'y:ankleR': 44, 'z:ankleR': -40 }, free: ['y', 'legR.thigh.2', 'legR.bend'] },
  { pos: [0, .53, -.26], lean: 24, nod: -14, legR: { thigh: [-.04, -1, -.5], bend: 60, toes: 35 }, want: { kneeL: 88, 'y:ankleR': 42, 'z:ankleR': -92 }, free: ['y', 'legR.thigh.2', 'legR.bend'] }],
  time: rep(1.4, .15, 1.1, .3), cam: [66, 8], props: [band(['w', -.1, 2.35, -.6], ['foot.R', -.2, .16, .07]), ring([-.2, .075, .07], [0, 0, 1], .08, .012, { f: 'foot.R' })] });
const mitDrehung = eq => { const k = nachVorne(), [s, last, luft, auf, unten, ab, heim] = k, dreh = pose(unten, { twist: 52, turn: 12 });
  return mit({ p: { arms: { in: 'c', at: eq === 'mb' ? [.13, 1.27, .34] : [.04, 1.29, .33], el: [.7, -1, 0], hand: eq === 'mb' ? { flat: [0, .35, 1], palm: [-1, 0, 0] } : 40 } }, g: eq === 'mb' ? medball('mid', .125) : oneDumbbell('y') },
    { keys: wechsel([s, last, luft, auf, unten, dreh, unten, ab, heim]), via: doppelt([0, 1, 1, 1, 0, 0, 0, 1, 1]), time: doppelt([[.14, .2], [0, .22], [0, .22], [0, .5], [.05, .5], [.15, .45], [0, .4], [0, .22], [0, .32]]), still: 5, cam: [48, 10] }); };
const mitKniehub = eq => { const [,, luft, auf, unten, ab, heim] = zurueck();
  return mit(tragen(eq), { keys: [{ pos: [.05, .93, .01], lean: 0, legL: { at: [.1, 0, 0], out: 5 }, legR: { at: [-.1, .47, .3], out: 2, heel: 0 } }, { ...luft, legL: undefined }, auf, unten, ab, heim].map(k => { const o = { ...k }; if (!o.legL) delete o.legL; return o; }), via: [0, 1, 1, 0, 1, 1], time: [[.3, .42], [0, .25], [0, .5], [.1, .4], [0, .22], [0, .4]], still: 0, cam: [60, 8] }); };

// ── Seitlich ──
const seitlich = (h, eq) => { const lean = 36, L = [.8, 0, .02], hang = eq === 'db' ? { armL: { up: [.36, -1, .14] }, armR: { up: [.02, -1, .42] } } : {}, viertel = eq === 'db' ? { armL: { up: [.32, -1, 0] }, armR: { up: [-.24, -1, .1] } } : {}, halb = eq === 'db' ? { armL: { up: [.3, -1, .06] }, armR: { up: [-.06, -1, .28] } } : {}; return mit(h, { keys: wechsel([STAND,
  { pos: [-.035, .926, -.01], lean: 3, legL: { heel: 14 } },
  { pos: [.07, .915, -.03], lean: 10, legL: { at: [.42, .12, 0], out: 8 }, ...viertel },
  { pos: [.34, .8, -.08], lean: 20, legL: { at: L, out: 10 }, ...halb },
  { pos: [.55, .55, -.22], lean, nod: -24, legL: { at: L, out: 10 }, ...hang, want: { kneeL: 74, kneeR: 171, com: 0 }, free: ['x', 'y', 'z'] },
  { pos: [.32, .8, -.08], lean: 20, legL: { at: L, out: 10 }, ...halb },
  { pos: [.08, .915, -.03], lean: 8, legL: { at: [.4, .1, 0], out: 8 }, ...viertel }]), via: doppelt(VIA), time: doppelt(ZEIT), still: 4, cam: [24, 10] }); };
const cossack = eq => mit(eq === 'kb' ? haltung.goblet('kb') : haltung.brust(), { keys: wechsel([
  { pos: [.4, .4, -.12], lean: 24, nod: -14, legL: { at: [.6, 0, 0], out: 22, heel: 0 }, legR: { at: [-.6, 0, 0], out: 30, heel: -38, knee: [-.4, 1, .5] }, want: { kneeL: 50, kneeR: 171, com: 3 }, free: ['x', 'y', 'z'] },
  { pos: [0, .67, -.12], lean: 26, legL: { at: [.6, 0, 0], out: 25, heel: 0 }, legR: { at: [-.6, 0, 0], out: 25, heel: 0 } }]), via: [0, 1, 0, 1], time: [[.25, .6], [0, .6], [.25, .6], [0, .6]], still: 0, cam: [16, 10] });
const curtsy = eq => { const R = [.24, 0, -.68]; return mit(tragen(eq), { keys: wechsel([STAND,
  { pos: [.04, .926, -.01], lean: 3, legR: { heel: 18 } },
  { pos: [.05, .9, -.03], lean: 8, legR: { at: [-.12, .13, -.36], heel: 28 } },
  { pos: [.05, .75, -.22], lean: 12, legR: { at: R, heel: 46, out: 0 } },
  { pos: [.05, .5, -.29], lean: 18, nod: -10, legR: { at: R, heel: 53, out: 0 }, want: { kneeL: 76 }, free: ['y'] },
  { pos: [.05, .76, -.2], lean: 12, legR: { at: R, heel: 46, out: 0 } },
  { pos: [.05, .905, -.03], lean: 6, legR: { at: [-.12, .1, -.32], heel: 28 } }]), via: doppelt(VIA), time: doppelt(ZEIT), still: 4, cam: [32, 10] }); };
const seitlichGleiten = () => mit(haltung.brust(), { keys: [pose(STAND, { legR: { at: [-.14, .012, 0] } }),
  { pos: [.02, .55, -.2], lean: 36, nod: -24, legL: { out: 10 }, legR: { at: [-.8, .012, 0], out: 8 }, want: { kneeL: 74, kneeR: 171, com: 0 }, free: ['y', 'z', 'legR.at.0'] }], time: rep(1.4, .15, 1.1, .3), cam: [24, 10], props: scheibe('R', 1) });

// ── Waden und Schienbein ──
const BF = .18; // Ferse bis Ballen
/** Fuss um den Ballen drehen, der bei Höhe h und Tiefe zb liegen bleibt. w > 0 Ferse hoch, w < 0 Ferse tief */
const ballen = (x, h, zb, w, out = 4) => (w >= 0 ? { at: [x, h, zb - .125], heel: w, out } : { at: [x, h - BF * Math.sin(-w * Math.PI / 180), zb - BF * Math.cos(w * Math.PI / 180) + .055], heel: w, out });
const WZ = [[.2, .32], [0, .42], [.35, .42], [0, .4]], WV = [0, 1, 0, 1];
/** Wadenheben im Stand. stufe: Höhe der Stufe, einbein: nur links, halt: Pause oben */
const wade = (h, { stufe = 0, einbein, halt = .35, props = [], cam = [118, 8], x = .09, spec = {} } = {}) => {
  const f = w => { const l = ballen(einbein ? .035 : x, stufe, .125, w, einbein ? 2 : 6); return einbein ? { legL: l } : { legs: l }; }, y = stufe, frei = einbein ? { legR: { thigh: [-.05, -1, .12], bend: 62, toes: 10 } } : {}, knie = einbein ? 'kneeL' : 'knee';
  const st = (w, z, c) => ({ pos: [0, .93 + y + (w > 0 ? .07 : w < 0 ? -.05 : 0), z], ...f(w), want: { [knie]: 172, ...(c === undefined ? {} : { com: c }) }, free: c === undefined ? ['y'] : ['y', 'z'] });
  const oben = st(einbein ? 44 : 48, .07), flach = pose(st(0, .03), frei), unten = st(-20, .06);
  return mit(h, stufe ? { keys: [pose(unten, frei), flach, oben, flach], via: WV, time: [WZ[0], WZ[1], [halt, .5], WZ[3]], still: 2, cam, props: [step(stufe, .125 + .16, .19, .28), props], ...spec }
    : { keys: [flach, oben], time: rep(.7, halt, .8, .2), cam, props, ...spec });
};
const wadenmaschine = () => wade({ p: { arms: { in: 'c', at: [.2, 1.47, .2], el: [.5, -1, 0], hand: { ax: [0, 0, -1] } } }, g: [-1, 1].flatMap(s => [box([s * .16, 1.505, .02], [.055, .035, .11], { f: 'spine01' }), cyl([s * .16, 1.53, .1], [s * .16, 1.56, .62], .018, { f: 'spine01' })]) },
  { stufe: .12, props: [box([0, 1.05, .72], [.09, 1.05, .05], { q: .6 })], spec: { ok: ['geraet'] } }); // Fussballen liegen auf dem Block, Zehen drücken leicht ein
const donkey = eq => { const ma = eq === 'ma', s = .1, arme = ma ? { arms: { at: [.17, .93, .72], el: [.6, -1, -.6], hand: 'over' } } : { arms: { at: [.17, .62, .5], el: [.8, .1, -.6], hand: { flat: [0, 0, 1], palm: [0, -1, 0] } } };
  const st = w => ({ pos: [0, .93 + s + (w > 0 ? .06 : w < 0 ? -.05 : 0), -.1], legs: ballen(.1, s, .125, w), want: { knee: 171 }, free: ['y'] }), k = st(-22);
  return { keys: [pose(k, { lean: ma ? 74 : 72, nod: -20, ...arme }), st(0), st(46), st(0)], via: WV, time: WZ, still: 2, cam: [112, 10], anchored: true,
    props: [step(s, .285, .19, .26), ma ? [box([0, 1.0, -.135], [.17, .09, .03], { f: 'root' }), ...[-1, 1].map(x => cyl([x * .25, 1.0, -.14], [x * .25, 1.72, -.2], .016, { f: 'root' })), cyl([-.25, 1.0, -.14], [.25, 1.0, -.14], .016, { f: 'root' }), cyl([-.3, .93, .72], [.3, .93, .72], .018), ...[-1, 1].map(x => cyl([x * .3, 0, .72], [x * .3, .93, .72], .022)), box([0, .87, .5], [.2, .03, .1]), box([0, .42, .5], [.03, .42, .03])] : [box([0, .59, .52], [.35, .03, .15]), ...[-1, 1].map(x => box([x * .28, .28, .52], [.025, .28, .025]))]] }; };
/** Beinpresse mit beweglichem Schlitten: die Platte steht, Sitz und Körper gleiten */
const beinpresse = () => { const yb = .66, zb = .92, st = w => ({ pos: [0, .5, w > -85 ? -.06 : w < -95 ? .07 : 0], legs: ballen(.1, yb, zb, w, 3), want: { knee: 168 }, free: ['z'] });
  return { keys: [pose(st(-112), { lean: -28, nod: 14, legs: { knee: [0, 1, .3] }, arms: { in: 'p', at: [.27, .86, .02], el: [.3, .2, -1], hand: { ax: [0, 0, 1] } } }), st(-88), st(-60), st(-88)], via: WV, time: WZ, still: 2, cam: [84, 10], anchored: true,
    props: [box([0, .8, zb + .045], [.26, .24, .025]), box([0, .28, zb + .06], [.03, .28, .03]), box([0, 1.2, -.165], [.2, .36, .035], { f: 'root' }), box([0, .79, .06], [.2, .035, .19], { f: 'root', r: [28, 0, 0] }), ...[-1, 1].flatMap(s => [cyl([s * .27, .8, .02], [s * .27, .92, .02], .015, { f: 'root' }), cyl([s * .16, .3, -.55], [s * .16, .3, zb + .06], .022), cyl([s * .16, 0, -.5], [s * .16, .3, -.5], .02), cyl([s * .16, 0, zb], [s * .16, .3, zb], .02)])] }; };
const wadeSitzend = eq => { const h = .5, s = .08, zb = .47, x = eq === 'kb' ? .085 : .13, last = { ma: [.15, .66, .56], db: [.13, .79, .36], bb: [.27, .675, .36], kb: [.035, .855, .36] }[eq], hub = w => (w > 0 ? (eq === 'ma' || eq === 'kb' ? .08 : .1) : eq === 'ma' || eq === 'kb' ? (w < 0 ? -.035 : 0) : w < 0 ? -.018 : .015);
  const griff = { ma: 'over', db: { ax: [0, 1, 0] }, bb: 'over', kb: 20 }[eq], st = w => ({ legs: ballen(x, s, zb, w), arms: { at: eq === 'ma' ? last : [last[0], last[1] + hub(w), last[2]] } });
  const g = { ma: () => [['L', 1], ['R', -1]].flatMap(([f, k]) => [box([k * .14, .585, .1], [.075, .075, .025], { f: 'upperleg02.' + f }), cyl([k * .14, .6, .135], [k * .14, .4, .13], .014, { f: 'upperleg02.' + f })]).concat([cyl([-.2, .66, .56], [.2, .66, .56], .016), box([0, .33, .6], [.03, .33, .03]), box([0, .02, .3], [.05, .02, .55])]), db: () => dumbbells(), bb: () => [barbell(), cyl([-.17, 0, 0], [.17, 0, 0], .035, { f: 'bar' })], kb: () => kettlebellTwo('hang') }[eq]();
  return { keys: [pose({ pos: [0, h + .09, 0], arms: { at: last, el: [.7, -.5, -.5], hand: griff }, want: { 'low:glutes': h * 100 - 1.5 }, free: ['y'] }, st(-18)), st(0), st(44), st(0)], via: WV, time: WZ, still: 2, cam: [62, 10], props: [step(s, zb + .13, .16, .26), querbank(-.06, h, .36), g] }; };
const tibialisWand = () => ({ keys: [{ pos: [0, .88, -.02], lean: -2, legs: { at: [.1, 0, .32], out: 4, heel: 0 }, arms: { up: [.22, -1, -.02], bend: 8, hand: -60, grip: 'flat' }, want: { knee: 172 }, free: ['y'] }, { pos: [0, .9, -.02], legs: { heel: -28 }, want: { knee: 172 }, free: ['y'] }], time: rep(.6, .35, .8, .15), cam: [66, 6], anchored: true, props: wall(-.15) });
const tibialisLast = eq => (eq === 'ba'
  ? { keys: [{ pos: [0, .1, 0], lean: -12, legs: { at: [.09, 0, .87], out: 0, heel: -58, knee: [0, 1, .3] }, arms: { at: [.24, 0, -.26], el: [.3, .1, -1], hand: { flat: [.4, 0, 1], palm: [0, -1, 0] } }, want: { 'low:glutes': 0, knee: 170 }, free: ['y', 'z'] }, { legs: { heel: -104 }, want: { knee: 170 }, free: ['legs.at.2'] }], time: rep(.7, .35, .9, .15), cam: [66, 14], anchored: true,
    props: [['L', 1], ['R', -1]].flatMap(([f, k]) => [band(['w', .04 * k, .1, 1.75], ['foot.' + f, k * .205, .055, .12]), cyl([k * .15, .055, .12], [k * .26, .055, .12], .014, { f: 'foot.' + f })]).concat([box([0, .35, 1.8], [.05, .35, .05], { o: 1 })]) }
  : { keys: [{ pos: [0, .84, 0], legL: { in: 'w', thigh: [.05, -.12, 1], knee: [0, 1, .2], bend: 76, toes: 30 }, legR: { in: 'w', thigh: [-.06, -.1, 1], knee: [0, 1, .2], bend: 100, toes: 20 }, arms: { at: [.25, .75, -.03], el: [.3, 0, -1], hand: { flat: [.3, 0, 1], palm: [0, -1, 0] } }, want: { 'low:glutes': 73.5 }, free: ['y'] }, { legL: { toes: -16 } }], time: rep(.7, .35, .9, .15), cam: [62, 8],
    props: [step(.75, -.02, .24, .3), ring([.205, .045, .09], [0, 0, 1], .062, .012, { f: 'foot.L' }), ball([.205, -.095, .09], .085, { f: 'foot.L' })] });

// ── Abduktion ──
const mSitz = (h, w = .17) => [box([0, h - .035, .06], [w, .035, .2]), box([0, h / 2 - .035, .02], [.05, h / 2 - .035, .12]), box([0, h + .4, -.2], [.18, .36, .035], { r: [-12, 0, 0] })];
const beinmaschine = ab => { const h = .55, bein = x => ({ legs: { in: 'w', thigh: [x, -.02, 1], knee: [0, 1, .15], bend: 84, toes: 0, out: 0 } }), zu = bein(.1), auf = bein(.72), k = ab ? [zu, auf] : [auf, zu], xp = ab ? .245 : .075;
  return { keys: [pose({ pos: [0, h + .09, -.02], lean: -12, nod: 6, arms: { in: 'p', at: [.25, .86, .03], el: [.3, 0, -1], hand: { ax: [0, 0, 1] } }, want: { 'low:glutes': h * 100 - 1.5 }, free: ['y'] }, k[0]), k[1]], time: rep(1, .3, 1.2, .2), cam: [28, 16], anchored: true,
    props: [mSitz(h), ...[['L', 1], ['R', -1]].flatMap(([f, s]) => [box([s * xp, .47, .03], [.022, .1, .075], { f: 'lowerleg01.' + f }), cyl([s * (ab ? .29 : .3), .47, .02], [s * (ab ? .29 : .3), .02, .02], .014, { f: 'lowerleg01.' + f }), box([s * .22, -.015, .05], [.075, .012, .12], { f: 'foot.' + f }), cyl([s * .27, h - .02, -.05], [s * .27, h - .02, .18], .015)])] }; };
const KNOECHEL = { L: ['lowerleg02.L', .19, .13, .016], R: ['lowerleg02.R', -.19, .13, .016] }, manschette = f => ring([f === 'L' ? .19 : -.19, .13, .016], [0, 1, 0], .05, .013, { f: 'lowerleg02.' + f });
const schlinge = (knochen, y, dick = .075) => { const x = knochen === 'lowerleg02' ? .19 : knochen === 'lowerleg01' ? .155 : .135, z = .02; return [...[-1, 1].map(k => band([knochen + '.L', x + dick * .3, y, z + k * dick], [knochen + '.R', -x - dick * .3, y, z + k * dick])).flat(), ...[['L', 1], ['R', -1]].map(([f, s]) => ring([s * x, y, z], [0, 1, 0], dick, .009, { f: knochen + '.' + f }))]; };
/** Auf dem rechten Bein stehen, das linke Bein arbeitet. Hand an der Hüfte, die andere am Halt */
const halt = z => [cyl([-.52, 0, z], [-.52, 1.12, z], .02), cyl([-.52, 1.12, z - .12], [-.52, 1.12, z + .12], .018), box([-.52, .015, z], [.14, .015, .14])];
const standbein = { pos: [0, .932, 0], legR: { at: [-.06, 0, 0], out: 4 }, armL: { in: 'p', at: [.165, .985, .035], el: [1, .1, -.55], hand: { flat: [-.45, -.45, .8], palm: [-1, 0, -.3] }, grip: 'loose' }, armR: { at: [-.52, 1.12, .1], el: [-.2, -1, -.4], hand: { ax: [0, 0, 1] } } };
const abdStehend = eq => ({ keys: [pose(standbein, { legL: { thigh: [.03, -1, .25], bend: 28, toes: -4 } }), { side: 4, legL: { thigh: [.66, -1, 0], bend: 5 } }], time: rep(.9, .3, 1.1, .2), cam: [12, 8], anchored: true, props: [halt(.1), eq === 'ca' ? [cable([-1.15, .14, .2], KNOECHEL.L), manschette('L')] : eq === 'ba' ? schlinge('lowerleg02', .13, .06) : []] });
const addStehend = eq => ({ keys: [pose(standbein, { legL: { thigh: [.6, -1, .12], bend: 5, toes: -4 } }), { legL: { thigh: [-.24, -1, .26], bend: 5 } }], time: rep(.9, .3, 1.1, .2), cam: [14, 8], anchored: true, props: [halt(.1), manschette('L'), eq === 'ca' ? cable([1.25, .14, .05], KNOECHEL.L) : [band(['w', 1.25, .14, .05], KNOECHEL.L), cyl([1.25, 0, .05], [1.25, .7, .05], .03), box([1.25, .015, .05], [.14, .015, .14])]] });
// Seitlage rechts: Kopf bei −x, Blick nach +z, unterer Arm unter dem Kopf, obere Hand vorne am Boden
const seitlage = { pos: [0, .16, 0], roll: 90, side: -7, tilt: 4, armR: { in: 'w', up: [-1, .01, .22], bend: 16, el: [0, 0, 1], hand: 60, grip: 'loose' }, armL: { at: [-.26, 0, .3], el: [.4, 1, -.4], hand: { flat: [-.5, 0, .9], palm: [0, -1, 0] } }, want: { 'low:any': -1.2 }, free: ['y'] };
const seitheben = eq => ({ keys: [pose(seitlage, { legR: { thigh: [0, -1, .03], bend: 6 }, legL: { thigh: [.02, -1, .0], bend: 4, toes: -5 } }), { legL: { thigh: [.72, -1, -.05], bend: 4 } }], time: rep(.9, .3, 1.1, .2), cam: [20, 14], props: [mat2(), eq === 'ba' ? schlinge('lowerleg02', .16, .06) : []] });
const mat2 = () => box([0, .003, .05], [1.05, .003, .36], { q: .35 });
const seitAdd = () => ({ keys: [pose(seitlage, { legR: { thigh: [-.06, -1, .02], bend: 4, toes: -5 }, legL: { at: [.42, 0, .3], out: 90, knee: [.3, 1, .4] } }), { legR: { thigh: [.34, -1, .02] } }], time: rep(.9, .4, 1.1, .2), cam: [20, 16], props: [mat2()] });
/** Bein um die Achse Hüfte–Knöchel aufdrehen: Knie öffnet, Füsse bleiben zusammen */
const muschel = (w, sd = 'L') => { const s = sd === 'L' ? 1 : -1, x = sd === 'L' ? -.13 : .02, u = V.norm([x, -.7, .72]), v = V.norm([x, -.72, -.7]), a = V.norm(V.add(V.mul(u, .42), V.mul(v, .445))), q = Q.axis(a, -w * s), k = V.sub(u, V.mul(a, V.dot(u, a))); return { thigh: Q.rot(q, u), knee: Q.rot(q, V.norm(k)), bend: Math.acos(V.dot(u, v)) * 180 / Math.PI, toes: 10 }; };
const clamshell = eq => ({ keys: [pose(seitlage, { legR: muschel(0, 'R'), legL: muschel(4) }), { legL: muschel(64) }], time: rep(.9, .3, 1.1, .2), cam: [24, 18], props: [mat2(), eq === 'ba' ? schlinge('upperleg02', .57, .085) : []] });
const seitstuetz = { roll: 68, armR: { at: [-.47, .055, .3], el: [0, -1, -.4], hand: { ax: [0, 1, 0] }, grip: 'fist' }, armL: { in: 'p', at: [.165, .985, .035], el: [1, .1, -.55], hand: { flat: [-.45, -.45, .8], palm: [-1, 0, -.3] }, grip: 'loose' } };
const seitClam = () => { const knie = { thigh: [0, -1, .25], knee: [0, .2, 1], bend: 95, toes: 10 }; return { keys: [pose(seitstuetz, { pos: [0, .17, 0], roll: 80, side: -24, legR: { ...knie, thigh: [.16, -1, .3] }, legL: { ...knie, thigh: [.1, -1, .3] }, want: { 'low:any': -1 }, free: ['y'] }),
  { pos: [0, .3, 0], roll: 66, side: 0, legR: { ...knie, thigh: [0, -1, .08] }, legL: { ...knie, thigh: [.62, -1, .3], knee: [.8, .3, .8] }, want: { 'low:any': -1.2 }, free: ['y'] }], time: rep(1, .35, 1.1, .2), cam: [18, 12], props: [mat2()] }; };
const vierfuessler = { pos: [0, .5, -.22], lean: 88, nod: -18, arms: { at: [.2, 0, .2], el: [.4, .1, -1], hand: { flat: [0, 0, 1], palm: [0, -1, 0] } }, legs: { in: 'w', thigh: [0, -1, 0], knee: [0, 0, 1], bend: 90, toes: 62 }, want: { 'low:kneeR': 0, elbow: 169 }, free: ['y', 'lean'] };
const hydrant = eq => ({ keys: [vierfuessler, { pos: [-.03, .5, -.22], roll: 6, legL: { thigh: [1, -.5, .12], knee: [0, 0, 1], toes: 40 }, want: { 'low:kneeR': 0 }, free: ['y'] }], time: rep(.9, .3, 1, .2), cam: [140, 16], props: eq === 'ba' ? schlinge('upperleg02', .57, .085) : [] });
const bandgang = () => { const h = { p: { arms: { in: 'c', at: [.04, 1.24, .27], el: [.6, -1, 0], hand: 20, grip: 'loose' } }, g: [] }, f = (l, r, x, lu = 0, ru = 0, y = .8) => ({ pos: [x, y, -.13], lean: 28, nod: -20, legL: { at: [l, lu, 0], out: 3 }, legR: { at: [r, ru, 0], out: 3 } }); const a = .36, eng = .15;
  return mit(h, { keys: [f(eng - a / 2, -eng - a / 2, -a / 2), f(eng + .02, -eng - a / 2, -.07, .09), f(eng + a / 2, -eng - a / 2, 0), f(eng + a / 2, -eng, .07, 0, .09), f(eng + a / 2, -eng + a / 2, a / 2), f(eng + a / 2, -eng - .02, .07, 0, .09), f(eng + a / 2, -eng - a / 2, 0), f(eng, -eng - a / 2, -.07, .09)], via: [0, 1, 0, 1, 0, 1, 0, 1], time: [[.12, .3], [0, .3], [.08, .3], [0, .3], [.12, .3], [0, .3], [.08, .3], [0, .3]], still: 2, cam: [18, 8], props: schlinge('lowerleg01', .43, .08) }); };
const abdSitzend = () => { const h = .45, b = k => ({ legs: { at: [.17, 0, .42], out: k ? 14 : 4, knee: k ? [.95, .1, .8] : [-.05, .1, 1] } }); return mit(haltung.huefte(), { keys: [pose({ pos: [0, h + .09, 0], want: { 'low:glutes': h * 100 - 1.5 }, free: ['y'] }, b(0)), b(1)], time: rep(.9, .3, 1.1, .2), cam: [22, 14], props: [querbank(-.04, h, .36), schlinge('upperleg02', .57, .085)] }); };

// ── Adduktion ──
const quer = (x, h = .45) => [box([x, h - .035, 0], [.145, .035, .5]), ...[-1, 1].flatMap(s => [box([x, h / 2 - .03, s * .4], [.025, h / 2 - .04, .025]), box([x, .02, s * .4], [.2, .02, .028])])];
const copenhagen = kurz => { const bank = .42, x = kurz ? .42 : .8, frei = kurz ? { thigh: [.06, -1, .06], bend: 88, knee: [0, .1, 1], toes: 10 } : { thigh: [.1, -1, 0], bend: 4, toes: 0 }; const unten = kurz ? { thigh: [-.2, -1, .06], bend: 88, knee: [0, .1, 1], toes: 10 } : { thigh: [-.04, -1, .03], bend: 6 };
  const ziel = kurz ? { 'y:kneeL': bank * 100 + 6, 'low:forearmR': 0 } : { 'y:ankleL': bank * 100 + 5, 'low:forearmR': 0 };
  return { keys: [pose(seitstuetz, { pos: [0, .2, 0], roll: 82, side: -10, legL: { ...frei, thigh: [.38, -1, frei.thigh[2]] }, legR: unten, want: ziel, free: ['y', 'legL.thigh.0'] }), { pos: [0, .37, 0], roll: 82, side: 0, legL: frei, legR: { ...unten, thigh: [kurz ? .02 : .12, -1, unten.thigh[2]] }, want: ziel, free: ['y', 'roll'] }], time: [[.2, .9], [2.2, 1]], cam: [16, 10], props: [quer(x, bank), mat2()] }; };
const ballDruck = () => ({ keys: [pose(supine(0), { nod: 8, legs: { at: [.17, 0, .46], out: 0, knee: [.16, 1, .2] }, arms: { at: [.34, 0, -.2], el: [1, 0, -.2], hand: { flat: [.2, 0, 1], palm: [0, -1, 0] } } })], cam: [58, 18], props: [medball('w', .11, [0, .42, .19]), mat(-.85, .75)] });

// ── Hüftbeugen ──
const kniehub = eq => { const e = eq === 'kb' ? .22 : 0, S = pose(standbein, { pos: [0, .932 + e, 0], legR: { at: [-.06, e, 0] }, armR: { at: [-.52, 1.12 + e, .1] } }); return { keys: [pose(S, { legL: { thigh: [.02, -1, eq === 'ca' ? -.12 : .2], bend: eq === 'ca' ? 32 : 24, toes: 0 } }), { legL: { thigh: [.03, .08, 1], bend: 92, toes: -6 } }], time: rep(.9, .3, 1.1, .2), cam: [70, 8], anchored: true,
  props: [e ? [step(e, .03, .15, .13).map(b => ({ ...b, c: [-.1, b.c[1], b.c[2]] })), halt(.1).map(b => (b.k === 'cyl' ? { ...b, b: [b.b[0], b.b[1] + e, b.b[2]], a: b.a[1] ? [b.a[0], b.a[1] + e, b.a[2]] : b.a } : b))] : halt(.1), eq === 'ca' ? [cable([.06, .14, -1.2], KNOECHEL.L), manschette('L')] : eq === 'ba' ? [['L', 1], ['R', -1]].flatMap(([f, s]) => ring([s * .205, .035, .09], [0, 0, 1], .055, .009, { f: 'foot.' + f })).concat([-.03, .03].flatMap(o => band(['foot.L', .205 + o, .035, .09], ['foot.R', -.205 + o, .035, .09]))) : [ring([.205, .045, .09], [0, 0, 1], .062, .012, { f: 'foot.L' }), ball([.205, -.095, .09], .085, { f: 'foot.L' })]] }; };
const beinSitz = () => ({ keys: [{ pos: [0, .1, 0], lean: -4, legs: { thigh: [.05, .03, 1], knee: [0, 1, .1], bend: 4, toes: 0, in: 'w' }, arms: { at: [.27, 0, .02], el: [.3, 0, -1], hand: { flat: [.2, 0, 1], palm: [0, -1, 0] } }, want: { 'low:glutes': 0 }, free: ['y'] }, { legL: { thigh: [.05, .42, 1] } }, {}, { legR: { thigh: [-.05, .42, 1] } }], time: [[.15, .7], [.4, .7], [.15, .7], [.4, .7]], cam: [64, 14], props: mat(-.45, 1.1) });
const psoas = () => { const an = { thigh: [0, 0, 1], knee: [0, 1, 0], bend: 90, toes: 0 }, lang = s => ({ thigh: [.03 * s, -.93, .36], knee: [0, 1, 1], bend: 10, toes: 0 }); return { keys: [pose(supine(0), { nod: 8, legs: { ...an, thigh: [.05, .04, 1] }, arms: { at: [.36, 0, -.18], el: [1, 0, -.2], hand: { flat: [.2, 0, 1], palm: [0, -1, 0] } } }), { legL: lang(1) }, {}, { legR: lang(-1) }], time: [[.15, .9], [.25, .8], [.15, .9], [.25, .8]], cam: [66, 14],
  props: [mat(-.85, .95), ...[['L', 1], ['R', -1]].map(([f, s]) => ring([s * .205, .035, .09], [0, 0, 1], .055, .009, { f: 'foot.' + f })), ...[-.03, .03].flatMap(o => band(['foot.L', .205 + o, .035, .09], ['foot.R', -.205 + o, .035, .09]))] }; };

// ── Olympisches Heben ──
/** Weltpunkt eines Punktes im stehenden Körper bei Beckenlage pos und Neigung lean (Rumpf gerade) */
const punkt = (pos, lean, [x, y, z]) => { const a = lean * Math.PI / 180, h = y - .929; return [x, pos[1] + h * Math.cos(a) - z * Math.sin(a), pos[2] + h * Math.sin(a) + z * Math.cos(a)]; };
const armAn = (at, el, m = {}) => ({ arms: { at, el, ...m } });
const REIN = { x: .27, hinunter: [.6, -.3, -.7], hoch: [1, .55, .05], rack: [.35, -.55, 1] };
/** Stange vom Boden bis zur gestreckten Hüfte: Boden, Knie, Hüfte, Streckung. x: halbe Griffweite, h: Stangenhöhe an der Hüfte */
const zug = (x, h) => ({
  boden: { pos: [0, .56, -.26], lean: 56, nod: -30, ...armAn([x, .19, .115], REIN.hinunter), want: { elbow: 172, knee: 88, com: 1 }, free: ['y', 'z', 'lean'] },
  knie: { pos: [0, .77, -.27], lean: 54, nod: -28, ...armAn([x, .54, .105], REIN.hinunter), want: { elbow: 172, knee: 138, com: 0 }, free: ['y', 'z', 'lean'] },
  mitte: { pos: [0, .84, -.18], lean: 36, nod: -18, ...armAn([x, (h + .54) / 2, .12], REIN.hinunter), want: { elbow: 164, knee: 143, com: 0 }, free: ['y', 'z', 'lean'] },
  huefte: { pos: [0, .885, -.06], lean: 14, nod: -8, ...armAn([x, h, .135], REIN.hinunter), want: { elbow: 168, com: -1 }, free: ['z', 'arms.at.1'] },
  streckung: { pos: [0, .985, .07], lean: -4, nod: -4, ...armAn([x, h + .16, .175], [1, .1, -.5], { shrug: 20 }), legs: { heel: 36 }, want: { knee: 170, elbow: 160 }, free: ['y', 'arms.at.1'] },
});
const FUSS = { legs: { at: [.12, 0, 0], out: 12, heel: 0 }, arms: { hand: 'over' } };
const inRack = (pos, lean, m = {}) => ({ pos, lean, ...armAn(punkt(pos, lean, RACK.bb), REIN.rack, { wrist: 60, shrug: 10, ...m }) });
/** l: Folge [Haltung, via, Zeiten]; ziel: Haltung für das Vorschaubild */
const heber = (l, ziel, props, { fuss = FUSS, cam = [58, 8], W, frei } = {}) => { const k0 = pose(fuss, l[0][0]), v = straff([[k0, ...l[0].slice(1)], ...l.slice(1)], W, frei); return { keys: v.map((k, i) => (i ? { nod: 0, ...k[0] } : k[0])), via: v.map(k => k[1]), time: v.map(k => k[2]), still: v.findIndex(k => k[0] === ziel), cam, props, ok: ['hueft-beugung'] }; }; // tiefer Griff vom Boden braucht bis 150° Hüftbeugung
const ueberKopf = (pos, x = .27, y = 2.0, z = .01) => ({ pos, lean: 0, ...armAn([x, pos[1] - .932 + y, pos[2] + z], [1, -.2, .2], { shrug: 14 }) });
/** Ellbogen drehen aussen um die Stange herum, zwischen Zug und Ablage auf den Schultern */
const unterwegs = (pos, lean, m) => ({ pos, lean, ...armAn(punkt(pos, lean, [REIN.x, 1.38, .24]), [.6, -.7, .6], { wrist: 25, shrug: 12 }), ...m });
const langhantelUmsetzen = (hang, druecken) => {
  const z = zug(REIN.x, .77), hoch = { pos: [0, .93, .02], lean: 2, legs: { heel: 14 }, ...armAn([REIN.x, 1.15, .19], REIN.hoch, { shrug: 16 }) }, um = unterwegs([0, .84, -.06], 6, { legs: { heel: 5 } }), los = unterwegs([0, .915, -.03], 1), fang = inRack([0, .74, -.13], 12), steh = inRack([0, .93, -.02], -2);
  const ab = { pos: [0, .9, -.03], lean: 6, ...armAn([REIN.x, 1.1, .25], [1, -.3, -.1]) }, stand0 = { pos: [0, .932, 0], lean: 2, ...armAn([REIN.x, .79, .125], REIN.hinunter), want: { elbow: 171 }, free: ['arms.at.1'] };
  const p = druecken ? [[inRack([0, .86, -.03], -2), 1, [0, .14]], [{ pos: [0, .95, .01], lean: -3, nod: -14, legs: { heel: 14 }, ...armAn([.27, 1.72, .17], [.8, -.5, .7]) }, 1, [0, .26]], [ueberKopf([0, .932, 0]), 0, [.4, .32]], [{ pos: [0, .925, 0], lean: -3, nod: -14, ...armAn([.27, 1.7, .17], [.8, -.5, .7]) }, 1, [0, .26]], [inRack([0, .91, -.03], -2), 1, [0, .16]]] : [];
  const l = hang
    ? [[stand0, 0, [.25, .24]], [z.mitte, 1, [0, .24]], [{ ...z.knie, pos: [0, .8, -.24], lean: 46, ...armAn([REIN.x, .6, .105], REIN.hinunter), want: { elbow: 172, knee: 146, com: 0 } }, 0, [.05, .16]], [z.mitte, 1, [0, .12]]]
    : [[z.boden, 0, [.35, .55]], [z.knie, 1, [0, .15]], [z.mitte, 1, [0, .12]]];
  l.push([z.huefte, 1, [0, .15]], [z.streckung, 1, [0, .15]], [hoch, 1, [0, .16]], [um, 1, [0, .17]], [fang, 0, [.12, .5]], [steh, 0, [druecken ? .1 : .35, .18]], ...p, [los, 1, [0, .15]], [ab, 1, [0, .24]]);
  if (!hang) l.push([z.huefte, 1, [0, .2]], [z.mitte, 1, [0, .2]], [z.knie, 1, [0, .4]]);
  return heber(l, druecken ? p[2][0] : fang, [barbell()]);
};
const reissen = hang => { const x = .43, z = zug(x, .85), W = { hinunter: [.8, -.2, -.6] }; for (const k of ['boden', 'knie', 'mitte', 'huefte', 'streckung']) z[k].arms.el = W.hinunter;
  z.boden.pos = [0, .53, -.25]; z.boden.lean = 64; z.boden.want = { elbow: 168, knee: 82, com: -1 }; z.knie.want.elbow = 160; z.knie.lean = 58; const steh0 = { pos: [0, .932, 0], lean: 2, ...armAn([x, .88, .125], W.hinunter), want: { elbow: 171 }, free: ['arms.at.1'] };
  const hoch = { pos: [0, .93, .03], lean: -2, legs: { heel: 16 }, ...armAn([x, 1.36, .22], [1, .45, .1], { shrug: 16 }) }, kopf = { pos: [0, .84, -.05], lean: 4, nod: -4, ...armAn([x, 1.7, .15], [1, -.1, .3], { shrug: 14 }) };
  const oben = (pos, lean) => ({ pos, lean, nod: 6, ...armAn(punkt(pos, lean, [x, 1.9, -.03]), [1, -.3, -.1], { shrug: 16 }), want: { elbow: 172 }, free: ['arms.at.1'] }), fang = oben([0, .74, -.13], 14), steh = oben([0, .932, .01], 2);
  const ab = { pos: [0, .92, -.02], lean: 0, nod: -8, ...armAn([x, 1.42, .24], [1, .2, .1], { shrug: 4 }) };
  const l = hang ? [[steh0, 0, [.25, .24]], [z.mitte, 1, [0, .24]], [{ ...z.knie, pos: [0, .8, -.24], lean: 48, ...armAn([x, .62, .105], W.hinunter), want: { elbow: 172, knee: 146, com: 0 } }, 0, [.05, .16]], [z.mitte, 1, [0, .12]]] : [[z.boden, 0, [.35, .55]], [z.knie, 1, [0, .15]], [z.mitte, 1, [0, .12]]];
  l.push([z.huefte, 1, [0, .15]], [z.streckung, 1, [0, .15]], [hoch, 1, [0, .17]], [kopf, 1, [0, .17]], [fang, 0, [.15, .5]], [steh, 0, [.4, .38]], [ab, 1, [0, .34]]); if (!hang) l.push([z.huefte, 1, [0, .2]], [z.mitte, 1, [0, .2]], [z.knie, 1, [0, .4]]);
  return heber(l, fang, [barbell()]); };
const zugStange = pull => { const z = zug(REIN.x, .77), hoch = { pos: [0, .985, .06], lean: -5, legs: { heel: 34 }, ...armAn([REIN.x, 1.27, .2], REIN.hoch, { shrug: 18 }), want: { knee: 170 }, free: ['y'] }, ab = { pos: [0, .932, 0], lean: 2, ...armAn([REIN.x, .82, .14], REIN.hinunter), want: { elbow: 171 }, free: ['arms.at.1'] };
  const l = [[z.boden, 0, [.35, .55]], [z.knie, 1, [0, .15]], [z.mitte, 1, [0, .12]], [z.huefte, 1, [0, .16]], ...(pull ? [[z.streckung, 0, [.2, .3]]] : [[z.streckung, 1, [0, .17]], [hoch, 0, [.12, .32]]]), [ab, pull ? 0 : 1, [pull ? .1 : 0, .25]], [z.mitte, 1, [0, .22]], [z.knie, 1, [0, .42]]];
  return heber(l, pull ? z.streckung : hoch, [barbell()]); };

/** Der unbelastete linke Arm hängt locker und pendelt gegen die Last; z: vor oder hinter dem Körper */
const freierArm = z => ({ armL: { in: 'w', up: [.42, -1, z], bend: 20, el: [.3, 0, -1], hand: 0, grip: 'loose' } });
/** Kurzhanteln seitlich der Füsse, Kettlebells zwischen den Füssen. art: 'rack' | 'druecken' | 'kopf' | 'hoch'; hang: Beginn im Stand */
const hk = (eq, art, { hang, ein } = {}) => {
  const vorne = art === 'hoch', kb = eq === 'kb' || eq === 'k2', zwei = eq === 'k2' || eq === 'db', breit = kb || ein;
  const fuss = { legs: { at: [breit ? .28 : .11, 0, 0], out: breit ? 18 : 6, heel: 0 } }, arm = (at, el, hand, m = {}) => { const a = { at, el, hand, ...m }; return zwei ? { arms: a } : { armR: { ...a, at: neg(at), el: neg(el) } }; };
  const frei = zwei ? {} : freierArm(-.1), vor = zwei ? {} : freierArm(.2), wEl = zwei ? 'elbow' : 'elbowR', sz = vorne ? .26 : .2, fx = 'arm' + (zwei ? 's' : 'R') + '.at.1';
  const xb = vorne ? .2 : zwei ? (kb ? .105 : .27) : .03, xs = zwei ? .27 : .2, unten = kb ? [xb, .215, .07] : [xb, .06, vorne ? .17 : zwei ? .06 : .08], hu = [.5, -.2, -1], hG = breit || vorne ? -80 : 0;
  const K = {
    boden: { pos: [0, kb ? .6 : .5, -.28], lean: kb ? 62 : zwei ? 52 : 62, nod: -28, ...arm(unten, hu, hG), want: { [wEl]: 171, knee: kb ? 104 : zwei ? 66 : 74, com: 1 }, free: ['y', 'z', 'lean'] },
    schwung: { pos: [0, .76, -.27], lean: 62, nod: -26, ...arm([zwei ? .075 : .0, .6, -.12], [.6, .4, -.6], hG), want: { [wEl]: 168, knee: 140, com: -1 }, free: ['y', 'z', 'lean'] },
    mitte: { pos: [0, .86, -.13], lean: 28, nod: -12, ...arm([kb ? (zwei ? .1 : .02) : vorne ? .2 : zwei ? .28 : .08, .66, kb ? .18 : vorne ? .23 : .14], hu, hG), want: { [wEl]: 160, knee: 150, com: 0 }, free: ['y', 'z', 'lean'] },
    knie: { pos: [0, .75, -.25], lean: 46, nod: -22, ...arm([vorne ? .2 : zwei ? .28 : .06, .46, vorne ? .22 : .12], hu, hG), want: { [wEl]: 154, knee: 134, com: 0 }, free: ['y', 'z', 'lean'] },
    streckung: { ...vor, pos: [0, .95, .04], lean: -4, ...arm([kb ? xs - .04 : vorne ? .2 : zwei ? .27 : .14, .84, breit && !kb ? .26 : sz], kb ? [.5, -.3, -1] : [.7, -.1, -.8], kb ? -45 : vorne ? -80 : breit ? -60 : 0, { shrug: 12 }), legs: { heel: kb ? 0 : 26 }, want: { knee: 170, [wEl]: 150 }, free: ['y', fx] },
    hoch: { ...vor, pos: [0, .925, 0], lean: -2, ...arm([zwei ? .25 : .17, 1.12, kb ? .22 : .27], kb ? [.5, -.7, -.9] : [.8, .1, -.7], kb ? -15 : breit ? -40 : 0, { shrug: 12 }), legs: { heel: kb ? 0 : 8 } },
  };
  const rackP = kb ? RACK.kb : RACK.db, rack = (pos, lean) => ({ ...vor, pos, lean, ...arm(punkt(pos, lean, rackP), [.35, -1, kb ? .2 : .5], 0) });
  const fang = rack([0, .84, -.08], 6), steh = rack([0, breit ? .905 : .932, -.01], -2), g = kb ? (zwei ? [kettlebell('L', 'kipp'), kettlebell('R', 'kipp')] : kettlebell('R', 'kipp')) : zwei ? dumbbells() : dumbbells('R');
  const yS = breit ? .905 : .932, steh0 = { pos: [0, yS, 0], lean: 2, ...arm([vorne ? .2 : kb ? .11 : zwei ? .27 : .12, .78, kb ? .2 : vorne ? .22 : zwei ? .04 : .16], hu, hG), want: { [wEl]: 167 }, free: [fx] };
  const kopf = { pos: [0, yS, 0], lean: 0, ...arm([.21, 1.98, 0], [1, -.2, .3], 0, { shrug: 14 }), want: { [wEl]: 172 }, free: [fx] }, start = hang ? [[steh0, 0, [.2, .24]], [K.mitte, 1, [0, .24]], [kb ? K.schwung : { ...K.knie, lean: 42 }, 0, [.05, .3]]] : kb ? [[K.boden, 0, [.25, .4]], [K.schwung, 1, [0, .34]]] : [[K.boden, 0, [.3, .5]], [K.knie, 1, [0, .26]]];
  const ab = { ...K.hoch, legs: { heel: 0 }, lean: 2 }, zurueckW = hang ? [] : kb ? [[K.mitte, 1, [0, .18]], [K.schwung, 1, [0, .42]]] : [[K.mitte, 1, [0, .16]], [K.knie, 1, [0, .42]]], l = [...start, [K.mitte, 1, [0, .14]], [K.streckung, 1, [0, .2]]];
  if (art === 'rack' || art === 'druecken') {
    l.push([K.hoch, 1, [0, .2]], [fang, 0, [.1, .42]], [steh, 0, [art === 'rack' ? .35 : .1, art === 'rack' ? .3 : .18]]);
    if (art === 'druecken') l.push([rack([0, yS - .06, -.03], -2), 1, [0, .16]], [{ pos: [0, yS + .01, 0], lean: -2, nod: -4, ...vor, ...arm([.28, 1.7, .07], [.8, -1, .5], 0) }, 1, [0, .26]], [kopf, 0, [.4, .5]], [rack([0, yS - .01, -.01], -2), 0, [.05, .3]]);
    l.push([ab, 1, [0, .3]]);
  } else if (art === 'kopf') l.push([{ ...K.hoch, ...arm([.2, 1.32, kb ? .3 : .22], [1, .35, -.4], kb ? -15 : -50, { shrug: 12 }) }, 1, [0, .2]], [{ pos: [0, yS - .06, -.04], lean: 3, ...arm([.22, 1.66, .16], [1, .1, .3], -10, { shrug: 12 }) }, 1, [0, .2]], [kopf, 0, [.45, .4]], [{ pos: [0, yS - .01, -.02], lean: 0, ...arm([.23, 1.42, .3], [1, -.2, .3], 0) }, 1, [0, .22]], [{ pos: [0, yS - .03, -.05], lean: 8, ...arm([.2, 1.0, .33], [.8, -.1, -.6], -40) }, 1, [0, .3]]);
  else l.push([{ pos: [0, yS + (kb ? .01 : .05), .02], lean: -4, ...arm([.22, 1.27, .3], [1, .5, -.1], zwei ? -80 : hG, { shrug: 16 }), legs: { heel: kb ? 0 : 26 } }, 0, [.12, .35]], [steh0, 1, [0, .34]]);
  l.push(...zurueckW); const ziel = art === 'rack' ? fang : art === 'hoch' ? l[l.length - zurueckW.length - 2][0] : kopf;
  return heber(l, ziel, [g], { fuss: pose(fuss, frei), cam: [zwei ? 42 : -34, 10], W: wEl, frei: fx });
};
/** High Pull mit einer Kettlebell: beide Hände am Griff */
const highPullKb = () => { const halb = { pos: [0, .8, -.16], lean: 28, nod: -14, arms: { at: [.035, .53, .15], el: [1, -.1, -.6], hand: 'over' }, want: { elbow: 142, knee: 136, com: 0 }, free: ['y', 'z', 'lean'] }; const a = (at, el) => armAn(at, el, { hand: 'over' }), x = .035, fuss = { legs: { at: [.25, 0, 0], out: 18, heel: 0 } };
  const l = [[{ pos: [0, .6, -.28], lean: 60, nod: -28, ...a([x, .215, .06], [1, -.1, -.6]), want: { elbow: 170, knee: 106, com: 0 }, free: ['y', 'z', 'lean'] }, 0, [.25, .3]], [halb, 1, [0, .25]], [{ pos: [0, .9, 0], lean: 2, ...a([x, .72, .2], [1, -.1, -.5]), want: { elbow: 138 }, free: ['arms.at.1'] }, 1, [0, .3]], [{ pos: [0, .912, .01], lean: -4, ...a([x, 1.27, .26], [1, .5, 0]), arms: { at: [x, 1.27, .26], el: [1, .5, 0], shrug: 14 } }, 0, [.15, .4]], [{ pos: [0, .9, 0], lean: 2, ...a([x, .72, .2], [1, -.1, -.5]), want: { elbow: 138 }, free: ['arms.at.1'] }, 1, [0, .25]], [halb, 1, [0, .3]]];
  return { keys: [pose(fuss, l[0][0]), ...l.slice(1).map(k => ({ nod: 0, ...k[0] }))], via: l.map(k => k[1]), time: l.map(k => k[2]), still: 3, cam: [40, 10], props: [kettlebellTwo('hang')] }; };
/** Zwei Kettlebells im Wechsel: eine kommt vor die Schulter, die andere schwingt zwischen die Beine */
const wechselUmsetzen = () => { const fuss = { legs: { at: [.28, 0, 0], out: 18 } }, yS = .905, R = (pos, lean) => { return { at: punkt(pos, lean, RACK.kb), el: [.35, -1, .2], hand: 0 }; }, H = (at, el, hand) => ({ at: neg(at), el: neg(el), hand });
  const steh = { pos: [0, yS, -.01], lean: 0, armL: R([0, yS, -.01], 0), armR: H([.33, .78, .05], [.5, -.2, -1], -60), want: { elbowR: 169 }, free: ['armR.at.1'] };
  const kipp = { pos: [0, .87, -.08], lean: 16, nod: -8, armL: { at: [.2, 1.08, .22], el: [.5, -.7, -.9], hand: -15 }, armR: H([.2, .76, .26], [.5, 0, -1], -70) };
  const tief = { pos: [0, .78, -.26], lean: 50, nod: -22, armL: { at: [.08, .56, .02], el: [.5, .2, -1], hand: -80 }, armR: H([.08, .56, .02], [.5, .2, -1], -80), want: { knee: 142, elbow: 166 }, free: ['y', 'z'] };
  const mitte = { pos: [0, .85, -.14], lean: 28, nod: -12, armL: { at: [.09, .64, .2], el: [.5, 0, -1], hand: -75 }, armR: H([.09, .68, .22], [.5, 0, -1], -70), want: { elbow: 160, knee: 150 }, free: ['y', 'z'] };
  const auf = { pos: [0, .9, 0], lean: 2, armL: { at: [.24, .84, .2], el: [.5, 0, -1], hand: -65 }, armR: H([.19, 1.0, .22], [.5, -.6, -.9], -25) };
  return { keys: wechsel([pose(fuss, steh), kipp, mitte, tief, mitte, auf]), via: doppelt([0, 1, 1, 1, 1, 1]), time: doppelt([[.3, .3], [0, .2], [0, .2], [0, .15], [0, .2], [0, .32]]), still: 0, cam: [28, 10], props: [kettlebell('L', 'kipp'), kettlebell('R', 'kipp')] }; };

// ── Kombinationen ── Arme im Brustkorb, damit das Gewicht der Kniebeuge folgt
const thruster = (eq, ein) => { const horn = eq === 'kb' && !ein, bb = eq === 'bb', hand = bb ? 'over' : 0;
  const A = (at, el, m = {}) => { const a = { in: 'c', at, el, hand: horn ? 45 : hand, ...m }; return ein ? { armR: { ...a, at: neg(at), el: neg(el) } } : { arms: a }; };
  const rackA = horn ? A([.055, 1.33, .215], [.35, -1, .1]) : bb ? A(RACK.bb, REIN.rack, { wrist: 60, shrug: 10 }) : A(eq[0] === 'k' ? RACK.kb : RACK.db, [.35, -1, eq[0] === 'k' ? .2 : .5]), mitte = horn ? A([.055, 1.66, .25], [1, -.6, .5]) : bb ? A([.27, 1.72, .16], [.8, -.6, .8], { wrist: 10 }) : A([.28, 1.7, .06], [.8, -1, .5]);
  const oben = horn ? A([.055, 2.02, .06], [1, -.1, .4], { shrug: 12 }) : A([ein || !bb ? .21 : .27, 1.99, -.01], [1, -.2, .2], { shrug: 14, wrist: 0 }), frei = ein ? freierArm(.35) : {};
  return { keys: [pose(stand(.17, 18), frei, { ...rackA, pos: [0, .925, 0] }), { ...rackA, pos: [0, .5, -.18], lean: bb ? 22 : 20, nod: -16, want: { knee: 63, com: 1 }, free: ['y', 'z'] }, { ...rackA, pos: [0, .88, -.03], lean: 2 }, { ...mitte, pos: [0, .945, .02], lean: -3, nod: bb || horn ? -12 : -4, legs: { heel: 10 } }, { ...oben, pos: [0, .927, 0], want: { [ein ? 'elbowR' : 'elbow']: 172 }, free: [ein ? 'armR.at.1' : 'arms.at.1'] }, { ...mitte, pos: [0, .92, 0], lean: -3, nod: bb || horn ? -12 : -4 }],
    via: [1, 0, 1, 1, 0, 1], time: [[0, .7], [.1, .55], [0, .2], [0, .28], [.35, .3], [0, .3]], still: 1, cam: ein ? [-36, 10] : [40, 10], props: [bb ? barbell() : horn ? kettlebellTwo('goblet') : eq === 'k2' ? [kettlebell('L', 'kipp'), kettlebell('R', 'kipp')] : eq === 'kb' ? kettlebell('R', 'kipp') : eq === 'd1' ? dumbbells('R') : dumbbells()] }; };
const DBR = { in: 'c', at: RACK.db, el: [.35, -1, .5], hand: 0 }, DBO = { in: 'c', at: [.21, 1.99, -.01], el: [1, -.2, .3], hand: 0, shrug: 14 }, DBM = { in: 'c', at: [.28, 1.7, .07], el: [.8, -1, .5], hand: 0 };
const ausfallDruecken = () => { const k = nachVorne(); return { keys: wechsel([pose(k[0], { arms: DBR }), ...k.slice(1), { ...STAND, arms: DBR }, { ...STAND, arms: DBM }, { ...STAND, arms: DBO, want: { elbow: 172 }, free: ['arms.at.1'] }, { ...STAND, arms: DBM }]), via: doppelt([...VIA, 0, 1, 0, 1]), time: doppelt([[.1, .2], ...ZEIT.slice(1), [.05, .28], [0, .28], [.3, .32], [0, .34]]), still: 4, cam: [52, 8], props: [dumbbells()] }; };
const hebenRudern = eq => { const kb = eq === 'kb', x = kb ? .035 : .2, h = kb ? 'over' : -90, hoch = { pos: [0, .92, 0], lean: -1, nod: 0, arms: { at: [x, kb ? 1.26 : 1.2, kb ? .26 : .24], el: [1, .5, 0], shrug: 9 } }, st = { pos: [0, .918, 0], lean: 1, nod: 0, arms: { at: [x, .72, kb ? .19 : .29], el: [1, -.1, -.5] }, want: { elbow: 166 }, free: ['arms.at.1'] };
  const halb = { pos: [0, .84, -.16], lean: 34, nod: -14, arms: { at: [x, .5, kb ? .18 : .29], el: [1, -.1, -.5] }, want: { knee: 148, elbow: 160, com: 0 }, free: ['y', 'z', 'lean'] };
  const unten = { pos: [0, .72, -.3], lean: 64, nod: -28, arms: { at: [x, kb ? .26 : .32, kb ? .15 : .26], el: [1, -.1, -.5], hand: h }, want: { knee: 124, elbow: 170, com: 0 }, free: ['y', 'z', 'lean'] };
  return heber([[unten, 0, [.15, .45]], [halb, 1, [0, .4]], [st, 0, [.05, .5]], [hoch, 0, [.2, .65]], [st, 0, [.05, .5]], [halb, 1, [0, .5]]], hoch, [kb ? kettlebellTwo('hang') : dumbbells()], { fuss: { legs: { at: [.16, 0, 0], out: 12 } }, cam: [44, 10] }); };
const rdlRudern = eq => { const bb = eq === 'bb', x = bb ? .27 : .24, h = bb ? 'over' : -40, tiefR = { pos: [0, .86, -.24], lean: 68, nod: -30, arms: { at: [x, .5, .14], el: [.5, 0, -1] }, want: { knee: 154, elbow: 170, com: 0 }, free: ['y', 'z', 'arms.at.1'] }, halb = { pos: [0, .9, -.14], lean: 34, nod: -14, arms: { at: [x, .64, .14], el: [.5, 0, -1] }, want: { knee: 162, elbow: 168, com: 0 }, free: ['y', 'z', 'lean'] };
  return { keys: [{ pos: [0, .925, 0], legs: { at: [.12, 0, 0], out: 8 }, arms: { at: [x, .78, .13], el: [.5, 0, -1], hand: h }, want: { elbow: 170 }, free: ['arms.at.1'] }, halb, tiefR, { ...tiefR, arms: { at: [x, .84, bb ? .03 : .0], el: [.35, 1, -.5] }, want: { knee: 154, com: 0 }, free: ['y', 'z'] }, tiefR, halb], via: [0, 1, 0, 0, 0, 1], time: [[.2, .5], [0, .5], [.1, .6], [.2, .6], [.1, .45], [0, .45]], still: 3, cam: [62, 10], props: [bb ? barbell() : dumbbells()] }; };
const stufeDruecken = () => { const h = .4, z = .42, auf = { at: [.1, h, z] }, oben = { pos: [0, .932 + h, z], lean: 0, legL: { ...auf, heel: 0 }, legR: { at: [-.1, h, z] } }; return { keys: [pose(STAND, { arms: DBR }),
  { pos: [-.045, .925, .0], lean: 3, legL: { at: [.1, .27, -.02], heel: 24 } }, { pos: [-.04, .92, .02], lean: 7, legL: { at: [.1, h + .1, .2], heel: 4 } }, { pos: [0, .93, .1], lean: 14, legL: { ...auf, heel: 0 }, legR: { heel: 8 } },
  { pos: [0, 1.17, .32], lean: 14, legL: { ...auf, heel: 0 }, legR: { at: [-.1, .47, .06], heel: 24 } }, { pos: [0, .932 + h, z], lean: 0, legL: { ...auf, heel: 0 }, legR: { at: [-.1, h, z] } },
  { ...oben, arms: DBM }, { pos: [0, .932 + h, z], lean: 0, legL: { ...auf, heel: 0 }, legR: { at: [-.1, h, z] }, arms: DBO, want: { elbow: 172 }, free: ['arms.at.1'] }, { ...oben, arms: DBM }, { pos: [0, .932 + h, z], lean: 0, legL: { ...auf, heel: 0 }, legR: { at: [-.1, h, z] } },
  { pos: [0, 1.12, .27], lean: 12, legL: { ...auf, heel: 0 }, legR: { at: [-.1, .3, -.07], heel: 20 } }, { pos: [0, .92, .06], lean: 8, legL: { ...auf, heel: 0 }, legR: { at: [-.1, 0, 0], heel: 0 } }, { pos: [-.04, .92, .01], lean: 5, legL: { at: [.1, h + .09, .19], heel: 8 } }, { pos: [-.045, .925, 0], lean: 2, legL: { at: [.1, .25, -.03], heel: 20 } }],
  via: [0, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1], time: [[.12, .28], [0, .2], [0, .22], [.05, .4], [0, .4], [.05, .28], [0, .28], [.3, .3], [0, .32], [.05, .4], [0, .45], [0, .28], [0, .2], [0, .26]], still: 7, cam: [58, 8], props: [dumbbells(), step(h, z + .04, .2, .3)] }; };
const gobletCurl = eq => { const g = haltung.goblet(eq), t = { lean: 24, nod: -16, pos: [0, .47, -.18], want: { knee: 62, com: 1 }, free: ['y', 'z'] }, lang = { arms: { at: [.045, .98, .36], el: [.35, -1, -.2] } };
  return { keys: [pose(stand(.2, 24), g.p), t, { ...t, ...lang }, t], via: [0, 0, 0, 0], time: [[.2, 1], [.1, .7], [.1, .7], [.15, .9]], still: 2, cam: [48, 10], props: [g.g] }; };
const curlDruecken = () => { const o = (at, el, hand, m = {}) => ({ arms: { at, el, hand, ...m } }); return { keys: [pose(stand(), { arms: { in: 'c', at: [.29, .79, .05], el: [.3, -.3, -1], hand: 5 } }), o([.26, 1.06, .3], [.25, -1, -.4], 75), o([.24, 1.44, .175], [.35, -1, .4], 60), o([.29, 1.7, .07], [.8, -1, .5], 20), { ...o([.21, 1.99, -.01], [1, -.2, .3], 0, { shrug: 14 }), want: { elbow: 172 }, free: ['arms.at.1'] }, o([.29, 1.7, .07], [.8, -1, .5], 20), o([.24, 1.44, .175], [.35, -1, .4], 60), o([.26, 1.06, .3], [.25, -1, -.4], 75)],
  via: [0, 1, 0, 1, 0, 1, 0, 1], time: [[.15, .4], [0, .45], [.1, .35], [0, .35], [.25, .35], [0, .35], [.1, .45], [0, .45]], still: 4, cam: [38, 8], props: [dumbbells()] }; };

/** Haltungen auf den Hanteln am Boden, gemeinsam für Man Maker und Devil's Press. Griffachse (Daumenrichtung) vorgegeben, damit die Hanteln flach liegen */
const AX = { vor: { ax: [0, 0, 1] }, hoch: { ax: [-.1, 1, .25] }, rack: { ax: [0, .5, -.85] }, kopf: { ax: [0, .1, -1] }, innen: { ax: [-1, 0, .35] } };
const BZ = .42, HAND = { at: [.21, .058, BZ], el: [.5, .1, -1], hand: AX.vor }, HIN = { legs: { at: [.12, 0, -1.0], out: 0, heel: 52, knee: [0, -1, .2] } };
const BODEN = { hocke: { pos: [0, .62, -.06], lean: 84, nod: -24, arms: HAND, legs: { at: [.18, 0, 0], out: 10, heel: 14, knee: [.2, .15, 1] }, want: { elbow: 168 }, free: ['y'] },
  sprung: { pos: [0, .64, -.08], lean: 80, nod: -16, arms: HAND, legs: { at: [.14, .1, -.5], out: 0, heel: 50, knee: [0, -.4, 1] }, want: { elbow: 168 }, free: ['y'] },
  stuetz: { pos: [0, .5, -.05], lean: 72, nod: -8, arms: HAND, ...HIN, want: { knee: 173, hip: 168, elbow: 170 }, free: ['y', 'z', 'lean'] },
  unten: { pos: [0, .22, -.06], lean: 84, nod: -10, arms: { ...HAND, el: [.6, .3, -.8] }, ...HIN, want: { knee: 173, hip: 168, elbow: 82 }, free: ['y', 'z', 'lean'] } };
const STEH = { legs: { at: [.13, 0, 0], out: 10, heel: 0, knee: [.17, .15, 1] }, nod: 0 };
const arme = (at, el, hand, m = {}) => ({ arms: { at, el, hand, ...m } }), rackW = (pos, lean) => ({ ...STEH, pos, lean, ...arme(punkt(pos, lean, RACK.db), [.35, -1, .5], AX.rack) });
const kopfW = y => ({ ...STEH, pos: [0, y, 0], lean: 0, ...arme([.21, 1.98, 0], [1, -.2, .3], AX.kopf, { shrug: 14 }), want: { elbow: 172 }, free: ['arms.at.1'] });
const hangW = (y, at = [.28, .8, .04]) => ({ ...STEH, pos: [0, y, 0], lean: 2, ...arme(at, [.5, -.2, -1], AX.vor), want: { elbow: 169 }, free: ['arms.at.1'] });
const beugeW = legs => ({ ...STEH, ...(legs ? { legs } : {}), pos: [0, .74, -.24], lean: 48, nod: -20, ...arme(legs ? [.2, .44, .36] : [.28, .44, .25], [.5, 0, -1], AX.vor), want: { elbow: 165 }, free: ['y'] });
const ablauf = (l, still) => ({ keys: l.map(k => k[0]), via: l.map(k => k[1]), time: l.map(k => k[2]), still, cam: [58, 13], air: true, ok: ['hueft-beugung'], props: [dumbbells()] }); // air: Umspringen der Füsse
const manMaker = () => { const B = BODEN, zieh = s => ({ ...B.stuetz, [s === 'L' ? 'armL' : 'armR']: { at: [s === 'L' ? .2 : -.2, .43, .2], el: [s === 'L' ? .15 : -.15, 1, -.5] }, want: { knee: 173, hip: 168, [s === 'L' ? 'elbowR' : 'elbowL']: 170 } });
  return ablauf([[hangW(.932), 0, [.15, .35]], [beugeW(), 1, [0, .35]], [B.hocke, 0, [.05, .22]], [B.sprung, 1, [0, .22]], [B.stuetz, 0, [.1, .6]], [B.unten, 0, [.05, .5]], [B.stuetz, 0, [.05, .4]], [zieh('R'), 0, [.12, .4]], [B.stuetz, 0, [.05, .4]], [zieh('L'), 0, [.12, .4]], [B.stuetz, 0, [.05, .22]], [B.sprung, 1, [0, .22]], [B.hocke, 0, [.05, .28]],
    [beugeW(), 1, [0, .25]], [{ ...STEH, pos: [0, .9, -.02], lean: 6, ...arme([.27, 1.04, .32], [.7, -.3, -.7], AX.hoch) }, 1, [0, .25]], [{ ...rackW([0, .56, -.17], 20), nod: -14 }, 0, [.1, .45]], [rackW([0, .9, -.02], 0), 1, [0, .2]], [{ ...rackW([0, .932, 0], -2), ...arme([.28, 1.7, .08], [.8, -1, .5], AX.kopf) }, 1, [0, .25]], [kopfW(.932), 0, [.3, .5]], [rackW([0, .925, 0], 0), 1, [0, .25]], [{ ...STEH, pos: [0, .925, 0], lean: 0, ...arme([.27, 1.08, .32], [.4, -.8, -.6], AX.hoch) }, 1, [0, .3]]], 7); };
const devils = () => { const B = BODEN, w = { at: [.28, 0, 0], out: 16, heel: 0, knee: [.35, .15, 1] }, W = k => ({ ...k, legs: w }), H = W(B.hocke), y = .9;
  return ablauf([[W(hangW(y, [.21, .8, .28])), 0, [.15, .35]], [beugeW(w), 1, [0, .35]], [H, 0, [.05, .22]], [B.sprung, 1, [0, .22]], [B.stuetz, 0, [.05, .5]], [B.unten, 0, [.2, .4]], [B.stuetz, 1, [0, .22]], [B.sprung, 1, [0, .22]], [H, 1, [0, .25]],
    [{ legs: w, pos: [0, .76, -.27], lean: 62, nod: -24, ...arme([.08, .58, -.08], [.6, .4, -.6], AX.innen), want: { elbow: 167, knee: 138 }, free: ['y', 'z'] }, 1, [0, .2]], [{ legs: w, pos: [0, .85, -.13], lean: 26, nod: -10, ...arme([.13, .66, .24], [.6, .1, -.8], AX.innen), want: { elbow: 166, knee: 152 }, free: ['y', 'z'] }, 1, [0, .2]],
    [{ legs: w, pos: [0, y + .01, .02], lean: -4, nod: 0, ...arme([.24, 1.12, .48], [.8, -.1, -.6], { ax: [-.5, .8, .1] }, { shrug: 8 }) }, 1, [0, .22]], [{ legs: w, pos: [0, y - .04, -.03], lean: 2, nod: -4, ...arme([.24, 1.66, .34], [1, 0, .1], AX.rack, { shrug: 12 }) }, 1, [0, .24]], [W(kopfW(y)), 0, [.4, .5]], [W(rackW([0, y, 0], 0)), 1, [0, .28]], [{ ...STEH, legs: w, pos: [0, y - .005, 0], lean: 0, ...arme([.27, 1.05, .32], [.4, -.8, -.6], AX.hoch) }, 1, [0, .3]]], 13); };

export default {
  'split-squat': eq => splitSquat(eq),
  // Knie weit über die Zehen, hinteres Bein fast gestreckt, Rumpf aufrecht
  'atg-split-squat': eq => splitSquat(eq, { a: .16, b: -.65, lean: 0, knie: 44, tief: 5, hoch: .76, oben: 146, heel: 57, h0: 54 }),
  'bulgarian-split-squat': eq => erhoeht(eq),
  'suspension-split-squat': () => erhoeht('bw', { schlaufe: 1 }),
  'front-foot-elevated-split-squat': eq => splitSquat(eq, { y: .13, a: .28, b: -.47, knie: 62, hoch: .84, oben: 143, h0: 50, props: step(.13, .315, .19, .2) }),
  'split-squat-hold': eq => halten(splitSquat(eq, { cam: [70, 8] })),
  'forward-lunge': eq => schritt(tragen(eq), nachVorne()),
  'reverse-lunge': eq => eq === 'sm' ? zurueckSchiene() : schritt(tragen(eq, 'eineSeite'), zurueck()),
  'deficit-reverse-lunge': eq => schritt(tragen(eq), zurueck({ y: .13 }), { props: step(.13, .035, .19, .32) }),
  'goblet-reverse-lunge': eq => schritt(haltung.goblet(eq), zurueck()),
  'walking-lunge': eq => gehend(tragen(eq, 'goblet', 'seite')),
  'overhead-lunge': eq => schritt(haltung.ueberkopf(eq), nachVorne({ lean: 2 })),
  'reverse-lunge-to-knee-drive': mitKniehub,
  'lunge-with-rotation': mitDrehung,
  'slider-reverse-lunge': gleiten,
  'suspension-lunge': imSchlingentrainer,
  'lateral-lunge': eq => seitlich(eq === 'bw' ? haltung.brust() : eq === 'db' ? haltung.seite('db') : haltung.goblet(eq), eq),
  'cossack-squat': cossack,
  'curtsy-lunge': curtsy,
  'slider-lateral-lunge': seitlichGleiten,
  'standing-calf-raise': eq => eq === 'ma' ? wadenmaschine() : wade(tragen(eq, 'goblet', 'seite'), eq === 'sm' ? { stufe: .08, props: schienen(-.075), spec: { anchored: true } } : {}),
  'single-leg-calf-raise': eq => wade(eq === 'bw' ? haltung.huefte() : haltung.eineSeite('d1', 'L'), { einbein: 1 }),
  'deficit-calf-raise': eq => wade(tragen(eq), { stufe: .15 }),
  'paused-calf-raise': eq => wade(tragen(eq), { halt: 2 }),
  'calf-raise-hold': () => halten(wade(haltung.huefte())),
  'donkey-calf-raise': donkey,
  'leg-press-calf-raise': beinpresse,
  'seated-calf-raise': wadeSitzend,
  'wall-tibialis-raise': tibialisWand,
  'loaded-tibialis-raise': tibialisLast,
  'hip-abduction-machine': () => beinmaschine(1),
  'hip-adduction-machine': () => beinmaschine(0),
  'standing-hip-abduction': abdStehend,
  'standing-hip-adduction': addStehend,
  'side-lying-hip-abduction': seitheben,
  'side-lying-hip-adduction': seitAdd,
  clamshell,
  'side-plank-clamshell-hip-raise': seitClam,
  'fire-hydrant': hydrant,
  'lateral-band-walk': bandgang,
  'seated-hip-abduction': abdSitzend,
  'copenhagen-plank': () => copenhagen(0),
  'short-lever-copenhagen-plank': () => copenhagen(1),
  'adductor-squeeze': ballDruck,
  'standing-hip-flexion': kniehub,
  'seated-straight-leg-lift': beinSitz,
  'psoas-march': psoas,
  'power-clean': eq => (eq === 'bb' ? langhantelUmsetzen() : hk(eq, 'rack')),
  'hang-clean': eq => (eq === 'bb' ? langhantelUmsetzen(1) : hk(eq, 'rack', { hang: 1 })),
  'clean-and-press': eq => (eq === 'bb' ? langhantelUmsetzen(0, 1) : hk(eq, 'druecken')),
  'power-snatch': () => reissen(),
  'hang-snatch': () => reissen(1),
  'single-arm-snatch': eq => hk(eq, 'kopf', { ein: 1 }),
  'high-pull': eq => (eq === 'bb' ? zugStange(0) : eq === 'kb' ? highPullKb() : hk('db', 'hoch', { hang: 1 })),
  'clean-pull': () => zugStange(1),
  'alternating-kettlebell-clean': wechselUmsetzen,
  thruster: eq => thruster(eq),
  'single-arm-thruster': eq => thruster(eq, 1),
  'lunge-to-press': ausfallDruecken,
  'deadlift-to-upright-row': hebenRudern,
  'romanian-deadlift-to-row': rdlRudern,
  'step-up-to-press': stufeDruecken,
  'goblet-squat-curl': gobletCurl,
  'curl-to-press': curlDruecken,
  'man-maker': manMaker,
  'devils-press': devils,
};
