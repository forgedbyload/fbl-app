// Screenshots aller Hauptansichten mit erfundenen Daten. node tools/shots.mjs <Ausgabeordner> [--root <App-Ordner>] [--only name,…] [--w 412 --h 915] [--theme dark,light]
import path from 'node:path';
import fs from 'node:fs';
import { GPU, launch } from '../tests/browser.mjs';
import { serve } from './serve.mjs';
import { demo } from './preview-demo.js';
import { fakeSupabase } from '../tests/e2e/server.mjs';
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const out = process.argv[2], W = +opt('w', 412), H = +opt('h', 915), only = opt('only', '').split(',').filter(Boolean);
fs.mkdirSync(out, { recursive: true });
const d = demo(), port = 8860 + Math.floor(Math.random() * 30), server = await serve(port, path.resolve(opt('root', '.')));
const browser = await launch(GPU), ex = n => d.exercises.find(e => e.name === n).id;
const VIEWS = { heute: '#/heute', plan: '#/plan', session: `#/plan/${d.sessions[2].id}`, zeitplaner: '#/generator?min=40', uebungen: '#/uebungen', uebung: `#/uebungen/${ex('DB Bench Press')}`, formular: '#/uebungen/neu', fortschritt: '#/analyse/fortschritt', verlauf_uebung: `#/analyse/uebung/${ex('DB Bench Press')}`, muskeln: '#/analyse/muskeln', verlauf: '#/analyse/verlauf', programme: '#/plan/vorlagen', programm: '#/programm/oberunter4', grundlagen: '#/programm/grundlagen', ueberblick: '#/analyse', ziel: `#/ziel/${ex('DB Bench Press')}`, ziel_setzen: `#/ziel/${ex('DB Bench Press')}/setzen`, ziel_neu: '#/ziel/neu', protokoll: `#/training/${d.training_log.at(-1).id}`, einstellungen: '#/einstellungen' };
for (const theme of opt('theme', 'dark,light').split(',')) {
  const fake = fakeSupabase({ ...d, user_settings: d.user_settings.map(x => ({ ...x })) }, { schema: 2 }), ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'de-CH', serviceWorkers: 'block' });
  await ctx.route('https://*.supabase.co/**', fake.handle); await ctx.addInitScript(t => localStorage.setItem('fbl-theme', t), theme);
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('FEHLER', e.message));
  const shot = async n => { if (only.length && !only.includes(n)) return; await p.waitForTimeout(450); await p.screenshot({ path: path.join(out, `${n}-${theme}.png`) }); };
  await p.goto(`http://localhost:${port}/`); await p.waitForSelector('form.login'); await shot('anmeldung');
  await p.fill('[name=email]', 'a@example.com'); await p.fill('[name=password]', 'geheim'); await p.click('form .btn'); await p.waitForSelector('.v-heute'); await p.waitForTimeout(500);
  for (const [n, h] of Object.entries(VIEWS)) { if (only.length && !only.includes(n)) continue; await p.evaluate(x => { location.hash = x; }, h); await shot(n); }
  if (!only.length || only.some(x => x.startsWith('bibliothek'))) {
    await p.evaluate(() => { location.hash = '#/uebungen'; }); await p.click('[data-act=tab][data-k=lib]'); await p.waitForSelector('.card'); await p.waitForTimeout(1500); await shot('bibliothek');
    await p.click('[data-act=filter]'); await p.waitForSelector('.facet'); await shot('bibliothek_filter'); await p.click('.facet [data-k=chest]'); await p.click('.facet [data-k=dumbbell]'); await shot('bibliothek_filter2'); await p.click('[data-act=show]'); await p.waitForTimeout(1000); await shot('bibliothek_gefiltert');
    await p.locator('.card').first().click(); await p.waitForSelector('.steps li'); await p.waitForTimeout(1200); await shot('bibliothek_detail'); await p.goBack(); await p.waitForTimeout(300);
  }
  if (!only.length || only.some(x => x.startsWith('training'))) {
    await p.evaluate(async id => { const { store } = await import('./src/core/app-store.js'), { startWorkout } = await import('./src/ui/active.js'); startWorkout({ session: store.byId('sessions', id) }); }, d.sessions[2].id);
    await p.waitForSelector('.dock-ok'); await shot('training');
    await p.click('.dock-ok'); await p.waitForTimeout(700); await shot('training_pause');
    await p.locator('#items [data-act=edit]').nth(1).click(); await shot('training_werte'); await p.goBack(); await p.waitForTimeout(300);
    await p.locator('[data-act=finish]').first().click(); await shot('training_ende');
  }
  await ctx.close();
}
await browser.close(); server.close(); process.exit();
