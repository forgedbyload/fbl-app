// Media Studio: lokales Werkzeug zum Schneiden und Freigeben von Übungsvideos.
//   npm run studio                               Oberfläche auf http://127.0.0.1:8840
//   npm run studio -- --batch <ordner>           Ordner einlesen und analysieren
//   npm run studio -- --preview-file             private Datei für die Vorschau-App
//   npm run studio -- --distributable <ordner>   nur Medien mit geklärten Rechten
//   npm run studio -- --upload                   freigegebene Medien in die eigene Datenbank laden (fragt nichts, bewusst eigener Befehl)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import * as F from './ffmpeg.mjs';
import * as A from './analyse.mjs';
import { associate, createLibrary, distributable, exportDistributable, knownRights, parseReference, previewFile, RIGHTS, rightsProblems } from './library.mjs';
import { installPose, poseReady } from './pose.mjs';
import { slug } from '../media.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url)), UI = fileURLToPath(new URL('./ui/', import.meta.url));
export const VIDEO = /\.(mp4|mov|m4v|webm|mkv|avi|gif)$/i;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.task': 'application/octet-stream' };

export function loadExercises(root = ROOT) {
  const b = path.join(root, 'backups'); if (!fs.existsSync(b)) return [];
  const last = fs.readdirSync(b).filter(d => fs.existsSync(path.join(b, d, 'exercises.json'))).sort().at(-1);
  return last ? JSON.parse(fs.readFileSync(path.join(b, last, 'exercises.json'), 'utf8')).map(({ id, name }) => ({ id, name })).sort((a, c) => a.name.localeCompare(c.name, 'de')) : [];
}

export function createStudio({ dir = path.join(ROOT, 'studio-data'), exercises = loadExercises(), fetchTitle = true } = {}) {
  const lib = createLibrary(dir), abs = f => path.join(dir, f); let chain = Promise.resolve();
  const queue = fn => { const p = chain.then(fn); chain = p.catch(() => {}); return p; }; // FFmpeg nacheinander, damit der Rechner bedienbar bleibt

  async function analyse(id) {
    const a = lib.get(id), src = abs(a.file); lib.update(id, { state: 'Analyse läuft', error: null });
    try { // Fertige GIFs und kleine Clips sind bereits zugeschnitten und behalten das ganze Bild.
      const info = await F.probe(src);
      const long = info.duration > 240, g = await F.grayFrames(src, info, { fps: 12, length: long ? 240 : 0 });
      const s = A.suggest(g.frames, 12); if (long) s.notes.push('Nur die ersten 4 Minuten wurden analysiert.');
      s.end = Math.min(s.end, info.duration);
      const cut = g.frames.slice(Math.floor(s.start * 12), Math.max(Math.floor(s.start * 12) + 2, Math.ceil(s.end * 12))), box = A.motionBox(cut, g.w, g.h);
      const step = Math.max(1, Math.floor(g.frames.length / 400)), motion = []; for (let i = step; i < g.frames.length; i += step) { let d = 0; const x = g.frames[i], y = g.frames[i - step]; for (let p = 0; p < x.length; p += 5) d += Math.abs(x[p] - y[p]); motion.push(Math.round(d / (x.length / 5) * 10) / 10); }
      if (!a.proxy) { const p = `quellen/${id}.vorschau.mp4`; await F.proxy(src, abs(p)); a.proxy = p; }
      const hashes = await F.hashes(src, info.duration);
      return lib.update(id, { info, suggestion: s, box, motion, hashes, state: null, edit: a.edit || { start: s.start, end: s.end, ...(/\.gif$/i.test(a.file) || Math.max(info.width, info.height) <= 400 ? { aspect: 'voll', crop: { x: 0, y: 0, w: 1, h: 1 } } : A.bestAspect(box, info.width, info.height)), format: 'webm' } });
    } catch (e) { return lib.update(id, { state: null, error: e.message }); }
  }
  function register(rel, name, refId) {
    const buf = fs.readFileSync(abs(rel)), m = associate(name, exercises), base = { file: rel, sha256: F.sha256(buf), bytes: buf.length, kind: 'datei', state: 'Wartet auf Analyse' };
    const ref = refId && lib.get(refId);
    const known = knownRights(base.sha256), a = ref ? lib.update(refId, { ...base, ...(known && { rights: known }) }) : lib.add({ name, ...base, ...(known && { rights: known }), exercise: m.exercise, suggestions: m.suggestions });
    queue(() => analyse(a.id)); return a;
  }
  async function reference(text, timestamp) {
    const r = parseReference(text); if (!r) throw Object.assign(new Error('Kein gültiger Link zu YouTube, YouTube Shorts oder Instagram.'), { status: 400 });
    if (Number.isFinite(timestamp) && timestamp >= 0) r.timestamp = timestamp;
    const dup = lib.all().find(a => a.reference?.key === r.key); if (dup) return { ...dup, already: true };
    let title = null, author = null;
    if (fetchTitle && r.platform.startsWith('YouTube')) try { // offizielle oEmbed-Schnittstelle, liefert nur Titel und Kanal
      const o = await (await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(r.url)}`, { signal: AbortSignal.timeout(5000) })).json(); title = o.title; author = o.author_name;
    } catch { /* offline oder nicht verfügbar */ }
    const m = title ? associate(title, exercises) : { exercise: null, suggestions: [] };
    return lib.add({ kind: 'referenz', name: title || `${r.platform} ${r.key.slice(3)}`, reference: { ...r, author }, exercise: m.exercise, suggestions: m.suggestions, rights: { status: null, holder: author || '', evidence: '', note: '' } });
  }
  async function batch(folder) {
    const from = path.resolve(folder); if (!fs.existsSync(from) || !fs.statSync(from).isDirectory()) throw Object.assign(new Error('Ordner nicht gefunden.'), { status: 400 });
    const files = fs.readdirSync(from).filter(f => VIDEO.test(f)); let added = 0;
    for (const f of files) { const h = F.sha256(fs.readFileSync(path.join(from, f))); if (lib.all().some(a => a.sha256 === h)) continue; const rel = `quellen/${randomUUID()}${path.extname(f).toLowerCase()}`; fs.copyFileSync(path.join(from, f), abs(rel)); register(rel, f); added++; }
    return { found: files.length, added };
  }
  function edit(id, p) {
    const a = lib.get(id), out = {}; if (p.exercise !== undefined) out.exercise = exercises.find(e => e.id === p.exercise) || null;
    if (p.rights?.status != null && !Object.hasOwn(RIGHTS, p.rights.status)) throw Object.assign(new Error('Unbekannter Lizenzstatus.'), { status: 400 });
    if (p.rights) out.rights = { ...a.rights, ...Object.fromEntries(Object.entries(p.rights).filter(([k]) => ['status', 'holder', 'evidence', 'note'].includes(k)).map(([k, v]) => [k, v == null ? null : String(v).slice(0, 500)])) };
    if (p.timestamp !== undefined && a.reference) out.reference = { ...a.reference, timestamp: Math.max(0, +p.timestamp || 0) };
    if (p.edit && a.info) { const e = { ...a.edit, ...p.edit }, d = a.info.duration; e.start = Math.max(0, Math.min(d - 0.3, +e.start || 0)); e.end = Math.max(e.start + 0.3, Math.min(d, +e.end || d)); e.crop = A.clampBox(e.crop); if (!(e.crop.w > 0.05 && e.crop.h > 0.05)) e.crop = { x: 0, y: 0, w: 1, h: 1 }; if (!F.FORMATS[e.format]) e.format = 'webm'; out.edit = e; }
    if (a.status === 'freigegeben' && (out.edit || out.rights || 'exercise' in out)) out.status = 'offen'; // Änderung verlangt neue Freigabe
    return lib.update(id, out);
  }
  const approve = id => queue(async () => {
    const a = lib.get(id), miss = [...(a.file ? [] : ['Videodatei hinzufügen']), ...(a.exercise ? [] : ['Übung zuordnen']), ...rightsProblems(a.rights)];
    if (miss.length) throw Object.assign(new Error(`Noch offen: ${miss.join(', ')}.`), { status: 400 });
    const snap = JSON.stringify([a.edit, a.rights, a.exercise]);
    const base = `ausgabe/${slug(a.exercise.name)}-${id.slice(0, 4)}`, f = `${base}.${F.FORMATS[a.edit.format].ext}`;
    const r = await F.exportLoop(abs(a.file), a.info, structuredClone(a.edit), abs(f)), buf = fs.readFileSync(abs(f));
    if (snap !== JSON.stringify([a.edit, a.rights, a.exercise])) throw Object.assign(new Error('Während der Freigabe geändert. Bitte noch einmal freigeben.'), { status: 409 });
    if (a.output && a.output.file !== f) fs.rmSync(abs(a.output.file), { force: true });
    fs.writeFileSync(abs(`${base}.webp`), Buffer.from(r.thumb.split(',')[1], 'base64'));
    return lib.update(id, { status: 'freigegeben', approved: new Date().toISOString(), output: { file: f, ...r, bytes: buf.length, duration: a.edit.end - a.edit.start, sha256: F.sha256(buf) } });
  });
  const view = a => ({ ...a, duplicates: lib.duplicates(a), missing: rightsProblems(a.rights), distributable: distributable(a) });
  return { lib, dir, exercises, analyse: id => queue(() => analyse(id)), register, reference, batch, edit, approve, view, idle: () => chain };
}

export function serveStudio(studio, port = 8840) {
  const { lib, dir } = studio, hosts = () => [`127.0.0.1:${server.address().port}`, `localhost:${server.address().port}`];
  const json = async req => { const c = []; let n = 0; for await (const x of req) { n += x.length; if (n > 1e6) throw Object.assign(new Error('Anfrage zu gross.'), { status: 413 }); c.push(x); } return JSON.parse(Buffer.concat(c).toString() || '{}'); };
  const file = async (req, res, f) => {
    const st = await fs.promises.stat(f).catch(() => null); if (!st?.isFile()) { res.writeHead(404).end(); return; }
    const h = { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store', 'accept-ranges': 'bytes' }, m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    const a = m ? +m[1] : 0, b = m && m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1; if (a > b && st.size) { res.writeHead(416).end(); return; }
    res.writeHead(m ? 206 : 200, { ...h, 'content-length': b - a + 1, ...(m && { 'content-range': `bytes ${a}-${b}/${st.size}` }) }); await pipeline(fs.createReadStream(f, { start: a, end: b }), res).catch(() => {});
  };
  const inside = (base, rel) => { const f = path.resolve(base, rel); return f.startsWith(path.resolve(base) + path.sep) ? f : ''; };
  const server = http.createServer(async (req, res) => {
    const send = (s, b) => res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(b));
    try {
      // Nur dieser Rechner und nur die eigene Oberfläche: schützt vor fremden Webseiten im selben Browser
      if (!hosts().includes(req.headers.host)) return send(403, { error: 'Nicht erlaubt' });
      const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname), post = req.method === 'POST';
      if (post && (req.headers['x-studio'] !== '1' || (req.headers.origin && !hosts().some(h => req.headers.origin === `http://${h}`)))) return send(403, { error: 'Nicht erlaubt' });
      if (!post) {
        if (p === '/') { res.setHeader('content-security-policy', "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'"); return file(req, res, path.join(UI, 'index.html')); }
        if (p === '/api/state') return send(200, { assets: lib.all().map(studio.view), exercises: studio.exercises, pose: poseReady(dir) });
        if (p === '/tokens.css') return file(req, res, path.join(ROOT, 'css/app.css'));
        if (p === '/assets/fonts/inter.woff2') return file(req, res, path.join(ROOT, 'assets/fonts/inter.woff2'));
        if (p === '/analyse.mjs') return file(req, res, fileURLToPath(new URL('./analyse.mjs', import.meta.url)));
        if (p.startsWith('/pose/')) return file(req, res, inside(path.join(dir, 'pose'), p.slice(6)));
        const m = /^\/file\/([\w-]+)\/(proxy|output)$/.exec(p); if (m) { const a = lib.get(m[1]), f = m[2] === 'proxy' ? a?.proxy : a?.output?.file; return file(req, res, f ? path.join(dir, f) : ''); }
        return file(req, res, inside(UI, p.slice(1)));
      }
      if (p === '/api/upload') {
        const name = path.basename(u.searchParams.get('name') || 'video.mp4'); if (!VIDEO.test(name)) throw Object.assign(new Error('Unterstützt werden MP4, MOV, WebM, MKV, AVI und GIF.'), { status: 400 });
        const rel = `quellen/${randomUUID()}${path.extname(name).toLowerCase()}`; await pipeline(req, fs.createWriteStream(path.join(dir, rel))); return send(200, studio.view(studio.register(rel, name, u.searchParams.get('ref'))));
      }
      const b = await json(req);
      if (p === '/api/reference') return send(200, await studio.reference(b.url, b.timestamp));
      if (p === '/api/batch') return send(200, await studio.batch(b.folder));
      if (p === '/api/pose') { await installPose(dir); return send(200, { pose: true }); }
      if (p === '/api/preview-file') return send(200, writePreview(studio));
      const m = /^\/api\/asset\/([\w-]+)\/(edit|approve|analyse|remove)$/.exec(p); if (!m || !lib.get(m[1])) return send(404, { error: 'Nicht gefunden' });
      if (m[2] === 'edit') return send(200, studio.view(studio.edit(m[1], b)));
      if (m[2] === 'approve') return send(200, studio.view(await studio.approve(m[1])));
      if (m[2] === 'analyse') { lib.update(m[1], { edit: null }); return send(200, studio.view(await studio.analyse(m[1]))); }
      lib.remove(m[1]); return send(200, {});
    } catch (e) { if (!res.headersSent) send(e.status || 500, { error: e.message }); else res.end(); }
  });
  return new Promise((ok, no) => server.once('error', no).listen(port, '127.0.0.1', () => ok(server)));
}
const writePreview = s => { const d = previewFile(s.lib), f = path.join(s.dir, 'vorschau-medien.json'); fs.writeFileSync(f, JSON.stringify(d)); return { file: f, count: d.media.length, bytes: fs.statSync(f).size }; };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] || ''; }, s = createStudio();
  if (arg('--batch') !== null) { console.log(await s.batch(arg('--batch'))); await s.idle(); for (const a of s.lib.all()) console.log(a.name, '→', a.exercise?.name || 'keine Zuordnung', a.error || `${a.suggestion?.start.toFixed(1)}–${a.suggestion?.end.toFixed(1)} s`); }
  else if (arg('--preview-file') !== null) console.log(writePreview(s));
  else if (arg('--distributable') !== null) console.log(exportDistributable(s.lib, arg('--distributable') || path.join(s.dir, 'verteilbar')));
  else if (arg('--upload') !== null) await (await import('./upload.mjs')).upload(s);
  else { const srv = await serveStudio(s, Number(process.env.PORT) || 8840); console.log(`Media Studio: http://127.0.0.1:${srv.address().port}/`); }
}
