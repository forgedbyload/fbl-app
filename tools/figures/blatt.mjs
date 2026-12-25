// Kontrollblatt: zeichnet Übungen als Bild. Je Übung Anfang, Mitte, zweite Haltung in der Hauptansicht, dazu dieselbe Haltung von der Seite und von vorne.
// node tools/figures/blatt.mjs <Ziel.png> <Datei|Familie|Zeile|ID,…> [--per 6] [--size 240] [--yaw 0,90] [--t 0,.5,1] [--mini]
// --film 10: so viele gleichmässig verteilte Zeitpunkte. --an knee.L [--r .28]: Nahaufnahme eines Gelenks (shoulder, elbow, wrist, grip, hip, knee, ankle, toe).
// --view 90,5: ganze Bildfolge aus dieser Richtung.
// Bei mehr als --per Übungen entstehen Ziel-1.png, Ziel-2.png … --t: Zeitpunkte als Anteil der ganzen Schleife. --mini: nur eine Zelle je Übung.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { build, entries, loadMoves, pick } from './build.mjs';
import { loopSeconds } from '../../src/engine/pose.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const out = a[0], words = a[1].split(','), mini = a.includes('--mini'), per = +opt('per', mini ? 48 : 6), size = +opt('size', mini ? 170 : 240), yaws = opt('yaw', '90,0').split(',').map(Number), film = +opt('film', 0), ts = film ? Array.from({ length: film }, (_, i) => i / film) : opt('t', null)?.split(',').map(Number), near = opt('an', null), view = opt('view', null)?.split(',').map(Number), rad = +opt('r', .28);
const moves = await loadMoves(), list = pick(entries, moves, words).filter(e => moves.has(e.row)), jobs = [];
for (const e of list) { try { const { pack, move, problems } = build(e, moves); const total = loopSeconds(move) || 1, start = i => move.time.slice(0, i).reduce((s, [h, d]) => s + h + d, 0) + (move.time[i]?.[0] || 0) / 2, n = move.keys.length, main = ts ? ts.map(x => x * total) : n < 2 ? [0] : n === 2 ? [start(0), move.time[0][0] + move.time[0][1] / 2, start(1)] : move.keys.slice(0, 6).map((_, i) => start(i)); const st = start(move.still); jobs.push({ id: e.id + (problems.length ? '  ⚠' + problems.length : ''), pack, cells: mini ? [[st, null]] : [...main.map(t => [t, null]), ...(view ? [] : yaws).map(y => [st, y])] }); } catch (x) { console.log(`${e.id}: ${x.message}`); } }
if (!jobs.length) { console.log('Keine Übung gefunden'); process.exit(1); }
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (q.url === '/') { r.setHeader('content-type', 'text/html'); r.end('<!DOCTYPE html><meta charset=utf-8><body>'); return; } if (!f.startsWith(root) || !fs.existsSync(f)) { r.statusCode = 404; r.end(); return; } r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream'); fs.createReadStream(f).pipe(r); }); await new Promise(ok => srv.listen(0, ok));
const pw = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright'), dir = fs.readdirSync(pw).filter(d => /^chromium_headless_shell-\d+$/.test(d)).sort((x, y) => y.split('-')[1] - x.split('-')[1])[0];
const b = await chromium.launch({ executablePath: path.join(pw, dir, 'chrome-headless-shell-win64/chrome-headless-shell.exe'), args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('FEHLER', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.goto(`http://localhost:${srv.address().port}/`);
for (let i = 0, n = 1; i < jobs.length; i += per, n++) {
  const png = await p.evaluate(async ({ jobs, size, mini, near, rad, view }) => {
    const { createStage } = await import('/src/ui/stage3d.js'), { unpack, poseAt } = await import('/src/engine/pose.js'); window.st ??= createStage(await (await fetch('/assets/figures/koerper.json')).json(), await (await fetch('/assets/figures/koerper.bin')).arrayBuffer());
    const cols = mini ? 8 : Math.max(...jobs.map(j => j.cells.length)), lab = mini ? 26 : 18, c = document.createElement('canvas'), rows = mini ? Math.ceil(jobs.length / cols) : jobs.length; c.width = cols * size; c.height = rows * (size + lab); const x = c.getContext('2d'); x.fillStyle = '#222'; x.fillRect(0, 0, c.width, c.height);
    jobs.forEach((j, r) => { const m = unpack(j.pack); (mini ? j.cells : j.cells).forEach(([t, yaw], k) => { const cx = mini ? r % cols : k, cy = mini ? Math.floor(r / cols) : r, S = size * 2; if (near) { const [g, sd] = near.split('.'); m.cam = [...m.cam.slice(0, 2), ...poseAt(st.rig, m, t).J[sd || 'L'][g], rad]; } st.draw(m, t, view ? { yaw: view[0], el: view[1] ?? 5 } : { yaw: yaw ?? m.cam[0], el: yaw === null ? m.cam[1] : 4 }, { dark: true, bg: '#000000', ink: '#fafafa', hot: '#f59a3c' }, S); x.imageSmoothingQuality = 'high'; x.drawImage(st.canvas, 0, 0, S, S, cx * size + 1, cy * (size + lab) + lab, size - 2, size - 2); }); x.fillStyle = '#fff'; x.font = mini ? '10px sans-serif' : '13px sans-serif'; if (mini) { const s = j.id; x.fillText(s.slice(0, 32), (r % cols) * size + 3, Math.floor(r / cols) * (size + lab) + 11); x.fillText(s.slice(32), (r % cols) * size + 3, Math.floor(r / cols) * (size + lab) + 22); } else x.fillText(j.id, 4, r * (size + lab) + 13); });
    return c.toDataURL('image/png').slice(22);
  }, { jobs: jobs.slice(i, i + per), size, mini, near, rad, view });
  const f = jobs.length > per ? out.replace(/\.png$/, `-${n}.png`) : out; fs.writeFileSync(f, Buffer.from(png, 'base64')); console.log(f, jobs.slice(i, i + per).map(j => j.id).join(' · '));
}
await b.close(); srv.close();
