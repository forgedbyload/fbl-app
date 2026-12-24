// Fortschrittsanalyse – generisch für jede Übung, gesteuert über Tracking-Art und Metrik-Register.
// Reine Funktionen: Sätze rein, Kennzahlen raus.
import { groupWorkouts, tonnage } from './history.js';
import { PARAMS } from './params.js';
import { LOADS } from './taxonomy.js';
import { addDays, daysBetween, fmt, groupBy, localDate, median } from './util.js';

const RIR_CAP = 3; // mehr als 3 Wiederholungen in Reserve lassen sich kaum verlässlich schätzen
const EPS = 1e-6;

/* ── Sätze ─────────────────────────────────────────────── */

export const isWarmup = s => s.set_type === 'warmup';
export const loadOf = (s, ex) => s.equipment || ex.m.load;
/** Schlüssel eines Trainings: workout_id, bei alten Daten Datum + Session. */
export const sessionKey = s => s.workout_id || `d:${s.session_date}:${s.session_id || ''}`;

/**
 * 1RM-Schätzung nach Epley; protokollierte RIR werden als mögliche Wiederholungen dazugezählt.
 * null, wenn die Wiederholungszahl für eine brauchbare Schätzung zu hoch ist.
 */
export function e1rm(weight, reps, rir = null, params = PARAMS) {
  if (!(weight > 0) || !(reps > 0) || reps > params.analytics.e1rmMaxReps) return null;
  const r = reps + Math.min(rir ?? 0, RIR_CAP);
  return r <= 1 ? weight : weight * (1 + r / 30);
}
const e1rmOf = (s, params) => e1rm(s.weight_kg, s.reps, s.rir, params);

/** Altsätze ohne workout_id gehören zum einzigen Training desselben Tages und derselben Session, falls es genau eines gibt. */
function keyer(sets) {
  const ids = groupBy(sets.filter(s => s.workout_id), s => `d:${s.session_date}:${s.session_id || ''}`);
  return s => { const k = sessionKey(s), l = s.workout_id ? null : ids.get(k); return l && l.every(x => x.workout_id === l[0].workout_id) ? l[0].workout_id : k; };
}
/** Fasst Sätze zu Einheiten zusammen, zeitlich aufsteigend. */
export function toSessions(sets) {
  return [...groupBy(sets, keyer(sets))].map(([key, items]) => {
    const list = [...items].sort((a, b) => (a.set_number || 0) - (b.set_number || 0)
      || String(a.created_at || '').localeCompare(String(b.created_at || '')));
    return { key, date: list[0].session_date, mode: list.find(s => s.dup_mode)?.dup_mode || null, sets: list, at: list[0].created_at || '' };
  }).sort((a, b) => a.date.localeCompare(b.date) || a.at.localeCompare(b.at));
}

/* ── Metriken ──────────────────────────────────────────── */

const maxBy = (arr, fn) => arr.reduce((best, x) => {
  const v = fn(x);
  return v != null && (!best || v > best.value + EPS) ? { value: v, best: x } : best;
}, null);
const work = sets => sets.filter(s => s.set_type !== 'drop');

/**
 * Metrik-Register: nur Kennzahlen, an denen sich Leistung ablesen lässt. Umfang (Tonnage, Satzzahl) gehört zur Wochenansicht.
 * better: 'up' = höher ist besser, 'down' = tiefer ist besser. of(sets, ctx) → {value, best: Satz} | null
 */
export const METRICS = {
  e1rm: {
    label: 'Geschätztes 1RM', short: '1RM', unit: 'kg', digits: 1, better: 'up', tracking: ['weight'],
    of: (sets, c) => maxBy(work(sets), s => e1rmOf(s, c.params)),
  },
  top: {
    label: 'Höchstes Gewicht', short: 'Gewicht', unit: 'kg', digits: 1, better: 'up', tracking: ['weight'],
    of: sets => maxBy(work(sets), s => (s.weight_kg > 0 && s.reps > 0 ? s.weight_kg : null)),
  },
  best_reps: {
    label: 'Meiste Wiederholungen', short: 'Wdh.', unit: 'Wdh.', digits: 0, better: 'up', tracking: ['bodyweight'],
    of: sets => maxBy(work(sets), s => (s.weight_kg > 0 ? null : s.reps || null)), // Sätze mit Zusatzgewicht sind nicht vergleichbar
  },
  added: {
    label: 'Zusatzgewicht', short: 'Zusatzgewicht', unit: 'kg', digits: 1, better: 'up', tracking: ['bodyweight'],
    of: sets => maxBy(work(sets), s => (s.weight_kg > 0 && s.reps > 0 ? s.weight_kg : null)),
  },
  assist: {
    label: 'Unterstützung', short: 'Hilfe', unit: 'kg', digits: 1, better: 'down', tracking: ['assisted'],
    of: sets => {
      const b = maxBy(work(sets), s => (s.reps > 0 ? -(s.weight_kg || 0) : null));
      return b && { value: -b.value || 0, best: b.best };
    },
  },
  reps_at: {
    label: 'Wiederholungen', short: 'Wdh.', unit: 'Wdh.', digits: 0, better: 'up', tracking: ['weight', 'assisted'],
    of: (sets, c) => maxBy(work(sets), s => (c.refWeight != null && Math.abs(s.weight_kg - c.refWeight) < 0.01 ? s.reps : null)),
  },
  hold: {
    label: 'Längste Haltezeit', short: 'Haltezeit', unit: 's', digits: 0, better: 'up', tracking: ['time'],
    of: sets => maxBy(work(sets), s => s.duration_seconds || null),
  },
};
export const metricsFor = tracking => Object.entries(METRICS)
  .filter(([, m]) => m.tracking.includes(tracking)).map(([key, m]) => ({ key, ...m }));
export const fmtMetric = (key, v) => `${fmt(v, METRICS[key].digits)} ${METRICS[key].unit}`;

/** Arbeitsgewicht = häufigstes Satzgewicht der letzten fünf Einheiten (bei Gleichstand das höhere). */
export function workingWeight(sessions) {
  const counts = new Map();
  for (const s of sessions.slice(-5).flatMap(x => work(x.sets))) {
    if (s.weight_kg > 0) counts.set(s.weight_kg, (counts.get(s.weight_kg) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? null;
}

/* ── Statistik ─────────────────────────────────────────── */

/**
 * Entwicklung vom Anfang zum Ende einer Punktreihe. Verglichen werden Mediane der ersten und letzten Einheiten (1 bis 3 je Seite),
 * damit ein einzelner guter oder schlechter Tag das Ergebnis nicht bestimmt.
 */
export function progress(points, better, noisePct) {
  if (points.length < 2) return null;
  const k = points.length >= 9 ? 3 : points.length >= 4 ? 2 : 1, mid = list => median(list.map(p => p.value));
  const from = mid(points.slice(0, k)), to = mid(points.slice(-k)), abs = to - from, pct = from ? abs / from * 100 : null;
  const flat = pct == null ? !abs : Math.abs(pct) < noisePct;
  return { from, to, abs, pct, since: points[0].date, verdict: flat ? 'flat' : (better === 'down' ? -abs : abs) > 0 ? 'up' : 'down' };
}
/** Höchstens `max` Punkte: je gleich langem Zeitabschnitt bleibt die beste Einheit, also immer ein echter Wert. */
export function thin(points, better, max = 28) {
  if (points.length <= max) return points;
  const t0 = points[0].date, span = daysBetween(t0, points.at(-1).date) + 1, dir = better === 'down' ? -1 : 1, last = points.at(-1);
  const kept = [...groupBy(points, p => Math.floor(daysBetween(t0, p.date) / span * max)).values()].map(l => l.reduce((b, p) => (p.value * dir > b.value * dir ? p : b)));
  if (kept.at(-1) !== last) kept.push(last); // der aktuelle Stand bleibt sichtbar
  return kept;
}

/* ── Analyse einer Übung ───────────────────────────────── */

/**
 * @param {{ex:object, sets:object[], params?:object, now?:string, periodDays?:number|null, load?:string, metric?:string}} o
 *   sets dürfen Sätze anderer Übungen enthalten; ex.m muss aufgelöst sein.
 */
export function analyzeExercise({ ex, sets, params = PARAMS, now = localDate(), periodDays = null, load, metric }) {
  const noise = params.progression.noisePct;
  const own = sets.filter(s => s.exercise_id === ex.id && !isWarmup(s) && s.session_date <= now);
  const byLoad = groupBy(own, s => loadOf(s, ex));
  const loads = [...byLoad].map(([key, list]) => ({
    key, label: LOADS[key] || key, sets: list.length,
    last: list.reduce((m, s) => (s.session_date > m ? s.session_date : m), ''),
  })).sort((a, b) => b.last.localeCompare(a.last) || b.sets - a.sets);
  const useLoad = loads.some(l => l.key === load) ? load : loads[0]?.key ?? ex.m.load;
  const all = toSessions(byLoad.get(useLoad) || []);
  const from = periodDays ? addDays(now, -periodDays + 1) : null;
  const ctx = { params, load: useLoad, refWeight: workingWeight(all) };

  const available = metricsFor(ex.m.tracking)
    .map(m => ({ ...m, count: all.filter(s => m.of(s.sets, ctx)).length })).filter(m => m.count > 0);
  // Ohne ausdrückliche Wahl: erste Leistungsmetrik, die für die meisten Einheiten Werte liefert
  const metricKey = available.some(m => m.key === metric) ? metric
    : (available.find(m => m.count >= all.length * 0.6) || available[0])?.key ?? metricsFor(ex.m.tracking)[0].key;
  const M = METRICS[metricKey], dir = M.better === 'down' ? -1 : 1;

  let record = null;
  const points = [];
  for (const s of all) {
    const r = M.of(s.sets, ctx);
    if (!r) continue;
    const isPR = record != null && r.value * dir > record * dir + EPS;
    if (record == null || r.value * dir > record * dir) record = r.value;
    points.push({ key: s.key, date: s.date, mode: s.mode, value: r.value, best: r.best, sets: s.sets, isPR });
  }

  const inPeriod = p => !from || p.date >= from;
  const cur = points.filter(inPeriod), sessions = all.filter(inPeriod);
  const mid = list => median(list.map(p => p.value));

  const N = params.progression.stagnationSessions;
  let since = 0;
  for (let i = points.length - 1; i > 0 && !points[i].isPR; i--) since++;
  const stagnation = { active: false, sessions: since };
  // Dieselbe Mindestdauer und Schwelle wie in der Progression, damit sich Analyse und Empfehlung nicht widersprechen
  if (points.length >= N + 2 && since >= N && daysBetween(points.at(-1 - since).date, points.at(-1).date) >= params.progression.stagnationDays) {
    const late = mid(points.slice(-N)) * dir, early = mid(points.slice(-2 * N, -N)) * dir;
    stagnation.active = late <= early + Math.abs(early) * params.progression.stagnationPct / 100;
  }

  const res = {
    ex, tracking: ex.m.tracking, load: useLoad, loads, metric: metricKey, meta: M,
    metrics: available.map(({ key, label, short }) => ({ key, label, short })), refWeight: ctx.refWeight,
    points: cur, allPoints: points, sessions, allSessions: all, missing: sessions.length - cur.length,
    latest: points.at(-1) || null, record, progress: progress(cur, M.better, noise), stagnation,
    lastDays: all.length ? daysBetween(all.at(-1).date, now) : null,
  };
  res.hint = hintFor(res, params);
  return res;
}

/** Ein Satz, wenn die Zahl allein irreführen könnte, sonst null. */
function hintFor(r, params) {
  if (!r.points.length) return null;
  if (r.lastDays > 28) return `Letzte Einheit vor ${r.lastDays} Tagen.`;
  if (r.points.length < params.analytics.minSessionsTrend) return 'Noch zu wenige Einheiten für einen verlässlichen Verlauf.';
  if (r.stagnation.active) return `Seit ${r.stagnation.sessions} Einheiten kein neuer Bestwert.`;
  if (r.missing > 0 && r.metric === 'e1rm') return `${r.missing} ${r.missing === 1 ? 'Einheit' : 'Einheiten'} nur mit mehr als ${params.analytics.e1rmMaxReps} Wdh., daraus lässt sich kein 1RM schätzen.`;
  return null;
}

/* ── Bestleistungen ────────────────────────────────────── */

/** Bestleistungen für eine Belastungsart: Rekorde je Metrik und bei Gewichtsübungen Wdh.-Rekorde je Gewicht. */
export function personalRecords({ ex, sets, load, params = PARAMS }) {
  const useLoad = load || ex.m.load;
  const own = sets.filter(s => s.exercise_id === ex.id && !isWarmup(s) && loadOf(s, ex) === useLoad);
  const ctx = { params, load: useLoad, refWeight: null };
  const sessions = toSessions(own), records = [];
  for (const m of metricsFor(ex.m.tracking)) {
    if (m.key === 'reps_at') continue;
    const dir = m.better === 'down' ? -1 : 1;
    let best = null;
    for (const s of sessions) {
      const r = m.of(s.sets, ctx);
      if (r && (!best || r.value * dir > best.value * dir + EPS)) {
        best = { key: m.key, label: m.label, value: r.value, unit: m.unit, set: r.best, date: s.date };
      }
    }
    if (best) records.push(best);
  }
  const repRecords = ex.m.tracking !== 'weight' ? []
    : [...groupBy(own.filter(s => s.weight_kg > 0 && s.reps > 0), s => s.weight_kg)].map(([weight, list]) => {
      const b = list.reduce((x, y) => (y.reps > x.reps || (y.reps === x.reps && y.session_date < x.session_date) ? y : x));
      return { weight, reps: b.reps, date: b.session_date };
    }).sort((a, b) => b.weight - a.weight);
  return { records, repRecords };
}

/**
 * Prüft einen soeben absolvierten Satz gegen die bisherigen (candidate selbst wird ignoriert).
 * Ohne Vergleichsdaten gibt es bewusst keinen Rekord – der erste Satz ist die Ausgangslage.
 */
export function prCheck({ ex, sets, candidate, params = PARAMS }) {
  const out = {};
  if (isWarmup(candidate)) return out;
  const load = loadOf(candidate, ex), t = ex.m.tracking;
  const past = sets.filter(s => s.exercise_id === ex.id && s.id !== candidate.id && !isWarmup(s) && loadOf(s, ex) === load);
  if (!past.length) return out;
  const beats = (v, list) => v != null && list.length > 0 && v > Math.max(...list) + EPS;
  const vals = fn => past.map(fn).filter(v => v != null);
  const w = candidate.weight_kg, reps = candidate.reps;
  if (t === 'weight') {
    if (!(w > 0) || !(reps > 0)) return out;
    if (beats(w, vals(s => (s.reps > 0 ? s.weight_kg : null)))) out.weight = true;
    if (beats(e1rmOf(candidate, params), vals(s => e1rmOf(s, params)))) out.e1rm = true;
    if (!out.weight && beats(reps, past.filter(s => s.weight_kg >= w && s.reps > 0).map(s => s.reps))) out.reps = true;
  } else if (t === 'bodyweight') {
    const extra = s => s.weight_kg || 0;
    if (reps > 0 && beats(w || 0, past.map(extra))) out.weight = true;
    else if (beats(reps, past.filter(s => extra(s) >= (w || 0)).map(s => s.reps))) out.reps = true;
  } else if (t === 'assisted') {
    if (w == null || !(reps > 0)) return out;
    if (beats(-w, vals(s => (s.weight_kg == null ? null : -s.weight_kg)))) out.weight = true;
    else if (beats(reps, past.filter(s => s.weight_kg != null && s.weight_kg <= w).map(s => s.reps))) out.reps = true;
  } else if (beats(candidate.duration_seconds, vals(s => s.duration_seconds))) out.time = true;
  return out;
}

/* ── Übersicht und Verlauf ─────────────────────────────── */

/** Alle protokollierten Übungen mit Häufigkeit, zuletzt trainierte zuerst. */
export function trackedExercises({ exercises, sets }) {
  const by = groupBy(sets.filter(s => !isWarmup(s)), s => s.exercise_id);
  return exercises.filter(e => by.has(e.id)).map(ex => {
    const list = by.get(ex.id);
    return {
      ex, sets: list, sessions: new Set(list.map(keyer(list))).size,
      last: list.reduce((m, s) => (s.session_date > m ? s.session_date : m), ''),
    };
  }).sort((a, b) => b.last.localeCompare(a.last) || b.sessions - a.sessions);
}

/** Vorschläge zum Anheften: die in den letzten 120 Tagen am häufigsten trainierten Übungen. */
export function suggestPins({ exercises, sets, now = localDate(), limit = 4 }) {
  return trackedExercises({ exercises, sets: sets.filter(s => s.session_date >= addDays(now, -120)) })
    .sort((a, b) => b.sessions - a.sessions || b.last.localeCompare(a.last)).slice(0, limit).map(t => t.ex);
}

/** Trainingsverlauf für die Liste: gruppierte Trainings mit Titel, Modus, Dauer und Umfang. Neueste zuerst. */
export function workoutHistory({ logs, sets, exMap, sessionMap = new Map() }) {
  return groupWorkouts(sets, logs).map(w => {
    const working = w.sets.filter(s => !isWarmup(s)), session = sessionMap.get(w.session_id);
    return {
      ...w, title: w.log?.title || session?.title || null,
      mode: working.find(s => s.dup_mode)?.dup_mode || session?.dup_mode || null,
      minutes: w.log?.duration_minutes ?? null, setCount: working.length,
      exercises: [...new Set(w.sets.map(s => s.exercise_id))].map(id => exMap.get(id)).filter(Boolean),
      tonnage: tonnage(w.sets, exMap),
    };
  });
}
