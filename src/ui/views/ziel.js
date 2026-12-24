// Ziele: #/ziel/neu wählt die Übung, #/ziel/<id>/setzen den Wert, #/ziel/<id> zeigt Prognose und Szenarien.
import { html, render, on, icon, sheet, toast } from '../dom.js';
import { store } from '../../core/app-store.js';
import { setsOf } from '../../core/coach.js';
import { fanChart, dateLabel } from '../charts.js';
import { trackedExercises } from '../../engine/analytics.js';
import { goalStep, suggestGoal } from '../../engine/forecast.js';
import { addDays, fmt, localDate } from '../../engine/util.js';
import { go, redirect, thumb } from '../common.js';
import { chanceText, etaOf, HORIZON, horizonLabel, outlook, saveGoal, unitOf, whyNot } from '../goals.js';

let root, off, stop, id, edit, value;
const top = (title, extra = '') => html`<header class="top sub"><button class="icon-btn" data-act="back" aria-label="Zurück">${icon('back')}</button><h1>${title}</h1>${extra}</header>`;
const chart = (o, goal) => {
  stop?.();
  const el = root.querySelector('#fan');
  stop = el && fanChart(el, { points: o.a.allPoints, fc: o.fc, goal, weeks: HORIZON(), label: `${o.ex.name}: Verlauf und Prognose bis ${horizonLabel()}`, format: v => fmt(v, 0), digits: o.a.meta.digits });
};

function drawPick() {
  const list = trackedExercises({ exercises: store.exercises(), sets: store.get('set_log') }).filter(t => !store.setting('archived', []).includes(t.ex.id)).sort((a, b) => b.sessions - a.sessions).map(t => outlook(t.ex, null)).filter(Boolean);
  const ready = list.filter(o => o.fc.ok), soon = list.filter(o => !o.fc.ok && o.fc.reason === 'few').slice(0, 5);
  render(root, html`${top('Neues Ziel')}
    ${ready.length ? html`<p class="lead">Für welche Übung?</p><div class="list">${ready.map(o => html`<a class="item" href="#/ziel/${o.ex.id}/setzen">${thumb(o.ex)}<span class="grow"><span class="t">${o.ex.name}</span><span class="s" style="display:block">heute rund ${fmt(o.fc.level, 0)} ${unitOf(o.a)}</span></span></a>`)}</div>`
    : html`<div class="empty"><strong>Noch zu wenig Daten</strong>Eine Prognose braucht mindestens sechs Trainings mit derselben Übung, verteilt über mindestens vier Wochen.</div>`}
    ${soon.length ? html`<section class="block"><h2>Bald möglich</h2><div class="list">${soon.map(o => html`<div class="item"><span class="grow"><span class="t">${o.ex.name}</span><span class="s" style="display:block">${o.fc.need === 1 ? 'noch 1 Training' : `noch ${o.fc.need} Trainings`}</span></span></div>`)}</div></section>` : ''}`);
}

function drawEdit(o) {
  const { a, fc, ex } = o;
  if (!fc.ok) { render(root, html`${top('Neues Ziel')}<div class="empty"><strong>${ex.name}</strong>${whyNot(fc)}</div>`); return; }
  value ??= (o.reached ? null : o.goal?.value) ?? suggestGoal({ fc, record: a.record, metric: a.metric, weeks: HORIZON() });
  render(root, html`${top(ex.name)}
    <p class="note">${a.metric === 'e1rm' ? 'Geschätztes Maximum für eine Wiederholung' : a.meta.label}, heute rund ${fmt(fc.level, 0)} ${unitOf(a)}</p>
    <div class="time-set goal-set"><button class="icon-btn" data-act="step" data-d="-1" aria-label="Ziel verringern">${icon('minus')}</button><div aria-live="polite"><b class="num" id="gv"></b><span>${unitOf(a)}</span></div><button class="icon-btn" data-act="step" data-d="1" aria-label="Ziel erhöhen">${icon('plus')}</button></div>
    <p>Voraussichtlich erreicht</p><b class="ahead when" id="eta"></b><p class="note" id="chance"></p><div id="fan"></div>
    <button class="btn primary big" style="margin-top:24px" data-act="save">Ziel speichern</button>`);
  update(o);
}
function update(o) {
  root.querySelector('#gv').textContent = fmt(value, 0);
  root.querySelector('#eta').textContent = etaOf(o.fc, value).text;
  root.querySelector('#chance').textContent = `Chance im ${horizonLabel()}: ${chanceText(o.fc.chance(value, HORIZON()))}`;
  chart(o, value);
}

/** Ein Hinweis in Worten: Wie stark er das Datum verschiebt, lässt sich nicht seriös beziffern. */
function advice({ a }) {
  const n = a.allSessions.filter(s => s.date > addDays(localDate(), -56)).length / 8;
  if (n < 1.5) return `Trainiere die Übung häufiger, am besten zweimal pro Woche. In den letzten acht Wochen war es im Schnitt ${fmt(n)}-mal.`;
  if (a.stagnation.active) return `Seit ${a.stagnation.sessions} Einheiten gab es keinen neuen Bestwert. Ein bis zwei zusätzliche Sätze oder eine verwandte Übung können helfen.`;
  return 'Du trainierst die Übung oft genug. Bleib dabei und steigere zuerst die Wiederholungen, dann das Gewicht.';
}
function drawGoal(o) {
  const { a, fc, goal, ex } = o, u = unitOf(a), menu = html`<button class="icon-btn" data-act="menu" aria-label="Ziel ändern oder entfernen">${icon('more')}</button>`;
  if (!goal) { history.replaceState(null, '', `#/ziel/${ex.id}/setzen`); edit = true; value = null; drawEdit(o); return; } // zum Beispiel auf einem anderen Gerät entfernt
  const head = o.reached ? html`<p class="goal-lead">Dein Ziel von ${fmt(goal.value, 0)} ${u} hast du erreicht</p><b class="when">am ${dateLabel(o.reached, true)}</b><button class="btn" style="width:100%;margin-top:16px" data-act="edit">Neues Ziel setzen</button>`
    : fc.ok ? html`<p class="goal-lead">Dein Ziel von ${fmt(goal.value, 0)} ${u} ${o.eta.weeks == null ? 'ist' : 'erreichst du voraussichtlich'}</p><b class="ahead when">${o.eta.text}</b><p class="note">Chance im ${horizonLabel()}: ${chanceText(fc.chance(goal.value, HORIZON()))}</p>`
      : html`<p class="goal-lead">Dein Ziel: ${fmt(goal.value, 0)} ${u}</p><p class="note">${whyNot(fc)}</p>`;
  const s = fc.ok && fc.at(HORIZON()), tile = (l, v, c = '') => html`<div><span class="muted small">${l}</span><b class="num ${c}">${fmt(v, 0)}<small>${a.meta.unit}</small></b></div>`;
  render(root, html`${top(ex.name, menu)}${head}
    ${fc.ok ? html`<div id="fan"></div><section class="block"><h2>Im ${horizonLabel()}</h2><div class="scen">${tile('Vorsichtig', s.low)}${tile('Erwartet', s.mid, 'ahead')}${tile('Stark', s.high)}</div><p class="note" style="margin-top:12px">An etwa 8 von 10 Trainingstagen dürfte dein Wert zwischen «Vorsichtig» und «Stark» liegen.</p></section>
    <section class="block"><h2>Was am meisten hilft</h2><p>${advice(o)}</p></section>` : ''}
    <div class="cols" style="margin-top:24px"><button class="btn" data-act="how">Berechnung</button><a class="btn" href="#/analyse/uebung/${ex.id}">Verlauf ansehen</a></div>`);
  if (fc.ok) chart(o, goal.value);
}
function draw() {
  stop?.(); stop = null;
  if (id === 'neu') { drawPick(); return; }
  const ex = store.exMap().get(id), o = ex && outlook(ex, edit && !store.setting('goals', {})[id] ? null : undefined);
  if (!o) { render(root, html`${top('Ziel')}<div class="empty"><strong>Für diese Übung gibt es keine Prognose</strong>Möglich ist sie für Gewicht, Wiederholungen mit dem Körpergewicht und Haltezeit.</div>`); return; }
  if (edit) drawEdit(o); else drawGoal(o);
}
const cur = () => { const ex = store.exMap().get(id); return ex && outlook(ex); };

const H = {
  back: () => (history.length > 1 ? history.back() : go('analyse')),
  step: el => { const o = cur(); if (!o) { draw(); return; } const s = goalStep(o.a.metric), v = Math.min(1000, Math.max(Math.floor(o.fc.level / s) * s + s, value + s * +el.dataset.d)); if (v !== value) { value = v; update(o); } },
  save: () => {
    const { a } = cur() || {}; if (!a) { draw(); return; }
    saveGoal(id, { value, metric: a.metric, load: a.load, start: a.latest.value, at: addDays(localDate(), a.allPoints.some(p => p.date === localDate() && p.value >= value) ? 1 : 0) });
    history.replaceState(null, '', `#/ziel/${id}`); edit = false; draw(); toast('Ziel gespeichert');
  },
  edit: () => redirect(`ziel/${id}/setzen`),
  menu: () => {
    const s = sheet({ title: 'Ziel', content: html`<div class="menu"><button data-act="edit">Zielwert ändern</button><button class="bad" data-act="rm">Ziel entfernen</button></div>`, handlers: {
      edit: () => { s.close(); redirect(`ziel/${id}/setzen`); },
      rm: () => { s.close(); const old = store.setting('goals', {})[id], ex = id; off?.(); off = null; saveGoal(ex, null); go('analyse'); toast('Ziel entfernt', { label: 'Rückgängig', run: () => saveGoal(ex, old) }); },
    } });
  },
  how: () => sheet({ title: 'So wird gerechnet', content: html`<div class="explain"><p>Die App nimmt deinen Verlauf der letzten sechs Monate und bestimmt, wie schnell du dich steigerst. Bei wenigen Trainings mischt sie einen vorsichtigen Durchschnittswert dazu.</p><p>Der Zuwachs flacht mit der Zeit ab, weil Fortschritte mit wachsender Kraft langsamer werden.</p><p>Die Bandbreite enthält deine normalen Schwankungen von Tag zu Tag und die Unsicherheit über dein Tempo. Sie gilt, wenn du ähnlich weitertrainierst. Verletzungen und Pausen kann sie nicht vorhersehen.</p><p class="note">Dies ist eine statistische Schätzung.</p></div>` }),
};
export default {
  mount(el, [p, mode]) {
    root = el; id = p || 'neu'; edit = mode === 'setzen'; value = null; draw(); on(root, H);
    off = store.on(w => { if (['sync', 'set_log', 'exercises', 'user_settings'].includes(w) && !(edit && root.querySelector('#gv'))) draw(); });
  },
  unmount() { off?.(); stop?.(); stop = null; },
};
