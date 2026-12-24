// Übungsbibliothek: Liste, Detail, Anlegen und Bearbeiten.
import { html, render, on, icon, sheet, confirmSheet, toast } from '../dom.js';
import { store } from '../../core/app-store.js';
import { uid } from '../../core/workout.js';
import { setsOf } from '../../core/coach.js';
import { fmt } from '../../engine/util.js';
import { MODES, go, thumb, fillMedia, plural } from '../common.js';
import { editNote } from './training.js';
import { active } from '../active.js';
import { openLibrary, ready, offlineNote, owned, ownMatches, find, libRow, libSheet, instructionsFor, more, inList } from '../library.js';
import { GROUPS, REGIONS, PATTERNS, MUSCLES, LOADS, NEEDS, NEEDS_MORE, TRACKING, resolveMeta } from '../../engine/taxonomy.js';

let root, off, q = '', region = '', cur = null, tab = 'mine', onlyMine = false, limit = 40;
const archived = () => store.setting('archived', []);
const CATS = [
  ['Ganzkörper und Kombinationen', r => r.length > 1], ['Brust', r => r[0] === 'chest'], ['Rücken', r => r[0] === 'back'], ['Schultern', r => r[0] === 'shoulders'],
  ['Arme', r => r[0] === 'arms'], ['Beine', r => r[0] === 'legs'], ['Core', r => r[0] === 'core'], ['Mobilität', r => r[0] === 'mobility'], ['Ohne Zuordnung', () => true],
];
const libFailed = () => { if (tab === 'lib' && root.isConnected) render(root.querySelector('#rows'), offlineNote); };
function libRows() {
  if (!ready()) { openLibrary().then(() => { if (tab === 'lib' && !cur.length && root.isConnected) render(root.querySelector('#rows'), rows()); }, libFailed); return html`<p class="note" style="padding-top:24px">Bibliothek wird geladen …</p>`; }
  const mine = owned(), { rows: hit, total } = find(q, { region, mine: onlyMine, limit });
  return html`<div class="row-head" style="margin-top:16px"><span class="note">${plural(total, 'Übung', 'Übungen')}</span><button class="link small" data-act="onlyMine" aria-pressed="${onlyMine}">${onlyMine ? 'Alle Geräte zeigen' : 'Nur mit meinen Geräten'}</button></div>
    ${hit.length ? html`<div class="list">${hit.map(e => libRow(e, { mark: mine.has(e.id) ? inList : '' }))}</div>${more(hit.length, total)}` : html`<p class="empty"><strong>Nichts gefunden</strong>Prüfe die Schreibweise oder lege die Übung mit dem Plus selbst an.</p>`}`;
}
function rows() {
  if (tab === 'lib') return libRows();
  if (q.length > 1 && !ready()) openLibrary().then(() => { if (tab === 'mine' && q && !cur.length && root.isConnected) render(root.querySelector('#rows'), rows()); }, () => {});
  const also = q.length > 1 && ready() ? ownMatches(q) : new Set();
  const all = store.exercises().filter(e => !archived().includes(e.id) && (!region || (e.body_regions || []).includes(region)) && (also.has(e.id) || q.split(/\s+/).every(w => e.name.toLowerCase().includes(w))));
  if (!all.length) return html`<p class="empty"><strong>Keine eigene Übung gefunden</strong>Die Bibliothek enthält über tausend weitere.</p><button class="btn" data-act="tab" data-k="lib">In der Bibliothek suchen</button>`;
  const item = e => html`<a class="item" href="#/uebungen/${e.id}">${thumb(e)}<span class="grow"><span class="t">${e.name}</span><span class="s" style="display:block">${e.m.mobility ? 'Mobilität' : e.m.primary.map(g => GROUPS[g]).join(', ') || 'Ohne Muskelzuordnung'}</span></span>${e.week_assignment?.length ? html`<span class="muted small">${[...e.week_assignment].sort().join(' + ')}</span>` : ''}</a>`;
  if (q || region) return html`<div class="list">${all.slice(0, limit).map(item)}</div>${more(limit, all.length)}`;
  const seen = new Set(); let left = Math.max(limit, 120); // lange Listen in Portionen, damit die Ansicht sofort da ist
  const max = left;
  return html`${CATS.map(([l, test]) => {
    const full = all.filter(e => !seen.has(e.id) && test(e.body_regions || [])), g = full.slice(0, left); full.forEach(e => seen.add(e.id)); left -= g.length;
    return g.length ? html`<section class="block"><h2>${l}</h2><div class="list">${g.map(item)}</div></section>` : '';
  })}${more(max, all.length)}`;
}
function list() {
  render(root, html`<header class="top"><h1>Übungen</h1><a class="icon-btn" href="#/uebungen/neu" aria-label="Neue Übung">${icon('plus')}</a></header>
    <div class="seg" style="margin-bottom:12px">${[['mine', 'Meine'], ['lib', 'Bibliothek']].map(([k, l]) => html`<button data-act="tab" data-k="${k}" aria-pressed="${tab === k}">${l}</button>`)}</div>
    <input class="input" type="search" placeholder="Übung suchen" aria-label="Übung suchen" data-input="q" value="${q}">
    <div class="chips scroll" style="margin-top:12px">${[['', 'Alle'], ...Object.entries(REGIONS)].map(([k, l]) => html`<button class="chip" data-act="region" data-k="${k}" aria-pressed="${String(k === region)}">${l}</button>`)}</div>
    <div id="rows">${rows()}</div>${tab === 'mine' && archived().length ? html`<button class="link small" data-act="archive">Archivierte Übungen (${archived().length})</button>` : ''}`);
}
function detail(id) {
  const e = store.exMap().get(id);
  if (!e) { redirect('uebungen'); return; }
  const m = e.m, note = store.setting('notes', {})[id], pins = store.setting('pins', []), n = setsOf(id).length;
  const line = (k, v) => (v ? html`<div class="item slim"><span class="muted small" style="width:120px">${k}</span><span class="grow">${v}</span></div>` : '');
  render(root, html`<header class="top sub"><button class="icon-btn" data-act="back" aria-label="Zurück">${icon('back')}</button><h1>${e.name}</h1><button class="icon-btn" data-act="pin" aria-pressed="${String(pins.includes(id))}" aria-label="${pins.includes(id) ? 'Loslösen' : 'Anheften'}">${icon('pin')}</button><a class="icon-btn" href="#/uebungen/${id}/bearbeiten" aria-label="Bearbeiten">${icon('edit')}</a></header>
    <div class="media"></div>
    ${note ? html`<p class="ex-note" style="margin-top:16px">${note}</p>` : ''}
    <div class="cols" style="margin-top:16px"><a class="btn" href="#/analyse/uebung/${id}">Fortschritt</a><button class="btn" data-act="note">${note ? 'Notiz ändern' : 'Notiz'}</button></div>
    <section class="block" id="how" hidden><h2>Ausführung</h2><ol class="steps"></ol></section>
    <section class="block"><h2>Einordnung</h2><div class="list">
      ${line('Hauptmuskeln', m.primary.map(g => GROUPS[g]).join(', '))}${line('Nebenmuskeln', m.secondary.map(g => GROUPS[g]).join(', '))}
      ${line('Im Detail', (e.muscle_groups_anatomical || []).map(x => MUSCLES[x]?.[0] || x).join(', '))}${line('Bewegung', (e.movement_patterns || []).map(x => PATTERNS[x] || x).join(', '))}
      ${line('Gewicht', LOADS[m.load])}${line('Benötigt', m.needs.map(x => NEEDS[x] || NEEDS_MORE[x] || x).join(', '))}${line('Einseitig', m.unilateral ? 'Ja, Wiederholungen je Seite' : '')}${line('Modi', (e.dup_modes || []).map(x => MODES[x]).join(', '))}
    </div></section>
    ${e.strength_weights?.length ? html`<section class="block"><h2>Arbeitsgewicht und Rekord</h2><div class="list">${e.strength_weights.map(s => line(LOADS[s.type] || s.type, `${s.working_weight ? `${fmt(s.working_weight, 2)} kg` : '–'}, Rekord ${s.personal_record ? `${fmt(s.personal_record, 2)} kg` : '–'}`))}</div></section>` : ''}`);
  fillMedia(root.querySelector('.media'), e);
  instructionsFor(e).then(t => { const h = root.querySelector('#how'); if (t.length && h && cur[0] === id) { render(h.querySelector('ol'), html`${t.map(x => html`<li>${x}</li>`)}`); h.hidden = false; } });
}

// ── Formular ─────────────────────────────────────────
let form = null;
function openForm(id) {
  const e = id === 'neu' ? { id: uid(), name: '', dup_modes: ['hyper'], body_regions: [], movement_patterns: [], muscle_groups_anatomical: [], week_assignment: null, strength_weights: null, created_at: new Date().toISOString() } : store.byId('exercises', id);
  if (!e) { redirect('uebungen'); return; }
  const m = resolveMeta(e);
  form = { e: structuredClone(e), isNew: id === 'neu', media: null, own: e.meta || null, meta: { primary: [...m.primary], secondary: [...m.secondary], load: m.load, needs: [...m.needs], tracking: m.tracking, unilateral: m.unilateral, difficulty: m.difficulty, fatigue: m.fatigue }, touched: !!e.meta };
  drawForm();
}
const chips = (field, opts, sel) => html`<div class="chips">${Object.entries(opts).map(([k, l]) => html`<button type="button" class="chip" data-act="tog" data-f="${field}" data-k="${k}" aria-pressed="${String(sel.includes(k))}">${Array.isArray(l) ? l[0] : l}</button>`)}</div>`;
function drawForm() {
  const { e, meta } = form, y = scrollY, open = [...root.querySelectorAll('details')].map(x => x.open);
  render(root, html`<header class="top sub"><button class="icon-btn" data-act="back" aria-label="Zurück">${icon('back')}</button><h1>${form.isNew ? 'Neue Übung' : 'Übung bearbeiten'}</h1></header>
    <div class="stack loose">
    <label class="field"><span>Name</span><input class="input" data-input="name" value="${e.name}" placeholder="Zum Beispiel DB Romanian Deadlift" autocomplete="off"></label>
    <div class="field"><span>Ausführung (Video, GIF oder Bild, höchstens 3 MB)</span><div class="media small-media">${form.media?.mime.startsWith('video/') ? html`<video src="data:${form.media.mime};base64,${form.media.data}" muted loop autoplay playsinline></video>` : form.media ? html`<img src="data:${form.media.mime};base64,${form.media.data}" alt="Vorschau">` : store.thumb(e.id) ? html`<img src="${store.thumb(e.id)}" alt="">` : html`<p class="note">Ohne Datei zeigt die App nach Möglichkeit eine schematische Figur.</p>`}</div>
      <label class="btn">Datei auswählen<input type="file" accept="image/gif,image/webp,image/png,image/jpeg,image/avif,video/webm,video/mp4" data-change="file" hidden></label></div>
    <div class="field"><span>Hauptmuskeln (zählen als ganzer Satz)</span>${chips('primary', GROUPS, meta.primary)}</div>
    <div class="field"><span>Nebenmuskeln (zählen als halber Satz)</span>${chips('secondary', GROUPS, meta.secondary)}</div>
    <div class="field"><span>Körperregion</span>${chips('body_regions', REGIONS, e.body_regions || [])}</div>
    <div class="field"><span>Bewegungsmuster</span>${chips('movement_patterns', PATTERNS, e.movement_patterns || [])}</div>
    <div class="field"><span>Geeignet für</span>${chips('dup_modes', MODES, e.dup_modes || [])}</div>
    <div class="field"><span>Gewicht</span>${chips('load', LOADS, [meta.load])}</div>
    <div class="field"><span>Benötigtes Gerät</span>${chips('needs', { ...NEEDS, ...Object.fromEntries(meta.needs.filter(n => NEEDS_MORE[n]).map(n => [n, NEEDS_MORE[n]])) }, meta.needs)}</div>
    <div class="field"><span>Erfassung</span>${chips('tracking', TRACKING, [meta.tracking])}</div>
    <label class="switch"><span>Einseitig, Wiederholungen je Seite</span><input type="checkbox" data-change="uni" ${meta.unilateral ? html`checked` : ''}></label>
    <div class="field"><span>Wie stark ermüdet die Übung?</span><div class="seg">${[[.3, 'Wenig'], [.6, 'Mittel'], [.85, 'Stark']].map(([v, l]) => html`<button type="button" data-act="fat" data-v="${v}" aria-pressed="${String(Math.abs(meta.fatigue - v) <= .14)}">${l}</button>`)}</div></div>
    <details><summary class="link">Arbeitsgewicht und Rekord je Gerät</summary><div class="sw"><span></span><span class="note">Arbeit, kg</span><span class="note">Rekord, kg</span>${Object.entries(LOADS).filter(([k]) => /^(barbell|dumbbell|kettlebell)/.test(k)).map(([k, l]) => { const s = (e.strength_weights || []).find(x => x.type === k) || {}; return html`<span>${l}</span>${['working_weight', 'personal_record'].map(f => html`<input class="input" inputmode="decimal" data-change="sw" data-k="${k}" data-f="${f}" value="${s[f] ?? ''}" aria-label="${l}, ${f === 'personal_record' ? 'Rekord' : 'Arbeitsgewicht'} in kg">`)}`; })}</div></details>
    <details><summary class="link">Einzelne Muskeln (für die Detailansicht)</summary>${chips('muscle_groups_anatomical', MUSCLES, e.muscle_groups_anatomical || [])}</details>
    ${form.isNew ? '' : html`<button class="btn danger" data-act="del">${setsOf(e.id).length ? 'Übung archivieren' : 'Übung löschen'}</button>`}</div>
    <div class="sticky-foot"><button class="btn" data-act="back">Abbrechen</button><button class="btn primary" data-act="save">Übung speichern</button></div>`);
  root.querySelectorAll('details').forEach((x, i) => { x.open = !!open[i]; });
  scrollTo(0, y);
}
const b64 = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(file); });
/** Standbild aus der Mitte eines kurzen Videos, für die Listenansicht. */
async function videoFrame(file) {
  const v = document.createElement('video'), url = URL.createObjectURL(file), ev = n => new Promise((ok, no) => { v.addEventListener(n, ok, { once: true }); v.addEventListener('error', no, { once: true }); setTimeout(no, 8000); });
  try { v.muted = true; v.preload = 'auto'; const meta = ev('loadeddata'); v.src = url; await meta; if (v.duration > 15) throw new Error('lang'); const seek = ev('seeked'); v.currentTime = (v.duration || 0) / 2; await seek; return await createImageBitmap(v); }
  catch (e) { throw new Error(e?.message === 'lang' ? 'Das Video ist länger als 15 Sekunden. Schneide es zuerst im Media Studio.' : 'Dieses Video lässt sich nicht lesen.'); }
  finally { URL.revokeObjectURL(url); }
}
async function readMedia(file) {
  if (file.size > 3 * 1024 * 1024) throw new Error('Die Datei ist grösser als 3 MB. Verkleinere sie oder nutze «npm run media».');
  const video = file.type.startsWith('video/'), bmp = video ? await videoFrame(file) : await createImageBitmap(file).catch(() => { throw new Error('Diese Datei ist kein lesbares Bild.'); });
  const S = 200, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), k = Math.min(S / bmp.width, S / bmp.height);
  x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); x.drawImage(bmp, (S - bmp.width * k) / 2, (S - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
  return { mime: file.type, data: await b64(file), thumb: c.toDataURL('image/webp', .75) };
}
const H = {
  tab: el => { tab = el.dataset.k; limit = 40; list(); },
  onlyMine: () => { onlyMine = !onlyMine; limit = 40; list(); },
  libMore: () => { limit = Math.max(limit, tab === 'mine' && !q && !region ? 120 : 0) + 60; render(root.querySelector('#rows'), rows()); },
  lib: el => libSheet(el.dataset.id, { onAdopt: id => go(`uebungen/${id}`) }),
  q: el => { q = el.value.toLowerCase().trim(); limit = 40; render(root.querySelector('#rows'), rows()); },
  region: el => { region = el.dataset.k; limit = 40; list(); },
  back: () => { const f = form; form = null; go(cur[1] && f && !f.isNew ? `uebungen/${f.e.id}` : 'uebungen'); },
  pin: () => { const p = store.setting('pins', []), id = cur[0]; store.saveSetting('pins', p.includes(id) ? p.filter(x => x !== id) : [...p, id]); toast(p.includes(id) ? 'Nicht mehr angeheftet' : 'Übung angeheftet'); },
  note: () => editNote(store.exMap().get(cur[0])),
  name: el => { form.e.name = el.value; },
  sw: el => {
    const n = parseFloat(el.value.replace(',', '.')), v = n > 0 && n <= 500 ? n : null, { k, f } = el.dataset; el.value = v ?? '';
    const list = (form.e.strength_weights || []).map(x => ({ ...x })); let s = list.find(x => x.type === k);
    if (!s) list.push(s = { type: k, working_weight: null, personal_record: null });
    s[f] = v; const out = list.filter(x => x.working_weight || x.personal_record); form.e.strength_weights = out.length ? out : null;
  },
  uni: el => { form.meta.unilateral = el.checked; form.touched = true; },
  fat: el => { form.meta.fatigue = +el.dataset.v; form.touched = true; drawForm(); },
  file: async el => { try { form.media = await readMedia(el.files[0]); drawForm(); } catch (e) { toast(e.message); } },
  tog: el => {
    const f = el.dataset.f, k = el.dataset.k, meta = form.meta;
    if (f in meta) {
      form.touched = true;
      if (['load', 'tracking'].includes(f)) meta[f] = k;
      else { meta[f] = meta[f].includes(k) ? meta[f].filter(x => x !== k) : [...meta[f], k]; const o = { primary: 'secondary', secondary: 'primary' }[f]; if (o) meta[o] = meta[o].filter(x => !meta[f].includes(x)); }
      if (f === 'load' && k === 'bodyweight' && meta.tracking === 'weight') meta.tracking = 'bodyweight';
      if (f === 'load' && k !== 'bodyweight' && meta.tracking === 'bodyweight') meta.tracking = 'weight';
    } else { const a = form.e[f] || []; form.e[f] = a.includes(k) ? a.filter(x => x !== k) : [...a, k]; }
    drawForm();
  },
  save: async () => {
    const { e, meta } = form; e.name = e.name.trim();
    if (!e.name) { toast('Bitte einen Namen eingeben'); return; }
    if (store.get('exercises').some(x => x.id !== e.id && x.name.trim().toLowerCase() === e.name.toLowerCase())) { toast('Eine Übung mit diesem Namen gibt es schon'); return; }
    if (!meta.primary.length && !(e.dup_modes || []).every(m => m === 'flexibility')) { toast('Bitte mindestens einen Hauptmuskel wählen'); return; }
    if (form.touched || form.isNew) e.meta = { ...(form.own || {}), ...meta };
    await store.put('exercises', e);
    if (form.media) await store.setMedia(e.id, form.media);
    form = null; toast('Übung gespeichert'); go(`uebungen/${e.id}`);
  },
  del: async () => {
    if (active.draft?.items.some(i => i.exercise_id === form.e.id)) { toast('Diese Übung gehört zum laufenden Training. Beende es zuerst.'); return; }
    const e = form.e, has = setsOf(e.id).length, inPlan = store.get('sessions').filter(s => (s.week === 'A' || s.week === 'B') && (s.exercise_ids || []).some(c => (c.exercise_id || c) === e.id));
    if (!(await confirmSheet({ title: has ? 'Übung archivieren?' : 'Übung löschen?', text: `${has ? 'Dein Verlauf bleibt erhalten, die Übung wird nur ausgeblendet.' : 'Die Übung wurde nie trainiert und wird endgültig gelöscht.'}${inPlan.length ? ` Sie steht noch in ${inPlan.length} geplanten Sessions und wird dort entfernt.` : ''}`, confirm: has ? 'Übung archivieren' : 'Übung löschen', danger: !has }))) return;
    if (inPlan.length) store.putMany('sessions', inPlan.map(s => ({ ...s, exercise_ids: s.exercise_ids.filter(c => (c.exercise_id || c) !== e.id) })));
    if (has) store.saveSetting('archived', [...archived(), e.id]); else store.remove('exercises', e.id);
    form = null; go('uebungen');
  },
  archive: () => {
    const s = sheet({ title: 'Archivierte Übungen', content: html`<div class="list">${archived().map(id => html`<div class="item"><span class="grow">${store.exMap().get(id)?.name || 'Unbekannt'}</span><button class="btn slim" data-act="back" data-id="${id}">Wiederherstellen</button></div>`)}</div>`, handlers: { back: b => { store.saveSetting('archived', archived().filter(x => x !== b.dataset.id)); s.close(); } } });
  },
};
export default {
  mount(el, params) {
    root = el; cur = params; form = null;
    const draw = () => { if (form) return; if (!params.length) list(); else detail(params[0]); };
    if (params[0] === 'neu' || params[1] === 'bearbeiten') openForm(params[0] === 'neu' ? 'neu' : params[0]); else draw();
    on(root, H);
    off = store.on(w => { if (form || document.activeElement?.matches?.('.v-uebungen input')) return; if (['exercises', 'sync', 'user_settings'].includes(w) || (w === 'thumbs' && !params.length)) draw(); });
  },
  unmount() { off?.(); form = null; },
};
