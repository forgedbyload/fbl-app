// Wochenplan A/B, Vorlagen, Archiv und Session-Editor.
import { html, render, on, icon, sheet, confirmSheet, toast } from '../dom.js';
import { store } from '../../core/app-store.js';
import { startWorkout } from '../active.js';
import { uid, normalizeGroups } from '../../core/workout.js';
import { sessionMinutes, week, workouts } from '../../core/coach.js';
import { MODES, DAYS, WEEKDAYS, modeTag, go, plural, thumb, pickExercises, autoTitle, weekdayShort, clock, showMedia } from '../common.js';
import { plannedVolume, volumeStatus } from '../../engine/volume.js';
import { GROUPS } from '../../engine/taxonomy.js';
import { fmt } from '../../engine/util.js';

let root, off, tab = null, edit = null;
const items = s => (s.exercise_ids || []).map(c => (typeof c === 'string' ? { exercise_id: c, sets: 3 } : { ...c, sets: c.sets || 3 }));
const save = s => store.put('sessions', s);

function syncAssignment() { // week_assignment der Übungen aus dem Plan ableiten (Badge in der Bibliothek)
  const use = new Map();
  for (const s of store.get('sessions')) if (s.week === 'A' || s.week === 'B') for (const c of items(s)) use.set(c.exercise_id, new Set([...(use.get(c.exercise_id) || []), s.week]));
  const rows = [];
  for (const e of store.get('exercises')) {
    const next = [...(use.get(e.id) || [])].sort();
    if (next.join() !== [...(e.week_assignment || [])].sort().join()) rows.push({ ...e, week_assignment: next.length ? next : null });
  }
  if (rows.length) store.putMany('exercises', rows);
}

const card = s => html`<a class="item" href="#/plan/${s.id}" data-mode="${s.dup_mode}"><span class="grow"><span class="t">${(s.title || 'Ohne Titel').replace(/^[^,]+,\s*/, '')}</span><span class="s" style="display:flex;gap:12px">${modeTag(s.dup_mode)}<span>rund ${sessionMinutes(s)} Min.</span></span></span>
  <button class="icon-btn" data-act="start" data-id="${s.id}" aria-label="${s.title} starten">${icon('play')}</button></a>`;

function list() {
  tab ??= week();
  const all = store.get('sessions'), ws = all.filter(s => s.week === tab), cw = week();
  const other = tab === 'TEMPLATE' || tab === 'ARCHIVE';
  render(root, html`<header class="top"><h1>Plan</h1><button class="icon-btn" data-act="new" aria-label="Neue Session">${icon('plus')}</button></header>
    <div class="seg" role="tablist">${[['A', 'Woche A'], ['B', 'Woche B'], ['TEMPLATE', 'Vorlagen'], ['ARCHIVE', 'Archiv']].map(([k, l]) => html`<button role="tab" data-act="tab" data-k="${k}" aria-selected="${String(k === tab)}">${l}</button>`)}</div>
    ${!other ? html`<div class="row-head" style="margin-top:8px"><p class="note">${cw === tab ? 'Diese Woche ist aktuell.' : `Aktuell ist Woche ${cw}.`}</p>${cw !== tab ? html`<button class="link small" data-act="makeCurrent">Zu Woche ${tab} wechseln</button>` : ''}</div>
      ${WEEKDAYS.map(d => { const ds = ws.filter(s => s.weekday === d); return html`<section class="plan-day"><h2>${DAYS[d]}</h2><button class="icon-btn" data-act="new" data-day="${d}" aria-label="Session am ${DAYS[d]} hinzufügen">${icon('plus', 20)}</button>${ds.length ? html`<div class="list">${ds.map(card)}</div>` : html`<p class="note">Frei</p>`}</section>`; })}
      ${ws.length ? volume(ws) : ''}`
    : ws.length ? html`<div class="list" style="margin-top:16px">${ws.map(card)}</div>` : html`<p class="empty">${tab === 'TEMPLATE' ? html`<strong>Noch keine Vorlagen</strong>Speichere ein Training beim Beenden oder im Zeitplaner als Vorlage.` : html`<strong>Das Archiv ist leer</strong>Entfernte Sessions landen hier und lassen sich wiederherstellen.`}</p>`}`);
}
function volume(ws) {
  const p = store.params(), v = plannedVolume({ sessions: ws, exMap: store.exMap(), params: p });
  const txt = { none: 'fehlt', under: 'unter Ziel', ok: 'im Ziel', over: 'über Ziel' };
  return html`<section class="block"><h2>Geplante Sätze pro Muskel</h2><div class="list">${Object.keys(GROUPS).filter(g => (p.priorities[g] ?? 1) > 0).map(g => { const st = volumeStatus(v[g].total, p.targets[g]); return html`<div class="item slim"><span class="grow">${GROUPS[g]}</span><span class="tnum">${fmt(v[g].total)}</span><span class="muted small" style="width:130px;text-align:right">${txt[st]} (${p.targets[g].join('–')})</span></div>`; })}</div></section>`;
}

function detail(id) {
  const s = edit || store.byId('sessions', id);
  if (!s) { go('plan'); return; }
  const it = items(s), isNew = !store.byId('sessions', s.id), flex = s.dup_mode === 'flexibility', dirty = !!edit;
  const m = store.params().modes[s.dup_mode];
  render(root, html`<header class="top sub"><button class="icon-btn" data-act="back" aria-label="Zurück">${icon('back')}</button><h1>${isNew ? 'Neue Session' : s.title || 'Session'}</h1>${isNew ? '' : html`<button class="icon-btn" data-act="more" aria-label="Weitere Aktionen">${icon('more')}</button>`}</header>
    <div class="stack loose" data-mode="${s.dup_mode}">
    ${s.week === 'A' || s.week === 'B' ? html`<div class="cols" style="gap:4px">${WEEKDAYS.map(d => html`<button class="chip day-chip" data-act="day" data-k="${d}" aria-pressed="${String(d === s.weekday)}" aria-label="${DAYS[d]}">${weekdayShort(d)}</button>`)}</div>` : ''}
    <div class="chips scroll">${Object.entries(MODES).map(([k, l]) => html`<button class="chip" data-act="mode" data-k="${k}" aria-pressed="${String(k === s.dup_mode)}">${l}</button>`)}</div>
    ${flex ? '' : html`<div class="row-head"><span class="note">Pause</span><span class="step"><button class="icon-btn" data-act="rest" data-d="-15" aria-label="Pause kürzer">${icon('minus', 20)}</button><output style="min-width:56px">${clock(s.rest_seconds || m.rest)}</output><button class="icon-btn" data-act="rest" data-d="15" aria-label="Pause länger">${icon('plus', 20)}</button></span></div>
      ${s.dup_mode === 'vol' ? html`<div class="row-head"><span class="note">Arbeitszeit</span><span class="step"><button class="icon-btn" data-act="work" data-d="-5" aria-label="Arbeitszeit kürzer">${icon('minus', 20)}</button><output style="min-width:56px">${s.work_seconds || m.work} s</output><button class="icon-btn" data-act="work" data-d="5" aria-label="Arbeitszeit länger">${icon('plus', 20)}</button></span></div>` : ''}`}
    </div>
    <section class="block"><div class="row-head"><h2>Übungen</h2><span class="note">${it.length ? `rund ${sessionMinutes(s)} Min.` : ''}</span></div>
    ${it.length ? html`<div class="ed">${it.map((c, i) => { const e = store.exMap().get(c.exercise_id), n = it[i + 1], linked = n && c.superset_group && n.superset_group === c.superset_group; return e ? html`
      <div class="ed-row ${c.superset_group ? 'in-ss' : ''}" data-i="${i}">${thumb(e, 'media')}<div class="grow"><b>${e.name}</b>
        <div class="ed-tools">${flex ? '' : html`<span class="step"><button class="icon-btn" data-act="sets" data-d="-1" aria-label="Weniger Sätze">${icon('minus', 18)}</button><output>${c.sets}</output><button class="icon-btn" data-act="sets" data-d="1" aria-label="Mehr Sätze">${icon('plus', 18)}</button></span>`}
        <button class="icon-btn" data-act="up" aria-label="Nach oben" ${i ? '' : html`disabled`}>${icon('up', 20)}</button><button class="icon-btn" data-act="down" aria-label="Nach unten" ${n ? '' : html`disabled`}>${icon('down', 20)}</button><button class="icon-btn" data-act="rm" aria-label="${e.name} entfernen">${icon('trash', 20)}</button></div></div></div>
      ${n && !flex ? html`<button class="ss-link" data-act="link" data-i="${i}" aria-pressed="${String(!!linked)}">${linked ? 'Supersatz, tippen zum Lösen' : 'Als Supersatz verbinden'}</button>` : ''}` : ''; })}</div>` : html`<p class="empty">Noch keine Übungen in dieser Session.</p>`}
    <button class="btn" style="width:100%;margin-top:12px" data-act="add">Übungen hinzufügen</button></section>
    <div class="sticky-foot">${dirty ? html`<button class="btn" data-act="cancel">${isNew ? 'Abbrechen' : 'Verwerfen'}</button><button class="btn primary" data-act="save">Session speichern</button>` : html`<button class="btn" data-act="fit">An Zeit anpassen</button><button class="btn primary" data-act="start" data-id="${s.id}">Training starten</button>`}</div>`);
}

let curId = null;
const change = fn => {
  const s = edit || { ...store.byId('sessions', curId) };
  s.exercise_ids = items(s); fn(s, s.exercise_ids); normalizeGroups(s.exercise_ids);
  s.exercise_ids = s.exercise_ids.map(({ superset_group: g, ...r }) => (g ? { ...r, superset_group: g } : r));
  edit = s; const y = scrollY; detail(curId); scrollTo(0, y);
};
const idx = el => +el.closest('[data-i]').dataset.i;
const copy = (s, over) => ({ ...s, id: uid(), created_at: new Date().toISOString(), ...over });

const H = {
  tab: el => { tab = el.dataset.k; list(); },
  makeCurrent: () => { const c = store.setting('week_cycle', {}), every = c.every || 6; store.saveSetting('week_cycle', { every, shift: ((c.shift || 0) + every) % (2 * every) }); toast(`Woche ${tab} ist jetzt aktuell`); },
  new: el => { const d = el.dataset.day || 'mo'; edit = { id: uid(), week: tab === 'ARCHIVE' ? 'TEMPLATE' : tab, weekday: d, dup_mode: 'hyper', exercise_ids: [], rest_seconds: null, work_seconds: null, title: null, created_at: new Date().toISOString() }; go(`plan/${edit.id}`); },
  start: (el, e) => { e.preventDefault(); startWorkout({ session: store.byId('sessions', el.dataset.id) }); },
  back: async () => { if (edit && !(await confirmSheet({ title: 'Änderungen verwerfen?', text: 'Die Änderungen an dieser Session sind noch nicht gespeichert.', confirm: 'Verwerfen', danger: true }))) return; edit = null; go('plan'); },
  cancel: () => { const isNew = !store.byId('sessions', curId); edit = null; if (isNew) go('plan'); else detail(curId); },
  save: async () => {
    const s = edit; if (!s.exercise_ids.length) { toast('Bitte zuerst eine Übung hinzufügen'); return; }
    s.title = autoTitle(s.dup_mode, s.exercise_ids.map(c => c.exercise_id)); edit = null;
    await save(s); syncAssignment(); toast('Session gespeichert'); detail(s.id);
  },
  day: el => change(s => { s.weekday = el.dataset.k; }),
  mode: el => change(s => { s.dup_mode = el.dataset.k; s.rest_seconds = null; s.work_seconds = null; }),
  rest: el => change(s => { s.rest_seconds = Math.max(15, Math.min(600, (s.rest_seconds || store.params().modes[s.dup_mode].rest) + +el.dataset.d)); }),
  work: el => change(s => { s.work_seconds = Math.max(10, Math.min(300, (s.work_seconds || store.params().modes.vol.work) + +el.dataset.d)); }),
  sets: el => change((s, l) => { const c = l[idx(el)], n = Math.max(1, Math.min(10, c.sets + +el.dataset.d)); l.forEach(x => { if (x === c || (c.superset_group && x.superset_group === c.superset_group)) x.sets = n; }); }),
  up: el => change((s, l) => { const i = idx(el); l.splice(i - 1, 0, l.splice(i, 1)[0]); }),
  down: el => change((s, l) => { const i = idx(el); l.splice(i + 1, 0, l.splice(i, 1)[0]); }),
  rm: el => change((s, l) => { l.splice(idx(el), 1); }),
  link: el => change((s, l) => {
    const i = idx(el), a = l[i], b = l[i + 1];
    if (a.superset_group && a.superset_group === b.superset_group) l.forEach((x, k) => { if (k > i && x.superset_group === a.superset_group) x.superset_group = `${x.superset_group}'`; });
    else { const g = a.superset_group || 'neu', old = b.superset_group; l.forEach(x => { if (x === a || x === b || (old && x.superset_group === old)) x.superset_group = g; }); const n = a.sets; l.forEach(x => { if (x.superset_group === g) x.sets = n; }); }
  }),
  media: el => showMedia(store.exMap().get(el.dataset.id)),
  add: async () => {
    const s = edit || store.byId('sessions', curId), ids = await pickExercises({ exclude: items(s).map(c => c.exercise_id), mode: s.dup_mode });
    if (ids.length) change((x, l) => ids.forEach(id => l.push({ exercise_id: id, sets: store.params().modes[x.dup_mode].sets })));
  },
  fit: () => go(`generator/${curId}`),
  more: () => {
    const s = store.byId('sessions', curId), used = workouts().filter(w => w.session_id === s.id).length, arch = s.week === 'ARCHIVE';
    const b = [['A', 'In Woche A kopieren'], ['B', 'In Woche B kopieren'], ['TEMPLATE', 'Als Vorlage kopieren']].filter(([k]) => k !== s.week);
    const m = sheet({ title: s.title || 'Session', content: html`<div class="menu"><button data-act="dup">Duplizieren</button>${b.map(([k, l]) => html`<button data-act="copy" data-k="${k}">${l}</button>`)}
      ${arch ? html`<button data-act="restore">In Woche A wiederherstellen</button>` : html`<button data-act="archive">Ins Archiv verschieben</button>`}${arch && !used ? html`<button class="bad" data-act="del">Endgültig löschen</button>` : ''}</div>${arch && used ? html`<p class="note">Diese Session gehört zu ${plural(used, 'Training', 'Trainings')} im Verlauf und bleibt deshalb im Archiv.</p>` : ''}`,
    handlers: {
      dup: () => { const c = copy(s); edit = null; save(c); m.close(); go(`plan/${c.id}`); toast('Session dupliziert'); },
      copy: el => { const c = copy(s, { week: el.dataset.k }); save(c); syncAssignment(); m.close(); tab = el.dataset.k; go(`plan/${c.id}`); toast('Session kopiert'); },
      archive: () => { save({ ...s, week: 'ARCHIVE' }); syncAssignment(); m.close(); go('plan'); toast('Ins Archiv verschoben', { label: 'Rückgängig', run: () => { save(s); syncAssignment(); } }); },
      restore: () => { save({ ...s, week: 'A' }); syncAssignment(); m.close(); toast('Session wiederhergestellt'); },
      del: async () => { m.close(); if (await confirmSheet({ title: 'Session löschen?', text: 'Sie wurde nie trainiert und wird endgültig entfernt.', confirm: 'Session löschen', danger: true })) { store.remove('sessions', s.id); go('plan'); } },
    } });
  },
};
export { syncAssignment };
export default {
  mount(el, [id]) {
    root = el; curId = id || null;
    if (edit && edit.id !== id) edit = null;
    const draw = () => (curId ? detail(curId) : list());
    draw(); on(root, H);
    off = store.on(w => { if ((w === 'sync' || w === 'sessions' || w === 'thumbs' || w === 'user_settings') && !edit) draw(); });
  },
  unmount() { off?.(); },
};
