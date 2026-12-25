// Übungsbibliothek: wird erst beim ersten Aufruf geladen und verändert keine eigenen Übungen.
// Die Daten unter assets/library erzeugt tools/library/build.mjs. Die Suche (makeIndex, search) ist rein
// und funktioniert auch mit der eigenen Übungsliste.
import { LOADS, NEEDS, NEEDS_MORE } from '../engine/taxonomy.js';

// ── Geräte ──
// Kürzel: [Deutsch, Englisch, load, needs, trackt Gewicht]
// load nennt den genauen Typ. Kennt taxonomy.js ihn nicht, gilt der Ersatz aus LOAD_FALLBACK.
export const EQUIP = {
  bb: ['Langhantel', 'Barbell', 'barbell', ['barbell'], 1],
  db: ['Kurzhanteln', 'Dumbbell', 'dumbbell_2x', ['dumbbell'], 1],
  d1: ['Kurzhantel', 'Dumbbell', 'dumbbell_1x', ['dumbbell'], 1],
  kb: ['Kettlebell', 'Kettlebell', 'kettlebell_1x', ['kettlebell'], 1],
  k2: ['zwei Kettlebells', 'Double Kettlebell', 'kettlebell_2x', ['kettlebell'], 1],
  bw: ['Körpergewicht', 'Bodyweight', 'bodyweight', [], 0],
  ez: ['SZ-Stange', 'EZ-Bar', 'ez_bar', ['ez_bar'], 1],
  tb: ['Trap Bar', 'Trap Bar', 'trap_bar', ['trap_bar'], 1],
  lm: ['Landmine', 'Landmine', 'landmine', ['barbell', 'landmine'], 1],
  sm: ['Multipresse', 'Smith Machine', 'smith', ['smith'], 1],
  ca: ['Kabelzug', 'Cable', 'cable', ['anchor'], 1],
  ma: ['Maschine', 'Machine', 'machine', ['machine'], 1],
  ba: ['Band', 'Band', 'band', ['anchor'], 0],
  pl: ['Hantelscheibe', 'Plate', 'plate', ['plate'], 1],
  mb: ['Medizinball', 'Medicine Ball', 'medicine_ball', ['medicine_ball'], 1],
  tr: ['Schlingentrainer', 'Suspension', 'bodyweight', ['suspension'], 0],
  ri: ['Ringe', 'Ring', 'bodyweight', ['rings'], 0],
  gb: ['Gymnastikball', 'Stability Ball', 'bodyweight', ['stability_ball'], 0],
  sl: ['Gleitscheiben', 'Slider', 'bodyweight', ['sliders'], 0],
};
const LOAD_FALLBACK = { ez_bar: 'barbell', trap_bar: 'barbell', landmine: 'barbell', smith: 'barbell' };
const loadKey = l => (l in LOADS ? l : LOAD_FALLBACK[l] || 'bodyweight');
/** Beschriftung aller Voraussetzungen. */
export const LIBRARY_NEEDS = { ...NEEDS_MORE, ...NEEDS };

// ── Normalisierung ──
const WORDS = { db: 'dumbbell', dbs: 'dumbbell', dumbbells: 'dumbbell', kb: 'kettlebell', kettlebells: 'kettlebell', bb: 'barbell', kh: 'kurzhantel', lh: 'langhantel', kurzhanteln: 'kurzhantel', tricep: 'triceps', bicep: 'biceps', bizep: 'bizeps', trizep: 'trizeps', '1arm': 'single arm', benchpress: 'bench press', facepull: 'face pull', facepulls: 'face pull', legpress: 'leg press', pushup: 'push up', pushups: 'push up', pullup: 'pull up', pullups: 'pull up', chinup: 'chin up', chinups: 'chin up', situps: 'sit up', situp: 'sit up' };
const fold = s => String(s || '').toLowerCase().replace(/ä|ae/g, 'a').replace(/ö|oe/g, 'o').replace(/ü|ue/g, 'u').replace(/ß/g, 'ss')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`.]/g, '');
const split = w => w.replace(/^(kurzhantel|langhantel|kettlebell|kabelzug|schragbank|maschinen)[ns]?(?=[a-z]{4})/, '$1 ');
const cache = new Map();
/** Schreibweise vereinheitlichen: Umlaute, Bindestriche, Abkürzungen (DB, KB, KH) und zusammengesetzte Gerätewörter. */
export function normalize(s) {
  let r = cache.get(s);
  if (r === undefined) {
    r = fold(s).split(/[^a-z0-9]+/).filter(Boolean).map(w => WORDS[w] || split(w)).join(' ');
    if (cache.size > 20000) cache.clear();
    cache.set(s, r);
  }
  return r;
}

// ── Suche (rein) ──
/** Damerau-Levenshtein mit Abbruch, sobald max überschritten ist. */
export function distance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) {
      const x = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + x);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c[j] = v; if (v < best) best = v;
    }
    if (best > max) return max + 1;
    p2 = p; p = c;
  }
  return p[b.length];
}
/**
 * Suchindex aus beliebigen Einträgen. Gelesen werden name, en, aliases, common, pattern, primary, needs.
 * Für die eigene Liste genügt { id, name } oder zusätzlich primary/needs/pattern aus resolveMeta.
 */
export function makeIndex(entries) {
  const vocab = new Map(), docs = [];
  const id = w => { let i = vocab.get(w); if (i === undefined) vocab.set(w, i = vocab.size); return i; };
  for (const e of entries) {
    const names = [e.name, e.en].filter(Boolean).map(normalize), m = new Map();
    // Name ohne Gerät zählt als Alias, damit «Kreuzheben» alle Geräte vor den Varianten findet
    const alias = [...(e.aliases || []), ...(e.row ? [e.row, e.name.replace(/ \([^)]*\)$/, '')] : [])].map(normalize);
    // Gewicht 1 für Namen, 0.8 für Aliase
    for (const w of names.join(' ').split(' ')) m.set(id(w), 1);
    for (const w of alias.join(' ').split(' ')) if (w && !m.has(id(w))) m.set(id(w), 0.8);
    docs.push({ e, names, alias, words: [...m.keys()], weights: [...m.values()], len: Math.min(...names.map(n => n.split(' ').length)) });
  }
  const names = new Intl.Collator('de');
  docs.sort((a, b) => names.compare(a.e.name, b.e.name)).forEach((d, i) => { d.order = i; });
  const words = [...vocab.keys()];
  return { vocab: words, masks: Uint32Array.from(words, mask), docs };
}
// Welche Buchstaben ein Wort enthält, als Bitmuster: schliesst die meisten Wörter vor dem teuren Vergleich aus.
const mask = w => { let m = 0; for (let i = 0; i < w.length; i++) { const c = w.charCodeAt(i) - 97; m |= 1 << (c >= 0 && c < 26 ? c : 26); } return m >>> 0; };
const bits = n => { let c = 0; while (n) { n &= n - 1; c++; } return c; };
function wordScore(q, w) {
  if (w === q) return 1;
  if (w.startsWith(q)) return 0.6 + 0.3 * q.length / w.length;
  if (w.length >= 5 && q.length - w.length <= 2 && q.startsWith(w)) return 0.75; // Mehrzahl, Beugung
  if (q.length >= 3 && w.includes(q)) return 0.5 + 0.2 * q.length / w.length;
  return 0;
}
function typoScore(q, w, max) {
  const d = distance(q, w, max);
  if (d <= max) return 0.55 - 0.12 * d;
  // Tippfehler im noch unfertigen Wort
  return w.length > q.length && distance(q, w.slice(0, q.length), 1) <= 1 ? 0.35 : 0;
}
/** Sortierte Treffer. Jedes Suchwort muss passen; ohne Suchtext kommen verbreitete Übungen zuerst. */
export function search(index, query, { group, needs, pattern, limit = 50 } = {}) {
  const have = needs && new Set(needs);
  const ok = e => (!group || (e.primary || []).includes(group)) && (!pattern || e.pattern === pattern) && (!have || (e.needs || []).every(n => have.has(n)));
  const q = normalize(query), words = q ? [...new Set(q.split(' '))] : [];
  const { vocab, masks } = index;
  const tables = words.map(w => {
    const t = new Float32Array(vocab.length); let hit = false;
    for (let i = 0; i < vocab.length; i++) if ((t[i] = wordScore(w, vocab[i]))) hit = true;
    // Tippfehler nur prüfen, wenn das Wort so nirgends vorkommt
    if (!hit && w.length >= 4) {
      const m = mask(w), max = w.length >= 8 ? 2 : 1;
      for (let i = 0; i < vocab.length; i++) if (vocab[i].length >= w.length - max && bits(m & ~masks[i]) <= max) t[i] = typoScore(w, vocab[i], max);
    }
    return t;
  });
  const out = [];
  for (const d of index.docs) {
    if (!ok(d.e)) continue;
    let s = (d.e.common ? 0.12 : 0) - (d.e.mobility ? 0.1 : 0);
    if (words.length) {
      let sum = 0, miss = false;
      for (const t of tables) {
        let best = 0;
        for (let i = 0; i < d.words.length; i++) { const v = t[d.words[i]] * d.weights[i]; if (v > best) best = v; }
        if (!best) { miss = true; break; }
        sum += best;
      }
      if (miss) continue;
      s += sum / words.length - 0.02 * d.len;
      if (d.names.includes(q)) s += 1; else if (d.alias.includes(q)) s += 0.7;
      else if (d.names.some(n => n.startsWith(q))) s += 0.25;
    }
    out.push({ s, e: d.e, o: d.order });
  }
  return out.sort((a, b) => b.s - a.s || a.o - b.o).slice(0, limit).map(x => x.e);
}

// ── Bibliothek ──
/** Kompakte Rohdaten (index.json) in vollständige Einträge auflösen. */
export function expand(raw) {
  return raw.entries.map(([id, r, equip, common, name, en, needs, fatigue, tracking]) => {
    const [row, family, pattern, regions, primary, secondary, anatomy, sub, flags, difficulty, aliases] = raw.rows[r];
    return {
      id, name, en, row, family, equip, common: !!common, pattern, regions, primary, secondary, anatomy, sub, difficulty, aliases, needs, fatigue, tracking,
      load: loadKey(EQUIP[equip][2]), unilateral: flags.includes('u'), isolation: flags.includes('i'), mobility: flags.includes('m'), drill: flags.includes('d'), power: flags.includes('p'),
    };
  });
}
/** Zuordnung Name oder Alias → id. Aliase mit Gerät im Namen zeigen auf genau diese Variante. */
export function nameMap(raw, list) {
  const m = new Map(raw.aliases.map(([a, id]) => [a, id]));
  for (const e of list) { m.set(normalize(e.name), e.id); m.set(normalize(e.en), e.id); }
  return m;
}
const base = new URL('../../assets/library/', import.meta.url);
let load = url => fetch(url).then(r => { if (!r.ok) throw new Error(`Bibliothek nicht erreichbar (${r.status})`); return r.json(); });
/** Nur für Tests: anderer Lader, zum Beispiel aus dem Dateisystem. */
export function setLoader(fn) { load = fn; lib = null; pending = null; chunks.clear(); }
let lib = null, pending = null;
const chunks = new Map();

/** Lädt den Index einmal. Nach einem Fehler, etwa offline, ist ein neuer Versuch möglich. */
export function loadLibrary() {
  return pending ||= load(new URL('index.json', base)).then(raw => {
    const list = expand(raw);
    lib = { list, byId: new Map(list.map(e => [e.id, e])), index: makeIndex(list), names: nameMap(raw, list), version: raw.version };
    return lib;
  }).catch(e => { pending = null; throw e; });
}
const need = () => { if (!lib) throw new Error('Zuerst loadLibrary() aufrufen'); return lib; };
export const getEntry = id => need().byId.get(id) || null;
export const searchLibrary = (query, opts) => search(need().index, query, opts);

/** Anleitung, Quelle und Lizenz; lädt nur den Teil der passenden Körperregion. */
export async function details(id) {
  const e = getEntry(id);
  if (!e) return null;
  const f = e.regions[0];
  if (!chunks.has(f)) chunks.set(f, load(new URL(`details-${f}.json`, base)).catch(err => { chunks.delete(f); throw err; }));
  const d = await chunks.get(f), row = d.rows[e.row] || {};
  return {
    id, instructions: [...(row.i || d.families[e.family]), ...(row.n ? [row.n] : []), ...(d.equipment[e.equip] ? [d.equipment[e.equip]] : [])],
    source: d.source, license: d.license,
  };
}

/** Ähnliche Übungen: gleiche Ersatzfamilie, Bewegung, Muskeln; andere Geräte derselben Übung zuerst. */
export function rankSubstitutes(e, list, { needs, limit = 12 } = {}) {
  const have = needs && new Set(needs), out = [];
  for (const o of list) {
    if (o.id === e.id || o.mobility !== e.mobility || (have && !o.needs.every(n => have.has(n)))) continue;
    const shared = o.primary.filter(g => e.primary.includes(g)).length;
    if (o.sub !== e.sub && !(shared && o.pattern === e.pattern && o.isolation === e.isolation)) continue;
    if (e.primary.length && !shared) continue;
    const s = (o.row === e.row ? 3 : 0) + (o.family === e.family ? 1.5 : 0) + (o.sub === e.sub ? 2 : 0) + (o.pattern === e.pattern ? 1 : 0)
      + 2 * shared / Math.max(1, o.primary.length, e.primary.length) + (o.unilateral === e.unilateral ? 0.3 : 0) + (o.common ? 0.8 : 0)
      + (o.tracking === e.tracking ? 0.4 : 0) - 0.5 * Math.abs(o.difficulty - e.difficulty);
    out.push([s, o]);
  }
  return out.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name, 'de')).slice(0, limit).map(x => x[1]);
}
export const substitutesOf = (id, opts) => { const e = getEntry(id); return e ? rankSubstitutes(e, need().list, opts) : []; };

/** Dieselbe Übung mit anderen Geräten, der Eintrag selbst eingeschlossen. */
export const variantsOf = id => { const e = getEntry(id); return e ? need().list.filter(o => o.row === e.row) : []; };

/** Eintrag zu einem Übungsnamen (Name oder Alias, ohne Raten) oder null. */
export const matchExercise = name => { const l = need(); return l.byId.get(l.names.get(normalize(name))) || null; };

// Die Bibliothek unterscheidet feiner als der Planer. Dort gelten die Ersatzfamilien aus catalog.js.
const ENGINE_SUB = { front: 'press_v', glute: 'hinge', core_side: 'core_rot', core_anti: 'core_rot', cuff: 'rear' };
/** Vollständige Zeile für die Tabelle exercises. Der Eintrag bleibt über meta.library_id erkennbar. */
export function toExercise(e, { lang = 'de', id = crypto.randomUUID(), now = new Date() } = {}) {
  const weighted = e.tracking === 'weight';
  const modes = e.mobility ? ['flexibility'] : e.power ? (weighted ? ['kraft', 'vol'] : ['vol'])
    : e.isolation || e.tracking === 'time' || (!weighted && e.difficulty < 3) ? ['hyper', 'vol'] : ['kraft', 'hyper', 'vol'];
  return {
    id, name: lang === 'en' ? e.en : e.name, body_regions: [...e.regions], movement_patterns: [e.pattern],
    muscle_groups_anatomical: [...e.anatomy], dup_modes: modes, strength_weights: null, week_assignment: null, created_at: now.toISOString(),
    meta: {
      library_id: e.id, primary: [...e.primary], secondary: [...e.secondary], load: e.load, tracking: e.tracking, needs: [...e.needs],
      unilateral: e.unilateral, difficulty: e.difficulty, fatigue: e.fatigue, sub: ENGINE_SUB[e.sub] || e.sub, ...(e.drill ? { drill: true } : {}),
    },
  };
}
