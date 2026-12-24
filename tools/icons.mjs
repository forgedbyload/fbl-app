// Erzeugt die PNG-Icons aus den SVG-Vorlagen: node tools/icons.mjs
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
const dir = new URL('../assets/icons/', import.meta.url), at = f => new URL(f, dir), out = f => at(f).pathname.replace(/^\/(\w:)/, '$1');
const svg = readFileSync(at('icon.svg'), 'utf8'), mono = readFileSync(at('monochrome.svg'));
// Maskierbar: Motiv auf 78 % verkleinert, damit es in der sicheren Zone (80 % Kreis) liegt.
const maskable = svg.replace('<g fill', '<g transform="translate(56 56) scale(.78)"><g fill').replace('</svg>', '</g></svg>');
for (const [src, size, name] of [[svg, 192, 'icon-192.png'], [svg, 512, 'icon-512.png'], [maskable, 512, 'maskable-512.png'], [svg, 180, 'apple-touch-180.png'], [mono, 512, 'monochrome-512.png']]) {
  await sharp(Buffer.from(src), { density: 144 }).resize(size, size).png({ compressionLevel: 9, palette: true }).toFile(decodeURIComponent(out(name)));
}
