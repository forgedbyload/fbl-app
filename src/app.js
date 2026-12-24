// Einstieg: Anmeldung, Router, Navigationsleiste, laufendes Training, Service Worker.
import { store } from './core/app-store.js';
import { auth } from './core/api.js';
import { html, render, on, icon, sheetPop, toast, haptics, confirmSheet } from './ui/dom.js';
import { active, elapsed, remaining } from './ui/active.js';
import { clock } from './ui/common.js';
import { syncAssignment } from './core/coach.js';
import { importJson } from './core/export.js';
import { PREVIEW } from './config.js';
import { localDate } from './engine/util.js';

const VIEWS = {
  heute: () => import('./ui/views/heute.js'), plan: () => import('./ui/views/plan.js'), generator: () => import('./ui/views/generator.js'),
  analyse: () => import('./ui/views/analyse.js'), uebungen: () => import('./ui/views/uebungen.js'), einstellungen: () => import('./ui/views/einstellungen.js'),
  training: () => import('./ui/views/training.js'), protokoll: () => import('./ui/views/protokoll.js'), programm: () => import('./ui/views/programm.js'), ziel: () => import('./ui/views/ziel.js'),
};
const TABS = [['heute', 'Heute', 'today'], ['plan', 'Plan', 'plan'], ['analyse', 'Analyse', 'chart'], ['uebungen', 'Übungen', 'dumbbell']];
const main = document.getElementById('app'), nav = document.getElementById('nav'), bar = document.getElementById('bar');
let view = null, current = '', seq = 0;
const scroll = new Map();

async function route() {
  if (!main.dataset.ready) return;
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const parts = path.split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch { return ''; } });
  let name = VIEWS[parts[0]] ? parts[0] : 'heute';
  if (name === 'training' && parts.length > 1) name = 'protokoll';
  const me = ++seq;
  let mod;
  try { mod = await VIEWS[name](); } catch { toast('Diese Ansicht konnte nicht geladen werden', { label: 'Neu laden', run: async () => { await store.flush(); location.reload(); } }); return; }
  if (me !== seq) return; // inzwischen weiter navigiert
  if (current) scroll.set(current, scrollY);
  view?.unmount?.();
  const root = document.createElement('div');
  root.className = `view v-${name}`;
  main.replaceChildren(root);
  view = mod.default; current = path;
  render(nav, TABS.map(([k, l, i]) => html`<a href="#/${k}" ${k === name || (k === 'plan' && ['generator', 'programm'].includes(name)) || (k === 'analyse' && ['protokoll', 'ziel'].includes(name)) ? html`aria-current="page"` : ''}>${icon(i)}${l}</a>`));
  drawBar(name);
  await view.mount(root, parts.slice(1), new URLSearchParams(query));
  scrollTo(0, scroll.get(path) || 0);
}
addEventListener('popstate', () => { sheetPop(); });
addEventListener('hashchange', route);

/** Leiste über der Navigation, solange ein Training läuft. */
function drawBar(name = current.split('/')[0]) {
  const d = active.draft, show = d && name !== 'training';
  document.body.classList.toggle('has-bar', !!show);
  render(bar, show ? html`<a class="wo-bar" href="#/training"><span class="grow"><b>${d.title}</b><span id="barTime"></span></span><span class="btn primary slim">Fortsetzen</span></a>` : '');
  tickBar();
}
function tickBar() {
  const el = document.getElementById('barTime');
  if (el) el.textContent = active.draft?.timer ? `Pause ${clock(Math.ceil(remaining()))}` : `Läuft seit ${clock(Math.floor(elapsed()))}`;
}
active.on(w => { if (w === 'tick') tickBar(); else if (w === 'end') drawBar(); });

function login(message = '') {
  nav.hidden = true; delete main.dataset.ready;
  view?.unmount?.(); view = null;
  render(main, html`<form class="login" data-act="none"><h1>FBL</h1><p class="muted">Melde dich einmal an. Danach funktioniert das Training auch ohne Internet.</p>
    <label class="field"><span>E-Mail</span><input class="input" type="email" name="email" autocomplete="username" required></label>
    <label class="field"><span>Passwort</span><input class="input" type="password" name="password" autocomplete="current-password" required></label>
    <p class="bad small" id="loginErr" role="alert">${message}</p><button class="btn primary big">Anmelden</button>${store.get('exercises').length ? html`<button type="button" class="btn big" id="loginBack">Ohne Anmeldung weiter</button>` : ''}</form>`);
  main.querySelector('#loginBack')?.addEventListener('click', start);
  main.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('.primary'), err = f.querySelector('#loginErr');
    btn.disabled = true; btn.textContent = 'Anmelden …'; err.textContent = '';
    try {
      const s = await auth.login(f.email.value.trim(), f.password.value);
      const before = await store.kv.get('userId');
      if (before && before !== s.user.id) { // anderes Konto: Daten des bisherigen vom Gerät entfernen, sonst landen sie beim neuen
        if (store.status.pending && !(await confirmSheet({ title: 'Konto wechseln?', text: 'Auf diesem Gerät liegen Änderungen des bisherigen Kontos, die noch nicht übertragen sind. Beim Wechsel gehen sie verloren.', confirm: 'Trotzdem wechseln', danger: true }))) { login(); return; }
        await store.wipe(); await store.kv.set('userId', s.user.id); auth.use(s);
        location.hash = ''; location.reload(); return;
      }
      await store.kv.set('userId', s.user.id); auth.use(s);
      btn.textContent = 'Daten werden geladen …';
      if (!(await store.sync()) && !store.get('exercises').length) throw Object.assign(new Error(store.status.error), { kind: 'offline' });
      start();
    } catch (x) {
      err.textContent = x.kind === 'offline' ? 'Keine Verbindung zum Server. Bitte Internet prüfen und erneut versuchen.' : x.status === 429 ? 'Zu viele Versuche. Bitte kurz warten.' : 'E-Mail oder Passwort stimmt nicht.';
      btn.disabled = false; btn.textContent = 'Anmelden';
    }
  });
}

/** Einstieg der Vorschau: keine Anmeldung, Daten bleiben auf diesem Gerät. */
function welcome() {
  nav.hidden = true;
  render(main, html`<div class="login"><h1>Vorschau</h1><p class="muted">Diese Version ist vom echten Trainingsprotokoll getrennt. Nichts, was du hier eingibst, verlässt dieses Gerät.</p>
    <button class="btn primary big" id="demo">Mit Beispieldaten starten</button><label class="btn big">Eigene Daten einlesen<input type="file" accept=".json,application/json" hidden></label><p class="bad small" role="alert"></p></div>`);
  const load = async text => { try { await importJson(store, text); start(); } catch (e) { main.querySelector('[role=alert]').textContent = e instanceof SyntaxError ? 'Die Datei ist kein gültiges JSON.' : e.message; } };
  main.querySelector('#demo').onclick = async () => load(JSON.stringify((await import('./core/demo.js')).demo()));
  main.querySelector('input').onchange = async e => load(await e.target.files[0].text());
}

function start() {
  main.dataset.ready = '1'; nav.hidden = false;
  route();
}
export const showLogin = login;

// Nur ein Fenster arbeitet mit den Daten, sonst überschreiben sich zwei offene Fenster gegenseitig.
let owner = false;
const APP = PREVIEW ? 'fbl-preview' : 'fbl-app';
const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel(APP) : null;
const hold = opt => new Promise(res => { navigator.locks.request(APP, opt, l => { if (!l) { res(false); return; } owner = true; res(true); return new Promise(() => {}); }); });
async function claim() {
  if (!navigator.locks || !channel) { owner = true; return true; }
  if (await hold({ ifAvailable: true })) return true;
  await new Promise(r => setTimeout(r, 400)); // Neuladen: vorherige Seite gibt die Sperre gerade frei
  return hold({ ifAvailable: true });
}
channel?.addEventListener('message', async e => { if (e.data === 'takeover' && owner) { await store.flush(); location.reload(); } });
function elsewhere() {
  render(main, html`<div class="login"><h1>FBL</h1><p>Die App ist schon in einem anderen Fenster offen.</p><button class="btn primary big">Hier verwenden</button></div>`);
  main.querySelector('button').addEventListener('click', async () => { const got = hold({}); channel.postMessage('takeover'); await got; await store.init(); run(); });
}

async function boot() {
  on(document.body, { login: () => login() });
  if (!(await claim())) { elsewhere(); return; }
  run();
}
async function run() {
  await active.restore();
  if (PREVIEW && !store.get('exercises').length) { welcome(); return; }
  if (!store.get('exercises').length && !auth.user()) { login(); return; }
  if (!store.get('exercises').length) { // angemeldet, aber noch keine lokalen Daten (erster Start nach dem Update)
    render(main, html`<div class="login"><h1>FBL</h1><p class="muted">Deine Daten werden auf dieses Gerät geladen …</p></div>`);
    if (!(await store.sync()) && !store.get('exercises').length) { login(store.status.state === 'offline' ? 'Keine Verbindung. Für den ersten Start wird Internet benötigt.' : 'Bitte neu anmelden.'); return; }
  } else store.sync();
  if (active.draft && !location.hash) location.hash = '#/training';
  start();
  navigator.storage?.persist?.();
}
store.on(w => { if (w === 'sessions') syncAssignment(); });
const applyHaptics = () => { haptics.on = store.setting('haptics', true); };
store.on(applyHaptics); applyHaptics();
// Vor Migration 002 kennt der Server das Feld meta nicht. Auf einem zweiten Gerät fehlen übernommenen Übungen dann Muskeln und Geräte.
store.on(async w => {
  if (w !== 'sync' || store.schema >= 2) return;
  const bare = store.exercises().filter(e => !e.meta && e.m.source === 'abgeleitet');
  if (!bare.length) return;
  try {
    const L = await import('./core/library.js'); await L.loadLibrary();
    const rows = bare.map(e => [store.byId('exercises', e.id), L.matchExercise(e.name)]).filter(([e, m]) => e && !e.meta && m).map(([e, m]) => ({ ...e, meta: L.toExercise(m).meta }));
    if (rows.length) store.putMany('exercises', rows);
  } catch { /* offline: beim nächsten Abgleich */ }
});
store.on(w => { if (w === 'status' && store.status.state === 'storage') toast('Speichern auf diesem Gerät fehlgeschlagen. Bitte Speicherplatz prüfen.'); });
addEventListener('online', () => { if (owner) store.sync(); });
let last = Date.now(), shownDay = localDate();
document.addEventListener('visibilitychange', () => {
  if (!owner) return;
  if (document.hidden) { if (store.status.pending) store.sync(); last = Date.now(); return; }
  if (Date.now() - last > 5 * 60000) store.sync();
  if (shownDay !== localDate()) { shownDay = localDate(); if (['', 'heute', 'plan'].includes(current) || current.startsWith('analyse')) route(); } // neuer Tag, neue Woche
});

if ('serviceWorker' in navigator && !/[?&]nosw/.test(location.search)) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const offer = w => toast('Eine neue Version ist bereit', { label: 'Aktualisieren', run: () => w.postMessage('skip') });
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
  }).catch(() => {});
  // Die erste Übernahme gehört zur Installation. Jede weitere ist ein Update: ohne Neuladen träfen alte Module auf neue.
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
}
boot();
