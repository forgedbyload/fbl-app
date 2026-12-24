// Diagramme als SVG ohne Abhängigkeiten. Geometrie und SVG-Aufbau sind rein und testbar;
// lineChart/columnChart hängen sie an ein Element und kümmern sich um Breite und Berührung.
import { clamp, daysBetween } from '../engine/util.js';
import { html, raw, render } from './dom.js';

const MONTHS = ['Jan.', 'Feb.', 'März', 'April', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
const MONTHS_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export function dateLabel(s, year = false) {
  const [y, m, d] = s.split('-').map(Number);
  return `${d}. ${MONTHS[m - 1]}${year ? ` ${y}` : ''}`;
}
export const monthLabel = s => `${MONTHS_LONG[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;

const num = v => v.toLocaleString('de-CH', { maximumFractionDigits: 2 });
const f = v => +v.toFixed(1);

/** Runde Achsenwerte, die [min, max] umschliessen; whole = nur ganze Zahlen. */
export function niceTicks(min, max, count = 4, whole = false) {
  if (!(max > min)) { const pad = Math.abs(max) * 0.05 || 1; min -= pad; max += pad; }
  const rough = whole ? Math.max(1, (max - min) / count) : (max - min) / count, mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10, 20].map(k => +(k * mag).toPrecision(6)).find(k => k >= rough - 1e-9 && (!whole || Number.isInteger(k)));
  const lo = Math.floor(min / step + 1e-9) * step, out = [];
  for (let i = 0; ; i++) {
    const v = +(lo + i * step).toFixed(6);
    out.push(v);
    if (v >= max - 1e-9) return out;
  }
}

/** Zeitachse: Monatsanfänge, ausgedünnt; bei kurzen Spannen Anfangs- und Enddatum. */
export function timeTicks(from, to, maxTicks = 5) {
  const first = [];
  let [y, m] = from.split('-').map(Number);
  for (;;) {
    const d = `${y}-${String(m).padStart(2, '0')}-01`;
    if (d > to) break;
    if (d >= from) first.push(d);
    if (++m > 12) { m = 1; y++; }
  }
  if (first.length < 2) return (from === to ? [from] : [from, to]).map(date => ({ date, label: dateLabel(date) }));
  const every = [1, 2, 3, 6, 12, 24].find(k => first.length / k <= maxTicks) || 60;
  return first.filter((_, i) => i % every === 0).map(date => {
    const mo = +date.slice(5, 7);
    return { date, label: mo === 1 || every >= 12 ? date.slice(0, 4) : MONTHS[mo - 1] };
  });
}

export function lineGeometry({ points, width, height = 230, from, to, whole }) {
  const vals = points.flatMap(p => (p.trend == null ? [p.value] : [p.value, p.trend]));
  const ticks = niceTicks(Math.min(...vals), Math.max(...vals), 4, whole);
  const L = 12 + Math.max(...ticks.map(t => num(t).length)) * 7, R = 12, T = 24, B = 28;
  const d0 = from || points[0].date, d1 = to || points.at(-1).date, span = daysBetween(d0, d1);
  const x = date => (span ? L + 6 + daysBetween(d0, date) / span * (width - L - R - 12) : (L + width - R) / 2);
  const lo = ticks[0], hi = ticks.at(-1), y = v => T + (1 - (v - lo) / (hi - lo)) * (height - T - B);
  const pos = points.map(p => ({ x: x(p.date), y: y(p.value), ty: p.trend == null ? null : y(p.trend) }));
  return { ticks, xTicks: timeTicks(d0, d1, width > 480 ? 7 : 5), L, R, T, B, x, y, width, height, pos };
}
const path = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`).join('');

export function lineSvg(o) {
  const g = lineGeometry(o), { points, label = 'Verlauf' } = o;
  const lastPR = points.findLastIndex(p => p.isPR);
  let end = -Infinity;
  const xLabels = g.xTicks.map(t => {
    const w = t.label.length * 6.6, cx = clamp(g.x(t.date), g.L + w / 2 - 6, g.width - w / 2 - 1);
    if (cx - w / 2 < end + 6) return '';
    end = cx + w / 2;
    return html`<text x="${f(cx)}" y="${g.height - 8}" text-anchor="middle">${t.label}</text>`;
  });
  return html`<svg class="chart" width="${g.width}" height="${g.height}" viewBox="0 0 ${g.width} ${g.height}" role="img" aria-label="${label}">
    <g class="grid">${g.ticks.map(t => html`<line x1="${g.L}" x2="${g.width - g.R}" y1="${f(g.y(t))}" y2="${f(g.y(t))}"/>`)}</g>
    <g class="ax">${g.ticks.map(t => html`<text x="${g.L - 8}" y="${f(g.y(t) + 4)}" text-anchor="end">${num(t)}</text>`)}${xLabels}</g>
    ${points.length > 1 ? html`<path class="raw" d="${path(g.pos.map(p => [p.x, p.y]))}"/>` : ''}
    ${points.length > 2 && g.pos[0].ty != null ? html`<path class="trend" d="${path(g.pos.map(p => [p.x, p.ty]))}"/>` : ''}
    <line class="cross" y1="${g.T - 8}" y2="${g.height - g.B}" x1="0" x2="0" visibility="hidden"/>
    <g>${points.map((p, i) => html`<circle class="dot${p.isPR ? ' pr' : ''}" data-i="${i}" data-mode="${p.mode || ''}" cx="${f(g.pos[i].x)}" cy="${f(g.pos[i].y)}" r="${p.isPR ? 6 : 4}"/>`)}</g>
    ${lastPR >= 0 ? html`<text class="pr-label" x="${f(clamp(g.pos[lastPR].x, g.L + 26, g.width - 30))}" y="${f(g.pos[lastPR].y - 11)}" text-anchor="middle">Bestwert</text>` : ''}
  </svg>`;
}

/** Zeichnet bei jeder Breitenänderung neu. Rückgabe: aufräumen(). */
function responsive(el, draw) {
  let w = 0;
  const run = () => {
    const n = Math.round(el.clientWidth);
    if (n && n !== w) { w = n; draw(n); }
  };
  const ro = new ResizeObserver(run);
  ro.observe(el);
  run();
  return () => ro.disconnect();
}

/**
 * Liniendiagramm mit Zeitachse. Berühren und Ziehen zeigt den nächsten Punkt, Tippen ruft onSelect(point).
 * o: {points:[{date,value,trend?,isPR?,mode?}], format(v), detail(point) → Text, label, from, to, onSelect}
 */
export function lineChart(el, o) {
  render(el, html`<div class="chart-wrap" tabindex="0" role="group" aria-label="${o.label}. Pfeiltasten wechseln den Punkt.">
    <div class="chart-svg"></div><div class="tip" aria-live="polite" hidden></div></div>`);
  const wrap = el.querySelector('.chart-wrap'), box = el.querySelector('.chart-svg'), tip = el.querySelector('.tip');
  let geo, cur = -1, down = null;
  const hide = () => {
    cur = -1;
    tip.hidden = true;
    box.querySelector('.cross')?.setAttribute('visibility', 'hidden');
    box.querySelector('.dot.on')?.classList.remove('on');
  };
  const show = i => {
    if (i === cur) return;
    hide();
    cur = i;
    const p = o.points[i], q = geo.pos[i], cross = box.querySelector('.cross');
    cross.setAttribute('x1', q.x);
    cross.setAttribute('x2', q.x);
    cross.setAttribute('visibility', 'visible');
    box.querySelector(`.dot[data-i="${i}"]`).classList.add('on');
    render(tip, html`<strong>${o.format(p.value)}</strong><span>${dateLabel(p.date, true)}</span>
      ${o.detail ? html`<span>${o.detail(p)}</span>` : ''}
      ${p.trend != null && o.points.length > 2 ? html`<span>Trend ${o.format(p.trend)}</span>` : ''}`);
    tip.hidden = false;
    const tw = tip.offsetWidth, left = q.x + 12 + tw > geo.width ? q.x - tw - 12 : q.x + 12;
    tip.style.transform = `translate(${Math.max(0, left)}px, ${q.y > geo.height / 2 ? 0 : geo.height - geo.B - tip.offsetHeight}px)`;
  };
  const nearest = e => {
    const px = e.clientX - box.getBoundingClientRect().left;
    return geo.pos.reduce((b, p, i) => (Math.abs(p.x - px) < Math.abs(geo.pos[b].x - px) ? i : b), 0);
  };
  wrap.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; show(nearest(e)); });
  wrap.addEventListener('pointermove', e => { if (down || e.pointerType === 'mouse') show(nearest(e)); });
  wrap.addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 8) o.onSelect?.(o.points[nearest(e)]);
    down = null;
  });
  wrap.addEventListener('pointercancel', () => { down = null; hide(); });
  wrap.addEventListener('pointerleave', e => { down = null; if (e.pointerType === 'mouse') hide(); });
  wrap.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], last = o.points.length - 1;
    if (step) { e.preventDefault(); show(cur < 0 ? last : clamp(cur + step, 0, last)); }
    else if (e.key === 'Enter' && cur >= 0) o.onSelect?.(o.points[cur]);
    else if (e.key === 'Escape') hide();
  });
  return responsive(wrap, width => { hide(); geo = lineGeometry({ ...o, width }); render(box, lineSvg({ ...o, width })); });
}

/** Tabellenansicht zu einem Diagramm. */
export const dataTable = (head, rows) => html`<table class="data"><thead><tr>${head.map(h => html`<th>${h}</th>`)}</tr></thead>
  <tbody>${rows.map(r => html`<tr>${r.map(c => html`<td>${c}</td>`)}</tr>`)}</tbody></table>`;

export function sparkline(values, { width = 76, height = 32 } = {}) {
  if (values.length < 2) return raw('');
  const lo = Math.min(...values), hi = Math.max(...values), r = 3.5;
  const pos = values.map((v, i) => [
    r + i / (values.length - 1) * (width - 2 * r),
    hi > lo ? r + (1 - (v - lo) / (hi - lo)) * (height - 2 * r) : height / 2,
  ]);
  return html`<svg class="spark" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">
    <path d="${path(pos)}"/><circle cx="${f(pos.at(-1)[0])}" cy="${f(pos.at(-1)[1])}" r="${r}"/></svg>`;
}

const STATUS = { none: 'nicht trainiert', under: 'unter dem Ziel', ok: 'im Ziel', over: 'über dem Ziel' };
/** Balken Ist gegen Zielband. rows: [{key,label,direct,indirect,target:[lo,hi],status,selected}] */
export function rangeBars(rows, { act = 'group', format = num } = {}) {
  const max = Math.max(1, ...rows.map(r => Math.max(r.target[1], r.direct + r.indirect))) * 1.03;
  const p = v => `${f(v / max * 100)}%`;
  return html`<div class="ranges">${rows.map(r => {
    const t = r.direct + r.indirect;
    return html`<button type="button" class="range" data-act="${act}" data-key="${r.key}" aria-pressed="${r.selected ? 'true' : 'false'}"
      aria-label="${r.label}: ${format(t)} Sätze, davon ${format(r.indirect)} indirekt, Ziel ${r.target[0]} bis ${r.target[1]}, ${STATUS[r.status]}">
      <span class="r-l">${r.label}</span>
      <span class="r-v tnum">${format(t)}<small> von ${r.target[0]}–${r.target[1]}</small></span>
      <span class="r-t"><i class="band" style="left:${p(r.target[0])};width:${p(r.target[1] - r.target[0])}"></i>
        ${r.direct > 0 ? html`<i class="direct${r.status === 'over' ? ' over' : ''}" style="width:${p(r.direct)}"></i>` : ''}
        ${r.indirect > 0 ? html`<i class="indirect" style="left:${p(r.direct)};width:${p(r.indirect)}"></i>` : ''}</span></button>`;
  })}</div>`;
}

/** Wochensäulen mit Zielband. weeks: [{start, value}] */
export function columnSvg({ weeks, target, width, height = 160, format = num, label = 'Sätze pro Woche' }) {
  const ticks = niceTicks(0, Math.max(target?.[1] || 0, 1, ...weeks.map(w => w.value)), 3);
  const L = 26, R = 2, T = 16, B = 24, hi = ticks.at(-1), y = v => T + (1 - v / hi) * (height - T - B);
  const band = (width - L - R) / weeks.length, bw = Math.min(24, band - 6), every = band < 40 ? 2 : 1;
  const col = (w, i) => {
    const x = L + i * band + (band - bw) / 2, h = height - B - y(w.value), r = Math.min(4, h), mid = f(x + bw / 2);
    return html`${w.value > 0 ? html`<path class="col${i === weeks.length - 1 ? ' now' : ''}" d="M${f(x)} ${height - B}v${f(r - h)}q0 ${f(-r)} ${f(r)} ${f(-r)}h${f(bw - 2 * r)}q${f(r)} 0 ${f(r)} ${f(r)}v${f(h - r)}z"/>
      <text class="val" x="${mid}" y="${f(y(w.value) - 5)}" text-anchor="middle">${format(w.value)}</text>` : ''}
      ${(weeks.length - 1 - i) % every === 0 ? html`<text class="lbl" x="${mid}" y="${height - 7}" text-anchor="middle">${+w.start.slice(8)}.${+w.start.slice(5, 7)}.</text>` : ''}`;
  };
  return html`<svg class="chart" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"
    aria-label="${label}: ${weeks.map(w => `Woche ab ${dateLabel(w.start)} ${format(w.value)}`).join(', ')}">
    ${target ? html`<rect class="band" x="${L}" width="${f(width - L - R)}" y="${f(y(target[1]))}" height="${f(y(target[0]) - y(target[1]))}"/>` : ''}
    <g class="grid">${ticks.map(t => html`<line x1="${L}" x2="${width - R}" y1="${f(y(t))}" y2="${f(y(t))}"/>`)}</g>
    <g class="ax">${ticks.map(t => html`<text x="${L - 6}" y="${f(y(t) + 4)}" text-anchor="end">${num(t)}</text>`)}</g>
    ${weeks.map(col)}</svg>`;
}
export const columnChart = (el, o) => responsive(el, width => render(el, columnSvg({ ...o, width })));
