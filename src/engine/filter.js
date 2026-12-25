// Filter für den Übungskatalog: rein, für Bibliothek und eigene Übungen gleich.
import { GROUPS, NEEDS, NEEDS_MORE, PATTERNS } from './taxonomy.js';

/** Muskeln ohne eigene Volumengruppe, die man trotzdem gezielt sucht. */
const EXTRA = { forearms: 'Unterarme', hip_flexors: 'Hüftbeuger', adductors: 'Adduktoren' };
const BY_LOAD = { cable: 'Kabelzug', band: 'Band', machine: 'Maschine' };
/** Merkmal → { Beschriftung, Optionen }. Innerhalb eines Merkmals genügt ein Treffer, zwischen den Merkmalen müssen alle passen. */
export const FACETS = {
  muscle: { label: 'Muskel', opts: { ...GROUPS, ...EXTRA } },
  gear: { label: 'Gerät', opts: { none: 'Ohne Geräte', dumbbell: 'Kurzhanteln', barbell: 'Langhantel', kettlebell: 'Kettlebell', ...BY_LOAD, bench: 'Bank', pullup_bar: 'Klimmzugstange', ...Object.fromEntries(Object.entries({ ...NEEDS, ...NEEDS_MORE }).filter(([k]) => k !== 'anchor')) } },
  pattern: { label: 'Bewegung', opts: PATTERNS },
  kind: { label: 'Art', opts: { compound: 'Mehrgelenkig', isolation: 'Isolation', hold: 'Halten', power: 'Explosiv', single: 'Einseitig', mobility: 'Mobilität und Dehnen' } },
  level: { label: 'Anspruch', opts: { 1: 'Einfach', 2: 'Mittel', 3: 'Hoch' } },
};
export const KEYS = Object.keys(FACETS);
export const emptyFilter = () => ({ mine: false, ...Object.fromEntries(KEYS.map(k => [k, []])) });
export const countFilter = f => KEYS.reduce((n, k) => n + f[k].length, f.mine ? 1 : 0);

const cache = new WeakMap();
/** Merkmale einer Bibliotheksübung oder einer aufgelösten eigenen Übung (mit `m` aus resolveMeta). */
export function traits(e) {
  let t = cache.get(e); if (t) return t;
  const m = e.m || e, anatomy = e.anatomy || e.muscle_groups_anatomical || [], hold = m.tracking === 'time';
  // Ohne Volumengruppe zählt der führende Einzelmuskel, sonst gälte fast jede Zugübung als Unterarmübung
  const extra = anatomy.filter(x => EXTRA[x]), muscle = [...m.primary, ...(m.primary.length ? extra.filter(x => anatomy[0] === x) : extra)];
  const gear = [...new Set([...(BY_LOAD[m.load] ? [m.load] : []), ...m.needs.filter(n => n !== 'anchor')])];
  const pattern = e.m ? e.movement_patterns || [] : [e.pattern];
  const isolation = e.m ? !m.compound : e.isolation;
  const kind = m.mobility ? ['mobility'] : [hold ? 'hold' : isolation ? 'isolation' : 'compound', ...(e.power ? ['power'] : [])];
  if (m.unilateral) kind.push('single');
  t = { muscle, gear: gear.length ? gear : ['none'], pattern, kind, level: [String(m.difficulty)], needs: m.needs };
  cache.set(e, t); return t;
}
const hits = (t, f, k) => !f[k].length || f[k].some(v => t[k].includes(v));
export const matches = (e, f, have) => { const t = traits(e); return KEYS.every(k => hits(t, f, k)) && (!f.mine || t.needs.every(n => have.has(n))); };
/**
 * Trefferzahl je Option, so wie sie nach einem Tipp gälte: Das eigene Merkmal bleibt dabei ausser Betracht.
 * key fasst Varianten zusammen, damit die Zahl zur Liste passt.
 */
export function facetCounts(list, f, have, key = e => e.id) {
  const out = Object.fromEntries(KEYS.map(k => [k, new Map()]));
  for (const e of list) {
    const t = traits(e); if (f.mine && !t.needs.every(n => have.has(n))) continue;
    const miss = KEYS.filter(k => !hits(t, f, k)); if (miss.length > 1) continue;
    for (const k of miss.length ? miss : KEYS) for (const v of t[k]) { const s = out[k]; if (!s.has(v)) s.set(v, new Set()); s.get(v).add(key(e)); }
  }
  for (const k of KEYS) for (const [v, s] of out[k]) out[k].set(v, s.size);
  return out;
}
/** Gerätevarianten derselben Übung zu einem Eintrag zusammenfassen. Der erste Treffer vertritt die Gruppe. */
export function groupRows(list) {
  const m = new Map();
  for (const e of list) { const g = m.get(e.row); if (g) g.push(e); else m.set(e.row, [e]); }
  return [...m.values()];
}
