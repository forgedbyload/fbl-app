// Übungsbibliothek in der Oberfläche: Suche, Detail, Übernahme in die eigene Liste. Daten und Suche lädt core/library.js bei Bedarf.
import { html, render, icon, sheet, toast } from './dom.js';
import { store } from '../core/app-store.js';
import { equipment } from '../core/coach.js';
import { GROUPS, NEEDS, NEEDS_MORE } from '../engine/taxonomy.js';

let L = null;
/** Lädt Modul und Index einmal. Offline ohne früheren Abruf schlägt das fehl; der Aufrufer zeigt dann offlineNote. */
export const openLibrary = async () => { const m = await import('../core/library.js'); await m.loadLibrary(); L = m; return m; };
export const ready = () => !!L;
export const offlineNote = html`<p class="empty"><strong>Bibliothek nicht verfügbar</strong>Sie wird einmal aus dem Internet geladen und ist danach auch offline da.</p>`;

/** library_id → eigene Übung, damit nichts doppelt übernommen wird. */
export function owned() {
  const m = new Map();
  for (const e of store.exercises()) { const id = e.meta?.library_id || L.matchExercise(e.name)?.id; if (id && !m.has(id)) m.set(id, e); }
  return m;
}
const has = e => { const q = new Set(equipment()); return e.needs.every(n => q.has(n)); };
/** Treffer, vorhandene Geräte zuerst; `mine` blendet den Rest aus. */
export function find(q, { region = '', mine = false, limit = 40 } = {}) {
  const all = L.searchLibrary(q, { limit: Infinity }).filter(e => (!region || e.regions.includes(region)) && (!mine || has(e)));
  const top = mine ? all : [...all.filter(has), ...all.filter(e => !has(e))];
  return { rows: top.slice(0, limit), total: all.length };
}
/** IDs eigener Übungen, die über Namen oder Alias der Bibliothek zum Suchtext passen («Bankdrücken» findet «DB Bench Press»). */
export function ownMatches(q) {
  const mine = owned();
  return new Set(L.searchLibrary(q, { limit: Infinity }).map(e => mine.get(e.id)?.id).filter(Boolean));
}
const label = e => (store.setting('libraryLang', 'de') === 'en' ? e.en : e.name);
export const libRow = (e, { act = 'lib', mark = '' } = {}) => html`<button class="item" data-act="${act}" data-id="${e.id}"><span class="grow"><span class="t">${label(e)}</span><span class="s" style="display:block">${e.mobility ? 'Mobilität' : e.primary.map(g => GROUPS[g]).join(', ')}${e.needs.length ? ` mit ${e.needs.map(n => NEEDS[n] || NEEDS_MORE[n] || n).join(', ')}` : ''}</span></span>${mark}</button>`;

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
  const e = L.getEntry(id), mine = owned().get(id), other = label(e) === e.en ? e.name : e.en;
  const s = sheet({
    title: label(e), content: html`<p class="note">${other}</p><ol class="steps" aria-busy="true"></ol>
      <div class="list" style="margin-top:12px">${[['Hauptmuskeln', e.primary.map(g => GROUPS[g]).join(', ')], ['Nebenmuskeln', e.secondary.map(g => GROUPS[g]).join(', ')], ['Benötigt', e.needs.map(n => NEEDS[n] || NEEDS_MORE[n] || n).join(', ') || 'Nichts'], ['Anspruch', ['', 'Einfach', 'Mittel', 'Hoch'][e.difficulty] || '']].filter(x => x[1]).map(([k, v]) => html`<div class="item slim"><span class="muted small" style="width:112px">${k}</span><span class="grow">${v}</span></div>`)}</div>
      <button class="btn primary big" style="margin-top:16px" data-act="take">${mine ? 'In meiner Liste öffnen' : 'In meine Übungen übernehmen'}</button>
      <h3 class="h2" style="margin-top:24px">Ähnliche Übungen</h3><div class="list">${[...L.substitutesOf(id, { limit: 30 })].sort((a, b) => has(b) - has(a)).slice(0, 5).map(x => libRow(x, { act: 'other' }))}</div>`,
    handlers: {
      take: async () => { const own = await adopt(id); s.close(); if (!mine) toast('Übung übernommen'); onAdopt?.(own); },
      other: b => { s.close(); libSheet(b.dataset.id, { onAdopt }); },
    },
  });
  const ol = s.body.querySelector('.steps');
  L.details(id).then(d => render(ol, html`${d.instructions.map(t => html`<li>${t}</li>`)}`), () => render(ol, html`<li>Die Anleitung ist offline noch nicht verfügbar.</li>`)).then(() => ol.removeAttribute('aria-busy'));
}
export const more = (shown, total) => (total > shown ? html`<button class="btn" style="width:100%;margin-top:12px" data-act="libMore">Weitere anzeigen (${total - shown})</button>` : '');
export const inList = icon('check', 18);
