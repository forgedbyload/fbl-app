// Persönliche Ziele: gespeicherte Werte mit Prognose verbinden. Ein Ziel pro Übung, Einstellung «goals».
import { store } from '../core/app-store.js';
import { setsOf } from '../core/coach.js';
import { analyzeExercise } from '../engine/analytics.js';
import { forecast, FORECAST_METRICS, reachedOn } from '../engine/forecast.js';
import { addDays, localDate } from '../engine/util.js';
import { loadFactor } from '../engine/taxonomy.js';
import { monthLabel } from './charts.js';

export const HORIZON = () => store.params().forecast.horizonWeeks;
export const horizonLabel = () => monthLabel(addDays(localDate(), HORIZON() * 7));

/** Kennzahl, Verlauf, Prognose und gespeichertes Ziel einer Übung; null, wenn sie keine Prognose erlaubt. */
export function outlook(ex, goal = store.setting('goals', {})[ex.id] || null) {
  const a = analyzeExercise({ ex, sets: setsOf(ex.id), params: store.params(), ...(goal && { load: goal.load, metric: goal.metric }) });
  if (goal && (goal.metric !== a.metric || (goal.load ?? null) !== (a.load ?? null))) return outlook(ex, null); // Erfassung oder Gerät geändert: Ziel passt nicht mehr
  if (!FORECAST_METRICS.includes(a.metric)) return null;
  const fc = forecast({ points: a.allPoints, params: store.params() });
  return { ex, a, fc, goal, reached: goal && reachedOn(goal, a.allPoints), eta: goal && fc.ok ? etaOf(fc, goal.value) : null };
}
/** {date, text}; «noch nicht absehbar», wenn der erwartete Verlauf das Ziel nicht innert zwei Jahren erreicht. */
export function etaOf(fc, value) {
  const w = fc.weeksTo(value);
  if (w == null) return { weeks: null, text: 'noch nicht absehbar' };
  const date = addDays(localDate(), Math.round(w * 7));
  return { weeks: w, text: w < 3 ? 'in den nächsten Wochen' : `im ${monthLabel(date)}` };
}
export const goals = () => Object.keys(store.setting('goals', {})).filter(id => !store.setting('archived', []).includes(id)).map(id => store.exMap().get(id)).filter(Boolean).map(ex => outlook(ex)).filter(o => o?.goal);
export function saveGoal(exId, goal) {
  const all = { ...store.setting('goals', {}) };
  if (goal) all[exId] = goal; else delete all[exId];
  return store.saveSetting('goals', all);
}
export const unitOf = a => `${a.meta.unit}${a.meta.unit === 'kg' && loadFactor(a.load) === 2 ? ' pro Hantel' : ''}`;
export const chanceText = p => { const n = Math.round(p * 10); return n < 1 ? 'weniger als 1 von 10' : n > 9 ? 'mehr als 9 von 10' : `rund ${n} von 10`; };
export const whyNot = fc => (fc.reason === 'few' ? `Für eine Prognose ${fc.need === 1 ? 'fehlt noch 1 Training' : `fehlen noch ${fc.need} Trainings`} mit dieser Übung.` : fc.reason === 'old' ? 'Die letzte Einheit ist zu lange her. Nach dem nächsten Training rechnet die App wieder.' : 'Für eine Prognose braucht es Trainings über mindestens vier Wochen.');
