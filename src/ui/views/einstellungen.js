// Einstellungen: Darstellung, Training, Geräte, Abgleich, Daten, Trainingslogik.
import { html, render, on, icon, sheet, confirmSheet, toast } from '../dom.js';
import { store } from '../../core/app-store.js';
import { hasMove, loadFigures } from '../../core/figures.js';
import { libraryId, openLibrary } from '../library.js';
import { auth } from '../../core/api.js';
import { toJson, toCsv, importJson } from '../../core/export.js';
import { equipment, rackFor } from '../../core/coach.js';
import { download, plural, go } from '../common.js';
import { NEEDS, NEEDS_MORE } from '../../engine/taxonomy.js';
import { fmt, localDate } from '../../engine/util.js';
import { APP_VERSION, PREVIEW } from '../../config.js';

let root, off, loading = null;
const LABEL = { idle: 'Alles gesichert', syncing: 'Wird abgeglichen …', offline: 'Offline, Änderungen bleiben auf dem Gerät', login: 'Abgleich angehalten, bitte anmelden', error: 'Abgleich fehlgeschlagen', failed: 'Einzelne Einträge wurden abgelehnt', storage: 'Speichern auf dem Gerät fehlgeschlagen' };

/** Kompakter Hinweis im Kopfbereich – nur sichtbar, wenn etwas Aufmerksamkeit braucht. */
export function statusLine() {
  if (PREVIEW) return html`<a class="sync" href="#/einstellungen">Vorschau</a>`;
  const s = store.status;
  if (s.state === 'idle' || s.state === 'syncing') return '';
  return html`<a class="sync" href="#/einstellungen" aria-label="${LABEL[s.state]}">${s.state === 'offline' ? 'Offline' : s.state === 'login' ? 'Anmelden' : 'Abgleich prüfen'}</a>`;
}
const engine = (path, v) => { const e = structuredClone(store.setting('engine', {})); const [a, b] = path.split('.'); e[a] = { ...e[a], [b]: v }; return store.saveSetting('engine', e); };
const SW = [['autoscroll', 'Zum nächsten Satz scrollen', true], ['askRir', 'Nach der Reserve (RIR) fragen', true], ['rpe', 'Zusätzlich RPE erfassen', false], ['sound', 'Ton am Ende der Pause', true], ['haptics', 'Vibration', true], ['awake', 'Bildschirm im Training anlassen', true]];
const NUM = [
  ['progression.confirmSessions', 'Erfolgreiche Einheiten bis zur Steigerung', 1, 4, 1], ['progression.deloadPct', 'Gewicht reduzieren bei Rückschritt', 5, 20, 5, '%'],
  ['volume.secondaryCredit', 'Anrechnung für Nebenmuskeln', 0, 1, .25], ['planner.maxExercises', 'Höchstzahl Übungen pro Vorschlag', 3, 12, 1], ['planner.maxSetsPerMuscle', 'Höchstzahl Sätze pro Muskel und Training', 4, 14, 1], ['recovery.minReadiness', 'Mindesterholung für neue Belastung', .2, .9, .1],
];
const val = path => path.split('.').reduce((o, k) => o[k], store.params());

function draw() {
  const s = store.status, theme = localStorage.getItem('fbl-theme') || 'dark', user = auth.user(), p = store.params(), open = [...root.querySelectorAll('details')].map(x => x.open);
  render(root, html`<header class="top sub"><button class="icon-btn" data-act="back" aria-label="Zurück">${icon('back')}</button><h1>Einstellungen</h1></header>
    ${PREVIEW ? html`<section class="block" style="margin-top:0"><h2>Vorschau</h2><p class="note">Diese Version hat keinen Zugang zu deiner Datenbank. Alles bleibt auf diesem Gerät, getrennt von der echten App.</p><button class="btn danger" style="margin-top:12px" data-act="wipePreview">Vorschau zurücksetzen</button></section>` : html`<section class="block" style="margin-top:0"><h2>Abgleich</h2><p>${s.state === 'idle' && store.schema < 2 ? 'Gewichte und Wiederholungen gesichert, neue Angaben nur auf diesem Gerät' : LABEL[s.state]}${s.pending ? `, ${plural(s.pending, 'Änderung', 'Änderungen')} noch nicht übertragen` : ''}.</p><p class="note">${s.at ? `Zuletzt ${new Date(s.at).toLocaleString('de-CH', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Noch nie abgeglichen'}${user ? '' : '. Du bist abgemeldet.'}</p>
      ${s.error && ['error', 'storage'].includes(s.state) ? html`<p class="bad small">${s.error}</p>` : ''}${s.failed.map(f => html`<p class="bad small">${f.table}: ${f.message}</p>`)}
      ${store.schema < 2 ? html`<p class="hint"><span>Die Datenbank ist noch auf dem alten Stand. Haltezeiten, Notizen, Satzarten, RPE, Ziele, angeheftete Übungen und die Zuordnung von Muskeln und Geräten bleiben bis zur Migration nur auf diesem Gerät (siehe docs/datenbank.md).</span></p>` : ''}
      ${s.conflicts.length ? html`<button class="link small" data-act="conflicts">${plural(s.conflicts.length, 'Konflikt', 'Konflikte')} ansehen</button>` : ''}
      <div class="cols" style="margin-top:12px">${s.state === 'login' ? html`<button class="btn primary" data-act="login">Anmelden</button>` : html`<button class="btn" data-act="sync">Jetzt abgleichen</button>`}</div></section>`}
    <section class="block"><h2>Darstellung</h2><div class="seg">${[['dark', 'Dunkel'], ['light', 'Hell'], ['auto', 'Automatisch']].map(([k, l]) => html`<button data-act="theme" data-k="${k}" aria-pressed="${String(theme === k)}">${l}</button>`)}</div></section>
    <section class="block"><h2>Im Training</h2>${SW.map(([k, l, d]) => html`<label class="switch"><span>${l}</span><input type="checkbox" data-change="flag" data-k="${k}" ${store.setting(k, d) ? html`checked` : ''}></label>`)}
      ${'Notification' in globalThis ? html`<label class="switch"><span>Benachrichtigung am Ende der Pause</span><input type="checkbox" data-change="notify" ${Notification.permission === 'granted' ? html`checked disabled` : ''}></label>` : ''}</section>
    <section class="block"><h2>Meine Geräte</h2><div class="chips">${Object.entries(NEEDS).map(([k, l]) => html`<button class="chip" data-act="eq" data-k="${k}" aria-pressed="${String(equipment().includes(k))}">${l}</button>`)}</div>
      <details ${Object.keys(NEEDS_MORE).some(k => equipment().includes(k)) ? html`open` : ''}><summary class="link">Weitere Geräte</summary><div class="chips">${Object.entries(NEEDS_MORE).map(([k, l]) => html`<button class="chip" data-act="eq" data-k="${k}" aria-pressed="${equipment().includes(k)}">${l}</button>`)}</div></details>
      <label class="field" style="margin-top:16px"><span>Vorhandene Kurzhantel-Gewichte in kg</span><textarea class="input" data-change="rack" data-k="dumbbell">${rackFor('dumbbell_2x').join('  ')}</textarea></label>
      <label class="field" style="margin-top:12px"><span>Vorhandene Kettlebells in kg</span><input class="input" data-change="rack" data-k="kettlebell" value="${rackFor('kettlebell_1x').join('  ')}"></label>
      ${equipment().includes('barbell') ? html`<label class="field" style="margin-top:12px"><span>Langhantel, mögliche Gesamtgewichte in kg</span><textarea class="input" data-change="rack" data-k="barbell">${rackFor('barbell').join('  ')}</textarea></label>` : ''}</section>
    <section class="block"><h2>Übungsnamen aus der Bibliothek</h2><div class="seg">${[['de', 'Deutsch'], ['en', 'Englisch']].map(([k, l]) => html`<button data-act="lang" data-k="${k}" aria-pressed="${store.setting('libraryLang', 'de') === k}">${l}</button>`)}</div></section>
    <section class="block"><details><summary class="h2">Trainingslogik</summary><p class="note">Alle Vorschläge entstehen auf dem Gerät aus festen Regeln und deinem Verlauf. Die Werte sind Faustregeln und dürfen angepasst werden.</p>
      <div class="field" style="margin-top:12px"><span>Steigerung</span><div class="seg">${[['double', 'Wdh., dann Gewicht'], ['load', 'Gewicht'], ['reps', 'Wdh.']].map(([k, l]) => html`<button data-act="scheme" data-k="${k}" aria-pressed="${String(p.progression.scheme === k)}">${l}</button>`)}</div></div>
      ${NUM.map(([k, l, min, max, step, unit]) => html`<div class="row-head num-row"><span>${l}</span><span class="step"><button class="icon-btn" data-act="num" data-k="${k}" data-v="${Math.max(min, +(val(k) - step).toFixed(2))}" aria-label="${l} verringern">${icon('minus', 18)}</button><output>${fmt(val(k), 2)}${unit || ''}</output><button class="icon-btn" data-act="num" data-k="${k}" data-v="${Math.min(max, +(val(k) + step).toFixed(2))}" aria-label="${l} erhöhen">${icon('plus', 18)}</button></span></div>`)}
      <a class="link small" href="#/analyse/muskeln">Wochenziele pro Muskel ändern</a><br><button class="link small" data-act="resetEngine">Trainingslogik zurücksetzen</button>
      ${store.setting('excluded', []).length ? html`<br><button class="link small" data-act="excluded">Nie vorgeschlagene Übungen (${store.setting('excluded', []).length})</button>` : ''}</details></section>
    <section class="block"><h2>Daten</h2><p class="note">Dein Trainingsverlauf wird täglich auf dem Server gesichert und 30 Tage aufbewahrt. Eine eigene Kopie schadet trotzdem nicht.</p>
      <div class="stack" style="margin-top:12px"><button class="btn" data-act="json">Alles als JSON sichern</button><button class="btn" data-act="csv">Sätze als CSV exportieren</button><label class="btn">JSON-Sicherung einlesen<input type="file" accept=".json,application/json" data-change="import" hidden></label>
      <button class="btn" data-act="media" ${loading ? html`disabled` : ''}>${loading || 'Alle Animationen offline speichern'}</button></div></section>
    <section class="block">${PREVIEW ? '' : html`<h2>Konto</h2><p class="note">${user?.email || 'Nicht angemeldet'}</p>`}${user ? html`<div class="cols" style="margin-top:12px"><button class="btn" data-act="password">Passwort ändern</button><button class="btn danger" data-act="logout">Abmelden</button></div>` : ''}<p class="note" style="margin-top:20px">Version ${APP_VERSION}</p></section>`);
  root.querySelectorAll('details').forEach((x, k) => { if (k in open) x.open = open[k]; }); // Neuzeichnen klappt nichts zu
}
const H = {
  back: () => go('heute'),
  sync: () => store.sync({ full: true }),
  wipePreview: async () => { if (await confirmSheet({ title: 'Vorschau zurücksetzen?', text: 'Alle Trainings und Übungen in dieser Vorschau werden gelöscht. Deine echte App ist davon nicht betroffen.', confirm: 'Zurücksetzen', danger: true })) { await store.wipe(); location.hash = '#/heute'; location.reload(); } },
  theme: el => { localStorage.setItem('fbl-theme', el.dataset.k); const l = el.dataset.k === 'light' || (el.dataset.k === 'auto' && matchMedia('(prefers-color-scheme: light)').matches); document.documentElement.dataset.theme = l ? 'light' : 'dark'; document.querySelector('meta[name="theme-color"]').content = l ? '#ffffff' : '#000000'; draw(); },
  flag: el => store.saveSetting(el.dataset.k, el.checked),
  notify: async el => { const r = await Notification.requestPermission(); el.checked = r === 'granted'; if (r !== 'granted') toast('Benachrichtigungen sind im Browser blockiert'); },
  eq: el => { const k = el.dataset.k, e = equipment(); store.saveSetting('equipment', e.includes(k) ? e.filter(x => x !== k) : [...e, k]); },
  rack: el => {
    const v = [...new Set(el.value.split(/[\s;]+|,\s+/).map(x => parseFloat(x.replace(',', '.'))).filter(x => x > 0 && x <= 300))].sort((a, b) => a - b);
    store.saveSetting('rack', { ...store.setting('rack', {}), [el.dataset.k]: v }); toast(`${plural(v.length, 'Gewicht', 'Gewichte')} gespeichert`); el.value = v.join('  ');
  },
  lang: el => store.saveSetting('libraryLang', el.dataset.k),
  scheme: el => engine('progression.scheme', el.dataset.k),
  num: el => engine(el.dataset.k, +el.dataset.v),
  resetEngine: async () => { if (await confirmSheet({ title: 'Trainingslogik zurücksetzen?', text: 'Steigerung und Grenzwerte gelten wieder wie ausgeliefert. Wochenziele und Verlauf bleiben.', confirm: 'Zurücksetzen' })) store.saveSetting('engine', {}); },
  excluded: () => { const s = sheet({ title: 'Nie vorgeschlagen', content: html`<div class="list">${store.setting('excluded', []).map(id => html`<div class="item"><span class="grow">${store.exMap().get(id)?.name}</span><button class="btn slim" data-act="allow" data-id="${id}">Wieder erlauben</button></div>`)}</div>`, handlers: { allow: b => { store.saveSetting('excluded', store.setting('excluded', []).filter(x => x !== b.dataset.id)); s.close(); } } }); },
  json: () => download(`fbl-sicherung-${localDate()}.json`, toJson(store), 'application/json'),
  csv: () => download(`fbl-saetze-${localDate()}.csv`, toCsv(store), 'text/csv'),
  import: async el => { try { const n = await importJson(store, await el.files[0].text()); toast(n ? `${plural(n, 'Eintrag', 'Einträge')} ergänzt` : 'Alles war schon vorhanden'); } catch (e) { toast(e instanceof SyntaxError ? 'Die Datei ist kein gültiges JSON.' : e.message); } },
  media: async () => {
    const own = new Set(store.setting('own_media', [])); let ok = 0, fail = 0; loading = 'Lädt 3D-Figuren …'; draw();
    const [lib, fig] = await Promise.all([openLibrary().catch(() => null), loadFigures().catch(() => null)]), list = store.exercises();
    for (const [i, e] of list.entries()) { loading = `Lädt ${i + 1} von ${list.length} …`; const b = root.querySelector('[data-act=media]'); if (b) { b.disabled = true; b.textContent = loading; } if ((lib && fig && !own.has(e.id) && hasMove(libraryId(e))) || await store.hasMedia(e.id) || await store.media(e.id)) ok++; else fail++; }
    loading = null; draw(); toast(`${plural(ok, 'Animation', 'Animationen')} auf dem Gerät${fail ? `, ${fail} Übungen ohne` : ''}`);
  },
  conflicts: () => { const s = sheet({ title: 'Konflikte', content: html`<p class="sheet-text">Dieselbe Angabe wurde auf zwei Geräten geändert. Der Wert dieses Geräts gilt, der andere steht hier zum Nachsehen.</p><div class="list">${store.status.conflicts.slice(-30).reverse().map(c => html`<div class="item slim"><span class="grow small">${c.table}, ${c.field}</span><span class="small">${JSON.stringify(c.local)} statt ${JSON.stringify(c.server)}</span></div>`)}</div><button class="btn big" style="margin-top:16px" data-act="ok">Als gelesen markieren</button>`, handlers: { ok: () => { store.clearConflicts(); s.close(); } } }); },
  password: () => {
    const field = (id, label, ac) => html`<label class="field"><span>${label}</span><input class="input" type="password" id="${id}" autocomplete="${ac}"></label>`;
    const s = sheet({ title: 'Passwort ändern', content: html`<div class="stack">${field('pwOld', 'Bisheriges Passwort', 'current-password')}${field('pwNew', 'Neues Passwort, mindestens 10 Zeichen', 'new-password')}${field('pwNew2', 'Neues Passwort wiederholen', 'new-password')}<p class="bad small" id="pwErr" role="alert"></p><button class="btn primary big" data-act="ok">Passwort speichern</button></div>`, handlers: { ok: async b => {
      const v = x => s.body.querySelector('#' + x).value, err = s.body.querySelector('#pwErr');
      if (v('pwNew').length < 10) { err.textContent = 'Das neue Passwort braucht mindestens 10 Zeichen.'; return; }
      if (v('pwNew') !== v('pwNew2')) { err.textContent = 'Die beiden neuen Passwörter sind verschieden.'; return; }
      b.disabled = true; err.textContent = '';
      try { await auth.changePassword(v('pwOld'), v('pwNew')); s.close(); toast('Passwort geändert'); }
      catch (e) { err.textContent = e.kind === 'offline' ? 'Keine Verbindung zum Server.' : e.code === 'invalid_credentials' ? 'Das bisherige Passwort stimmt nicht.' : e.code === 'same_password' ? 'Das neue Passwort ist gleich wie das bisherige.' : e.code === 'weak_password' ? 'Das neue Passwort ist zu einfach.' : e.status === 429 ? 'Zu viele Versuche. Bitte kurz warten.' : 'Das Passwort konnte nicht geändert werden.'; b.disabled = false; }
    } } });
  },
  logout: async () => {
    if (store.status.pending) await store.sync();
    if (!(await confirmSheet({ title: 'Abmelden?', text: store.status.pending ? `${plural(store.status.pending, 'Änderung ist', 'Änderungen sind')} noch nicht übertragen und ginge verloren. Sichere sie vorher als JSON.` : 'Die Daten werden von diesem Gerät entfernt. Auf dem Server bleibt alles erhalten.', confirm: 'Abmelden', danger: true }))) return;
    await auth.logout(); await store.wipe(); location.hash = ''; location.reload();
  },
};
export default {
  mount(el) { root = el; draw(); on(root, H); off = store.on(w => { if (!document.activeElement?.matches?.('textarea,.input')) { const y = scrollY; draw(); scrollTo(0, y); } }); },
  unmount() { off?.(); },
};
