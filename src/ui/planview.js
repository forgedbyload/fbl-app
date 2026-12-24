// Bausteine, die einen Plan erklären: Wochenbild, Grundregeln, Wirkung eines Trainings auf die Wochenziele.
import { html } from './dom.js';
import { store } from '../core/app-store.js';
import { localDate, fmt, WEEKDAYS } from '../engine/util.js';
import { GROUPS } from '../engine/taxonomy.js';
import { checkWeek, programById, suggestProgram, usualDays } from '../engine/programs.js';
import { DAYS, plural, weekdayShort } from './common.js';

export const check = sessions => checkWeek({ sessions, exMap: store.exMap(), params: store.params() });
export const usual = () => usualDays(store.get('training_log').map(l => l.date), localDate());
/** Ab wenigen Trainings lässt sich noch keine Gewohnheit ablesen. */
export const hasHabit = () => store.get('training_log').length >= 6;
const names = l => l.map(g => GROUPS[g]).join(', ');
const level = n => (n <= 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : 4);

/** Welcher Muskel an welchem Tag wie viele Sätze bekommt, rechts Summe und unteres Wochenziel. */
export function weekGrid(c) {
  const T = store.params().targets;
  return html`<table class="wg"><thead><tr><td></td>${WEEKDAYS.map(d => html`<th scope="col" aria-label="${DAYS[d]}">${weekdayShort(d)}</th>`)}<th scope="col">Woche</th></tr></thead>
    <tbody>${c.keys.map(g => { const m = c.matrix[g], ok = m.total >= T[g][0]; return html`<tr><th scope="row">${GROUPS[g]}</th>${m.days.map(n => html`<td><i class="hc l${level(n)}">${n ? fmt(n) : ''}</i></td>`)}<td class="wg-t ${ok ? 'ok' : ''}">${fmt(m.total)}<small> / ${T[g][0]}</small></td></tr>`; })}</tbody></table>`;
}

const RULES = {
  volume: ['Genug Sätze pro Muskel', 'Muskeln wachsen vor allem mit der Zahl anstrengender Sätze pro Woche. Rund zehn sind ein guter Richtwert, darüber bringt jeder weitere Satz weniger.',
    (r, c) => `${c.reached} von ${c.keys.length} Muskeln erreichen dein Wochenziel.${r.under.length ? ` Noch unter dem Ziel: ${names(r.under)}.` : ''}${r.over.length ? ` Mehr als nötig: ${names(r.over)}.` : ''}`],
  spread: ['Auf mehrere Tage verteilt', 'Je mehr Sätze ein Muskel in einer Einheit schon hatte, desto weniger bringt der nächste. An welchen Tagen du trainierst, ist dagegen zweitrangig.',
    r => (r.ok ? `Kein Muskel bekommt an einem Tag deutlich mehr als ${r.cap} Sätze.` : `Sehr viele Sätze an einem einzigen Tag: ${names(r.groups)}.`)],
  rest: ['Erholung dazwischen', 'Steht ein Muskel an einem Tag im Mittelpunkt, sollte er am nächsten Tag Pause haben. Das ist eine Faustregel.',
    r => (r.ok ? 'Kein Muskel ist an zwei Tagen hintereinander voll dran.' : `${[...new Map(r.close.map(x => [x.group, x])).values()].slice(0, 3).map(x => `${GROUPS[x.group]} am ${DAYS[x.from]} und gleich wieder am ${DAYS[x.to]}`).join('; ')}.`)],
  balance: ['Drücken und Ziehen im Gleichgewicht', 'Wer viel drückt, sollte ähnlich viel ziehen. Auch das ist eine Trainerregel.',
    r => `${fmt(r.push)} Sätze für Brust und vordere Schulter, ${fmt(r.pull)} für Rücken und hintere Schulter.`],
};
/** Passt die Zahl der Plantage zur tatsächlichen Häufigkeit? */
export function everyday(days) {
  if (!hasHabit()) return null;
  const u = usual(), n = fmt(u);
  return { ok: u >= days * 0.6, program: programById(suggestProgram(u)), text: `Vorgesehen sind ${plural(days, 'Tag', 'Tage')} pro Woche. In den letzten acht Wochen hast du im Schnitt an ${n} ${n === '1' ? 'Tag' : 'Tagen'} trainiert.` };
}
const mark = ok => html`<span class="rule-m ${ok ? 'ok' : ''}">${ok ? 'Erfüllt' : 'Prüfen'}</span>`;
export function rules(c, { why = false, current = null } = {}) {
  const e = everyday(c.days);
  return html`<div class="rules">${c.rules.map(r => { const [t, w, say] = RULES[r.key]; return html`<div class="rule"><div class="row-head"><b>${t}</b>${mark(r.ok)}</div>${why ? html`<p class="note">${w}</p>` : ''}<p>${say(r, c)}</p></div>`; })}
    ${e ? html`<div class="rule"><div class="row-head"><b>Passt zu deinem Alltag</b>${mark(e.ok)}</div>${why ? html`<p class="note">Ein Plan wirkt nur, soweit du ihn auch trainierst. Fallen viele Tage aus, fehlen einzelne Muskeln ganz.</p>` : ''}<p>${e.text}</p>${e.ok || e.program.id === current ? '' : html`<a class="link" href="#/programm/${e.program.id}">«${e.program.name}» ansehen</a>`}</div>` : ''}</div>`;
}

/** Stand der Woche und was ein Training dazugibt. rows: [{label, before, add, target}] */
export function goalBars(rows) {
  const max = Math.max(1, ...rows.map(r => Math.max(r.target[1], r.before + r.add))) * 1.02, p = v => `${+(v / max * 100).toFixed(1)}%`;
  return html`<div class="ranges">${rows.map(r => html`<div class="range"><span class="r-l">${r.label}</span><span class="r-v tnum"><small>${fmt(r.before)} auf</small> <b class="ahead">${fmt(r.before + r.add)}</b><small> / ${r.target.join('–')}</small></span>
    <span class="r-t" aria-hidden="true"><i class="band" style="left:${p(r.target[0])};width:${p(r.target[1] - r.target[0])}"></i>${r.before > 0 ? html`<i class="indirect" style="margin:0;width:${p(r.before)}"></i>` : ''}<i class="direct next-up" style="left:${p(r.before)};width:${p(r.add)}"></i></span></div>`)}</div>
    <div class="legend"><span class="key-indirect">schon trainiert</span><span class="key-ahead">dieses Training</span><span class="key-band">Wochenziel</span></div>`;
}

/** Doppelte Progression als Treppe: erst Wiederholungen, dann Gewicht. */
export function stairs([lo, hi]) {
  const mid = Math.round((lo + hi) / 2), S = [[24, lo], [24, mid], [24, hi], [24, hi], [26, lo], [26, mid], [26, hi]];
  return html`<div class="stairs" role="img" aria-label="Beispiel: mit 24 kg von ${lo} auf ${hi} Wiederholungen, einmal bestätigen, dann 26 kg mit ${lo} Wiederholungen">${S.map(([w, r]) => html`<div><b class="tnum">${r}</b><i class="${w > 24 ? 'more' : ''}" style="height:${Math.round(r / hi * 84)}px"></i></div>`)}<span style="grid-column:1 / 5">24 kg</span><span style="grid-column:5 / 8">26 kg</span></div>`;
}
