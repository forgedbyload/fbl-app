// Startseite: was steht heute an, wie viel Zeit ist da, wie läuft die Woche.
import { html, render, on, icon, sheet } from '../dom.js';
import { store } from '../../core/app-store.js';
import { startWorkout, active } from '../active.js';
import { agenda, sessionMinutes, setsOf, week } from '../../core/coach.js';
import { modeTag, MODES, go, dateLong, plural, DAYS, weekdayShort, thumb } from '../common.js';
import { localDate } from '../../engine/util.js';
import { GROUPS } from '../../engine/taxonomy.js';
import { weeklyVolume } from '../../engine/volume.js';
import { weekStart, addDays, fmt } from '../../engine/util.js';
import { analyzeExercise, fmtMetric, METRICS } from '../../engine/analytics.js';
import { sparkline } from '../charts.js';
import { statusLine } from './einstellungen.js';

let root, off;
const TIMES = [20, 30, 45, 60];

function mainBlock(a) {
  const s = a.main, today = localDate();
  if (active.draft) return '';
  if (!s) return html`<div class="empty"><strong>Noch kein Plan für Woche ${a.week}</strong>Lege Sessions im Plan an oder lass dir unten ein Training für deine Zeit zusammenstellen.</div>`;
  const doneToday = a.done.filter(w => w.date === today).length;
  const when = a.today.includes(s) ? 'Heute geplant' : a.missed.includes(s) ? `Von ${DAYS[s.weekday]} offen` : a.next.includes(s) ? `Geplant für ${DAYS[s.weekday]}` : 'Diese Woche schon erledigt';
  const list = (s.exercise_ids || []).map(c => store.exMap().get(c.exercise_id || c)).filter(Boolean);
  return html`<section class="today"><a href="#/plan/${s.id}"><p class="when">${doneToday ? 'Heute schon trainiert. ' : ''}${when}</p><h2>${(s.title || '').replace(/^[^,]+,\s*/, '') || 'Session'}</h2>
    <p class="what">${MODES[s.dup_mode]}, rund ${sessionMinutes(s)} Minuten. ${list.map(e => e.name).join(', ')}</p></a>
    <button class="btn primary big" data-act="start" data-id="${s.id}">Training starten</button></section>`;
}
const chooser = () => html`<section class="block"><h2>Training nach Zeit</h2><div class="cols">${TIMES.map(m => html`<button class="btn time" data-act="time" data-m="${m}" aria-label="${m} Minuten">${m}</button>`)}</div><p class="note" style="margin-top:8px">Minuten wählen, die App stellt die Übungen zusammen.</p></section>`;

function weekBlock(a) {
  const t = localDate();
  return html`<section class="block"><div class="row-head"><h2>Woche ${a.week}</h2><span class="note">${a.plan.filter(s => a.done.some(w => w.session_id === s.id)).length} von ${plural(a.plan.length, 'Session', 'Sessions')}</span></div>
    <div class="week">${a.days.map(d => html`<div class="day ${d.date === t ? 'now' : ''}"><span>${weekdayShort(d.day)}</span><i role="img" class="${d.done.length ? 'is-done' : d.planned.length ? 'is-plan' : 'is-free'}" aria-label="${d.done.length ? 'trainiert' : d.planned.length ? 'geplant' : 'frei'}">${d.done.length ? icon('check', 16) : ''}</i></div>`)}</div></section>`;
}
function pinBlock() {
  const pins = store.setting('pins', []).map(id => store.exMap().get(id)).filter(Boolean);
  if (!pins.length) return html`<section class="block"><h2>Angeheftete Übungen</h2><p class="note">Hefte Übungen an, um ihren Fortschritt hier zu sehen.</p><a class="link" href="#/analyse/fortschritt">Übungen auswählen</a></section>`;
  return html`<section class="block"><h2>Angeheftete Übungen</h2><div class="list">${pins.map(ex => {
    const r = analyzeExercise({ ex, sets: setsOf(ex.id), params: store.params(), now: localDate(), periodDays: 180 });
    const pts = r.series?.points || r.points || [], last = pts.at(-1);
    return html`<a class="item" href="#/analyse/uebung/${ex.id}"><span class="grow"><span class="t">${ex.name}</span><span class="s" style="display:block">${last ? `${METRICS[r.metric]?.label}${METRICS[r.metric]?.unit === 'kg' && /_2x$/.test(ex.m.load || '') ? ' pro Hantel' : ''}` : 'Noch keine Werte'}</span></span>${pts.length > 1 ? sparkline(pts.map(p => p.value)) : ''}${last ? html`<span class="num">${fmtMetric(r.metric, last.value)}</span>` : ''}</a>`;
  })}</div></section>`;
}
function muscleBlock() {
  const from = weekStart(localDate()), p = store.params();
  const v = weeklyVolume({ sets: store.get('set_log'), exMap: store.exMap(), from, to: addDays(from, 6), params: p });
  const rows = Object.keys(GROUPS).filter(g => (p.priorities[g] ?? 1) > 0).map(g => ({ g, total: v[g].total, min: p.targets[g][0] })).sort((a, b) => (b.min - b.total) / b.min - (a.min - a.total) / a.min);
  const open = rows.filter(r => r.total < r.min).slice(0, 3);
  return html`<section class="block"><div class="row-head"><h2>Offen diese Woche</h2><a class="link small" href="#/analyse/muskeln">Alle</a></div>
    <div class="stack" style="gap:16px;margin-top:8px">${!open.length ? html`<p class="note">Alle Wochenziele sind erreicht.</p>` : open.map(r => html`<div class="muscle"><div class="row-head"><span>${GROUPS[r.g]}</span><span class="muted small">${fmt(r.total)} von ${r.min} Sätzen</span></div><div class="meter"><i style="width:${Math.min(100, r.total / r.min * 100)}%"></i></div></div>`)}</div></section>`;
}
function draw() {
  const a = agenda();
  render(root, html`<header class="top"><h1>Heute</h1>${statusLine()}<a class="icon-btn" href="#/einstellungen" aria-label="Einstellungen">${icon('gear')}</a></header>
    ${mainBlock(a)}${active.draft ? '' : chooser(a)}${weekBlock(a)}
    ${active.draft ? '' : html`<section class="cols" style="margin-top:32px"><button class="btn" data-act="templates">Vorlagen</button><button class="btn" data-act="free">Leeres Training</button></section>`}
    ${pinBlock()}${muscleBlock()}`);
}
export default {
  mount(el) {
    root = el; draw();
    on(root, {
      start: b => startWorkout({ session: store.byId('sessions', b.dataset.id) }),
      time: b => go(`generator?min=${b.dataset.m}`),
      free: () => startWorkout({ items: [], mode: 'hyper', title: 'Freies Training', source: 'free' }),
      templates: () => {
        const all = store.get('sessions'), group = (t, l) => (l.length ? html`<h3 class="h2" style="margin-top:16px">${t}</h3><div class="list">${l.map(s => html`<button class="item" data-act="go" data-id="${s.id}"><span class="grow"><span class="t">${s.title || 'Ohne Titel'}</span><span class="s" style="display:block">rund ${sessionMinutes(s)} Min.</span></span>${modeTag(s.dup_mode)}</button>`)}</div>` : '');
        const s = sheet({ title: 'Training wählen', content: html`<button class="item" data-act="programs"><span class="grow"><span class="t">Programme ansehen</span><span class="s" style="display:block">Fertige Wochenpläne mit deinen Übungen</span></span></button>${group('Eigene Vorlagen', all.filter(x => x.week === 'TEMPLATE'))}${group('Woche A', all.filter(x => x.week === 'A'))}${group('Woche B', all.filter(x => x.week === 'B'))}${group('Archiv', all.filter(x => x.week === 'ARCHIVE'))}`, handlers: { programs: () => { s.close(); go('plan/vorlagen'); }, go: b => { s.close(); startWorkout({ session: store.byId('sessions', b.dataset.id) }); } } });
      },
    });
    off = [store.on(w => { if (w !== 'status' || !root.contains(document.activeElement)) draw(); }), active.on(w => { if (w === 'end') draw(); })];
  },
  unmount() { off?.forEach(f => f()); },
};
