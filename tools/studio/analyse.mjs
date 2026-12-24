// Bewegungsanalyse ohne KI: Wiederholungen, saubere Schleife und Bildausschnitt aus Graustufenbildern.
// Reine Funktionen. frames: Uint8Array je Bild (w × h), fps: Abtastrate der Analyse.

/** Bildpunkte, an denen sich überhaupt etwas bewegt. Statischer Hintergrund verwässert sonst jedes Mass. */
export function activePixels(frames, share = 0.18) {
  const n = frames[0].length, step = Math.max(1, Math.floor(frames.length / 150)), sum = new Float64Array(n), sq = new Float64Array(n); let c = 0;
  for (let i = 0; i < frames.length; i += step) { const f = frames[i]; c++; for (let p = 0; p < n; p++) { sum[p] += f[p]; sq[p] += f[p] * f[p]; } }
  const sd = Float64Array.from(sum, (s, p) => Math.sqrt(Math.max(0, sq[p] / c - (s / c) ** 2)));
  const cut = [...sd].sort((a, b) => b - a)[Math.floor(n * share)];
  const idx = []; for (let p = 0; p < n; p++) if (sd[p] >= cut && sd[p] > 2) idx.push(p);
  return { idx, sd };
}
/** diff[l][i] = mittlerer Unterschied zwischen Bild i und i + l. */
export function lagMatrix(frames, idx, maxLag) {
  const N = frames.length, out = [new Float32Array(N)], pts = idx.length > 1200 ? idx.filter((_, i) => i % Math.ceil(idx.length / 1200) === 0) : idx;
  const f = frames.map(x => Uint8Array.from(pts, p => x[p]));
  for (let l = 1; l <= maxLag; l++) {
    const row = new Float32Array(Math.max(0, N - l));
    for (let i = 0; i + l < N; i++) { const a = f[i], b = f[i + l]; let s = 0; for (let p = 0; p < a.length; p++) s += Math.abs(a[p] - b[p]); row[i] = s / (a.length || 1); }
    out.push(row);
  }
  return out;
}
const avg = (a, from, to) => { let s = 0, c = 0; for (let i = Math.max(0, from); i < Math.min(a.length, to); i++) { s += a[i]; c++; } return c ? s / c : NaN; };

/** Harte Schnitte: Sprung im Bild, der deutlich über der üblichen Bewegung liegt. */
export function cuts(frames) {
  const d = []; for (let i = 1; i < frames.length; i++) { let s = 0; const a = frames[i - 1], b = frames[i]; for (let p = 0; p < a.length; p += 3) s += Math.abs(a[p] - b[p]); d.push(s / (a.length / 3)); }
  const med = [...d].sort((a, b) => a - b)[d.length >> 1] || 0;
  return d.flatMap((v, i) => (v > 18 && v > med * 6 ? [i + 1] : []));
}

/** Periode innerhalb eines Fensters: erstes tiefes Minimum der Unterschiedskurve über den Zeitversatz. */
function period(D, from, to, fps, minP, maxP) {
  const hi = Math.min(Math.round(maxP * fps), Math.floor((to - from) * 0.62), D.length - 1), lo = Math.max(2, Math.round(minP * fps));
  if (hi - lo < 3) return null;
  const c = []; for (let l = 0; l <= hi; l++) c[l] = l ? avg(D[l], from, to - l) : 0;
  const top = [...c.slice(1)].sort((a, b) => b - a)[Math.floor(hi * 0.15)]; if (!(top > 2.5)) return null;
  let cand = [];
  for (let l = lo; l < hi; l++) {
    if (!(c[l] <= c[l - 1] && c[l] <= c[l + 1])) continue;
    const left = Math.max(...c.slice(1, l)), right = Math.max(...c.slice(l + 1, Math.min(hi, 2 * l) + 1));
    cand.push({ l, depth: (Math.min(left, Math.max(right, left * 0.8)) - c[l]) / top });
  }
  if (!cand.length) return null;
  const best = Math.max(...cand.map(x => x.depth)); if (best < 0.12) return null;
  const x = cand.find(k => k.depth >= best * 0.7), y0 = c[x.l - 1], y1 = c[x.l], y2 = c[x.l + 1], den = y0 - 2 * y1 + y2;
  return { lag: x.l + (den ? 0.5 * (y0 - y2) / den : 0), depth: x.depth, energy: top };
}

/**
 * Vorschlag für eine Schleife von min bis max Sekunden.
 * Rückgabe: {start, end, period, reps, confidence 0–1, seam (Naht im Verhältnis zur Bewegung, kleiner = besser), method, notes}
 */
export function suggest(frames, fps, { min = 3, max = 5, minPeriod = 0.7, maxPeriod = 8 } = {}) {
  const N = frames.length, dur = N / fps, notes = [];
  if (N < 4) return { start: 0, end: dur, period: null, reps: 0, confidence: 0, seam: 1, method: 'ganz', notes: ['Zu kurz für eine Analyse.'] };
  const { idx } = activePixels(frames);
  if (idx.length < 8) return { start: 0, end: Math.min(dur, max), period: null, reps: 0, confidence: 0, seam: 0, method: 'standbild', notes: ['Keine Bewegung erkannt.'] };
  const D = lagMatrix(frames, idx, Math.min(N - 1, Math.round((maxPeriod + 0.5) * fps))), C = [0, ...cuts(frames), N];
  if (C.length > 2) notes.push(`${C.length - 2} Schnitt${C.length > 3 ? 'e' : ''} im Video, der Vorschlag liegt zwischen ihnen.`);
  let best = null;
  for (let k = 0; k + 1 < C.length; k++) {
    const a = C[k], b = C[k + 1];
    for (const sec of [8, 14, 24]) { const w = Math.min(b - a, Math.round(sec * fps)), hop = Math.max(1, Math.round(w / 4));
      for (let s = a; s + w <= b; s += hop) { const p = period(D, s, s + w, fps, minPeriod, maxPeriod); if (p) { p.from = s; p.to = s + w; p.score = p.depth * Math.min(1, p.energy / 12) * (1 - 0.02 * (24 - sec) / 10); if (!best || p.score > best.score) best = p; } if (w === b - a) break; } }
  }
  const speed = i => avg(D[1], i - 1, i + 2);
  const search = (from, to, l0, l1, target) => {
    let r = null; const win = Math.max(1, Math.round(0.2 * fps)); let vmax = 1; for (let i = from; i < to - 1; i++) vmax = Math.max(vmax, speed(i));
    for (let l = Math.max(2, l0); l <= Math.min(l1, D.length - 1); l++) for (let i = from; i + l < to; i++) {
      const m = avg(D[l], i, Math.min(i + win, to - l)); let ex = 0; for (let j = 2; j < l; j += 2) ex = Math.max(ex, D[j][i] || 0);
      if (ex < 2) continue; const seam = m / ex, cost = seam + 0.12 * speed(i) / vmax + (target ? 0.5 * Math.abs(l - target) / target : 0) - 0.05 * Math.min(1, ex / 25);
      if (!r || cost < r.cost) r = { i, l, seam, cost };
    }
    return r;
  };
  if (best) {
    const P = best.lag / fps; let reps = Math.max(1, Math.round(((min + max) / 2) / P));
    while (reps > 1 && reps * P > max) reps--; if (reps * P < min && (reps + 1) * P <= max * 1.1) reps++;
    const L = reps * best.lag, r = search(best.from, best.to, Math.round(L * 0.9), Math.round(L * 1.1), L);
    if (r) { if (P > max) notes.push(`Eine Wiederholung dauert ${P.toFixed(1)} s und ist damit länger als ${max} s.`);
      return { start: r.i / fps, end: (r.i + r.l) / fps, period: P, reps, confidence: Math.max(0, Math.min(1, best.depth * 1.3 * (1 - Math.min(1, r.seam)))), seam: r.seam, method: 'wiederholung', notes }; }
  }
  // Kurzer Clip, der bereits eine Schleife ist (typisch für GIFs)
  let ex = 0; for (let j = 1; j < D.length; j++) ex = Math.max(ex, D[j][0] || 0);
  const close = ex && N <= D.length ? D[N - 1][0] / ex : 1;
  if (dur <= maxPeriod && C.length === 2 && close < 0.35) return { start: 0, end: dur, period: dur, reps: 1, confidence: 0.6 * (1 - close), seam: close, method: 'schleife', notes };
  let pick = null; for (let k = 0; k + 1 < C.length; k++) { const r = search(C[k], C[k + 1], Math.round(min * fps), Math.round(max * fps), 0); if (r && (!pick || r.cost < pick.cost)) pick = r; }
  notes.push('Keine regelmässige Wiederholung erkannt. Bitte den Ausschnitt von Hand prüfen.');
  return pick ? { start: pick.i / fps, end: (pick.i + pick.l) / fps, period: null, reps: 1, confidence: 0.25 * (1 - Math.min(1, pick.seam)), seam: pick.seam, method: 'beste-naht', notes }
    : { start: 0, end: Math.min(dur, max), period: null, reps: 0, confidence: 0, seam: 1, method: 'ganz', notes };
}

/** Bildausschnitt aus der Bewegung: relative Werte {x, y, w, h}. Statische Körperteile deckt der Rand grob ab, genauer ist die Körpererkennung. */
export function motionBox(frames, w, h, margin = 0.22) {
  const { sd } = activePixels(frames), top = [...sd].sort((a, b) => b - a)[Math.floor(sd.length * 0.02)] || 0;
  if (top < 4) return { x: 0, y: 0, w: 1, h: 1 };
  const X = new Float64Array(w), Y = new Float64Array(h); let t = 0;
  for (let p = 0; p < sd.length; p++) if (sd[p] > top * 0.35) { X[p % w] += sd[p]; Y[(p / w) | 0] += sd[p]; t += sd[p]; }
  const edge = (A, q) => { let s = 0; for (let i = 0; i < A.length; i++) { s += A[i]; if (s >= t * q) return i; } return A.length - 1; };
  const x0 = edge(X, 0.01), x1 = edge(X, 0.99) + 1, y0 = edge(Y, 0.01), y1 = edge(Y, 0.99) + 1, m = Math.max(x1 - x0, y1 - y0) * margin;
  return clampBox({ x: (x0 - m) / w, y: (y0 - m) / h, w: (x1 - x0 + 2 * m) / w, h: (y1 - y0 + 2.4 * m) / h }); // unten etwas mehr, weil stehende Füsse sich nicht bewegen
}
export function clampBox(b) { const x = Math.max(0, b.x), y = Math.max(0, b.y); return { x, y, w: Math.min(1, b.x + b.w) - x, h: Math.min(1, b.y + b.h) - y }; }
/** Kasten auf Seitenverhältnis (Breite/Höhe in Pixeln) erweitern; passt das nicht ins Bild, wird es möglichst gross eingepasst. */
export function fitAspect(b, W, H, ratio = 1) {
  let w = b.w * W, h = b.h * H; if (w / h < ratio) w = h * ratio; else h = w / ratio;
  const k = Math.min(1, W / w, H / h); w *= k; h *= k;
  const x = Math.min(W - w, Math.max(0, (b.x + b.w / 2) * W - w / 2)), y = Math.min(H - h, Math.max(0, (b.y + b.h / 2) * H - h / 2));
  return { x: x / W, y: y / H, w: w / W, h: h / H };
}

/** Erstes Seitenverhältnis, das den Kasten ohne Verlust fasst, sonst das ganze Bild. */
export function bestAspect(b, W, H) {
  for (const [k, q] of [['1:1', 1], ['3:4', 0.75], ['4:3', 4 / 3]]) { const f = fitAspect(b, W, H, q); if (f.w >= b.w * 0.97 && f.h >= b.h * 0.97) return { aspect: k, crop: f }; }
  return { aspect: 'voll', crop: { x: 0, y: 0, w: 1, h: 1 } };
}

/** Wahrnehmungs-Hash (dHash, 64 Bit) aus einem 9×8-Graubild. */
export function dhash(px) { let s = ''; for (let y = 0; y < 8; y++) { let b = 0; for (let x = 0; x < 8; x++) b = b * 2 + (px[y * 9 + x] > px[y * 9 + x + 1] ? 1 : 0); s += b.toString(16).padStart(2, '0'); } return s; }
export function hamming(a, b) { let n = 0; for (let i = 0; i < a.length; i += 2) { let x = parseInt(a.slice(i, i + 2), 16) ^ parseInt(b.slice(i, i + 2), 16); while (x) { n += x & 1; x >>= 1; } } return n; }
/** Ähnlichkeit zweier Hash-Listen (gleichmässig über die Dauer verteilt), unabhängig vom Startpunkt der Schleife. 0 = gleich, 64 = verschieden. */
export function hashDistance(a, b) { if (!a?.length || !b?.length) return 64; const n = Math.min(a.length, b.length); let best = 64; for (let k = 0; k < n; k++) { let s = 0; for (let i = 0; i < n; i++) s += hamming(a[i], b[(i + k) % n]); best = Math.min(best, s / n); } return best; }
