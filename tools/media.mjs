// Medien-Pipeline: GIF/Bild → einheitliches animiertes WebP.
//   node tools/media.mjs [--from <backup-ordner>] [--import <ordner>] [--out media-out] [--report] [--upload] [--license "…"] [--source "…"]
// Ohne --upload wird nichts an die Datenbank geschickt.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

export const LIMITS = { size: 360, minSize: 100, fps: 12, quality: 62, maxBytes: 1_500_000, durationTolerance: 0.02 };

export const slug = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Welche Frames bleiben (Bildrate begrenzen) und wie lange sie stehen; Gesamtdauer bleibt gleich. */
export function thinFrames(delays, fps = LIMITS.fps) {
  const min = 1000 / fps - 1, keep = [], out = [];
  for (let i = 0; i < delays.length; i++) {
    if (!keep.length || out.at(-1) >= min) { keep.push(i); out.push(delays[i]); } else out[out.length - 1] += delays[i];
  }
  return { keep, delays: out };
}

export async function convert(input, opt = {}) {
  const o = { ...LIMITS, ...opt };
  const meta = await sharp(input, { animated: true }).metadata();
  const pages = meta.pages || 1, w = meta.width, h = meta.pageHeight || meta.height;
  // Browser spielen Verzögerungen ≤ 10 ms als 100 ms ab – gleiche Regel, damit das Tempo stimmt.
  const delays = Array.from({ length: pages }, (_, i) => { const d = meta.delay?.[i] ?? 100; return d <= 10 ? 100 : d; });
  const thin = thinFrames(delays, o.fps);
  const side = Math.min(o.size, Math.max(w, h));
  const white = { r: 255, g: 255, b: 255 };
  const { data, info } = await sharp(input, { animated: pages > 1 }).flatten({ background: white })
    .resize(side, side, { fit: 'contain', background: white, withoutEnlargement: false })
    .toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const frame = side * side * info.channels;
  const buf = Buffer.concat(thin.keep.map(i => data.subarray(i * frame, (i + 1) * frame)));
  const n = thin.keep.length;
  const out = await sharp(buf, { raw: { width: side, height: side * n, channels: info.channels, ...(n > 1 ? { pageHeight: side } : {}) } })
    .webp({ quality: o.quality, effort: 6, ...(n > 1 ? { delay: thin.delays, loop: 0 } : {}) }).toBuffer();
  const result = {
    data: out, mime: 'image/webp', bytes: out.length, width: side, height: side, frames: n,
    sha256: createHash('sha256').update(out).digest('hex'),
    before: { bytes: input.length, width: w, height: h, frames: pages, duration: delays.reduce((a, b) => a + b, 0) },
  };
  result.problems = await validate(result, o);
  return result;
}

export async function validate(r, o = LIMITS) {
  const m = await sharp(r.data, { animated: true }).metadata();
  const p = [];
  const frames = m.pages || 1, dur = (m.delay || []).reduce((a, b) => a + b, 0);
  if (m.width > o.size || (m.pageHeight || m.height) > o.size) p.push('zu gross');
  if (m.width < o.minSize) p.push('Auflösung sehr klein');
  if (r.before.frames > 1) {
    if (frames < 2) p.push('Animation verloren');
    // Der Encoder darf identische Nachbarbilder zusammenfassen – massgeblich ist die Dauer.
    if (Math.abs(dur - r.before.duration) > r.before.duration * o.durationTolerance) p.push(`Dauer ${r.before.duration} → ${dur} ms`);
  }
  if (r.bytes >= r.before.bytes) p.push('nicht kleiner als Original');
  if (r.bytes > o.maxBytes) p.push('über Grössenlimit');
  r.frames = frames;
  return p;
}
/** Harte Fehler verhindern den Upload; der Rest sind Hinweise. */
export const isBlocking = p => /Animation verloren|Dauer|zu gross|Grössenlimit/.test(p);

const ALIAS = { db: 'dumbbell', kb: 'kettlebell', bb: 'barbell', rdl: 'romanian deadlift', ohp: 'overhead press' };
const tokens = s => slug(s).split('-').flatMap(t => (ALIAS[t] || t).split(' ')).map(t => t.replace(/s$/, '')).filter(Boolean);
/** Namensabgleich Datei ↔ Übung; score 1 = identisch. */
export function matchName(name, exercises) {
  const a = new Set(tokens(name));
  return exercises.map(ex => {
    const b = new Set(tokens(ex.name)), inter = [...a].filter(t => b.has(t)).length;
    return { ex, score: (2 * inter) / (a.size + b.size || 1) };
  }).sort((x, y) => y.score - x.score)[0] || null;
}

async function main() {
  const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
  const has = k => process.argv.includes(k);
  const root = fileURLToPath(new URL('..', import.meta.url));
  const out = path.resolve(arg('--out') || path.join(root, 'media-out'));
  const from = arg('--from'), imp = arg('--import') || (!from ? path.join(root, 'media-import') : null);
  mkdirSync(out, { recursive: true });
  let api = null, exercises;
  if (has('--upload') || !from) {
    api = await (await import('./env.mjs')).connect();
    if (has('--upload') && await api.count('exercise_media') == null) throw new Error('Tabelle exercise_media fehlt – zuerst Migration 002 ausführen.');
  }
  if (from) exercises = JSON.parse(readFileSync(path.join(from, 'exercises.json'), 'utf8'));
  else exercises = await (await api.request('exercises?select=id,name&order=name')).json();

  const jobs = [];
  if (from) for (const ex of exercises) {
    if (ex.gif_base64) jobs.push({ ex, name: ex.name, input: Buffer.from(ex.gif_base64.split(',').pop(), 'base64'), source: 'Bestand (Herkunft unbekannt)' });
  }
  if (imp) {
    if (!existsSync(imp)) throw new Error(`Ordner fehlt: ${imp}`);
    for (const f of readdirSync(imp).filter(f => /\.(gif|webp|png|jpe?g|avif)$/i.test(f))) {
      const base = f.replace(/\.[^.]+$/, ''), m = matchName(base, exercises);
      if (!m || m.score < 0.8) { console.log(`Übersprungen: ${f} – keine sichere Zuordnung${m ? ` (am nächsten: ${m.ex.name}, ${m.score.toFixed(2)})` : ''}`); continue; }
      console.log(`${f} → ${m.ex.name} (${m.score.toFixed(2)})`);
      jobs.push({ ex: m.ex, name: m.ex.name, input: readFileSync(path.join(imp, f)), source: arg('--source') });
    }
    if (jobs.length && has('--upload') && !(arg('--source') && arg('--license'))) throw new Error('Für neue Medien sind --source und --license Pflicht.');
  }
  const rows = [];
  for (const j of jobs) {
    let r;
    try { r = await convert(j.input); } catch (e) { console.log(`FEHLER ${j.name}: ${e.message}`); process.exitCode = 1; continue; }
    writeFileSync(path.join(out, `${slug(j.name)}.webp`), r.data);
    rows.push({ ...j, input: undefined, ...r });
  }
  const kb = n => `${Math.round(n / 1000)}`;
  if (has('--report')) {
    const md = ['| Übung | vorher kB | nachher kB | Masse | Bilder | Hinweise |', '|---|--:|--:|---|---|---|',
      ...rows.map(r => `| ${r.name} | ${kb(r.before.bytes)} | ${kb(r.bytes)} | ${r.before.width}×${r.before.height} → ${r.width}×${r.height} | ${r.before.frames} → ${r.frames} | ${r.problems.join(', ')} |`)].join('\n');
    writeFileSync(path.join(out, 'report.md'), md);
    console.log(md);
  }
  const t = k => rows.reduce((a, r) => a + k(r), 0);
  console.log(`${rows.length} Medien: ${(t(r => r.before.bytes) / 1e6).toFixed(1)} MB → ${(t(r => r.bytes) / 1e6).toFixed(1)} MB; ${rows.filter(r => r.problems.length).length} mit Hinweisen`);
  if (has('--upload')) {
    for (const r of rows) {
      if (r.problems.some(isBlocking)) { console.log(`Nicht hochgeladen: ${r.name} (${r.problems.join(', ')})`); continue; }
      const res = await api.request('exercise_media?on_conflict=exercise_id', {
        method: 'POST', headers: { 'content-type': 'application/json', prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{ exercise_id: r.ex.id, mime: r.mime, data: r.data.toString('base64'), bytes: r.bytes, width: r.width, height: r.height,
          frames: r.frames, sha256: r.sha256, source: r.source, license: arg('--license') || 'unbekannt – nur privat' }]),
      });
      if (!res.ok) throw new Error(`${r.name}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
      console.log(`Hochgeladen: ${r.name}`);
    }
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
