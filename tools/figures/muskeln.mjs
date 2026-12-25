// Ordnet jedem Hautpunkt einen Muskel zu (Ruhehaltung des Grundmodells).
// Jeder Muskel ist ein geglättetes Vieleck in einer passenden Abwicklung: Vorder- oder Rückansicht, Rumpfwinkel und Höhe oder Lage am Glied.
import { V } from '../../src/engine/pose.js';
export const ORDER = ['pectoralis_major', 'pectoralis_minor', 'serratus_anterior', 'latissimus_dorsi', 'trapezius_upper', 'trapezius_middle', 'trapezius_lower', 'rhomboids', 'erector_spinae', 'teres_major', 'deltoid_anterior', 'deltoid_lateral', 'deltoid_posterior', 'rotator_cuff', 'biceps', 'triceps', 'forearms', 'quadriceps', 'hamstrings', 'gluteus_maximus', 'gluteus_medius', 'calves', 'hip_flexors', 'adductors', 'rectus_abdominis', 'obliques', 'transversus_abdominis', 'multifidus', 'tibialis_anterior'];
// Ansichten, |x| und y in Metern, Winkel in Grad (0 vorne, 90 aussen, 180 hinten, negativ oder über 180 innen), t = Anteil entlang des Knochens:
//   v vorne [x, y] · h hinten [x, y] · r Rumpf rundum [Winkel, y] · o Oberarm · u Unterarm · s Oberschenkel · w Unterschenkel, je [Winkel, t]
// Reihenfolge = Vorrang; Felder ohne Muskel sind Fugen (Zwischensehnen, Naht der Wade, Elle).
const FIELDS = [
  ['deltoid_anterior', 'o', [[-8, -.32], [58, -.38], [54, -.1], [50, .1], [62, .3], [80, .5], [66, .46], [38, .3], [12, .18], [-8, .06]]],
  ['deltoid_lateral', 'o', [[64, -.38], [112, -.38], [128, -.1], [132, .1], [118, .3], [92, .54], [84, .5], [68, .3], [56, .1], [60, -.1]]],
  ['deltoid_posterior', 'o', [[118, -.38], [190, -.3], [200, .02], [180, .18], [146, .34], [104, .5], [124, .3], [138, .1], [134, -.1]]],
  ['biceps', 'o', [[-20, .2], [14, .24], [40, .36], [50, .55], [44, .75], [20, .92], [-10, .98], [-36, .9], [-56, .7], [-58, .45], [-44, .26]]],
  ['triceps', 'o', [[190, .16], [160, .28], [128, .42], [112, .56], [122, .72], [150, .8], [172, .93], [200, .93], [226, .84], [256, .7], [264, .45], [240, .22]]],
  ['forearms', 'u', [[-170, .1], [-120, .04], [-60, .03], [-20, .1], [20, .06], [60, -.1], [100, -.12], [140, .03], [172, .1], [172, .5], [150, .74], [90, .8], [0, .78], [-90, .8], [-150, .74], [-170, .5]]],
  [null, 'u', [[-176, .1], [-168, .1], [-168, .85], [-176, .85]]],
  ['pectoralis_minor', 'v', [[.105, 1.418], [.14, 1.422], [.168, 1.402], [.158, 1.392], [.128, 1.4]]],
  ['pectoralis_major', 'v', [[.008, 1.39], [.03, 1.402], [.07, 1.41], [.1, 1.408], [.13, 1.39], [.165, 1.38], [.2, 1.362], [.232, 1.334], [.224, 1.322], [.195, 1.308], [.17, 1.275], [.14, 1.247], [.1, 1.235], [.05, 1.24], [.02, 1.254], [.008, 1.285]]],
  ['trapezius_upper', 'r', [[180, 1.572], [150, 1.565], [128, 1.52], [104, 1.485], [84, 1.462], [84, 1.43], [104, 1.424], [122, 1.44], [150, 1.456], [180, 1.468]]],
  ['trapezius_middle', 'h', [[.005, 1.46], [.05, 1.446], [.1, 1.432], [.16, 1.424], [.165, 1.41], [.12, 1.4], [.075, 1.388], [.04, 1.382], [.005, 1.38]]],
  ['trapezius_lower', 'h', [[.005, 1.372], [.04, 1.374], [.07, 1.38], [.06, 1.35], [.04, 1.29], [.025, 1.23], [.012, 1.17], [.005, 1.165]]],
  ['rhomboids', 'h', [[.076, 1.37], [.1, 1.366], [.099, 1.32], [.094, 1.285], [.076, 1.262], [.046, 1.268], [.058, 1.31]]],
  ['rotator_cuff', 'h', [[.106, 1.384], [.14, 1.398], [.175, 1.395], [.19, 1.37], [.172, 1.348], [.135, 1.315], [.112, 1.292], [.102, 1.3], [.104, 1.34]]],
  ['teres_major', 'h', [[.106, 1.28], [.14, 1.306], [.178, 1.342], [.2, 1.345], [.2, 1.32], [.165, 1.3], [.13, 1.268], [.108, 1.262]]],
  ['multifidus', 'h', [[.006, 1.1], [.018, 1.1], [.022, 1.06], [.02, 1.01], [.01, .985], [.004, 1.0]]],
  ['erector_spinae', 'h', [[.02, 1.21], [.034, 1.235], [.044, 1.2], [.052, 1.14], [.052, 1.08], [.044, 1.04], [.03, 1.03], [.028, 1.08], [.024, 1.11], [.012, 1.13], [.016, 1.17]]],
  ['latissimus_dorsi', 'r', [[158, 1.255], [146, 1.262], [130, 1.258], [112, 1.29], [100, 1.32], [92, 1.29], [94, 1.24], [102, 1.18], [114, 1.13], [130, 1.09], [146, 1.055], [150, 1.09], [150, 1.15], [155, 1.2]]],
  ['serratus_anterior', 'r', [[88, 1.31], [74, 1.295], [54, 1.262], [70, 1.25], [47, 1.226], [68, 1.216], [49, 1.19], [72, 1.183], [60, 1.158], [84, 1.162], [94, 1.19], [90, 1.24]]],
  ...[1.186, 1.132, 1.076].map(y => [null, 'v', [[0, y - .0045], [.04, y - .0025], [.07, y + .0015], [.07, y + .0095], [.04, y + .0055], [0, y + .0045]]]),
  ['rectus_abdominis', 'v', [[.005, 1.228], [.03, 1.23], [.058, 1.222], [.064, 1.18], [.062, 1.1], [.058, 1.03], [.046, .985], [.005, .975]]],
  ['transversus_abdominis', 'v', [[.004, .966], [.045, .975], [.088, 1.005], [.1, 1.0], [.075, .955], [.04, .93], [.004, .925]]],
  ['obliques', 'r', [[36, 1.2], [48, 1.206], [50, 1.18], [62, 1.168], [64, 1.148], [82, 1.154], [96, 1.17], [108, 1.13], [126, 1.08], [116, 1.062], [90, 1.062], [66, 1.04], [48, 1.0], [38, 1.02], [36, 1.1]]],
  ['hip_flexors', 'v', [[.112, 1.02], [.14, 1.0], [.146, .95], [.128, .9], [.1, .85], [.076, .83], [.066, .86], [.08, .92], [.1, .965]]],
  ['gluteus_medius', 'r', [[140, 1.045], [116, 1.052], [90, 1.05], [68, 1.02], [66, .98], [82, .94], [98, .93], [112, .965], [130, 1.01]]],
  ['gluteus_maximus', 'h', [[.008, 1.005], [.03, 1.03], [.065, 1.035], [.1, 1.005], [.13, .965], [.16, .925], [.182, .885], [.17, .86], [.13, .85], [.09, .842], [.05, .848], [.02, .866], [.006, .9]]],
  ['adductors', 's', [[-70, .17], [-36, .13], [-42, .34], [-62, .54], [-84, .7], [-100, .68], [-112, .46], [-118, .24], [-100, .19]]],
  ['quadriceps', 's', [[4, .1], [30, .07], [60, .13], [88, .24], [100, .4], [100, .62], [84, .82], [52, .9], [26, .84], [0, .86], [-24, .95], [-60, .97], [-82, .88], [-74, .72], [-52, .56], [-34, .34], [-20, .2]]],
  ['hamstrings', 's', [[190, .19], [140, .21], [114, .32], [112, .6], [122, .86], [134, .98], [158, .88], [180, .8], [206, .88], [232, .98], [250, .86], [252, .72], [242, .46], [234, .22]]],
  ['tibialis_anterior', 'w', [[14, .08], [44, .08], [62, .2], [62, .4], [44, .62], [18, .82], [4, .8], [4, .5], [6, .2]]],
  [null, 'w', [[176, .08], [184, .08], [185, .5], [181, .54], [176, .5]]],
  ['calves', 'w', [[180, .06], [130, .02], [104, .12], [92, .3], [98, .5], [128, .68], [170, .8], [190, .8], [232, .68], [262, .5], [268, .3], [256, .12], [230, .02]]],
];
/** Catmull-Rom durch die Ecken; ergibt weiche Ränder. */
const smooth = c => c.flatMap((b, i) => { const n = c.length, [a, d, e] = [c[(i + n - 1) % n], c[(i + 1) % n], c[(i + 2) % n]]; return [0, .2, .4, .6, .8].map(t => [0, 1].map(k => .5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t ** 3))); });
const inside = (c, x, y) => { let r = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if ((c[i][1] > y) !== (c[j][1] > y) && x < (c[j][0] - c[i][0]) * (y - c[i][1]) / (c[j][1] - c[i][1]) + c[i][0]) r = !r; return r; };
const CURVES = FIELDS.map(([m, view, c]) => ({ i: ORDER.indexOf(m) + 1, view, c: smooth(c), ring: 'ouswr'.includes(view) }));
/** bones: Skelett in Ruhelage. Rückgabe: (p, n, gewichte [[Knochenname, Anteil]]) → Index in ORDER + 1 oder 0 */
export function muscleOf(bones) {
  const at = n => bones.find(b => b.n === n + '.L').h, deg = 180 / Math.PI;
  // Glied: Achse a → b, «vorne» quer dazu nach z, «aussen» senkrecht auf beidem
  const limb = (a, b, front = [0, 0, 1]) => { const d = V.sub(b, a), l = V.len(d), u = V.mul(d, 1 / l), f = V.norm(V.sub(front, V.mul(u, V.dot(front, u)))), s = V.cross(f, u); if (s[0] < 0) s.forEach((x, k) => { s[k] = -x; }); return p => { const q = V.sub(p, a); return [Math.atan2(V.dot(q, s), V.dot(q, f)) * deg, V.dot(q, u) / l]; }; };
  const L = { o: limb(at('upperarm01'), at('lowerarm01')), u: limb(at('lowerarm01'), at('wrist')), s: limb(at('upperleg01'), at('lowerleg01')), w: limb(at('lowerleg01'), at('foot')) };
  return (p, n, w) => {
    const q = [Math.abs(p[0]), p[1], p[2]], part = re => w.reduce((s, [b, x]) => s + (re.test(b) ? x : 0), 0), a = Math.atan2(q[0], q[2] - .03) * deg;
    const arm = part(/arm|wrist|finger/), fore = part(/lowerarm|wrist|finger/), shank = part(/lowerleg|foot|toes/), head = q[1] > 1.6 || part(/^head/) > .6;
    if (head || part(/wrist|finger|foot|toes/) > .6) return 0;
    const pos = { v: a < 90 && [q[0], q[1]], h: a >= 90 && [q[0], q[1]], r: [a, q[1]], o: L.o(q), u: L.u(q), s: L.s(q), w: L.w(q) };
    const ok = { v: arm < .9, h: arm < .6, r: arm < .5, o: q[0] > .13 && fore < .7 && (arm > .45 || q[1] > 1.345), u: fore > .3 && q[0] > .3, s: q[1] < .95 && q[1] > .48, w: shank > .3 && q[1] < .56 };
    for (const { i, view, c, ring } of CURVES) { const k = pos[view]; if (ok[view] && k && (inside(c, k[0], k[1]) || (ring && (inside(c, k[0] + 360, k[1]) || inside(c, k[0] - 360, k[1]))))) return i; }
    return 0;
  };
}
