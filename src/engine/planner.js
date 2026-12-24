// Trainingsplaner: verteilt die verfügbare Zeit auf Übungen und Sätze.
// Modell: Zielfunktion über Muskelgruppen (abnehmender Nutzen) plus Terme pro Übung,
// gierige Auswahl nach Nutzen pro Sekunde, danach begrenzte lokale Verbesserung.
// Harte Regeln (Zeit, Geräte, Ausschlüsse, Erholung, Obergrenzen) werden nie gegen Nutzen getauscht.
import { GROUP_KEYS, GROUPS, REGIONS } from './taxonomy.js';
import { localDate, parseDate, weekStart, weekdayOf, WEEKDAYS, addDays, daysBetween, clamp, groupBy } from './util.js';
import { mergeParams } from './params.js';
import { weeklyVolume, plannedVolume, recovery, planItems, creditGroups, isWorkSet, lastTrained, resumedOn } from './volume.js';
import { estimate, workSeconds } from './duration.js';
import { recommend } from './progression.js';
import { explain } from './explain.js';

const STEP = 0.25;
const GI = Object.fromEntries(GROUP_KEYS.map((g, i) => [g, i]));
const why = (code, data) => ({ code, text: explain(code, data) });
const isActive = s => s.week === 'A' || s.week === 'B';

/** Diese Woche ausgelassene Plan-Sessions (Wochentag vorbei, kein Training dazu erfasst). */
export function missedSessions({ sessions, workouts = [], sets = [], week, date, since = null }) {
  const from = weekStart(date), today = WEEKDAYS.indexOf(weekdayOf(date));
  const done = new Set([...workouts.filter(w => w.date >= from && w.date <= date), ...sets.filter(s => s.session_date >= from && s.session_date <= date)].map(x => x.session_id));
  return sessions.filter(s => s.week === week && isActive(s) && s.dup_mode !== 'flexibility' && WEEKDAYS.indexOf(s.weekday) < today && !done.has(s.id) && (!since || addDays(from, WEEKDAYS.indexOf(s.weekday)) > since))
    .sort((a, b) => WEEKDAYS.indexOf(a.weekday) - WEEKDAYS.indexOf(b.weekday));
}

/** Vorberechnung: alles, was für jede bewertete Variante gleich bleibt. */
function prepare(ctx) {
  const { exercises, sets = [], workouts = [], sessions = [], base = null, settings = {} } = ctx;
  const params = mergeParams({ ...(settings.targets && { targets: settings.targets }), ...(settings.priorities && { priorities: settings.priorities }) }, ctx.params);
  const P = params.planner, W = P.weights;
  const now = ctx.now, today = localDate(now), date = ctx.date || today, weekday = weekdayOf(date), wi = WEEKDAYS.indexOf(weekday);
  const refTime = date === today ? now : parseDate(date);
  const week = ctx.week || 'A';
  const exMap = new Map(exercises.map(e => [e.id, e]));
  const planned = sessions.filter(s => s.week === week && isActive(s));
  const todays = planned.find(s => s.weekday === weekday && s.dup_mode !== 'flexibility');
  const dupMode = ctx.dupMode || base?.dup_mode || todays?.dup_mode || 'hyper';
  const M = params.modes[dupMode] || params.modes.hyper;
  const minReady = params.recovery.minReadiness;

  const done = weeklyVolume({ sets, exMap, from: weekStart(date), to: date, params });
  const todaySets = sets.filter(s => s.session_date === date && isWorkSet(s));
  const doneToday = weeklyVolume({ sets: todaySets, exMap, from: date, to: date, params });
  const doneTodayByEx = new Map([...groupBy(todaySets, s => s.exercise_id)].map(([k, a]) => [k, a.length]));
  const ready = recovery({ sets: sets.filter(s => s.session_date < date), exMap, now: refTime, params });

  // Trainingshäufigkeit der letzten Wochen → wie wahrscheinlich finden kommende Sessions statt?
  const L = params.volume.lookbackDays, since = addDays(date, -L);
  const trainedDays = new Set([...sets.map(s => s.session_date), ...workouts.map(w => w.date)].filter(d => d >= since && d < date));
  // Kurze Historie nicht auf vier volle Wochen strecken
  const first = sets.reduce((a, s) => (s.session_date < a ? s.session_date : a), date);
  const spanWeeks = clamp(daysBetween(first, date), 7, L) / 7;
  const perWeek = trainedDays.size / spanWeeks;
  const plannedDays = new Set(planned.map(s => s.weekday)).size;
  const hasHistory = sets.some(s => s.session_date < since);
  const prob = hasHistory || trainedDays.size ? clamp(perWeek / Math.max(1, plannedDays), 0.1, 0.95) : 0.7;
  const upcoming = planned.filter(s => WEEKDAYS.indexOf(s.weekday) > wi && s.id !== base?.id && s.dup_mode !== 'flexibility');
  // Chance pro Wochentag: tatsächliche Treffer, gedämpft mit der allgemeinen Häufigkeit
  const hits = {};
  for (const d of trainedDays) { const w = weekdayOf(d); hits[w] = (hits[w] || 0) + 1; }
  const chanceOf = (day, prior) => clamp(((hits[day] || 0) + 2 * prior) / (spanWeeks + 2), 0.05, 0.95);
  const chance = new Map(upcoming.map(s => [s.id, chanceOf(s.weekday, prob)]));
  const coming = Object.fromEntries(GROUP_KEYS.map(g => [g, 0])), soon = Object.fromEntries(GROUP_KEYS.map(g => [g, 0]));
  for (const s of upcoming) {
    const v = plannedVolume({ sessions: [s], exMap, params }), p = chance.get(s.id), hours = (WEEKDAYS.indexOf(s.weekday) - wi) * 24;
    for (const g of GROUP_KEYS) {
      coming[g] += p * v[g].total;
      // Muskeln, die eine nahe Session direkt braucht, heute eher schonen
      if (v[g].direct >= 3 && hours < params.recovery.hours[g] * params.recovery.planGapFactor) soon[g] = Math.max(soon[g], p);
    }
  }
  if (!planned.length && trainedDays.size >= 3) {
    // Ohne Plan: übliche Einheiten der letzten Wochen an den üblichen Tagen erwarten
    const usual = weeklyVolume({ sets, exMap, from: since, to: addDays(date, -1), params });
    const days = WEEKDAYS.slice(wi + 1).reduce((a, d) => a + chanceOf(d, Math.min(1, perWeek / 7)), 0);
    for (const g of GROUP_KEYS) coming[g] = P.expectedShare * days * usual[g].total / trainedDays.size;
  }
  const missed = missedSessions({ sessions, workouts, sets, week, date, since: ctx.weekSince }).filter(s => s.id !== base?.id);

  const prio = GROUP_KEYS.map(g => { const p = params.priorities[g] ?? 1; return p <= 0 ? 0 : 1 + (p - 1) * W.priority; });
  const target = GROUP_KEYS.map(g => params.targets[g]);
  const have = GROUP_KEYS.map(g => done[g].total + coming[g]);
  const before = GROUP_KEYS.map(g => doneToday[g].total);
  // Kumulierter Nutzen pro Muskelgruppe in Viertelsätzen, inklusive abnehmendem Ertrag innerhalb der Einheit
  const maxSteps = Math.ceil((P.maxSetsPerMuscle * 3) / STEP);
  const cum = GROUP_KEYS.map((g, i) => {
    const [min, max] = target[i], out = new Float64Array(maxSteps + 1);
    for (let k = 0; k < maxSteps; k++) {
      const x = k * STEP, v = have[i] + x;
      let u = v >= max ? -P.overTarget : W.stimulus * (0.1 + 0.4 * (1 - clamp((v - min) / Math.max(1, max - min), 0, 1)));
      if (v < min) u += W.deficit * (min - v) / min;
      if (u > 0) u *= prio[i] * Math.max(0.3, 1 - 0.07 * (before[i] + x));
      out[k + 1] = out[k] + u * STEP;
    }
    return out;
  });

  const setsByEx = groupBy(sets, s => s.exercise_id);
  const lastDay = lastTrained(sets, exMap, date), resumed = resumedOn(sets, exMap, date);
  const muscleGap = c => { const d = lastDay[c.m.primary[0]]; return d ? daysBetween(d, date) : null; };
  const locked = new Set(settings.locked || []), excluded = new Set(settings.excluded || []), preferred = new Set(settings.preferred || []);
  const equipment = settings.equipment ? new Set(settings.equipment) : null;
  const baseItems = base ? planItems(base) : [];
  const baseIds = new Map(baseItems.map(b => [b.exercise_id, b]));
  const member = new Map();
  const mark = (list, v, extra) => list.forEach(s => planItems(s).forEach(it => { if ((member.get(it.exercise_id)?.v ?? 0) < v) member.set(it.exercise_id, { v, ...extra(s) }); }));
  mark(planned, 0.3, () => ({}));
  mark(missed, 0.6, s => ({ missed: s.weekday }));
  mark(base ? [base] : todays ? [todays] : [], 1, () => ({ plan: true }));

  const usable = ex => !equipment || ex.m.needs.every(n => equipment.has(n));
  const lane = m => `${m.primary[0]}|${m.pattern}`;
  const loaded = new Set(exercises.filter(e => e.m.tracking === 'weight' && !excluded.has(e.id) && usable(e)).map(e => lane(e.m)));
  const familiarSince = addDays(date, -120);
  /** Kandidat mit festen Termen; block = harter Ausschlussgrund. */
  const candidate = ex => {
    const m = ex.m, isLocked = locked.has(ex.id), mem = member.get(ex.id), inBase = baseIds.has(ex.id);
    const readiness = m.primary.length ? Math.min(...m.primary.map(g => ready[g].readiness)) : 1;
    const history = setsByEx.get(ex.id) || [];
    const familiar = new Set(history.filter(s => s.session_date >= familiarSince).map(s => s.session_date)).size >= 2;
    const fb = ctx.feedback?.[ex.id];
    const feedback = typeof fb === 'number' ? clamp(fb, -1, 1) : fb ? ((fb.accepted || 0) - (fb.rejected || 0)) / ((fb.accepted || 0) + (fb.rejected || 0) + 2) : 0;
    let block = null;
    if (excluded.has(ex.id)) block = 'excluded';
    else if (!usable(ex)) block = 'equipment';
    else if (!m.primary.length || m.mobility) block = 'type';
    else if (!isLocked) {
      if (doneTodayByEx.get(ex.id) >= P.minSets) block = 'done';
      else if (readiness < minReady) block = 'recovery';
      else if (!inBase && ex.dup_modes?.length && !ex.dup_modes.includes(dupMode)) block = 'mode';
      else if (!inBase && m.primary.every(g => prio[GI[g]] === 0)) block = 'mode';
    }
    const quality = (m.compound ? 0.6 : 0.3) + (familiar ? 0.4 : 0);
    const perSet = W.plan * (mem?.v ?? 0) * (inBase && ctx.mode === 'adapt' ? 1.6 : 1)
      + W.preference * ((preferred.has(ex.id) ? 1 : 0) + feedback)
      + W.quality * quality - W.fatigue * m.fatigue - W.recovery * (1 - readiness)
      - (inBase || !m.primary.length ? 0 : W.protect * Math.max(...m.primary.map(g => soon[g] ?? 0)))
      - (m.drill && !mem && !preferred.has(ex.id) ? P.drillPenalty : 0)
      - (!familiar && !mem && !preferred.has(ex.id) && !isLocked && m.tracking === 'bodyweight' && m.difficulty <= 1 && loaded.has(lane(m)) ? P.easyVariantPenalty : 0)
      - (!familiar && !inBase && m.difficulty >= 3 ? P.unfamiliarHardPenalty : 0)
      - (!history.length && !mem && !preferred.has(ex.id) && !isLocked ? P.noveltyPenalty : 0);
    // Einzelübungen im Kraftmodus laufen im Hypertrophie-Bereich: 4–6 Wdh. passen dort nicht
    const iso = dupMode === 'kraft' && !m.compound;
    const reps = iso ? params.modes.hyper.reps : M.reps;
    return {
      ex, id: ex.id, m, load: m.fatigue * m.fatigue / P.fatigueRef, block, locked: isLocked, readiness, familiar, perSet, member: mem, inBase, recMode: iso ? 'hyper' : dupMode,
      reps, rest: base?.rest_seconds && !iso ? base.rest_seconds : iso ? params.modes.hyper.rest : M.rest, work: dupMode === 'vol' ? base?.work_seconds || M.work : undefined,
      p: m.primary.map(g => GI[g]).filter(i => i != null), s: m.secondary.map(g => GI[g]).filter(i => i != null),
      order: (m.primary[0] === 'core' ? 10 : 0) - m.fatigue - (m.compound ? 0.4 : 0) - 0.1 * (prio[GI[m.primary[0]]] ?? 1),
    };
  };
  const cands = exercises.map(candidate);
  // Untergrenze der Zeit pro Satz: erlaubt es, aussichtslose Varianten ohne Zeitberechnung zu verwerfen
  for (const c of cands) c.unit = workSeconds(c, c.ex, params) * Math.min(1, ctx.timing?.perSet?.get(c.id) ?? ctx.timing?.factor ?? 1);
  return {
    ctx, params, P, W, M, dupMode, date, week, wi, base, baseItems, baseIds, exMap, planned, upcoming, missed, done, ready, chance, prob, perWeek, prio, target, have, before,
    cum, maxSteps, setsByEx, muscleGap, resumed, cands, byId: new Map(cands.map(c => [c.id, c])), locked, sec: params.volume.secondaryCredit, trainedDays, pairs: new Map(),
  };
}

// ── Bewertung ───────────────────────────────────────────

/** Harte Obergrenzen; fixierte Übungen heben sie nur so weit an, wie sie selbst brauchen. */
function limitsFor(S, lockedCands) {
  const cap = S.before.map(b => S.P.maxSetsPerMuscle - b);
  const min = new Float64Array(GROUP_KEYS.length);
  let fat = 0;
  for (const c of lockedCands) {
    c.p.forEach(g => { min[g] += S.P.minSets; });
    c.s.forEach(g => { min[g] += S.P.minSets * S.sec; });
    fat += S.P.minSets * c.load;
  }
  return { cap: cap.map((v, g) => Math.max(v, min[g])), fatigue: Math.max(S.P.maxFatigue, fat), count: Math.max(S.P.maxExercises, lockedCands.length), 
    // Eine bewusst grösser geplante Vorlage wird nicht über die Satzzahl gekürzt
    sets: Math.max(S.P.maxSessionSets, lockedCands.length * S.P.minSets, S.ctx.mode === 'adapt' ? S.baseItems.reduce((a, b) => a + b.sets, 0) : 0) };
}

const buf = new Float64Array(GROUP_KEYS.length), util = new Float64Array(GROUP_KEYS.length);
/** Gesamtnutzen einer Auswahl; -Infinity, wenn eine Obergrenze verletzt ist. */
function value(S, items) {
  if (items.length > S.limits.count) return -Infinity;
  buf.fill(0); util.fill(0);
  let v = 0, fat = 0, n = 0;
  for (let i = 0; i < items.length; i++) {
    const { c, sets } = items[i];
    c.p.forEach((g, k) => { buf[g] += sets; util[g] += k ? sets * S.P.extraPrimaryCredit : sets; });
    for (const g of c.s) { buf[g] += sets * S.sec; util[g] += sets * S.sec; }
    v += sets * c.perSet - S.W.transition;
    if (sets > 3) v -= S.P.monotony * (sets - 3) ** 2;
    fat += sets * c.load;
    n += sets;
    for (let j = 0; j < i; j++) {
      const o = items[j].c;
      if (o.m.sub === c.m.sub) v -= S.W.redundancy * 3;
      else if (o.p[0] === c.p[0]) v -= S.W.redundancy;
    }
  }
  if (n > S.limits.sets || fat > S.limits.fatigue + 1e-9) return -Infinity;
  for (let g = 0; g < buf.length; g++) {
    if (!buf[g]) continue;
    if (buf[g] > S.limits.cap[g] + 1e-9) return -Infinity;
    v += S.cum[g][Math.min(S.maxSteps, Math.round(util[g] / STEP))];
  }
  return v - 0.15 * fat * fat / S.limits.fatigue * S.W.fatigue;
}

const ANTAGONISTS = [['chest', 'back'], ['front_delts', 'back'], ['biceps', 'triceps'], ['quads', 'hamstrings'], ['chest', 'rear_delts'], ['side_delts', 'rear_delts']]
  .flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]);
/** Eignung zweier Übungen als Supersatz: 0 = ungeeignet, höher = besser. */
function pairScore(S, a, b) {
  const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
  let v = S.pairs.get(key);
  if (v === undefined) {
    const A = [...a.p, ...a.s];
    const clash = b.p.some(g => A.includes(g)) || a.p.some(g => b.s.includes(g)) || (a.m.fatigue > 0.75 && b.m.fatigue > 0.75);
    v = clash ? 0 : ANTAGONISTS.includes(`${a.m.primary[0]}|${b.m.primary[0]}`) ? 3 : 1;
    S.pairs.set(key, v);
  }
  return v;
}

/** Reihenfolge und Supersätze. Bestehende Gruppen der Vorlage bleiben erhalten. */
function arrange(S, items) {
  const pos = c => S.baseIds.has(c.id) ? S.baseItems.findIndex(b => b.exercise_id === c.id) : 100;
  const sorted = [...items].sort((a, b) => (S.ctx.mode === 'adapt' ? pos(a.c) - pos(b.c) : 0) || a.c.order - b.c.order || (a.c.id < b.c.id ? -1 : 1));
  const out = [], used = new Set();
  let n = 0;
  for (const it of sorted) {
    if (used.has(it)) continue;
    used.add(it);
    let group = [it];
    if (S.dupMode !== 'kraft') {
      const bg = S.ctx.mode === 'adapt' ? S.baseIds.get(it.c.id)?.superset_group : null;
      if (bg) group.push(...sorted.filter(o => !used.has(o) && S.baseIds.get(o.c.id)?.superset_group === bg));
      if (group.length === 1) {
        let best = null, bs = 0;
        for (const o of sorted) {
          if (used.has(o) || Math.abs(o.sets - it.sets) > 1) continue;
          const v = pairScore(S, it.c, o.c);
          if (v && v - Math.abs(o.sets - it.sets) * 0.5 > bs) { bs = v - Math.abs(o.sets - it.sets) * 0.5; best = o; }
        }
        if (best) group.push(best);
      }
      group.forEach(o => used.add(o));
    }
    const letter = group.length > 1 ? String.fromCharCode(65 + n++) : null;
    for (const o of group) out.push({ c: o.c, exercise_id: o.c.id, sets: o.sets, reps: o.c.reps, rest: o.c.rest, work: o.c.work, superset_group: letter });
  }
  return out;
}
const timed = (S, items) => { const a = arrange(S, items); return { a, ...estimate({ items: a, exMap: S.exMap, params: S.params, timing: S.ctx.timing }) }; };
const seconds = (S, items) => (items.length ? timed(S, items).seconds : 0);

/** Aussichtsreiche Kandidaten je Hauptmuskel; hält die Suche auch bei grossen Bibliotheken kurz. */
function shortlist(S) {
  const all = S.cands.filter(c => !c.block), n = {};
  if (all.length <= S.P.poolPerGroup * 6) return all;
  const keep = new Set([...all].sort((a, b) => b.perSet - a.perSet || (a.id < b.id ? -1 : 1))
    .filter(c => c.locked || c.inBase || (n[c.m.primary[0]] = (n[c.m.primary[0]] || 0) + 1) <= S.P.poolPerGroup));
  return all.filter(c => keep.has(c));
}

// ── Suche ───────────────────────────────────────────────

const without = (items, i) => items.filter((_, k) => k !== i);
const withSets = (items, i, sets) => items.map((x, k) => (k === i ? { c: x.c, sets } : x));

/** Füllt die Zeit mit den Sätzen, die pro Sekunde am meisten bringen. */
function fill(S, items, budget, pool) {
  let v = value(S, items), t = seconds(S, items);
  for (let guard = 0; guard < 60; guard++) {
    let best = null;
    const consider = (next, minTime) => {
      const gain = value(S, next) - v;
      if (!(gain > 1e-6) || (best && gain / Math.max(20, minTime) <= best.rate)) return;
      const dt = seconds(S, next);
      if (dt > budget) return;
      const rate = gain / Math.max(20, dt - t);
      if (!best || rate > best.rate + 1e-9) best = { next, rate, t: dt };
    };
    items.forEach((it, i) => { if (it.sets < S.P.maxSets) consider(withSets(items, i, it.sets + 1), it.c.unit); });
    for (const c of pool) if (!items.some(x => x.c === c)) consider([...items, { c, sets: S.P.minSets }], c.unit * S.P.minSets);
    if (!best) return items;
    items = best.next; t = best.t; v = value(S, items);
  }
  return items;
}

/** Kürzt auf das Zeitbudget: zuerst fällt weg, was pro gesparter Sekunde am wenigsten kostet. */
function shrink(S, items, budget) {
  let v = value(S, items);
  for (let guard = 0; guard < 80; guard++) {
    const t = seconds(S, items);
    const feasible = v > -Infinity;
    if (t <= budget && feasible) return items;
    let best = null;
    items.forEach((it, i) => {
      const options = [];
      if (it.sets > S.P.minSets) options.push(withSets(items, i, it.sets - 1));
      if (!it.c.locked) options.push(without(items, i));
      for (const next of options) {
        const nv = value(S, next), saved = t - seconds(S, next);
        // Solange Obergrenzen verletzt sind, zählt nur der geringste Verlust an Sätzen
        const cost = feasible ? (v - nv) / Math.max(1, saved) : (nv > -Infinity ? -1000 : 0) + (next.length < items.length ? it.sets : 1) * Math.max(0.05, 1 + it.c.perSet);
        const score = cost + (it.c.locked ? 1e6 : 0);
        if (!best || score < best.score - 1e-12) best = { next, score };
      }
    });
    if (!best) return items;
    items = best.next; v = value(S, items);
  }
  return items;
}

/** Tauschen, Verschieben und Streichen, solange es die Lösung verbessert. */
function improve(S, items, budget, pool, swapPool) {
  let v = value(S, items);
  for (let round = 0; round < S.P.improveRounds; round++) {
    let best = null;
    const consider = next => {
      const nv = value(S, next);
      if (nv > (best?.v ?? v) + 0.02 && seconds(S, next) <= budget) best = { next, v: nv };
    };
    items.forEach((it, i) => {
      if (!it.c.locked) {
        consider(without(items, i));
        for (const c of swapPool) if (!items.some(x => x.c === c)) consider(items.map((x, k) => (k === i ? { c, sets: it.sets } : x)));
      }
      if (it.sets > S.P.minSets) {
        const less = withSets(items, i, it.sets - 1);
        consider(less);
        items.forEach((o, j) => { if (j !== i && o.sets < S.P.maxSets) consider(withSets(less, j, o.sets + 1)); });
      }
    });
    if (!best) break;
    items = fill(S, best.next, budget, pool);
    v = value(S, items);
  }
  return items;
}

// ── Ergebnis ────────────────────────────────────────────

const credits = (S, items) => {
  const out = Object.fromEntries(GROUP_KEYS.map(g => [g, 0]));
  for (const it of items) creditGroups(it.c.ex, it.sets, S.params, (g, n) => { if (g in out) out[g] += n; });
  return out;
};

/** Wohin mit weggefallenem Volumen? drops: {gruppe: sätze} */
function redistribute(S, drops, added) {
  const out = [], extra = {};
  for (const [g, n] of Object.entries(drops).sort((a, b) => b[1] - a[1])) {
    const i = GI[g], min = S.target[i][0];
    if (S.prio[i] === 0 || n < 1) continue;
    const gapToTarget = min - (S.done[g].total + added[g] + plannedVolume({ sessions: S.upcoming, exMap: S.exMap, params: S.params })[g].total);
    if (gapToTarget < 1) continue;
    const options = S.upcoming.filter(s => S.chance.get(s.id) >= S.P.minSessionChance * S.prob).map(ses => {
      const vol = plannedVolume({ sessions: [ses], exMap: S.exMap, params: S.params })[g];
      const hours = (WEEKDAYS.indexOf(ses.weekday) - S.wi) * 24;
      return { ses, vol, hours, room: Math.min(S.P.maxSetsPerMuscle - vol.total, S.P.maxSessionSets - planItems(ses).reduce((a, x) => a + x.sets, 0)) - (extra[ses.id] || 0) };
    }).filter(o => o.room >= 1 && (added[g] < 3 || o.hours >= S.params.recovery.hours[g] * S.params.recovery.planGapFactor))
      .sort((a, b) => (b.vol.direct > 0) - (a.vol.direct > 0) || a.hours - b.hours);
    const o = options[0];
    if (!o) continue;
    const sets = Math.floor(Math.min(3, n, Math.ceil(gapToTarget), o.room));
    if (sets < 1) continue;
    extra[o.ses.id] = (extra[o.ses.id] || 0) + sets;
    out.push({ group: g, sets, session_id: o.ses.id, weekday: o.ses.weekday, text: explain('redistribute', { group: g, sets, weekday: o.ses.weekday }) });
    if (out.length === 3) break;
  }
  return out;
}

function reasonsFor(S, it, arranged) {
  const c = it.c, out = [], g0 = c.m.primary[0];
  if (c.locked) out.push(why('locked'));
  const short = c.m.primary.find(g => S.have[GI[g]] < S.target[GI[g]][0] && S.prio[GI[g]] > 0);
  if (short) out.push(why('deficit', { group: short, have: S.done[short].total, min: S.target[GI[short]][0] }));
  if (it.superset_group) {
    const partner = arranged.find(o => o !== it && o.superset_group === it.superset_group);
    if (partner) out.push(why('superset', { name: partner.c.ex.name }));
  }
  if (c.member?.plan) out.push(why('in_plan'));
  else if (c.member?.missed) out.push(why('from_missed', { weekday: c.member.missed }));
  const was = S.ctx.mode === 'adapt' ? S.baseIds.get(c.id)?.sets : null;
  if (was && was !== it.sets) out.unshift(why(was > it.sets ? 'sets_reduced' : 'sets_added', { from: was, to: it.sets }));
  if (S.prio[GI[g0]] > 1) out.push(why('priority', { group: g0 }));
  if ((S.ctx.settings?.preferred || []).includes(c.id)) out.push(why('preferred'));
  const mit = c.m.secondary.filter(g => S.have[GI[g]] < S.target[GI[g]][0]);
  if (out.length < 3 && mit.length) out.push(why('indirect', { groups: mit }));
  if (!out.length) out.push(c.familiar ? why('familiar') : why('indirect', { groups: c.m.primary }));
  return out.slice(0, 4);
}

const title = (mode, params, groups) => `${params.modes[mode]?.label || mode}${groups.length ? `, ${groups.slice(0, 3).map(g => GROUPS[g]).join(', ')}` : ''}`;

export function generatePlan(ctx) {
  const S = prepare({ mode: 'generate', ...ctx });
  const { P, params } = S, minutes = ctx.minutes, budget = minutes * 60, adapt = S.ctx.mode === 'adapt' && S.base;
  const warnings = [], summary = [];
  if (S.dupMode === 'flexibility') return flexPlan(S, minutes);

  const lockedCands = [];
  for (const id of S.locked) {
    const c = S.byId.get(id);
    if (!c) continue;
    if (c.block) { warnings.push(why('locked_unavailable', { name: c.ex.name })); continue; }
    lockedCands.push(c);
    const tired = c.m.primary.find(g => S.ready[g].readiness < params.recovery.minReadiness);
    if (tired) warnings.push(why('locked_recovery', { name: c.ex.name, group: tired }));
  }
  S.limits = limitsFor(S, lockedCands);
  const free = shortlist(S);
  const startSets = c => clamp(S.baseIds.get(c.id)?.sets ?? S.M.sets, P.minSets, P.maxSets);

  let items, removedWhy = new Map();
  if (adapt) {
    items = [];
    for (const b of S.baseItems) {
      const c = S.byId.get(b.exercise_id);
      if (!c) continue;
      if (c.block) removedWhy.set(c.id, c.block); else if (!items.some(x => x.c === c)) items.push({ c, sets: startSets(c) });
    }
    for (const c of lockedCands) if (!items.some(x => x.c === c)) items.push({ c, sets: P.minSets });
    // Sätze streichen, die über das Wochenziel hinausgehen, bevor die Zeit entscheidet
    for (let changed = true; changed;) {
      changed = false;
      for (let i = 0; i < items.length && !changed; i++) {
        if (items[i].c.locked) continue;
        const v = value(S, items);
        if (v === -Infinity) break;
        const less = items[i].sets > P.minSets ? withSets(items, i, items[i].sets - 1) : without(items, i);
        if (value(S, less) > v + 1e-6) {
          if (less.length < items.length) removedWhy.set(items[i].c.id, 'covered');
          items = less; changed = true;
        }
      }
    }
    const full = seconds(S, items);
    items = shrink(S, items, budget);
    const gaps = removedWhy.size > 0;
    const pool = full >= budget && !gaps ? free.filter(c => c.inBase) : free;
    const base = free.filter(c => c.inBase && !removedWhy.has(c.id));
    items = improve(S, fill(S, items, budget, pool.filter(c => !removedWhy.has(c.id))), budget, pool.filter(c => !removedWhy.has(c.id)), base);
  } else {
    items = lockedCands.map(c => ({ c, sets: startSets(c) }));
    items = shrink(S, items, budget);
    items = improve(S, fill(S, items, budget, free), budget, free, free);
  }

  const result = timed(S, items);
  if (items.length && result.seconds > budget) warnings.push(why('locked_over_time', { need: Math.ceil(result.seconds / 60), minutes }));
  if (!items.length) {
    const need = Math.min(...free.map(c => seconds(S, [{ c, sets: P.minSets }])));
    warnings.push(free.length ? why('too_short', { minutes, need: Math.ceil(need / 60) }) : why('no_candidates'));
  }

  const total = value(S, items);
  const out = result.a.map((it, i) => {
    const c = it.c;
    const rec = recommend({ ex: c.ex, sets: S.setsByEx.get(c.id) || [], mode: c.recMode, params, rack: ctx.settings?.rack, now: ctx.now, muscleGap: S.muscleGap(c), resumed: S.resumed[c.m.primary[0]] || null });
    return {
      exercise_id: c.id, sets: it.sets, superset_group: it.superset_group, reps: c.reps, rir: S.M.rir, rest: c.rest, ...(c.work ? { work: c.work } : {}),
      weight: rec.weight, repsTarget: rec.reps, recommendation: rec, seconds: result.perItem[i].seconds,
      score: Math.round((total - value(S, items.filter(x => x.c !== c))) * 100) / 100,
      locked: c.locked, reasons: reasonsFor(S, it, result.a), inPlan: !!c.member?.plan,
    };
  });

  // Weggefallenes gegenüber der Vorlage begründen
  const added = credits(S, items), removed = [], drops = {};
  if (adapt) {
    for (const b of S.baseItems) {
      const c = S.byId.get(b.exercise_id);
      if (!c) continue;
      const left = items.find(x => x.c === c)?.sets ?? 0, lost = b.sets - left;
      if (lost <= 0) continue;
      const group = c.m.primary[0] ?? null, name = c.ex.name;
      let code = removedWhy.get(c.id) || 'time';
      if (code === 'type' || code === 'mode') code = 'time';
      if (code === 'recovery') { const g = c.m.primary.find(x => S.ready[x].readiness < params.recovery.minReadiness) || group; removed.push({ exercise_id: c.id, sets: lost, group, code: 'removed_recovery', text: explain('removed_recovery', { name, group: g }) }); }
      else removed.push({ exercise_id: c.id, sets: lost, group, code: `removed_${code}`, text: explain(`removed_${code}`, { name, group, sets: lost }) });
      creditGroups(c.ex, lost, params, (g, n) => { drops[g] = (drops[g] || 0) + n; });
    }
  } else if (S.missed.length) {
    const vol = plannedVolume({ sessions: S.missed, exMap: S.exMap, params });
    for (const g of GROUP_KEYS) if (vol[g].direct > added[g]) drops[g] = vol[g].direct - added[g];
  }

  const byGain = GROUP_KEYS.filter(g => added[g] >= P.minSets).sort((a, b) => added[b] * S.prio[GI[b]] - added[a] * S.prio[GI[a]]);
  if (items.length) {
    summary.push(why('time_used', { used: Math.round(result.seconds / 60), minutes, learned: (ctx.timing?.samples ?? 0) >= params.duration.learnMinSamples }));
    const gap = g => 1 - S.have[GI[g]] / Math.max(1, S.target[GI[g]][0]);
    const focus = byGain.filter(g => gap(g) > 0.2).slice(0, 3);
    if (focus.length) summary.push(why('focus', { groups: focus }));
  }
  const full = GROUP_KEYS.filter(g => S.prio[GI[g]] > 0 && S.done[g].total >= S.target[GI[g]][0]);
  if (full.length) summary.push(why('completed', { groups: full.slice(0, 4) }));
  const tired = GROUP_KEYS.filter(g => S.ready[g].readiness < params.recovery.minReadiness);
  if (tired.length) summary.push(why('recovering', { groups: tired.slice(0, 4) }));
  if (!adapt && S.missed.length && S.missed.length <= 2) summary.push(why('missed', { days: S.missed.map(s => s.weekday) }));
  const needPerWeek = GROUP_KEYS.reduce((a, g, i) => a + (S.prio[i] ? S.target[i][0] : 0), 0);
  if (!adapt && S.trainedDays.size >= 3 && S.perWeek * 22 < needPerWeek * 0.8) summary.push(why('feasibility', { perWeek: Math.round(S.perWeek * 2) / 2 }));
  if ((ctx.sets || []).length < 30) summary.push(why('insufficient_data'));

  return {
    items: out, minutes: Math.round(result.seconds / 60), seconds: result.seconds, dupMode: S.dupMode, title: title(S.dupMode, params, byGain), summary, removed,
    redistribute: redistribute(S, drops, added), warnings,
    volumeAfter: Object.fromEntries(GROUP_KEYS.map(g => [g, S.done[g].total + added[g]])),
  };
}

/** Mobilität: feste Dauer pro Übung, täglich wechselnde Auswahl, keine Belastungssteuerung. */
function flexPlan(S, minutes) {
  const { ctx, P, params } = S;
  const bad = new Set(ctx.settings?.excluded || []), eq = ctx.settings?.equipment;
  const list = ctx.exercises.filter(e => (e.dup_modes || []).includes('flexibility') && !bad.has(e.id) && (!eq || e.m.needs.every(n => eq.includes(n))));
  const shift = list.length ? Math.abs(daysBetween('2024-01-01', S.date)) % list.length : 0;
  const rank = e => (S.locked.has(e.id) ? 0 : S.baseIds.has(e.id) ? 1 : (ctx.settings?.preferred || []).includes(e.id) ? 2 : e.m.mobility ? 3 : 4);
  const rotated = [...list.slice(shift), ...list.slice(0, shift)].sort((a, b) => rank(a) - rank(b));
  const n = Math.min(Math.floor(minutes * 60 / P.flexSeconds), ctx.mode === 'adapt' && S.base ? Math.max(S.baseItems.length, 1) : 12);
  const items = rotated.slice(0, n).map(e => ({
    exercise_id: e.id, sets: 1, superset_group: null, reps: null, rir: null, rest: 0, weight: null, repsTarget: null, seconds: P.flexSeconds, score: 0,
    locked: S.locked.has(e.id), reasons: [S.locked.has(e.id) ? why('locked') : S.baseIds.has(e.id) ? why('in_plan') : why('flex', { regions: (e.body_regions || []).filter(r => r !== 'mobility').map(r => REGIONS[r] || r).join(' und ') || 'den ganzen Körper' })], inPlan: S.baseIds.has(e.id),
  }));
  const used = items.length * P.flexSeconds;
  return {
    items, minutes: Math.round(used / 60), seconds: used, dupMode: 'flexibility', title: title('flexibility', params, []),
    summary: items.length ? [why('time_used', { used: Math.round(used / 60), minutes })] : [], removed: [], redistribute: [],
    warnings: items.length ? [] : [why('no_candidates')],
    volumeAfter: Object.fromEntries(GROUP_KEYS.map(g => [g, S.done[g].total])),
  };
}

/** Bis zu fünf Ersatzübungen mit möglichst gleicher Wirkung. */
export function alternatives({ plan, exercise_id, ...ctx }) {
  const S = prepare({ mode: 'generate', ...ctx, dupMode: ctx.dupMode || plan?.dupMode });
  const orig = S.byId.get(exercise_id);
  if (!orig) return [];
  const inPlan = new Set((plan?.items || []).map(i => i.exercise_id));
  const flex = S.dupMode === 'flexibility';
  const profile = c => { const p = {}; c.m.primary.forEach(g => { p[g] = 1; }); c.m.secondary.forEach(g => { p[g] = S.sec; }); return p; };
  const a = profile(orig);
  return S.cands.filter(c => c !== orig && !inPlan.has(c.id) && (flex ? c.ex.dup_modes?.includes('flexibility') && !['excluded', 'equipment'].includes(c.block) : !c.block)).map(c => {
    const b = profile(c), keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    let inter = 0, union = 0;
    for (const g of keys) { inter += Math.min(a[g] || 0, b[g] || 0); union += Math.max(a[g] || 0, b[g] || 0); }
    const shared = c.m.primary.filter(g => orig.m.primary.includes(g));
    const sameSub = c.m.sub === orig.m.sub;
    const score = (union ? inter / union : 0) + (sameSub ? 0.5 : 0) + (c.familiar ? 0.2 : 0) + 0.3 * c.perSet;
    const groups = shared.length ? shared : c.m.primary;
    return { exercise_id: c.id, score: Math.round(score * 100) / 100, shared: shared.length, text: explain(sameSub ? 'alt_same' : c.familiar ? 'alt_known' : 'alt_muscle', { groups }) };
  }).filter(x => flex || x.shared).sort((x, y) => y.score - x.score || (x.exercise_id < y.exercise_id ? -1 : 1)).slice(0, 5)
    .map(({ shared, ...x }) => x);
}
