// MediaPipe Pose (Apache 2.0) wird nur auf Wunsch einmal geladen und danach lokal ausgeliefert. Bilder verlassen den Rechner nie.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const V = '1.5.0', CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${V}`;
const SHA = { 'vision_bundle.mjs': '841243fae6e875aabc14ee1578edb8ca3eb718aaa2914685dedb9ad198a5e43e', 'wasm/vision_wasm_internal.js': '67b4ad679449712b3711f2979a580f893980e05e6ccec74c89149094387ed8b4', 'wasm/vision_wasm_internal.wasm': '19a52123f13011bc106556d5c40f5deda922e01220ebb9acca9b2c7292bd0122', 'pose.task': '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a' };
export const POSE_FILES = {
  'vision_bundle.mjs': `${CDN}/vision_bundle.mjs`, 'wasm/vision_wasm_internal.js': `${CDN}/wasm/vision_wasm_internal.js`, 'wasm/vision_wasm_internal.wasm': `${CDN}/wasm/vision_wasm_internal.wasm`,
  'pose.task': 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
};
export const poseReady = dir => Object.keys(POSE_FILES).every(f => fs.existsSync(path.join(dir, 'pose', f)));
export async function installPose(dir) {
  for (const [f, url] of Object.entries(POSE_FILES)) {
    const to = path.join(dir, 'pose', f); if (fs.existsSync(to)) continue;
    const r = await fetch(url); if (!r.ok) throw new Error(`Körpererkennung: ${f} nicht erreichbar (HTTP ${r.status})`);
    const buf = Buffer.from(await r.arrayBuffer()); if (createHash('sha256').update(buf).digest('hex') !== SHA[f]) throw new Error(`Körpererkennung: Prüfsumme von ${f} stimmt nicht.`);
    fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(`${to}.tmp`, buf); fs.renameSync(`${to}.tmp`, to);
  }
}
