// Trainingsprogramme als Bauplan: Wochentage mit Bewegungen statt fester Übungen. Gefüllt werden sie mit den
// eigenen Übungen. Dazu die Prüfung eines Wochenplans gegen vier Grundregeln. Rein, ohne DOM und Speicher.
import { GROUP_KEYS } from './taxonomy.js';
import { planItems, plannedVolume, volumeStatus } from './volume.js';
import { addDays, daysBetween, groupBy, WEEKDAYS } from './util.js';

/** Bewegungen; subs verweist auf die Übungsfamilien aus taxonomy.js, or auf den Ersatz, wenn keine Übung passt, prefer auf den Muskel, der dabei im Vordergrund stehen soll. */
export const SLOTS = {
  squat: { label: 'Kniebeuge', subs: ['squat'], or: 'lunge' },
  lunge: { label: 'Ausfallschritt', subs: ['lunge'], or: 'squat' },
  hinge: { label: 'Hüftbeuge', subs: ['hinge'], prefer: 'hamstrings' },
  press_h: { label: 'Drücken nach vorne', subs: ['press_h'] },
  press_v: { label: 'Drücken über Kopf', subs: ['press_v'], or: 'press_h' },
  row: { label: 'Rudern', subs: ['row'], or: 'pull' },
  pull: { label: 'Zug von oben', subs: ['pull_v'], or: 'row' },
  fly: { label: 'Brust isoliert', subs: ['fly'], or: 'press_h' },
  side: { label: 'Seitliche Schulter', subs: ['side'] },
  rear: { label: 'Hintere Schulter', subs: ['rear'] },
  curl: { label: 'Bizeps', subs: ['curl'] },
  triceps: { label: 'Trizeps', subs: ['triceps'] },
  calf: { label: 'Waden', subs: ['calf'] },
  core: { label: 'Core', subs: ['core_flex', 'core_rot'] },
};

/** Eigene Übungen ohne bekannte Familie über Bewegung und Hauptmuskel zuordnen. */
function familyOf({ sub, pattern, primary: [g], compound }) {
  if (!sub.includes(':')) return sub;
  if (g === 'calves') return 'calf';
  if (g === 'core') return 'core_flex';
  if (g === 'biceps') return 'curl';
  if (g === 'triceps') return 'triceps';
  if (g === 'side_delts') return 'side';
  if (g === 'rear_delts') return 'rear';
  if (g === 'chest') return compound ? 'press_h' : 'fly';
  if (g === 'front_delts') return 'press_v';
  if (g === 'back') return { vertical_pull: 'pull_v', horizontal_pull: 'row', hip_hinge: 'hinge' }[pattern] || sub;
  return { squat: 'squat', lunge: 'lunge', hip_hinge: 'hinge' }[pattern] || (g === 'quads' ? 'squat' : g === 'hamstrings' || g === 'glutes' ? 'hinge' : sub);
}

// Ein Eintrag: [Bewegung, Sätze, Supersatz]
const day = (weekday, name, mode, slots) => ({ weekday, name, mode, slots: slots.map(([slot, sets, pair]) => ({ slot, sets, pair })) });
export const PROGRAMS = [
  {
    id: 'ganz2', name: 'Ganzkörper, 2 Tage', days: 2, split: 'Jedes Training trifft den ganzen Körper.',
    who: 'Wenn du nur zweimal pro Woche Zeit hast oder oft Termine ausfallen.',
    why: 'Fällt ein Training aus, bekommt trotzdem jeder grosse Muskel in dieser Woche etwas ab. Für hohe Ziele bei Armen und Schultern reichen zwei Tage nicht.',
    plan: [
      day('mo', 'Ganzkörper 1', 'hyper', [['squat', 4], ['press_h', 4, 'A'], ['row', 4, 'A'], ['curl', 4, 'B'], ['triceps', 3, 'B'], ['side', 3, 'C'], ['core', 3, 'C']]),
      day('do', 'Ganzkörper 2', 'hyper', [['hinge', 4], ['press_v', 3, 'A'], ['pull', 4, 'A'], ['lunge', 3, 'B'], ['press_h', 3, 'B'], ['curl', 3, 'C'], ['side', 3, 'C']]),
    ],
  },
  {
    id: 'ganz3', name: 'Ganzkörper, 3 Tage', days: 3, split: 'Jedes Training trifft den ganzen Körper, jedes Mal in einem anderen Wiederholungsbereich.',
    who: 'Der beste Ausgangspunkt für die meisten: drei Tage mit je einem Ruhetag dazwischen.',
    why: 'Kraft, Hypertrophie und Volumen wechseln sich innerhalb der Woche ab (DUP). Jeder Muskel kommt zwei- bis dreimal dran, und die Sätze verteilen sich gleichmässig.',
    plan: [
      day('mo', 'Ganzkörper schwer', 'kraft', [['squat', 4], ['press_h', 4, 'A'], ['row', 4, 'A']]),
      day('mi', 'Ganzkörper mittel', 'hyper', [['hinge', 4], ['press_v', 3, 'A'], ['pull', 3, 'A'], ['curl', 4, 'B'], ['triceps', 4, 'B'], ['side', 3, 'C'], ['core', 3, 'C']]),
      day('fr', 'Ganzkörper leicht', 'vol', [['lunge', 3, 'A'], ['core', 3, 'A'], ['press_h', 3, 'B'], ['row', 3, 'B'], ['curl', 4, 'C'], ['side', 3, 'C']]),
    ],
  },
  {
    id: 'kurz3', name: 'Kurz und dicht, 3 Tage', days: 3, split: 'Drei kurze Ganzkörpertrainings, fast alles als Supersatz.',
    who: 'Wenn du regelmässig, aber jeweils nur kurz trainieren kannst.',
    why: 'Zwei Übungen für verschiedene Muskeln im Wechsel sparen Pausen. Das Volumen bleibt tiefer, etliche Muskeln erreichen ihr Wochenziel deshalb nicht.',
    plan: [
      day('mo', 'Drücken und Knie', 'hyper', [['press_h', 3, 'A'], ['squat', 3, 'A'], ['row', 3, 'B'], ['side', 3, 'B']]),
      day('mi', 'Hüfte, Schultern, Arme', 'hyper', [['hinge', 3, 'A'], ['press_v', 3, 'A'], ['curl', 3, 'B'], ['triceps', 3, 'B']]),
      day('fr', 'Oberkörper und Core', 'hyper', [['press_h', 3, 'A'], ['row', 3, 'A'], ['curl', 3, 'B'], ['core', 3, 'B']]),
    ],
  },
  {
    id: 'oberunter4', name: 'Ober- und Unterkörper, 4 Tage', days: 4, split: 'Oberkörper und Unterkörper wechseln sich ab, zuerst schwer, dann mit mehr Wiederholungen.',
    who: 'Wenn du viermal pro Woche trainierst und mehr Sätze pro Muskel unterbringen willst.',
    why: 'Jede Körperhälfte kommt zweimal pro Woche dran und hat dazwischen drei Tage Ruhe. So passen Kraft und Volumen in dieselbe Woche.',
    plan: [
      day('mo', 'Oberkörper schwer', 'kraft', [['press_h', 4, 'A'], ['row', 4, 'A'], ['press_v', 3]]),
      day('di', 'Unterkörper und Bizeps', 'hyper', [['squat', 4], ['hinge', 4], ['calf', 3, 'A'], ['core', 3, 'A'], ['curl', 4, 'B'], ['side', 3, 'B']]),
      day('do', 'Oberkörper Umfang', 'hyper', [['press_h', 4, 'A'], ['pull', 4, 'A'], ['curl', 4, 'B'], ['triceps', 3, 'B'], ['side', 3, 'C'], ['rear', 3, 'C']]),
      day('fr', 'Unterkörper leicht', 'vol', [['lunge', 3], ['hinge', 3], ['calf', 3, 'A'], ['core', 4, 'A']]),
    ],
  },
  {
    id: 'arme4', name: 'Schwerpunkt Arme und Schultern, 4 Tage', days: 4, split: 'Zwei Ganzkörpertage als Grundlage, dazu zwei Tage für Arme und Schultern.',
    who: 'Wenn Arme und Schultern Vorrang haben und der Rest gehalten werden soll.',
    why: 'Die Armtage liegen nach den Grundtagen mit Abstand, damit Bizeps und Trizeps nicht zweimal hintereinander voll belastet werden. Beine bleiben am unteren Ende.',
    plan: [
      day('mo', 'Grundlage 1', 'kraft', [['squat', 4], ['press_h', 4, 'A'], ['row', 4, 'A']]),
      day('mi', 'Arme und Schultern 1', 'hyper', [['curl', 4, 'A'], ['triceps', 4, 'A'], ['side', 4, 'B'], ['rear', 3, 'B'], ['curl', 3, 'C'], ['core', 3, 'C']]),
      day('fr', 'Grundlage 2', 'hyper', [['hinge', 4], ['press_h', 4, 'A'], ['pull', 4, 'A'], ['lunge', 3, 'B'], ['calf', 3, 'B']]),
      day('so', 'Arme und Schultern 2', 'vol', [['curl', 4, 'A'], ['triceps', 4, 'A'], ['side', 4, 'B'], ['core', 3, 'B']]),
    ],
  },
  {
    id: 'fuenf5', name: 'Drücken, Ziehen, Beine plus zwei, 5 Tage', days: 5, split: 'Drei Tage nach Bewegung getrennt, danach einmal Oberkörper und einmal Unterkörper.',
    who: 'Wenn du verlässlich fünfmal pro Woche trainierst.',
    why: 'Viele Tage erlauben kurze Einheiten mit wenig Überschneidung. Fallen oft Tage aus, ist ein Ganzkörperprogramm die bessere Wahl, weil sonst ganze Muskelgruppen fehlen.',
    plan: [
      day('mo', 'Drücken', 'hyper', [['press_h', 4], ['press_v', 3], ['side', 3, 'A'], ['triceps', 3, 'A']]),
      day('di', 'Ziehen', 'hyper', [['row', 4], ['pull', 3], ['curl', 4, 'A'], ['rear', 2, 'A']]),
      day('mi', 'Beine', 'hyper', [['squat', 4], ['hinge', 4], ['calf', 3, 'A'], ['core', 3, 'A']]),
      day('fr', 'Oberkörper schwer', 'kraft', [['press_h', 4, 'A'], ['row', 4, 'A'], ['press_v', 3]]),
      day('sa', 'Unterkörper und Arme', 'hyper', [['lunge', 3], ['curl', 4, 'A'], ['side', 3, 'A'], ['calf', 3, 'B'], ['core', 3, 'B']]),
    ],
  },
];
export const programById = id => PROGRAMS.find(p => p.id === id) || null;

/**
 * Programm mit eigenen Übungen füllen. Bekanntes und zum Modus Passendes kommt zuerst; innerhalb der Woche wechselt die Übung,
 * solange es eine Alternative gibt. Woche B nimmt dieselben Bewegungen und wo möglich andere Übungen.
 * @returns {{weeks:{A:object[],B:object[]}, gaps:string[], swaps:{slot:string,by:string}[]}}
 */
export function fillProgram({ program, exercises, sets = [], equipment = null, excluded = [], date }) {
  const have = equipment && new Set(equipment), out = new Set(excluded), since = addDays(date, -180);
  const used = new Map();
  for (const s of sets) if (s.session_date >= since) used.set(s.exercise_id, (used.get(s.exercise_id) || 0) + 1);
  const pool = groupBy(exercises.filter(e => !out.has(e.id) && !e.m.mobility && e.m.primary.length && (!have || e.m.needs.every(n => have.has(n)))), e => familyOf(e.m));
  const gaps = new Set(), swaps = new Map(), weekUse = { A: new Map(), B: new Map() };
  const listFor = slot => SLOTS[slot].subs.flatMap(s => pool.get(s) || []);
  const byDay = new Map(); // Wochentag → Übungen der Woche A, damit derselbe Tag in Woche B wechselt
  const pick = (slot, mode, week, today, other) => {
    let list = listFor(slot), from = slot;
    if (!list.length && SLOTS[slot].or) { from = SLOTS[slot].or; list = listFor(from); }
    if (mode === 'kraft') { const big = list.filter(e => e.m.compound && e.m.fatigue >= 0.5); if (big.length) list = big; }
    if (!list.length) { gaps.add(slot); return null; }
    if (from !== slot) swaps.set(slot, from);
    const score = e => Math.min(1, (used.get(e.id) || 0) / 20) * 1.2
      + (e.m.compound ? 0.3 : 0) + (e.m.primary.includes(SLOTS[from].prefer) ? 1.2 : 0) + (e.m.tracking === 'weight' ? 0.5 : 0) - (e.m.drill ? 1 : 0) - (e.m.unilateral ? 0.15 : 0)
      - (e.dup_modes?.length && !e.dup_modes.includes(mode) ? 0.8 : 0) - (used.has(e.id) ? 0 : 0.2 * (e.m.difficulty - 1))
      - (weekUse[week].get(e.id) || 0) * 1.5 - (week === 'B' && weekUse.A.has(e.id) ? 0.8 : 0) - (other?.has(e.id) ? 1.5 : 0);
    const free = list.filter(e => !today.has(e.id));
    if (!free.length) return null;
    return free.map(e => [score(e), e]).sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name, 'de'))[0][1];
  };
  const build = week => program.plan.map(d => {
    const today = new Map(), items = [], other = week === 'B' ? byDay.get(d.weekday) : null;
    for (const { slot, sets: n, pair } of d.slots) {
      const e = pick(slot, d.mode, week, today, other);
      if (!e) { const last = items.findLast(i => i.slot === slot) || items.findLast(i => i.slot === SLOTS[slot].or); if (last) last.sets = Math.min(5, last.sets + n); else gaps.add(slot); continue; }
      today.set(e.id, 1); weekUse[week].set(e.id, (weekUse[week].get(e.id) || 0) + 1);
      items.push({ exercise_id: e.id, sets: n, slot, pair });
    }
    if (week === 'A') byDay.set(d.weekday, today);
    // Ein Supersatz braucht mindestens zwei Übungen
    const size = groupBy(items.filter(i => i.pair), i => i.pair);
    return { weekday: d.weekday, name: d.name, dup_mode: d.mode, exercise_ids: items.map(({ exercise_id, sets: s, slot, pair }) => ({ exercise_id, sets: s, slot, ...(size.get(pair)?.length > 1 && { superset_group: pair }) })) };
  });
  const weeks = { A: build('A'), B: build('B') };
  return { weeks, gaps: [...gaps], swaps: [...swaps].map(([slot, by]) => ({ slot, by })) };
}

/** Trainingstage pro Woche in den letzten acht Wochen; bei kürzerem Verlauf seit dem ersten Training. */
export function usualDays(dates, today, weeks = 8) {
  const first = dates.reduce((m, d) => (d < m ? d : m), today), span = Math.min(weeks, Math.max(1, (daysBetween(first, today) + 1) / 7));
  const from = addDays(today, -7 * weeks), days = new Set(dates.filter(d => d > from && d <= today));
  return days.size / span;
}
/** Programm, dessen Tage am besten zur tatsächlichen Häufigkeit passen; im Zweifel das mit weniger Tagen. */
export function suggestProgram(perWeek) {
  const want = Math.max(2, Math.min(5, Math.round(perWeek + 0.2)));
  return want === 2 ? 'ganz2' : want === 3 ? 'ganz3' : want === 4 ? 'oberunter4' : 'fuenf5';
}

/** Gewichtete Sätze je Muskel und Wochentag: {gruppe: [mo … so]} plus Wochensumme. */
export function weekMatrix({ sessions, exMap, params }) {
  const by = WEEKDAYS.map(d => plannedVolume({ sessions: sessions.filter(s => s.weekday === d), exMap, params }));
  return Object.fromEntries(GROUP_KEYS.map(g => [g, { days: by.map(v => v[g].total), direct: by.map(v => v[g].direct), total: by.reduce((a, v) => a + v[g].total, 0) }]));
}

/**
 * Vier Grundregeln an einem Wochenplan prüfen. ok: erfüllt; groups: betroffene Muskeln; value: Zahlen für den Text.
 * Ausgeschaltete Muskeln (Priorität 0) zählen nicht.
 */
export function checkWeek({ sessions, exMap, params }) {
  const active = sessions.filter(s => s.dup_mode !== 'flexibility' && planItems(s).length);
  if (!active.length) return null;
  const matrix = weekMatrix({ sessions: active, exMap, params }), keys = GROUP_KEYS.filter(g => (params.priorities[g] ?? 1) > 0);
  const slack = 1.15; // wie bei den Befunden: knapp darüber ist kein Problem
  const st = g => (matrix[g].total > params.targets[g][1] * slack ? 'over' : volumeStatus(Math.min(matrix[g].total, params.targets[g][1]), params.targets[g]));
  const under = keys.filter(g => ['none', 'under'].includes(st(g))), over = keys.filter(g => st(g) === 'over');
  const cap = params.planner.maxSetsPerMuscle, dense = keys.filter(g => Math.max(...matrix[g].days) > cap * slack);
  const close = [];
  for (const g of keys) {
    const hit = matrix[g].direct.map((n, i) => (n >= 4 ? i : -1)).filter(i => i >= 0);
    hit.forEach((d, k) => {
      const next = hit[(k + 1) % hit.length], gap = ((next - d + 7) % 7 || 7) * 24;
      if (hit.length > 1 && gap < params.recovery.hours[g] * params.recovery.planGapFactor) close.push({ group: g, from: WEEKDAYS[d], to: WEEKDAYS[next] });
    });
  }
  const push = matrix.chest.total + matrix.front_delts.total, pull = matrix.back.total + matrix.rear_delts.total;
  return {
    matrix, keys, days: new Set(active.map(s => s.weekday)).size, reached: keys.length - under.length,
    rules: [
      { key: 'volume', ok: under.length <= 1 && !over.length, under, over },
      { key: 'spread', ok: !dense.length, groups: dense, cap },
      { key: 'rest', ok: !close.length, close },
      { key: 'balance', ok: !(push + pull) || (push <= pull * 1.6 && pull <= push * 1.6), push, pull },
    ],
  };
}
