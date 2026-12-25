// Übungsbibliothek in der Oberfläche: Suche, Detail, Übernahme in die eigene Liste. Daten und Suche lädt core/library.js bei Bedarf.
import { html, render, icon, sheet, toast } from './dom.js';
import { store } from '../core/app-store.js';
import { equipment } from '../core/coach.js';
import { GROUPS, MUSCLES, NEEDS, NEEDS_MORE, PATTERNS } from '../engine/taxonomy.js';
import { emptyFilter, facetCounts, groupRows, matches } from '../engine/filter.js';

let L = null;
/** Lädt Modul und Index einmal. Offline ohne früheren Abruf schlägt das fehl; der Aufrufer zeigt dann offlineNote. */
export const openLibrary = async () => { const m = await import('../core/library.js'); await m.loadLibrary(); L = m; return m; };
export const ready = () => !!L;
export const offlineNote = html`<p class="empty"><strong>Bibliothek nicht verfügbar</strong>Sie wird einmal aus dem Internet geladen und ist danach auch offline da.</p>`;

/** library_id → eigene Übung, damit nichts doppelt übernommen wird. */
let ownedFor = null, ownedMap = null;
export function owned() {
  const list = store.exercises(); if (list === ownedFor) return ownedMap;
  const m = new Map(); ownedFor = list; ownedMap = m;
  for (const e of list) { const id = e.meta?.library_id || L.matchExercise(e.name)?.id; if (id && !m.has(id)) m.set(id, e); }
  return m;
}
/** Bibliotheks-ID einer eigenen Übung: gespeichert oder über den Namen, sonst null. */
export const libraryId = ex => ex?.meta?.library_id || (ex && L?.matchExercise(ex.name)?.id) || null;
export const haveSet = () => new Set(equipment());
const has = (e, q = haveSet()) => e.needs.every(n => q.has(n));
/** Treffer einzeln, vorhandene Geräte zuerst. */
export function find(q, { filter = emptyFilter(), limit = 40 } = {}) {
  const have = haveSet(), all = L.searchLibrary(q, { limit: Infinity }).filter(e => matches(e, filter, have));
  return { rows: [...all.filter(e => has(e, have)), ...all.filter(e => !has(e, have))].slice(0, limit), total: all.length };
}
/** Katalog: Gerätevarianten zusammengefasst, je Übung vertreten durch die beste Variante, die mit den eigenen Geräten geht. */
export function catalog(q, filter) {
  const have = haveSet(), hit = L.searchLibrary(q, { limit: Infinity }), groups = groupRows(hit.filter(e => matches(e, filter, have)));
  if (!q) { // beim Stöbern zuerst, was mit den eigenen Geräten geht
    for (const g of groups) { const i = g.findIndex(e => has(e, have)); g.can = i >= 0; if (i > 0) g.unshift(...g.splice(i, 1)); }
    groups.sort((a, b) => b.can - a.can);
  }
  return { groups, counts: () => facetCounts(hit, filter, have, e => e.row) };
}
/** IDs eigener Übungen, die über Namen oder Alias der Bibliothek zum Suchtext passen («Bankdrücken» findet «DB Bench Press»). */
export function ownMatches(q) {
  const mine = owned();
  return new Set(L.searchLibrary(q, { limit: Infinity }).map(e => mine.get(e.id)?.id).filter(Boolean));
}
const label = e => (store.setting('libraryLang', 'de') === 'en' ? e.en : e.name);
const gearText = e => e.needs.map(n => NEEDS[n] || NEEDS_MORE[n] || n).join(', ');
const muscleText = e => (e.mobility ? 'Mobilität' : e.primary.map(g => GROUPS[g]).join(', ') || MUSCLES[e.anatomy[0]]?.[0] || PATTERNS[e.pattern]);
export const libRow = (e, { act = 'lib', mark = '' } = {}) => html`<button class="item" data-act="${act}" data-id="${e.id}"><span class="thumb"><ex-figure data-lib="${e.id}"></ex-figure></span><span class="grow"><span class="t">${label(e)}</span><span class="s" style="display:block">${muscleText(e)}${e.needs.length ? ` mit ${gearText(e)}` : ''}</span></span>${mark}</button>`;
/** Name ohne Geräteangabe, weil die Karte für alle Varianten steht. */
const plain = e => label(e).replace(/ \([^)]*\)$/, '');
export const libCard = (g, mine) => { const e = g[0]; return html`<button class="card" data-act="lib" data-id="${e.id}"><span class="card-fig"><ex-figure data-lib="${e.id}"></ex-figure>${g.some(x => mine.has(x.id)) ? html`<span class="card-mark">${icon('check', 16)}</span>` : ''}</span><span class="card-t">${g.length > 1 ? plain(e) : label(e)}</span><span class="card-s">${muscleText(e)}${g.length > 1 ? `, ${g.length} Varianten` : ''}</span></button>`; };

/** In die eigene Liste übernehmen. Rückgabe: ID der eigenen Übung, bei Bestand die vorhandene. */
export async function adopt(id) {
  const mine = owned().get(id);
  if (mine) {
    const arch = store.setting('archived', []);
    if (arch.includes(mine.id)) store.saveSetting('archived', arch.filter(x => x !== mine.id));
    return mine.id;
  }
  const row = L.toExercise(L.getEntry(id), { lang: store.setting('libraryLang', 'de') });
  await store.put('exercises', row);
  return row.id;
}
/** Anleitung zu einer eigenen Übung, falls sie eindeutig einem Bibliothekseintrag entspricht. */
export async function instructionsFor(ex) {
  try { await openLibrary(); const id = ex.meta?.library_id || L.matchExercise(ex.name)?.id; return id ? (await L.details(id))?.instructions || [] : []; } catch { return []; }
}
export function libSheet(id, { onAdopt } = {}) {
  let e = L.getEntry(id), mine;
  const variants = L.variantsOf(id), line = ([k, v]) => html`<div class="item slim"><span class="muted small" style="width:112px">${k}</span><span class="grow">${v}</span></div>`;
  const info = () => { mine = owned().get(e.id); const other = label(e) === e.en ? e.name : e.en; return html`<p class="note">${other === label(e) ? '' : other}</p>
      <button class="btn primary big" style="margin-top:16px" data-act="take">${mine ? 'In meiner Liste öffnen' : 'In meine Übungen übernehmen'}</button>
      <ol class="steps" aria-busy="true"></ol>
      <div class="list" style="margin-top:12px">${[['Hauptmuskeln', e.primary.map(g => GROUPS[g]).join(', ')], ['Nebenmuskeln', e.secondary.map(g => GROUPS[g]).join(', ')], ['Bewegung', PATTERNS[e.pattern]], ['Benötigt', gearText(e) || 'Nichts'], ['Anspruch', ['', 'Einfach', 'Mittel', 'Hoch'][e.difficulty] || '']].filter(x => x[1]).map(line)}</div>
      <h3 class="h2" style="margin-top:24px">Ähnliche Übungen</h3><div class="list">${[...L.substitutesOf(e.id, { limit: 40 })].filter(x => x.row !== e.row).sort((a, b) => has(b) - has(a)).slice(0, 5).map(x => libRow(x, { act: 'other' }))}</div>`; };
  const steps = () => { const ol = s.body.querySelector('.steps'), now = e.id; L.details(now).then(d => html`${d.instructions.map(t => html`<li>${t}</li>`)}`, () => html`<li>Die Anleitung ist offline noch nicht verfügbar.</li>`).then(h => { if (e.id === now) { render(ol, h); ol.removeAttribute('aria-busy'); } }); };
  const s = sheet({
    title: label(e), className: 'tall', content: html`<div class="media fig"><ex-figure data-live data-lib="${id}"></ex-figure></div>
      ${variants.length > 1 ? html`<div class="chips scroll" style="margin-top:12px" role="group" aria-label="Gerät">${variants.map(v => html`<button class="chip" data-act="variant" data-id="${v.id}" aria-pressed="${v.id === id}">${L.EQUIP[v.equip][0]}</button>`)}</div>` : ''}<div class="lib-info" style="margin-top:12px">${info()}</div>`,
    handlers: {
      take: async () => { const had = mine, own = await adopt(e.id); s.close(); if (!had) toast('Übung übernommen'); onAdopt?.(own); },
      other: b => { s.close(); libSheet(b.dataset.id, { onAdopt }); },
      variant: b => {
        e = L.getEntry(b.dataset.id); s.body.querySelectorAll('[data-act=variant]').forEach(x => x.setAttribute('aria-pressed', x === b)); s.el.querySelector('.sheet-head h2').textContent = label(e);
        s.body.querySelector('ex-figure').dataset.lib = e.id; render(s.body.querySelector('.lib-info'), info()); steps();
      },
    },
  });
  steps();
}
export const more = (shown, total) => (total > shown ? html`<button class="btn" style="width:100%;margin-top:12px" data-act="libMore">Weitere anzeigen (${total - shown})</button>` : '');
export const inList = icon('check', 18);
