// Prüft die Vorschau-Version: Start mit Beispieldaten, keine Verbindung nach aussen, eigener Speicher, offline nutzbar.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch } from '../browser.mjs';
import { buildPreview } from '../../tools/preview.mjs';
import { serve } from '../../tools/serve.mjs';
const { out } = buildPreview(), srv = await serve(8798, out), base = 'http://localhost:8798/';
const b = await launch(), ctx = await b.newContext({ viewport: { width: 412, height: 915 } }), page = await ctx.newPage();
const foreign = [], errors = [];
ctx.on('request', r => { if (!r.url().startsWith(base) && !/^(blob|data):/.test(r.url())) foreign.push(r.url()); });
page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(`${m.text()} ${m.location().url}`); });
try {
  await page.goto(base); await page.click('text=Mit Beispieldaten starten');
  await page.waitForSelector('text=Vorschau'); await page.click('[data-act=start]'); await page.click('.dock-ok'); await page.waitForSelector('.set.done');
  await page.waitForTimeout(800);
  assert.deepEqual(await page.evaluate(async () => (await indexedDB.databases()).map(d => d.name)), ['fbl-preview'], 'eigene Datenbank');
  await page.evaluate(() => navigator.serviceWorker.ready); // erst offline gehen, wenn die Figurdaten gespeichert sind, sonst entscheidet die Auslastung des Rechners
  // waitForFunction wartet nicht auf async-Funktionen, deshalb eine eigene Schleife
  const cached = () => page.evaluate(async () => (await Promise.all(['library/index.json', 'figures/koerper.json', 'figures/koerper.bin', 'figures/moves.json'].map(f => caches.match(`assets/${f}`)))).every(Boolean));
  for (const end = Date.now() + 15000; !(await cached());) { assert.ok(Date.now() < end, 'Figuren und Bibliothek liegen nach dem ersten Besuch im Offline-Speicher'); await page.waitForTimeout(60); }
  await ctx.setOffline(true); await page.reload(); await page.waitForSelector('.set.done');
  await page.evaluate(async () => (await import('./src/core/figures.js')).loadFigures()); // Figuren funktionieren offline
  await ctx.setOffline(false);
  const blocked = await page.evaluate(() => fetch('https://example.com/').then(() => 'offen', () => 'gesperrt'));
  assert.equal(blocked, 'gesperrt', 'Content-Security-Policy sperrt fremde Server');
  assert.deepEqual(foreign.filter(u => !u.startsWith('https://example.com')), [], 'keine Anfragen nach aussen');
  assert.ok((await page.evaluate(() => caches.keys())).every(k => k.startsWith('vorschau-')), 'eigener Cache-Name, auch wenn beide Fassungen auf derselben Adresse liegen');
  const sw = (await import('node:fs')).readFileSync(`${out}/sw.js`, 'utf8'); assert.ok(!/['`]fbl-/.test(sw), 'Vorschau fasst Caches der echten App nicht an');
  assert.deepEqual(errors.filter(e => !/example\.com|Content Security|ERR_INTERNET/.test(e)), []);
  // Update noch in der allerersten Sitzung: die Seite muss neu laden, sonst mischen sich alte und neue Module
  const c2 = await b.newContext(), p2 = await c2.newPage(), sw2 = `${out}/sw.js`;
  await p2.goto(base); await p2.click('text=Mit Beispieldaten starten'); await p2.waitForFunction(() => navigator.serviceWorker.controller);
  await p2.evaluate(() => { window.alt = true; });
  fs.writeFileSync(sw2, fs.readFileSync(sw2, 'utf8').replace(/VERSION = '[^']*'/, "VERSION = 'vorschau-test'"));
  await p2.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
  await p2.click('#toast button:has-text("Aktualisieren")'); await p2.waitForFunction(() => !window.alt);
  await p2.click('#nav a[href="#/analyse"]'); await p2.waitForSelector('.v-analyse .ring');
  console.log('✔ Vorschau: getrennt, ohne Aussenverbindung, offline nutzbar');
} finally { await b.close(); srv.close(); buildPreview(); }
