// Übersicht aller Szenarien: node tests/sim/report.mjs
import { SCENARIOS } from './scenarios.js';
import { coverage, minOf, avg, peak, consistency } from './trainee.js';
for (const [name, run] of Object.entries(SCENARIOS)) {
  const s = run(), c = coverage(s), p = peak(s), low = Object.entries(c).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([g, v]) => `${g} ${Math.round(v * 100)}%`);
  console.log(`${name.padEnd(26)} Ziel Ø ${Math.round(avg(Object.values(c)) * 100)}% min ${Math.round(minOf(c) * 100)}% (${low.join(', ')}) | Sätze Ø ${avg(s.log.map(l => l.sets)).toFixed(1)} max ${p.sets} | Muskel/Einheit max ${p.group} | Woche/Obergrenze max ${p.over.toFixed(2)} | Übungen gleich ${Math.round(consistency(s) * 100)}% | Übungen gesamt ${new Set(s.sets.map(x => x.exercise_id)).size} | Codes ${JSON.stringify(s.log.flatMap(l => Object.values(l.perf).map(x => x.code)).reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {}))}`);
}
