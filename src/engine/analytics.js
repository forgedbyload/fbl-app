// Fortschrittsanalyse – generisch für jede Übung, gesteuert über Tracking-Art und Metrik-Register.
// Reine Funktionen: Sätze rein, Kennzahlen raus.
import { groupWorkouts, tonnage } from './history.js';
import { PARAMS } from './params.js';
import { LOADS, loadFactor } from './taxonomy.js';
import { addDays, daysBetween, fmt, groupBy, localDate, median, sum, weekStart } from './util.js';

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

/** Fasst Sätze zu Einheiten zusammen, zeitlich aufsteigend. */
export function toSessions(sets) {
  return [...groupBy(sets, sessionKey)].map(([key, items]) => {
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
const total = (sets, fn) => { const v = sum(sets.map(fn)); return v > 0 ? { value: v, best: null } : null; };

/** Metrik-Register. better: 'up' = höher ist besser, 'down' = tiefer ist besser, null = neutral (Umfang). */
export const METRICS = {
  e1rm: {
    label: 'Geschätztes 1RM', short: '1RM', unit: 'kg', digits: 1, better: 'up', tracking: ['weight'],
    of: (sets, c) => maxBy(work(sets), s => e1rmOf(s, c.params)),
  },
  top: {
    label: 'Höchstes Gewicht', short: 'Gewicht', unit: 'kg', digits: 1, better: 'up', tracking: ['weight'],
    of: sets => maxBy(work(sets), s => (s.weight_kg > 0 && s.reps > 0 ? s.weight_kg : null)),
  },
  reps_at: {
    label: 'Wiederholungen beim Arbeitsgewicht', short: 'Wdh.', unit: 'Wdh.', digits: 0, better: 'up', tracking: ['weight'],
    of: (sets, c) => maxBy(work(sets), s => (c.refWeight != null && Math.abs(s.weight_kg - c.refWeight) < 0.01 ? s.reps : null)),
  },
  volume: {
    label: 'Tonnage', short: 'Tonnage', unit: 'kg', digits: 0, better: null, tracking: ['weight'],
    of: (sets, c) => total(sets, s => (s.weight_kg || 0) * (s.reps || 0) * loadFactor(c.load)),
  },
  best_reps: {
    label: 'Meiste Wiederholungen', short: 'Wdh.', unit: 'Wdh.', digits: 0, better: 'up', tracking: ['bodyweight'],
    of: sets => maxBy(work(sets), s => s.reps || null),
  },
  assist: {
    label: 'Unterstützung', short: 'Hilfe', unit: 'kg', digits: 1, better: 'down', tracking: ['assisted'],
    of: sets => {
      const b = maxBy(work(sets), s => (s.weight_kg != null && s.reps > 0 ? -s.weight_kg : null));
      return b && { value: -b.value || 0, best: b.best };
    },
  },
  total_reps: {
    label: 'Wiederholungen gesamt', short: 'Wdh. gesamt', unit: 'Wdh.', digits: 0, better: null, tracking: ['bodyweight', 'assisted'],
    of: sets => total(sets, s => s.reps || 0),
  },
  hold: {
    label: 'Längste Haltezeit', short: 'Haltezeit', unit: 's', digits: 0, better: 'up', tracking: ['time'],
    of: sets => maxBy(work(sets), s => s.duration_seconds || null),
  },
  total_time: {
    label: 'Haltezeit gesamt', short: 'Zeit gesamt', unit: 's', digits: 0, better: null, tracking: ['time'],
    of: sets => total(sets, s => s.duration_seconds || 0),
  },
  sets: {
    label: 'Arbeitssätze', short: 'Sätze', unit: 'Sätze', digits: 0, better: null, tracking: ['weight', 'bodyweight', 'assisted', 'time'],
    of: sets => total(work(sets), () => 1),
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

export function ewma(values, alpha) {
  let e = null;
  return values.map(v => (e = e == null ? v : alpha * v + (1 - alpha) * e));
}
/** Theil–Sen: Median aller paarweisen Steigungen (pro Tag) – unempfindlich gegen einzelne Ausreisser. */
export function theilSen(pts) {
  const slopes = [];
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[j].x - pts[i].x;
      if (dx > 0) slopes.push((pts[j].y - pts[i].y) / dx);
    }
  }
  return median(slopes);
}
const pct = (now, before) => (now == null || !before ? null : (now - before) / before * 100);

/* ── Analyse einer Übung ───────────────────────────────── */

/**
 * @param {{ex:object, sets:object[], params?:object, now?:string, periodDays?:number|null, load?:string, metric?:string}} o
 *   sets dürfen Sätze anderer Übungen enthalten; ex.m muss aufgelöst sein.
 */
export function analyzeExercise({ ex, sets, params = PARAMS, now = localDate(), periodDays = null, load, metric }) {
  const A = params.analytics, noise = params.progression.noisePct;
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
    : (available.find(m => m.better && m.count >= all.length * 0.6) || available[0])?.key ?? metricsFor(ex.m.tracking)[0].key;
  const M = METRICS[metricKey], dir = M.better === 'down' ? -1 : 1;

  let record = null;
  const points = [];
  for (const s of all) {
    const r = M.of(s.sets, ctx);
    if (!r) continue;
    const isPR = !!M.better && record != null && r.value * dir > record * dir + EPS;
    if (record == null || r.value * dir > record * dir) record = r.value;
    points.push({ key: s.key, date: s.date, mode: s.mode, value: r.value, best: r.best, sets: s.sets, isPR });
  }
  ewma(points.map(p => p.value), A.ewmaAlpha).forEach((v, i) => { points[i].trend = v; });

  const inPeriod = p => !from || p.date >= from;
  const cur = points.filter(inPeriod), sessions = all.filter(inPeriod);
  const prev = from ? points.filter(p => p.date < from && p.date >= addDays(from, -periodDays)) : [];

  // Veränderungsrate: nur mit genug Einheiten über mindestens drei Wochen
  const span = cur.length ? daysBetween(cur[0].date, cur.at(-1).date) : 0;
  let rate = null;
  if (cur.length >= A.minSessionsTrend && span >= 21) {
    const perDay = theilSen(cur.map(p => ({ x: daysBetween(cur[0].date, p.date), y: p.value })));
    const mid = median(cur.map(p => p.value));
    rate = { perMonth: perDay * 30, pct: mid ? perDay * 30 / mid * 100 : null };
  }
  const mid = list => median(list.map(p => p.value));
  const change = cur.length >= 2 && prev.length >= 2
    ? { pct: pct(mid(cur), mid(prev)), current: mid(cur), previous: mid(prev), days: periodDays } : null;
  const before3 = points.slice(-6, -3);
  const recent = before3.length >= 2 ? pct(mid(points.slice(-3)), mid(before3)) : null;

  const N = params.progression.stagnationSessions;
  let since = 0;
  for (let i = points.length - 1; i > 0 && !points[i].isPR; i--) since++;
  const stagnation = { active: false, sessions: since };
  if (M.better && points.length >= N + 2 && since >= N) {
    const late = mid(points.slice(-N)) * dir, early = mid(points.slice(-2 * N, -N)) * dir;
    stagnation.active = late <= early + Math.abs(early) * noise / 100;
  }

  const start = sessions.length ? (from && all[0].date < from ? from : sessions[0].date) : null;
  const weeksTotal = start ? daysBetween(weekStart(start), weekStart(now)) / 7 + 1 : 0;
  const weeksActive = new Set(sessions.map(s => weekStart(s.date))).size;
  const res = {
    ex, tracking: ex.m.tracking, load: useLoad, loads, metric: metricKey, meta: M,
    metrics: available.map(({ key, label, short }) => ({ key, label, short })), refWeight: ctx.refWeight,
    points: cur, allPoints: points, sessions, allSessions: all, missing: sessions.length - cur.length,
    latest: points.at(-1) || null, record,
    best: cur.reduce((b, p) => (!b || p.value * dir > b.value * dir ? p : b), null),
    rate, change, recent, stagnation,
    frequency: weeksTotal ? sessions.length / weeksTotal : 0, consistency: weeksTotal ? weeksActive / weeksTotal : 0,
    weeksActive, weeksTotal, lastDays: all.length ? daysBetween(all.at(-1).date, now) : null, noisePct: noise,
  };
  res.summary = summarize(res, A.minSessionsTrend);
  return res;
}

/** Bewertet eine prozentuale Veränderung aus Trainingssicht: 'up' | 'down' | 'flat' (Rauschen) | null. */
export function verdict(metricKey, p, noisePct) {
  if (p == null) return null;
  if (Math.abs(p) < noisePct) return 'flat';
  return (METRICS[metricKey].better === 'down' ? -p : p) > 0 ? 'up' : 'down';
}

function summarize(r, minSessions) {
  const n = r.points.length, name = r.meta.label;
  if (!r.allSessions.length) return 'Noch keine Sätze protokolliert.';
  if (!n) return 'Im gewählten Zeitraum gibt es keine auswertbare Einheit.';
  if (n < minSessions) {
    return `Erst ${n} ${n === 1 ? 'Einheit' : 'Einheiten'} im Zeitraum. Für eine Aussage zum Verlauf braucht es mindestens ${minSessions}.`;
  }
  const out = [];
  if (r.rate) {
    const t = verdict(r.metric, r.rate.pct, r.noisePct / 3); // Rate pro Monat: strengere Schwelle als für Einzelwerte
    const amount = `${fmt(Math.abs(r.rate.perMonth), 1)} ${r.meta.unit} pro Monat`;
    out.push(t === 'flat' ? `${name}: im Zeitraum stabil, die Unterschiede liegen im Bereich normaler Schwankung.`
      : !r.meta.better ? `${name}: rund ${amount} ${r.rate.perMonth > 0 ? 'mehr' : 'weniger'}. Das beschreibt den Umfang und ist für sich allein kein Leistungszuwachs.`
        : `${name}: ${t === 'up' ? 'Verbesserung' : 'Rückgang'} um rund ${amount}.`);
  } else out.push('Die Einheiten liegen zeitlich zu nah beieinander, um eine Entwicklung zu berechnen.');
  if (r.lastDays > 21) out.push(`Die letzte Einheit liegt ${r.lastDays} Tage zurück.`);
  else if (r.stagnation.active) out.push(`Seit ${r.stagnation.sessions} Einheiten kam kein neuer Bestwert dazu.`);
  return out.join(' ');
}

/* ── Bestleistungen ────────────────────────────────────── */

/** Bestleistungen für eine Belastungsart: Rekorde je Metrik und bei Gewichtsübungen Wdh.-Rekorde je Gewicht. */
export function personalRecords({ ex, sets, load, params = PARAMS }) {
  const useLoad = load || ex.m.load;
  const own = sets.filter(s => s.exercise_id === ex.id && !isWarmup(s) && loadOf(s, ex) === useLoad);
  const ctx = { params, load: useLoad, refWeight: null };
  const sessions = toSessions(own), records = [];
  for (const m of metricsFor(ex.m.tracking)) {
    if (m.key === 'sets' || m.key === 'reps_at') continue;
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
    if (beats(reps, vals(s => s.reps))) out.reps = true;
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
      ex, sets: list, sessions: new Set(list.map(sessionKey)).size,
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
