// Wiederverwendete Bausteine der Ansichten.
import { html, raw, render, icon, sheet, toast, settled } from './dom.js';
import { store } from '../core/app-store.js';
import { figure } from './figure.js';
import './figures.js';
import { openLibrary, ready, owned, ownMatches, find, libRow, adopt, haveSet } from './library.js';
import { rackFor } from '../core/coach.js';
import { fmt, parseDate, WEEKDAYS } from '../engine/util.js';
import { PARAMS } from '../engine/params.js';
import { countFilter, emptyFilter, facetCounts, matches } from '../engine/filter.js';
import { applyQuick, filterBar, filterSheet } from './filtersheet.js';
import { REGIONS } from '../engine/taxonomy.js';
import { PROGRAMS } from '../engine/programs.js';

export const MODES = Object.fromEntries(Object.entries(PARAMS.modes).map(([k, v]) => [k, v.label]));
export const DAYS = { mo: 'Montag', di: 'Dienstag', mi: 'Mittwoch', do: 'Donnerstag', fr: 'Freitag', sa: 'Samstag', so: 'Sonntag' };
export const modeTag = m => html`<span class="mode">${MODES[m] || m}</span>`;
export const go = path => settled(() => { location.hash = `#/${path}`; });
export const dateLong = s => parseDate(s).toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
export const dateShort = s => parseDate(s).toLocaleDateString('de-CH', { day: 'numeric', month: 'short', ...(s.slice(0, 4) !== String(new Date().getFullYear()) && { year: 'numeric' }) });
export const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.round(Math.max(0, s)) % 60).padStart(2, '0')}`;
export const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;

export function thumb(ex, act = '') {
  const inner = ex ? html`<ex-figure data-ex="${ex.id}"></ex-figure>` : icon('dumbbell', 22);
  return act ? html`<button class="thumb" data-act="${act}" data-id="${ex.id}" aria-label="Ausführung von ${ex.name} zeigen">${inner}</button>` : html`<span class="thumb">${inner}</span>`;
}
export function setText(s, tracking) {
  const reps = s.reps ?? '–', secs = s.secs ?? s.duration_seconds;
  if (tracking === 'time') return `${secs ?? '–'} s${s.weight ? ` mit ${fmt(s.weight)} kg` : ''}`;
  const w = s.weight ?? s.weight_kg;
  return w ? `${fmt(w)} × ${reps}` : `${reps} Wdh.`;
}
/** Grosse Ausführungsansicht: drehbare 3D-Figur, ohne passende Figur oder WebGL2 das gespeicherte Medium. */
export function fillMedia(el, ex) {
  el.classList.add('fig'); render(el, html`<ex-figure data-live data-ex="${ex.id}" label="${ex.name}"></ex-figure>`);
  el.firstChild.addEventListener('nofigure', () => { if (el.isConnected) { el.classList.remove('fig'); ownMedia(el, ex); } }, { once: true });
}
async function ownMedia(el, ex) {
  const f = figure(ex);
  render(el, store.thumb(ex.id) ? html`<img class="blur" src="${store.thumb(ex.id)}" alt="">` : f ? raw(f) : html`<p class="note">Lädt …</p>`);
  const url = await store.media(ex.id);
  if (!el.isConnected) return;
  if (url && store.mediaMime(ex.id)?.startsWith('video/')) { render(el, html`<video src="${url}" muted loop playsinline autoplay aria-label="Ausführung: ${ex.name}"></video>`); el.firstChild.play?.().catch(() => {}); }
  else if (url) render(el, html`<img src="${url}" alt="Ausführung: ${ex.name}">`);
  else if (f) render(el, html`${raw(f)}`);
  else { el.classList.toggle('none', !store.thumb(ex.id)); render(el, html`<p class="note">${store.thumb(ex.id) ? 'Die Animation ist noch nicht auf diesem Gerät. Mit Internetverbindung wird sie einmalig geladen.' : 'Für diese Übung ist noch keine Animation hinterlegt.'}</p>`); }
}
export function showMedia(ex) {
  const s = sheet({ title: ex.name, content: html`<div class="media"></div>${store.setting('notes', {})[ex.id] ? html`<p class="sheet-text" style="margin-top:12px">${store.setting('notes', {})[ex.id]}</p>` : ''}` });
  fillMedia(s.body.querySelector('.media'), ex);
}

/** Übungsauswahl mit Suche und Filter. Rückgabe: Liste von IDs (leer bei Abbruch). */
export function pickExercises({ title = 'Übungen hinzufügen', multi = true, exclude = [], suggested = [], mode = null } = {}) {
  return new Promise(res => {
    let q = '', filter = emptyFilter(), result = []; const sel = new Set();
    const archived = store.setting('archived', []), pool = store.exercises().filter(e => !exclude.includes(e.id)), all = pool.filter(e => !archived.includes(e.id));
    const rows = () => {
      const also = q.length > 1 && ready() ? ownMatches(q) : new Set();
      const have = haveSet(), fits = e => matches(e, filter, have) && (also.has(e.id) || q.split(/\s+/).every(w => e.name.toLowerCase().includes(w)));
      const hit = all.filter(fits), old = q.length > 1 ? pool.filter(e => archived.includes(e.id) && fits(e)) : [];
      const sug = !q && !countFilter(filter) ? suggested.map(s => ({ ...s, ex: store.exMap().get(s.exercise_id) })).filter(s => s.ex) : [];
      const row = (e, sub) => html`<button class="item" data-act="pick" data-id="${e.id}" aria-pressed="${sel.has(e.id)}">${thumb(e)}<span class="grow"><span class="t">${e.name}</span>${sub ? html`<span class="s" style="display:block">${sub}</span>` : ''}</span>${sel.has(e.id) ? icon('check') : ''}</button>`;
      return html`${sug.length ? html`<h3 class="h2" style="margin-top:12px">Passende Alternativen</h3><div class="list">${sug.map(s => row(s.ex, s.text))}</div><h3 class="h2" style="margin-top:20px">Alle Übungen</h3>` : ''}
        ${hit.length ? html`<div class="list">${hit.filter(e => !mode || (e.dup_modes || []).includes(mode)).map(e => row(e))}${mode ? hit.filter(e => !(e.dup_modes || []).includes(mode)).map(e => row(e, 'Nicht für diesen Modus markiert')) : ''}</div>` : q ? '' : html`<p class="empty">Keine Übung passt zu dieser Suche.</p>`}${old.length ? html`<h3 class="h2" style="margin-top:20px">Archiviert</h3><div class="list">${old.map(e => row(e, 'Wird wieder in deine Liste aufgenommen'))}</div>` : ''}${library(hit.length + old.length)}`;
    };
    // Bibliothek erst beim Suchen laden; offline ohne früheren Abruf bleibt es bei den eigenen Übungen
    let failed = false;
    const refresh = () => { if (s?.body.isConnected) render(s.body.querySelector('.rows'), rows()); };
    const library = own => {
      if (q.length < 2 && !countFilter(filter)) return '';
      if (failed) return own ? '' : html`<p class="empty">Keine eigene Übung passt. Die Bibliothek ist offline noch nicht verfügbar.</p>`;
      if (!ready()) { openLibrary().then(refresh, () => { failed = true; refresh(); }); return ''; }
      const mine = owned(), hit = find(q, { filter, limit: 60 }).rows.filter(e => !mine.has(e.id)).slice(0, 15);
      return hit.length ? html`<h3 class="h2" style="margin-top:20px">Aus der Bibliothek</h3><div class="list">${hit.map(e => libRow(e, { act: 'pickLib', mark: sel.has(`lib:${e.id}`) ? icon('check') : '' }))}</div>` : own ? '' : html`<p class="empty">Keine Übung passt zu dieser Suche.</p>`;
    };
    let s = null, busy = false;
    const setFilter = f => { filter = f; render(s.body.querySelector('.picker-top'), filterBar(filter, q)); refresh(); };
    const finish = async ids => {
      if (busy) return;
      busy = true; const out = [];
      for (const id of ids) out.push(id.startsWith('lib:') ? await adopt(id.slice(4)) : id);
      if (out.some(id => archived.includes(id))) store.saveSetting('archived', store.setting('archived', []).filter(x => !out.includes(x)));
      result = out; s.close();
    };
    const toggle = id => {
      if (!sel.delete(id)) sel.add(id);
      refresh();
      const b = s.body.querySelector('[data-act=done]'); b.disabled = !sel.size; b.textContent = sel.size ? `${plural(sel.size, 'Übung', 'Übungen')} hinzufügen` : 'Auswählen';
    };
    s = sheet({
      title, className: 'tall', onClose: () => res(result),
      content: html`<div class="picker-top">${filterBar(filter, '')}</div>
        <div class="rows">${rows()}</div>${multi ? html`<div class="picker-foot"><button class="btn primary big" data-act="done" disabled>Auswählen</button></div>` : ''}`,
      handlers: {
        q: el => { q = el.value.toLowerCase().trim(); render(s.body.querySelector('.rows'), rows()); },
        quick: el => setFilter(applyQuick(filter, el)),
        filter: () => openLibrary().then(m => filterSheet(filter, { onChange: setFilter, count: f => { const hit = m.searchLibrary(q, { limit: Infinity }), have = haveSet(); return { total: hit.filter(e => matches(e, f, have)).length, counts: facetCounts(hit, f, have) }; } }), () => toast('Die Filter brauchen einmal eine Internetverbindung.')),
        pick: el => {
          const id = el.dataset.id;
          if (!multi) { finish([id]); return; }
          toggle(id);
        },
        pickLib: async el => { if (multi) { toggle(`lib:${el.dataset.id}`); return; } finish([`lib:${el.dataset.id}`]); },
        done: () => finish([...sel]),
      },
    });
  });
}

/**
 * Hantelregal: Gewicht und Wiederholungen mit zwei Tipps, ohne Tastatur.
 * Schreibt selbst nichts: onChange(field, value) muss den Wert in `set` übernehmen.
 */
export function valueSheet({ ex, load, set, title, mode, onChange, onDone, doneLabel }) {
  const t = ex.m.tracking, rack = rackFor(load), v = set;
  const max = Math.max(20, (v.reps || 0) + 2);
  const view = () => html`
    <div class="vs-now"><b class="num">${t === 'time' ? `${v.secs ?? '–'} s` : v.weight ? fmt(v.weight, 2) : t === 'bodyweight' ? 'KG' : '–'}</b>${t === 'time' ? '' : html`<span>${v.weight ? 'kg' : ''} ×</span><b class="num">${v.reps ?? '–'}</b>`}
      ${set.prev ? html`<span class="vs-prev">Letztes Mal ${setText(set.prev, t)}</span>` : ''}</div>
    ${t === 'time' ? html`<h3 class="label">Sekunden</h3><div class="grid-n">${[10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90, 105, 120].map(n => html`<button data-act="set" data-f="secs" data-v="${n}" aria-pressed="${v.secs === n}">${n}</button>`)}</div>` : ''}
    <div class="row-head"><h3 class="label">${t === 'assisted' ? 'Unterstützung in kg' : t === 'weight' ? (/_2x$/.test(load) ? 'Gewicht pro Hantel' : 'Gewicht') : 'Zusatzgewicht'}</h3><button class="link small" data-act="other">Anderes Gewicht</button></div>
    <div class="rack">${t !== 'weight' ? html`<button data-act="set" data-f="weight" data-v="" aria-pressed="${!v.weight}">0</button>` : ''}${[...new Set([...rack, ...(v.weight ? [v.weight] : [])])].sort((a, b) => a - b).map(w => html`<button data-act="set" data-f="weight" data-v="${w}" aria-pressed="${v.weight === w}">${fmt(w, 2)}</button>`)}</div>
    ${t === 'time' ? '' : html`<h3 class="label">Wiederholungen</h3><div class="grid-n">${Array.from({ length: max }, (_, i) => i + 1).map(n => html`<button data-act="set" data-f="reps" data-v="${n}" aria-pressed="${v.reps === n}">${n}</button>`)}</div>`}
    <h3 class="label">Reserve in Wdh. (RIR), freiwillig</h3>
    <div class="cols">${[0, 1, 2, 3, 4].map(n => html`<button class="chip" data-act="set" data-f="rir" data-v="${n}" aria-pressed="${v.rir === n}">${n === 4 ? '4+' : n}</button>`)}</div>
    ${store.setting('rpe', false) ? html`<h3 class="label">RPE</h3><div class="cols">${[6, 7, 8, 9, 10].map(n => html`<button class="chip" data-act="set" data-f="rpe" data-v="${n}" aria-pressed="${v.rpe === n}">${n}</button>`)}</div>` : ''}
    ${onDone ? html`<button class="btn primary big" style="margin-top:20px" data-act="done">${doneLabel || 'Satz fertig'}</button>` : ''}`;
  const s = sheet({
    title, content: view(), className: 'values',
    handlers: {
      set: el => {
        const f = el.dataset.f, val = el.dataset.v === '' ? null : +el.dataset.v;
        const next = ['rir', 'rpe'].includes(f) && v[f] === val ? null : val;
        onChange(f, next); render(s.body, view());
        s.body.querySelector(`[data-f="${f}"][data-v="${el.dataset.v}"]`)?.focus({ preventScroll: true });
      },
      other: () => {
        const box = s.body.querySelector('.rack');
        render(box, html`<input class="input" inputmode="decimal" placeholder="kg" aria-label="Gewicht in kg" value="${v.weight ?? ''}" style="grid-column:1/-1" data-change="free">`);
        const i = box.querySelector('input'); i.focus(); i.select();
      },
      free: el => {
        const n = parseFloat(el.value.replace(',', '.'));
        if (el.value && !(n >= 0 && n <= 500)) { toast('Bitte ein Gewicht zwischen 0 und 500 kg eingeben'); return; }
        onChange('weight', el.value ? n || null : null); setTimeout(() => render(s.body, view()), 150); // erst nach dem Tipp neu zeichnen, der das Feld verlassen hat
      },
      done: (el, e) => { s.close(); onDone(e); },
    },
  });
  s.body.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
  return s;
}

/** Weiterleitung ohne Verlaufseintrag, damit «Zurück» nicht wieder auf der leeren Seite landet. */
export const redirect = path => settled(() => location.replace('#/' + path));

const DAY_NAMES = new Set(PROGRAMS.flatMap(x => x.plan.map(d => d.name)));
/** Titel nach einer Änderung: Trainings aus Programmen behalten ihren Namen. */
export function sessionTitle(session, mode, ids) {
  const name = (session?.title || '').replace(/^[^,]+,\s*/, '');
  return DAY_NAMES.has(name) ? `${MODES[mode]}, ${name}` : autoTitle(mode, ids);
}
export function autoTitle(mode, ids) {
  const r = [...new Set(ids.flatMap(id => store.exMap().get(id)?.body_regions || []))].map(k => REGIONS[k] || k);
  return [MODES[mode], ...r].join(', ');
}
export function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export const weekdayShort = d => DAYS[d].slice(0, 2);
export { WEEKDAYS };
