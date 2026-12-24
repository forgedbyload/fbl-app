// Empfehlung für die nächste Einheit einer Übung. Vorsichtig: im Zweifel Gewicht halten.
import { groupBy, median, daysBetween, localDate, clamp, mean } from './util.js';
import { isWorkSet } from './volume.js';
import { explain } from './explain.js';

/** Verfügbare Gewichte passend zum Lasttyp. rack: Array oder {dumbbell:[], kettlebell:[], barbell:[]} */
export function rackFor(rack, load) {
  if (Array.isArray(rack)) return rack;
  return rack?.[load] || rack?.[(load || '').split('_')[0]] || null;
}
const EPS = 1e-6;
const stepOf = (ex, w) => ex.m.increment || (ex.m.load === 'barbell' ? 2.5 : w < 10 ? 1 : 2);
const up = (w, rack, ex) => (rack?.length ? rack.find(x => x > w + EPS) ?? null : w + stepOf(ex, w));
const down = (w, rack, ex) => (rack?.length ? rack.filter(x => x < w - EPS).at(-1) ?? null : Math.max(0, w - stepOf(ex, w)));
/** Auf ein vorhandenes Gewicht abrunden (nie über den Zielwert, ausser das leichteste ist schwerer). */
function floorTo(w, rack, ex) {
  if (rack?.length) return rack.filter(x => x <= w + EPS).at(-1) ?? rack[0];
  const s = stepOf(ex, w);
  return Math.floor((w + EPS) / s) * s;
}
const e1rm = (r, max) => r.weight_kg * (1 + Math.min(max, r.reps + (r.rir ?? 0)) / 30);

/** Fasst Sätze eines Tages zusammen; Arbeitsgewicht = häufigstes Gewicht, bei Gleichstand das schwerere. */
function summarise(date, rows, params) {
  const max = params.analytics.e1rmMaxReps;
  const [weight, top] = [...groupBy(rows, r => r.weight_kg)].sort((a, b) => b[1].length - a[1].length || b[0] - a[0])[0];
  const reps = top.map(r => r.reps), rirs = top.map(r => r.rir).filter(v => v != null);
  const bestSet = rows.reduce((a, b) => (e1rm(b, max) > e1rm(a, max) ? b : a));
  return {
    date, rows, mode: rows[0].dup_mode, weight, med: median(reps), min: Math.min(...reps),
    rir: rirs.length ? Math.min(...rirs) : null, best: e1rm(bestSet, max), bestSet,
  };
}

/**
 * muscleGap (optional): Tage, seit der Hauptmuskel zuletzt mit irgendeiner Übung trainiert wurde.
 * resumed (optional): erster Tag nach der letzten langen Pause des Hauptmuskels, null ohne Pause. Fehlt die Angabe, zählen die Lücken der Übung selbst.
 */
export function recommend({ ex, sets, mode = 'hyper', params, rack, now, muscleGap = null, resumed }) {
  if (mode === 'kraft' && !ex.m.compound) mode = 'hyper'; // wie im Planer: Einzelübungen nie mit 4–6 Wdh.
  const P = params.progression, M = params.modes[mode] || params.modes.hyper;
  const [lo, hi] = M.reps || params.modes.hyper.reps;
  const mk = (action, code, weight, reps, data = {}, extra = {}) => ({
    action, code, weight, reps, targetReps: [lo, hi], sets: M.sets, rir: M.rir,
    reason: explain(code, data), bigJump: false, stagnation: false, ...extra,
  });
  const own = sets.filter(s => s.exercise_id === ex.id && isWorkSet(s) && s.set_type !== 'drop');
  const byDay = (rows, key = s => s.session_date) => [...groupBy(rows, key)].sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));

  if (ex.m.tracking === 'time') {
    const day = byDay(own.filter(s => s.duration_seconds > 0))[0];
    if (!day) return mk('start', 'start_bw', null, null);
    const last = Math.round(median(day[1].map(s => s.duration_seconds)));
    const gone = daysBetween(day[0], localDate(now)), rested = gone >= P.layoffDays && !(muscleGap != null && muscleGap <= P.rotationDays);
    if (rested) { const easy = Math.max(5, Math.floor(last * (1 - P.layoffPct * (gone >= 3 * P.layoffDays ? 2 : 1) / 100) / 5) * 5); return mk('reduce', 'layoff_time', null, null, { days: gone, last }, { seconds: easy }); }
    return mk('reps', 'time_up', null, null, { last, next: last + 5 }, { seconds: last + 5 });
  }
  if (ex.m.tracking === 'bodyweight') {
    const byD = byDay(own.filter(s => s.reps > 0)), days = byD.map(d => median(d[1].map(s => s.reps)));
    const extra = byD.length ? median(byD[0][1].map(s => s.weight_kg || 0)) || null : null; // Zusatzgewicht beibehalten
    if (!days.length) return mk('start', 'start_bw', null, lo);
    const last = Math.floor(days[0]), gone = daysBetween(byD[0][0], localDate(now));
    if (gone >= P.layoffDays && !(muscleGap != null && muscleGap <= P.rotationDays)) return mk('reduce', 'layoff_reps', extra, Math.max(1, Math.floor(last * (1 - P.layoffPct * (gone >= 3 * P.layoffDays ? 2 : 1) / 100))), { days: gone, last });
    // Ohne Zusatzgewicht gibt es nichts zu senken: nie weniger vorschlagen, als zuletzt gelungen ist
    if (days.length >= P.confirmSessions && days.slice(0, P.confirmSessions).every(r => r >= hi)) return mk('increase', 'bw_harder', extra, Math.max(hi, last), { hi });
    return mk('reps', 'bw_reps', extra, Math.max(last, Math.min(P.maxReps, Math.max(lo, last + 1))), { last: days[0] });
  }

  if (ex.m.tracking === 'assisted') {
    // Das Gewicht ist hier Hilfe: weniger = schwerer. Ohne Hilfe wird 0 oder null protokolliert.
    const src = own.filter(s => s.reps > 0).map(s => ({ ...s, weight_kg: s.weight_kg || 0 }));
    if (!src.length) return mk('start', 'start', null, lo);
    const R = rackFor(rack, src[0].equipment || ex.m.load), days = byDay(src, s => `${s.session_date}|${s.dup_mode || ''}`).map(([, r]) => summarise(r[0].session_date, r, params));
    const cur = days.find(s => !s.mode || s.mode === mode) || days[0], w = cur.weight, gone = daysBetween(days[0].date, localDate(now)), next = up(w, R, ex) ?? w;
    const more = gone >= 3 * P.layoffDays ? up(next, R, ex) ?? next : next; // sehr lange Pause: zwei Stufen
    if (gone >= P.layoffDays && !(muscleGap != null && muscleGap <= P.rotationDays && gone < 3 * P.layoffDays)) return mk(more > w ? 'reduce' : 'hold', more > w ? 'layoff' : 'layoff_hold', more, lo, { days: gone });
    const same = days.filter(s => !s.mode || s.mode === mode), last = same.slice(0, P.confirmSessions);
    if (cur.med < lo && more > w && (cur.min <= lo - 2 || (same[1] && same[1].weight <= w + EPS && same[1].med < lo))) return mk('reduce', 'assist_up', more, lo, { from: w, to: more, lo });
    if (w > EPS && last.length >= P.confirmSessions && last.every(s => s.weight <= w + EPS && s.min >= hi)) { const to = down(w, R, ex) ?? 0; return mk('increase', 'assist_down', to, lo, { from: w, to }); }
    return mk('reps', 'add_reps', w, clamp(Math.floor(cur.med) + 1, lo, hi), { hi, last: cur.med, assist: true });
  }

  // Nur Sätze mit demselben Lasttyp vergleichen (Kettlebell ≠ Kurzhantel)
  const weighted = own.filter(s => s.weight_kg > 0 && s.reps > 0);
  if (!weighted.length) return mk('start', 'start', null, lo);
  const loadOf = s => s.equipment || ex.m.load;
  const newest = byDay(weighted)[0][1];
  const load = [...groupBy(newest, loadOf)].sort((a, b) => b[1].length - a[1].length)[0][0];
  const R = rackFor(rack, load);
  const every = byDay(weighted.filter(s => loadOf(s) === load), s => `${s.session_date}|${s.dup_mode || ''}`).map(([, r]) => summarise(r[0].session_date, r, params));
  // Nach einer langen Pause des Muskels zählen nur noch die Einheiten seit dem Wiedereinstieg, in jedem Modus
  const cut = resumed === undefined ? every.findIndex((s, i) => every[i + 1] && daysBetween(every[i + 1].date, s.date) >= P.layoffDays) + 1
    : resumed ? every.filter(s => s.date >= resumed).length : 0;
  const all = cut ? every.slice(0, cut) : every;
  const isoKraft = s => s.mode === 'kraft' && mode === 'hyper' && !ex.m.compound && s.med >= lo; // Planer plant Einzelübungen am Krafttag mit 8–12 Wdh.
  const same = all.filter(s => !s.mode || s.mode === mode || isoKraft(s));
  const gap = Math.max(0, daysBetween(all[0].date, localDate(now)));
  const base = { load };

  const layoff = w => {
    // Übung pausiert, Muskel nicht: die Kraft ist weitgehend da, nur die Gewöhnung fehlt
    if (muscleGap != null && muscleGap <= P.rotationDays && gap < 3 * P.layoffDays) return mk('hold', 'rotation_return', w, lo, { days: gap }, base);
    const pct = P.layoffPct * (gap >= 3 * P.layoffDays ? 2 : 1);
    const lighter = Math.min(floorTo(w * (1 - pct / 100), R, ex), w);
    return mk(lighter < w ? 'reduce' : 'hold', lighter < w ? 'layoff' : 'layoff_hold', lighter, lo, { days: gap }, base);
  };

  // Keine (aktuellen) Daten in diesem Modus: aus der geschätzten Leistung ableiten
  if (!same.length || daysBetween(same[0].date, all[0].date) > P.modeStaleDays) {
    const ref = all.slice(0, 3).reduce((a, b) => (b.best > a.best ? b : a));
    const est = floorTo(ref.best / (1 + (hi + M.rir) / 30), R, ex);
    // Ein bewusst leichter Wiedereinstieg sagt wenig über die anderen Modi. War die Pause nicht sehr lang, gilt dort das frühere Gewicht mit dem üblichen Abzug.
    const old = every.slice(all.length).find(s => s.mode === mode && s.med >= lo && daysBetween(s.date, localDate(now)) < 3 * P.layoffDays);
    const keep = old ? floorTo(old.weight * (1 - P.layoffPct / 100), R, ex) : 0;
    if (gap >= P.layoffDays) return keep >= est ? mk('reduce', 'layoff', keep, lo, { days: gap }, base) : layoff(est);
    if (keep > est) return mk('reduce', 'layoff', keep, lo, { days: daysBetween(old.date, localDate(now)) }, base);
    const w = est;
    return mk('hold', 'from_e1rm', w, lo, { weight: ref.bestSet.weight_kg, reps: ref.bestSet.reps }, base);
  }
  const cur = same[0], w = cur.weight;
  if (gap >= P.layoffDays) return layoff(w);

  // Stillstand: beste Leistung der letzten n Einheiten übertrifft die davor nicht klar
  const n = P.stagnationSessions;
  let stagnation = false, avgGap = null;
  let span = n;
  while (span < same.length && daysBetween(same[span].date, same[0].date) < P.stagnationDays) span++;
  if (same.length >= span + 2) {
    const recent = same.slice(0, span), prior = same.slice(span, 2 * span);
    // Ohne die Wiederholungsgrenze der 1RM-Schätzung: verglichen wird nur innerhalb desselben Modus
    const top = list => Math.max(...list.flatMap(s => s.rows.map(r => r.weight_kg * (1 + r.reps / 30))));
    stagnation = top(recent) <= top(prior) * (1 + P.stagnationPct / 100);
    avgGap = Math.round(mean(recent.map((s, i) => daysBetween(same[i + 1].date, s.date))));
  }
  const X = { ...base, stagnation }, XF = { ...base };
  const plusOne = cur.med >= hi ? Math.max(Math.floor(cur.med), Math.min(P.maxReps, Math.floor(cur.med) + (P.scheme === 'reps' ? 1 : 0))) : clamp(Math.floor(cur.med) + 1, lo, hi);

  // Unter dem Zielbereich: einmalige Schwäche tolerieren, deutliches oder wiederholtes Verfehlen nicht
  if (cur.med < lo) {
    const prev = same[1], to = down(w, R, ex);
    if (to && (cur.min <= lo - 2 || (prev && prev.weight >= w - EPS && prev.med < lo))) {
      // Wurde das leichtere Gewicht in dieser Einheit schon bewegt, zählt die dort erreichte Leistung als Ziel
      const done = cur.rows.filter(s => Math.abs(s.weight_kg - to) < EPS).map(s => s.reps);
      return mk('reduce', 'reduce_low', to, clamp(Math.max(lo, ...done), lo, hi), { from: w, lo }, X);
    }
    return mk('hold', !to && prev && prev.med < lo ? 'hold_lightest' : 'hold_low', w, lo, { lo }, X);
  }

  const goal = P.scheme === 'load' ? lo : hi;
  const next = up(w, R, ex);
  const pct = next ? (next / w - 1) * 100 : 0;
  const big = pct > P.maxIncreasePct;
  // Beim nächsten Gewicht müssen nach Epley mindestens lo / 2 Wiederholungen übrig bleiben
  const need = big ? Math.max(goal + (P.scheme !== 'load' ? P.bigJumpExtraReps : 0), Math.ceil(30 * (next / w * (1 + lo / 60) - 1) - EPS)) : goal;
  const reached = (s, r) => s.weight >= w - EPS && s.min >= r;

  if (P.scheme !== 'reps' && reached(cur, goal)) {
    if (cur.rir != null && cur.rir < P.minRirForIncrease) return mk('hold', 'rir_low', w, goal, { rir: cur.rir }, X);
    if (next == null || need > P.maxReps) return mk('reps', 'rack_max', w, Math.min(P.maxReps, Math.floor(cur.med) + 1), {}, X);
    const last = same.slice(0, P.confirmSessions);
    if (last.length < P.confirmSessions || !last.every(s => reached(s, goal))) return mk('hold', 'confirm', w, goal, { hi: goal }, X);
    if (!reached(cur, need)) return mk('reps', 'jump_first_reps', w, need, { next, reps: need }, X);
    return big ? mk('increase', 'increase_big', next, lo, { from: w, hi: goal, pct }, { ...XF, bigJump: true })
      : mk('increase', 'increase', next, lo, { from: w, hi: goal, n: last.length }, XF);
  }

  if (stagnation) {
    if (avgGap > P.lowFrequencyDays) return mk('hold', 'stagnation_frequency', w, plusOne, { n: span, gap: avgGap }, X);
    const peak = Math.max(...same.slice(0, span).map(s => s.weight));
    const lighter = floorTo(w * (1 - P.deloadPct / 100), R, ex);
    // Nicht mehrfach hintereinander entlasten
    if (w >= peak * 0.95 && lighter < w) return mk('reduce', 'stagnation', lighter, hi, { n: span }, X);
  }
  if (P.scheme === 'load') return mk('hold', 'load_wait', w, lo, { hi: lo }, X);
  return mk('reps', 'add_reps', w, plusOne, { hi, last: cur.med }, X);
}
