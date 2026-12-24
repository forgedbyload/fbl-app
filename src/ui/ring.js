// Jahresring: je Körperregion ein Ring, je Woche ein Feld. Die Helligkeit zeigt den Trainingsreiz, Orange die nächsten Wochen.
import { REGIONS } from '../engine/taxonomy.js';
import { BUILD, KEEP } from '../engine/curves.js';
import { html, render } from './dom.js';

const W = 380, H = 356, CX = 190, CY = 178, R0 = 54, TH = 17, STEPS = 52, NAMES = ['Pause', 'Erhalt', 'Aufbau'];
const SUBJECT = { chest: 'Deine Brust war', back: 'Dein Rücken war', shoulders: 'Deine Schultern waren', arms: 'Deine Arme waren', legs: 'Deine Beine waren', core: 'Dein Core war' };
const step = 2 * Math.PI / STEPS, ang = i => i * step - Math.PI / 2, at = (a, r) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r].map(v => +v.toFixed(1));
const cell = (i, k) => { const p = ang(i) + .012, q = ang(i + 1) - .012, a = R0 + k * TH, b = a + TH - 3; return `M${at(p, a)}L${at(p, b)}A${b} ${b} 0 0 1 ${at(q, b)}L${at(q, a)}A${a} ${a} 0 0 0 ${at(p, a)}Z`; };

/** Höchstens so viele vergangene Wochen, dass mit dem Ausblick ein Jahr entsteht. */
export const pastWeeks = ahead => STEPS - ahead;
/** Aussage zum Ring: {title, text}. scenario: 'recent' | 'plan', until: Monat am Ende des Ausblicks */
export function ringText(rings, scenario, until) {
  const best = rings.map(r => ({ key: r.key, n: r.cells.filter(c => !c.ahead && c.state === BUILD).length })).sort((a, b) => b.n - a.n)[0];
  const end = rings.map(r => r.cells.at(-1).state), up = end.filter(s => s === BUILD).length, keep = end.filter(s => s === KEEP).length, all = rings.length;
  const title = best.n ? `${SUBJECT[best.key]} ${best.n} ${best.n === 1 ? 'Woche' : 'Wochen'} im Aufbau` : keep ? 'Bisher im Erhalt' : 'Der Ring füllt sich mit jedem Training';
  const text = scenario === 'plan' ? `Nach Plan sind bis ${until} ${up} von ${all} Regionen im Aufbau.`
    : up === all ? 'Wenn du so weitermachst, bleiben alle Regionen im Aufbau.'
      : up + keep ? `Wenn du so weitermachst, sind bis ${until} ${up} von ${all} Regionen im Aufbau und ${keep} im Erhalt.` : `Wenn du so weitermachst, fehlt bis ${until} in allen Regionen der Reiz.`;
  return { title, text };
}
export function ringSvg(rings, { pick = null, label = 'Jahresring', month }) {
  const n = rings[0].cells.length, past = rings[0].cells.filter(c => !c.ahead).length, off = STEPS - n, now = ang(off + past), ro = R0 + rings.length * TH;
  let prev = null;
  const months = Array.from({ length: n }, (_, i) => { const m = month(rings[0].cells[i].start), show = m !== prev && i > 0 && Math.abs(i - past) > 1; prev = m; if (!show) return ''; const [x, y] = at(ang(off + i) + .1, ro + 11); return html`<text class="m" x="${x}" y="${y + 4}" text-anchor="middle">${m[0]}</text>`; });
  const [hx, hy] = at(now, ro + 16), a = at(now, R0 - 8), b = at(now, ro);
  return html`<svg class="ring" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
    ${rings.map((r, k) => r.cells.map((c, i) => html`<path class="${c.ahead ? 'f' : 'w'}${c.state}${pick && pick.ring !== k ? ' off' : ''}${pick?.ring === k && pick.cell === i ? ' hot' : ''}" d="${cell(off + i, k)}"/>`))}
    <path class="today" d="M${a.join(' ')}L${b.join(' ')}"/><text x="${Math.max(2, Math.min(W - 36, hx - 20))}" y="${hy - 8}">heute</text>${months}
    <text class="c" x="${CX}" y="${CY + 2}" text-anchor="middle">${pick ? REGIONS[rings[pick.ring].key] : 'Core innen'}</text>${pick ? '' : html`<text x="${CX}" y="${CY + 19}" text-anchor="middle">Beine aussen</text>`}</svg>`;
}
/** Bedienung: Berühren oder Darüberfahren meldet Region und Woche, onPick(null) das Ende. */
export function mountRing(el, rings, { month, label, onPick }) {
  let pick = null;
  const draw = () => render(el, ringSvg(rings, { pick, month, label }));
  const n = rings[0].cells.length, off = STEPS - n;
  const move = e => {
    const b = el.firstElementChild.getBoundingClientRect(), k = b.width / W, x = (e.clientX - b.left) / k - CX, y = (e.clientY - b.top) / k - CY;
    const ring = Math.floor((Math.hypot(x, y) - R0) / TH), i = Math.floor(((Math.atan2(y, x) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI)) / step) - off;
    const next = ring >= 0 && ring < rings.length && i >= 0 && i < n ? { ring, cell: i } : null;
    if (next?.ring === pick?.ring && next?.cell === pick?.cell) return;
    pick = next; draw(); onPick(pick && { key: rings[pick.ring].key, name: NAMES[rings[pick.ring].cells[pick.cell].state], ...rings[pick.ring].cells[pick.cell] });
  };
  el.onpointerdown = move;
  el.onpointermove = e => { if (e.buttons || e.pointerType === 'mouse') move(e); };
  el.onpointerleave = e => { if (e.pointerType === 'mouse' && pick) { pick = null; draw(); onPick(null); } };
  draw();
}
