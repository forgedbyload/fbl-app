// Abgeschlossenes Training ansehen, korrigieren, wiederholen.
import { html, render, on, icon, confirmSheet, toast } from '../dom.js';
import { store } from '../../core/app-store.js';
import { uid, weekSince } from '../../core/workout.js';
import { startWorkout, active } from '../active.js';
import { workouts, setsOf } from '../../core/coach.js';
import { go, dateLong, setText, thumb, valueSheet, pickExercises, autoTitle, redirect } from '../common.js';
import { tonnage } from '../../engine/history.js';
import { groupBy, fmt } from '../../engine/util.js';

let root, off, key;
const get = () => workouts().find(w => w.key === key);
const mode = w => w.sets[0]?.dup_mode || store.byId('sessions', w.session_id)?.dup_mode || 'hyper';
const title = w => w.log?.title || store.byId('sessions', w.session_id)?.title || autoTitle(mode(w), [...new Set(w.sets.map(s => s.exercise_id))]);

function draw() {
  const w = get();
  if (!w) { redirect('analyse/verlauf'); return; }
  if (active.draft && w.sets.some(s => s.workout_id === active.draft.id)) { redirect('training'); return; } // läuft noch: dort bearbeiten
  const ex = store.exMap(), work = w.sets.filter(s => s.set_type !== 'warmup');
  render(root, html`<header class="top sub"><button class="icon-btn" data-act="back" aria-label="Zurück">${icon('back')}</button><h1>${dateLong(w.date)}</h1></header>
    <p class="muted" style="margin-bottom:24px">${title(w)}</p>
    <div class="stats"><div class="stat"><b>${work.length}</b><span>Sätze</span></div><div class="stat"><b>${fmt(tonnage(w.sets, ex), 0)}</b><span>kg bewegt</span></div>${w.log ? html`<button class="stat" data-act="focusMin" style="text-align:left"><b>${w.log.duration_minutes ?? '–'}</b><span>Minuten</span></button>` : ''}</div>
    ${[...groupBy(w.sets, s => s.exercise_id)].map(([id, sets]) => { const e = ex.get(id); return e ? html`<section class="block" data-ex="${id}"><div class="ex-head">${thumb(e)}<div class="grow"><h2>${e.name}</h2></div></div>
      <div class="sets">${sets.map((s, i) => html`<div class="log-row"><span class="muted">${s.set_type === 'warmup' ? 'W' : s.set_type === 'drop' ? 'D' : i + 1 - sets.slice(0, i).filter(x => x.set_type === 'warmup').length}</span><button class="log-v" data-act="edit" data-id="${s.id}">${setText(s, e.m.tracking)}${s.rir != null ? html`<em>RIR ${s.rir}</em>` : ''}</button><button class="icon-btn" data-act="del" data-id="${s.id}" aria-label="Satz löschen">${icon('trash', 18)}</button></div>`)}</div>
      <button class="link small" data-act="add">Satz nachtragen</button></section>` : ''; })}
    ${w.log ? html`<section class="block stack loose"><label class="field"><span>Dauer in Minuten</span><input class="input" inputmode="numeric" data-change="min" value="${w.log.duration_minutes ?? ''}"></label><label class="field"><span>Notiz</span><textarea class="input" data-change="note">${w.log.note || ''}</textarea></label></section>` : ''}
    <section class="block stack"><button class="btn" data-act="addEx">Übung nachtragen</button><button class="btn" data-act="repeat">Dieses Training wiederholen</button><button class="btn" data-act="tpl">Als Vorlage speichern</button><button class="btn danger" data-act="rm">Training löschen</button></section>`);
}
/** Übungen eines Trainings; Beweglichkeit hat keine Sätze, dort gelten die Übungen der Session. */
const plan = w => { const l = logged(w); return l.length ? l : (store.byId('sessions', w.session_id)?.exercise_ids || []).filter(c => store.exMap().has(c.exercise_id || c)); };
const logged = w => [...groupBy(w.sets.filter(s => s.set_type !== 'warmup'), s => s.exercise_id)].filter(([id]) => store.exMap().has(id)).map(([exercise_id, s]) => ({ exercise_id, sets: s.length }));
function addSet(id) {
  const w = get(), mine = w.sets.filter(s => s.exercise_id === id && s.set_type !== 'warmup'), p = mine.at(-1) || setsOf(id).at(-1), e = store.exMap().get(id);
  const at = w.sets.at(-1)?.created_at || w.log?.created_at || new Date().toISOString();
  store.put('set_log', { id: uid(), workout_id: w.log?.id || w.sets[0]?.workout_id || null, exercise_id: id, session_id: w.session_id, session_date: w.date, set_number: mine.length + 1, total_sets_in_session: mine.length + 1, weight_kg: p?.weight_kg ?? null, reps: p?.reps ?? (e.m.tracking === 'time' ? null : 10), rir: null, rpe: null, equipment: p?.equipment || e.m.load, dup_mode: mode(w), week: w.sets[0]?.week || null, set_type: 'work', duration_seconds: p?.duration_seconds ?? (e.m.tracking === 'time' ? 30 : null), created_at: new Date(+new Date(at) + 1000).toISOString() });
}
const H = {
  back: () => (history.length > 1 ? history.back() : go('analyse/verlauf')),
  focusMin: () => root.querySelector('[data-change=min]')?.focus(),
  edit: el => {
    const s = store.byId('set_log', el.dataset.id), e = store.exMap().get(s.exercise_id), v = { weight: s.weight_kg, reps: s.reps, secs: s.duration_seconds, rir: s.rir, rpe: s.rpe };
    valueSheet({ ex: e, load: s.equipment || e.m.load, set: v, mode: mode(get()), title: e.name, onChange: (f, x) => { v[f] = x; store.put('set_log', { ...store.byId('set_log', s.id), weight_kg: v.weight, reps: v.reps, duration_seconds: v.secs, rir: v.rir, rpe: v.rpe }); } });
  },
  del: el => { const s = store.byId('set_log', el.dataset.id); store.remove('set_log', s.id); toast('Satz gelöscht', { label: 'Rückgängig', run: () => store.put('set_log', s) }); },
  add: el => addSet(el.closest('[data-ex]').dataset.ex),
  addEx: async () => { const [id] = await pickExercises({ title: 'Übung nachtragen', multi: false }); if (id) addSet(id); },
  min: el => { const n = parseInt(el.value, 10); if (n > 0 && n < 1000) store.put('training_log', { ...get().log, duration_minutes: n }); },
  note: el => store.put('training_log', { ...get().log, note: el.value.trim() || null }),
  repeat: () => { const w = get(); startWorkout({ session: store.byId('sessions', w.session_id) || null, items: plan(w), mode: mode(w), title: title(w), source: 'repeat' }); },
  tpl: () => { const w = get(); store.put('sessions', { id: uid(), week: 'TEMPLATE', weekday: 'mo', dup_mode: mode(w), exercise_ids: plan(w), rest_seconds: null, work_seconds: null, title: title(w), created_at: new Date().toISOString() }); toast('Vorlage gespeichert'); },
  rm: async () => {
    const w = get();
    if (!(await confirmSheet({ title: 'Training löschen?', text: `${w.sets.length} Sätze vom ${dateLong(w.date)} werden auf allen Geräten gelöscht.`, confirm: 'Training löschen', danger: true }))) return;
    off?.(); off = null;
    // Die A/B-Woche zählt Trainings: Ein älteres zu löschen darf die laufende Woche nicht verschieben
    const cyc = store.setting('week_cycle', {}), begun = weekSince(store.get('training_log'), cyc), every = cyc.every || 6;
    const logs = [...store.get('training_log')].sort((a, b) => (a.date + (a.created_at || '')).localeCompare(b.date + (b.created_at || '')));
    const older = logs.findIndex(l => l.id === w.log?.id) < logs.length - (logs.length + (cyc.shift || 0)) % every;
    if (w.log && begun && older && (w.log.date < begun || begun === cyc.since)) store.saveSetting('week_cycle', { ...cyc, shift: ((cyc.shift || 0) + 1) % (2 * every) });
    await store.removeMany('set_log', w.sets.map(s => s.id)); if (w.log) await store.remove('training_log', w.log.id);
    go('analyse/verlauf'); toast('Training gelöscht');
  },
};
export default {
  mount(el, [k]) {
    root = el; key = k; draw(); on(root, H);
    off = store.on(w => { if (['set_log', 'training_log', 'sync'].includes(w) && !root.contains(document.activeElement?.closest?.('textarea,input'))) draw(); });
  },
  unmount() { off?.(); },
};
