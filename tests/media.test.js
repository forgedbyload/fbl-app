import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { convert, isBlocking, matchName, slug, thinFrames } from '../tools/media.mjs';

async function gif(w, h, delays) {
  const n = delays.length, raw = Buffer.alloc(w * h * n * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = (Math.imul(i + 7, 2654435761) >>> 24);
  return sharp(raw, { raw: { width: w, height: h * n, channels: 3, pageHeight: h } }).gif({ delay: delays, loop: 0 }).toBuffer();
}

test('Bildrate wird begrenzt, Gesamtdauer bleibt', () => {
  const t = thinFrames(Array(30).fill(40));
  assert.equal(t.delays.reduce((a, b) => a + b), 1200);
  assert.ok(t.keep.length <= 15);
  assert.deepEqual(thinFrames([100, 100]).keep, [0, 1]);
});

test('GIF → WebP: Rahmen quadratisch, ohne Beschnitt, Dauer erhalten', async () => {
  const r = await convert(await gif(480, 270, Array(12).fill(50)), { effort: 0 });
  assert.equal(r.width, 360); assert.equal(r.height, 360);
  assert.ok(r.frames > 1);
  assert.deepEqual(r.problems.filter(isBlocking), []);
  const { data, info } = await sharp(r.data).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.ok(data[(10 * info.width + 180) * 3] > 245, 'Rand oben ist weiss');
  assert.ok(await sharp(r.data, { animated: true }).metadata().then(m => m.delay.reduce((a, b) => a + b)) === 600);
});

test('Kleine Vorlagen werden nicht hochskaliert', async () => {
  const r = await convert(await gif(180, 180, [100, 100, 100]));
  assert.equal(r.width, 180);
});

test('Namen: Slug und Zuordnung', () => {
  assert.equal(slug('Übung: 90/90 Hip Hover'), 'uebung-90-90-hip-hover');
  const ex = [{ name: 'DB Front Squat' }, { name: 'Dumbbell Goblet Squat' }, { name: 'DB Bench Press' }];
  const m = matchName('dumbbell-front-squats', ex);
  assert.equal(m.ex.name, 'DB Front Squat'); assert.equal(m.score, 1);
  assert.ok(matchName('cable-crossover', ex).score < 0.8);
});
