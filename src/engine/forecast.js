// Prognose einer Leistungskennzahl mit Bandbreite. Reine Funktionen, Herleitung und Quellen: docs/algorithmus.md.
// Der eigene Trend (Prozent pro Woche) wird mit einem vorsichtigen Erwartungswert gemischt und flacht mit der Zeit ab.
import { PARAMS } from './params.js';
import { addDays, daysBetween, localDate, median } from './util.js';

const Z80 = 1.2816; // 10 % der Werte liegen darunter, 10 % darüber
export const FORECAST_METRICS = ['e1rm', 'best_reps', 'hold'];
const cdf = z => { // Normalverteilung nach Abramowitz und Stegun 26.2.17
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), p = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
};

/**
 * @param {{points:{date:string,value:number}[], now?:string, params?:object}} o Punkte zeitlich aufsteigend, höher ist besser
 * @returns {{ok:false, reason:'few'|'short'|'old', need?:number}|{ok:true, level:number, rate:number, at(weeks:number):{low:number,mid:number,high:number}, chance(goal:number,weeks:number):number, weeksTo(goal:number):number|null}}
 */
export function forecast({ points, now = localDate(), params = PARAMS }) {
  const F = params.forecast, from = addDays(now, -F.lookbackDays);
  const list = points.filter(p => p.value > 0 && p.date >= from && p.date <= now);
  if (list.length < F.minPoints) return { ok: false, reason: 'few', need: F.minPoints - list.length };
  if (daysBetween(list.at(-1).date, now) > F.maxAgeDays) return { ok: false, reason: 'old' };
  if (daysBetween(list[0].date, list.at(-1).date) < F.minSpanDays) return { ok: false, reason: 'short' };
  const n = list.length, x = list.map(p => daysBetween(list[0].date, p.date) / 7), y = list.map(p => Math.log(p.value) * 100);
  const mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n, sxx = x.reduce((a, v) => a + (v - mx) ** 2, 0);
  const own = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / sxx;
  const rest = x.reduce((a, v, i) => a + (y[i] - my - own * (v - mx)) ** 2, 0);
  const noise2 = (F.noiseWeight * F.noisePct ** 2 + rest) / (F.noiseWeight + n - 2); // Tagesschwankung, zum Erfahrungswert gemischt
  const trust = 1 / F.ratePctSd ** 2, seen = sxx / noise2;
  const rate = (F.ratePct * trust + own * seen) / (trust + seen), rateVar = 1 / (trust + seen);
  const level = median(y.slice(-3)), grow = w => F.flattenWeeks * Math.log(1 + Math.max(0, w) / F.flattenWeeks);
  const mean = w => level + rate * grow(w), sd = w => Math.sqrt(noise2 * (1 + 1 / 3) + rateVar * grow(w) ** 2), out = v => Math.exp(v / 100);
  return {
    ok: true, level: out(level), rate, noise: Math.sqrt(noise2),
    at: w => ({ low: out(mean(w) - Z80 * sd(w)), mid: out(mean(w)), high: out(mean(w) + Z80 * sd(w)) }),
    /** Wahrscheinlichkeit, an einem Trainingstag in w Wochen mindestens goal zu erreichen */
    chance: (goal, w) => 1 - cdf((Math.log(goal) * 100 - mean(w)) / sd(w)),
    /** Wochen, bis der erwartete Verlauf das Ziel erreicht; null, wenn das nicht absehbar ist */
    weeksTo(goal) {
      const gap = Math.log(goal) * 100 - level;
      if (gap <= 0) return 0;
      if (rate <= 0) return null;
      const w = F.flattenWeeks * (Math.exp(gap / rate / F.flattenWeeks) - 1);
      return w <= F.maxWeeks ? w : null;
    },
  };
}

/** Sinnvoller Zielwert zum Vorbelegen: erwarteter Stand am Horizont, mindestens ein Schritt über dem Bestwert. */
export function suggestGoal({ fc, record, metric, weeks = PARAMS.forecast.horizonWeeks }) {
  const step = goalStep(metric), next = Math.floor(record / step + 1e-6) * step + step;
  return Math.max(next, fc.ok ? Math.round(fc.at(weeks).mid / step) * step : next);
}
export const goalStep = metric => (metric === 'hold' ? 5 : 1);

/** Erster Tag nach dem Setzen des Ziels, an dem es erreicht wurde. */
export const reachedOn = (goal, points) => points.find(p => p.date >= goal.at && p.value >= goal.value - 1e-6)?.date || null;
