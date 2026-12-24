// Ansicht «Analyse»: Fortschritt je Übung, Wochenvolumen je Muskelgruppe, Trainingsverlauf.
// Alle Zahlen kommen aus src/engine – hier wird nur dargestellt.
import { store } from '../../core/app-store.js';
import { recommendFor, workouts as grouped } from '../../core/coach.js';
import { analyzeExercise, fmtMetric, METRICS, personalRecords, suggestPins, thin, trackedExercises, workoutHistory } from '../../engine/analytics.js';
import { GROUPS, GROUP_KEYS, loadFactor } from '../../engine/taxonomy.js';
import { addDays, daysBetween, fmt, groupBy, localDate, weekdayOf, weekStart } from '../../engine/util.js';
import { findings, isWorkSet, recovery, volumeStatus, weekHistory, weeklyVolume } from '../../engine/volume.js';
import { areaTrend, balanceBars, calendarHeat, columnChart, dateLabel, fanSvg, lineChart, monthLabel, muscleHeat, ramp, rangeBars } from '../charts.js';
import { buzz, html, icon, on, render, settled, sheet, toast } from '../dom.js';
import { goals, HORIZON, horizonLabel, outlook, unitOf } from '../goals.js';
import { fillShare, muscleMap } from '../musclemap.js';

const TABS = [['ueberblick', 'Überblick'], ['fortschritt', 'Fortschritt'], ['muskeln', 'Muskeln'], ['verlauf', 'Verlauf']];
const PERIODS = [[91, '3 M'], [182, '6 M'], [365, '1 J'], [0, 'Alles']];
const PAGE = 40, OVERVIEW = 182;

let root, off, cleanup = [], state;

const pins = () => store.setting('pins', []);
const go = hash => settled(() => { location.hash = hash; });
const ago = date => { const d = daysBetween(date, localDate()); return d <= 0 ? 'heute' : d === 1 ? 'gestern' : `vor ${d} Tagen`; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** «+3.6 kg», «stabil»; bei Unterstützung ist weniger besser, darum zusätzlich in Worten. */
function change(a, short = false) {
  const p = a.progress;
  if (!p) return null;
  if (p.verdict === 'flat') return 'stabil';
  const d = Math.abs(p.abs) < 10 ? Math.max(1, a.meta.digits) : a.meta.digits;
  return a.metric === 'assist' && !short ? `${fmt(Math.abs(p.abs), d)} kg ${p.abs < 0 ? 'weniger' : 'mehr'} Hilfe` : `${p.abs > 0 ? '+' : '−'}${fmt(Math.abs(p.abs), d)} ${a.meta.unit}`;
}
const perSide = a => loadFactor(a.load) === 2 && a.meta.unit === 'kg';
const title = a => `${a.meta.label}${a.metric === 'reps_at' ? ` mit ${fmt(a.refWeight)} kg` : ''}${perSide(a) ? `, pro ${a.load.startsWith('kettlebell') ? 'Kettlebell' : 'Hantel'}` : ''}`;

/** Kurzform für Listenzeilen: «1RM pro Hantel». */
const brief = a => `${a.meta.short === 'Wdh.' ? 'Wiederholungen' : a.meta.short === 'Hilfe' ? 'Unterstützung' : a.meta.short}${perSide(a) ? ` pro ${a.load.startsWith('kettlebell') ? 'Kettlebell' : 'Hantel'}` : ''}`;

/** Grosse Zahl mit kleiner Einheit. */
const big = (metric, v) => html`<b class="num">${fmt(v, METRICS[metric].digits)}<small>${METRICS[metric].unit}</small></b>`;

/** «36 kg × 8» – passend zur Tracking-Art. */
function setText(s, tracking) {
  if (tracking === 'time') return s.duration_seconds ? `${s.duration_seconds} s` : '–';
  const reps = s.reps ?? '–';
  if (tracking === 'bodyweight') return `${reps} Wdh.${s.weight_kg > 0 ? ` mit ${fmt(s.weight_kg)} kg` : ''}`;
  return `${s.weight_kg == null ? '–' : fmt(s.weight_kg)} kg × ${reps}`;
}
/** Sätze einer Einheit kurz: gleiche Gewichte zusammengefasst, «35 kg × 7, 7, 6». */
function setsText(sets, tracking) {
  if (tracking === 'time') return `${sets.map(s => s.duration_seconds ?? '–').join(', ')} s`;
  const runs = [];
  for (const s of sets) { const w = s.weight_kg || 0; if (runs.at(-1)?.w === w) runs.at(-1).r.push(s.reps ?? '–'); else runs.push({ w, r: [s.reps ?? '–'] }); }
  return runs.map(({ w, r }) => (w || tracking !== 'bodyweight' ? `${tracking === 'bodyweight' ? '+' : ''}${fmt(w)} kg × ${r.join(', ')}` : `${r.join(', ')} Wdh.`)).join('  ');
}
/* ── Rahmen ────────────────────────────────────────────── */

const header = active => html`<header class="top"><h1>Analyse</h1>
    <button class="icon-btn" data-act="info" aria-label="Wie die Werte berechnet werden">${icon('note')}</button></header>
  <div class="seg" role="tablist">${TABS.map(([k, label]) => html`<button role="tab" data-act="tab" data-key="${k}" aria-selected="${k === active}">${label}</button>`)}</div>`;

function draw() {
  cleanup.forEach(f => f());
  cleanup = [];
  if (state.exId) return drawExercise();
  if (state.tab === 'muskeln') return drawMuscles();
  if (state.tab === 'verlauf') return drawHistory();
  if (state.tab === 'fortschritt') return drawProgress();
  return drawOverview();
}

/* ── Überblick ─────────────────────────────────────────── */

const CAL_WEEKS = 18, UPPER = ['chest', 'back', 'front_delts', 'side_delts', 'rear_delts', 'biceps', 'triceps'], LOWER = ['quads', 'hamstrings', 'glutes', 'calves'];

function drawOverview() {
  const exercises = store.exercises(), exMap = store.exMap(), params = store.params(), today = localDate();
  const sets = store.get('set_log').filter(s => s.session_date <= today), work = sets.filter(isWorkSet);
  if (!work.length) {
    render(root, html`${header('ueberblick')}<div class="empty"><strong>Noch keine Trainingsdaten</strong>Nach dem ersten Training erscheinen hier Kalender, Muskeln und Kraftkurven.</div>`);
    return;
  }
  const perDay = new Map(), monday = weekStart(today), from = addDays(monday, -7 * (CAL_WEEKS - 1));
  for (const s of work) perDay.set(s.session_date, (perDay.get(s.session_date) || 0) + 1);
  const weeks = Array.from({ length: 12 }, (_, i) => ({ start: addDays(monday, -7 * (11 - i)), value: 0, days: 0 }));
  for (const [d, n] of perDay) { const w = weeks[11 - Math.round(daysBetween(weekStart(d), monday) / 7)]; if (w) { w.value += n; w.days++; } }
  const now = weeks[11], before = k => fmt(weeks.slice(7, 11).reduce((a, w) => a + w[k], 0) / 4, k === 'days' ? 1 : 0);
  const hist = weekHistory({ sets, exMap, weeks: 8, now: new Date(), params }), v = hist.at(-1).volume;
  const month = weeklyVolume({ sets, exMap, from: addDays(today, -27), to: today, params }), tot = l => l.reduce((a, g) => a + month[g].total, 0);
  const shown = GROUP_KEYS.filter(g => (params.priorities[g] ?? 1) > 0), hit = w => shown.filter(g => ['ok', 'over'].includes(volumeStatus(w[g].total, params.targets[g]))).length;
  const list = (pins().length ? pins().map(id => exMap.get(id)).filter(Boolean) : suggestPins({ exercises, sets })).slice(0, 6);
  const tile = (n, label, extra, of = '') => html`<div><b class="num">${n}${of ? html`<small>${of}</small>` : ''}</b><span>${label}</span><span class="muted">${extra}</span></div>`;
  render(root, html`${header('ueberblick')}
    <section class="block first"><h2>Diese Woche</h2><div class="tiles">${tile(now.days, now.days === 1 ? 'Trainingstag' : 'Trainingstage', `sonst ${before('days')}`)}${tile(now.value, 'Sätze', `sonst ${before('value')}`)}${tile(hit(v), 'Muskeln im Ziel', `letzte Woche ${hit(hist.at(-2).volume)}`, `von ${shown.length}`)}</div></section>
    ${goalBlock()}
    <section class="block"><h2>Trainingskalender</h2>${calendarHeat({ days: perDay, from, weeks: CAL_WEEKS, today, selected: state.day })}
      ${state.day && perDay.has(state.day) ? dayLine(state.day, params, exMap) : ramp('frei', 'viele Sätze')}</section>
    <section class="block"><h2>Sätze pro Woche</h2><div id="weeks"></div></section>
    ${list.length ? html`<section class="block"><div class="row-head"><h2>Kraft und Leistung</h2><a class="link small" href="#/analyse/fortschritt">Alle Übungen</a></div>${trendCards(list, groupBy(sets, s => s.exercise_id), params)}</section>` : ''}
    <section class="block"><div class="row-head"><h2>Muskeln, letzte 8 Wochen</h2><a class="link small" href="#/analyse/muskeln">Körperkarte</a></div>
      ${muscleHeat({ heads: hist.map((w, i) => (i % 2 ? `${+w.start.slice(8)}.${+w.start.slice(5, 7)}.` : '')), rows: shown.map(g => ({ key: g, label: GROUPS[g], values: hist.map(w => fillShare(w.volume[g].total, params.targets[g])), text: `in ${hist.filter(w => w.volume[g].total >= params.targets[g][0]).length} von 8 Wochen im Ziel` })) })}
      ${ramp('nichts', 'Ziel erreicht')}</section>
    <section class="block"><h2>Balance, letzte 4 Wochen</h2>
      ${balanceBars([{ a: 'Drücken', b: 'Ziehen', left: tot(['chest', 'front_delts']), right: tot(['back', 'rear_delts']) }, { a: 'Oberkörper', b: 'Beine', left: tot(UPPER), right: tot(LOWER) }])}
      <p class="note">Sätze, Nebenmuskeln anteilig. Drücken umfasst Brust und vordere Schulter, Ziehen Rücken und hintere Schulter.</p></section>`);
  cleanup.push(columnChart(root.querySelector('#weeks'), { weeks, height: 170, format: fmt, label: 'Sätze pro Woche' }));
}
/** Alle Ziele mit Prognose. */
function goalBlock() {
  const list = goals(), open = list.filter(o => !o.reached && o.fc.ok), hit = open.filter(o => o.eta.weeks != null && o.eta.weeks <= HORIZON()).length;
  if (!list.length) return html`<section class="block"><h2>Ausblick</h2><p class="note">Setze dir ein Ziel für eine Übung. Die App schätzt, wann du es erreichst.</p><a class="btn" style="margin-top:12px" href="#/ziel/neu">Ziel setzen</a></section>`;
  return html`<section class="block"><div class="row-head"><h2>Ausblick</h2><a class="link small" href="#/ziel/neu">Neues Ziel</a></div>
    ${open.length > 1 ? html`<p>Bis ${horizonLabel()} erreichst du voraussichtlich <b class="ahead">${hit} von ${open.length}</b> offenen Zielen.</p>` : ''}
    <div class="list">${list.map(o => html`<a class="item goal-row" href="#/ziel/${o.ex.id}"><span class="grow"><span class="t">${o.ex.name}</span><span class="s">Ziel ${fmt(o.goal.value, 0)} ${unitOf(o.a)}</span><span class="s ${o.reached ? 'done' : 'ahead'}">${o.reached ? `erreicht am ${dateLabel(o.reached)}` : o.fc.ok ? o.eta.text : 'noch keine Prognose'}</span></span>${o.fc.ok ? fanSvg({ points: o.a.allPoints, fc: o.fc, goal: o.goal.value, weeks: HORIZON(), width: 112, height: 60, mini: true, label: 'Verlauf und Prognose' }) : ''}</a>`)}</div></section>`;
}
function dayLine(date, params, exMap) {
  return html`<div class="list cal-info">${grouped().filter(w => w.date === date).map(w => {
    const n = w.sets.filter(isWorkSet), names = [...new Set(n.map(s => exMap.get(s.exercise_id)?.name).filter(Boolean))], m = n.find(s => s.dup_mode)?.dup_mode;
    return html`<a class="item" href="#/training/${w.key}"><span class="grow"><span class="t">${dateLabel(date)}${m ? `, ${params.modes[m]?.label || m}` : ''}, ${plural(n.length, 'Satz', 'Sätze')}</span><span class="s">${names.join(', ')}</span></span></a>`;
  })}</div>`;
}
/** Kacheln mit Kurve über sechs Monate. by: Map Übungs-ID → Sätze */
function trendCards(list, by, params) {
  return html`<div class="cards">${list.map(ex => {
    const a = analyzeExercise({ ex, sets: by.get(ex.id) || [], params, periodDays: OVERVIEW }), c = a.latest && a.points.length ? change(a, true) : null;
    return html`<a class="card" href="#/analyse/uebung/${ex.id}"><span class="c-n">${ex.name}</span>
      ${a.latest ? html`<span class="c-v">${big(a.metric, a.latest.value)}</span><span class="c-s">${brief(a)}</span><span class="c-s ${a.progress?.verdict === 'up' ? 'up' : ''}">${c || ago(a.latest.date)}</span>${areaTrend(thin(a.points, a.meta.better, 20).map(p => p.value))}` : html`<span class="c-s">Noch keine Sätze</span>`}</a>`;
  })}</div>`;
}

/* ── Fortschritt: Übersicht ────────────────────────────── */

function drawProgress() {
  const exercises = store.exercises(), sets = store.get('set_log'), params = store.params();
  const tracked = trackedExercises({ exercises, sets });
  if (!tracked.length) {
    render(root, html`${header('fortschritt')}<div class="empty"><strong>Noch keine Trainingsdaten</strong>
      Sobald du Sätze protokollierst, erscheint hier der Verlauf jeder Übung.</div>`);
    return;
  }
  const exMap = store.exMap();
  const pinned = pins().map(id => exMap.get(id)).filter(Boolean);
  const suggested = pinned.length ? [] : suggestPins({ exercises, sets });
  render(root, html`${header('fortschritt')}
    <section class="block"><div class="row-head"><h2>Angeheftet</h2>${pinned.length ? html`<span class="note">6 Monate</span>` : ''}</div>
      ${pinned.length ? trendCards(pinned, new Map(tracked.map(t => [t.ex.id, t.sets])), params) : html`
        <p class="note">${suggested.length ? 'Deine häufigsten Übungen zum Anheften:' : 'Hefte unten Übungen an.'}</p>
        ${suggested.length ? html`<div class="chips pin-suggest">${suggested.map(ex => html`<button class="chip" data-act="pin" data-id="${ex.id}">${ex.name}</button>`)}</div>
          <button class="btn" data-act="pinAll" data-ids="${suggested.map(e => e.id).join()}">Alle anheften</button>` : ''}`}
    </section>
    <section class="block"><h2>Alle Übungen</h2>
      <input class="input" type="search" placeholder="Suchen" aria-label="Übung suchen" data-input="search" value="${state.q}">
      <div class="list search-list" id="ex-list">${exerciseRows(tracked)}</div></section>`);
}

function exerciseRows(tracked) {
  const q = state.q.trim().toLowerCase(), pinned = new Set(pins());
  const hits = tracked.filter(t => !q || t.ex.name.toLowerCase().includes(q));
  if (!hits.length) return html`<p class="empty">Keine protokollierte Übung heisst so.</p>`;
  return hits.map(({ ex, sessions, last }) => html`<div class="item">
    <a class="ex-link" href="#/analyse/uebung/${ex.id}"><span class="thumb">${store.thumb(ex.id) ? html`<img src="${store.thumb(ex.id)}" alt="" loading="lazy">` : icon('dumbbell')}</span>
      <span class="grow"><span class="t">${ex.name}</span><span class="s">${plural(sessions, 'Einheit', 'Einheiten')}, zuletzt ${ago(last)}</span></span></a>
    ${pinButton(ex, pinned.has(ex.id))}</div>`);
}
const pinButton = (ex, active) => html`<button class="icon-btn" data-act="pin" data-id="${ex.id}" aria-pressed="${String(active)}" aria-label="${ex.name} ${active ? 'lösen' : 'anheften'}">${icon('pin')}</button>`;

/* ── Fortschritt: einzelne Übung ───────────────────────── */

function drawExercise() {
  const ex = store.exMap().get(state.exId);
  if (!ex) {
    render(root, html`<header class="top sub"><button class="icon-btn" data-act="back" aria-label="Zurück">${icon('back')}</button><h1>Übung</h1></header>
      <div class="empty"><strong>Übung nicht gefunden</strong>Sie wurde vermutlich gelöscht.</div>`);
    return;
  }
  const sets = store.get('set_log').filter(s => s.exercise_id === ex.id), params = store.params();
  const a = analyzeExercise({ ex, sets, params, periodDays: state.period || null, load: state.load, metric: state.metric });
  const top = html`<header class="top sub"><button class="icon-btn" data-act="back" aria-label="Zurück">${icon('back')}</button>
    <h1>${ex.name}</h1>${pinButton(ex, pins().includes(ex.id))}</header>`;
  if (!a.allSessions.length) {
    render(root, html`${top}<div class="empty"><strong>Noch keine Sätze</strong>Nach dem ersten Training mit dieser Übung beginnt hier die Auswertung.</div>`);
    return;
  }
  const points = thin(a.points, a.meta.better);
  render(root, html`${top}
    ${a.loads.length > 1 ? html`<div class="chips scroll loads" role="group" aria-label="Gerät">${a.loads.map(l => html`<button class="chip" data-act="load" data-key="${l.key}" aria-pressed="${l.key === a.load}">${l.label}</button>`)}</div>` : ''}
    <div class="hero"><span class="h-l">${title(a)}</span><b class="num h-v"><span id="hv"></span><small>${a.meta.unit}</small></b><span class="h-c" id="hc" aria-live="polite"></span></div>
    ${points.length ? html`<div id="chart" class="${state.fade ? 'fade' : ''}"></div>` : html`<p class="empty">${a.sessions.length ? 'Für diese Kennzahl gibt es im Zeitraum keinen passenden Satz.' : 'In diesem Zeitraum nicht trainiert.'}</p>`}
    <div class="seg" role="group" aria-label="Zeitraum">${PERIODS.map(([d, l]) => html`<button data-act="period" data-days="${d}" aria-pressed="${state.period === d}">${l}</button>`)}</div>
    ${a.metrics.length > 1 ? html`<div class="chips metrics" role="group" aria-label="Kennzahl">${a.metrics.map(m => html`<button class="chip" data-act="metric" data-key="${m.key}" aria-pressed="${m.key === a.metric}">${m.short}</button>`)}</div>` : ''}
    ${a.hint ? html`<p class="note hint-line">${a.hint}</p>` : ''}
    ${recommendBlock(ex, a)}${outlookBlock(ex)}${recordsBlock(ex, sets, a, params)}${sessionsBlock(a, params)}`);

  const hv = root.querySelector('#hv'), hc = root.querySelector('#hc'), c = change(a), p = a.progress;
  const pctText = p?.pct != null && p.verdict !== 'flat' && a.metric !== 'assist' ? ` (${fmt(Math.abs(p.pct), 0)} %)` : '';
  const rest = c ? `${c === 'stabil' ? 'Stabil' : c + pctText} seit ${dateLabel(p.since, p.since.slice(0, 4) !== localDate().slice(0, 4))}` : ago(a.latest.date);
  const show = q => {
    hv.textContent = fmt((q || a.latest).value, a.meta.digits);
    hc.textContent = q ? `${dateLabel(q.date, true)}, ${setText(q.best, a.tracking)}${q.isPR ? ', Bestwert' : ''}` : rest;
    hc.classList.toggle('on', !q && p?.verdict === 'up');
    if (q && store.setting('haptics', true)) buzz(3);
  };
  show(null);
  const chart = root.querySelector('#chart');
  if (chart) cleanup.push(lineChart(chart, { points, label: `${ex.name}, ${a.meta.label}`, format: v => fmt(v, a.meta.digits), whole: a.meta.digits === 0, better: a.meta.better, to: state.period ? localDate() : null, onScrub: show }));
  state.fade = false;
}

function recommendBlock(ex, a) {
  const mode = a.allSessions.at(-1).mode || (ex.dup_modes || []).find(m => m !== 'flexibility') || 'hyper', r = recommendFor(ex, mode, a.load);
  if (!r || r.action === 'start') return '';
  const reps = Array.isArray(r.reps) ? r.reps.join('–') : r.reps;
  const goal = a.tracking === 'time' ? (r.seconds ? `${r.seconds} s` : null) : r.weight ? `${fmt(r.weight)} kg × ${reps ?? '–'}` : reps ? `${reps} Wdh.` : null;
  return goal ? html`<section class="block next"><h2>Nächstes Mal</h2><b class="num ahead">${goal}</b><p class="note">${r.reason}</p></section>` : '';
}

function outlookBlock(ex) {
  const o = outlook(ex); if (!o || (!o.goal && !o.fc.ok)) return '';
  const u = unitOf(o.a);
  return html`<section class="block next"><h2>Ausblick</h2>${o.goal ? html`<b class="num ${o.reached ? '' : 'ahead'}">${o.reached ? `Ziel erreicht am ${dateLabel(o.reached)}` : o.eta?.text || 'Noch keine Prognose'}</b><p class="note">Ziel: ${fmt(o.goal.value, 0)} ${u}</p><a class="link" href="#/ziel/${ex.id}">Prognose und Szenarien</a>`
    : html`<b class="num ahead">rund ${fmt(o.fc.at(HORIZON()).mid, 0)} ${o.a.meta.unit}</b><p class="note">Erwarteter Stand im ${horizonLabel()}, wenn du so weitertrainierst.</p><a class="link" href="#/ziel/${ex.id}/setzen">Ziel setzen</a>`}</section>`;
}

function recordsBlock(ex, sets, a, params) {
  const { records, repRecords } = personalRecords({ ex, sets, load: a.load, params });
  const year = d => dateLabel(d, d.slice(0, 4) !== localDate().slice(0, 4));
  return html`<section class="block"><h2>Bestleistungen</h2>
    <div class="list">${records.map(r => html`<div class="item rec"><span class="grow"><span class="t">${r.label}</span><span class="s">${year(r.date)}${r.set ? `, ${setText(r.set, a.tracking)}` : ''}</span></span>${big(r.key, r.value)}</div>`)}</div>
    ${repRecords.length > 1 ? html`<details class="more"><summary>Wiederholungen je Gewicht</summary><div class="reps-at">${repRecords.slice(0, 8).map(r => html`<span>${fmt(r.weight)} kg</span><b class="tnum">${r.reps}</b><span class="muted">${year(r.date)}</span>`)}</div></details>` : ''}</section>`;
}

/** Einheiten als Liste; zugleich die Tabellenansicht zum Diagramm. */
function sessionsBlock(a, params) {
  const list = [...a.sessions].reverse(), shown = list.slice(0, state.limit);
  if (!list.length) return '';
  const ids = new Map(), first = new Set(shown.map(s => s.sets[0].id));
  for (const w of grouped()) for (const s of w.sets) if (first.has(s.id)) ids.set(s.id, w.key);
  const pts = new Map(a.points.map(p => [p.key, p]));
  return html`<section class="block"><h2>Einheiten</h2><div class="list">${shown.map(s => { const p = pts.get(s.key); return html`<a class="item sess" href="#/training/${ids.get(s.sets[0].id)}">
      <span class="grow"><span class="t">${dateLabel(s.date, true)}${s.mode ? html`<span class="muted">${params.modes[s.mode]?.label || s.mode}</span>` : ''}</span><span class="s tnum">${setsText(s.sets, a.tracking)}</span></span>
      ${p ? html`<span class="tnum sv${p.isPR ? ' pr' : ''}">${fmtMetric(a.metric, p.value)}${p.isPR ? html`<span class="s">Bestwert</span>` : ''}</span>` : ''}</a>`; })}</div>
    ${list.length > shown.length ? html`<button class="btn" data-act="more">Ältere anzeigen</button>` : ''}</section>`;
}

/* ── Muskeln ───────────────────────────────────────────── */

function muscleRange() {
  const today = localDate();
  if (state.rolling) return { from: addDays(today, -6), to: today, label: 'Letzte 7 Tage' };
  const from = addDays(weekStart(today), -7 * state.weeksBack), to = addDays(from, 6);
  return { from, to, label: state.weeksBack === 0 ? 'Diese Woche' : state.weeksBack === 1 ? 'Letzte Woche' : `${dateLabel(from)} bis ${dateLabel(to)}` };
}
const sinceText = h => (h < 36 ? `vor ${Math.max(1, Math.round(h))} Std.` : `vor ${Math.round(h / 24)} Tagen`);

function muscleData() {
  const sets = store.get('set_log'), exMap = store.exMap(), params = store.params(), range = muscleRange();
  const vol = weeklyVolume({ sets, exMap, from: range.from, to: range.to, params });
  const groups = Object.fromEntries(GROUP_KEYS.map(k => {
    const v = vol[k] || { direct: 0, indirect: 0, total: 0, sessions: 0 };
    return [k, { ...v, key: k, label: GROUPS[k], target: params.targets[k], status: volumeStatus(v.total, params.targets[k]) }];
  }));
  return { sets, exMap, params, range, groups };
}

function drawMuscles() {
  const { sets, exMap, params, range, groups } = muscleData();
  const current = state.rolling || state.weeksBack === 0;
  const tired = !current ? [] : Object.entries(recovery({ sets, exMap, now: new Date(), params })).filter(([, r]) => r.readiness < 0.95).sort((a, b) => a[1].readiness - b[1].readiness);
  const notes = current ? findings({ sets, exMap, sessions: store.get('sessions'), now: new Date(), params }) : [];
  const reached = GROUP_KEYS.filter(k => ['ok', 'over'].includes(groups[k].status)).length;
  render(root, html`${header('muskeln')}
    <div class="week-nav">
      ${state.rolling ? '' : html`<button class="icon-btn" data-act="week" data-step="1" aria-label="Woche davor">${icon('back')}</button>`}
      <div class="grow"><strong>${range.label}</strong><span class="muted small">${reached} von ${GROUP_KEYS.length} im Ziel</span></div>
      ${state.rolling ? '' : html`<button class="icon-btn flip" data-act="week" data-step="-1" aria-label="Woche danach" ${state.weeksBack === 0 ? 'disabled' : ''}>${icon('back')}</button>`}
      <button class="chip" data-act="rolling" aria-pressed="${String(state.rolling)}">7 Tage</button></div>
    ${muscleMap(groups)}
    <section class="block"><div class="row-head"><h2>Sätze pro Woche</h2><button class="link small" data-act="targets">Ziele ändern</button></div>
      ${rangeBars(Object.values(groups), { format: fmt })}
      <div class="legend"><span class="key-direct">direkt</span><span class="key-indirect">indirekt</span><span class="key-band">Zielbereich</span></div></section>
    ${notes.length ? html`<section class="block"><h2>Auffällig</h2><ul class="findings">${notes.slice(0, 3).map(n => html`<li>${n.text}</li>`)}</ul></section>` : ''}
    ${tired.length ? html`<section class="block"><h2>Noch in Erholung</h2><div class="list">${tired.map(([k, r]) => html`<button class="item recov" data-act="group" data-key="${k}">
        <span class="grow"><span class="t">${GROUPS[k]}</span><span class="s">${r.hoursSince == null ? 'nur indirekt belastet' : `zuletzt ${sinceText(r.hoursSince)}`}</span></span>
        <span class="meter" role="img" aria-label="Schätzung: ${r.readiness < 0.5 ? 'noch ermüdet' : 'weitgehend erholt'}"><i style="width:${Math.round(r.readiness * 100)}%"></i></span></button>`)}</div><p class="note">Grobe Schätzung aus Satzzahl und vergangener Zeit.</p></section>` : ''}`);
}

function openGroup(key) {
  const { sets, exMap, params, range, groups } = muscleData(), g = groups[key];
  const weeks = weekHistory({ sets, exMap, weeks: 8, now: new Date(), params })
    .map(w => ({ start: w.start, value: w.volume[key]?.total ?? w.volume[key] ?? 0 }));
  const used = [...groupBy(sets.filter(s => s.set_type !== 'warmup' && s.session_date >= range.from && s.session_date <= range.to), s => s.exercise_id)]
    .map(([id, list]) => ({ ex: exMap.get(id), n: list.length }))
    .filter(u => u.ex && (u.ex.m.primary.includes(key) || u.ex.m.secondary.includes(key)));
  const s = sheet({
    title: g.label, onClose: () => stop?.(),
    content: html`<p class="sheet-text">${range.label}: ${fmt(g.total)} Sätze, davon ${fmt(g.direct)} direkt. Dein Ziel liegt bei ${g.target[0]} bis ${g.target[1]}.</p>
      <h3 class="h2">Letzte 8 Wochen</h3><div id="trend"></div><p class="note chart-note">Der schattierte Bereich ist dein heutiges Ziel. Beschriftet ist jeweils der Montag.</p>
      ${used.length ? html`<h3 class="h2">Beigetragen haben</h3><div class="list">${used.map(u => html`<a class="item" href="#/analyse/uebung/${u.ex.id}" data-act="open"><span class="grow"><span class="t">${u.ex.name}</span>
        <span class="s">${u.ex.m.primary.includes(key) ? 'Hauptmuskel' : 'Nebenmuskel, zählt anteilig'}</span></span><span class="tnum">${plural(u.n, 'Satz', 'Sätze')}</span></a>`)}</div>` : ''}
      <button class="btn big sheet-cta" data-act="edit">Ziel und Priorität ändern</button>`,
    handlers: {
      edit: () => { s.close(); setTimeout(() => openTargets(key), 220); },
      open: (el, e) => { e.preventDefault(); s.close(); go(el.getAttribute('href')); },
    },
  });
  const stop = columnChart(s.body.querySelector('#trend'), { weeks, target: g.target, format: fmt, label: `${g.label}, Sätze pro Woche` });
}

const PRIORITY = [[0, 'aus'], [1, 'normal'], [2, 'hoch']];
function openTargets(focus) {
  const params = store.params();
  const s = sheet({
    title: 'Wochenziele',
    content: html`<p class="sheet-text">Arbeitssätze pro Woche, von und bis. Die Priorität steuert, was der Trainingsplaner bei wenig Zeit zuerst berücksichtigt.</p>
      <div class="targets">${GROUP_KEYS.map(k => html`<div class="target" data-key="${k}"><span class="t">${GROUPS[k]}</span>
        <input class="input" type="number" inputmode="numeric" min="0" max="40" value="${params.targets[k][0]}" aria-label="${GROUPS[k]} von">
        <input class="input" type="number" inputmode="numeric" min="0" max="40" value="${params.targets[k][1]}" aria-label="${GROUPS[k]} bis">
        <select class="input" aria-label="${GROUPS[k]} Priorität">${PRIORITY.map(([v, l]) => html`<option value="${v}" ${(params.priorities[k] ?? 1) === v ? 'selected' : ''}>${l}</option>`)}</select></div>`)}</div>
      <button class="btn primary big sheet-cta" data-act="save">Ziele speichern</button>`,
    handlers: {
      save: () => {
        const targets = {}, priorities = {};
        s.body.querySelectorAll('.target').forEach(row => {
          const [lo, hi] = [...row.querySelectorAll('input')].map(i => Math.max(0, Math.min(40, Math.round(+i.value) || 0)));
          targets[row.dataset.key] = [Math.min(lo, hi), Math.max(lo, hi)];
          priorities[row.dataset.key] = +row.querySelector('select').value;
        });
        store.saveSetting('targets', targets);
        store.saveSetting('priorities', priorities);
        s.close();
        toast('Ziele gespeichert');
      },
    },
  });
  if (focus) s.body.querySelector(`.target[data-key="${focus}"]`)?.scrollIntoView({ block: 'center' });
}

/* ── Verlauf ───────────────────────────────────────────── */

function workouts() {
  return workoutHistory({
    logs: store.get('training_log'), sets: store.get('set_log'), exMap: store.exMap(),
    sessionMap: new Map(store.get('sessions').map(s => [s.id, s])),
  });
}

function drawHistory() {
  const all = workouts(), shown = all.slice(0, state.limit), params = store.params();
  if (!all.length) {
    render(root, html`${header('verlauf')}<div class="empty"><strong>Noch kein Training</strong>Abgeschlossene Trainings erscheinen hier.</div>`);
    return;
  }
  const count = groupBy(all, w => w.date.slice(0, 7));
  render(root, html`${header('verlauf')}
    ${[...groupBy(shown, w => w.date.slice(0, 7))].map(([month, list]) => html`<section class="block"><div class="row-head"><h2>${monthLabel(month)}</h2>
      <span class="muted small">${plural(count.get(month).length, 'Training', 'Trainings')}</span></div>
      <div class="list">${list.map(w => {
        const facts = [w.mode ? params.modes[w.mode]?.label || w.mode : null, w.setCount ? plural(w.setCount, 'Satz', 'Sätze') : 'keine Sätze', w.minutes ? `${w.minutes} Min.` : null].filter(Boolean);
        const names = w.exercises.map(e => e.name), name = w.title?.replace(/^(Kraft|Hypertrophie|Volumen|Hyper|Vol|Flexibility), /, '') || names.slice(0, 2).join(', ') || 'Training';
        return html`<a class="item" href="#/training/${w.key}"><span class="day"><b class="num">${+w.date.slice(8)}</b><span class="tiny muted">${cap(weekdayOf(w.date))}</span></span>
          <span class="grow"><span class="t">${name}</span><span class="s">${facts.join(', ')}</span></span></a>`;
      })}</div></section>`)}
    ${all.length > shown.length ? html`<button class="btn big more-btn" data-act="more">Ältere Trainings anzeigen</button>` : ''}`);
}
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ── Erklärung ─────────────────────────────────────────── */

function openInfo() {
  const p = store.params();
  sheet({
    title: 'Wie die Werte entstehen',
    content: html`<div class="info">
      <p>Alle Angaben sind Faustregeln aus deinem Protokoll. Sie messen weder Muskelwachstum noch Erholung.</p>
      <h3>Geschätztes 1RM</h3><p>Formel nach Epley aus Gewicht und Wiederholungen. Notierte RIR zählen als mögliche Wiederholungen mit. Sätze mit mehr als ${p.analytics.e1rmMaxReps} Wiederholungen bleiben aussen vor.</p>
      <h3>Veränderung</h3><p>Verglichen werden die ersten mit den letzten Einheiten des Zeitraums (Median aus je bis zu drei). Unter ${p.progression.noisePct} % gilt der Wert als stabil. Bei vielen Einheiten zeigt die Kurve die beste je Zeitabschnitt.</p>
      <h3>Sätze je Muskelgruppe</h3><p>Hauptmuskeln zählen ganz, Nebenmuskeln mit Faktor ${fmt(p.volume.secondaryCredit, 2)}. Aufwärmsätze zählen nicht. Die Zielbereiche sind Startwerte, die du anpassen kannst.</p>
      <h3>Gewichte</h3><p>Bei zwei Hanteln steht das Gewicht einer Hantel. Verschiedene Geräte werden getrennt ausgewertet.</p></div>`,
  });
}

/* ── Ereignisse ────────────────────────────────────────── */

/** Neu zeichnen mit kurzer Überblendung; Position und Fokus bleiben. */
function again(change, focus) {
  const y = scrollY; change(); state.fade = true; draw(); scrollTo(0, y);
  root.querySelector(focus)?.focus({ preventScroll: true });
}
const handlers = {
  tab: el => go(`#/analyse/${el.dataset.key}`),
  back: () => (state.exId && history.length > 1 ? history.back() : go('#/analyse/fortschritt')),
  info: openInfo,
  search: el => { state.q = el.value; render(root.querySelector('#ex-list'), exerciseRows(trackedExercises({ exercises: store.exercises(), sets: store.get('set_log') }))); },
  pin: el => {
    const id = el.dataset.id, cur = pins();
    store.saveSetting('pins', cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]);
  },
  pinAll: el => store.saveSetting('pins', [...new Set([...pins(), ...el.dataset.ids.split(',')])]),
  period: el => again(() => { state.period = +el.dataset.days; }, `[data-days="${el.dataset.days}"]`),
  metric: el => again(() => { state.metric = el.dataset.key; }, `[data-act=metric][data-key="${el.dataset.key}"]`),
  load: el => again(() => { state.load = el.dataset.key; state.metric = null; }, `[data-act=load][data-key="${el.dataset.key}"]`),
  more: () => { state.limit += PAGE; draw(); },
  week: el => { state.weeksBack = Math.max(0, state.weeksBack + +el.dataset.step); draw(); },
  calDay: el => { const y = scrollY, d = el.dataset.date; state.day = state.day === d ? null : d; draw(); scrollTo(0, y); root.querySelector(`[data-date="${d}"]`)?.focus({ preventScroll: true }); },
  rolling: () => { state.rolling = !state.rolling; state.weeksBack = 0; draw(); },
  group: el => openGroup(el.dataset.key),
  targets: () => openTargets(),
};

export default {
  /** params: Pfadteile nach «analyse», z. B. ['uebung', id] oder ['muskeln'] */
  async mount(el, params = []) {
    const i = params.indexOf('uebung');
    root = document.createElement('div');
    root.className = 'analyse';
    el.append(root);
    state = {
      tab: TABS.some(([k]) => k === params[0]) ? params[0] : 'ueberblick', exId: i >= 0 ? params[i + 1] : null,
      q: '', period: 182, metric: null, load: null, fade: false, limit: i >= 0 ? 8 : PAGE, weeksBack: 0, rolling: false, day: null,
    };
    if (state.exId) {
      // Standardzeitraum so wählen, dass etwas zu sehen ist
      const last = store.get('set_log').reduce((m, s) => (s.exercise_id === state.exId && s.session_date > m ? s.session_date : m), '');
      if (last && daysBetween(last, localDate()) > 120) state.period = 0;
    }
    on(root, handlers);
    root.addEventListener('keydown', e => {
      const g = (e.key === 'Enter' || e.key === ' ') && e.target.closest?.('g[data-act]');
      if (g) { e.preventDefault(); openGroup(g.dataset.key); }
    });
    off = store.on(what => {
      if (['status', 'thumbs'].includes(what) || document.activeElement?.type === 'search') return;
      const y = scrollY;
      draw();
      scrollTo(0, y);
    });
    draw();
  },
  unmount() {
    off?.();
    cleanup.forEach(f => f());
    cleanup = [];
  },
};
