// FFmpeg-Aufrufe. ffmpeg-static ist nur Entwicklungswerkzeug (GPL) und wird nie mit der App ausgeliefert.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import ffmpeg from 'ffmpeg-static';
import { dhash } from './analyse.mjs';

export function run(args, { input, timeout = 300000 } = {}) {
  return new Promise((ok, no) => {
    const p = spawn(ffmpeg, ['-hide_banner', '-nostdin', '-y', '-protocol_whitelist', 'file,pipe', ...args], { windowsHide: true }), out = []; let log = '';
    const t = setTimeout(() => p.kill(), timeout);
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => { log = (log + d).slice(-20000); }); p.on('error', no);
    p.on('close', c => { clearTimeout(t); const r = { out: Buffer.concat(out), log }; if (c) no(Object.assign(new Error(`FFmpeg: ${log.trim().split('\n').slice(-2).join(' ')}`), r)); else ok(r); });
    if (input) p.stdin.end(input);
  });
}
export async function probe(file) {
  const log = await run(['-i', file]).then(r => r.log, e => e.log || ''), v = /Stream #\S+.*?: Video: (\w+).*?, (\d{2,5})x(\d{2,5})[^\n]*/.exec(log);
  if (!v) throw new Error('Diese Datei enthält kein lesbares Video.');
  const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(log), rot = Math.abs(+(/rotation of (-?[\d.]+)/.exec(log)?.[1] || 0)) % 180 === 90;
  let duration = d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0;
  if (!duration) { const { log: l } = await run(['-i', file, '-map', '0:v:0', '-f', 'null', '-']); const t = [...l.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1); if (t) duration = +t[1] * 3600 + +t[2] * 60 + +t[3]; }
  const [w, h] = rot ? [+v[3], +v[2]] : [+v[2], +v[3]];
  return { codec: v[1], width: w, height: h, duration, fps: +(/([\d.]+) fps/.exec(v[0])?.[1] || 0), audio: /Stream #\S+.*Audio:/.test(log) };
}
/** Kleine Graustufenbilder für die Analyse. */
export async function grayFrames(file, info, { fps = 12, side = 96, start = 0, length = 0 } = {}) {
  const k = side / Math.max(info.width, info.height), w = Math.max(8, Math.round(info.width * k)), h = Math.max(8, Math.round(info.height * k));
  const { out } = await run([...(start ? ['-ss', String(start)] : []), ...(length ? ['-t', String(length)] : []), '-i', file, '-map', '0:v:0', '-vf', `fps=${fps},scale=${w}:${h}:flags=area,gblur=sigma=0.8,format=gray`, '-f', 'rawvideo', '-']);
  return { w, h, fps, frames: Array.from({ length: Math.floor(out.length / (w * h)) }, (_, i) => out.subarray(i * w * h, (i + 1) * w * h)) };
}
export async function hashes(file, duration, n = 8) {
  const { out } = await run(['-i', file, '-map', '0:v:0', '-vf', `fps=${n}/${Math.max(0.2, duration).toFixed(3)},scale=9:8:flags=area,format=gray`, '-frames:v', String(n), '-f', 'rawvideo', '-']);
  return Array.from({ length: Math.floor(out.length / 72) }, (_, i) => dhash(out.subarray(i * 72, i * 72 + 72)));
}
/** Vorschau-Kopie für den Browser: klein, viele Schlüsselbilder für ruckelfreies Suchen. */
export const proxy = (file, to) => run(['-i', file, '-map', '0:v:0', '-an', '-vf', "scale='min(640,iw)':-2,pad=ceil(iw/2)*2:ceil(ih/2)*2:color=white,format=yuv420p", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-g', '6', '-movflags', '+faststart', to]);

export const FORMATS = {
  webm: { mime: 'video/webm', ext: 'webm', args: ['-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-row-mt', '1', '-cpu-used', '1'] },
  mp4: { mime: 'video/mp4', ext: 'mp4', args: ['-c:v', 'libx264', '-crf', '25', '-preset', 'veryslow', '-tune', 'animation', '-profile:v', 'high', '-movflags', '+faststart'] },
};
const even = v => Math.max(2, Math.round(v / 2) * 2);
/** Stummer, komprimierter Export des gewählten Ausschnitts. crop relativ {x,y,w,h}. */
export async function exportLoop(file, info, { start, end, crop, format = 'webm', size = 480, fps = 24 }, to) {
  const c = { x: even(crop.x * info.width), y: even(crop.y * info.height), w: even(crop.w * info.width), h: even(crop.h * info.height) };
  c.w = Math.min(c.w, even(info.width - c.x - 1)); c.h = Math.min(c.h, even(info.height - c.y - 1));
  const k = Math.min(1, size / Math.max(c.w, c.h)), W = even(c.w * k), H = even(c.h * k), F = FORMATS[format], rate = Math.min(fps, Math.max(8, info.fps || fps));
  const vf = `crop=${c.w}:${c.h}:${c.x}:${c.y},fps=${rate},scale=${W}:${H}:flags=lanczos,setsar=1,format=yuv420p`;
  const cut = ['-ss', start.toFixed(3), '-t', (end - start).toFixed(3), '-i', file];
  await run([...cut, '-map', '0:v:0', '-an', '-sn', '-dn', '-map_metadata', '-1', '-vf', vf, ...F.args, to]);
  const thumb = await run(['-i', to, '-frames:v', '1', '-vf', 'scale=200:200:force_original_aspect_ratio=decrease:flags=lanczos,pad=200:200:-1:-1:white', '-c:v', 'libwebp', '-quality', '75', '-f', 'webp', '-']);
  return { mime: F.mime, ext: F.ext, width: W, height: H, fps: rate, thumb: `data:image/webp;base64,${thumb.out.toString('base64')}` };
}
export const sha256 = b => createHash('sha256').update(b).digest('hex');
