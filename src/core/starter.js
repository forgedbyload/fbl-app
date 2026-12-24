// Startbestand für ein neues Konto: Übungen passend zu den Geräten und ein fertiger Plan für Woche A und B.
import { PARAMS } from '../engine/params.js';
import { fillProgram, programById, SLOTS } from '../engine/programs.js';
import { resolveMeta } from '../engine/taxonomy.js';
import { localDate } from '../engine/util.js';
import { toExercise } from './library.js';
import { uid } from './workout.js';

export const STARTER_EQUIPMENT = { dumbbell: 'Kurzhanteln', barbell: 'Langhantel', kettlebell: 'Kettlebell' };
/** Zusatzfrage; allein genügt eine Bank nicht. */
export const STARTER_EXTRA = { bench: 'Ich habe eine Bank' };
export const STARTER_PROGRAM = 'ganz3';
const steps = (from, to, by) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);
/** Handelsübliche Gewichte, bis jemand die eigenen einträgt. */
export const STARTER_RACK = { dumbbell: [...steps(2, 10, 1), ...steps(12, 40, 2)], kettlebell: steps(8, 32, 4), barbell: steps(20, 200, 2.5) };

export const strip = l => l.map(({ slot, ...i }) => i);
export const nameOf = d => `${PARAMS.modes[d.dup_mode].label}, ${d.name}`;
export const toSession = (d, w) => ({ id: uid(), week: w, weekday: d.weekday, dup_mode: d.dup_mode, title: nameOf(d), exercise_ids: strip(d.exercise_ids), rest_seconds: null, work_seconds: null, created_at: new Date().toISOString() });

/** Gängige Übungen, die mit den Geräten gehen. Fehlt eine Bewegung, ergänzen die einfachsten passenden Einträge sie. */
export function starterExercises(library, equipment) {
  const have = new Set(equipment), fits = library.filter(e => e.needs.every(n => have.has(n)));
  const picked = new Set(fits.filter(e => e.common && e.sub !== 'front')); // Frontheben würde sonst als Überkopfdrücken eingeplant
  for (const sub of new Set(Object.values(SLOTS).flatMap(s => s.subs))) {
    const all = fits.filter(e => e.sub === sub && !e.mobility), missing = 2 - all.filter(e => picked.has(e)).length;
    if (missing > 0) all.filter(e => !picked.has(e)).sort((a, b) => a.difficulty - b.difficulty || b.needs.length - a.needs.length || a.name.localeCompare(b.name, 'de')).slice(0, missing).forEach(e => picked.add(e));
  }
  return [...picked].map(e => toExercise(e));
}

/** Alles, was ein neues Konto braucht. Schreibt nichts. */
export function starter(library, equipment) {
  const exercises = starterExercises(library, equipment), program = programById(STARTER_PROGRAM);
  const plan = fillProgram({ program, exercises: exercises.map(e => ({ ...e, m: resolveMeta(e) })), equipment, date: localDate() });
  return {
    exercises, gaps: plan.gaps, sessions: ['A', 'B'].flatMap(w => plan.weeks[w].map(d => toSession(d, w))),
    settings: [
      { id: 'equipment', value: [...equipment] },
      { id: 'rack', value: Object.fromEntries(equipment.filter(k => STARTER_RACK[k]).map(k => [k, STARTER_RACK[k]])) },
      { id: 'week_cycle', value: { every: 2 * program.days, shift: 0, since: localDate() } },
    ],
  };
}
