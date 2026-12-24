// Ansicht «Analyse»: Fortschritt je Übung, Wochenvolumen je Muskelgruppe, Trainingsverlauf.
// Alle Zahlen kommen aus src/engine – hier wird nur dargestellt.
import { store } from '../../core/app-store.js';
import { recommendFor } from '../../core/coach.js';
import { analyzeExercise, fmtMetric, METRICS, personalRecords, suggestPins, trackedExercises, verdict, workoutHistory } from '../../engine/analytics.js';
import { GROUPS, GROUP_KEYS, LOADS } from '../../engine/taxonomy.js';
import { addDays, daysBetween, fmt, groupBy, localDate, weekdayOf, weekStart } from '../../engine/util.js';
import { findings, recovery, volumeStatus, weekHistory, weeklyVolume } from '../../engine/volume.js';
import { columnChart, dataTable, dateLabel, lineChart, monthLabel, rangeBars, sparkline } from '../charts.js';
import { html, icon, on, render, settled, sheet, toast } from '../dom.js';
import { muscleMap } from '../musclemap.js';

const TABS = [['fortschritt', 'Fortschritt'], ['muskeln', 'Muskeln'], ['verlauf', 'Verlauf']];
const PERIODS = [[91, '3 Mt.'], [182, '6 Mt.'], [365, '1 Jahr'], [0, 'Alles']];
const PAGE = 40;

let root, off, cleanup = [], state;

const pins = () => store.setting('pins', []);
const go = hash => settled(() => { location.hash = hash; });
const ago = date => { const d = daysBetween(date, localDate()); return d <= 0 ? 'heute' : d === 1 ? 'gestern' : `vor ${d} Tagen`; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const signed = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v), 1)} %`;

/** Grosse Zahl mit kleiner Einheit. */
const big = (metric, v) => html`<b class="num">${fmt(v, METRICS[metric].digits)}<small>${METRICS[metric].unit}</small></b>`;

/** «36 kg × 8» – passend zur Tracking-Art. */
function setText(s, tracking) {
  if (tracking === 'time') return s.duration_seconds ? `${s.duration_seconds} s` : '–';
  const reps = s.reps ?? '–';
  if (tracking === 'bodyweight') return `${reps} Wdh.${s.weight_kg > 0 ? ` mit ${fmt(s.weight_kg)} kg` : ''}`;
  return `${s.weight_kg == null ? '–' : fmt(s.weight_kg)} kg × ${reps}`;
}
function changeTag(a, value) {
  const v = verdict(a.metric, value, a.noisePct);
  if (!v) return html`<span class="muted small">noch kein Vergleich</span>`;
  if (v === 'flat') return html`<span class="muted small">stabil</span>`;
  return html`<span class="small ${a.meta.better ? (v === 'up' ? 'good' : 'bad') : 'muted'}">${signed(value)}</span>`;
}

/* ── Rahmen ────────────────────────────────────────────── */

const header = active => html`<header class="top"><h1>Analyse</h1>
    <button class="icon-btn" data-act="info" aria-label="Wie die Werte berechnet werden">${icon('note')}</button></header>
  <div class="seg" role="tablist">${TABS.map(([k, label]) => html`<button role="tab" data-act="tab" data-key="${k}" aria-selected="${String(k === active)}">${label}</button>`)}</div>`;

function draw() {
  cleanup.forEach(f => f());
  cleanup = [];
  if (state.exId) return drawExercise();
  if (state.tab === 'muskeln') return drawMuscles();
  if (state.tab === 'verlauf') return drawHistory();
  return drawProgress();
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
  const by = new Map(tracked.map(t => [t.ex.id, t])), exMap = store.exMap();
  const pinned = pins().map(id => exMap.get(id)).filter(Boolean);
  const suggested = pinned.length ? [] : suggestPins({ exercises, sets });
  render(root, html`${header('fortschritt')}
    <section class="block"><h2>Angeheftet</h2>
      ${pinned.length ? html`<div class="list">${pinned.map(ex => pinRow(ex, by.get(ex.id)?.sets || [], params))}</div>` : html`
        <p class="note">Hefte Übungen an, deren Entwicklung du laufend sehen willst.${suggested.length ? ' Das sind zurzeit deine häufigsten:' : ''}</p>
        ${suggested.length ? html`<div class="chips pin-suggest">${suggested.map(ex => html`<button class="chip" data-act="pin" data-id="${ex.id}">${ex.name}</button>`)}</div>
          <button class="btn" data-act="pinAll" data-ids="${suggested.map(e => e.id).join()}">Alle anheften</button>` : ''}`}
    </section>
    <section class="block"><h2>Alle Übungen</h2>
      <input class="input" type="search" placeholder="Übung suchen" aria-label="Übung suchen" data-input="search" value="${state.q}">
      <div class="list search-list" id="ex-list">${exerciseRows(tracked)}</div></section>`);
}

function pinRow(ex, sets, params) {
  const a = analyzeExercise({ ex, sets, params });
  if (!a.latest) {
    return html`<a class="item" href="#/analyse/uebung/${ex.id}"><span class="grow"><span class="t">${ex.name}</span><span class="s">Noch keine Sätze protokolliert</span></span></a>`;
  }
  return html`<a class="pin-row" href="#/analyse/uebung/${ex.id}">
    <span class="t">${ex.name}</span><span class="when muted small">${ago(a.latest.date)}</span>
    <span class="v">${big(a.metric, a.latest.value)}${changeTag(a, a.recent)}</span>
    ${sparkline(a.allPoints.slice(-12).map(p => p.value))}</a>`;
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
  const modes = [...new Set(a.points.map(p => p.mode).filter(Boolean))];
  const value = v => fmtMetric(a.metric, v);
  render(root, html`${top}
    <div class="seg" role="group" aria-label="Zeitraum">${PERIODS.map(([d, l]) => html`<button data-act="period" data-days="${d}" aria-pressed="${String(state.period === d)}">${l}</button>`)}</div>
    ${a.loads.length > 1 ? html`<div class="chips scroll filter-row" role="group" aria-label="Gerät">${a.loads.map(l => html`<button class="chip" data-act="load" data-key="${l.key}" aria-pressed="${String(l.key === a.load)}">${l.label}</button>`)}</div>` : ''}
    <div class="chips scroll filter-row" role="group" aria-label="Kennzahl">${a.metrics.map(m => html`<button class="chip" data-act="metric" data-key="${m.key}" aria-pressed="${String(m.key === a.metric)}">${m.short}</button>`)}</div>
    <section class="block">
      <div class="row-head"><h2 class="h2">${a.meta.label}${a.metric === 'reps_at' ? ` (${fmt(a.refWeight)} kg)` : ''}</h2>
        ${a.points.length ? html`<button class="link small" data-act="table">${state.table ? 'Diagramm' : 'Tabelle'}</button>` : ''}</div>
      ${!a.points.length ? html`<div class="empty"><strong>Keine Werte im Zeitraum</strong>${a.sessions.length ? 'Für diese Kennzahl fehlen auswertbare Sätze.' : 'Wähle einen längeren Zeitraum, um frühere Einheiten zu sehen.'}</div>`
        : state.table ? dataTable(['Datum', a.meta.short, 'Bester Satz'], [...a.points].reverse().map(p => [dateLabel(p.date, true), `${value(p.value)}${p.isPR ? ' (Bestwert)' : ''}`, p.best ? setText(p.best, a.tracking) : plural(p.sets.length, 'Satz', 'Sätze')]))
          : html`<div id="chart"></div>
            <div class="legend">${modes.map(m => html`<span class="mode" data-mode="${m}">${params.modes[m]?.label || m}</span>`)}${a.points.length > 2 ? html`<span class="key-trend">Trend</span>` : ''}</div>`}
      <p class="summary">${a.summary}</p>
      ${a.missing > 0 && a.metric === 'e1rm' ? html`<p class="note">${plural(a.missing, 'Einheit fehlt', 'Einheiten fehlen')}: Sätze mit mehr als ${params.analytics.e1rmMaxReps} Wiederholungen eignen sich nicht für eine 1RM-Schätzung.</p>` : ''}
    </section>
    ${statsBlock(a)}${recommendBlock(ex, a, params)}${recordsBlock(ex, sets, a, params)}${sessionsBlock(a)}`);

  const chart = root.querySelector('#chart');
  if (chart) {
    cleanup.push(lineChart(chart, {
      points: a.points, label: `${ex.name}, ${a.meta.label}`, format: value, whole: a.meta.digits === 0, from: a.points[0].date, to: localDate(),
      detail: p => (p.best ? setText(p.best, a.tracking) : plural(p.sets.length, 'Satz', 'Sätze')),
      onSelect: p => {
        const d = root.querySelector(`details[data-key="${CSS.escape(p.key)}"]`);
        if (d) d.open = true;
      },
    }));
  }
}

function statsBlock(a) {
  const cells = [
    [a.best && a.meta.better ? big(a.metric, a.best.value) : null, `Bestwert${a.best ? `, ${dateLabel(a.best.date)}` : ''}`],
    [a.change ? signed(a.change.pct) : null, 'gegenüber Vorperiode'],
    [a.sessions.length, `${a.sessions.length === 1 ? 'Einheit' : 'Einheiten'} im Zeitraum`],
    [`${fmt(a.frequency, 1)}×`, 'pro Woche'],
    [a.weeksTotal ? `${a.weeksActive} von ${a.weeksTotal}` : null, 'Wochen trainiert'],
  ].filter(([v]) => v != null);
  return html`<section class="block"><div class="stats">${cells.map(([v, l]) => html`<div class="stat"><b>${v}</b><span>${l}</span></div>`)}</div></section>`;
}

function recommendBlock(ex, a, params) {
  const mode = a.allSessions.at(-1).mode || (ex.dup_modes || []).find(m => m !== 'flexibility') || 'hyper';
  const r = recommendFor(ex, mode, a.load);
  if (!r) return '';
  const reps = Array.isArray(r.reps) ? r.reps.join('–') : r.reps;
  const goal = a.tracking === 'time' ? null : `${r.weight ? `${fmt(r.weight)} kg × ` : ''}${reps ?? '–'}${r.weight ? '' : ' Wdh.'}`;
  return html`<section class="block"><h2>Vorschlag für die nächste Einheit</h2>
    <div class="panel next" data-mode="${mode}">${goal ? html`<b class="num">${goal}</b>` : ''}
      <span class="mode">${params.modes[mode]?.label || mode}${r.sets ? `, ${plural(r.sets, 'Satz', 'Sätze')}` : ''}</span>
      <p class="small">${r.reason}</p></div></section>`;
}

function recordsBlock(ex, sets, a, params) {
  const { records, repRecords } = personalRecords({ ex, sets, load: a.load, params });
  return html`<section class="block"><h2>Bestleistungen${a.loads.length > 1 ? ` mit ${LOADS[a.load]}` : ''}</h2>
    <div class="list">${records.map(r => html`<div class="item rec"><span class="grow"><span class="t">${r.label}</span>
      <span class="s">${dateLabel(r.date, true)}${r.set && r.key !== 'top' ? `, ${setText(r.set, a.tracking)}` : ''}</span></span>${big(r.key, r.value)}</div>`)}</div>
    ${repRecords.length > 1 ? html`<details class="more"><summary>Meiste Wiederholungen je Gewicht</summary>
      ${dataTable(['Gewicht', 'Wdh.', 'Datum'], repRecords.map(r => [`${fmt(r.weight)} kg`, r.reps, dateLabel(r.date, true)]))}</details>` : ''}</section>`;
}

function sessionsBlock(a) {
  const list = [...a.sessions].reverse(), shown = list.slice(0, state.limit);
  const ids = new Map(workouts().flatMap(w => w.sets.map(s => [s.id, w.key])));
  const prs = new Set(a.points.filter(p => p.isPR).map(p => p.key));
  return html`<section class="block"><h2>Einheiten</h2><div class="list">${shown.map(s => html`<details class="session" data-key="${s.key}">
      <summary><span class="grow"><span class="t">${dateLabel(s.date, true)}</span><span class="s">${s.sets.map(x => setText(x, a.tracking)).join(', ')}</span></span>
        ${prs.has(s.key) ? html`<span class="tag">Bestwert</span>` : ''}${icon('down', 20)}</summary>
      <div class="session-body">${dataTable(['Satz', 'Leistung', 'RIR'], s.sets.map((x, i) => [i + 1, setText(x, a.tracking), x.rir ?? '–']))}
        <a class="btn slim" href="#/training/${ids.get(s.sets[0].id)}">Ganzes Training ansehen</a></div></details>`)}</div>
    ${list.length > shown.length ? html`<button class="btn" data-act="more">Ältere Einheiten anzeigen</button>` : ''}</section>`;
}

/* ── Muskeln ───────────────────────────────────────────── */

function muscleRange() {
  const today = localDate();
  if (state.rolling) return { from: addDays(today, -6), to: today, label: 'Letzte 7 Tage' };
  const from = addDays(weekStart(today), -7 * state.weeksBack), to = addDays(from, 6);
  return { from, to, label: state.weeksBack === 0 ? 'Diese Woche' : state.weeksBack === 1 ? 'Letzte Woche' : `${dateLabel(from)} bis ${dateLabel(to)}` };
}
const sinceText = h => (h == null ? 'noch nie trainiert' : h < 36 ? `vor ${Math.max(1, Math.round(h))} Std.` : `vor ${Math.round(h / 24)} Tagen`);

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
      <div class="grow"><strong>${range.label}</strong><span class="muted small">${reached} von ${GROUP_KEYS.length} Gruppen im Ziel</span></div>
      ${state.rolling ? '' : html`<button class="icon-btn flip" data-act="week" data-step="-1" aria-label="Woche danach" ${state.weeksBack === 0 ? 'disabled' : ''}>${icon('back')}</button>`}
      <button class="chip" data-act="rolling" aria-pressed="${String(state.rolling)}">7 Tage</button></div>
    ${muscleMap(groups)}
    <section class="block"><div class="row-head"><h2 class="h2">Arbeitssätze je Muskelgruppe</h2><button class="link small" data-act="targets">Ziele ändern</button></div>
      ${rangeBars(Object.values(groups), { format: fmt })}
      <div class="legend"><span class="key-direct">direkt</span><span class="key-indirect">indirekt</span><span class="key-band">Zielbereich</span></div></section>
    ${notes.length ? html`<section class="block"><h2>Auffällig</h2><ul class="findings">${notes.map(n => html`<li class="${n.severity || ''}">${n.text}</li>`)}</ul></section>` : ''}
    ${current ? html`<section class="block"><h2>Erholung</h2>${tired.length ? html`<div class="list">${tired.map(([k, r]) => html`<button class="item recov" data-act="group" data-key="${k}">
        <span class="grow"><span class="t">${GROUPS[k]}</span><span class="s">zuletzt ${sinceText(r.hoursSince)}</span></span>
        <span class="meter" role="img" aria-label="etwa ${Math.round(r.readiness * 100)} Prozent erholt"><i style="width:${Math.round(r.readiness * 100)}%"></i></span>
        <span class="tnum small">${Math.round(r.readiness * 100)} %</span></button>`)}</div>
        <p class="note">Schätzung aus Satzzahl und vergangener Zeit.</p>` : html`<p class="note">Nach der Schätzung sind alle Muskelgruppen erholt.</p>`}</section>` : ''}`);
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
    ${[...groupBy(shown, w => w.date.slice(0, 7))].map(([month, list]) => html`<section class="block"><div class="row-head"><h2 class="h2">${monthLabel(month)}</h2>
      <span class="muted small">${plural(count.get(month).length, 'Training', 'Trainings')}</span></div>
      <div class="list">${list.map(w => {
        const facts = [w.setCount ? plural(w.setCount, 'Satz', 'Sätze') : 'keine Sätze', w.minutes ? `${w.minutes} Min.` : null, w.tonnage ? `${fmt(w.tonnage, 0)} kg` : null].filter(Boolean);
        const names = w.exercises.map(e => e.name), title = w.title?.replace(/^(Kraft|Hyper|Vol|Flexibility), /, '') || names.slice(0, 2).join(', ') || 'Training';
        return html`<a class="item" href="#/training/${w.key}"><span class="day"><b class="num">${+w.date.slice(8)}</b><span class="tiny muted">${cap(weekdayOf(w.date))}</span></span>
          <span class="grow"><span class="t">${title}</span><span class="s">${facts.join(', ')}</span></span>
          ${w.mode ? html`<span class="mode small" data-mode="${w.mode}">${params.modes[w.mode]?.label || w.mode}</span>` : ''}</a>`;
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
      <h3>Trend</h3><p>Gleitender Mittelwert, der neuere Einheiten stärker gewichtet. Veränderungen unter ${p.progression.noisePct} % gelten als normale Schwankung.</p>
      <h3>Sätze je Muskelgruppe</h3><p>Hauptmuskeln zählen ganz, Nebenmuskeln mit Faktor ${fmt(p.volume.secondaryCredit, 2)}. Aufwärmsätze zählen nicht. Die Zielbereiche sind Startwerte, die du anpassen kannst.</p>
      <h3>Gewichte</h3><p>Bei zwei Hanteln steht das Gewicht einer Hantel. Die Tonnage rechnet beide. Verschiedene Geräte werden getrennt ausgewertet.</p></div>`,
  });
}

/* ── Ereignisse ────────────────────────────────────────── */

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
  period: el => { state.period = +el.dataset.days; draw(); },
  metric: el => { state.metric = el.dataset.key; draw(); },
  load: el => { state.load = el.dataset.key; draw(); },
  table: () => { state.table = !state.table; draw(); },
  more: () => { state.limit += PAGE; draw(); },
  week: el => { state.weeksBack = Math.max(0, state.weeksBack + +el.dataset.step); draw(); },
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
      tab: TABS.some(([k]) => k === params[0]) ? params[0] : 'fortschritt', exId: i >= 0 ? params[i + 1] : null,
      q: '', period: 182, metric: null, load: null, table: false, limit: i >= 0 ? 8 : PAGE, weeksBack: 0, rolling: false,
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
