// Mehrwöchige Szenarien: prüft die Qualität der Planung, nicht nur, dass sie läuft.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENARIOS } from './sim/scenarios.js';
import { simulate, coverage, minOf, avg, peak, consistency } from './sim/trainee.js';
import { generatePlan } from '../src/engine/planner.js';
import { mergeParams } from '../src/engine/params.js';
import { ctx, bigData, exMap } from './fixtures.js';

const runs = Object.fromEntries(Object.entries(SCENARIOS).map(([k, f]) => [k, f()]));
const mean = c => avg(Object.values(c));
const weeks = (s, a, b, g) => avg(s.weekly.slice(a, b).map(v => v[g]));

test('alle Szenarien: Zeit, Umfang, Erholung und Überschneidung bleiben vernünftig', () => {
  for (const [name, s] of Object.entries(runs)) {
    const P = s.params.planner, p = peak(s);
    assert.ok(p.sets <= P.maxSessionSets && p.group <= P.maxSetsPerMuscle, `${name}: Umfang`);
    assert.ok(p.over <= 1.1, `${name}: Wochenvolumen ${p.over}`);
    for (const l of s.log) {
      assert.ok(l.plan.minutes <= l.minutes, `${name} ${l.date}: Zeit`);
      assert.equal(l.blocked, 0, `${name} ${l.date}: Erholung`);
      const subs = {};
      l.plan.items.forEach(i => { const k = exMap.get(i.exercise_id).m.sub; subs[k] = (subs[k] || 0) + 1; });
      assert.ok(Math.max(0, ...Object.values(subs)) <= 2, `${name} ${l.date}: gleiche Übungsfamilie`);
    }
  }
});
test('genug Zeit: alle Muskeln erreichen das Wochenziel nahezu', () => {
  for (const n of ['Normal, ohne Plan', 'Normal, mit Plan', 'Zusatztag Do und Sa', 'Einseitiger Plan', 'Täglich 30 Min.']) assert.ok(minOf(coverage(runs[n])) >= 0.9, n);
});
test('Übungen bleiben von Woche zu Woche weitgehend gleich', () => {
  for (const n of ['Normal, ohne Plan', 'Normal, mit Plan']) assert.ok(consistency(runs[n]) >= 0.8, n);
});
test('gekürzte Einheiten: Volumen verteilt sich, kein Muskel fällt weg', () => {
  const s = runs['Gekürzt auf 25 Min.'], c = coverage(s, 4);
  assert.ok(mean(c) >= 0.75 && minOf(c) >= 0.5, JSON.stringify(c));
});
test('immer ausgelassener Wochentag: die übrigen Einheiten übernehmen seine Muskeln', () => {
  const c = coverage(runs['Mittwoch fällt immer aus'], 3);
  assert.ok(minOf(c) >= 0.75, JSON.stringify(c));
});
test('fehlende Woche: danach keine Aufhol-Einheiten', () => {
  const s = runs['Ganze Woche fehlt'], size = w => Math.max(...s.log.filter(l => l.w === w).map(l => l.sets));
  assert.ok(size(5) <= size(3) + 2, `${size(3)} → ${size(5)}`);
});
test('eine Einheit pro Woche: Zeit wird genutzt, priorisierte Muskeln bekommen direkte Arbeit', () => {
  const s = runs['Nur einmal pro Woche'];
  for (const l of s.log.slice(3)) {
    assert.ok(l.sets >= 25, `${l.date}: ${l.sets} Sätze`);
    for (const g of ['biceps', 'core']) assert.ok(l.plan.items.some(i => exMap.get(i.exercise_id).m.primary.includes(g)), `${l.date}: ${g}`);
    assert.equal(l.plan.redistribute.length, 0, 'freitags wird nie trainiert');
  }
});
test('Stillstand: Gewicht pendelt in engem Rahmen, statt abzurutschen', () => {
  const s = runs.Stillstand;
  for (const id of ['bench', 'rdl', 'row']) {
    const kg = s.log.flatMap(l => (l.perf[id]?.kg ? [l.perf[id].kg] : []));
    assert.ok(Math.min(...kg.slice(3)) >= Math.max(...kg) * 0.75, `${id}: ${kg}`);
  }
});
test('Leistungseinbruch: massvoll leichter und danach zurück auf das alte Niveau', () => {
  const s = runs['Leistungseinbruch W5–6'];
  const kg = (id, a, b) => s.log.filter(l => l.w >= a && l.w <= b && l.perf[id]?.kg).map(l => l.perf[id].kg);
  for (const id of ['row', 'floor', 'rdl']) {
    const before = Math.max(...kg(id, 2, 3)), low = kg(id, 4, 6), after = Math.max(...kg(id, 7, 9));
    assert.ok(Math.min(...low) >= before * 0.75 && after >= before, `${id}: ${before} / ${low} / ${after}`);
  }
});
test('Steigerung: Gewicht wächst mit der Leistung und in kleinen Schritten', () => {
  const s = runs['Normal, mit Plan'];
  for (const id of ['floor', 'row', 'rdl']) {
    const kg = s.log.flatMap(l => (l.perf[id]?.kg ? [l.perf[id].kg] : []));
    assert.ok(kg.at(-1) > kg[0], `${id}: ${kg}`);
    kg.slice(1).forEach((k, i) => assert.ok(k - kg[i] <= 4, `${id}: Sprung ${kg[i]} → ${k}`));
  }
});
test('eingeschränkte Geräte werden eingehalten', () => {
  for (const l of runs['Nur Kettlebell W4–6'].log.filter(l => l.w >= 3 && l.w < 6)) for (const i of l.plan.items) assert.ok(exMap.get(i.exercise_id).m.needs.every(n => n === 'kettlebell'));
});
test('Prioritätswechsel verschiebt das Volumen', () => {
  const s = runs['Prioritätswechsel ab W5'];
  assert.ok(weeks(s, 5, 9, 'side_delts') > weeks(s, 1, 4, 'side_delts'));
  assert.ok(s.log.filter(l => l.w >= 5).every(l => l.plan.items.every(i => exMap.get(i.exercise_id).m.primary[0] !== 'calves')));
});
test('vorausschauend: ein Zusatztag schont Muskeln, die der nächste Plantag braucht', () => {
  const fri = { id: 'fr', week: 'A', weekday: 'fr', dup_mode: 'hyper', exercise_ids: [{ exercise_id: 'bench', sets: 4 }, { exercise_id: 'curl', sets: 4 }] };
  const direct = p => p.items.filter(i => exMap.get(i.exercise_id).m.primary.some(g => g === 'chest' || g === 'biceps')).reduce((a, i) => a + i.sets, 0);
  assert.ok(direct(generatePlan(ctx({ sessions: [fri], minutes: 30 }))) < direct(generatePlan(ctx({ sessions: [], minutes: 30 }))));
});
test('grosse Bibliothek: Vorauswahl verschlechtert den Plan nicht und bleibt schnell', () => {
  const d = bigData(7, 1000), all = mergeParams({ planner: { poolPerGroup: 1e6 } });
  const run = params => generatePlan(ctx({ ...d, minutes: 45, params }));
  const gain = p => p.items.reduce((a, i) => a + i.score, 0), a = run(mergeParams()), b = run(all);
  assert.ok(gain(a) >= gain(b) * 0.9, `${gain(a)} / ${gain(b)}`);
  const t = Array.from({ length: 9 }, () => { const x = performance.now(); run(mergeParams()); return performance.now() - x; }).sort((x, y) => x - y)[4];
  assert.ok(t < 400, `${t} ms`);
});
test('Simulation ist reproduzierbar', () => assert.deepEqual(simulate({ weeks: 2 }).weekly, simulate({ weeks: 2 }).weekly));
