import test from 'node:test';
import assert from 'node:assert/strict';
import { LEN, TEMPLATES, figure, templateFor } from '../src/ui/figure.js';

const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const angle = (a, b, c) => {
  const u = a.map((v, i) => v - b[i]), w = c.map((v, i) => v - b[i]);
  return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(...u) * Math.hypot(...w))))) * 180 / Math.PI;
};
const T = Array.from({ length: 41 }, (_, i) => i / 40);

for (const [name, tpl] of Object.entries(TEMPLATES)) {
  test(`${name}: Gliedlängen konstant, Gelenke im anatomischen Bereich`, () => {
    for (const t of T) {
      const p = tpl.pose(t), at = `t=${t}`;
      assert.ok(Math.abs(d(p.hip, p.neck) - LEN.torso) < 0.01, at);
      for (const s of p.sides) {
        for (const [a, b, l] of [['hip', 'knee', LEN.thigh], ['knee', 'ankle', LEN.shin], ['shoulder', 'elbow', LEN.upper], ['elbow', 'hand', LEN.fore], ['ankle', 'toe', LEN.foot]]) {
          assert.ok(Math.abs(d(s[a], s[b]) - l) < 0.05, `${at} ${a}–${b}: ${d(s[a], s[b])} statt ${l}`);
        }
        const knee = angle(s.hip, s.knee, s.ankle), elbow = angle(s.shoulder, s.elbow, s.hand), foot = angle(s.knee, s.ankle, s.toe);
        assert.ok(knee >= 35, `${at} Knie ${knee}`);
        assert.ok(elbow >= 28, `${at} Ellbogen ${elbow}`);
        assert.ok(foot >= 50 && foot <= 175, `${at} Sprunggelenk ${foot}`);
        assert.ok(Math.min(s.knee[1], s.ankle[1], s.toe[1], s.hand[1]) > -1, `${at} unter dem Boden`);
      }
    }
  });
}

test('Füsse bleiben stehen (ausser bewegtes Bein und Wadenheben)', () => {
  for (const [name, tpl] of Object.entries(TEMPLATES)) {
    const a = tpl.pose(0).sides, b = tpl.pose(1).sides;
    if (name !== 'calfRaise') assert.ok(d(a[0].ankle, b[0].ankle) < 0.01, name);
    else assert.ok(d(a[0].toe, b[0].toe) < 0.01, 'Zehen bleiben auf der Stufe');
    if (name !== 'calfRaise' && name !== 'reverseLunge') assert.ok(d(a[1].ankle, b[1].ankle) < 0.01, name);
  }
});

test('Zuordnung: alle Übungen ohne Medien abgedeckt, Unklares bleibt leer', () => {
  const ex = (name, extra = {}) => ({ name, movement_patterns: [], muscle_groups_anatomical: [], ...extra });
  const want = {
    'DB Front Squat': 'frontSquat', 'DB Incline Bicep Curl': 'inclineCurl', 'DB Triceps Pullover': 'pullover',
    'Dumbbell Bulgarian Split Squat': 'bulgarian', 'Dumbbell Calf Raise': 'calfRaise', 'Dumbbell Goblet Squat': 'goblet',
    'Dumbbell Hip Thrust': 'hipThrust', 'Dumbbell Reverse Lunge': 'reverseLunge', 'Dumbbell Sumo Squat': 'sumoSquat',
    'Kettlebell Goblet Squat': 'goblet', 'Kettlebell Sumo Deadlift': 'sumoDeadlift',
  };
  for (const [n, k] of Object.entries(want)) assert.equal(templateFor(ex(n)), k, n);
  for (const n of ['Cat-Cow', 'Kettlebell Swing', 'DB Lat Pullover', 'DB Floor Press', 'DB Z-Press', 'DB Concentration Curl', 'Kettlebell Single-Leg Deadlift', 'DB Incline Bench Press', 'Irgendwas']) {
    assert.equal(figure(ex(n)), null, n);
  }
});

test('SVG: gültige Zahlen, im Bild, reduzierte Bewegung berücksichtigt', () => {
  for (const n of ['DB Overhead Press', 'Dumbbell Hip Thrust', 'DB Triceps Pullover', 'Dumbbell Bulgarian Split Squat', 'DB Lateral Raise', 'DB Front Squat']) {
    const svg = figure({ name: n, movement_patterns: [], muscle_groups_anatomical: [] });
    assert.ok(!/NaN|undefined|Infinity/.test(svg), n);
    assert.match(svg, /prefers-reduced-motion/);
    for (const m of svg.matchAll(/(?:points|values)="([^"]+)"/g)) for (const v of m[1].split(/[ ,;]+/)) assert.ok(+v >= 0 && +v <= 200, `${n}: ${v}`);
    assert.ok(svg.length < 15000);
  }
});
