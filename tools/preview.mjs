// Vorschau-Version: gleiche App, eigener Speicher, technisch ohne Zugang zu Supabase (Konfiguration UND Content-Security-Policy).
// npm run preview             baut dist-preview/ und startet http://localhost:8090 (USB: adb reverse tcp:8090 tcp:8090)
// npm run preview -- --handy  zusätzlich eine zufällige HTTPS-Adresse fürs Telefon (braucht cloudflared, kein Konto; endet mit Ctrl+C)
// npm run preview -- --build  baut nur. Der Ordner lässt sich bei jedem Hosting für statische Seiten hochladen.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build as manifest } from './sw-manifest.mjs';
import { serve } from './serve.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), out = path.join(root, 'dist-preview');
export function buildPreview() {
  const { files, next, lib } = manifest();
  fs.rmSync(out, { recursive: true, force: true });
  const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.writeFileSync(path.join(out, f), s); };
  for (const f of [...files, ...lib]) put(f, fs.readFileSync(path.join(root, f)));
  const edit = (f, fn) => { const a = fs.readFileSync(path.join(out, f), 'utf8'), b = fn(a); if (a === b) throw new Error(`Vorschau: ${f} unverändert`); put(f, b); };
  edit('src/config.js', s => s.replace('PREVIEW = false', 'PREVIEW = true').replace(/SUPABASE_URL = '[^']*'/, "SUPABASE_URL = 'https://vorschau.invalid'").replace(/SUPABASE_KEY = '[^']*'/, "SUPABASE_KEY = ''"));
  edit('index.html', s => s.replace(/connect-src 'self' https:\/\/[^;]+/, "connect-src 'self'").replace('<title>fbl-app', '<title>fbl Vorschau').replace('<meta name="description"', '<meta name="robots" content="noindex">\n  <meta name="description"'));
  edit('manifest.webmanifest', s => s.replace('"name": "fbl-app"', '"name": "fbl Vorschau"').replace('"short_name": "fbl"', '"short_name": "Vorschau"'));
  put('src/core/demo.js', fs.readFileSync(path.join(root, 'tools/preview-demo.js')));
  const list = [...files, 'src/core/demo.js'].sort(), h = crypto.createHash('sha256'); list.forEach(f => h.update(f).update(fs.readFileSync(path.join(out, f))));
  put('sw.js', next.replaceAll('`fbl-', '`vorschau-').replaceAll("'fbl-", "'vorschau-").replace(/const VERSION = '[^']*'/, `const VERSION = 'vorschau-${h.digest('hex').slice(0, 10)}'`).replace(/const FILES = \[[^\]]*\]/, `const FILES = ${JSON.stringify(list)}`));
  for (const f of list) { const s = fs.readFileSync(path.join(out, f), 'latin1'); if (/supabase\.co|sb_publishable/.test(s)) throw new Error(`Vorschau enthält noch einen Verweis auf Supabase: ${f}`); }
  return { out, files: list.length };
}
/** Öffentlich erreichbar ist nur dist-preview/, also App-Code und erfundene Beispieldaten. */
function phone() {
  const p = spawn(process.env.CLOUDFLARED || 'cloudflared', ['tunnel', '--no-autoupdate', '--url', 'http://localhost:8090']); let shown = false;
  p.on('error', () => console.error('cloudflared fehlt. Einmalig installieren: winget install Cloudflare.cloudflared (danach neues Terminal öffnen)'));
  p.stderr.on('data', d => { const m = !shown && /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(d); if (m) { shown = true; console.log(`Auf dem Telefon öffnen: ${m[0]}/\nDie Adresse gilt, solange dieses Fenster offen ist.`); } });
  p.on('exit', c => { if (c) console.error(`cloudflared beendet (Code ${c})`); });
  process.on('exit', () => p.kill()); process.on('SIGINT', () => process.exit());
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = buildPreview(); console.log(`${r.files} Dateien in ${r.out}`);
  if (!process.argv.includes('--build')) { await serve(8090, out); console.log('Vorschau: http://localhost:8090/'); if (process.argv.includes('--handy')) phone(); }
}
