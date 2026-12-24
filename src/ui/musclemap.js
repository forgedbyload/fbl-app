// Körperkarte als Punktmatrix: Jeder Punkt hat eine Schwelle (seinen Rang im Muskel) und leuchtet, sobald der Stand seiner Zone sie erreicht.
// Dadurch wächst die Dichte stufenlos, und ein gleichmässig trainierter Muskel zeigt gleichmässig verteilte Punkte.
import { GROUPS } from '../engine/taxonomy.js';
import { zonesOf } from '../engine/zones.js';
import { clamp, fmt } from '../engine/util.js';
import { DOTS } from './bodydots.js';
import { html, render } from './dom.js';
import { BACK, BODY, FRONT } from './musclepaths.js';

const DX = [-14, 144], VIEW = [11, 3, 308, 400], R = 1.02, FADE = .04;
const s = (v, at, soft) => 1 / (1 + Math.exp((at - v) / soft)); // weiche Stufe: 0 unterhalb, 1 oberhalb von `at`
/** Lage eines Punktes in den Zonen seines Muskels, Summe 1. Die Grenzen sind weich, damit im Muskel keine Kanten entstehen. */
const BLEND = {
  chest: (x, y) => { const v = y - (x - 116) * .12, u = 1 - s(v, 86.5, 1.5), l = s(v, 99, 1.5); return { upper: u, mid: (1 - u) * (1 - l), lower: (1 - u) * l }; },
  back: (x, y) => { const t = 1 - s(y, 73, 2), o = s(x, y > 118 ? 113 : 117, 1.6), l = s(y, 121, 3); return { traps: t, lats: (1 - t) * o, mid: (1 - t) * (1 - o) * (1 - l), low: (1 - t) * (1 - o) * l }; },
  biceps: (x, y) => { const b = s(y, 134, 1.6); return { bi: 1 - b, brach: b }; },
  triceps: (x, y) => { const o = s(x, 146.5 + (y - 108) * .2, 1); return { long: 1 - o, short: o }; },
  quads: (x, y) => { const m = 1 - s(Math.abs(x - 126 + (y - 185) * .16), 6, .9); return { rf: m, vasti: 1 - m }; },
  hamstrings: x => { const o = s(x, 120, 1.2); return { inner: 1 - o, outer: o }; },
  glutes: (x, y) => { const m = 1 - s(y - (x - 118) * .5, 180, 1.8); return { med: m, max: 1 - m }; },
  calves: (x, y) => { const l = s(y, 319, 2); return { gastro: 1 - l, soleus: l }; },
  core: x => { const o = s(x, 117, 1); return { rectus: 1 - o, obliques: o }; },
};
const read = c => { const v = c.split(' ').map(Number), out = []; for (let i = 0; i < v.length; i += 2) out.push([v[i] / 10, v[i + 1] / 10]); return out; };
let field;
/** Punkte beider Figuren mit Zonenanteilen; wird einmal aufbereitet. */
export function dotField() {
  return field ||= DOTS.map(({ groups, rest }) => ({
    rest: read(rest),
    muscles: Object.entries(groups).map(([g, c]) => { const zones = zonesOf(g); return { g, pts: read(c).map(([x, y]) => { const b = BLEND[g]?.(x, y); return { x, y, w: b ? zones.map(z => b[z]) : [1] }; }) }; }),
  }));
}
/** Grösse 0…1 eines Punktes mit Rang i von n bei Dichte d. Nahe der Schwelle wächst er, statt aufzuspringen. */
export const lit = (d, i, n) => clamp((d * (1 + FADE) - i / n) / FADE, 0, 1);
export const fillShare = (total, target) => clamp(target[0] ? total / target[0] : total > 0 ? 1 : 0, 0, 1);

const SKIN = BODY.replace('M100 46L109 46', 'M109 46').replace(/Z$/, ''); // Umriss ohne Mittellinie
const both = d => html`<path d="${d}"/><path d="${d}" transform="matrix(-1 0 0 1 200 0)"/>`;
/** Umrisse als SVG; sie tragen auch Bedienung und Beschriftung. label(gruppe) → Text für Screenreader */
export const mapSvg = (label, selected) => html`<svg viewBox="${VIEW.join(' ')}" role="group" aria-label="Körper von vorne und hinten">${[FRONT, BACK].map((parts, i) => html`<g transform="translate(${DX[i]} 0)">
    <g class="skin"><ellipse cx="100" cy="27" rx="14.5" ry="18.5"/>${both(SKIN)}</g>
    ${Object.entries(parts).map(([g, d]) => html`<g class="muscle${g === selected ? ' on' : ''}" data-act="muscle" data-key="${g}" role="button" tabindex="0" aria-pressed="${String(g === selected)}" aria-label="${label(g)}">${both(d)}</g>`)}</g>`)}</svg>`;

const rgb = c => { const h = c.trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), css = c => `rgb(${c.map(Math.round).join(' ')})`;

/**
 * Zeichnet die Punkte. update({have, then, gap, selected}): Anteile am Wochenziel je Gruppe und Zone (0…1); `then` ist der vorausberechnete Stand.
 * memory behält den gezeigten Stand über ein Neuzeichnen der Ansicht hinweg. Rückgabe: {update, stop}
 */
export function dotMap(el, { label, memory = {} }) {
  render(el, html`<canvas aria-hidden="true"></canvas><div class="lines"></div>`);
  const [canvas, lines] = el.children, cx = canvas.getContext('2d'), F = dotField(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0, colors;
  const palette = () => { const c = getComputedStyle(document.documentElement), v = k => rgb(c.getPropertyValue(k)), bg = v('--bg'), text = v('--text'), ahead = v('--ahead'); colors = { text: css(text), textRgb: text, ahead: css(ahead), rest: css(mix(bg, text, .3)), empty: mix(bg, text, .34), gap: mix(bg, ahead, .66), calm: mix(bg, text, .56) }; };
  const paint = () => {
    const w = el.clientWidth, h = w * VIEW[3] / VIEW[2], k = w / VIEW[2], dpr = Math.min(3, devicePixelRatio || 1), st = memory.now;
    if (!w || !st) return;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    cx.setTransform(k * dpr, 0, 0, k * dpr, -VIEW[0] * k * dpr, -VIEW[1] * k * dpr);
    cx.clearRect(0, 0, 400, 420);
    F.forEach((f, i) => {
      const dot = (x, y, r) => { for (const X of [DX[i] + x, DX[i] + 200 - x]) { cx.moveTo(X + r, y); cx.arc(X, y, r, 0, 7); } };
      const layer = (color, pts, size) => { cx.fillStyle = color; cx.beginPath(); pts.forEach((p, j) => { const r = size(p, j); if (r > .05) dot(p.x ?? p[0], p.y ?? p[1], r); }); cx.fill(); };
      cx.globalAlpha = 1; layer(colors.rest, f.rest, () => .5);
      for (const { g, pts } of f.muscles) {
        const { have, then, alpha } = st.groups[g], n = pts.length, at = (d, p) => d.reduce((a, v, z) => a + v * p.w[z], 0);
        const A = pts.map((p, j) => lit(at(have, p), j, n)), B = pts.map((p, j) => lit(at(then, p), j, n));
        cx.globalAlpha = alpha;
        layer(css(mix(colors.empty, colors.gap, st.gap)), pts, (p, j) => (B[j] < 1 ? .52 + .16 * st.gap : 0));
        layer(colors.ahead, pts, (p, j) => R * (B[j] - A[j]));
        layer(css(mix(colors.textRgb, colors.calm, st.gap)), pts, (p, j) => R * A[j]);
      }
    });
    cx.globalAlpha = 1;
  };
  const blend = (a, b, k) => ({ gap: a.gap + (b.gap - a.gap) * k, groups: Object.fromEntries(Object.entries(b.groups).map(([g, t]) => { const f = a.groups[g], m = (x, y) => x.map((v, i) => v + (y[i] - v) * k); return [g, { have: m(f.have, t.have), then: m(f.then, t.then), alpha: f.alpha + (t.alpha - f.alpha) * k }]; })) });
  function update({ have, then = have, gap = false, selected = null }) {
    const list = (o, g) => zonesOf(g).map(z => o[g][z]);
    const goal = { gap: +gap, groups: Object.fromEntries(Object.keys(GROUPS).map(g => { const a = list(have, g), b = list(then, g).map((v, i) => Math.max(v, a[i])); return [g, { have: a, then: b, alpha: selected && selected !== g ? .3 : 1 }]; })) };
    const focus = document.activeElement?.closest?.('.muscle')?.dataset.key;
    render(lines, mapSvg(label, selected)); if (focus) lines.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
    const zero = Object.fromEntries(Object.entries(goal.groups).map(([g, t]) => [g, { ...t, have: t.have.map(() => 0), then: t.then.map(() => 0) }]));
    const from = memory.now || { gap: goal.gap, groups: zero }, t0 = performance.now(), long = still ? 1 : 520;
    cancelAnimationFrame(frame);
    if (JSON.stringify(from) === JSON.stringify(goal)) return paint();
    const step = t => { const u = clamp((t - t0) / long, 0, 1); memory.now = u < 1 ? blend(from, goal, 1 - (1 - u) ** 3) : goal; paint(); if (u < 1) frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
  }
  const ro = new ResizeObserver(paint), mo = new MutationObserver(() => { palette(); paint(); });
  palette(); ro.observe(el); mo.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return { update, stop() { cancelAnimationFrame(frame); ro.disconnect(); mo.disconnect(); } };
}
/** Beschriftung einer Gruppe: «Brust: 3 Sätze pro Woche, Ziel 8 bis 14» */
export const groupText = (g, total, target) => `${GROUPS[g]}: ${fmt(total)} ${total === 1 ? 'Satz' : 'Sätze'} pro Woche, Ziel ${target[0]} bis ${target[1]}`;

/** Legende: Punkte, die von links nach rechts dichter werden. */
export function densityKey(from, to) {
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, p = [];
  for (let k = 0; k < 3000; k++) { const x = 2 + rnd() * 80, y = 2 + rnd() * 10; if (p.every(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 > 8)) p.push([x, y]); }
  return html`<div class="key" aria-hidden="true"><span>${from}</span><svg width="84" height="14">${p.map(([x, y], i) => { const on = (i * .618034) % 1 < x / 80; return html`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 1.2 : .6}" class="${on ? 'on' : ''}"/>`; })}</svg><span>${to}</span></div>`;
}
