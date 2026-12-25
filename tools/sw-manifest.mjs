// Schreibt Dateiliste und Inhalts-Hash in sw.js. Aufruf: node tools/sw-manifest.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
export function build() {
  const files = ['index.html', 'manifest.webmanifest', ...['css', 'src', 'assets'].flatMap(walk)].filter(f => /\.(html|js|css|woff2|svg|png|webmanifest)$/.test(f)).sort();
  const h = crypto.createHash('sha256');
  for (const f of files) { let b = fs.readFileSync(path.join(root, f)); if (!/\.(woff2|png)$/.test(f)) b = Buffer.from(b.toString('utf8').replace(/\r\n/g, '\n')); h.update(f).update(b); }
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const lib = fs.existsSync(path.join(root, 'assets/library')) ? [...walk('assets/library'), ...walk('assets/figures')].filter(f => /\.(json|bin)$/.test(f)).sort() : [], hl = crypto.createHash('sha256');
  for (const f of lib) hl.update(f).update(f.endsWith('.bin') ? fs.readFileSync(path.join(root, f)) : fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n'));
  const block = `/* manifest:start */\nconst VERSION = '${h.digest('hex').slice(0, 10)}';\nconst LIBRARY = '${hl.digest('hex').slice(0, 10)}';\nconst FILES = ${JSON.stringify(files, null, 2)};\n/* manifest:end */`;
  return { sw, next: sw.replace(/\/\* manifest:start \*\/[\s\S]*?\/\* manifest:end \*\//, block), files, lib };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { sw, next, files } = build();
  if (process.argv.includes('--check')) { if (sw.replace(/\r\n/g, '\n') !== next.replace(/\r\n/g, '\n')) { console.error('sw.js ist veraltet: npm run build:sw'); process.exit(1); } } else { fs.writeFileSync(path.join(root, 'sw.js'), next); console.log(`${files.length} Dateien im Cache-Manifest`); }
}
