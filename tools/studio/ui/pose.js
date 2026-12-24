// Körper-Umriss über den gewählten Ausschnitt mit MediaPipe Pose, vollständig im Browser.
import { PoseLandmarker } from '/pose/vision_bundle.mjs';
let lm;
export async function detectBody(video, start, end, n = 14) {
  lm ??= await PoseLandmarker.createFromOptions({ wasmLoaderPath: '/pose/wasm/vision_wasm_internal.js', wasmBinaryPath: '/pose/wasm/vision_wasm_internal.wasm' }, { baseOptions: { modelAssetPath: '/pose/pose.task' }, runningMode: 'IMAGE', numPoses: 1 });
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0, hits = 0;
  for (let i = 0; i < n; i++) {
    await new Promise(r => { video.addEventListener('seeked', r, { once: true }); video.currentTime = start + (end - start) * (i + .3) / n; });
    const p = lm.detect(video).landmarks[0]; if (!p) continue; hits++;
    for (const q of p) if ((q.visibility ?? 1) > .4) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
  }
  if (hits < n / 3 || x1 <= x0) return null;
  const r = video.videoWidth / video.videoHeight, m = Math.max((x1 - x0) * r, y1 - y0) * .16; // Rand für Kopf, Hände und Hanteln
  return { x: x0 - m / r, y: y0 - m, w: x1 - x0 + 2 * m / r, h: y1 - y0 + 2 * m };
}
