import { simulate } from './trainee.js';
import { mergeParams } from '../../src/engine/params.js';
const it = (exercise_id, sets, g) => ({ exercise_id, sets, ...(g && { superset_group: g }) });
const S = (weekday, dup_mode, exercise_ids) => ({ id: `p-${weekday}`, week: 'A', weekday, dup_mode, exercise_ids, rest_seconds: null });
/** Ausgewogener Ganzkörperplan mit drei Tagen. */
export const PLAN = [
  S('mo', 'hyper', [it('bench', 4), it('row', 4), it('squat', 3), it('curl', 3, 'A'), it('lat', 3, 'A'), it('crunch', 3)]),
  S('mi', 'hyper', [it('rdl', 3), it('ohp', 3), it('row1', 3), it('ext', 3, 'A'), it('hammer', 3, 'A'), it('calf', 3)]),
  S('fr', 'hyper', [it('floor', 3), it('goblet', 3), it('row', 3), it('curl', 3, 'A'), it('ext', 3, 'A'), it('lat', 3, 'B'), it('fly', 3, 'B'), it('crunch', 3)]),
];
/** Einseitiger Plan: viel Brust und Arme, kaum Zug und Beine. */
export const LOPSIDED = [S('mo', 'hyper', [it('bench', 5), it('floor', 4), it('curl', 4), it('ext', 4)]), S('mi', 'hyper', [it('bench', 4), it('ohp', 4), it('hammer', 4), it('kick', 3)]), S('fr', 'hyper', [it('floor', 4), it('curl', 4), it('ext', 3), it('squat', 2)])];
export const SCENARIOS = {
  'Normal, ohne Plan': o => simulate({ minutes: 60, ...o }),
  'Normal, mit Plan': o => simulate({ minutes: 60, sessions: PLAN, ...o }),
  'Gekürzt auf 25 Min.': o => simulate({ sessions: PLAN, minutes: 60, day: w => (w >= 4 ? { minutes: 25 } : {}), ...o }),
  'Mittwoch fällt immer aus': o => simulate({ sessions: PLAN, minutes: 60, day: (w, d) => ({ skip: w >= 2 && d === 'mi' }), ...o }),
  'Zusatztag Do und Sa': o => simulate({ sessions: PLAN, minutes: 60, day: (w, d) => ({ extra: w >= 3 && ['do', 'sa'].includes(d) }), ...o }),
  'Einseitiger Plan': o => simulate({ sessions: LOPSIDED, minutes: 60, ...o }),
  'Nur einmal pro Woche': o => simulate({ sessions: PLAN, days: ['mi'], minutes: 60, weeks: 10, ...o }),
  'Täglich 30 Min.': o => simulate({ days: ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'], minutes: 30, ...o }),
  'Stillstand': o => simulate({ sessions: PLAN, minutes: 60, gain: 0, weeks: 14, ...o }),
  'Leistungseinbruch W5–6': o => simulate({ sessions: PLAN, minutes: 60, weeks: 10, form: w => (w === 4 || w === 5 ? 0.88 : 1), ...o }),
  'Nur Kettlebell W4–6': o => simulate({ sessions: PLAN, minutes: 45, day: w => (w >= 3 && w < 6 ? { settings: { equipment: ['kettlebell'] } } : {}), ...o }),
  'Priorität Seitliche Schulter': o => simulate({ minutes: 45, params: mergeParams({ priorities: { biceps: 1, core: 1, side_delts: 2 } }), ...o }),
  'Ganze Woche fehlt': o => simulate({ sessions: PLAN, minutes: 60, day: w => ({ skip: w === 4 }), ...o }),
  'Prioritätswechsel ab W5': o => simulate({ sessions: PLAN, minutes: 40, weeks: 9, day: w => (w >= 4 ? { ctx: { params: mergeParams({ priorities: { biceps: 1, core: 1, side_delts: 2, calves: 0 } }) } } : {}), ...o }),
  'Zwei Stunden Zeit': o => simulate({ minutes: 120, ...o }),
};
