// Laufendes Training: Entwurf + Regeln. Fertige Sätze werden sofort als set_log-Zeile gespeichert,
// der Entwurf selbst liegt nach jeder Änderung in IndexedDB und übersteht App-Neustarts.
import { localDate } from '../engine/util.js';
import { lastSets } from '../engine/history.js';

export const uid = () => crypto.randomUUID();
const work = s => s.type !== 'warmup';
const newSet = (o = {}) => ({ id: uid(), type: 'work', weight: null, reps: null, secs: null, rir: null, rpe: null, done: false, at: null, ...o });

/** Vorbelegung: Werte der letzten Einheit, satzweise; fehlende Sätze übernehmen den letzten Wert. */
export function prefill(ex, count, sets, { load, reps, exMap }) {
  const prev = lastSets(sets, ex.id, { load, exMap });
  return Array.from({ length: count }, (_, i) => {
    const p = prev[i] || prev.findLast(s => s.set_type !== 'drop') || prev.at(-1);
    return newSet({
      weight: p?.weight_kg || null, reps: p?.reps ?? (ex.m.tracking === 'time' ? null : reps?.[0] ?? null), secs: p?.duration_seconds ?? (ex.m.tracking === 'time' ? 30 : null),
      prev: prev[i] ? { weight: prev[i].weight_kg, reps: prev[i].reps, rir: prev[i].rir, secs: prev[i].duration_seconds, date: prev[i].session_date } : null,
    });
  });
}

/** Gerät der letzten Einheit, sonst Standard der Übung. */
export function usualLoad(ex, sets) { return lastSets(sets, ex.id)[0]?.equipment || ex.m.load; }

export function makeItem(ex, cfg, { mode, sets, params, exMap }) {
  const m = params.modes[mode] || params.modes.hyper;
  const load = cfg.load || usualLoad(ex, sets);
  const reps = cfg.reps || m.reps;
  const it = {
    key: uid(), exercise_id: ex.id, group: cfg.superset_group || null, load, reps, rir: cfg.rir ?? m.rir,
    rest: cfg.rest ?? null, sets: prefill(ex, cfg.sets || m.sets, sets, { load, reps, exMap }),
  };
  if (cfg.weight != null) it.sets.forEach(s => { s.weight = cfg.weight; if (cfg.repsTarget) s.reps = cfg.repsTarget; });
  return it;
}

export function createDraft({ session = null, items, title, mode, week, source = 'plan', rest, workSeconds, now = new Date() }) {
  return {
    v: 2, id: uid(), session_id: session?.id || null, title: title || session?.title || 'Freies Training', mode, week, source,
    rest: rest ?? session?.rest_seconds ?? null, work: workSeconds ?? session?.work_seconds ?? null,
    startedAt: now.toISOString(), date: localDate(now), note: '', items, timer: null, skipped: [], at: 0,
  };
}

/** Reihenfolge aller Sätze: Supersätze abwechselnd, sonst Übung für Übung. */
export function sequence(d) {
  const out = [];
  for (let i = 0; i < d.items.length;) {
    let j = i + 1;
    if (d.items[i].group) while (j < d.items.length && d.items[j].group === d.items[i].group) j++;
    const block = d.items.slice(i, j);
    block.forEach(it => it.sets.forEach((s, k) => { if (!work(s)) out.push({ it, s, k, last: true, warm: true }); }));
    const lists = block.map(it => it.sets.map((s, k) => ({ it, s, k })).filter(x => work(x.s)));
    // Drop-Sätze folgen ohne Pause direkt auf ihren Vorgänger
    const rounds = lists.map(l => l.reduce((r, x) => { if (x.s.type === 'drop' && r.length) r.at(-1).push(x); else r.push([x]); return r; }, []));
    const n = Math.max(0, ...rounds.map(r => r.length));
    for (let r = 0; r < n; r++) {
      const round = rounds.flatMap(x => x[r] || []);
      round.forEach((x, q) => out.push({ ...x, last: q === round.length - 1 }));
    }
    i = j;
  }
  return out;
}
export const nextSet = d => sequence(d).find(x => !x.s.done) || null;

/** Pause nach einem Satz in Sekunden (0 innerhalb von Supersatz-Runden, vor Drop-Sätzen und nach dem letzten Satz). */
export function restAfter(d, setId, params) {
  const seq = sequence(d), x = seq.find(q => q.s.id === setId);
  if (!x || !x.last || !seq.some(q => !q.s.done)) return 0;
  if (x.warm) return 45;
  return x.it.rest ?? d.rest ?? params.modes[d.mode]?.rest ?? 90;
}

/** Satz im Entwurf → Zeile für set_log. Aufwärmsätze werden separat nummeriert. */
export function toRow(d, it, s) {
  const same = it.sets.filter(x => work(x) === work(s));
  return {
    id: s.id, workout_id: d.id, exercise_id: it.exercise_id, session_id: d.session_id, session_date: d.date,
    set_number: same.indexOf(s) + 1, total_sets_in_session: same.length, weight_kg: s.weight, reps: s.reps,
    rir: s.rir, rpe: s.rpe, equipment: it.load, dup_mode: d.mode, week: d.week, set_type: s.type,
    duration_seconds: s.secs, created_at: s.at,
  };
}

export function warmupSets(it, rack) {
  const top = Math.max(0, ...it.sets.filter(work).map(s => s.weight || 0));
  if (top <= 0) return [];
  const down = w => [...(rack || [])].filter(x => x <= w).at(-1) ?? (rack?.length ? null : Math.round(w / 2.5) * 2.5);
  const steps = [[.5, 8], [.7, 4], [.85, 2]].map(([p, r]) => ({ weight: down(top * p), reps: r })).filter(x => x.weight && x.weight < top);
  return steps.filter((x, i) => i === 0 || x.weight !== steps[i - 1].weight).map(x => newSet({ type: 'warmup', ...x }));
}

export function addSet(it, type = 'work') {
  const p = it.sets.filter(work).at(-1);
  const s = newSet({ type, weight: type === 'drop' && p?.weight ? Math.round(p.weight * 0.75 * 2) / 2 : p?.weight ?? null, reps: p?.reps ?? it.reps?.[0] ?? null, secs: p?.secs ?? null });
  it.sets.push(s);
  return s;
}

/** Neuer Wert gilt auch für die folgenden offenen Sätze, die noch denselben alten Wert tragen. */
export function setValue(it, s, field, value) {
  const old = s[field];
  s[field] = value;
  if (s.done || !['weight', 'reps', 'secs'].includes(field) || !work(s)) return;
  const from = it.sets.indexOf(s);
  for (const x of it.sets.slice(from + 1)) if (!x.done && x.type === s.type && x[field] === old) x[field] = value;
}

/** Supersatz-Gruppen aufräumen: Einzelne lösen, nicht benachbarte trennen, Buchstaben neu vergeben. */
export function normalizeGroups(items) {
  let n = 0, i = 0;
  while (i < items.length) {
    const g = items[i].group ?? items[i].superset_group;
    let j = i + 1;
    if (g) while (j < items.length && (items[j].group ?? items[j].superset_group) === g) j++;
    const name = g && j - i > 1 ? `#${n++}` : null;
    for (let k = i; k < j; k++) { if ('superset_group' in items[k] || !('group' in items[k])) items[k].superset_group = name; else items[k].group = name; }
    i = j;
  }
  for (const it of items) for (const f of ['group', 'superset_group']) if (it[f]?.[0] === '#') it[f] = String.fromCharCode(65 + (+it[f].slice(1) % 26));
  return items;
}

export function stats(d, factor) {
  const done = d.items.flatMap(it => it.sets.filter(s => s.done && work(s)).map(s => ({ it, s })));
  return {
    done: done.length, total: d.items.flatMap(it => it.sets).filter(work).length,
    volume: Math.round(done.reduce((v, { it, s }) => v + (s.weight || 0) * (s.reps || 0) * factor(it.load, it), 0)),
  };
}

/** Abschlusszeile für training_log. Dauer endet mit dem letzten Satz, wenn die App lange offen blieb. */
export function toLog(d, now = new Date()) {
  const times = d.items.flatMap(it => it.sets).filter(s => s.done && s.at).map(s => +new Date(s.at));
  const last = Math.max(+new Date(d.startedAt), ...times);
  const end = times.length && now - last > 20 * 60000 ? last + 60000 : Math.max(last, +now);
  const done = new Set(d.items.filter(it => it.sets.some(s => s.done)).map(it => it.exercise_id));
  return {
    id: d.id, date: d.date, session_id: d.session_id, duration_minutes: Math.max(1, Math.round((end - new Date(d.startedAt)) / 60000)),
    exercises_skipped: [...new Set([...d.skipped, ...d.items.filter(it => !done.has(it.exercise_id)).map(it => it.exercise_id)])],
    created_at: now.toISOString(), title: d.title, note: d.note || null, started_at: d.startedAt, ended_at: new Date(end).toISOString(), source: d.source,
  };
}

/** Aktuelle Planwoche: wechselt wie bisher nach jeweils `every` Trainings; `shift` = manuelle Verschiebung. */
/** Tag, an dem die aktuelle A/B-Woche begonnen hat (null = unbekannt). Frühere Wochentage gelten nicht als verpasst. */
export function weekSince(logs, { every = 6, shift = 0, since = null } = {}) {
  const sorted = [...logs].sort((a, b) => (a.date + (a.created_at || '')).localeCompare(b.date + (b.created_at || '')));
  const auto = sorted[sorted.length - 1 - ((logs.length + shift) % every)]?.date || null;
  return [auto, since].filter(Boolean).sort().at(-1) || null;
}
export function currentWeek(count, { every = 6, shift = 0 } = {}) {
  return Math.floor((count + shift) / every) % 2 === 0 ? 'A' : 'B';
}
