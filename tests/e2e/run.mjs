// Browser-Tests der ganzen App gegen eine Supabase-Attrappe. Aufruf: npm run build:sw && npm run test:e2e
// Browser: siehe tests/browser.mjs. Alle Daten sind erfunden.
import assert from 'node:assert/strict';
import { GPU, launch } from '../browser.mjs';
import { serve } from '../../tools/serve.mjs';
import { fakeSupabase } from './server.mjs';
/** waitForFunction wartet bei asynchronen Bedingungen nicht auf «true»; deshalb hier selbst abfragen. */
async function until(page, fn, arg = null, { timeout = 15000 } = {}) {
  for (const end = Date.now() + timeout; ;) {
    if (await page.evaluate(fn, arg)) return;
    if (Date.now() > end) throw new Error('Bedingung nicht eingetreten');
    await page.waitForTimeout(60);
  }
}

const uuid = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const NAMES = [['DB Bench Press', ['chest'], 'horizontal_push'], ['DB Bent-Over Row', ['back'], 'horizontal_pull'], ['DB Overhead Press', ['shoulders'], 'vertical_push'], ['Goblet Squat', ['legs'], 'squat'], ['DB Romanian Deadlift', ['legs'], 'hip_hinge'], ['DB Bicep Curl', ['arms'], 'isolation'], ['DB Lateral Raise', ['shoulders'], 'isolation'], ['Plank', ['core'], 'isometrie']];
const DAYS = ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'], iso = d => new Date(Date.now() - d * 864e5);
const day = d => { const x = iso(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
function data() {
  const exercises = NAMES.map(([name, body_regions, p], i) => ({ id: uuid(i + 1), name, body_regions, movement_patterns: [p], muscle_groups_anatomical: [], dup_modes: ['kraft', 'hyper', 'vol'], week_assignment: ['A'], strength_weights: null, created_at: iso(100).toISOString() }));
  const sessions = DAYS.map((weekday, i) => ({ id: uuid(100 + i), week: 'A', weekday, dup_mode: 'hyper', title: 'Hypertrophie, Test', rest_seconds: 60, work_seconds: null, created_at: iso(90).toISOString(), exercise_ids: [{ exercise_id: uuid(1), sets: 2, superset_group: 'A' }, { exercise_id: uuid(2), sets: 2, superset_group: 'A' }, { exercise_id: uuid(3), sets: 1 }] }));
  const set_log = [], training_log = [];
  [20, 13].forEach((d, k) => {
    training_log.push({ id: uuid(200 + k), date: day(d), session_id: uuid(100), duration_minutes: 40, exercises_skipped: [], created_at: iso(d).toISOString() });
    [1, 2, 3].forEach((e, j) => [1, 2].forEach(n => set_log.push({ id: uuid(300 + k * 10 + j * 2 + n), exercise_id: uuid(e), session_id: uuid(100), session_date: day(d), set_number: n, total_sets_in_session: 2, weight_kg: 20, reps: 10, rir: null, equipment: 'dumbbell_2x', dup_mode: 'hyper', week: 'A', created_at: new Date(+iso(d) + n * 6e4 + j).toISOString() })));
  });
  return { exercises, sessions, set_log, training_log, app_state: [{ id: uuid(900), current_week: 'A' }] };
}

const PORT = 8791 + (process.argv[2] ? 1 + Math.floor(Math.random() * 60) : 0), server = await serve(PORT);
const browser = await launch(GPU);
let failed = 0, count = 0;
async function scenario(name, schema, fn) {
  // Aufruf: run.mjs [Namensteil] oder run.mjs --part 1/3 (für parallele Läufe)
  const part = process.argv[2] === '--part' && process.argv[3].split('/').map(Number);
  if (part ? count++ % part[1] !== part[0] - 1 : process.argv[2] && !name.includes(process.argv[2])) return;
  const fake = fakeSupabase(data(), { schema }), errors = [];
  const ctx = await browser.newContext({ viewport: { width: 380, height: 800 }, isMobile: true, hasTouch: true, locale: 'de-CH' });
  await ctx.route('https://*.supabase.co/**', fake.handle);
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  const go = async h => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(250); };
  const synced = () => until(page, async () => { const { store } = await import('./src/core/app-store.js'); return !store.status.pending && store.status.state === 'idle'; }, null, { timeout: 15000 });
  try {
    await page.goto(`http://localhost:${PORT}/`);
    await page.fill('[name=email]', 'test@example.com'); await page.fill('[name=password]', 'geheim'); await page.click('form .btn');
    await page.waitForSelector('.v-heute .week');
    await fn({ page, fake, ctx, go, synced });
    assert.deepEqual(errors, [], 'Fehler auf der Seite');
    console.log(`✔ ${name}`);
  } catch (e) { failed++; console.log(`✖ ${name}\n  ${e.message.split('\n').slice(0, 6).join('\n  ')}`); await page.screenshot({ path: `test-results/${name.replace(/\W+/g, '-')}.png` }).catch(() => {}); }
  await ctx.close();
}
const own = f => [...f.T.set_log.values()].filter(s => !s.id.startsWith('00000000'));

for (const schema of [1, 2]) await scenario(`Training offline, Neustart, Abgleich ohne Verlust (Schema ${schema})`, schema, async ({ page, fake, ctx, synced }) => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.click('[data-act=start]'); await page.waitForSelector('.dock-ok');
  await page.click('.dock-ok'); // Satz 1, online
  await page.waitForSelector('.set.done');
  fake.offline = true; await ctx.setOffline(true);
  await page.waitForTimeout(550); await page.click('.dock-ok');
  await page.reload(); // App wird beendet, während kein Netz da ist
  await page.waitForSelector('.dock-ok');
  assert.equal(await page.locator('.set.done').count(), 2, 'Sätze nach Neustart');
  await page.locator('.dock-v').first().click();
  await page.click('.rack button:text-is("22")'); await page.click('.grid-n button:text-is("9")');
  assert.equal(await page.locator('.rack [aria-pressed=true]').innerText(), '22');
  await page.click('.values [data-act=done]');
  for (let i = 0; i < 2; i++) { await page.waitForTimeout(550); await page.click('.dock-ok'); }
  await page.waitForSelector('.dock-end');
  await page.click('.dock [data-act=finish]'); await page.fill('#note', 'Gut gelaufen'); await page.click('[data-act=save]');
  await page.waitForSelector('.v-heute .week');
  assert.equal([...fake.T.training_log.values()].length, 2);
  fake.offline = false; await ctx.setOffline(false);
  await page.evaluate(async () => (await import('./src/core/app-store.js')).store.sync()); await synced();
  const s = own(fake);
  assert.equal(s.length, 5, 'Sätze auf dem Server'); assert.equal(fake.T.training_log.size, 3);
  assert.ok(s.some(x => x.weight_kg === 22 && x.reps === 9));
  assert.equal(s.every(x => 'workout_id' in x), schema === 2);
  await page.evaluate(async () => (await import('./src/core/app-store.js')).store.sync()); await synced();
  assert.equal(own(fake).length, 5, 'kein doppeltes Senden');
});

await scenario('Zeitplaner ändert den Plan nur nach Bestätigung', 2, async ({ page, fake, go, synced }) => {
  const before = JSON.stringify([...fake.T.sessions.values()]);
  await go('#/generator?min=30'); await page.waitForSelector('.gen-row');
  const n30 = await page.locator('.gen-row').count();
  for (let i = 0; i < 3; i++) await page.click('[data-act=min][data-d="-5"]');
  assert.ok(await page.locator('.gen-row').count() <= n30);
  const first = await page.locator('.gen-row').first().getAttribute('data-id');
  await page.locator('[data-act=swap]').first().click(); await page.click('[data-act=skip]'); await page.waitForTimeout(300);
  assert.equal(await page.locator(`.gen-row[data-id="${first}"]`).count(), 0, 'weggelassene Übung');
  await synced(); assert.equal(JSON.stringify([...fake.T.sessions.values()]), before, 'Plan unverändert');
  await page.click('[data-act=store]'); await page.click('[data-act=tpl]'); await page.waitForTimeout(1800); await synced();
  assert.equal([...fake.T.sessions.values()].filter(s => s.week === 'TEMPLATE').length, 1);
  await page.click('[data-act=start]'); await page.waitForSelector('.dock-ok');
});

await scenario('Plan bearbeiten, duplizieren, archivieren', 2, async ({ page, fake, go, synced }) => {
  await go(`#/plan/${uuid(100)}`);
  await page.locator('[data-act=sets][data-d="1"]').last().click(); await page.click('[data-act=save]');
  await page.waitForTimeout(200);
  await page.click('[data-act=more]'); await page.click('[data-act=dup]'); await page.waitForTimeout(500);
  const hash = await page.evaluate(() => location.hash);
  assert.ok(hash.startsWith('#/plan/') && !hash.includes(uuid(100)), `Kopie ist offen (${hash})`);
  await page.click('[data-act=more]'); await page.click('[data-act=archive]'); await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => location.hash), '#/plan');
  await page.waitForTimeout(1500); await synced();
  assert.equal(fake.T.sessions.size, 8); assert.equal([...fake.T.sessions.values()].filter(s => s.week === 'ARCHIVE').length, 1);
  assert.equal(fake.T.sessions.get(uuid(100)).exercise_ids[2].sets, 2);
});

await scenario('Übung anlegen, anheften, Verlauf korrigieren', 2, async ({ page, fake, go, synced }) => {
  await go('#/uebungen/neu'); await page.fill('[data-input=name]', 'Testheben');
  await page.click('[data-f=primary][data-k=glutes]'); await page.click('[data-act=save]'); await page.waitForSelector('h1:has-text("Testheben")');
  await page.click('[data-act=pin]');
  await go(`#/training/${uuid(200)}`); await page.waitForSelector('.log-row'); await page.locator('.log-v').first().click();
  await page.click('.grid-n button:text-is("12")'); await page.goBack(); await page.waitForTimeout(1800); await synced();
  assert.ok((await page.evaluate(() => location.hash)).includes('training/'), 'Zurück schliesst nur das Sheet');
  assert.equal([...fake.T.set_log.values()].filter(s => s.reps === 12).length, 1);
  assert.equal(fake.T.user_settings.get('pins').value.length, 1); assert.equal(fake.T.exercises.size, 9);
});

await scenario('Startseite mit angehefteter Übung, Rekord und laufendes Training', 2, async ({ page, go, synced }) => {
  await go(`#/uebungen/${uuid(1)}`); await page.click('[data-act=pin]'); await go('#/heute');
  assert.ok((await page.locator('#app').innerText()).includes('DB Bench Press'), 'angeheftete Übung sichtbar');
  await go(`#/uebungen/${uuid(1)}/bearbeiten`); await page.click('summary:has-text("Rekord")');
  await page.fill('[data-k=dumbbell_2x][data-f=personal_record]', '40'); await page.click('[data-act=save]');
  await page.waitForSelector('text=Rekord 40 kg');
  await go('#/heute'); await page.click('[data-act=start]'); await page.waitForSelector('.dock-ok'); await page.click('.dock-ok');
  await go(`#/uebungen/${uuid(3)}/bearbeiten`); await page.click('[data-act=del]'); await page.waitForSelector('#toast.show:has-text("laufenden Training")');
  const id = await page.evaluate(async () => (await import('./src/ui/active.js')).active.draft.id);
  await go(`#/training/${id}`); await page.waitForSelector('.dock-ok'); // laufendes Training wird nicht im Verlauf bearbeitet
  await page.evaluate(async x => { const { store } = await import('./src/core/app-store.js'); await store.remove('exercises', x); }, uuid(3));
  await page.reload(); await page.waitForSelector('.dock-ok'); assert.equal(await page.locator('.ex').count(), 2);
});

await scenario('Eigene Animation wird vollständig hochgeladen', 2, async ({ page, fake, go, synced }) => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await go(`#/uebungen/${uuid(2)}/bearbeiten`); await page.setInputFiles('input[type=file]', { name: 'a.png', mimeType: 'image/png', buffer: png });
  await page.waitForSelector('.small-media img'); await page.click('[data-act=save]'); await page.waitForTimeout(1800); await synced();
  const f = fake.files.get(uuid(2)); assert.equal(f.mime, 'image/png'); assert.ok(f.body.equals(png), 'Datei kommt unverändert an');
  // Zweites Gerät: lokale Kopie weg, die App lädt sie aus dem Dateispeicher
  assert.equal(await page.evaluate(async id => { const { store } = await import('./src/core/app-store.js'); const { remote } = await import('./src/core/api.js'); const m = await remote.media(id, 2); return m.mime + atob(m.data).length + !!store; }, uuid(2)), `image/png${png.length}true`);
});

await scenario('Zweites Fenster übernimmt, ohne Daten zu überschreiben', 2, async ({ page, ctx }) => {
  await page.click('[data-act=start]'); await page.waitForSelector('.dock-ok'); await page.click('.dock-ok'); await page.waitForTimeout(550); await page.click('.dock-ok');
  const p2 = await ctx.newPage(); await p2.goto(`http://localhost:${PORT}/`); await p2.click('text=Hier verwenden');
  await p2.waitForSelector('.dock-ok'); assert.equal(await p2.locator('.set.done').count(), 2);
  await page.waitForSelector('text=anderen Fenster offen');
});

await scenario('Archivierte Übungen werden nicht vorgeschlagen', 2, async ({ page, go }) => {
  await page.evaluate(async ids => { const { store } = await import('./src/core/app-store.js'); await store.saveSetting('archived', ids); }, [1, 2, 3].map(uuid));
  await go('#/generator?min=60'); await page.waitForSelector('.gen-row');
  const ids = await page.locator('.gen-row').evaluateAll(l => l.map(x => x.dataset.id)); assert.ok(!ids.some(i => [1, 2, 3].map(uuid).includes(i)));
});

await scenario('Werte im Dock: tippen, halten, Reserve, Vorschlag', 2, async ({ page }) => {
  await page.click('[data-act=start]'); await page.waitForSelector('.dock-ok');
  const v = i => page.locator('.dock-v b').nth(i).innerText();
  assert.deepEqual([await v(0), await v(1)], ['20', '10']);
  await page.click('.stepper >> nth=0 >> [data-step="1"]'); assert.equal(await v(0), '22', 'nächste vorhandene Hantel');
  assert.equal(await page.locator('.set .set-v').nth(2).innerText(), '22', 'folgender Satz übernimmt das Gewicht');
  const b = await page.locator('.stepper >> nth=1 >> [data-step="1"]').boundingBox();
  await page.mouse.move(b.x + 20, b.y + 20); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up();
  const held = +(await v(1)); assert.ok(held > 13, `Halten zählt weiter (${held})`); await page.waitForTimeout(250); assert.equal(+(await v(1)), held, 'stoppt beim Loslassen');
  await page.click('.dock-ok'); await page.click('.dock-rir [data-v="2"]'); await page.waitForSelector('.set.done .set-prev:has-text("RIR 2")'); assert.equal(await page.locator('.dock-rir').count(), 0);
});

await scenario('Doppeltipp bucht nur einen Satz, Haltezeit übersteht Neustart', 2, async ({ page, go }) => {
  await page.click('[data-act=start]'); await page.waitForSelector('.dock-ok');
  const twice = sel => page.evaluate(async s => { document.querySelector(s).click(); await new Promise(r => setTimeout(r, 120)); const b = document.querySelector(s); b?.click(); }, sel);
  // Erst tippen, wenn die Seite ruhig ist: Stockt sie beim Aufbau der Figur, liegen die Klicks real über der Sperre von 500 ms auseinander.
  await page.evaluate(async () => { for (let calm = 0, end = performance.now() + 10000; calm < 10 && performance.now() < end;) { const t = performance.now(); await new Promise(r => setTimeout(r, 50)); calm = performance.now() - t < 90 ? calm + 1 : 0; } });
  await twice('.dock-ok'); await page.waitForTimeout(300); assert.equal(await page.locator('.set.done').count(), 1);
  await page.waitForTimeout(400); await page.locator('.dock-v').first().click(); await page.waitForSelector('.sheet .btn.primary'); await page.waitForTimeout(400);
  const b = await page.locator('.sheet .btn.primary').boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(150); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(400); assert.equal(await page.locator('.set.done').count(), 2, 'auch nicht durch das schliessende Sheet');
  await page.click('text=Übung hinzufügen'); await page.fill('.sheet input[type=search]', 'plank'); await page.locator('.sheet [data-act=pick]').first().click(); await page.click('.picker-foot [data-act=done]');
  await page.waitForFunction(() => document.querySelectorAll('.ex').length === 4); await page.waitForTimeout(400);
  await page.evaluate(async () => { const A = await import('./src/ui/active.js'), it = A.active.draft.items.at(-1); it.sets[0].secs = 5; A.startTimer('work', 2, { key: it.key, set: it.sets[0].id }); });
  await page.waitForTimeout(300); await page.reload(); await page.waitForSelector('.dock-ok'); await page.waitForTimeout(2800);
  assert.equal(await page.locator('.ex').last().locator('.set.done').count(), 1, 'Haltezeit nach Neustart gebucht');
});

await scenario('Auswahl findet eigene Übungen über deutsche Namen, Archiviertes lässt sich zurückholen', 2, async ({ page, fake, go, synced }) => {
  await page.evaluate(async id => { const { store } = await import('./src/core/app-store.js'); store.saveSetting('archived', [id]); }, uuid(6));
  await go('#/heute'); await page.click('[data-act=start]'); await page.waitForSelector('.dock-ok'); await page.click('text=Übung hinzufügen');
  await page.fill('.sheet input[type=search]', 'seitheben'); await page.waitForSelector('.sheet [data-act=pick]:has-text("DB Lateral Raise")');
  await page.fill('.sheet input[type=search]', 'bizepscurl'); await page.click('.sheet [data-act=pick]:has-text("DB Bicep Curl")'); await page.click('.picker-foot [data-act=done]');
  await page.waitForFunction(() => document.querySelectorAll('.ex').length === 4); await page.waitForTimeout(1500); await synced();
  assert.equal(fake.T.exercises.size, 8, 'keine Doppelung'); assert.deepEqual(fake.T.user_settings.get('archived').value, []);
});

await scenario('Altes Schema, zweites Gerät: Bibliotheksübung behält Muskeln und Geräte', 1, async ({ page, fake, synced }) => {
  fake.T.exercises.set(uuid(50), { ...fake.T.exercises.get(uuid(1)), id: uuid(50), name: 'Bankdrücken (Kabelzug)' });
  await page.evaluate(async () => { const { store } = await import('./src/core/app-store.js'); await store.sync(); });
  await until(page, async id => { const { store } = await import('./src/core/app-store.js'); return store.exMap().get(id)?.m.needs.includes('anchor'); }, uuid(50), { timeout: 8000 }); await synced();
});

await scenario('Programm übernehmen: alter Plan im Archiv, Verlauf unverändert, rückgängig', 2, async ({ page, fake, go, synced }) => {
  const logs = JSON.stringify([...fake.T.set_log.values()]), old = [...fake.T.sessions.keys()], weeks = () => [...fake.T.sessions.values()].reduce((m, s) => ({ ...m, [s.week]: (m[s.week] || 0) + 1 }), {});
  const start = weeks();
  await go('#/plan'); await page.click('[data-k=TEMPLATE]'); await page.click('a[href="#/programm/ganz3"]'); await page.waitForSelector('.wg');
  await page.click('[data-act=adopt]'); await page.waitForSelector('.sheet'); assert.deepEqual(weeks(), start, 'vor der Bestätigung ändert sich nichts');
  await page.click('.sheet [data-act=ok]'); await page.waitForSelector('.plan-row:has-text("Ganzkörper schwer")'); await page.waitForTimeout(1800); await synced();
  assert.deepEqual(weeks(), { ARCHIVE: old.length, A: 3, B: 3 }); assert.ok(old.every(i => fake.T.sessions.has(i)), 'keine Session gelöscht');
  assert.equal(JSON.stringify([...fake.T.set_log.values()]), logs, 'Verlauf unverändert');
  assert.equal(await page.evaluate(async () => (await import('./src/core/coach.js')).week()), 'A');
  await page.click('#toast button'); await page.waitForTimeout(1800); await synced(); assert.deepEqual(weeks(), start, 'rückgängig stellt den alten Plan her');
  await go('#/analyse/verlauf'); await page.waitForSelector('.cal'); await page.locator('.cal [data-act=calDay]').last().click(); await page.waitForSelector('.cal-info a');
});

await scenario('Ziel setzen, Prognose sehen, auf dem zweiten Gerät abgleichen, entfernen', 2, async ({ page, fake, go, synced }) => {
  // Acht Trainings über sieben Wochen: genug für eine Prognose
  for (let k = 0; k < 8; k++) fake.T.set_log.set(uuid(700 + k), { ...[...fake.T.set_log.values()][0], id: uuid(700 + k), workout_id: null, session_id: null, session_date: day(52 - k * 7), weight_kg: 20 + k, reps: 8, created_at: iso(52 - k * 7).toISOString() });
  await page.reload(); await page.waitForTimeout(500); await synced(); await page.waitForTimeout(500);
  await go('#/analyse'); await page.click('a[href="#/ziel/neu"]'); await page.waitForSelector('h1:has-text("Neues Ziel")');
  await page.locator('a[href$="/setzen"]').first().click(); await page.waitForSelector('#fan svg');
  const v = +(await page.textContent('#gv')); await page.click('[data-act=step][data-d="1"]'); assert.equal(+(await page.textContent('#gv')), v + 1);
  await page.click('[data-act=save]'); await page.waitForSelector('.scen'); await page.waitForTimeout(1800); await synced();
  const saved = () => [...fake.T.user_settings.values()].find(r => r.id === 'goals')?.value || {};
  assert.equal(Object.values(saved())[0].value, v + 1, 'Ziel liegt auf dem Server');
  await page.reload(); await page.waitForSelector('.scen');
  await go('#/analyse'); await page.waitForSelector('.goal-row svg'); await page.click('.goal-row');
  await page.click('[data-act=menu]'); await page.click('.sheet [data-act=rm]'); await page.waitForTimeout(1800); await synced(); assert.deepEqual(saved(), {});
});

await scenario('Bibliothek: suchen, übernehmen, im Training ergänzen, offline', 2, async ({ page, fake, ctx, go, synced }) => {
  await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => navigator.serviceWorker.controller);
  await go('#/heute'); assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').filter(r => /assets\/(library|figures)/.test(r.name)).length), 0, 'Bibliothek und Figuren laden nicht beim Start');
  await go('#/uebungen'); await page.click('[data-act=tab][data-k=lib]'); await page.waitForSelector('.card');
  const total = () => page.evaluate(() => parseInt(document.querySelector('.total').textContent.replace(/\D/g, ''), 10)), all = await total(); assert.ok(all > 600, 'Varianten sind zusammengefasst');
  await page.click('.quick [data-k=chest]'); assert.ok(await total() < all); await page.click('[data-act=filter]'); await page.click('.facet [data-k=dumbbell]'); const n = parseInt(await page.textContent('.sheet [data-act=show]'), 10);
  await page.click('.sheet [data-act=show]'); await page.waitForTimeout(300); assert.equal(await total(), n, 'Zahl im Filter entspricht der Liste'); assert.equal(await page.textContent('.find-b .num'), '2');
  await page.click('[data-act=filter]'); await page.click('.sheet [data-act=reset]'); await page.click('.sheet [data-act=show]'); await page.waitForTimeout(300); assert.equal(await total(), all);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForFunction(() => document.querySelectorAll('.card').length > 24); await page.evaluate(() => scrollTo(0, 0)); // Liste wächst nach
  await page.fill('input[type=search]', 'goblet squat'); await page.waitForSelector('.card-mark');
  await page.locator('[data-act=lib]').first().click(); await page.click('.sheet [data-act=take]'); await page.waitForFunction(() => /uebungen\/0000/.test(location.hash)); // schon vorhanden, kein Duplikat
  assert.equal((await synced(), fake.T.exercises.size), 8);
  await go('#/uebungen'); await page.fill('input[type=search]', 'arnold press'); await page.locator('[data-act=lib]').first().click(); await page.waitForSelector('.steps li:nth-child(2)');
  await page.click('.sheet [data-act=take]'); await page.waitForSelector('#how:not([hidden])'); await page.waitForTimeout(1500); await synced();
  const neu = [...fake.T.exercises.values()].find(e => e.meta?.library_id); assert.ok(neu && neu.meta.primary.includes('front_delts')); assert.equal(fake.T.exercises.size, 9);
  await ctx.setOffline(true); fake.offline = true; await go('#/heute'); await page.reload(); await page.click('[data-act=start]'); await page.waitForSelector('.dock-ok');
  await page.click('text=Übung hinzufügen'); await page.fill('.sheet input[type=search]', 'kurzhantel curl'); await page.locator('[data-act=pickLib]').first().click(); await page.click('.picker-foot [data-act=done]');
  await page.waitForFunction(() => document.querySelectorAll('.ex').length === 4); await ctx.setOffline(false); fake.offline = false;
});

await scenario('3D-Figur: drehen, anhalten, Gerät wechseln, eigene Datei hat Vorrang, ohne WebGL Ersatz', 2, async ({ page, ctx, go }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await go(`#/uebungen/${uuid(1)}`);
  const image = () => page.evaluate(() => { const c = document.querySelector('ex-figure[data-live]').shadowRoot.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0, lit = 0; for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i]) | 0; if (d[i] > 90) lit++; } return { h, lit }; });
  await page.waitForFunction(() => document.querySelector('ex-figure[data-live]')?.shadowRoot.querySelector('canvas')?.width > 100); await page.waitForTimeout(500);
  const a = await image(); assert.ok(a.lit > 500, 'Figur ist gezeichnet'); assert.equal((await image()).h, a.h, 'steht bei reduzierter Bewegung');
  const b = await page.locator('ex-figure[data-live]').boundingBox(); await page.mouse.move(b.x + 80, b.y + 120); await page.mouse.down(); await page.mouse.move(b.x + 220, b.y + 130, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200);
  const c = await image(); assert.notEqual(c.h, a.h, 'gedreht'); await page.locator('ex-figure[data-live] button').click(); await page.waitForTimeout(400); assert.notEqual((await image()).h, c.h, 'spielt ab');
  await go('#/uebungen'); await page.click('[data-act=tab][data-k=lib]'); await page.fill('input[type=search]', 'bankdrücken'); await page.locator('.card').first().click(); await page.waitForSelector('.sheet [data-act=variant]');
  const t = await page.textContent('.sheet h2'); await page.locator('.sheet [data-act=variant][aria-pressed=false]').first().click(); assert.notEqual(await page.textContent('.sheet h2'), t); assert.equal(await page.locator('.sheet [data-act=variant][aria-pressed=true]').count(), 1);
  await page.goBack(); await page.waitForTimeout(300);
  await page.evaluate(async id => { const { store } = await import('./src/core/app-store.js'); store.saveSetting('own_media', [id]); }, uuid(1)); await go(`#/uebungen/${uuid(1)}`); await page.waitForSelector('.media:not(.fig)');
  await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...r) { return k === 'webgl2' ? null : g.call(this, k, ...r); }; });
  await page.reload(); await go(`#/uebungen/${uuid(2)}`); await page.waitForSelector('.media:not(.fig)'); await go('#/uebungen'); await page.waitForSelector('ex-figure[data-none]');
});

await scenario('Supersatz, Aufwärmen, Ersetzen im laufenden Training', 2, async ({ page, go }) => {
  await page.click('[data-act=start]'); await page.waitForSelector('.dock-ok');
  const menu = async (i, act) => { await page.locator('.ex [data-act=itemMenu]').nth(i).click(); await page.click(`.menu [data-act=${act}]`); await page.waitForTimeout(350); };
  const n = await page.locator('.set').count();
  await menu(0, 'warm'); assert.ok(await page.locator('.set').count() > n, 'Aufwärmsätze');
  await menu(0, 'drop'); await menu(2, 'swap'); await page.locator('.picker-top').waitFor();
  await page.locator('.rows .item').first().click(); await page.waitForTimeout(350);
  assert.equal(await page.locator('.ex h2:text-is("DB Overhead Press")').count(), 0, 'ersetzt');
  await menu(0, 'ss'); assert.equal(await page.locator('.ss-label').count(), 0, 'Supersatz gelöst');
  await menu(0, 'rest'); assert.equal(await page.locator('.grid-n.wide').count(), 1, 'zweites Sheet bleibt offen');
  await page.goBack(); await page.waitForTimeout(300);
  await page.click('.dock-ok'); await go('#/heute'); assert.equal(await page.locator('.wo-bar').count(), 1);
});

await scenario('Keine Ansicht läuft bei 380 px seitlich über, beide Themen', 2, async ({ page, go }) => {
  for (const theme of ['dark', 'light']) {
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
    for (const h of ['heute', 'plan', `plan/${uuid(100)}`, 'generator?min=45', 'uebungen', `uebungen/${uuid(1)}`, 'uebungen/neu', 'einstellungen', 'analyse', 'plan/vorlagen', 'programm/ganz3', 'programm/grundlagen', 'ziel/neu', 'analyse/fortschritt', 'analyse/muskeln', 'analyse/verlauf', `analyse/uebung/${uuid(1)}`, `training/${uuid(200)}`]) {
      await go(`#/${h}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${h} (${theme})`);
      assert.ok((await page.locator('#app').innerText()).length > 20, `${h} ist leer`);
    }
  }
});
await scenario('Analyse: Ring, Kurven mit Filter und Suche, Punktmatrix mit Lücken und Plan', 2, async ({ page, fake, go, synced }) => {
  const base = [...fake.T.set_log.values()][0];
  for (let k = 0; k < 8; k++) fake.T.set_log.set(uuid(700 + k), { ...base, id: uuid(700 + k), workout_id: null, session_id: null, session_date: day(52 - k * 7), weight_kg: 20 + k, reps: 8, created_at: iso(52 - k * 7).toISOString() });
  await page.reload(); await page.waitForTimeout(500); await synced(); await page.waitForTimeout(500);
  const lead = () => page.innerText('#lead'), name = fake.T.exercises.get(base.exercise_id).name;
  await page.route(/\/(analyse|analytics|tracking|stats)\.js/, r => r.abort('blockedbyclient')); await page.reload(); await synced(); // wie ein Werbeblocker
  await go('#/analyse'); await page.waitForSelector('.ring'); const text = await lead(); await page.click('[data-act=scenario][data-key=plan]'); assert.notEqual(await lead(), text);
  await go('#/analyse/fortschritt'); await page.click('[data-act=filter][data-key=all]'); await page.waitForSelector('.lifts'); const box = await page.locator('.lifts').boundingBox();
  await page.mouse.move(box.x + box.width - 2, box.y + 60); assert.match(await lead(), /[+−]\d+ %/); await page.waitForSelector('#lead a');
  await page.fill('[data-input=search]', name.slice(0, 8)); assert.ok((await page.textContent('.lifts')).includes(name)); await page.fill('[data-input=search]', 'zzzz'); assert.match(await lead(), /Noch keine Kurve/);
  await go('#/analyse/muskeln'); await page.waitForSelector('.dotmap .muscle'); await page.waitForTimeout(700);
  const orange = () => page.evaluate(() => { const c = document.querySelector('.dotmap canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 2] < 90) n++; return n; });
  assert.equal(await orange(), 0, 'der heutige Stand enthält nichts Vorausberechnetes');
  await page.click('[data-act=view][data-key=gaps]'); await page.locator('[data-act=add]').first().click(); await page.waitForTimeout(700); assert.match(await lead(), /Schliesst \d+ % der Lücke/); assert.ok(await orange() > 50);
  await page.locator('.muscle[data-key=chest] path').first().click(); assert.match(await lead(), /Brust: .*obere/s); await page.click('#lead [data-act=group]'); await page.waitForSelector('.sheet #trend svg'); await page.goBack(); await page.waitForTimeout(300);
  await page.locator('.muscle[data-key=back]').focus(); await page.keyboard.press('Enter'); assert.match(await lead(), /Rücken/); assert.equal(await page.evaluate(() => document.activeElement.dataset.key), 'back', 'Fokus bleibt auf dem Muskel');
  await page.click('details[data-open=numbers] summary'); await page.click('[data-act=rolling]'); assert.ok(await page.locator('details[data-open=numbers] .ranges').isVisible(), 'Bereich bleibt offen');
});
await scenario('Doppeltipp löscht kein Training, Zurück bleibt nicht hängen', 2, async ({ page, go, fake }) => {
  const n = fake.T.training_log.size;
  await go('#/analyse/verlauf'); await go(`#/training/${uuid(200)}`); await page.waitForSelector('[data-act=rm]');
  const b = page.locator('[data-act=rm]'); await b.scrollIntoViewIfNeeded(); await b.click();
  await page.waitForTimeout(260); // zweiter Tipp genau auf die Bestätigung
  const box = await page.locator('.sheet [data-act=ok]').boundingBox(); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.sheet [data-act=ok]').count(), 1, 'Rückfrage ist noch offen');
  await page.click('.sheet [data-act=ok]'); await page.waitForTimeout(1800);
  assert.equal(fake.T.training_log.size, n - 1);
  await go('#/plan'); await go('#/training'); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => location.hash), '#/heute');
  await page.goBack(); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => location.hash), '#/plan', 'Zurück führt weiter');
});

await scenario('Zeitplaner behält Anpassungen, Bestwert folgt der Korrektur, Bereiche bleiben offen', 2, async ({ page, go }) => {
  await go('#/generator?min=30'); await page.waitForSelector('.gen-row');
  for (let i = 0; i < 4; i++) await page.click('[data-act=min][data-d="5"]');
  await go('#/programm/grundlagen'); await page.goBack(); await page.waitForSelector('.gen-row');
  assert.ok((await page.locator('#app').innerText()).includes('50'), 'Minuten bleiben');
  await go('#/einstellungen'); await page.click('summary.h2');
  await page.locator('.num-row button').last().click(); await page.waitForTimeout(100);
  assert.ok(await page.locator('.num-row').last().isVisible(), 'Trainingslogik bleibt offen');
  await go('#/heute'); await page.click('[data-act=start]'); await page.waitForSelector('.dock-ok');
  const { best, after } = await page.evaluate(async () => {
    const A = await import('./src/ui/active.js'), it = A.active.draft.items[0], s = it.sets[0];
    s.weight = 90; s.reps = 5; A.completeSet(it, s); const best = !!s.pr; A.editSet(it, s, 'weight', 2); return { best, after: !!s.pr };
  });
  assert.deepEqual({ best, after }, { best: true, after: false });
});
await scenario('Ziel ohne Eintrag führt nicht in eine Schleife', 2, async ({ page, go }) => {
  await go('#/analyse'); await go(`#/ziel/${uuid(1)}`); await page.waitForTimeout(200); await page.goBack(); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => location.hash), '#/analyse');
});
await scenario('Kontowechsel nimmt keine fremden Daten mit, Passwort ändern', 2, async ({ page, go, fake, synced }) => {
  await go('#/einstellungen'); await page.click('[data-act=password]');
  const fill = async (o, n) => { await page.fill('#pwOld', o); await page.fill('#pwNew', n); await page.fill('#pwNew2', n); await page.click('.sheet [data-act=ok]'); await page.waitForTimeout(300); };
  await fill('falsch', 'neues-passwort-1'); assert.match(await page.innerText('#pwErr'), /bisherige/); assert.equal(fake.password, undefined);
  await fill('geheim', 'kurz'); assert.match(await page.innerText('#pwErr'), /10 Zeichen/);
  await fill('geheim', 'neues-passwort-1'); assert.equal(fake.password, 'neues-passwort-1'); await page.waitForTimeout(400);
  // Noch nicht übertragene Änderung von Konto 1, danach meldet sich Konto 2 an
  fake.offline = true;
  await page.evaluate(async () => { const { store } = await import('./src/core/app-store.js'); await store.saveSetting('pins', ['geheim-von-konto-1']); const a = await import('./src/app.js'); a.showLogin(); });
  fake.offline = false;
  const signIn = async () => { await page.fill('[name=email]', 'zwei@example.com'); await page.fill('[name=password]', 'geheim'); await page.click('form .primary'); await page.waitForSelector('.sheet [data-act=ok]'); };
  await signIn(); await page.click('.sheet [data-act=__close]'); await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => Object.values(localStorage).some(v => v.includes('zwei@'))), false, 'Abbruch meldet nicht um');
  Object.values(fake.T).forEach(t => t.clear()); // Konto 2 ist auf dem Server leer
  await signIn(); await page.click('.sheet [data-act=ok]'); await page.waitForSelector('.setup'); await synced();
  assert.equal(await page.evaluate(async () => (await import('./src/core/app-store.js')).store.get('set_log').length), 0);
  assert.ok(Object.values(fake.T).every(t => t.size === 0), 'nichts von Konto 1 übertragen');
});
await scenario('Neues Konto: Plätze, Geräte wählen, Plan steht bereit', 2, async ({ page, fake, synced }) => {
  await page.evaluate(async () => (await import('./src/app.js')).showLogin()); await page.click('#toSignup');
  await page.waitForFunction(() => /3 Plätze/.test(document.querySelector('#seats')?.textContent));
  await page.fill('[name=email]', 'test@example.com'); await page.fill('[name=password]', 'ein-langes-passwort'); await page.click('form .primary');
  await page.waitForFunction(() => /schon ein Konto/.test(document.querySelector('#loginErr').textContent));
  Object.values(fake.T).forEach(t => t.clear()); await page.fill('[name=email]', 'neu@example.com'); await page.click('form .primary');
  await page.waitForSelector('.setup'); assert.ok(await page.isDisabled('#create'));
  await page.click('[data-k=kettlebell]'); await page.click('[data-k=barbell]'); await page.click('[data-k=kettlebell]'); await page.click('[data-k=kettlebell]');
  await page.click('[data-k=barbell]'); await page.click('[data-k=kettlebell]'); await page.check('[data-extra=bench]'); assert.ok(await page.isDisabled('#create'), 'Bank allein genügt nicht');
  await page.click('[data-k=barbell]'); await page.click('[data-k=kettlebell]'); assert.ok(await page.isChecked('[data-extra=bench]'));
  await page.click('#create'); await page.waitForSelector('.v-heute .week'); await synced();
  assert.equal(fake.T.sessions.size, 6); assert.ok(fake.T.exercises.size > 60); assert.deepEqual(fake.T.user_settings.get('equipment').value.sort(), ['barbell', 'bench', 'kettlebell']);
  assert.ok([...fake.T.sessions.values()].every(s => s.exercise_ids.length >= 3 && s.exercise_ids.every(i => fake.T.exercises.has(i.exercise_id))));
  assert.ok([...fake.T.exercises.values()].every(e => e.meta.needs.every(n => ['barbell', 'bench', 'kettlebell'].includes(n))));
  await page.reload(); await page.waitForSelector('.v-heute .week'); assert.equal(await page.locator('.setup').count(), 0, 'Auswahl kommt nur einmal');
  fake.seats = 0; await page.evaluate(async () => (await import('./src/app.js')).showLogin()); await page.click('#toSignup');
  await page.waitForFunction(() => /vergeben/.test(document.querySelector('#seats').textContent)); assert.ok(await page.isDisabled('form .primary'));
});
await scenario('Abgleich lädt nur Geändertes und bemerkt Löschungen', 2, async ({ page, fake, synced }) => {
  await synced(); const sync = () => page.evaluate(async () => { const { store } = await import('./src/core/app-store.js'); await store.sync(); return store.get('set_log').length; });
  for (const t of Object.values(fake.T)) for (const r of t.values()) r.updated_at = '2026-01-01T00:00:00.000Z';
  const [s, last] = [...fake.T.set_log.values()]; last.updated_at = '2026-02-01T00:00:00.000Z';
  await sync(); fake.pulls.length = 0; const n = await sync(); assert.deepEqual(fake.pulls, [], 'nichts geändert, nichts geladen');
  s.reps = 77; s.updated_at = new Date().toISOString(); await sync();
  assert.deepEqual(fake.pulls, ['set_log neu 2']);
  assert.equal(await page.evaluate(async id => (await import('./src/core/app-store.js')).store.byId('set_log', id).reps, s.id), 77);
  fake.T.set_log.delete(s.id); assert.equal(await sync(), n - 1);
});
await browser.close(); server.close();
console.log(failed ? `${failed} fehlgeschlagen` : 'Alle Browser-Tests bestanden'); process.exit(failed ? 1 : 0);
