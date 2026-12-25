// Schreibt Dateiliste und Inhalts-Hash in sw.js und die Vorladeliste der Startansicht in index.html. Aufruf: node tools/sw-manifest.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
/** Alles, was src/app.js und die Ansicht «Heute» fest einbinden. Der Browser holt es so auf einmal statt Ebene für Ebene. */
function startModules() {
  const seen = new Set(), go = f => { if (seen.has(f)) return; seen.add(f); for (const [, p] of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/^(?:import|export)\s(?:[^'";]*?\sfrom\s)?'(\.[^']+)'/gm)) go(path.posix.join(path.posix.dirname(f), p)); };
  go('src/app.js'); go('src/ui/views/heute.js'); return [...seen].filter(f => f !== 'src/app.js');
}
const lf = s => s.replace(/\r\n/g, '\n');
export function build() {
  const page = lf(fs.readFileSync(path.join(root, 'index.html'), 'utf8')), nextPage = page.replace(/<!-- preload:start -->[\s\S]*?<!-- preload:end -->/, () => `<!-- preload:start -->\n${startModules().map(f => `  <link rel="modulepreload" href="${f}">\n`).join('')}  <!-- preload:end -->`);
  const files = ['index.html', 'manifest.webmanifest', ...['css', 'src', 'assets'].flatMap(walk)].filter(f => /\.(html|js|css|woff2|svg|png|webmanifest)$/.test(f)).sort();
  const h = crypto.createHash('sha256');
  for (const f of files) { let b = fs.readFileSync(path.join(root, f)); if (!/\.(woff2|png)$/.test(f)) b = Buffer.from(f === 'index.html' ? nextPage : lf(b.toString('utf8'))); h.update(f).update(b); }
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const lib = fs.existsSync(path.join(root, 'assets/library')) ? [...walk('assets/library'), ...walk('assets/figures')].filter(f => /\.(json|bin)$/.test(f)).sort() : [], hl = crypto.createHash('sha256');
  for (const f of lib) hl.update(f).update(f.endsWith('.bin') ? fs.readFileSync(path.join(root, f)) : fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'));
  const block = `/* manifest:start */\nconst VERSION = '${h.digest('hex').slice(0, 10)}';\nconst LIBRARY = '${hl.digest('hex').slice(0, 10)}';\nconst FILES = ${JSON.stringify(files, null, 2)};\n/* manifest:end */`;
  return { sw, next: sw.replace(/\/\* manifest:start \*\/[\s\S]*?\/\* manifest:end \*\//, block), page, nextPage, files, lib };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { sw, next, page, nextPage, files } = build();
  if (process.argv.includes('--check')) { if (lf(sw) !== lf(next) || page !== nextPage) { console.error('sw.js oder index.html ist veraltet: npm run build:sw'); process.exit(1); } } else { fs.writeFileSync(path.join(root, 'sw.js'), next); if (page !== nextPage) fs.writeFileSync(path.join(root, 'index.html'), nextPage); console.log(`${files.length} Dateien im Cache-Manifest`); }
}
