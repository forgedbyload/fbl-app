// Lizenzfreie Ersatz-Animation für Übungen ohne Medien.
// Ein 3D-Skelett (x = vorne, y = oben, z = seitlich) mit konstanten Gliedlängen wird je Vorlage
// über t = 0…1 bewegt, projiziert und als SVG mit SMIL-Schleife ausgegeben.
import { resolveMeta } from '../engine/taxonomy.js';

export const LEN = { shin: 38, thigh: 40, torso: 48, upper: 26, fore: 25, foot: 16 };
const HIPZ = 7, SHZ = 12, ANKLE = 5, rad = d => (d * Math.PI) / 180;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(...a);
const unit = a => { const l = len(a) || 1; return a.map(v => v / l); };
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
/** Richtung in der Seitenebene: 0° = vorne, 90° = oben. */
const dir = deg => [Math.cos(rad(deg)), Math.sin(rad(deg)), 0];
/** Zwei-Segment-IK: mittleres Gelenk zwischen a und c, gebeugt Richtung `pole`. */
function ik(a, c, l1, l2, pole) {
  const ac = sub(c, a), d = Math.min(len(ac), l1 + l2 - 1e-6), u = unit(ac);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  return add(add(a, u, along), unit(sub(pole, u.map(v => v * dot(pole, u)))), h);
}

/** Baut beide Körperseiten aus Hüfte, Rumpfwinkel und Zielpunkten. side: +1 nah, −1 fern. */
function body({ hip, lean = 0, ankle, knee = [1, 0, 0], toe = [1, 0, 0], hand, elbow = [0, -1, 0], arm, head }) {
  const at = (v, s) => (typeof v === 'function' ? v(s) : v);
  const tdir = [Math.sin(rad(lean)), Math.cos(rad(lean)), 0], neck = add(hip, tdir, LEN.torso);
  const sides = [1, -1].map(s => {
    const h = add(hip, [0, 0, s * HIPZ]), sh = add(neck, [0, 0, s * SHZ]), an = at(ankle, s);
    const kn = ik(h, an, LEN.thigh, LEN.shin, at(knee, s));
    let el, ha;
    if (arm) { const [u, f] = at(arm, s); el = add(sh, unit(u), LEN.upper); ha = add(el, unit(f), LEN.fore); }
    else { ha = at(hand, s)(sh, neck, hip); el = ik(sh, ha, LEN.upper, LEN.fore, at(elbow, s)); }
    return { hip: h, knee: kn, ankle: an, toe: add(an, unit(at(toe, s)), LEN.foot), shoulder: sh, elbow: el, hand: ha };
  });
  return { hip, neck, head: add(neck, head ? unit(head) : tdir, 19), sides };
}
const stand = (z = 9, x = 0) => s => [x, ANKLE, s * z];
const hang = (sh) => add(sh, [1, -(LEN.upper + LEN.fore) + 0.6, 0]);
const foot = [1, -0.22, 0];

const squat = (t, hand, elbow) => body({
  hip: mix([-3, 82, 0], [-31, 42, 0], t), lean: mix(3, 27, t), ankle: stand(), knee: s => [1, 0, s * 0.25], toe: foot, hand, elbow,
});
const goblet = t => squat(t, s => (_, neck) => add(neck, [17, -11, s * 3]), s => [-0.2, -1, s * 0.5]);
const sumo = (t, hand, hip) => body({
  hip, lean: 0, ankle: s => [0, ANKLE, s * 34], knee: s => [0.5, 0, s], toe: s => [0.6, -0.25, s * 0.8], hand,
});
const split = (t, front, rear, h0, h1, rearToe) => body({
  hip: mix(h0, h1, t), lean: mix(4, 13, t), ankle: s => (s > 0 ? front : rear), knee: s => (s > 0 ? [1, 0.1, 0] : [0.6, -1, 0]),
  toe: s => (s > 0 ? foot : rearToe), hand: () => hang, elbow: [-1, 0, 0],
});

/** view: Blickwinkel in Grad (0 = Seite, 90 = von vorne); weight: Art der Hantel(n); props: Bank usw. */
export const TEMPLATES = {
  goblet: { view: 18, weight: 'goblet', pose: goblet },
  frontSquat: { view: 18, weight: 'pair-end', pose: t => squat(t, s => sh => add(sh, [13.5, 5, s * 2]), s => [1, -0.5, s * 0.2]) },
  sumoSquat: { view: 82, weight: 'goblet', pose: t => sumo(t, s => (_, neck) => add(neck, [15, -34, s * 3]), mix([0, 74, 0], [-18, 42, 0], t)) },
  sumoDeadlift: {
    view: 74, weight: 'low',
    pose: t => body({
      hip: mix([0, 74, 0], [-28, 46, 0], t), lean: mix(2, 47, t), ankle: s => [0, ANKLE, s * 30], knee: s => [0.6, 0, s],
      toe: s => [0.7, -0.25, s * 0.7], hand: s => sh => [mix(8, 6, t), sh[1] - mix(48, 49, t), s * 4], elbow: s => [0, 0, s],
    }),
  },
  bulgarian: {
    view: 12, weight: 'pair-side', props: ['bench-low'], shift: -6,
    pose: t => split(t, [30, ANKLE, 8], [-46, 42, -8], [2, 74, 0], [-6, 46, 0], [-1, -0.25, 0]),
  },
  reverseLunge: {
    view: 12, weight: 'pair-side', shift: -4,
    pose: t => split(t, [16, ANKLE, 8], [mix(16, -48, t), ANKLE + 14 * Math.sin(Math.PI * Math.min(1, t)) * 0.6 + 12 * t, -8], [14, 82, 0], [-14, 45, 0],
      mix([1, -0.22, 0], [0.28, -0.96, 0], t)),
  },
  calfRaise: {
    view: 18, weight: 'pair-side', props: ['step'],
    pose: t => {
      const a = rad(mix(168, 128, t)), an = [Math.cos(a) * LEN.foot, 8 + Math.sin(a) * LEN.foot];
      return body({ hip: [an[0] + 1, an[1] + 77.8, 0], lean: 1, ankle: s => [an[0], an[1], s * 8], toe: [-Math.cos(a), -Math.sin(a), 0], hand: () => hang, elbow: [-1, 0, 0] });
    },
  },
  hipThrust: {
    view: 8, weight: 'hip', props: ['bench-back'], shift: 4,
    pose: t => {
      const a = rad(mix(-36, 0, t)), sh = [-46, 45, 0];
      return body({
        hip: add(sh, [Math.cos(a), Math.sin(a), 0], LEN.torso), lean: mix(-54, -90, t), ankle: s => [40, ANKLE, s * 9], knee: [0.3, 1, 0], toe: foot,
        hand: s => (_, neck, hip) => add(hip, [-5, 11, s * 9]), elbow: s => [-0.3, 0.6, s], head: [-0.75, mix(0.9, 0.5, t), 0],
      });
    },
  },
  inclineCurl: {
    view: 10, weight: 'pair-end', props: ['bench-incline'], shift: 4,
    pose: t => body({ hip: [-8, 44, 0], lean: -38, ankle: s => [32, ANKLE, s * 9], knee: [0.4, 1, 0], toe: foot, arm: () => [dir(-91), dir(mix(-86, 48, t))] }),
  },
  pullover: {
    view: 8, weight: 'pair-one', props: ['bench-flat'], shift: 12,
    pose: t => body({
      hip: [16, 50, 0], lean: -90, ankle: s => [44, ANKLE, s * 10], knee: [0.3, 1, 0], toe: foot, head: [-1, 0.12, 0],
      arm: s => { const u = mix(92, 148, t); return [add(dir(u), [0, 0, -s * 0.12]), add(dir(u + mix(8, 78, t)), [0, 0, -s * 0.28])]; },
    }),
  },
  curl: { view: 18, weight: 'pair-end', pose: t => body({ hip: [0, 82, 0], ankle: stand(), toe: foot, arm: () => [dir(-91), dir(mix(-84, 52, t))] }) },
  press: {
    view: 80, weight: 'pair-side', scale: 0.84,
    pose: t => body({ hip: [0, 82, 0], ankle: stand(12), toe: s => [1, -0.2, s * 0.3], hand: s => sh => add(sh, [3, mix(8, 49, t), s * mix(17, 5, t)]), elbow: s => [0.2, -1, s] }),
  },
  lateralRaise: {
    view: 84, weight: 'pair-end',
    pose: t => body({ hip: [0, 82, 0], ankle: stand(11), toe: s => [1, -0.2, s * 0.3], arm: s => { const a = rad(mix(-84, -2, t)), b = rad(mix(-78, -8, t)); return [[0.1, Math.sin(a), s * Math.cos(a)], [0.12, Math.sin(b), s * Math.cos(b)]]; } }),
  },
  hinge: {
    view: 14, weight: 'pair-end', shift: 4,
    pose: t => body({ hip: mix([-1, 82, 0], [-27, 74, 0], t), lean: mix(2, 76, t), ankle: stand(), toe: foot, hand: s => sh => [mix(8, 11, t), sh[1] - mix(48.5, 47.5, t), s * 11], elbow: [-1, 0, 0] }),
  },
  row: {
    view: 14, weight: 'pair-side', shift: 4,
    pose: t => body({ hip: [-25, 73, 0], lean: 66, ankle: stand(), toe: foot, hand: s => sh => add(sh, mix([0, -50, 0], [-20, -17, s * 2], t)), elbow: [-0.6, 1, 0] }),
  },
  benchPress: {
    view: 22, weight: 'pair-end', props: ['bench-flat'], shift: 8,
    pose: t => body({ hip: [16, 50, 0], lean: -90, ankle: s => [44, ANKLE, s * 12], knee: [0.3, 1, 0], toe: foot, head: [-1, 0.12, 0], hand: s => sh => add(sh, mix([4, 50, -s * 2], [6, 13, s * 14], t)), elbow: s => [0.4, -1, s * 0.8] }),
  },
};

/** Vorlage nur bei eindeutiger Zuordnung – lieber keine Animation als eine falsche. */
export function templateFor(ex) {
  const m = ex.m || resolveMeta(ex), n = (ex.name || '').toLowerCase(), pat = m.pattern, is = re => re.test(n);
  if (m.load === 'bodyweight' || m.load === 'barbell' || m.tracking === 'time') return null;
  const legal = (key, needsPair) => (needsPair && /_1x$/.test(m.load) ? null : key);
  if (is(/hip thrust/)) return 'hipThrust';
  if (is(/calf raise|wadenheben/) && !is(/seated|sitzend|single|einbeinig/)) return legal('calfRaise', true);
  if (is(/sumo/)) return is(/deadlift|kreuzheben/) ? 'sumoDeadlift' : is(/squat|kniebeuge/) ? 'sumoSquat' : null;
  if (is(/bulgarian/)) return legal('bulgarian', true);
  if (is(/reverse lunge|ausfallschritt rück/)) return legal('reverseLunge', true);
  if (is(/front squat/)) return legal('frontSquat', true);
  if (is(/goblet/) && (pat === 'squat' || m.sub === 'squat')) return 'goblet';
  if (is(/pullover/) && m.primary.includes('triceps')) return 'pullover';
  if (m.primary.includes('biceps') && is(/curl/) && !is(/concentration|preacher|spider|hammer|reverse|cross/)) return legal(is(/incline/) ? 'inclineCurl' : 'curl', true);
  if (m.unilateral || is(/single|einarmig|one[- ]arm|alternat/)) return null;
  if (is(/overhead press|shoulder press|schulterdrücken/) && !is(/seated|sitzend|z-press/)) return legal('press', true);
  if (is(/lateral raise|seitheben/) && !is(/lying|seated|incline/)) return legal('lateralRaise', true);
  if (is(/romanian deadlift|\brdl\b/)) return legal('hinge', true);
  if (is(/bent[- ]over row/)) return legal('row', true);
  if (is(/bench press|bankdrücken/) && !is(/incline|decline|close|floor|hammer/)) return legal('benchPress', true);
  return null;
}

const N = 20; // Stützstellen pro Schleife; dazwischen interpoliert der Browser linear
const f = v => String(Math.round(v * 10) / 10);

function project(tpl) {
  const c = Math.cos(rad(tpl.view)), s = Math.sin(rad(tpl.view)), dx = tpl.shift || 0, k = tpl.scale || 1;
  return ([x, y, z]) => [100 + dx + (x * c + z * s) * k, 178 - (y + (x * s - z * c) * 0.12) * k];
}
function shapes(tpl, t) {
  const p = tpl.pose(t), P = project(tpl), pts = (...a) => a.map(q => P(q).map(f).join(',')).join(' ');
  const [near, far] = p.sides, out = {};
  for (const [k, q] of [['far', far], ['near', near]]) {
    out[`${k}Leg`] = pts(q.hip, q.knee, q.ankle, q.toe);
    out[`${k}Arm`] = pts(q.shoulder, q.elbow, q.hand);
  }
  out.torso = pts(p.hip, p.neck);
  out.shoulders = pts(near.shoulder, far.shoulder); out.hips = pts(near.hip, far.hip);
  out.head = P(p.head).map(f);
  const mid = mix(near.hand, far.hand, 0.5);
  out.weights = tpl.weight === 'goblet' ? [P(add(mid, [0, -4, 0]))] : tpl.weight === 'low' ? [P(add(mid, [0, -11, 0]))]
    : tpl.weight === 'hip' ? [P(add(p.hip, [0, 15, 0]))] : tpl.weight === 'pair-one' ? [P(mid)] : [P(far.hand), P(near.hand)];
  out.weights = out.weights.map(w => w.map(f));
  return out;
}
const PROP = {
  'bench-flat': '<path d="M36 137h92M52 140v38M112 140v38"/>',
  'bench-back': '<path d="M24 141h40M32 144v34M58 144v34"/>',
  'bench-low': '<path d="M22 141h38M30 144v34M54 144v34"/>',
  'bench-incline': '<path d="M52 96l36 46h26M96 145v33M66 118v60"/>',
  step: '<path d="M96 172h34" stroke-width="9"/>',
};
function weightShape(kind, load) {
  if (/^kettlebell/.test(load)) return '<circle r="9.5" cy="4"/><path d="M-6 -3c-2-9 14-9 12 0" fill="none" stroke="var(--mode, currentColor)" stroke-width="3"/>';
  if (kind === 'goblet' || kind === 'low') return '<path d="M-8 -12h16v7h-5v9h5v7h-16v-7h5v-9h-5z"/>';
  if (kind === 'pair-side') return '<path d="M-14 -6h7v4h14v-4h7v12h-7v-4h-14v4h-7z"/>';
  return '<path d="M-7.500 -4.300L0 -8.700l7.500 4.400v8.600L0 8.700l-7.500 -4.400z"/>';
}

/** SVG-Zeichenkette oder null, wenn es für die Übung keine sichere Vorlage gibt. */
export function figure(ex) {
  const key = templateFor(ex);
  if (!key) return null;
  const tpl = TEMPLATES[key], load = (ex.m || resolveMeta(ex)).load;
  const frames = Array.from({ length: N + 1 }, (_, i) => shapes(tpl, (1 - Math.cos((2 * Math.PI * i) / N)) / 2));
  const anim = (attr, get) => `<animate attributeName="${attr}" dur="3.2s" repeatCount="indefinite" values="${frames.map(get).join(';')}"/>`;
  const draw = (live, fr) => {
    const line = (k, w, o = 1) => `<polyline points="${fr[k]}" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ''}>${live ? anim('points', x => x[k]) : ''}</polyline>`;
    const weights = fr.weights.map((w, i) => `<g transform="translate(${w})"${fr.weights.length > 1 && !i ? ' opacity=".5"' : ''} fill="var(--mode, currentColor)" stroke="none">${live
      ? `<animateTransform attributeName="transform" type="translate" dur="3.2s" repeatCount="indefinite" values="${frames.map(x => x.weights[i]).join(';')}"/>` : ''}${weightShape(tpl.weight, load)}</g>`);
    const pair = weights.length > 1, front = tpl.view > 45;
    return line('farLeg', 8, front ? 1 : 0.4) + line('farArm', 7, front ? 1 : 0.4) + (pair ? weights[0].replace(' opacity=".5"', front ? '' : ' opacity=".5"') : '')
      + line('hips', 8) + line('shoulders', 8) + line('torso', 14)
      + `<circle cx="${fr.head[0]}" cy="${fr.head[1]}" r="10" fill="currentColor" stroke="none">${live ? anim('cx', x => x.head[0]) + anim('cy', x => x.head[1]) : ''}</circle>`
      + line('nearLeg', 8) + (tpl.weight === 'hip' ? line('nearArm', 7) + weights[0] : pair ? line('nearArm', 7) + weights[1] : weights[0] + line('nearArm', 7));
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" class="figure" role="img" aria-label="Schematische Bewegung" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">`
    + '<style>.figure .still{display:none}@media (prefers-reduced-motion:reduce){.figure .live{display:none}.figure .still{display:inline}}</style>'
    + `<g opacity=".3" stroke-width="5">${(tpl.props || []).map(p => PROP[p]).join('')}<path d="M16 183h168" stroke-width="2"/></g>`
    + `<g class="live">${draw(true, frames[0])}</g><g class="still"><g opacity=".25">${draw(false, frames[0])}</g>${draw(false, frames[N / 2])}</g></svg>`;
}
