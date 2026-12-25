// Übersetzt die Übungsdateien (moves/*.mjs) nach assets/figures/moves.json.
// node tools/figures/build.mjs                      alles bauen und schreiben
// node tools/figures/build.mjs --check              nur prüfen, ob die Datei aktuell ist
// node tools/figures/build.mjs --only a,b           nur melden: Datei, Familie, Zeile oder ID (Anfang genügt mit *), schreibt nichts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expand } from '../../src/core/library.js';
import { make } from './lib.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), OUT = path.join(root, 'assets/figures/moves.json');
export const entries = expand(JSON.parse(fs.readFileSync(path.join(root, 'assets/library/index.json'), 'utf8')));
/** Zeile → [Funktion, Datei]. Eine Zeile darf nur in einer Datei stehen. */
export async function loadMoves(only) {
  const m = new Map(), dir = path.join(here, 'moves');
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs')).sort()) { if (only && !only.has(f.slice(0, -4))) continue; let d; try { d = (await import(pathToFileURL(path.join(dir, f)))).default; } catch (e) { console.error(`${f}: ${e.message}`); if (!only) continue; throw e; } for (const [k, fn] of Object.entries(d)) { if (m.has(k)) throw new Error(`${k} steht in ${m.get(k)[1]} und ${f}`); m.set(k, [fn, f.slice(0, -4)]); } }
  return m;
}
/** Einträge zu Suchbegriffen: Dateiname, Familie, Zeile, ID; * am Ende steht für beliebig. */
export function pick(list, moves, words) { const hit = (w, v) => (w.endsWith('*') ? v?.startsWith(w.slice(0, -1)) : v === w); return list.filter(e => words.some(w => [moves.get(e.row)?.[1], e.family, e.row, e.id].some(v => hit(w, v)))); }
export const build = (e, moves) => make(moves.get(e.row)[0](e.equip, e), e);
/** Baut die Einträge auf mehreren Kernen; Reihenfolge und Ergebnis bleiben gleich. */
const job = (e, moves) => { try { const r = build(e, moves); return { problems: r.problems, pack: r.pack }; } catch (x) { return { error: x.stack.split('\n').slice(0, 3).join(' ') }; } };
async function buildAll(list, moves) {
  const n = Math.min(4, Math.max(1, os.availableParallelism() - 2), Math.ceil(list.length / 40)); if (n < 2) return list.map(e => job(e, moves));
  const parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { figures: list.filter((_, k) => k % n === i).map(e => e.id) } }); w.once('message', ok); w.once('error', no); w.once('exit', c => no(new Error(`Bau abgebrochen (${c})`))); })));
  return list.map((_, k) => parts[k % n][Math.floor(k / n)]);
}
if (!isMainThread && workerData?.figures) { const moves = await loadMoves(), by = new Map(entries.map(e => [e.id, e])); parentPort.postMessage(workerData.figures.map(id => job(by.get(id), moves))); }
else if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), oi = args.indexOf('--only'), words = oi >= 0 ? args[oi + 1].split(',') : null, moves = await loadMoves(); let list = entries; if (words) list = pick(entries, moves, words);
  const missing = list.filter(e => !moves.has(e.row)), shapes = [], idx = new Map(), out = {}; let bad = 0;
  list = list.filter(e => moves.has(e.row)); const done = await buildAll(list, moves);
  for (const [i, e] of list.entries()) {
    const r = done[i]; if (r.error) { console.log(`✗ ${e.id}: ${r.error}`); bad++; continue; }
    if (r.problems.length) { bad++; console.log(`✗ ${e.id}\n   ${r.problems.join('\n   ')}`); }
    r.pack.p = r.pack.p.map(s => { const k = JSON.stringify(s); if (!idx.has(k)) { idx.set(k, shapes.length); shapes.push(s); } return idx.get(k); }); out[e.id] = r.pack;
  }
  console.log(`${Object.keys(out).length} Übungen gebaut, ${bad} mit Meldungen, ${missing.length} ohne Bewegung`); if (missing.length && missing.length < 60) console.log('Fehlt: ' + missing.map(e => e.id).join(' '));
  if (!words) { const s = JSON.stringify({ shapes, moves: out }); if (args.includes('--check')) { if (fs.readFileSync(OUT, 'utf8') !== s) { console.error('moves.json ist veraltet: npm run build:figures'); process.exit(1); } } else { fs.writeFileSync(OUT, s); console.log((s.length / 1024).toFixed(0), 'KB'); } }
}
