// Mehrere Screenshots nebeneinander: node tools/sheet.mjs <Ausgabe.png> <Höhe> <Bild…>
import sharp from 'sharp';
const [out, h, ...f] = process.argv.slice(2), H = +h, gap = 20;
const im = await Promise.all(f.map(x => sharp(x).resize({ height: H }).toBuffer({ resolveWithObject: true })));
let x = gap; const parts = im.map(i => { const c = { input: i.data, left: x, top: gap }; x += i.info.width + gap; return c; });
await sharp({ create: { width: x, height: H + 2 * gap, channels: 3, background: '#808080' } }).composite(parts).png({ palette: true }).toFile(out);
