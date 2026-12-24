// Diagramme als SVG ohne Abhängigkeiten. Geometrie und SVG-Aufbau sind rein und testbar;
// lineChart/columnChart hängen sie an ein Element und kümmern sich um Breite und Berührung.
import { addDays, clamp, daysBetween, localDate } from '../engine/util.js';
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

export function lineGeometry({ points, width, height = 220, from, to, whole }) {
  const vals = points.map(p => p.value);
  const ticks = niceTicks(Math.min(...vals), Math.max(...vals), 3, whole);
  const L = 2, R = 14 + Math.max(...ticks.map(t => num(t).length)) * 7, T = 26, B = 26;
  const d0 = from || points[0].date, d1 = to || points.at(-1).date, span = daysBetween(d0, d1);
  const x = date => (span ? L + 6 + daysBetween(d0, date) / span * (width - L - R - 12) : (L + width - R) / 2);
  const lo = ticks[0], hi = ticks.at(-1), y = v => T + (1 - (v - lo) / (hi - lo)) * (height - T - B);
  return { ticks, xTicks: timeTicks(d0, d1, width > 480 ? 7 : 5), L, R, T, B, x, y, width, height, pos: points.map(p => ({ x: x(p.date), y: y(p.value) })) };
}

/**
 * Glatte Kurve durch alle Punkte (monotone kubische Interpolation nach Fritsch und Carlson).
 * Sie schwingt nie über die Messwerte hinaus, zeigt also keine Höchstwerte, die es nicht gab.
 */
export function smoothPath(pts) {
  const p = pts.filter((q, i) => !i || q.x - pts[i - 1].x > 0.01), n = p.length;
  if (n < 2) return '';
  const dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx.push(p[i + 1].x - p[i].x); m.push((p[i + 1].y - p[i].y) / dx[i]); }
  for (let i = 0; i < n; i++) {
    if (!i || i === n - 1) t.push(m[i ? n - 2 : 0]);
    else if (m[i - 1] * m[i] <= 0) t.push(0);
    else { const a = 2 * dx[i] + dx[i - 1], b = dx[i] + 2 * dx[i - 1]; t.push((a + b) / (a / m[i - 1] + b / m[i])); }
  }
  let d = `M${f(p[0].x)} ${f(p[0].y)}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${f(p[i].x + h)} ${f(p[i].y + t[i] * h)} ${f(p[i + 1].x - h)} ${f(p[i + 1].y - t[i + 1] * h)} ${f(p[i + 1].x)} ${f(p[i + 1].y)}`; }
  return d;
}

/** Kurve mit Rekord-Ringen; der beste Punkt ist beschriftet, der letzte gefüllt. better: 'up' | 'down' */
export function lineSvg(o) {
  const g = lineGeometry(o), { points, label = 'Verlauf', format = num, better = 'up' } = o, n = points.length, dir = better === 'down' ? -1 : 1;
  const top = points.reduce((b, p, i) => (p.value * dir > points[b].value * dir ? i : b), 0), q = g.pos[top], text = format(points[top].value);
  const half = text.length * 3.5 + 2, below = better === 'down' && q.y < g.height - g.B - 26;
  let end = -Infinity;
  const xLabels = g.xTicks.map(t => {
    const w = t.label.length * 6.6, cx = clamp(g.x(t.date), g.L + w / 2, g.width - g.R - w / 2);
    if (cx - w / 2 < end + 10) return '';
    end = cx + w / 2;
    return html`<text x="${f(cx)}" y="${g.height - 6}" text-anchor="middle">${t.label}</text>`;
  });
  return html`<svg class="chart" width="${g.width}" height="${g.height}" viewBox="0 0 ${g.width} ${g.height}" role="img" aria-label="${label}">
    <g class="grid">${g.ticks.map(t => html`<line x1="${g.L}" x2="${g.width - g.R}" y1="${f(g.y(t))}" y2="${f(g.y(t))}"/>`)}</g>
    <g class="ax">${g.ticks.map(t => html`<text x="${g.width}" y="${f(g.y(t) + 4)}" text-anchor="end">${num(t)}</text>`)}${xLabels}</g>
    ${n > 1 && g.pos[n - 1].x > g.pos[0].x ? html`<path class="area" d="${smoothPath(g.pos)}L${f(g.pos[n - 1].x)} ${g.height - g.B}L${f(g.pos[0].x)} ${g.height - g.B}Z"/>` : ''}
    <path class="line" d="${smoothPath(g.pos)}"/>
    ${points.map((p, i) => (p.isPR && i !== n - 1 ? html`<circle class="pr" cx="${f(g.pos[i].x)}" cy="${f(g.pos[i].y)}" r="3.5"/>` : ''))}
    <circle class="end" cx="${f(g.pos[n - 1].x)}" cy="${f(g.pos[n - 1].y)}" r="4.5"/>
    ${n > 1 ? html`<text class="best" x="${f(clamp(q.x, g.L + half, g.width - g.R - half + 8))}" y="${f(q.y + (below ? 21 : -11))}" text-anchor="middle">${text}</text>` : ''}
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
 * Verlauf (hell) und Prognose (Akzentfarbe) mit Bandbreite und Ziellinie. weeks: Ausblick in Wochen ab heute.
 * o: {points, fc, goal, weeks, today, width, height, format, label, mini}
 */
export function fanSvg({ points, fc, goal, weeks, today = localDate(), width, height = 240, format = num, label = 'Prognose', mini = false }) {
  const back = addDays(today, -Math.round(weeks * 7 * 0.8)), past = points.filter(p => p.date >= back), end = addDays(today, weeks * 7), days = weeks * 7;
  const steps = Array.from({ length: 27 }, (_, i) => weeks * i / 26), q = steps.map(w => ({ w, ...fc.at(w) }));
  // Das Band öffnet sich in den ersten Tagen, damit der heutige Stand als Ausgangspunkt lesbar bleibt
  const open = w => 1 - Math.exp(-w / 1.5), lo = p => p.mid + (p.low - p.mid) * open(p.w), hi = p => p.mid + (p.high - p.mid) * open(p.w);
  const vals = [...past.map(p => p.value), ...q.map(lo), ...q.map(hi), ...(goal ? [goal] : [])], ticks = niceTicks(Math.min(...vals), Math.max(...vals), 3, true);
  const R = mini ? 0 : 12 + Math.max(...ticks.map(t => format(t).length)) * 8, T = mini ? 4 : 12, B = mini ? 4 : 26, min = mini ? Math.min(...vals) : ticks[0], max = mini ? Math.max(...vals) : ticks.at(-1);
  const first = past[0]?.date || today, span = daysBetween(first, today) + days, x = d => 1 + (daysBetween(first, today) + d) / span * (width - R - 2), y = v => T + (1 - (v - min) / (max - min || 1)) * (height - T - B);
  const pos = (l, fn) => l.map(p => ({ x: x(p.w * 7), y: y(fn(p)) })), up = pos(q, hi), down = pos(q, lo).reverse(), poly = [...up, ...down].map((p, i) => `${i ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`).join('');
  const hist = past.map(p => ({ x: x(-daysBetween(p.date, today)), y: y(p.value) })), last = hist.at(-1), now = x(0);
  const gy = goal && y(goal), gt = goal && `Ziel ${format(goal)}`;
  return html`<svg class="chart fan" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">
    ${mini ? '' : html`<g class="grid">${ticks.map(t => html`<line x1="0" x2="${width - R}" y1="${f(y(t))}" y2="${f(y(t))}"/>`)}</g><g class="ax">${ticks.map(t => html`<text x="${width}" y="${f(y(t) + 4)}" text-anchor="end">${format(t)}</text>`)}
      <text x="0" y="${height - 6}">${now > 100 ? MONTHS[+first.slice(5, 7) - 1] : ''}</text><text x="${f(now)}" y="${height - 6}" text-anchor="middle">heute</text><text x="${width - R}" y="${height - 6}" text-anchor="end">${MONTHS[+end.slice(5, 7) - 1]} ${end.slice(0, 4)}</text></g>`}
    <path class="band" d="${poly}Z"/>${goal ? html`<line class="goal" x1="0" x2="${width - R}" y1="${f(gy)}" y2="${f(gy)}"/>` : ''}
    ${hist.length > 1 ? html`<path class="line" d="${smoothPath(hist)}"/>` : ''}<path class="mid" d="${smoothPath(pos(q, p => p.mid))}"/>
    ${last ? html`<circle class="end" cx="${f(last.x)}" cy="${f(last.y)}" r="${mini ? 3 : 4.5}"/>` : ''}
    ${goal && !mini ? html`<text class="best" x="2" y="${f(gy - 7 < 12 ? gy + 17 : gy - 7)}">${gt}</text>` : ''}</svg>`;
}
export function fanChart(el, o) { return responsive(el, width => render(el, fanSvg({ ...o, width }))); }

/**
 * Interaktive Kurve. Während der Berührung folgt der Marker dem Finger; onScrub(punkt) meldet die nächste Einheit, onScrub(null) das Ende.
 * Beim Ziehen werden nur Transforms gesetzt, höchstens einmal pro Bild.
 * o: {points: [{date, value, isPR}], format(v), label, from, to, whole, better, onScrub}
 */
export function lineChart(el, o) {
  render(el, html`<div class="chart-wrap" tabindex="0" role="group" aria-label="${o.label}. Pfeiltasten wechseln die Einheit.">
    <div class="chart-svg"></div><i class="cur-line"></i><i class="cur-dot"></i></div>`);
  const wrap = el.firstElementChild, [box, line, dot] = wrap.children;
  let geo, cur = -1, left = 0, px = 0, frame = 0, drag = false;
  const show = i => {
    if (i === cur) return;
    cur = i;
    const q = geo.pos[i];
    line.style.transform = `translateX(${q.x}px)`;
    dot.style.transform = `translate(${q.x}px, ${q.y}px)`;
    wrap.classList.add('scrub');
    o.onScrub?.(o.points[i]);
  };
  const hide = () => { cancelAnimationFrame(frame); frame = 0; drag = false; if (cur < 0) return; cur = -1; wrap.classList.remove('scrub'); o.onScrub?.(null); };
  const nearest = x => {
    const p = geo.pos; let lo = 0, hi = p.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m].x <= x) lo = m; else hi = m; }
    return x - p[lo].x <= p[hi].x - x ? lo : hi;
  };
  const move = e => { px = e.clientX - left; frame ||= requestAnimationFrame(() => { frame = 0; show(nearest(px)); }); };
  wrap.addEventListener('pointerdown', e => { left = box.getBoundingClientRect().left; drag = true; try { wrap.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } move(e); });
  wrap.addEventListener('pointerenter', () => { left = box.getBoundingClientRect().left; });
  wrap.addEventListener('pointermove', e => { if (drag || e.pointerType === 'mouse') move(e); });
  for (const t of ['pointerup', 'pointercancel']) wrap.addEventListener(t, e => { if (e.pointerType !== 'mouse' || t === 'pointercancel') hide(); drag = false; });
  wrap.addEventListener('pointerleave', hide);
  wrap.addEventListener('blur', hide);
  wrap.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], last = o.points.length - 1;
    if (step) { e.preventDefault(); show(cur < 0 ? last : clamp(cur + step, 0, last)); } else if (e.key === 'Escape') hide();
  });
  return responsive(wrap, width => { hide(); geo = lineGeometry({ ...o, width }); render(box, lineSvg({ ...o, width })); });
}

export function sparkline(values, { width = 72, height = 28 } = {}) {
  if (values.length < 2) return raw('');
  const lo = Math.min(...values), hi = Math.max(...values), r = 3;
  const pos = values.map((v, i) => ({ x: r + i / (values.length - 1) * (width - 2 * r), y: hi > lo ? r + (1 - (v - lo) / (hi - lo)) * (height - 2 * r) : height / 2 }));
  return html`<svg class="spark" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">
    <path d="${smoothPath(pos)}"/><circle cx="${f(pos.at(-1).x)}" cy="${f(pos.at(-1).y)}" r="${r}"/></svg>`;
}

/** Fläche mit Kurve, füllt die Breite des Elternelements. */
export function areaTrend(values, { height = 56 } = {}) {
  if (values.length < 2) return html`<span class="trend" style="height:${height}px"></span>`;
  const lo = Math.min(...values), hi = Math.max(...values), y = v => (hi > lo ? 6 + (1 - (v - lo) / (hi - lo)) * (height - 16) : height / 2);
  const pos = values.map((v, i) => ({ x: i / (values.length - 1) * 92, y: y(v) })), d = smoothPath(pos);
  return html`<span class="trend" style="height:${height}px" aria-hidden="true"><svg viewBox="0 0 100 ${height}" preserveAspectRatio="none"><path class="area" d="${d}L100 ${f(pos.at(-1).y)}L100 ${height}L0 ${height}Z"/><path class="line" d="${d}"/></svg><i style="top:${f(pos.at(-1).y)}px"></i></span>`;
}

export const ramp = (from, to) => html`<div class="ramp" aria-hidden="true"><span>${from}</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>${to}</span></div>`;

/** Trainingskalender: Spalten sind Wochen, Zeilen Montag bis Sonntag. days: Map Datum → Sätze. */
export function calendarHeat({ days, from, weeks, today, selected }) {
  const level = n => (n <= 8 ? 1 : n <= 14 ? 2 : n <= 20 ? 3 : 4), starts = Array.from({ length: weeks }, (_, i) => addDays(from, i * 7));
  // Monatsname über der ersten Woche des Monats; am Rand nur, wenn er Platz hat
  const months = starts.map((s, i) => (i && s.slice(5, 7) === starts[i - 1].slice(5, 7)) || i > weeks - 2 || (!i && starts[1].slice(5, 7) !== s.slice(5, 7)) ? '' : html`<span style="grid-column:${i + 1}">${MONTHS[+s.slice(5, 7) - 1]}</span>`);
  return html`<div class="cal" style="--n:${weeks}"><div class="cal-m" aria-hidden="true">${months}</div>
    <div class="cal-d" aria-hidden="true"><span>Mo</span><span>Mi</span><span>Fr</span><span>So</span></div>
    <div class="cal-g">${starts.map(s => Array.from({ length: 7 }, (_, d) => {
      const date = addDays(s, d), n = days.get(date) || 0;
      if (date > today) return html`<i></i>`;
      return n ? html`<button class="hc l${level(n)}" data-act="calDay" data-date="${date}" aria-pressed="${String(date === selected)}" aria-label="${dateLabel(date)}, ${n} Sätze"></button>` : html`<i class="hc l0"></i>`;
    }))}</div></div>`;
}

/** Muskeln × Wochen. rows: [{key, label, values:[0…1], text}]; heads: Beschriftung je Spalte. */
export function muscleHeat({ rows, heads }) {
  return html`<div class="heat" style="--n:${heads.length}"><div class="heat-r heat-h" aria-hidden="true"><span></span>${heads.map(h => html`<span>${h}</span>`)}</div>
    ${rows.map(r => html`<button class="heat-r" data-act="group" data-key="${r.key}" aria-label="${r.label}: ${r.text}"><span>${r.label}</span>${r.values.map(v => html`<i class="hc l${Math.ceil(clamp(v, 0, 1) * 4 - 1e-9)}"></i>`)}</button>`)}</div>`;
}

/** Gegenüberstellung zweier Seiten, von der Mitte aus. pairs: [{a, b, left, right}] */
export function balanceBars(pairs) {
  return html`<div class="bal">${pairs.map(p => { const m = Math.max(p.left, p.right, 1); return html`<div><div class="row-head"><span>${p.a} <b class="tnum">${num(Math.round(p.left))}</b></span><span><b class="tnum">${num(Math.round(p.right))}</b> ${p.b}</span></div>
    <div class="bal-t" aria-hidden="true"><span><i style="width:${f(p.left / m * 100)}%"></i></span><span><i style="width:${f(p.right / m * 100)}%"></i></span></div></div>`; })}</div>`;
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
      <span class="r-v tnum">${format(t)}<small> / ${r.target[0]}–${r.target[1]}</small></span>
      <span class="r-t"><i class="band" style="left:${p(r.target[0])};width:${p(r.target[1] - r.target[0])}"></i>
        ${r.direct > 0 ? html`<i class="direct" style="width:${p(r.direct)}"></i>` : ''}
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
      ${(weeks.length - 1 - i) % every === 0 ? html`<text class="lbl" x="${f(Math.min(x + bw / 2, width - 16))}" y="${height - 7}" text-anchor="middle">${+w.start.slice(8)}.${+w.start.slice(5, 7)}.</text>` : ''}`;
  };
  return html`<svg class="chart" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"
    aria-label="${label}: ${weeks.map(w => `Woche ab ${dateLabel(w.start)} ${format(w.value)}`).join(', ')}">
    ${target ? html`<rect class="band" x="${L}" width="${f(width - L - R)}" y="${f(y(target[1]))}" height="${f(y(target[0]) - y(target[1]))}"/>` : ''}
    <g class="grid">${ticks.map(t => html`<line x1="${L}" x2="${width - R}" y1="${f(y(t))}" y2="${f(y(t))}"/>`)}</g>
    <g class="ax">${ticks.map(t => html`<text x="${L - 6}" y="${f(y(t) + 4)}" text-anchor="end">${num(t)}</text>`)}</g>
    ${weeks.map(col)}</svg>`;
}
export const columnChart = (el, o) => responsive(el, width => render(el, columnSvg({ ...o, width })));
