// Leistungsmessung im echten Chrome gegen eine Supabase-Attrappe mit erfundenen Daten (rund 16 Wochen Verlauf).
// npm run bench [-- --root <Ordner>] [--cpu 4] [--runs 5] [--extra 1000]   --extra füllt die eigene Bibliothek mit zusätzlichen Übungen auf
import path from 'node:path';
import { launch, GPU } from '../tests/browser.mjs';
import { serve } from './serve.mjs';
import { demo } from './preview-demo.js';
import { fakeSupabase } from '../tests/e2e/server.mjs';
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const root = arg('root') && path.resolve(arg('root')), CPU = +arg('cpu', 4), RUNS = +arg('runs', 5), EXTRA = +arg('extra', 0), PORT = 8795;
const data = demo(); delete data.format; delete data.version; data.app_state = [{ id: 'd0000000-0000-4000-8000-000000000900', current_week: 'A' }];
for (let i = 0; i < EXTRA; i++) data.exercises.push({ ...data.exercises[i % 20], id: `d0000001-0000-4000-8000-${String(i).padStart(12, '0')}`, name: `${data.exercises[i % 20].name} Variante ${i}` });
const fake = fakeSupabase(data, { schema: 2 }), srv = await serve(PORT, root), b = await launch(GPU);
const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'de-CH' });
await ctx.route('https://*.supabase.co/**', fake.handle);
const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), res = {};
const add = (k, v) => (res[k] ??= []).push(v), wait = ms => p.waitForTimeout(ms);
/** Zeit vom Antippen bis zum nächsten gezeichneten Bild, in dem `ready` erfüllt ist. */
const tap = (sel, ready) => p.evaluate(([s, r]) => new Promise((ok, no) => {
  const el = document.querySelector(s); if (!el) return no(new Error(`fehlt: ${s}`)); const t = performance.now(), o = { bubbles: true, cancelable: true, pointerId: 1, button: 0 };
  if (el.dataset.step) { el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); } else el.click();
  const f = () => (document.querySelector(r) ? requestAnimationFrame(() => ok(performance.now() - t)) : performance.now() - t > 15000 ? no(new Error(`nie bereit: ${r}`)) : requestAnimationFrame(f)); requestAnimationFrame(f);
}), [sel, ready]);
await cdp.send('Network.enable');
const net = (offline = false) => cdp.send('Network.emulateNetworkConditions', { offline, latency: 150, downloadThroughput: 2e5, uploadThroughput: 94e3 });
await p.goto(`http://localhost:${PORT}/`); await p.fill('[name=email]', 'a@b.ch'); await p.fill('[name=password]', 'geheim'); await p.click('form .btn');
await p.waitForSelector('.v-heute .week'); await p.evaluate(() => navigator.serviceWorker.ready); await wait(2500);
await net(); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
for (let i = 0; i < RUNS; i++) {
  let kb = 0; const f = e => { kb += e.encodedDataLength / 1000; }; cdp.on('Network.loadingFinished', f);
  await p.evaluate(() => { location.hash = '#/heute'; }); await wait(300);
  let t = Date.now(); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('.v-heute .week'); add('Neustart bis bedienbar', Date.now() - t);
  await wait(1500); cdp.off('Network.loadingFinished', f); add('Daten pro Start (kB)', kb);
  add('Plan öffnen', await tap('.nav a[href="#/plan"]', '.v-plan a[href^="#/plan/"]'));
  add('Übungen öffnen', await tap('.nav a[href="#/uebungen"]', '.v-uebungen .item'));
  add('Suche pro Eingabe', await p.evaluate(() => new Promise(r => { const e = document.querySelector('.v-uebungen input[type=search]'), t = performance.now(); e.value = 'press'; e.dispatchEvent(new Event('input', { bubbles: true })); requestAnimationFrame(() => requestAnimationFrame(() => r(performance.now() - t))); })));
  add('Analyse öffnen', await tap('.nav a[href="#/analyse"]', '.ring'));
  add('Fortschritt öffnen', await tap('[data-act=tab][data-key=fortschritt]', '.lifts'));
  add('Muskeln öffnen', await tap('[data-act=tab][data-key=muskeln]', '.dotmap canvas')); await tap('[data-act=tab][data-key=fortschritt]', '.lifts');
  add('Verlauf einer Übung mit Diagramm', await tap('.v-analyse a[href^="#/analyse/uebung/"]', '#chart svg'));
  add('Zurück zu Heute', await tap('.nav a[href="#/heute"]', '.v-heute .week'));
}
for (const m of [20, 45, 60]) for (let i = 0; i < RUNS; i++) add(`Training erstellen, ${m} Min.`, await p.evaluate(async m => { const { generate } = await import('./src/core/coach.js'); const t = performance.now(); generate({ minutes: m, mode: 'generate' }); return performance.now() - t; }, m));
await p.evaluate(() => { location.hash = '#/heute'; }); await wait(400);
await net(true); fake.offline = true;
add('Training starten', await tap('[data-act=start]', '.dock-ok'));
if (await p.$('[data-step]')) for (let i = 0; i < RUNS; i++) { add('Gewicht oder Wdh. ändern', await tap('.stepper:last-child [data-step="1"]', '.dock-ok')); await wait(150); }
for (let i = 1; i <= RUNS; i++) { add('Satz abschliessen', await tap('.dock-ok', `.set.done`)); await wait(400); }
let t = Date.now(); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('.set.done'); add('Laufendes Training nach Neustart, offline', Date.now() - t);
add('davon erhaltene Sätze', await p.locator('.set.done').count());
add('Satz auf dem Gerät gespeichert', await p.evaluate(async () => { const { store } = await import('./src/core/app-store.js'); const s = store.get('set_log')[0], t = performance.now(); store.put('set_log', { ...s, rir: 2 }); await store.flush(); return performance.now() - t; }));
await p.evaluate(async () => { const { store } = await import('./src/core/app-store.js'); const s = store.get('set_log').slice(0, 50); await store.putMany('set_log', s.map(x => ({ ...x, rir: 1 }))); });
await net(); fake.offline = false; t = Date.now();
await p.evaluate(async () => { const { store } = await import('./src/core/app-store.js'); await store.sync(); }); await p.waitForFunction(async () => { const { store } = await import('./src/core/app-store.js'); return !store.status.pending; }); add('50 Sätze übertragen', Date.now() - t);
if (await p.evaluate(() => fetch('assets/library/index.json').then(r => r.ok).catch(() => false))) for (let i = 0; i < RUNS; i++) {
  add('Bibliothek laden (aus Cache)', await p.evaluate(async i => { const L = await import(`./src/core/library.js?${i}`); const t = performance.now(); await L.loadLibrary(); return performance.now() - t; }, i));
  add('Bibliothek durchsuchen', await p.evaluate(async () => { const L = await import('./src/core/library.js'); await L.loadLibrary(); const q = ['row', 'bankdrücken', 'db curl', 'squat']; const t = performance.now(); for (const x of q) L.searchLibrary(x); return (performance.now() - t) / q.length; }));
}
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log(`CPU ${CPU}x gebremst, 150 ms Latenz, 1.6 Mbit/s, ${data.exercises.length} Übungen, ${data.set_log.length} Sätze, ${RUNS} Läufe${root ? `, ${root}` : ''}`);
for (const [k, v] of Object.entries(res)) console.log(`${k.padEnd(44)} ${med(v).toFixed(med(v) < 10 ? 1 : 0).padStart(6)}   (${Math.min(...v).toFixed(0)}–${Math.max(...v).toFixed(0)})`);
await b.close(); srv.closeAllConnections?.(); srv.close();
