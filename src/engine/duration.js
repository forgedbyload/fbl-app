// Zeitmodell: schätzt Trainingsdauer und lernt das persönliche Tempo aus den Erfassungszeiten.
import { groupBy, median, clamp, localDate } from './util.js';
import { isWorkSet } from './volume.js';

/** Reine Arbeitszeit eines Satzes (einseitige Übungen brauchen beide Seiten). */
export function workSeconds(it, ex, params) {
  const D = params.duration, side = ex.m.unilateral ? 2 : 1;
  const r = it.reps || params.modes.hyper.reps;
  const reps = Array.isArray(r) ? (r[0] + r[1]) / 2 : r;
  return (it.work || (ex.m.tracking === 'time' ? D.holdSeconds : reps * D.repSeconds)) * side;
}
const setupSeconds = (ex, params) => ex.m.setup ?? (ex.m.needs.length > 1 ? params.duration.setup : params.duration.setup / 2);

/** Aufwärmsätze: schwere Grundübungen im Kraftbereich mehr, sonst einer für die erste Grundübung. */
export function warmupSets(it, ex, index) {
  if (it.warmup != null) return it.warmup;
  if (!ex.m.compound || ex.m.tracking !== 'weight') return 0;
  if ((it.reps?.[1] ?? 99) <= 6) return index === 0 ? 3 : 1;
  return index === 0 ? 1 : 0;
}

/**
 * Dauer einer Übungsfolge. Benachbarte Einträge mit gleicher superset_group laufen im Wechsel.
 * items: [{exercise_id, sets, reps:[lo,hi], rest, superset_group, work?, warmup?}]
 */
export function estimate({ items, exMap, params, timing }) {
  const D = params.duration, per = new Array(items.length);
  let total = items.length ? D.generalWarmup : 0, lastRest = 0;
  for (let i = 0; i < items.length;) {
    let j = i + 1;
    const grp = items[i].superset_group;
    if (grp) while (j < items.length && items[j].superset_group === grp) j++;
    const size = j - i;
    if (i > 0) total += D.transition;
    lastRest = 0;
    // Runden im Wechsel; Sätze darüber hinaus laufen allein mit voller Pause
    let top = 0, shared = 0;
    for (let k = i; k < j; k++) { const n = items[k].sets; if (n >= top) { shared = top; top = n; } else if (n > shared) shared = n; }
    for (let k = i; k < j; k++) {
      const it = items[k], ex = exMap.get(it.exercise_id);
      const f = timing?.perSet?.get(it.exercise_id) ?? timing?.factor ?? 1;
      const rest = (it.rest ?? 90) * f;
      const fixed = setupSeconds(ex, params) + warmupSets(it, ex, k) * D.warmupSet;
      const work = it.sets * workSeconds(it, ex, params) * f;
      // Im Supersatz eine Pause pro Runde (anteilig), dazwischen nur ein kurzer Wechsel
      const inPair = size > 1 ? Math.min(it.sets, shared) : 0;
      const pause = inPair * (rest + D.supersetSwitch * (size - 1)) / size + (it.sets - inPair) * rest;
      per[k] = { exercise_id: it.exercise_id, seconds: Math.round(fixed + work + pause) };
      total += fixed + work + pause;
      lastRest += rest / size;
    }
    i = j;
  }
  return { seconds: Math.max(0, Math.round(total - lastRest)), perItem: per };
}

/**
 * Persönliches Tempo aus den Abständen zwischen protokollierten Sätzen.
 * Sammel-Einträge und lange Unterbrüche fallen heraus. Ohne brauchbare Abstände dient die Trainingsdauer.
 */
export function learnTiming({ sets, workouts = [], exMap, params }) {
  const D = params.duration, [gLo, gHi] = D.learnGap;
  const ratios = [], byEx = new Map();
  const usable = sets.filter(s => isWorkSet(s) && exMap.has(s.exercise_id));
  const perDay = groupBy(usable, s => s.session_date);
  for (const [day, rows] of perDay) {
    const r = rows.filter(s => s.created_at).map(s => ({ s, d: new Date(s.created_at) }))
      .filter(x => localDate(x.d) === day).sort((a, b) => a.d - b.d);
    for (let i = 1; i < r.length; i++) {
      const gap = (r[i].d - r[i - 1].d) / 1000;
      if (gap < gLo || gap > gHi) continue;
      const s = r[i].s, prev = r[i - 1].s, ex = exMap.get(s.exercise_id), rest = params.modes[s.dup_mode]?.rest ?? 90;
      const switched = s.exercise_id !== prev.exercise_id;
      const alternating = switched && (r[i - 2]?.s.exercise_id === s.exercise_id || r[i + 1]?.s.exercise_id === prev.exercise_id);
      if (switched && !alternating) continue; // Übungswechsel enthält Umbauzeit
      const q = gap / (workSeconds({ reps: s.reps || 10 }, ex, params) + (alternating ? (rest + D.supersetSwitch) / 2 : rest));
      ratios.push(q);
      if (!byEx.has(s.exercise_id)) byEx.set(s.exercise_id, []);
      byEx.get(s.exercise_id).push(q);
    }
  }
  if (ratios.length < D.learnMinSamples) {
    for (const w of workouts) {
      const rows = perDay.get(w.date) || [];
      if (rows.length < 6 || !(w.duration_minutes >= 15 && w.duration_minutes <= 120)) continue;
      const items = [...groupBy(rows, s => s.exercise_id)].map(([id, a]) => ({ exercise_id: id, sets: a.length, rest: params.modes[a[0].dup_mode]?.rest ?? 90 }));
      ratios.push(w.duration_minutes * 60 / estimate({ items, exMap, params }).seconds);
    }
  }
  const lim = v => clamp(v, ...D.learnClamp);
  const n = ratios.length;
  const factor = n >= D.learnMinSamples ? lim(1 + (median(ratios) - 1) * n / (n + D.learnPrior)) : 1;
  const perSet = new Map();
  for (const [id, a] of byEx) {
    if (a.length >= D.learnMinSamples) perSet.set(id, lim(factor * (1 - D.learnWeight) + median(a) * D.learnWeight));
  }
  return { perSet, factor, samples: n };
}
