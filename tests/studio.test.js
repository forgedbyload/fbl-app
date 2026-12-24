import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { dhash, fitAspect, hashDistance, motionBox, suggest } from '../tools/studio/analyse.mjs';
import * as F from '../tools/studio/ffmpeg.mjs';
import { associate, distributable, exportDistributable, knownRights, parseReference, previewFile, rightsProblems } from '../tools/studio/library.mjs';
import { createStudio, serveStudio } from '../tools/studio/server.mjs';
import { toRow } from '../tools/studio/upload.mjs';

/** Balken, der mit bekannter Periode auf und ab fährt, samt Bildrauschen. */
function clip(P, sec, { w = 48, h = 48, fps = 12 } = {}) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: Math.round(sec * fps) }, (_, i) => { const y = 8 + (1 - Math.cos(i / fps / P * 2 * Math.PI)) / 2 * 24, f = new Uint8Array(w * h);
    for (let p = 0; p < f.length; p++) { const r = (p / w) | 0, c = p % w; f[p] = (c > 16 && c < 32 && r > y && r < y + 10 ? 210 : 60) + rnd() * 8; } return f; });
}
const tmp = t => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-')); t.after(() => fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })); return d; };
const EX = [{ id: '11111111-1111-4111-8111-111111111111', name: 'Goblet Squat' }, { id: '22222222-2222-4222-8222-222222222222', name: 'DB Bench Press' }];

test('Wiederholungen: bekannte Periode wird gefunden, Vorschlag bleibt im Zielbereich', () => {
  for (const P of [1.5, 2.2, 3, 4.4]) { const s = suggest(clip(P, P * 5), 12); assert.equal(s.method, 'wiederholung'); assert.ok(Math.abs(s.period - P) / P < 0.08, `${P} → ${s.period}`); assert.ok(s.end - s.start >= 2.7 && s.end - s.start <= 5.6); assert.ok(s.seam < 0.3); }
});
test('Standbild und zu kurze Clips liefern keinen erfundenen Treffer', () => {
  assert.equal(suggest(Array.from({ length: 40 }, () => new Uint8Array(100).fill(9)), 12).method, 'standbild'); assert.equal(suggest(clip(2, 0.2), 12).confidence, 0);
});
test('Ausschnitt umfasst die Bewegung und hält das Seitenverhältnis', () => {
  const b = motionBox(clip(2, 6), 48, 48); assert.ok(b.x < 0.36 && b.x + b.w > 0.64 && b.y < 0.2 && b.y + b.h > 0.8);
  const f = fitAspect({ x: 0.8, y: 0.1, w: 0.2, h: 0.8 }, 1600, 900, 1); assert.ok(Math.abs(f.w * 1600 - f.h * 900) < 1e-6 && f.x + f.w <= 1 + 1e-9);
});
test('Wahrnehmungs-Hash ist unabhängig vom Startpunkt', () => {
  const h = clip(2, 2, { w: 9, h: 8 }).slice(0, 8).map(dhash); assert.equal(hashDistance(h, [...h.slice(3), ...h.slice(0, 3)]), 0); assert.equal(hashDistance(h, []), 64);
});
test('Links: Plattform, Kennung und Zeitpunkt, ohne Tracking', () => {
  assert.deepEqual(parseReference('https://youtu.be/dQw4w9WgXcQ?si=abc&t=1m5s'), { platform: 'YouTube', key: 'yt:dQw4w9WgXcQ', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', timestamp: 65 });
  assert.equal(parseReference('https://m.youtube.com/shorts/dQw4w9WgXcQ?feature=share').platform, 'YouTube Shorts');
  assert.equal(parseReference('https://www.instagram.com/reel/C1a2B3c4D5e/?igsh=xyz').url, 'https://www.instagram.com/reel/C1a2B3c4D5e/');
  for (const x of ['', 'javascript:alert(1)', 'https://example.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com.evil.tld/watch?v=dQw4w9WgXcQ']) assert.equal(parseReference(x), null);
});
test('Zuordnung: nur bei klarer Übereinstimmung automatisch', () => {
  assert.equal(associate('How to do a Goblet Squat - proper form.mp4', EX).exercise?.name, 'Goblet Squat'); assert.equal(associate('dumbbell_bench_press.gif', EX).exercise?.name, 'DB Bench Press');
  assert.equal(associate('IMG_20260101.mp4', EX).exercise, null); assert.equal(associate('press.mp4', EX).exercise, null);
});
test('Rechte: Pflichtangaben und Ausschluss ungeklärter Medien', () => {
  assert.ok(rightsProblems({}).length); assert.ok(rightsProblems({ status: 'lizenziert' }).length === 2); assert.equal(rightsProblems({ status: 'ungeklärt' }).length, 0);
  const a = { status: 'freigegeben', output: {}, rights: { status: 'ungeklärt' } }; assert.equal(distributable(a), false); a.rights = { status: 'eigen' }; assert.equal(distributable(a), true); assert.equal(distributable({ ...a, status: 'offen' }), false);
});
test('Altbestand: 67 Einträge, alle ungeklärt, auch umdeklariert nicht verteilbar', () => {
  const m = JSON.parse(fs.readFileSync(new URL('../tools/studio/rechte-bestand.json', import.meta.url))).medien; assert.equal(m.length, 67); assert.ok(m.every(x => x.status === 'ungeklärt' && /^[0-9a-f]{64}$/.test(x.sha256)));
  assert.equal(knownRights(m[0].sha256).status, 'ungeklärt'); assert.equal(distributable({ sha256: m[0].sha256, status: 'freigegeben', output: {}, rights: { status: 'eigen' } }), false);
});

test('Ablauf: Referenz, Datei, Analyse, Freigabe, Export, Duplikat', { timeout: 120000 }, async t => {
  const dir = tmp(t), s = createStudio({ dir, exercises: EX, fetchTitle: false }), src = path.join(dir, 'goblet squat.mp4');
  await F.run(['-f', 'lavfi', '-i', "color=c=gray:s=320x240:r=24:d=9,drawbox=x=0:y=0:w=1:h=1", '-f', 'lavfi', '-i', 'color=c=white:s=60x60:r=24:d=9', '-f', 'lavfi', '-i', 'sine=d=9', '-filter_complex', "[0][1]overlay=x=130:y='90-70*cos(2*PI*t/3)'", '-map', '2:a', '-shortest', src]);
  const server = await serveStudio(s, 0), base = `http://127.0.0.1:${server.address().port}`; t.after(() => { server.closeAllConnections(); server.close(); });
  const post = async (p, body, raw) => { const r = await fetch(`${base}/api/${p}`, { method: 'POST', headers: { 'x-studio': '1' }, body: raw || JSON.stringify(body || {}) }); return { status: r.status, body: await r.json() }; };
  const ref = (await post('reference', { url: 'https://www.instagram.com/reel/C1a2B3c4D5e/' })).body; assert.equal(ref.kind, 'referenz'); assert.equal((await post('reference', { url: 'https://instagram.com/reel/C1a2B3c4D5e' })).body.already, true);
  assert.equal((await post(`asset/${ref.id}/approve`)).status, 400); // ohne Datei keine Freigabe
  const up = (await post('upload?name=goblet%20squat.mp4', null, fs.readFileSync(src))).body; await s.idle(); let a = s.lib.get(up.id);
  assert.equal(a.exercise.name, 'Goblet Squat'); assert.ok(Math.abs(a.suggestion.period - 3) < 0.2, `Periode ${a.suggestion.period}`);
  assert.equal((await post(`asset/${a.id}/approve`)).status, 400); // Lizenzstatus ist Pflicht
  for (const status of ['erfunden', 'constructor']) assert.equal((await post(`asset/${a.id}/edit`, { rights: { status } })).status, 400);
  await post(`asset/${a.id}/edit`, { rights: { status: 'ungeklärt' } }); const ok = await post(`asset/${a.id}/approve`); assert.equal(ok.status, 200, ok.body.error); a = s.lib.get(a.id);
  const info = await F.probe(path.join(dir, a.output.file)); assert.equal(info.audio, false); assert.equal(info.codec, 'vp9'); assert.ok(Math.abs(info.duration - (a.edit.end - a.edit.start)) < 0.15); assert.match(a.output.thumb, /^data:image\/webp;base64,/);
  const p = previewFile(s.lib); assert.deepEqual(Object.keys(p.media[0]), ['id', 'mime', 'data', 'thumb']); assert.equal(p.media[0].mime, 'video/webm');
  assert.deepEqual(exportDistributable(s.lib, path.join(dir, 'v')), { exported: 0, excluded: 1 });
  await post(`asset/${a.id}/edit`, { rights: { status: 'eigen' } }); assert.equal(s.lib.get(a.id).status, 'offen'); // Änderung hebt die Freigabe auf
  await post(`asset/${a.id}/approve`); assert.equal(exportDistributable(s.lib, path.join(dir, 'v')).exported, 1);
  // Rechte entzogen: ein erneuter Export entfernt die Datei wieder
  const keep = s.lib.get(a.id).rights; s.lib.update(a.id, { rights: { ...keep, status: 'ungeklärt' } }); exportDistributable(s.lib, path.join(dir, 'v')); assert.deepEqual(fs.readdirSync(path.join(dir, 'v')), ['quellen.json']); s.lib.update(a.id, { rights: keep, status: 'freigegeben' });
  // Änderung während der Freigabe
  const run = s.approve(a.id); setTimeout(() => s.edit(a.id, { edit: { start: 0.2, end: 0.9 } }), 30); await assert.rejects(run, /geändert/);
  const small = path.join(dir, 'andere.webm'); await F.run(['-i', src, '-an', '-vf', 'scale=200:-2', '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-cpu-used', '6', small]);
  const b = (await post('upload?name=andere.webm', null, fs.readFileSync(small))).body; await s.idle(); assert.equal(s.view(s.lib.get(b.id)).duplicates[0]?.id, a.id);
  const row = toRow(s.lib.get(a.id), dir); assert.equal(row.license_status, 'eigen'); assert.ok(row.duration_ms > 2000);
  // Schutz: fremder Host, fehlende Kennung, Pfade ausserhalb
  assert.equal((await fetch(`${base}/api/batch`, { method: 'POST', body: '{}' })).status, 403);
  assert.equal(await new Promise(r => http.get({ port: server.address().port, host: '127.0.0.1', path: '/api/state', headers: { host: 'evil.tld' } }, x => { x.resume(); r(x.statusCode); })), 403);
  assert.equal((await fetch(`${base}/..%2f..%2f..%2fpackage.json`)).status, 404);
});

test('Migration 004: additiv, wiederholbar, umkehrbar', async () => {
  const sql = f => fs.readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8'), db = new PGlite();
  await db.exec("create table exercise_media (exercise_id uuid primary key, mime text not null, data text, bytes int, width int, height int, frames int, sha256 text not null, source text, license text, updated_at timestamptz default now())");
  await db.exec(`insert into exercise_media(exercise_id,mime,sha256) values ('${EX[0].id}','image/webp','x')`);
  await db.exec(sql('004_media_video.sql')); await db.exec(sql('004_media_video.sql'));
  assert.equal((await db.query('select license_status from exercise_media')).rows[0].license_status, 'ungeklärt');
  await db.exec(`insert into exercise_media(exercise_id,mime,sha256,license_status,duration_ms) values ('${EX[1].id}','video/webm','y','eigen',4000)`);
  await assert.rejects(db.exec("update exercise_media set license_status='egal'")); await assert.rejects(db.exec("update exercise_media set mime='text/html'"));
  await db.exec(sql('004_rollback.sql')); assert.equal((await db.query('select count(*)::int n from exercise_media')).rows[0].n, 2); assert.equal((await db.query("select 1 from information_schema.columns where column_name='license_status'")).rows.length, 0); await db.close();
});
