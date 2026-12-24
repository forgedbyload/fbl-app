// Erzeugt aus einem Backup eine private Datei für «Eigene Daten einlesen» in der Vorschau, mit komprimierten Animationen.
// Aufruf: npm run preview:data -- backups/<Datum>   →   backups/<Datum>/vorschau-daten.json (nicht in Git, nicht veröffentlichen)
import fs from 'node:fs';
import path from 'node:path';
import { slug } from './media.mjs';
const dir = process.argv[2], read = t => JSON.parse(fs.readFileSync(path.join(dir, `${t}.json`), 'utf8')), ex = read('exercises');
const media = ex.flatMap(e => { const f = path.join('media-out', `${slug(e.name)}.webp`); return fs.existsSync(f) ? [{ id: e.id, mime: 'image/webp', data: fs.readFileSync(f).toString('base64'), thumb: e.thumbnail_base64 || null }] : []; });
const d = { format: 'fbl-export', version: 2, exercises: ex.map(({ gif_base64: g, thumbnail_base64: t, ...e }) => e), sessions: read('sessions'), training_log: read('training_log'), set_log: read('set_log'), user_settings: [], media };
const f = path.join(dir, 'vorschau-daten.json'); fs.writeFileSync(f, JSON.stringify(d)); console.log(`${f}: ${(fs.statSync(f).size / 1e6).toFixed(1)} MB, ${media.length} Animationen`);
