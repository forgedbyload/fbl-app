// Schwerpunkte innerhalb einer Muskelgruppe: welche Zone eine Übung wie stark trainiert. Quellen: docs/algorithmus.md.
// Die Gewichte sind bewusst grobe Stufen (1, 0.75, 0.5, 0.25). Ohne belegten Schwerpunkt zählt eine Übung für alle Zonen gleich.
import { GROUP_KEYS } from './taxonomy.js';
import { creditGroups, isWorkSet, planItems, setCredit } from './volume.js';

/** Zone: [Bezeichnung, Anteil an der gezeichneten Muskelfläche]. Gruppen ohne Eintrag bilden eine einzige Zone. */
export const ZONES = {
  chest: { upper: ['obere', .32], mid: ['mittlere', .39], lower: ['untere', .29] },
  back: { traps: ['oberer Trapez', .08], mid: ['Mitte', .26], lats: ['Latissimus', .48], low: ['unterer Rücken', .18] },
  biceps: { bi: ['Bizeps', .57], brach: ['Armbeuger', .43] },
  triceps: { long: ['langer Kopf', .5], short: ['kurze Köpfe', .5] },
  quads: { rf: ['gerader Muskel', .47], vasti: ['seitliche Anteile', .53] },
  hamstrings: { inner: ['innen', .5], outer: ['aussen', .5] },
  glutes: { med: ['oben aussen', .23], max: ['Hauptteil', .77] },
  calves: { gastro: ['Zwillingsmuskel', .64], soleus: ['Schollenmuskel', .36] },
  core: { rectus: ['gerade', .62], obliques: ['schräge', .38] },
};
export const zonesOf = g => Object.keys(ZONES[g] || { all: 1 });
const share = (g, z) => ZONES[g]?.[z][1] ?? 1;

const P = {
  chest: { incline: { upper: 1, mid: .75, lower: .5 }, flat: { upper: .5, mid: 1, lower: .75 }, decline: { upper: .5, mid: .75, lower: 1 } },
  back: {
    shrug: { traps: 1, mid: .5, lats: .1, low: .1 }, row: { traps: .25, mid: 1, lats: .75, low: .25 }, rowFree: { traps: .25, mid: 1, lats: .75, low: .5 },
    pull: { traps: .1, mid: .5, lats: 1, low: .1 }, lat: { traps: .1, mid: .25, lats: 1, low: .1 }, hinge: { traps: .5, mid: .5, lats: .25, low: 1 },
    extend: { traps: .1, mid: .25, lats: .1, low: 1 }, rear: { traps: .5, mid: 1, lats: .1, low: .1 }, lift: { traps: 1, mid: .5, lats: .25, low: .75 },
  },
  biceps: { curl: { bi: 1, brach: .75 }, neutral: { bi: .75, brach: 1 } },
  triceps: { extend: { long: 1, short: .5 }, press: { long: .5, short: 1 } },
  quads: { squat: { rf: .5, vasti: 1 }, extend: { rf: 1, vasti: .75 }, hip: { rf: 1, vasti: .25 } },
  hamstrings: { curl: { inner: 1, outer: .5 } },
  glutes: { max: { med: .5, max: 1 }, abduct: { med: 1, max: .5 } },
  calves: { standing: { gastro: 1, soleus: .5 }, seated: { gastro: .25, soleus: 1 } },
  core: { flex: { rectus: 1, obliques: .5 }, side: { rectus: .5, obliques: 1 } },
};
const fold = s => String(s || '').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ');
const pushUp = /push up|pushup|liegestutz/;

/** Je Gruppe: Text der Übung (Name, Bibliothekskürzel) und Metadaten → Profilname oder null (gleichmässig). */
const RULES = {
  chest(t, m) {
    if (/pullover|uberzug/.test(t)) return null;
    if (pushUp.test(t)) return /decline|feet elevated|fusse erhoht|erhohten fussen|pike|pseudo/.test(t) ? 'incline' : /incline|wall|hande erhoht|erhohten handen|wand/.test(t) ? 'decline' : 'flat';
    if (/high to low|oben nach unten|decline|negativbank|dips?\b|dipmaschine/.test(t)) return 'decline';
    if (/low to high|unten nach oben|incline|schrag|landmine/.test(t)) return 'incline';
    return m.sub === 'press_h' || m.sub === 'fly' || /press|druck|fly|butterfly|fliegend/.test(t) ? 'flat' : null;
  },
  back(t, m) {
    if (/pullover|uberzug|straight arm|gestreckten armen|latdrucken/.test(t)) return 'lat';
    if (/deadlift|kreuzheben|rdl/.test(t) && !/row|ruder/.test(t)) return 'hinge';
    if (m.sub === 'shrug' || /shrug|schulterheben|upright|aufrecht/.test(t)) return 'shrug';
    if (/clean|snatch|high pull|umsetz|reissen/.test(t)) return 'lift';
    if (m.sub === 'rear' || /reverse fly|face pull|pull apart|\b[ytw] raise/.test(t)) return 'rear';
    if (m.sub === 'pull_v' || m.pattern === 'vertical_pull') return 'pull';
    if (/\brows?\b|ruder/.test(t) || m.sub === 'row') return /bent over|vorgebeugt|pendlay|weitem griff|alternierendes rudern|t bar|gorilla|meadows|trap bar/.test(t) && !/support|gestutzt|brustpolster/.test(t) ? 'rowFree' : 'row';
    if (/extension|superman|ruckenstreck|good morning/.test(t) || m.sub === 'back_ext') return 'extend';
    if (m.sub === 'hinge' || m.pattern === 'hip_hinge') return 'hinge';
    return m.pattern === 'carry' || m.sub === 'carry' ? 'shrug' : null;
  },
  biceps: (t, m) => (/hammer|reverse curl|reverse preacher|zottman|neutral/.test(t) ? 'neutral' : m.sub === 'curl' || /curl/.test(t) ? 'curl' : null),
  triceps(t, m) {
    if (/pullover|uberzug|straight arm|latdrucken|skull|extension|kickback|pushdown|trizepsdrucken|trizepsmaschine|tate|streck|stirndruck|french/.test(t)) return 'extend';
    return /press|druck|dip|thruster|jerk/.test(t) || pushUp.test(t) || /^press/.test(m.sub) || /push$/.test(m.pattern || '') ? 'press' : null;
  },
  quads: (t, m) => (/leg extension|beinstreck|sissy|reverse nordic|terminal knee/.test(t) || m.sub === 'quad_iso' ? 'extend' : m.sub === 'hipflex' || /straight leg/.test(t) ? 'hip'
    : ['squat', 'lunge', 'squat_iso', 'jump', 'full'].includes(m.sub) || ['squat', 'lunge'].includes(m.pattern) ? 'squat' : null),
  hamstrings: (t, m) => (/leg curl|beinbeug|beincurl|nordic|glute ham/.test(t) || m.sub === 'ham_iso' ? 'curl' : null),
  glutes(t, m) {
    if (/abduct|abduktion|clam|band walk|fire hydrant|abspreiz/.test(t) || m.sub === 'abd') return 'abduct';
    return m.unilateral || m.pattern === 'lunge' || /single leg|einbein|lateral|curtsy|\bside\b|\bseitlich/.test(t) ? null : ['hinge', 'glute', 'squat', 'full'].includes(m.sub) || ['hip_hinge', 'squat'].includes(m.pattern) ? 'max' : null;
  },
  calves: t => (/seated|sitzend|\bsitz/.test(t) ? 'seated' : 'standing'),
  core(t, m) {
    if (/oblique|twist|russian|\bside\b|\bseitlich|seitstutz|seitheben im stutz|windmill|windshield|woodchop|holzhack|rotation|pallof|bicycle|fahrrad|heel touch|fersen antippen|cross body|uber kreuz|around the world|figure eight|suitcase|koffer|gemischtes tragen|schrage[rsn]? (crunch|knieheben|bauch)/.test(t) || ['core_side', 'core_rot', 'core_anti'].includes(m.sub) && !/dead bug/.test(t)) return 'side';
    return /crunch|sit up|leg raise|knee raise|v up|curl up|rollout|roll out|toes to bar|beinheben|knieheben|knee tuck|dragon/.test(t) || (m.sub === 'core_flex' && !/dead bug/.test(t)) ? 'flex' : null;
  },
};
const EVEN = Object.fromEntries(GROUP_KEYS.map(g => [g, Object.fromEntries(zonesOf(g).map(z => [z, 1]))]));
const cache = new WeakMap();
/** {gruppe: {zone: 0…1}} für alle beteiligten Gruppen; die am stärksten trainierte Zone zählt 1. */
export function emphasis(ex) {
  let e = cache.get(ex);
  if (!e) {
    const t = fold(`${ex.meta?.library_id || ''} ${ex.name}`), m = ex.m;
    e = Object.fromEntries([...m.primary, ...m.secondary].filter(g => EVEN[g]).map(g => [g, P[g]?.[RULES[g]?.(t, m)] || EVEN[g]]));
    cache.set(ex, e);
  }
  return e;
}
export const emptyZones = () => Object.fromEntries(GROUP_KEYS.map(g => [g, Object.fromEntries(zonesOf(g).map(z => [z, 0]))]));
/** Gutschrift von n Sätzen auf alle Zonen. */
function credit(out, ex, n, params) {
  const e = emphasis(ex);
  creditGroups(ex, n, params, (g, c) => { for (const z in out[g] || {}) out[g][z] += c * e[g][z]; });
  return out;
}
/** Gewichtete Sätze je Zone zwischen from und to, geteilt durch `per` (zum Beispiel 4 Wochen). */
export function zoneVolume({ sets, exMap, from, to, params, per = 1 }) {
  const out = emptyZones();
  for (const s of sets) {
    const ex = s.session_date >= from && s.session_date <= to && isWorkSet(s) && exMap.get(s.exercise_id);
    if (ex && !ex.m.mobility) credit(out, ex, setCredit(s, params) / per, params);
  }
  return out;
}
/** Dasselbe für geplante Sessions; bei Woche A und B zusammen ist per = 2. */
export function plannedZones({ sessions, exMap, params, per = 1 }) {
  const out = emptyZones();
  for (const ses of sessions) {
    if (ses.dup_mode === 'flexibility') continue;
    for (const it of planItems(ses)) { const ex = exMap.get(it.exercise_id); if (ex && !ex.m.mobility) credit(out, ex, it.sets / per, params); }
  }
  return out;
}
/** Was eine Übung mit n Sätzen pro Woche in jede Zone bringt. */
export const zonesFrom = (ex, n, params) => credit(emptyZones(), ex, n, params);
export const addZones = (a, b) => Object.fromEntries(Object.entries(a).map(([g, l]) => [g, Object.fromEntries(Object.entries(l).map(([z, v]) => [z, v + (b?.[g]?.[z] || 0)]))]));

/** Was allen Zonen bis zum unteren Wochenziel fehlt: Summe der Anteile, gewichtet mit der Fläche. */
export function gapSize(zones, params) {
  let sum = 0;
  for (const g of GROUP_KEYS) if ((params.priorities[g] ?? 1) > 0 && params.targets[g][0] > 0) for (const z in zones[g]) sum += share(g, z) * Math.max(0, 1 - zones[g][z] / params.targets[g][0]);
  return sum;
}
/**
 * Wenige Übungen, die zusammen am meisten Lücke schliessen (schrittweise die jeweils beste). Eine Lücke ist, was einer Zone bis zum
 * unteren Wochenziel fehlt, gewichtet mit ihrer Fläche. Bekannte Übungen werden leicht bevorzugt, sehr anspruchsvolle zurückgestellt.
 */
export function closeGaps({ exercises, now, params, equipment, known = new Set(), n = 3, sets = 3 }) {
  const have = equipment && new Set(equipment), goal = g => Math.max(1, params.targets[g][0]), out = [];
  const list = exercises.filter(e => !e.m.mobility && !e.m.drill && (!have || e.m.needs.every(x => have.has(x)))).map(ex => ({ ex, gives: zonesFrom(ex, sets, params), like: (known.has(ex.id) ? 1.15 : 1) * (ex.m.difficulty > 2 ? .8 : 1) }));
  let cur = now;
  for (let k = 0; k < n; k++) {
    let best = null;
    for (const c of list) {
      if (out.includes(c)) continue;
      let gain = 0;
      for (const g of [...c.ex.m.primary, ...c.ex.m.secondary]) {
        if ((params.priorities[g] ?? 1) <= 0 || !cur[g]) continue;
        for (const z in cur[g]) gain += share(g, z) * Math.min(Math.max(0, goal(g) - cur[g][z]), c.gives[g][z]) / goal(g);
      }
      gain *= c.like;
      if (!best || gain > best.gain + 1e-9) best = { c, gain };
    }
    if (!best || best.gain < .08) break;
    out.push(best.c); cur = addZones(cur, best.c.gives);
  }
  return out.map(({ ex, gives }) => ({ ex, gives }));
}
