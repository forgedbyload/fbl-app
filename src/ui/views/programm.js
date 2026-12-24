// Ein Trainingsprogramm im Detail und die Seite «So funktioniert dein Plan».
import { html, render, on, icon, confirmSheet, toast } from '../dom.js';
import { store } from '../../core/app-store.js';
import { equipment, sessionMinutes, week } from '../../core/coach.js';
import { uid } from '../../core/workout.js';
import { startWorkout } from '../active.js';
import { fillProgram, programById, SLOTS } from '../../engine/programs.js';
import { localDate } from '../../engine/util.js';
import { DAYS, go, MODES, plural, showMedia, thumb } from '../common.js';
import { check, rules, stairs, weekGrid } from '../planview.js';

let root, off, id, wk = 'A';
export const filled = program => fillProgram({ program, exercises: store.exercises(), sets: store.get('set_log'), equipment: equipment(), excluded: [...store.setting('excluded', []), ...store.setting('archived', [])], date: localDate() });
const strip = l => l.map(({ slot, ...i }) => i);
const nameOf = d => `${MODES[d.dup_mode]}, ${d.name}`;
const toSession = (d, w) => ({ id: uid(), week: w, weekday: d.weekday, dup_mode: d.dup_mode, title: nameOf(d), exercise_ids: strip(d.exercise_ids), rest_seconds: null, work_seconds: null, created_at: new Date().toISOString() });
const top = title => html`<header class="top sub"><button class="icon-btn" data-act="back" aria-label="Zurück">${icon('back')}</button><h1>${title}</h1></header>`;

function drawProgram(p) {
  const f = filled(p), days = f.weeks[wk], c = check(days);
  const label = s => SLOTS[s].label;
  render(root, html`${top(p.name)}
    <p class="lead">${p.split}</p>
    <section class="block"><h2>Für wen</h2><p class="muted">${p.who}</p></section>
    <section class="block"><h2>Warum so aufgebaut</h2><p class="muted">${p.why}</p></section>
    ${c ? html`<section class="block"><h2>Was eine Woche abdeckt</h2>${weekGrid(c)}<p class="note">Sätze pro Tag, Nebenmuskeln zählen halb. Rechts die Summe und dein unteres Wochenziel.</p></section>` : ''}
    <section class="block"><h2>Die Trainings</h2><div class="seg" role="group" aria-label="Woche">${['A', 'B'].map(k => html`<button data-act="wk" data-k="${k}" aria-pressed="${String(k === wk)}">Woche ${k}</button>`)}</div>
    <p class="note" style="margin-top:8px">Beide Wochen trainieren dieselben Bewegungen, wo möglich mit anderen Übungen.</p></section>
    ${f.gaps.length ? html`<p class="panel" style="margin-top:16px">Dafür hast du noch keine passende Übung: ${f.gaps.map(label).join(', ')}. In der Bibliothek findest du welche.</p>` : ''}
    ${days.map((d, i) => html`<section class="block"><h3 class="h2">${DAYS[d.weekday]}: ${d.name}</h3><p class="note">${MODES[d.dup_mode]}, rund ${sessionMinutes(d)} Minuten</p>
      <div class="list">${d.exercise_ids.map((it, k) => { const e = store.exMap().get(it.exercise_id), ss = it.superset_group; return html`<div class="item ${ss ? 'in-ss' : ''}">${thumb(e, 'media')}<span class="grow"><span class="t" style="display:block">${e.name}</span><span class="s" style="display:block">${label(it.slot)}${ss && d.exercise_ids[k - 1]?.superset_group !== ss ? ', im Supersatz' : ''}</span></span><span class="tnum small">${plural(it.sets, 'Satz', 'Sätze')}</span></div>`; })}</div>
      ${d.exercise_ids.length ? html`<button class="btn" style="width:100%;margin-top:8px" data-act="start" data-i="${i}">Dieses Training starten</button>` : ''}</section>`)}
    ${c ? html`<section class="block"><h2>Prüfung</h2>${rules(c, { current: p.id })}</section>` : ''}
    <div class="sticky-foot" style="grid-template-columns:1fr 1.15fr"><button class="btn" data-act="store">Als Vorlage</button><button class="btn primary" data-act="adopt">In meinen Plan</button></div>`);
}

function drawBasics() {
  const w = week(), c = check(store.get('sessions').filter(s => s.week === w)), P = store.params();
  render(root, html`${top('So funktioniert dein Plan')}
    <p class="lead">Ein guter Plan erfüllt wenige Grundregeln. Hier siehst du sie, geprüft an deiner Woche ${w}.</p>
    ${c ? html`<section class="block"><h2>Deine Woche ${w}</h2>${weekGrid(c)}<p class="note">Sätze pro Tag, Nebenmuskeln zählen halb. Rechts die Summe und dein unteres Wochenziel.</p></section>
      <section class="block"><h2>Die Grundregeln</h2>${rules(c, { why: true })}</section>`
    : html`<div class="empty"><strong>Woche ${w} ist noch leer</strong>Ein Programm gibt dir einen vollständigen Plan mit deinen Übungen.</div>`}
    <a class="btn" style="width:100%;margin-top:16px" href="#/plan/vorlagen">Programme ansehen</a>
    <section class="block"><h2>Kraft, Hypertrophie, Volumen</h2><p class="muted">Innerhalb der Woche wechselt der Wiederholungsbereich. Schwere Sätze steigern die Maximalkraft am besten, für den Muskelaufbau wirken leichte und schwere ähnlich gut.</p>
      <table class="modes"><thead><tr><td></td><th scope="col">Wdh.</th><th scope="col">Pause</th></tr></thead><tbody>${['kraft', 'hyper', 'vol'].map(m => html`<tr><th scope="row">${P.modes[m].label}</th><td class="tnum">${P.modes[m].reps.join('–')}</td><td class="tnum">${P.modes[m].rest} s</td></tr>`)}</tbody></table></section>
    <section class="block"><h2>So steigerst du dich</h2><p class="muted">Zuerst mehr Wiederholungen mit demselben Gewicht. Schaffst du das obere Ende zweimal, folgt das nächste Gewicht, und du beginnst wieder unten.</p>${stairs(P.modes.hyper.reps)}<p class="note">Beispiel: Wiederholungen von Training zu Training.</p></section>
    <section class="block"><h2>Woche A und B</h2><p class="muted">Beide Wochen sollen dieselben Muskeln mit anderen Übungen treffen, damit sich die Belastung abwechselt. Gewechselt wird nach ${store.setting('week_cycle', {}).every || 6} Trainings.</p></section>
    <section class="block"><h2>So stellt die App ein Training zusammen</h2><ol class="steps"><li>Sie rechnet aus, welchen Muskeln diese Woche noch Sätze fehlen und was dein Plan noch vorsieht.</li><li>Muskeln, die sich noch erholen, lässt sie aus.</li><li>Sie wählt Übungen, die zu den offenen Muskeln, deinen Geräten und deiner Erfahrung passen.</li><li>Sie füllt deine Zeit und rechnet Pausen und Umbau mit ein.</li></ol></section>
    <p class="note" style="margin-top:32px">Wochenziele und Prioritäten legst du unter <a href="#/analyse/muskeln">Analyse, Muskeln</a> fest.</p>`);
}

const draw = () => { const p = programById(id); if (p) drawProgram(p); else drawBasics(); };

const H = {
  back: () => (history.length > 1 ? history.back() : go('plan')),
  wk: el => { const y = scrollY; wk = el.dataset.k; draw(); scrollTo(0, y); },
  media: el => showMedia(store.exMap().get(el.dataset.id)),
  start: el => { const d = filled(programById(id)).weeks[wk][+el.dataset.i]; startWorkout({ items: strip(d.exercise_ids), mode: d.dup_mode, title: nameOf(d), source: 'generator' }); },
  store: () => {
    const p = programById(id);
    store.putMany('sessions', filled(p).weeks[wk].map(d => toSession(d, 'TEMPLATE')));
    go('plan/vorlagen'); toast(`${plural(p.days, 'Vorlage', 'Vorlagen')} gespeichert`);
  },
  adopt: async () => {
    const p = programById(id), old = store.get('sessions').filter(s => s.week === 'A' || s.week === 'B').map(s => ({ ...s })), f = filled(p), one = old.length === 1;
    const text = `${old.length ? `Deine ${one ? 'bisherige Session kommt' : `${old.length} bisherigen Sessions aus Woche A und B kommen`} ins Archiv und ${one ? 'lässt' : 'lassen'} sich wiederherstellen. ` : ''}Dein Trainingsverlauf bleibt unverändert. Wochentage und Übungen kannst du danach anpassen.`;
    if (!(await confirmSheet({ title: `«${p.name}» übernehmen?`, text, confirm: 'In meinen Plan übernehmen' }))) return;
    const rows = ['A', 'B'].flatMap(w => f.weeks[w].map(d => toSession(d, w))), before = { ...store.setting('week_cycle', {}) };
    // Zwei Wochen A, dann zwei Wochen B; der Zyklus beginnt jetzt mit A
    const every = 2 * p.days, count = store.get('training_log').length;
    store.putMany('sessions', [...old.map(s => ({ ...s, week: 'ARCHIVE' })), ...rows]);
    store.saveSetting('week_cycle', { every, shift: (2 * every - count % (2 * every)) % (2 * every), since: localDate() });
    go('plan/a');
    toast('Programm übernommen', { label: 'Rückgängig', run: () => { store.removeMany('sessions', rows.map(r => r.id)); if (old.length) store.putMany('sessions', old); store.saveSetting('week_cycle', before); } });
  },
};
export default {
  mount(el, [p]) {
    root = el; id = p; wk = 'A'; draw(); on(root, H);
    off = store.on(w => { if (['sync', 'sessions', 'exercises', 'user_settings', 'thumbs'].includes(w)) { const y = scrollY; draw(); scrollTo(0, y); } });
  },
  unmount() { off?.(); },
};
