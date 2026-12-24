// Aufbereitung für «Fortschritt» und den Jahresring. Reine Funktionen, die Ansichten zeichnen nur.
import { analyzeExercise } from './analytics.js';
import { forecast, FORECAST_METRICS } from './forecast.js';
import { addDays, clamp, daysBetween, groupBy, localDate, sum } from './util.js';
import { planItems } from './volume.js';

/** Geglätteter Wert am Tag t (Tage seit dem ersten Punkt): gewichteter Schnitt, nahe Trainings zählen am meisten. */
function smooth(pts, t, width) {
  let a = 0, b = 0;
  for (const p of pts) { const w = Math.exp(-(((p.t - t) / width) ** 2) / 2) + 1e-9; a += w * p.v; b += w; }
  return a / b;
}
/**
 * Alle Übungen aus Plan oder Protokoll, häufigste im Plan zuerst. `curve` fehlt unterhalb der Schwelle, dann nennt `need` die fehlenden Trainings.
 * curve.rel(t): Veränderung gegenüber dem ersten Training als Anteil (0 am Anfang, höher ist besser); t in Tagen ab curve.start.
 */
export function progressCurves({ exercises, sessions, sets, params, now = localDate() }) {
  const C = params.curves, by = groupBy(sets, s => s.exercise_id), freq = new Map();
  for (const s of sessions) if (s.week === 'A' || s.week === 'B') for (const id of new Set(planItems(s).map(i => i.exercise_id))) freq.set(id, (freq.get(id) || 0) + 1);
  return exercises.filter(e => !e.m.mobility && (by.has(e.id) || freq.has(e.id))).map(ex => {
    const a = analyzeExercise({ ex, sets: by.get(ex.id) || [], params, now }), all = a.allPoints || [], n = all.length, plan = freq.get(ex.id) || 0;
    const out = { ex, plan, n, need: Math.max(0, C.minPoints - n), curve: null };
    if (out.need || daysBetween(all[0].date, all[n - 1].date) < C.minSpanDays) return out;
    const start = all[0].date, pts = all.map(p => ({ t: daysBetween(start, p.date), v: p.value })), end = pts.at(-1).t, today = daysBetween(start, now), down = a.meta.better === 'down';
    const fc = !down && FORECAST_METRICS.includes(a.metric) ? forecast({ points: all, now, params }) : { ok: false }, last = smooth(pts, end, C.smoothDays), base = smooth(pts, 0, C.smoothDays);
    const value = t => {
      if (t <= end) return smooth(pts, Math.max(0, t), C.smoothDays);
      if (t <= today || !fc.ok) return last;
      const w = (t - today) / 7, u = clamp(w / C.aheadWeeks, 0, 1), k = u * u * (3 - 2 * u); // weicher Übergang vom geglätteten Stand in die Prognose
      return last * (1 - k) + fc.at(w).mid * k;
    };
    out.curve = { start, end, today, ahead: fc.ok, unit: a.meta.unit, metric: a.metric, value, rel: t => (down ? base / Math.max(.01, value(t)) : value(t) / base) - 1 };
    return out;
  }).sort((a, b) => b.plan - a.plan || b.n - a.n || a.ex.name.localeCompare(b.ex.name, 'de'));
}

/** Körperregionen des Jahresrings, von innen nach aussen. */
export const RING = { core: ['core'], chest: ['chest'], back: ['back'], shoulders: ['front_delts', 'side_delts', 'rear_delts'], arms: ['biceps', 'triceps'], legs: ['quads', 'hamstrings', 'glutes', 'calves'] };
export const PAUSE = 0, KEEP = 1, BUILD = 2;
/** Trainingsreiz je Woche aus den Sätzen: Aufbau, Erhalt oder Pause. Regeln und Quellen: docs/algorithmus.md. */
export function stimulus(weekSets, params) {
  const S = params.stimulus; let since = Infinity;
  return weekSets.map((v, i) => {
    since = v >= S.minSets ? 0 : since + 1;
    const w = weekSets.slice(Math.max(0, i - S.averageWeeks + 1), i + 1);
    return sum(w) / w.length >= S.buildSets ? BUILD : since <= S.keepWeeks ? KEEP : PAUSE;
  });
}
/**
 * @param {{weeks:{start:string,volume:object}[], future:object, ahead:number, params:object}} o weeks aus weekHistory (letzte = laufende), future: erwartete Sätze pro Woche je Gruppe
 * @returns {{key:string, cells:{start:string, state:number, ahead:boolean}[]}[]}
 */
export function ringData({ weeks, future, ahead, params }) {
  const last = weeks.at(-1).start;
  return Object.entries(RING).map(([key, groups]) => {
    const avg = v => sum(groups.map(g => v[g]?.total ?? v[g] ?? 0)) / groups.length, past = weeks.map(w => avg(w.volume));
    past[past.length - 1] = Math.max(past.at(-1), avg(future)); // die laufende Woche ist noch nicht zu Ende
    const st = stimulus([...past, ...Array(ahead).fill(avg(future))], params);
    return { key, cells: st.map((state, i) => ({ state, ahead: i >= weeks.length, start: i < weeks.length ? weeks[i].start : addDays(last, 7 * (i - weeks.length + 1)) })) };
  });
}
