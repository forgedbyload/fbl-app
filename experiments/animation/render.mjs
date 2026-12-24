// Rendert Übungen in Chrome (WebGL2) und kodiert sie. node render.mjs [--sheet] [--only id] [--size 400] [--fps 16]
import fs from 'node:fs';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import ffmpeg from 'ffmpeg-static';
import { solve, V } from './skeleton.js';
import { EXERCISES, phase, duration, weights } from './exercises.js';
import { FRAG } from './shader.js';
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, has = n => process.argv.includes(`--${n}`);
const SIZE = +arg('size', 400), FPS = +arg('fps', 16), SS = 2, ids = arg('only') ? arg('only').split(',') : Object.keys(EXERCISES);
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<canvas id=c></canvas>'); }).listen(8850);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage();
p.on('console', m => console.log(m.text())); await p.goto('http://localhost:8850/');
console.log('GPU:', await p.evaluate(([frag, n]) => {
  const c = document.getElementById('c'); c.width = c.height = n; const gl = window.gl = c.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = window.pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  window.draw = U => { for (const [k, v] of Object.entries(U)) { const l = gl.getUniformLocation(pr, k); if (!l) continue; if (typeof v === 'number') (k === 'uDbN' ? gl.uniform1i(l, v) : gl.uniform1f(l, v)); else if (Array.isArray(v[0])) gl.uniform3fv(l, v.flat()); else gl[`uniform${v.length}fv`](l, v); } gl.viewport(0, 0, n, n); gl.drawArrays(gl.TRIANGLES, 0, 3); return c.toDataURL('image/png'); };
  const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL);
}, [FRAG, SIZE * SS]));
const CAM = { front: [38, 12], side: [64, 10] };
function uniforms(ex, k) {
  const pose = ex.pose(k), J = solve(pose), db = weights(pose, J), two = n => [J[n + 'L'], J[n + 'R']], [yaw, el] = CAM[ex.cam].map(d => d * Math.PI / 180), at = ex.view.slice(0, 3);
  const eye = V.add(at, V.mul([Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)], 4)), n = db.length;
  return { uRes: [SIZE * SS, SIZE * SS], uEye: eye, uAt: at, uHalf: ex.view[3] / 2, S: two('shoulder'), E: two('elbow'), W: two('wrist'), G: two('grip'), H: two('hip'), K: two('knee'), A: two('ankle'), T: two('toe'),
    uPel: J.pelvis, uWaist: J.waist, uChest: J.chest, uUp: J.up, uFwd: J.fwd, uUpLow: J.upLow, uNeck: J.neck, uHead: J.head, uHeadUp: J.headUp, uHeadFwd: J.headFwd,
    uDbN: n, uDb: [db[0]?.c || [0, 0, 0], db[1]?.c || [0, 0, 0]], uDbAx: [db[0]?.axis || [1, 0, 0], db[1]?.axis || [1, 0, 0]], uBench: ex.bench ? [...ex.bench.z, .45, ex.bench.w || .14] : [0, 0, 0, 0], uBar: ex.bar || 0, uDiscC: [0, 0, at[2]], uDiscR: [Math.min(.95, ex.view[3] * .4), Math.min(.95, ex.view[3] * .4)] };
}
const frame = async (ex, k, size = SIZE) => sharp(Buffer.from((await p.evaluate(U => window.draw(U), uniforms(ex, k))).split(',')[1], 'base64')).resize(size, size, { kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer();
if (has('sheet')) { // Kontaktbogen: je Übung vier Phasen, links dunkel, rechts hell
  const C = +arg('cell', 200), rows = [];
  for (const [r, id] of ids.entries()) { const ex = EXERCISES[id], ks = ex.alternate ? [0, 1, 0, -1] : [0, .35, .7, 1]; for (const [c, k] of ks.entries()) rows.push({ input: await frame(ex, k, C), raw: { width: C, height: C, channels: 4 }, left: c * C, top: r * C }); }
  const H = ids.length * C, bg = (w, col) => ({ input: { create: { width: w, height: H, channels: 3, background: col } }, left: 0, top: 0 });
  await sharp({ create: { width: 4 * C, height: H, channels: 3, background: '#fff' } }).composite([bg(2 * C, '#000'), ...rows]).webp({ quality: 80 }).toFile(arg('to', 'out/kontaktbogen.webp'));
} else for (const id of ids) {
  const ex = EXERCISES[id], T = duration(ex), N = Math.round(T * FPS), t0 = Date.now(), raw = [];
  for (let i = 0; i < N; i++) raw.push(await frame(ex, phase(ex, i / N * T)));
  const ms = Date.now() - t0, all = Buffer.concat(raw), f = `${arg('dir', 'out')}/${id}`;
  await sharp(all, { raw: { width: SIZE, height: SIZE * N, channels: 4, pageHeight: SIZE } }).webp({ quality: +arg('q', 55), alphaQuality: 60, effort: 6, loop: 0, delay: Array(N).fill(Math.round(1000 / FPS)) }).toFile(`${f}.webp`);
  let webm = 0; if (has('webm')) { const r = spawnSync(ffmpeg, ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${SIZE}x${SIZE}`, '-r', String(FPS), '-i', '-', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-crf', '36', '-b:v', '0', '-row-mt', '1', '-an', `${f}.webm`], { input: all, maxBuffer: 1 << 28 }); if (r.status) console.log(String(r.stderr)); webm = fs.statSync(`${f}.webm`).size; }
  console.log(`${id.padEnd(22)} ${N} Bilder, ${(ms / 1000).toFixed(1)} s Render, WebP ${(fs.statSync(`${f}.webp`).size / 1024).toFixed(0)} KB, WebM ${(webm / 1024).toFixed(0)} KB`);
}
await b.close(); srv.close();
