// Bewegungsmuster als Funktionen von k (0 = Startposition, 1 = Endposition). Übungen sind Muster plus wenige Zahlen.
import { V, L } from './skeleton.js';
const mix = (a, b, k) => a + (b - a) * k, S = V.slerp, M = V.lerp;
const FLOOR = .075, BENCH = .45;
const stand = (w = .13, z = 0, out = .22) => ({ ankle: [w, FLOOR, z], knee: [out * .8, 0, 1], toe: [out, -.18, 1] });
const hang = { x: [1, 0, 0], z: [0, 0, 1] };

// ── Muster ──
const supinePress = ({ grip = 'x', angle = 0 } = {}) => k => ({ // k 0 = oben
  pelvis: [0, BENCH + .115, 0], pitch: -90 + angle, look: -88 + angle, curve: -6,
  legs: { ankle: [.25, FLOOR, .4], knee: [.25, 1, .55], toe: [.2, -.18, 1] },
  arms: { upper: S([-.02, 1, .04], [.86, -.2, .5], k), fore: S([-.12, 1, .02], [-.06, 1, -.02], k) }, db: grip,
});
const hingeRow = () => k => ({ // k 0 = hängend
  pelvis: [0, .84, -.27], pitch: 66, look: 40, curve: 4, protract: mix(.02, -.03, k), legs: stand(.12, 0, .12),
  arms: { upper: S([.12, -1, .08], [.42, .1, -1], k), fore: S([.06, -1, .04], [-.04, -1, .12], k) }, db: 'z',
});
const overheadPress = () => k => ({ // k 0 = auf Schulterhöhe
  pelvis: [0, .945, 0], pitch: 1, look: 0, shrug: mix(0, .035, k), legs: stand(.13, -.01),
  arms: { upper: S([.8, -.52, .3], [.2, 1, .04], k), fore: S([.02, 1, .02], [-.16, 1, 0], k) }, db: 'x',
});
const raise = () => k => ({
  pelvis: [0, .945, 0], pitch: 4, look: 1, legs: stand(.13, -.01), shrug: mix(0, .012, k),
  arms: { upper: S([.2, -1, .06], [1, -.06, .24], k), fore: S([.1, -1, .24], [.93, -.05, .42], k) }, db: 'z',
});
const curl = () => k => ({
  pelvis: [0, .945, 0], pitch: 1, look: 0, legs: stand(.13, -.01),
  arms: { upper: S([.07, -1, -.02], [.07, -1, .14], k), fore: S([.12, -1, .16], [.0, .84, .5], k) }, db: 'x',
});
const squat = ({ width = .17, depth = 1 } = {}) => k => {
  const pelvis = [0, mix(.94, .45, k * depth), mix(-.0, -.2, k * depth)], pitch = mix(3, 27, k * depth), r = pitch * Math.PI / 180;
  const up = [0, Math.cos(r), Math.sin(r)], f = [0, -Math.sin(r), Math.cos(r)], c = V.add(pelvis, V.add(V.mul(up, .39), V.mul(f, .225)));
  return { pelvis, pitch, look: mix(0, 6, k), curve: 0, legs: { ankle: [width, FLOOR, 0], knee: [.52, 0, 1], toe: [.42, -.18, 1] },
    arms: { grip: V.add(c, [.045, 0, 0]), elbow: [.55, -1, -.1] }, goblet: { c: V.add(c, V.mul(up, -.075)), axis: up } };
};
const hinge = () => k => { // RDL: Hüfte zurück, Hanteln nah am Bein, Arme gestreckt
  const pelvis = [0, mix(.943, .855, k), mix(0, -.29, k)], pitch = mix(1, 72, k), a = pitch * Math.PI / 180, z = mix(.1, .13, k);
  const dz = pelvis[2] + L.trunk * Math.sin(a) - z, y = pelvis[1] + L.trunk * Math.cos(a) - Math.sqrt(.662 ** 2 - dz * dz);
  return { pelvis, pitch, look: mix(0, 48, k), curve: 0, legs: stand(.11, 0, .1), arms: { grip: [.2, y, z], elbow: [.6, 0, -1] }, db: 'x' };
};
const splitSquat = () => k => ({
  pelvis: [0, mix(.9, .575, k), mix(.0, -.06, k)], pitch: mix(6, 19, k), look: mix(0, 6, k),
  legs: { ankle: { l: [.1, FLOOR, .26], r: [.1, BENCH + .06, -.52] }, knee: { l: [.08, 0, 1], r: [.05, -1, .55] }, toe: { l: [.06, -.18, 1], r: [0, -.28, -1] } },
  arms: { upper: [.13, -1, .02], fore: [.03, -1, .08] }, db: 'z',
});
const pullUp = () => k => ({
  pelvis: [0, mix(1.03, 1.485, k), mix(-.02, -.2, k)], pitch: mix(0, -6, k), look: mix(-4, -8, k), shrug: mix(.05, -.01, k), curve: mix(0, -5, k),
  legs: { thigh: [.02, -1, mix(.1, .16, k)], shank: [0, -1, mix(-.42, -.55, k)], toe: [0, -.75, .1] },
  arms: { grip: [.31, 2.2, .02], elbow: [.8, -.6, .5] },
});
const deadBug = () => k => { // k -1 … 1: abwechselnd gegengleich
  const a = Math.max(0, k), b = Math.max(0, -k), arm = q => S([.02, 1, 0], [.06, .1, -1], q), th = q => S([.0, 1, .03], [0, .2, 1], q), sh = q => S([0, 0, 1], [0, .13, 1], q);
  return { pelvis: [0, .125, 0], pitch: -90, look: -86, curve: 0, legs: { thigh: { l: th(a), r: th(b) }, shank: { l: sh(a), r: sh(b) }, toe: [0, .8, .6] },
    arms: { upper: { l: arm(b), r: arm(a) }, fore: { l: arm(b), r: arm(a) } } };
};

// ── Übungen ── cam: 'front' oder 'side'; rep: Sekunden [Hinweg, Halt, Rückweg, Halt]
export const EXERCISES = {
  'db-bench-press': { name: 'DB Bench Press', pose: supinePress(), rep: [1.3, .15, .9, .25], cam: 'side', bench: { z: [-.78, .16] }, view: [0, .66, -.12, 1.9], stand: false },
  'db-bent-over-row': { name: 'DB Bent-Over Row', pose: hingeRow(), rep: [.9, .2, 1.2, .2], cam: 'side', view: [0, .7, .03, 1.8] },
  'db-overhead-press': { name: 'DB Overhead Press', pose: overheadPress(), rep: [1, .15, 1.2, .2], cam: 'front', view: [0, 1.02, 0, 2.5] },
  'db-lateral-raise': { name: 'DB Lateral Raise', pose: raise(), rep: [1, .2, 1.3, .2], cam: 'front', view: [0, .86, 0, 2.08] },
  'db-bicep-curl': { name: 'DB Bicep Curl', pose: curl(), rep: [1, .2, 1.3, .2], cam: 'front', view: [0, .86, 0, 2.08] },
  'goblet-squat': { name: 'Goblet Squat', pose: squat(), rep: [1.4, .15, 1, .25], cam: 'front', view: [0, .86, 0, 2.08] },
  'db-romanian-deadlift': { name: 'DB Romanian Deadlift', pose: hinge(), rep: [1.5, .15, 1.1, .2], cam: 'side', view: [0, .86, 0, 2.08] },
  'bulgarian-split-squat': { name: 'Bulgarian Split Squat', pose: splitSquat(), rep: [1.4, .15, 1, .25], cam: 'side', bench: { z: [-.86, -.44], w: .26 }, view: [0, .84, -.12, 2.08] },
  'pull-up': { name: 'Pull-Up', pose: pullUp(), rep: [1.1, .2, 1.4, .2], cam: 'front', bar: 2.2, view: [0, 1.17, 0, 2.8], stand: false },
  'dead-bug': { name: 'Dead Bug', pose: deadBug(), alternate: true, rep: [1.2, .2, 1.1, .1], cam: 'side', view: [0, .45, -.08, 2.4], stand: false },
};
const ease = t => t * t * (3 - 2 * t);
/** Phase k zum Zeitpunkt t (Sekunden) innerhalb der Schleife. */
export function phase(ex, t) {
  const [a, b, c, d] = ex.rep, T = a + b + c + d; const f = t => (t < a ? ease(t / a) : t < a + b ? 1 : t < a + b + c ? 1 - ease((t - a - b) / c) : 0);
  if (!ex.alternate) return f(t % T); t %= 2 * T; return t < T ? f(t) : -f(t - T);
}
export const duration = ex => ex.rep.reduce((a, b) => a + b) * (ex.alternate ? 2 : 1);
/** Hanteln aus der Haltung ableiten. */
export function weights(pose, J) {
  if (pose.goblet) return [{ c: pose.goblet.c, axis: pose.goblet.axis }];
  if (!pose.db) return [];
  return ['L', 'R'].map(k => { const fore = V.norm(V.sub(J['grip' + k], J['elbow' + k])); let a = hang[pose.db]; a = V.norm(V.sub(a, V.mul(fore, V.dot(a, fore)))); return { c: J['grip' + k], axis: a }; }); // Griffachse immer quer zum Unterarm
}
