// Wochenvolumen, Erholung und Befunde. Zählt Arbeitssätze, misst keine Physiologie.
import { GROUP_KEYS } from './taxonomy.js';
import { localDate, addDays, daysBetween, weekStart, WEEKDAYS, parseDate, sum } from './util.js';
import { explain } from './explain.js';

/** Satz mit tatsächlicher Leistung, kein Aufwärmsatz. */
export const isWorkSet = s => s.set_type !== 'warmup' && (s.reps > 0 || s.duration_seconds > 0);
export const setCredit = (s, params) => (s.set_type === 'drop' ? params.volume.dropCredit : 1);

/** Ruft fn(gruppe, gutschrift, direkt) für jede beteiligte Muskelgruppe auf. */
export function creditGroups(ex, n, params, fn) {
  for (const g of ex.m.primary) fn(g, n, true);
  for (const g of ex.m.secondary) fn(g, n * params.volume.secondaryCredit, false);
}

const empty = () => Object.fromEntries(GROUP_KEYS.map(g => [g, { direct: 0, indirect: 0, total: 0, sessions: 0 }]));
function add(out, days, ex, n, day, params) {
  if (ex.m.mobility) return;
  creditGroups(ex, n, params, (g, c, direct) => {
    const o = out[g];
    if (!o) return;
    o[direct ? 'direct' : 'indirect'] += c;
    o.total += c;
    if (direct) (days[g] ||= new Set()).add(day);
  });
}
const finish = (out, days) => { for (const g in days) out[g].sessions = days[g].size; return out; };

/** Gewichtete Arbeitssätze pro Muskelgruppe zwischen from und to (YYYY-MM-DD, beide inklusive). */
export function weeklyVolume({ sets, exMap, from, to, params }) {
  const out = empty(), days = {};
  for (const s of sets) {
    if (s.session_date < from || s.session_date > to || !isWorkSet(s)) continue;
    const ex = exMap.get(s.exercise_id);
    if (ex) add(out, days, ex, setCredit(s, params), s.session_date, params);
  }
  return finish(out, days);
}

/** Einträge einer Plan-Session, auch im alten Format (nur IDs). */
export const planItems = ses => (ses.exercise_ids || []).map(c => (typeof c === 'string' ? { exercise_id: c, sets: 3 } : { ...c, sets: c.sets || 3 }));

/** Geplantes Volumen einer Liste von Plan-Sessions. */
export function plannedVolume({ sessions, exMap, params }) {
  const out = empty(), days = {};
  for (const ses of sessions) {
    if (ses.dup_mode === 'flexibility') continue;
    for (const it of planItems(ses)) {
      const ex = exMap.get(it.exercise_id);
      if (ex) add(out, days, ex, it.sets, `${ses.week}:${ses.weekday}`, params);
    }
  }
  return finish(out, days);
}

export function volumeStatus(total, [min, max]) {
  return total <= 0 ? 'none' : total < min ? 'under' : total > max ? 'over' : 'ok';
}

/** Zeitpunkt eines Satzes: Erfassungszeit, falls am Trainingstag erfasst, sonst Mittag des Tages. */
function timeOf(s) {
  if (s.created_at) {
    const t = new Date(s.created_at);
    const late = t - parseDate(s.session_date); // parseDate = Mittag; Training darf über Mitternacht dauern (bis 6 Uhr)
    if (localDate(t) === s.session_date || (late > 0 && late < 18 * 36e5)) return +t;
  }
  return +parseDate(s.session_date);
}

/** Geschätzte Bereitschaft pro Muskelgruppe. 1 = Regel-Erholung abgeschlossen. */
export function recovery({ sets, exMap, now, params }) {
  const R = params.recovery, today = localDate(now), from = addDays(today, -6), recent = addDays(today, -60);
  const last = {}, doses = {};
  for (const s of sets) {
    if (s.session_date > today || s.session_date < recent || !isWorkSet(s)) continue;
    const ex = exMap.get(s.exercise_id);
    if (!ex || ex.m.mobility) continue;
    const t = Math.min(+now, timeOf(s));
    creditGroups(ex, setCredit(s, params), params, (g, c, direct) => {
      if (direct && t > (last[g] || 0)) last[g] = t;
      if (s.session_date < from) return;
      const d = ((doses[g] ||= {})[s.session_date] ||= { n: 0, t: 0 });
      d.n += c; d.t = Math.max(d.t, t);
    });
  }
  const out = {};
  for (const g of GROUP_KEYS) {
    let residual = 0, fatigue = 0;
    for (const d of Object.values(doses[g] || {})) {
      const need = (R.hours[g] || 48) * Math.max(0.4, Math.min(1.4, d.n / R.fullDoseSets));
      const left = Math.max(0, 1 - (now - d.t) / 3600000 / need);
      residual += left * Math.min(1, d.n / (R.fullDoseSets / 2));
      fatigue += left * d.n;
    }
    out[g] = {
      lastAt: last[g] ? new Date(last[g]).toISOString() : null,
      hoursSince: last[g] ? Math.round((now - last[g]) / 3600000) : null,
      readiness: Math.max(0, 1 - residual), fatigue: Math.round(fatigue * 10) / 10,
    };
  }
  return out;
}

/** Volumen der letzten Kalenderwochen, älteste zuerst; die letzte ist die laufende. */
export function weekHistory({ sets, exMap, weeks = 8, now, params }) {
  const cur = weekStart(localDate(now)), first = addDays(cur, -7 * (weeks - 1));
  const buckets = Array.from({ length: weeks }, () => []);
  for (const s of sets) {
    if (s.session_date < first) continue;
    const i = Math.floor(daysBetween(first, s.session_date) / 7);
    if (i < weeks) buckets[i].push(s);
  }
  return buckets.map((b, i) => {
    const start = addDays(first, 7 * i);
    return { start, volume: weeklyVolume({ sets: b, exMap, from: start, to: addDays(start, 6), params }) };
  });
}

/** Wenige, belegbare Befunde: Warnungen zuerst, höchstens sechs. */
export function findings({ sets, exMap, sessions = [], now, params }) {
  const out = [], today = localDate(now), L = params.volume.lookbackDays, W = L / 7;
  const push = (code, group, severity, data) => out.push({ code, group, severity, text: explain(code, data) });
  const work = sets.filter(isWorkSet);
  const days = (a, b) => new Set(work.filter(s => s.session_date > a && s.session_date <= b).map(s => s.session_date)).size;
  const recent = days(addDays(today, -L), today), before = days(addDays(today, -2 * L), addDays(today, -L));
  const month = weeklyVolume({ sets: work, exMap, from: addDays(today, 1 - L), to: today, params });
  const week = weeklyVolume({ sets: work, exMap, from: addDays(today, -6), to: today, params });

  for (const g of GROUP_KEYS) {
    const max = params.targets[g][1];
    if (week[g].total > max * 1.15) push('excessive', g, 'warn', { group: g, total: week[g].total, max });
  }
  if (recent >= 4) {
    // Nur die auffälligsten Lücken, gemessen an dem, was insgesamt trainiert wurde
    const rel = g => month[g].total / W / Math.max(1, params.targets[g][0]);
    const avg = sum(GROUP_KEYS.map(rel)) / GROUP_KEYS.length;
    GROUP_KEYS.filter(g => (params.priorities[g] ?? 1) > 0 && rel(g) < Math.min(0.5, avg * 0.6))
      .sort((a, b) => rel(a) - rel(b)).slice(0, 3)
      .forEach(g => push('neglected', g, 'warn', { group: g, avg: month[g].total / W, min: params.targets[g][0], weeks: W }));
    const p = month.chest.total + month.front_delts.total, q = month.back.total + month.rear_delts.total;
    if (p + q >= 12) {
      if (p > q * 1.6) push('push_heavy', 'back', 'info', { push: p, pull: q });
      else if (q > p * 1.6) push('pull_heavy', 'chest', 'info', { push: p, pull: q });
    }
  }
  if (before >= 4 && recent <= before * 0.6) push('consistency_down', null, 'info', { recent, before, weeks: W });
  else if (recent >= 4 && before > 0 && recent >= before * 1.5) push('consistency_up', null, 'info', { recent, before, weeks: W });

  // Plan: gleiche Muskelgruppe mit zu wenig Abstand (Zyklus A → B → A) und doppelte Übungsfamilien
  const active = sessions.filter(s => (s.week === 'A' || s.week === 'B') && s.dup_mode !== 'flexibility');
  const slots = [];
  ['A', 'B'].forEach((week_, wi) => WEEKDAYS.forEach((weekday, di) => {
    const ses = active.filter(s => s.week === week_ && s.weekday === weekday);
    if (ses.length) slots.push({ i: wi * 7 + di, week: week_, weekday, vol: plannedVolume({ sessions: ses, exMap, params }) });
  }));
  const conflicts = [];
  slots.forEach((a, k) => {
    const b = slots[(k + 1) % slots.length];
    if (a === b) return;
    const gap = ((b.i - a.i + 14) % 14) * 24;
    for (const g of GROUP_KEYS) {
      if (a.vol[g].direct >= 4 && b.vol[g].direct >= 4 && gap < params.recovery.hours[g] * params.recovery.planGapFactor)
        conflicts.push({ group: g, from: a, to: b, hours: gap, n: a.vol[g].direct + b.vol[g].direct });
    }
  });
  conflicts.sort((a, b) => b.n - a.n).slice(0, 2).forEach(c => push('plan_recovery', c.group, 'warn', c));
  let overlap = null;
  for (const ses of active) {
    const subs = {};
    for (const it of planItems(ses)) {
      const ex = exMap.get(it.exercise_id);
      if (ex) (subs[ex.m.sub] ||= []).push(ex);
    }
    for (const l of Object.values(subs)) {
      if (l.length >= 3 && (!overlap || l.length > overlap.n)) overlap = { n: l.length, group: l[0].m.primary[0], week: ses.week, weekday: ses.weekday };
    }
  }
  if (overlap) push('overlap', overlap.group, 'info', overlap);
  const rank = f => (f.severity === 'warn' ? 0 : 1);
  return out.sort((a, b) => rank(a) - rank(b)).slice(0, 6);
}

/** Trainingstage je Hauptmuskel vor `date`, neueste zuerst. */
function muscleDays(sets, exMap, date) {
  const seen = {}, prev = {};
  for (const s of sets) {
    const d = s.session_date;
    if (d >= date || !isWorkSet(s) || prev[s.exercise_id] === d) continue; // weitere Sätze derselben Übung am selben Tag
    prev[s.exercise_id] = d;
    for (const g of exMap.get(s.exercise_id)?.m.primary || []) (seen[g] ||= new Set()).add(d);
  }
  return Object.entries(seen).map(([g, d]) => [g, [...d].sort().reverse()]);
}
/** {last, resumed} in einem Durchgang, siehe lastTrained und resumedOn. */
export function muscleHistory(sets, exMap, date, breakDays = 28) {
  const last = {}, resumed = {}, from = addDays(date, -breakDays), num = new Map();
  const day = x => num.get(x) ?? num.set(x, daysBetween('2000-01-01', x)).get(x); // jedes Datum nur einmal umrechnen
  for (const [g, d] of muscleDays(sets, exMap, date)) {
    const i = d.findIndex((x, k) => d[k + 1] && day(x) - day(d[k + 1]) >= breakDays);
    if (i >= 0) resumed[g] = d[i];
    if (!(resumed[g] >= from)) last[g] = d[0];
  }
  return { last, resumed };
}
/** Je Hauptmuskel der erste Tag nach der letzten Pause von mindestens `breakDays`; ohne Pause fehlt der Eintrag. */
export const resumedOn = (...a) => muscleHistory(...a).resumed;
/**
 * Letzter Tag vor `date`, an dem ein Muskel als Hauptmuskel trainiert wurde. Muskeln im Wiedereinstieg (seit weniger als
 * `breakDays` nach einer ebenso langen Pause) fehlen: Ein leichtes erstes Training belegt noch keine erhaltene Kraft.
 */
export const lastTrained = (...a) => muscleHistory(...a).last;
