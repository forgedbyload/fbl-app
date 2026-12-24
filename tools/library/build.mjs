// Erzeugt assets/library aus den kuratierten Bewegungen. Aufruf: node tools/library/build.mjs [--check]
//
// Familie: { id, de, r Region, pat Muster, p Hauptmuskeln, s Nebenmuskeln, an Anatomie, sub Ersatzfamilie, d Schwierigkeit 1–3,
//   f Ermüdung, need Voraussetzung, uni, iso Isolation, time Haltezeit, pow explosiv, mob Mobilität, i Anleitung }
// Zeile: Deutsch | Englisch | Geräte | Zusätze | Aliase | Hinweis
//   Geräte:  Kürzel aus EQUIP (src/core/library.js); * verbreitet, ! Gerät nicht im Namen nennen, +bench Voraussetzung nur für dieses Gerät
//   Zusätze: dN Schwierigkeit, f.N Ermüdung, uni/-uni, iso, time, bwt (nur Wiederholungen), assisted, +x/-x Voraussetzung,
//            p: s: an: pat: regions: überschreiben den Wert der Familie
// ids.json hält alle je vergebenen IDs fest. Verschwindet eine, bricht der Bau ab, bis sie unter renamed auf die neue ID zeigt.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { EQUIP, LIBRARY_NEEDS, normalize, expand, nameMap } from '../../src/core/library.js';
import { GROUPS, MUSCLES, PATTERNS, REGIONS } from '../../src/engine/taxonomy.js';
import oben from './oberkoerper.mjs';
import unten from './unterkoerper.mjs';
import rumpf from './rumpf.mjs';
import { ERSATZ, ZUSATZ } from './anleitungen.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../../assets/library'), idFile = path.join(here, 'ids.json');
const SOURCE = 'fbl-app, eigene Zusammenstellung und eigene Texte (tools/library)', LICENSE = 'Projekteigen, keine Fremdinhalte';
const HINWEIS = { ba: 'Prüfe das Band vor dem Training auf Risse.', sm: 'Stelle die Sicherheitsstopps ein, bevor du beginnst.', tr: 'Prüfe vor dem Satz die Befestigung mit deinem Gewicht.', ri: 'Prüfe vor dem Satz die Befestigung mit deinem Gewicht.' };
const DRILL = new Set(['cuff', 'scap', 'tib', 'mob_spine', 'mob_hip', 'mob_leg', 'mob_shoulder']);
const list = s => (s || '').split(/[ ,]+/).filter(Boolean);
const uniq = a => [...new Set(a)];
export const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function parseFlags(text, where, err) {
  const o = { plus: [], minus: [] };
  for (const t of list(text.replace(/(\b(?:p|s|an|pat|regions):)(\S*)/g, (_, k, v) => k + v.replace(/,/g, '~')))) {
    let m;
    if ((m = /^(p|s|an|pat|regions):(.*)$/.exec(t))) o[m[1]] = m[2].split('~').filter(Boolean);
    else if ((m = /^d([123])$/.exec(t))) o.d = +m[1];
    else if ((m = /^f(1|\.\d+)$/.exec(t))) o.f = +m[1];
    else if (t === '-uni') o.uni = 0;
    else if (['uni', 'iso', 'time', 'bwt', 'assisted'].includes(t)) o[t] = 1;
    else if (t === 'reps') o.time = 0;
    else if (/^[+-][a-z_]+$/.test(t)) (t[0] === '+' ? o.plus : o.minus).push(t.slice(1));
    else err(`${where}: unbekannter Zusatz ${t}`);
  }
  return o;
}

export function buildLibrary() {
  const errors = [], err = m => errors.push(m);
  const rows = [], entries = [], aliases = new Map(), chunks = {}, usedText = new Set();
  const addAlias = (a, id, row) => {
    const k = normalize(a), old = aliases.get(k);
    if (old && old[0] !== id) err(`Alias «${a}» zeigt auf ${old[0]} und ${id}`); else aliases.set(k, [id, row]);
  };
  for (const [fam, text] of [...oben, ...unten, ...rumpf]) {
    for (const line of text.trim().split('\n').filter(Boolean)) {
      const parts = line.split('|').map(s => s.trim()), [de, en, devs, extra = '', al = '', note = ''] = parts, where = `${fam.id}/${en}`;
      if (parts.length < 4 || parts.length > 6) err(`${where}: ${parts.length} Spalten`);
      const x = parseFlags(extra, where, err), key = slug(en), r = rows.length;
      const regions = x.regions || list(fam.regions || fam.r), primary = x.p || list(fam.p), secondary = (x.s || list(fam.s)).filter(g => !primary.includes(g));
      const anatomy = fam.noan ? [] : uniq(x.an || list(fam.an)), pattern = x.pat?.[0] || fam.pat;
      const uni = x.uni ?? fam.uni, time = x.time ?? fam.time, iso = x.iso ?? fam.iso, aliasList = al.split(';').map(s => s.trim()).filter(Boolean);
      const flags = `${uni ? 'u' : ''}${iso ? 'i' : ''}${fam.mob ? 'm' : ''}${DRILL.has(fam.sub) ? 'd' : ''}${fam.pow ? 'p' : ''}`;
      if (rows.some(o => o[0] === key)) err(`Zeile doppelt: ${key}`);
      rows.push([key, fam.id, pattern, regions, primary, secondary, anatomy, fam.sub, flags, x.d || fam.d, aliasList]);
      const c = chunks[regions[0]] ||= { source: SOURCE, license: LICENSE, equipment: {}, families: {}, rows: {} };
      c.families[fam.id] = fam.i;
      for (const k of [ERSATZ, ZUSATZ]) if (k[en]) usedText.add(en);
      if (ERSATZ[en]) c.rows[key] = { i: ERSATZ[en].split('|') };
      else if (note || ZUSATZ[en]) c.rows[key] = { n: note || ZUSATZ[en] };
      const devices = devs.split(/\s+/).map(t => { const m = /^([a-z][a-z0-9])([*!]*)((?:\+[a-z_]+)*)$/.exec(t); if (!m || !EQUIP[m[1]]) err(`${where}: Gerät ${t}`); return m && { k: m[1], common: m[2].includes('*'), plain: m[2].includes('!'), plus: m[3].split('+').filter(Boolean) }; }).filter(Boolean);
      const both = devices.some(d => d.k === 'db') && devices.some(d => d.k === 'd1'), loaded = devices.some(d => !['bw', 'ba'].includes(d.k));
      const mine = [];
      for (const d of devices) {
        const [gde, gen, , gneeds, weigh] = EQUIP[d.k], silent = d.plain || d.k === 'bw';
        if (HINWEIS[d.k]) c.equipment[d.k] = HINWEIS[d.k];
        // «eine Kurzhantel» nur, wenn es dieselbe Übung auch mit zweien gibt
        const [sde, sen] = both && d.k === 'd1' ? ['eine Kurzhantel', 'Single-Dumbbell'] : [gde, gen];
        const name = silent ? de : `${de} (${sde})`, enName = silent ? en : `${sen} ${en}`;
        // Maschinen bringen Bank und Polster selbst mit
        const needs = uniq([...(x.plus.includes('sled') ? [] : gneeds), ...(d.k === 'ma' ? x.plus.filter(n => n === 'sled') : [...list(fam.need), ...x.plus, ...d.plus])]).filter(n => !x.minus.includes(n));
        const tracking = x.assisted ? 'assisted' : x.bwt ? 'bodyweight' : time ? 'time' : weigh ? 'weight' : 'bodyweight';
        const f = (x.f || fam.f) * (['ma', 'sm'].includes(d.k) && !x.assisted ? 0.9 : 1) * (loaded && ['bw', 'ba'].includes(d.k) && tracking === 'bodyweight' ? 0.75 : 1)
          * (['d1', 'kb'].includes(d.k) && devices.some(o => o.k === 'bb') ? 0.85 : 1); // einzelnes Gewicht ist leichter als die Langhantel
        const e = [slug(enName), r, d.k, d.common ? 1 : 0, name, enName, needs, Math.max(0.1, Math.round(f * 20) / 20), tracking];
        entries.push(e); mine.push(e);
      }
      const main = mine.find(e => e[3]) || mine[0];
      for (const a of aliasList) {
        const n = ` ${normalize(a)} `, want = / double dumbbell /.test(n) ? ['db'] : / (dumbbell|kurzhantel) /.test(n) || n.startsWith(' kurzhantel') ? ['db', 'd1'] : / kettlebell /.test(n) ? ['kb', 'k2'] : / (barbell|langhantel) /.test(n) ? ['bb'] : / band /.test(n) ? ['ba'] : / (cable|kabel) /.test(n) ? ['ca'] : / (machine|maschine) /.test(n) ? ['ma', 'sm'] : / (trap|hex) bar /.test(n) ? ['tb'] : / trx /.test(n) ? ['tr'] : null;
        addAlias(a, (mine.find(e => want?.includes(e[2]) && e[3]) || mine.find(e => want?.includes(e[2])) || main)[0], r);
      }
      // Zeilenname ohne Gerät führt zur verbreitetsten Variante
      for (const n of [de, en]) if (!mine.some(e => normalize(e[4]) === normalize(n) || normalize(e[5]) === normalize(n))) addAlias(n, main[0], r);
    }
  }
  for (const k of [...Object.keys(ERSATZ), ...Object.keys(ZUSATZ)]) if (!usedText.has(k)) err(`Anleitung ohne Übung: ${k}`);

  // ── Prüfungen ──
  const ids = new Set(), names = new Map(), byRow = i => rows[i];
  for (const [id, r, k, , de, en, needs, fat, tracking] of entries) {
    if (ids.has(id)) err(`ID doppelt: ${id}`); ids.add(id);
    for (const n of uniq([normalize(de), normalize(en)])) { if (names.has(n)) err(`Name doppelt: ${n} (${id}, ${names.get(n)})`); names.set(n, id); }
    if (/ß/.test(de)) err(`${id}: ß im Namen`);
    for (const n of needs) if (!LIBRARY_NEEDS[n]) err(`${id}: Voraussetzung ${n}`);
    if (!(fat >= 0.1 && fat <= 1)) err(`${id}: Ermüdung ${fat}`);
    const [, , pat, regions, p, s, an, sub, flags] = byRow(r);
    if (k === 'bw' && tracking === 'weight') err(`${id}: Körpergewicht mit Gewicht`);
    if (flags.includes('i') && p.length + s.length > 4) err(`${id}: Isolation mit ${p.length + s.length} Gruppen`);
    if (flags.includes('m') !== (pat === 'mobility') || flags.includes('m') !== regions.includes('mobility')) err(`${id}: Mobilität widersprüchlich`);
    if (!sub) err(`${id}: Ersatzfamilie fehlt`);
    // jede Hauptgruppe muss durch einen anatomischen Muskel gedeckt sein, wenn die Zeile eigene Anatomie nennt
    if (!p.length && !an.length && sub !== 'tib') err(`${id}: ohne Muskelangabe`);
  }
  for (const [key, , pat, regions, p, s, an, , , d] of rows) {
    if (!PATTERNS[pat]) err(`${key}: Muster ${pat}`);
    for (const g of [...p, ...s]) if (!GROUPS[g]) err(`${key}: Gruppe ${g}`);
    for (const g of regions) if (!REGIONS[g]) err(`${key}: Region ${g}`);
    for (const m of an) if (!MUSCLES[m]) err(`${key}: Muskel ${m}`);
    if (!(d >= 1 && d <= 3)) err(`${key}: Schwierigkeit ${d}`);
  }
  for (const [a, [id]] of aliases) if (names.has(a) && names.get(a) !== id) err(`Alias «${a}» (${id}) ist der Name von ${names.get(a)}`);
  for (const [r, c] of Object.entries(chunks)) if (/ß/.test(JSON.stringify(c))) err(`Details ${r}: ß`);

  const saved = fs.existsSync(idFile) ? JSON.parse(fs.readFileSync(idFile, 'utf8')) : { ids: [], renamed: {} };
  for (const id of saved.ids) if (!ids.has(id) && !ids.has(saved.renamed[id])) err(`ID ${id} ist verschwunden: in ids.json unter renamed eintragen`);

  // Anatomie um Muskeln ergänzen, die nur als Gruppe einer Variante vorkommen
  const HAUPT = { chest: 'pectoralis_major', back: 'latissimus_dorsi', front_delts: 'deltoid_anterior', side_delts: 'deltoid_lateral', rear_delts: 'deltoid_posterior', biceps: 'biceps', triceps: 'triceps', quads: 'quadriceps', hamstrings: 'hamstrings', glutes: 'gluteus_maximus', calves: 'calves', core: 'transversus_abdominis' };
  for (const row of rows) for (const g of row[4]) if (!row[6].some(m => MUSCLES[m]?.[1] === g)) row[6].push(HAUPT[g]);

  const raw = { rows, entries, aliases: [...aliases].filter(([a]) => !names.has(a)).map(([a, [id]]) => [a, id]) };
  const version = crypto.createHash('sha256').update(JSON.stringify([raw, chunks])).digest('hex').slice(0, 10);
  const files = { 'index.json': { version, ...raw } };
  for (const [r, c] of Object.entries(chunks)) files[`details-${r}.json`] = c;
  return { errors, files, raw, entries: errors.length ? [] : expand(raw), names: nameMap(raw, errors.length ? [] : expand(raw)), ids: { ids: uniq([...saved.ids, ...ids]).sort(), renamed: saved.renamed }, chunks };
}
const text = o => `${JSON.stringify(o)}\n`;
/** Dateien, deren Inhalt nicht zum Generator passt. */
export function outdated(b = buildLibrary()) {
  return Object.entries(b.files).filter(([f, o]) => { const p = path.join(out, f); return !fs.existsSync(p) || fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n') !== text(o); }).map(([f]) => f);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const b = buildLibrary();
  if (b.errors.length) { console.error(b.errors.join('\n')); process.exit(1); }
  if (process.argv.includes('--check')) { const o = outdated(b); if (o.length) { console.error(`Veraltet: ${o.join(', ')}`); process.exit(1); } } else {
    fs.mkdirSync(out, { recursive: true });
    for (const [f, o] of Object.entries(b.files)) fs.writeFileSync(path.join(out, f), text(o));
    fs.writeFileSync(idFile, `${JSON.stringify(b.ids, null, 1)}\n`);
  }
  console.log(`${b.entries.length} Übungen, ${b.raw.rows.length} Bewegungen, ${new Set(b.entries.map(e => e.family)).size} Familien, ${b.raw.aliases.length} Aliase`);
}
