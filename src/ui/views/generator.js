// Zeitplaner: verfügbare Minuten → begründeter Trainingsvorschlag. Rechnet bei jeder Änderung sofort neu.
import { html, render, on, icon, sheet, toast } from '../dom.js';
import { store } from '../../core/app-store.js';
import { startWorkout } from '../active.js';
import { uid } from '../../core/workout.js';
import { generate, substitutes, agenda, equipment, learn, sessionMinutes } from '../../core/coach.js';
import { MODES, DAYS, modeTag, go, plural, thumb, showMedia, pickExercises, autoTitle, sessionTitle, clock } from '../common.js';
import { GROUPS, NEEDS, NEEDS_MORE } from '../../engine/taxonomy.js';
import { addDays, fmt, localDate, weekStart } from '../../engine/util.js';
import { plannedVolume, weeklyVolume } from '../../engine/volume.js';
import { goalBars } from '../planview.js';

let root, st, plan;

function compute() {
  const base = st.baseId ? store.byId('sessions', st.baseId) : null;
  const p = store.params();
  plan = generate({
    minutes: st.min, base, mode: base ? 'adapt' : 'generate', dupMode: st.mode || base?.dup_mode || null,
    settings: { equipment: st.equipment, excluded: [...store.setting('excluded', []), ...st.excluded], locked: [...st.locked], priorities: { ...p.priorities, ...st.prio } },
  });
}

/** Stand der laufenden Woche und Beitrag des Vorschlags, nur für beteiligte Muskeln. */
function effect() {
  const params = store.params(), exMap = store.exMap(), from = weekStart(localDate());
  const done = weeklyVolume({ sets: store.get('set_log'), exMap, from, to: addDays(from, 6), params });
  const add = plannedVolume({ sessions: [{ dup_mode: plan.dupMode, week: 'A', weekday: 'mo', exercise_ids: plan.items }], exMap, params });
  return Object.keys(GROUPS).filter(g => add[g].total > 0).map(g => ({ label: GROUPS[g], before: done[g].total, add: add[g].total, target: params.targets[g] })).sort((a, b) => b.add - a.add);
}

function draw() {
  compute();
  const base = st.baseId && store.byId('sessions', st.baseId), y = scrollY;
  const custom = [st.mode && MODES[st.mode], ...Object.entries(st.prio).filter(([, v]) => v === 2).map(([g]) => GROUPS[g]), st.equipment.length < equipment().length && 'weniger Geräte', st.excluded.size && plural(st.excluded.size, 'Übung ausgeschlossen', 'Übungen ausgeschlossen')].filter(Boolean);
  render(root, html`<header class="top sub"><button class="icon-btn" data-act="back" aria-label="Zurück">${icon('back')}</button><h1>${base ? 'Session anpassen' : 'Training für deine Zeit'}</h1></header>
    <div class="time-set"><button class="icon-btn" data-act="min" data-d="-5" aria-label="5 Minuten weniger">${icon('minus')}</button><div><b class="num">${st.min}</b><span>Minuten</span></div><button class="icon-btn" data-act="min" data-d="5" aria-label="5 Minuten mehr">${icon('plus')}</button></div>
    <input type="range" class="range" min="10" max="120" step="5" value="${st.min}" data-input="slide" aria-label="Verfügbare Zeit in Minuten">
    ${base ? html`<p class="note">Ausgangspunkt ist «${base.title}» mit rund ${sessionMinutes(base)} Minuten.</p>` : ''}
    <div class="row-head" style="margin-top:8px"><span class="note">${custom.length ? custom.join(', ') : 'Automatisch zusammengestellt'}</span><button class="link small" data-act="options">Anpassen</button></div>
    ${plan.items.length ? html`<section class="block"><div class="row-head"><h2>${plan.title.replace(/^[^,]+,\s*/, '')}</h2><span class="ahead small">rund ${Math.round(plan.minutes)} Min.</span></div>
      <p class="note">${MODES[plan.dupMode]}</p>${plan.warnings.map(w => html`<p class="hint"><span>${w.text}</span></p>`)}
      <div class="gen">${plan.items.map((it, i) => { const e = store.exMap().get(it.exercise_id), ss = it.superset_group; return html`<div class="gen-row ${ss ? 'in-ss' : ''}" data-id="${it.exercise_id}">
        ${ss && plan.items[i - 1]?.superset_group !== ss ? html`<p class="ss-label">Supersatz ${ss}</p>` : ''}
        <div class="gen-main">${thumb(e, 'media')}<div class="grow"><b>${e.name}</b><p class="small ahead">${it.reps ? `${it.sets} × ${it.reps[0]}–${it.reps[1]}` : plural(it.sets, 'Satz', 'Sätze')}${it.weight ? `, ${fmt(it.weight, 2)} kg` : ''}</p></div>
        <div class="gen-act"><button class="icon-btn" data-act="lock" aria-pressed="${String(st.locked.has(it.exercise_id))}" aria-label="${e.name} fest einplanen">${icon('lock', 20)}</button><button class="icon-btn" data-act="swap" aria-label="${e.name} ersetzen oder weglassen">${icon('swap', 20)}</button></div></div><p class="note">${it.reasons[0]?.text || ''}</p></div>`; })}</div>
      <button class="link small" data-act="addLocked">Bestimmte Übung einplanen</button></section>
      <section class="block"><div class="row-head"><h2>Warum dieses Training</h2><a class="link small" href="#/programm/grundlagen">Grundlagen</a></div>${plan.summary.length ? html`<ul class="why">${plan.summary.map(s => html`<li>${s.text}</li>`)}</ul>` : ''}
        <h3 class="h2" style="margin-top:8px">Deine Sätze diese Woche</h3>${goalBars(effect())}</section>
      ${plan.removed.length || plan.redistribute.length ? html`<section class="block">${plan.removed.length ? html`<h2>Was dafür entfällt</h2><ul class="why" style="margin-bottom:16px">${plan.removed.map(r => html`<li>${r.text}</li>`)}</ul>` : ''}
        ${plan.redistribute.length ? html`<h3 class="h2">Vorschlag für den Rest der Woche</h3>${plan.redistribute.map((r, i) => html`<div class="item"><span class="grow small">${r.text}</span>${r.session_id ? html`<button class="btn slim" data-act="redist" data-i="${i}" ${st.applied.has(r.group + r.session_id) ? html`disabled` : ''}>${st.applied.has(r.group + r.session_id) ? 'Übernommen' : 'In Plan übernehmen'}</button>` : ''}</div>`)}` : ''}</section>` : ''}
      <div class="sticky-foot"><button class="btn" data-act="store">Speichern</button><button class="btn primary" data-act="start">Training starten</button></div>`
    : html`<div class="empty"><strong>Kein passendes Training gefunden</strong>${plan.warnings.map(w => w.text).join(' ') || 'Gib etwas mehr Zeit an oder erlaube weitere Geräte.'}</div>`}`);
  scrollTo(0, y);
}

const asItems = () => plan.items.map(i => ({ exercise_id: i.exercise_id, sets: i.sets, ...(i.superset_group && { superset_group: i.superset_group }) }));
const id = el => el.closest('[data-id]').dataset.id;
const setMin = m => { st.min = Math.max(10, Math.min(120, m)); draw(); };
let raf;

const H = {
  back: () => (history.length > 1 ? history.back() : go('heute')),
  min: el => setMin(st.min + +el.dataset.d),
  slide: el => { cancelAnimationFrame(raf); const v = +el.value; raf = requestAnimationFrame(() => { setMin(v); root.querySelector('.range')?.focus({ preventScroll: true }); }); },
  media: el => showMedia(store.exMap().get(el.dataset.id)),
  lock: el => { const i = id(el); if (!st.locked.delete(i)) { st.locked.add(i); st.excluded.delete(i); } draw(); },
  addLocked: async () => { const ids = await pickExercises({ title: 'Fest einplanen', exclude: plan.items.map(i => i.exercise_id), mode: plan.dupMode }); ids.forEach(i => { st.locked.add(i); st.excluded.delete(i); }); if (ids.length) draw(); },
  swap: el => {
    const cur = id(el), sug = substitutes(plan, cur, { minutes: st.min, dupMode: plan.dupMode, settings: { equipment: st.equipment, excluded: [...store.setting('excluded', []), ...st.excluded] } }), name = store.exMap().get(cur).name;
    const s = sheet({ title: `Statt ${name}`, content: html`<div class="list">${sug.map(a => { const e = store.exMap().get(a.exercise_id); return html`<button class="item" data-act="take" data-id="${e.id}">${thumb(e)}<span class="grow"><span class="t">${e.name}</span><span class="s" style="display:block">${a.text}</span></span></button>`; })}</div>
      <div class="menu" style="margin-top:12px"><button data-act="other">Andere Übung wählen</button><button data-act="skip">Heute weglassen</button><button class="bad" data-act="never">Nie mehr vorschlagen</button></div>`,
    handlers: {
      take: b => { s.close(); replace(cur, b.dataset.id); },
      other: async () => { s.close(); const [n] = await pickExercises({ title: 'Übung wählen', multi: false, exclude: plan.items.map(i => i.exercise_id), mode: plan.dupMode }); if (n) replace(cur, n); },
      skip: () => { s.close(); st.excluded.add(cur); st.locked.delete(cur); learn([[cur, 'rejected']]); draw(); },
      never: () => { s.close(); store.saveSetting('excluded', [...new Set([...store.setting('excluded', []), cur])]); st.locked.delete(cur); draw(); toast(`${name} wird nicht mehr vorgeschlagen`, { label: 'Rückgängig', run: () => { store.saveSetting('excluded', store.setting('excluded', []).filter(x => x !== cur)); draw(); } }); },
    } });
  },
  options: () => {
    const view = () => html`<h3 class="label">Trainingsart</h3><div class="chips">${[['', 'Automatisch'], ...Object.entries(MODES)].map(([k, l]) => html`<button class="chip" data-act="mode" data-k="${k}" aria-pressed="${String((st.mode || '') === k)}">${l}</button>`)}</div>
      <h3 class="label" style="margin-top:20px">Heute besonders wichtig</h3><div class="chips">${Object.entries(GROUPS).map(([k, l]) => html`<button class="chip" data-act="prio" data-k="${k}" aria-pressed="${String(st.prio[k] === 2)}">${l}</button>`)}</div>
      <h3 class="label" style="margin-top:20px">Heute verfügbar</h3><div class="chips">${equipment().map(k => html`<button class="chip" data-act="eq" data-k="${k}" aria-pressed="${String(st.equipment.includes(k))}">${NEEDS[k] || NEEDS_MORE[k]}</button>`)}</div>
      ${st.excluded.size ? html`<h3 class="label" style="margin-top:20px">Heute weggelassen</h3><div class="chips">${[...st.excluded].map(i => html`<button class="chip" data-act="allow" data-k="${i}">${store.exMap().get(i)?.name} wieder erlauben</button>`)}</div>` : ''}
      <button class="btn primary big" style="margin-top:24px" data-act="__close">Übernehmen</button>`;
    const s = sheet({ title: 'Vorschlag anpassen', content: view(), handlers: {
      mode: b => { st.mode = b.dataset.k || null; upd(); }, prio: b => { if (st.prio[b.dataset.k] === 2) delete st.prio[b.dataset.k]; else st.prio[b.dataset.k] = 2; upd(); },
      eq: b => { const k = b.dataset.k; st.equipment = st.equipment.includes(k) ? st.equipment.filter(x => x !== k) : [...st.equipment, k]; upd(); }, allow: b => { st.excluded.delete(b.dataset.k); upd(); },
    } });
    const upd = () => { render(s.body, view()); draw(); };
  },
  redist: el => {
    const r = plan.redistribute[+el.dataset.i], s = store.byId('sessions', r.session_id); if (!s) return;
    const list = (s.exercise_ids || []).map(c => ({ ...c })), hit = list.find(c => store.exMap().get(c.exercise_id)?.m.primary.includes(r.group));
    if (hit) list.forEach(c => { if (c === hit || (hit.superset_group && c.superset_group === hit.superset_group)) c.sets = Math.min(6, c.sets + r.sets); });
    else { const from = plan.removed.find(x => x.group === r.group) || {}; const e = from.exercise_id || store.exercises().find(x => x.m.primary[0] === r.group && !store.setting('archived', []).includes(x.id) && !store.setting('excluded', []).includes(x.id))?.id; if (!e) return; list.push({ exercise_id: e, sets: r.sets }); }
    store.put('sessions', { ...s, exercise_ids: list, title: sessionTitle(s, s.dup_mode, list.map(c => c.exercise_id)) });
    st.applied.add(r.group + r.session_id); draw(); toast('Plan geändert', { label: 'Rückgängig', run: () => { store.put('sessions', s); st.applied.delete(r.group + r.session_id); draw(); } });
  },
  store: () => {
    const base = st.baseId && store.byId('sessions', st.baseId);
    const row = over => ({ id: uid(), week: 'TEMPLATE', weekday: 'mo', dup_mode: plan.dupMode, exercise_ids: asItems(), rest_seconds: null, work_seconds: null, title: autoTitle(plan.dupMode, plan.items.map(i => i.exercise_id)), created_at: new Date().toISOString(), ...over });
    const open = agenda();
    const s = sheet({ title: 'Vorschlag speichern', content: html`<div class="menu"><button data-act="tpl">Als neue Vorlage</button>${base && base.week !== 'TEMPLATE' ? html`<button data-act="replace">«${base.title}» dauerhaft ersetzen</button>` : ''}<button data-act="today">Als zusätzliche Session am ${DAYS[open.days.find(d => d.date === plan.date)?.day || open.days[(new Date().getDay() + 6) % 7].day]} in Woche ${open.week}</button></div><p class="note" style="margin-top:12px">Ohne Speichern gilt der Vorschlag nur für das heutige Training.</p>`,
      handlers: {
        tpl: () => { store.put('sessions', row()); s.close(); toast('Vorlage gespeichert'); },
        replace: () => { store.put('sessions', { ...base, exercise_ids: asItems(), dup_mode: plan.dupMode, title: sessionTitle(base, plan.dupMode, plan.items.map(i => i.exercise_id)) }); s.close(); toast('Session ersetzt', { label: 'Rückgängig', run: () => store.put('sessions', base) }); },
        today: () => { store.put('sessions', row({ week: open.week, weekday: open.days[(new Date().getDay() + 6) % 7].day })); s.close(); toast('Session im Plan ergänzt'); },
      } });
  },
  start: () => {
    learn(plan.items.map(i => [i.exercise_id, 'accepted']));
    const base = st.baseId && store.byId('sessions', st.baseId);
    startWorkout({ session: base || null, items: plan.items.map(i => ({ ...i, weight: i.weight ?? undefined })), mode: plan.dupMode, title: base ? base.title : plan.title, source: base ? 'adapted' : 'generated' });
  },
};
function replace(a, b) { st.excluded.add(a); st.locked.delete(a); st.locked.add(b); st.excluded.delete(b); learn([[a, 'rejected'], [b, 'accepted']]); draw(); }

export default {
  mount(el, [baseId], q) {
    root = el;
    const base = baseId && store.byId('sessions', baseId);
    if (!st || st.baseId !== (baseId || null) || q.get('min')) st = { baseId: base ? baseId : null, min: +q.get('min') || (base ? Math.max(10, Math.round(sessionMinutes(base) * .7 / 5) * 5) : 45), mode: null, prio: {}, equipment: [...equipment()], excluded: new Set(), locked: new Set(), applied: new Set() };
    // Startwert ist übernommen: «Zurück» aus einer Unterseite behält so die eigenen Anpassungen
    if (q.get('min')) history.replaceState(history.state, '', `#/generator${baseId ? `/${baseId}` : ''}`);
    on(root, H); draw();
  },
  unmount() {},
};
