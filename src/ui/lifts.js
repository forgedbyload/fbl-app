// Fortschritt aller Übungen untereinander: hell der geglättete Verlauf, orange die Prognose. Jede Kurve startet bei 0 %.
import { clamp, fmt } from '../engine/util.js';
import { html, render } from './dom.js';

const W = 380, ROW = 78, TOP = 74, AMP = 62;
/**
 * list: Einträge aus progressCurves mit Kurve. day(datum) → Tage seit dem Beginn der gemeinsamen Zeitachse.
 * Rückgabe: Geometrie für Zeichnung und Bedienung.
 */
export function liftGeometry(list, { day, today, end }) {
  const x = t => t / Math.max(1, end) * W, rows = list.map(l => { const at = day(l.curve.start); return { l, at, stop: at + l.curve.end, rel: t => l.curve.rel(t - at) }; });
  const span = (r, a, b, n = 48) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n).map(t => [t, r.rel(t)]);
  for (const r of rows) { r.past = span(r, r.at, r.stop); r.next = r.l.curve.ahead ? span(r, today, end, 24) : null; r.vals = [...r.past, ...(r.next || [])].map(p => p[1]); }
  const max = Math.max(.14, ...rows.flatMap(r => r.vals.map(Math.abs))), k = AMP / max; let y = TOP;
  for (const r of rows) { r.base = y; r.dip = -Math.min(0, ...r.vals) * k; y += ROW + r.dip; }
  return { rows, x, k, height: y - ROW + 34, y: (r, v) => r.base - v * k };
}
const f = v => v.toFixed(1), path = p => `M${p.map(q => q.map(f).join(' ')).join('L')}`;
export function liftSvg(g, { today, from, to, pick = null, t = 0, label }) {
  const nx = g.x(today);
  return html`<svg class="lifts" viewBox="0 0 ${W} ${f(g.height)}" role="img" aria-label="${label}">
    <defs>${['past', 'next'].map(c => html`<linearGradient id="lift-${c}" x1="0" y1="0" x2="0" y2="1"><stop class="${c}" offset="0"/><stop class="${c} end" offset="1"/></linearGradient>`)}</defs>
    <text x="0" y="12">${from}</text><text x="${f(nx)}" y="12" text-anchor="middle">heute</text><text x="${W}" y="12" text-anchor="end">${to}</text><path class="today" d="M${f(nx)} 20V${f(g.height)}"/>
    ${g.rows.map((r, i) => {
      const P = l => l.map(([d, v]) => [g.x(d), g.y(r, v)]), a = P(r.past), b = r.next && P(r.next), [ex, ey] = a.at(-1);
      return html`<g class="${pick != null && pick !== i ? 'off' : ''}"><path fill="url(#lift-past)" d="${path(a)}V${f(r.base)}H${f(a[0][0])}Z"/>
        ${b ? html`<path fill="url(#lift-next)" d="${path(b)}V${f(r.base)}H${f(nx)}Z"/><path class="wait" d="M${f(ex)} ${f(ey)}H${f(nx)}"/><path class="next" d="${path(b)}"/>` : ''}
        <path class="past" d="${path(a)}"/>${b ? '' : html`<circle class="stop" cx="${f(ex)}" cy="${f(ey)}" r="3"/>`}<text class="${pick === i ? 'on' : ''}" x="0" y="${f(r.base + r.dip + 18)}">${r.l.ex.name}</text></g>`;
    })}
    ${pick != null ? html`<circle class="dot${t > today ? ' f' : ''}" cx="${f(g.x(t))}" cy="${f(g.y(g.rows[pick], g.rows[pick].rel(t)))}" r="6.5"/>` : ''}</svg>`;
}
/** onPick({l, t, rel, ahead}) beim Berühren, onPick(null) wenn die Maus die Fläche verlässt. */
export function mountLifts(el, list, o) {
  const g = liftGeometry(list, o); let pick = null, t = 0;
  const draw = () => render(el, liftSvg(g, { ...o, pick, t }));
  const move = e => {
    const b = el.firstElementChild.getBoundingClientRect(), k = b.width / W, py = (e.clientY - b.top) / k;
    pick = g.rows.reduce((m, r, i) => (Math.abs(r.base - 14 - py) < Math.abs(g.rows[m].base - 14 - py) ? i : m), 0);
    const r = g.rows[pick]; t = clamp((e.clientX - b.left) / b.width * o.end, r.at, r.next ? o.end : r.stop);
    draw(); o.onPick({ l: r.l, t, day: t - r.at, rel: r.rel(t), ahead: !!r.next && t > o.today });
  };
  el.onpointerdown = move;
  el.onpointermove = e => { if (e.buttons || e.pointerType === 'mouse') move(e); };
  draw();
}
export const percent = v => { const p = Math.round(v * 100); return `${p < 0 ? '−' : '+'}${fmt(Math.abs(p), 0)} %`; };
