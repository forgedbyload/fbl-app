// Steuerung des laufenden Trainings: Entwurf, Timer, Speichern. Die Ansicht dazu ist views/training.js.
import { store } from '../core/app-store.js';
import { loadFigures } from '../core/figures.js';
import * as W from '../core/workout.js';
import { buzz, toast } from './dom.js';
import { go } from './common.js';
import { week, setsOf, learn } from '../core/coach.js';
import { prCheck } from '../engine/progress.js';
import { fmt } from '../engine/util.js';

let d = null, tick = null, lock = null, audio = null, beeped = null;
const subs = new Set();
const exOf = id => store.exMap().get(id);
const ctx = () => ({ mode: d.mode, sets: store.get('set_log'), params: store.params(), exMap: store.exMap() });

export const active = {
  get draft() { return d; },
  on(fn) { subs.add(fn); return () => subs.delete(fn); },
  async restore() { const x = await store.kv.get('active'); if (x?.v === 2) { d = x; prune(); if (d) run(); } },
  save(what = 'draft') { if (d) store.kv.set('active', d).catch(() => {}); subs.forEach(f => f(what)); },
};

/** Übungen entfernen, die es nicht mehr gibt (zum Beispiel auf einem anderen Gerät gelöscht). */
function prune() {
  const keep = d.items.filter(i => exOf(i.exercise_id));
  if (keep.length === d.items.length) return;
  d.items = W.normalizeGroups(keep); d.at = Math.max(0, Math.min(d.at, keep.length - 1));
  if (!keep.length && d.mode === 'flexibility') { clear(); return; }
  active.save();
}
store.on(w => { if (d && (w === 'sync' || w === 'exercises')) prune(); });

export function startWorkout({ session = null, items, mode, title, source, rest, workSeconds }) {
  if (d?.items.some(i => i.sets.some(s => s.done))) { toast('Es läuft noch ein Training. Beende es zuerst.'); go('training'); return; }
  const list = (items || session?.exercise_ids || []).map(c => (typeof c === 'string' ? { exercise_id: c, sets: 3 } : c)).filter(c => exOf(c.exercise_id));
  const m = mode || session?.dup_mode || 'hyper';
  if (m === 'flexibility' && !list.length) { toast('Dieses Training enthält keine Übungen'); return; }
  d = W.createDraft({ session, title, mode: m, week: week(), source, rest, workSeconds, items: [] });
  d.items = W.normalizeGroups(list.map(c => W.makeItem(exOf(c.exercise_id), c, ctx())));
  d.planned = signature();
  setTimeout(beep, 400, 0); // Tonausgabe vorbereiten; kostet auf dem Telefon spürbar Zeit und darf den Wechsel ins Training nicht aufhalten
  run(); active.save();
  loadFigures().catch(() => {}); // 3D-Figuren für das Training bereithalten, auch ohne Netz
  for (const c of list) if (store.setting('own_media', []).includes(c.exercise_id)) store.media(c.exercise_id);
  go('training');
}

// ── Sätze ────────────────────────────────────────────
/** Bestwert gegenüber allen anderen Sätzen; null, wenn es keiner ist. */
function best(it, s, row) {
  if (s.type === 'warmup') return null;
  const ex = exOf(it.exercise_id), pr = prCheck({ ex, sets: setsOf(ex.id).filter(x => x.id !== s.id), candidate: row, params: store.params() });
  const manual = (ex.strength_weights || []).find(x => x.type === it.load)?.personal_record;
  if (manual >= s.weight) pr.weight = false; // von Hand erfasster Rekord gilt weiter
  return pr.weight || pr.e1rm || pr.reps || pr.time ? pr : null;
}
export function completeSet(it, s) {
  const ex = exOf(it.exercise_id), first = !s.done, timed = ex.m.tracking === 'time';
  if (timed ? !s.secs : !s.reps) { toast(timed ? 'Bitte zuerst die Zeit eintragen' : 'Bitte zuerst die Wiederholungen eintragen'); return false; }
  s.done = true; s.at ??= new Date().toISOString();
  const row = W.toRow(d, it, s);
  if (first) {
    const pr = best(it, s, row);
    if (pr) {
      s.pr = true;
      toast(pr.weight ? `Neuer Bestwert: ${fmt(s.weight)} kg` : pr.e1rm ? 'Neuer Bestwert beim geschätzten Maximum' : pr.time ? 'Neue Bestzeit' : 'Neuer Wiederholungsrekord');
    }
  }
  store.put('set_log', row).catch(() => {});
  if (first) {
    buzz(30);
    const rest = W.restAfter(d, s.id, store.params());
    if (rest) startTimer('rest', rest); else stopTimer();
  }
  active.save();
  return true;
}
export function reopenSet(it, s) { Object.assign(s, { done: false, at: null, pr: false }); store.remove('set_log', s.id); active.save(); }
export function editSet(it, s, field, value) {
  W.setValue(it, s, field, value);
  if (s.done) { const row = W.toRow(d, it, s); s.pr = !!best(it, s, row); store.put('set_log', row); }
  active.save();
}
export function deleteSet(it, s) {
  it.sets.splice(it.sets.indexOf(s), 1);
  if (s.done) store.remove('set_log', s.id);
  renumber(it); active.save();
}
/** Satznummer, Satzart und Gerät bereits gespeicherter Sätze nach Umbauten nachziehen. */
export function renumber(it) {
  const rows = it.sets.filter(s => s.done).map(s => W.toRow(d, it, s)).filter(r => {
    const old = store.byId('set_log', r.id);
    return !old || Object.keys(r).some(k => (r[k] ?? null) !== (old[k] ?? null));
  });
  if (rows.length) store.putMany('set_log', rows);
}

// ── Übungen ──────────────────────────────────────────
export function removeItem(it) {
  d.items.splice(d.items.indexOf(it), 1);
  store.removeMany('set_log', it.sets.filter(s => s.done).map(s => s.id));
  d.skipped.push(it.exercise_id);
  W.normalizeGroups(d.items); active.save();
}
export function replaceItem(it, exId) {
  const open = it.sets.filter(s => s.type === 'work' && !s.done).length;
  const n = W.makeItem(exOf(exId), { sets: Math.max(1, open), superset_group: it.group, reps: it.reps, rest: it.rest }, ctx());
  const i = d.items.indexOf(it);
  if (it.sets.some(s => s.done)) { // Erledigtes behalten, Rest mit der neuen Übung
    it.sets = it.sets.filter(s => s.done); renumber(it); d.items.splice(i + 1, 0, n);
  } else { d.items[i] = n; d.skipped.push(it.exercise_id); }
  learn([[it.exercise_id, 'rejected'], [exId, 'accepted']]);
  W.normalizeGroups(d.items); active.save();
}
export function addItems(ids) {
  for (const id of ids) d.items.push(W.makeItem(exOf(id), {}, ctx()));
  active.save();
}
export function moveItem(it, dir) {
  const i = d.items.indexOf(it), j = i + dir;
  if (j < 0 || j >= d.items.length) return;
  d.items.splice(i, 1); d.items.splice(j, 0, it);
  W.normalizeGroups(d.items); active.save();
}

// ── Timer ────────────────────────────────────────────
/** target {key, set}: Satz, zu dem eine Arbeitszeit gehört. Steht im Entwurf und übersteht deshalb einen Neustart. */
export function startTimer(phase, seconds, target = null) {
  d.timer = { phase, duration: seconds, endsAt: Date.now() + seconds * 1000, ...(target && { target }) };
  beeped = null; active.save('timer');
}
export function stopTimer() { if (d?.timer) { d.timer = null; active.save('timer'); } }
function workDone({ target, endsAt }, late) {
  const it = target && d.items.find(i => i.key === target.key), s = it?.sets.find(x => x.id === target.set);
  if (!s || s.done) return;
  if (exOf(it.exercise_id).m.tracking !== 'time') { subs.forEach(f => f('values', { it, s })); return; }
  s.at = new Date(endsAt).toISOString();
  if (completeSet(it, s)) { if (late) stopTimer(); subs.forEach(f => f('scroll')); }
}
export function shiftTimer(sec) {
  if (!d?.timer) return;
  d.timer.endsAt += sec * 1000; d.timer.duration = Math.max(d.timer.duration + sec, 1); active.save('timer');
}
export const remaining = () => (d?.timer ? Math.max(0, (d.timer.endsAt - Date.now()) / 1000) : 0);
export const elapsed = () => (d ? (Date.now() - new Date(d.startedAt)) / 1000 : 0);

function run() {
  clearInterval(tick);
  tick = setInterval(() => {
    if (!d) return;
    if (d.timer) {
      const r = Math.ceil(remaining());
      if (r <= 3 && r > 0 && beeped !== r) { beeped = r; beep(440, 90); }
      if (r <= 0) {
        const late = Date.now() - d.timer.endsAt > 5000, ended = d.timer;
        d.timer = null;
        if (!late) { beep(880, 220); buzz([120, 60, 120]); notify(ended.phase); }
        active.save('timer'); if (ended.phase === 'work') workDone(ended, late);
      }
    }
    subs.forEach(f => f('tick'));
  }, 250);
  keepAwake();
}
async function keepAwake() {
  if (!d || lock || document.hidden || !store.setting('awake', true)) return;
  try { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
}
document.addEventListener('visibilitychange', keepAwake);

function beep(hz, ms) {
  if (!store.setting('sound', true)) return;
  try {
    audio ??= new AudioContext(); audio.resume();
    if (!hz) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.connect(g).connect(audio.destination); o.frequency.value = hz;
    g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + ms / 1000);
    o.start(t); o.stop(t + ms / 1000);
  } catch { /* ohne Ton */ }
}
async function notify(phase) {
  if (!document.hidden || globalThis.Notification?.permission !== 'granted') return;
  const n = W.nextSet(d), r = await navigator.serviceWorker?.ready;
  r?.showNotification(phase === 'rest' ? 'Pause vorbei' : 'Zeit vorbei', {
    body: n ? `${exOf(n.it.exercise_id)?.name}, Satz ${n.k + 1}` : '', tag: 'timer', renotify: true, icon: 'assets/icons/icon-192.png',
  });
}

// ── Abschluss ────────────────────────────────────────
async function clear() {
  clearInterval(tick); lock?.release?.(); lock = null; d = null;
  subs.forEach(f => f('end'));
  await store.kv.del('active');
}
export async function finishWorkout() {
  const log = W.toLog(d);
  await store.put('training_log', log);
  await clear(); store.sync();
  return log;
}
export async function discardWorkout() {
  await store.removeMany('set_log', d.items.flatMap(i => i.sets).filter(s => s.done).map(s => s.id));
  await clear();
}
/** Aufbau des laufenden Trainings im Plan-/Vorlagenformat. */
export const asPlan = () => d.items.map(i => ({
  exercise_id: i.exercise_id, sets: Math.max(1, i.sets.filter(s => s.type !== 'warmup').length), ...(i.group && { superset_group: i.group }),
}));
const signature = () => asPlan().map(c => `${c.exercise_id}:${c.sets}`).join();
export const planChanged = () => signature() !== d.planned;
