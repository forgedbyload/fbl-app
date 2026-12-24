// Prüft, dass Chrome die WebM-Dateien samt Transparenz abspielt. node play.mjs <ordner> <bild.png>
import fs from 'node:fs';import { chromium } from 'playwright-core';
const [dir, to] = process.argv.slice(2), f = fs.readdirSync(dir).filter(x => x.endsWith('.webm')).slice(0, 4), u = x => `data:video/webm;base64,${fs.readFileSync(`${dir}/${x}`).toString('base64')}`;
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage({ viewport: { width: 1440, height: 720 } });
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,360px)">${['#000', '#fff'].map(c => f.map(x => `<video style="background:${c};width:360px" muted autoplay loop src="${u(x)}"></video>`).join('')).join('')}`);
await p.waitForTimeout(2600); console.log(await p.evaluate(() => [...document.querySelectorAll('video')].map(v => `${v.videoWidth} ${v.duration.toFixed(1)}s ${v.currentTime > 0}`).join(' | '))); await p.screenshot({ path: to }); await b.close();
