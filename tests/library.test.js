import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { buildLibrary, outdated } from '../tools/library/build.mjs';
import * as L from '../src/core/library.js';
import { resolveMeta, GROUPS, LOADS, TRACKING } from '../src/engine/taxonomy.js';

const b = buildLibrary();
let loads = 0;
const fromDisk = url => { loads++; return Promise.resolve(JSON.parse(fs.readFileSync(url, 'utf8'))); };
L.setLoader(fromDisk);
const lib = await L.loadLibrary();

// Namen der bestehenden Übungen (nur Namen, keine Trainingsdaten) → erwartete ID
const KNOWN = {
  'DB Incline Bench Press': 'dumbbell-incline-bench-press', 'DB Single-Arm Row': 'dumbbell-single-arm-row', 'DB Double Overhead Press': 'dumbbell-overhead-press', 'DB Shrug': 'dumbbell-shrug',
  'DB Incline Bicep Curl': 'dumbbell-incline-biceps-curl', 'KB Side Swing': 'kettlebell-side-swing', 'Dumbbell Pallof Press': 'dumbbell-pallof-press', 'DB Lateral Raise': 'dumbbell-lateral-raise',
  'DB Single Overhead Press': 'dumbbell-single-arm-overhead-press', 'Kettlebell Sumo Deadlift': 'kettlebell-sumo-deadlift', 'Thread the Needle': 'thread-the-needle', 'Prone Swimmer': 'prone-swimmer',
  'Oblique Twist': 'oblique-twist', 'Dumbbell Sumo Squat': 'dumbbell-sumo-squat', '90/90 Hip Hover': '90-90-hip-hover', 'Kettlebell Single-Leg Deadlift': 'kettlebell-single-leg-romanian-deadlift',
  'Kettlebell Turkish Get-Up': 'kettlebell-turkish-get-up', '90/90 Hip Switch': '90-90-hip-switch', 'Kettlebell Swing': 'kettlebell-swing', 'Diamond Push Up': 'diamond-push-up',
  'Kettlebell Goblet Squat': 'kettlebell-goblet-squat', 'Side Plank Clamshell Hip Raise': 'side-plank-clamshell-hip-raise', 'DB Single Arm Skullcrusher': 'dumbbell-single-arm-skull-crusher', 'Dumbbell Romanian Deadlift': 'dumbbell-romanian-deadlift',
  'DB Concentration Curl': 'dumbbell-concentration-curl', 'DB Side Floor Fly': 'dumbbell-single-arm-floor-fly', 'Lying Back Extension': 'lying-back-extension', 'Kettlebell Around the World': 'around-the-world',
  'Half-Kneeling Lateral Lunge': 'half-kneeling-lateral-lunge', 'Seated DB External Rotation': 'dumbbell-seated-external-rotation', 'DB Bent-Over Row': 'dumbbell-bent-over-row', 'Goblet Squat': 'kettlebell-goblet-squat',
  'DB Triceps Pullover': 'dumbbell-triceps-pullover', 'DB Kneeling Chest Fly': 'dumbbell-kneeling-chest-fly', 'Dumbbell Renegade Row': 'dumbbell-renegade-row', 'Lying Prone Y Raise': 'prone-y-raise',
  'Shin Box Get-Up': 'shin-box-get-up', 'Dumbbell Thruster': 'dumbbell-thruster', 'Dumbbell Side Bend': 'dumbbell-side-bend', 'Dumbbell Reverse Lunge': 'dumbbell-reverse-lunge',
  'Kettlebell Romanian Deadlift': 'kettlebell-romanian-deadlift', 'DB Overhead Press': 'dumbbell-overhead-press', 'DB Close Grip Tricep Press': 'dumbbell-close-grip-bench-press', 'Dumbbell Goblet Squat': 'dumbbell-goblet-squat',
  'DB Lat Pullover': 'dumbbell-pullover', 'DB Single Side Overhead Press': 'dumbbell-single-arm-overhead-triceps-extension', 'DB Bicep Curl': 'dumbbell-biceps-curl', 'Kettlebell Halo': 'kettlebell-halo',
  'Cat-Cow': 'cat-cow', 'DB Tricep Kickback': 'dumbbell-triceps-kickback', 'ATG Split Squat': 'atg-split-squat', 'Dumbbell Bulgarian Split Squat': 'dumbbell-bulgarian-split-squat',
  'Reverse Crunch': 'reverse-crunch', 'Dumbbell Calf Raise': 'dumbbell-standing-calf-raise', 'Kettlebell Windmill': 'kettlebell-windmill', 'DB Reverse Fly': 'dumbbell-reverse-fly',
  'DB Flat Hammer Press': 'dumbbell-neutral-grip-bench-press', 'DB Floor Press': 'dumbbell-floor-press', 'DB Front Raise': 'dumbbell-front-raise', 'DB Front Squat': 'dumbbell-front-squat',
  'DB Bench Press': 'dumbbell-bench-press', 'DB Tricep Overhead Extension': 'dumbbell-overhead-triceps-extension', 'Dumbbell Dead Bug': 'dumbbell-dead-bug', 'Jefferson Curl': 'jefferson-curl',
  'DB Z-Press': 'dumbbell-z-press', 'Dumbbell Hip Thrust': 'dumbbell-hip-thrust', 'Dumbbell Russian Twist': 'dumbbell-russian-twist', 'Elephant Walks': 'elephant-walk',
  'Kettlebell Overhead Press': 'kettlebell-single-arm-overhead-press', 'DB Standing Outward Extension': 'dumbbell-standing-outward-extension', 'Prone Broomstick T-Spine Drill': 'prone-broomstick-t-spine-drill', 'Kettlebell Bicep Curl': 'kettlebell-biceps-curl',
  'Dumbbell Clean and Press': 'dumbbell-clean-and-press', 'DB Face Pull': 'dumbbell-face-pull', 'Couch Stretch': 'couch-stretch', 'DB Hammer Curl': 'dumbbell-hammer-curl', 'Cossack Squat': 'cossack-squat', 'DB Arnold Press': 'arnold-press',
};
const top = (q, n = 1, o) => L.searchLibrary(q, { limit: n, ...o }).map(e => e.id);

test('Generator meldet keine Widersprüche und die Dateien sind aktuell', () => {
  assert.deepEqual(b.errors, []);
  assert.deepEqual(outdated(b), [], 'node tools/library/build.mjs ausführen');
  assert.deepEqual(JSON.parse(fs.readFileSync('tools/library/ids.json', 'utf8')), b.ids);
});
test('Umfang und Grösse', () => {
  assert.ok(lib.list.length >= 800 && lib.list.length <= 1500);
  assert.ok(zlib.gzipSync(fs.readFileSync('assets/library/index.json')).length < 120 * 1024);
});
test('IDs und Namen sind eindeutig, Geräte passen zum Eintrag', () => {
  const uniq = f => assert.equal(new Set(lib.list.map(f)).size, lib.list.length);
  uniq(e => e.id); uniq(e => L.normalize(e.name)); uniq(e => L.normalize(e.en));
  for (const e of lib.list) {
    assert.match(e.id, /^[a-z0-9-]+$/);
    if (/^dumbbell|^kettlebell/.test(e.load)) assert.ok(e.needs.includes(e.load.split('_')[0]), e.id);
    if (e.tracking === 'weight') assert.ok(e.needs.length, `${e.id}: Gewicht ohne Gerät`);
    if (/(^| )(single|one)-(arm|leg)/i.test(e.en) && !/bottoms/i.test(e.en)) assert.ok(e.unilateral, `${e.id}: nicht als einseitig markiert`);
  }
});
test('alle bestehenden Übungen sind zugeordnet', () => {
  assert.equal(Object.keys(KNOWN).length, 78);
  for (const [n, id] of Object.entries(KNOWN)) assert.equal(L.matchExercise(n)?.id, id, n);
  assert.equal(L.matchExercise('Gibt es nicht'), null);
});
test('Suche: Deutsch, Englisch, Abkürzungen, Tippfehler, Filter', () => {
  assert.deepEqual(top('Bankdrücken', 2).sort(), ['barbell-bench-press', 'dumbbell-bench-press']);
  assert.equal(top('bankdruecken kurzhantel')[0], 'dumbbell-bench-press');
  assert.equal(top('kurzhantelbankdrücken')[0], 'dumbbell-bench-press');
  assert.equal(top('db bench press')[0], 'dumbbell-bench-press');
  assert.equal(top('klimmzg')[0], 'pull-up');
  assert.ok(top('rdl', 3).every(id => id.endsWith('romanian-deadlift')));
  assert.ok(top('deadlift', 3).every(id => /^(barbell|kettlebell|trap-bar|dumbbell)-deadlift$/.test(id)));
  assert.ok(top('seithben', 2).every(id => id.endsWith('lateral-raise')));
  assert.deepEqual(top('qqqxyz'), []);
  const f = L.searchLibrary('', { group: 'chest', needs: ['dumbbell', 'bench'], pattern: 'horizontal_push', limit: 99 });
  assert.ok(f.length > 10 && f.every(e => e.primary.includes('chest') && e.pattern === 'horizontal_push' && e.needs.every(n => ['dumbbell', 'bench'].includes(n))));
});
test('die Suche funktioniert auch mit der eigenen Liste', () => {
  const own = L.makeIndex([{ id: 1, name: 'DB Bench Press' }, { id: 2, name: 'Mein Rudern', primary: ['back'] }]);
  assert.equal(L.search(own, 'dumbbell bensh')[0].id, 1);
  assert.deepEqual(L.search(own, '', { group: 'back' }).map(e => e.id), [2]);
});
test('jeder Eintrag wird zu einer gültigen Übung', () => {
  for (const e of lib.list) {
    const x = L.toExercise(e, { id: 'x' }), m = resolveMeta(x);
    assert.equal(x.meta.library_id, e.id);
    assert.ok(m.load in LOADS && m.tracking in TRACKING && x.dup_modes.length, e.id);
    if (e.primary.length) assert.deepEqual(m.primary, e.primary, e.id);
    assert.ok([...m.primary, ...m.secondary].every(g => g in GROUPS), e.id);
    assert.equal(m.mobility, e.mobility, e.id);
    assert.equal(m.unilateral, e.unilateral, e.id);
  }
});
test('Ersatzübungen teilen eine Muskelgruppe und achten auf die Ausrüstung', () => {
  const s = L.substitutesOf('dumbbell-bench-press', { needs: ['dumbbell', 'bench'] });
  assert.ok(s.length >= 5 && s.every(e => e.primary.includes('chest') && e.needs.every(n => ['dumbbell', 'bench'].includes(n))));
  const none = lib.list.filter(e => !L.substitutesOf(e.id).length).length;
  assert.ok(none / lib.list.length < 0.02, `${none} ohne Ersatz`);
});
test('Details sind für jede Übung vorhanden und werden je Teil nur einmal geladen', async () => {
  const before = loads;
  for (const e of lib.list) { const d = await L.details(e.id); assert.ok(d.instructions.length >= 3 && d.source && d.license, e.id); }
  assert.equal(loads - before, new Set(lib.list.map(e => e.regions[0])).size);
  assert.equal(await L.details('gibt-es-nicht'), null);
});
test('nach einem Ladefehler ist ein neuer Versuch möglich', async () => {
  let n = 0;
  L.setLoader(u => (n++ ? fromDisk(u) : Promise.reject(new Error('offline'))));
  await assert.rejects(L.loadLibrary(), /offline/);
  const [a, c] = await Promise.all([L.loadLibrary(), L.loadLibrary()]);
  assert.equal(a, c); assert.equal(n, 2);
});

test('zusammengeschriebene Namen und Mehrzahl finden dieselben Übungen', () => {
  assert.match(L.searchLibrary('benchpress')[0].en, /Bench Press/);
  assert.ok(L.searchLibrary('Liegestütze').length > 10);
});
