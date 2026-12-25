// Laufendes Training. Einhand-Bedienung über das Dock unten: nächster Satz, Werte, fertig.
import { html, render, on, icon, sheet, confirmSheet, toast, buzz } from '../dom.js';
import { store } from '../../core/app-store.js';
import * as A from '../active.js';
import * as W from '../../core/workout.js';
import { thumb, setText, clock, showMedia, fillMedia, valueSheet, pickExercises, go, plural, autoTitle, sessionTitle, redirect } from '../common.js';
import { recommendFor, rackFor, substitutes } from '../../core/coach.js';
import { LOADS, loadFactor } from '../../engine/taxonomy.js';
import { fmt } from '../../engine/util.js';

let off = [], root, recs, just = null, hold = null, lastTap = -1e6, viaPointer = false;
// Nach einem Satz rückt sofort der nächste unter den Finger: ein Doppeltipp darf ihn nicht mitbuchen.
// Zeitpunkt des Tippens statt der Verarbeitung: Stockt das Gerät kurz, zählt ein Doppeltipp trotzdem als einer
const doubled = e => (e?.timeStamp ?? performance.now()) - lastTap < 500;
const D = () => A.active.draft;
const ex = it => store.exMap().get(it.exercise_id);
const patch = (el, h) => { const s = String(h); if (el && el._h !== s) { el._h = s; el.innerHTML = s; } };
const find = el => {
  const it = D().items.find(i => i.key === el.closest('[data-key]').dataset.key);
  return { it, s: it?.sets.find(s => s.id === el.closest('[data-set]')?.dataset.set) };
};
const restOf = it => it.rest ?? D().rest ?? store.params().modes[D().mode]?.rest ?? 90;

function rec(it) {
  const k = it.exercise_id + it.load;
  if (!recs.has(k)) recs.set(k, recommendFor(ex(it), D().mode, it.load, D().id));
  return recs.get(k);
}
function hint(it) {
  const r = rec(it), open = it.sets.filter(s => s.type === 'work' && !s.done), t = ex(it).m.tracking;
  if (!r || it.hideRec || !open.length || r.action === 'start' || (t === 'time' ? !r.seconds : !r.reps)) return '';
  const same = t === 'time' ? open.every(s => s.secs === r.seconds) : open.every(s => (s.weight || null) === (r.weight || null) && s.reps === r.reps);
  if (same) return '';
  const what = t === 'time' ? `${r.seconds} s` : r.weight ? `${fmt(r.weight, 2)} kg × ${r.reps}` : `${r.reps} Wdh.`;
  return html`<div class="hint"><div class="line"><span>Vorschlag <b class="ahead">${what}</b></span><button class="why-btn" data-act="why" aria-expanded="${!!it.why}">Warum?</button><button data-act="useRec">Übernehmen</button></div>${it.why ? html`<p>${r.reason}</p>` : ''}</div>`;
}
/** Offener Satz, dessen Werte noch genau dem Vorschlag entsprechen. */
function fromApp(it, s) {
  const r = !s.done && s.type === 'work' && rec(it);
  if (!r || r.action === 'start') return false;
  return ex(it).m.tracking === 'time' ? !!r.seconds && s.secs === r.seconds : !!r.reps && s.reps === r.reps && (s.weight || null) === (r.weight || null);
}
function row(it, s, i, cur) {
  const t = ex(it).m.tracking;
  const n = s.type === 'warmup' ? 'W' : s.type === 'drop' ? 'D' : it.sets.slice(0, i + 1).filter(x => x.type !== 'warmup').length;
  const rir = s.done && s.rir != null ? `RIR ${s.rir === 4 ? '4+' : s.rir}` : '';
  const info = s.done && s.pr ? `Bestwert${rir && `, ${rir}`}` : rir || (s.prev ? setText(s.prev, t) : '');
  return html`<div class="set ${s.done ? 'done' : ''} ${cur ? 'cur' : ''} ${s.id === just ? 'just' : ''} ${fromApp(it, s) ? 'calc' : ''}" data-set="${s.id}">
    <button class="set-n" data-act="setMenu" aria-label="Satz ${n}, Optionen">${n}</button><span class="set-prev ${s.done && s.pr ? 'pr' : ''}">${info}</span>
    ${t === 'time' ? html`<button class="set-v wide" data-act="edit" aria-label="Zeit ändern">${s.secs ?? '–'} s</button>`
      : html`<button class="set-v" data-act="edit" aria-label="Gewicht ändern">${s.weight ? fmt(s.weight, 2) : '–'}</button><button class="set-v" data-act="edit" aria-label="Wiederholungen ändern">${s.reps ?? '–'}</button>`}
    <button class="set-ok" data-act="${s.done ? 'reopen' : 'done'}" aria-label="${s.done ? 'Satz wieder öffnen' : 'Satz fertig'}" aria-pressed="${s.done}"><i>${icon('check', 16)}</i></button></div>`;
}
function itemHtml(d, it, i, cur) {
  const e = ex(it), t = e.m.tracking, note = store.setting('notes', {})[e.id];
  return html`${it.group && d.items[i - 1]?.group !== it.group ? html`<p class="ss-label">Supersatz ${it.group}</p>` : ''}
    <div class="ex-head">${thumb(e, 'media')}<div class="grow"><h2>${e.name}</h2>
      <p>${it.reps && t !== 'time' ? `${it.reps[0]}–${it.reps[1]} Wdh.${e.m.unilateral ? ' je Seite' : ''}, ` : ''}${clock(restOf(it))} Pause</p></div>
      <button class="icon-btn" data-act="itemMenu" aria-label="Optionen für ${e.name}">${icon('more')}</button></div>
    ${note ? html`<p class="ex-note">${note}</p>` : ''}${hint(it)}
    <div class="sets"><div class="set-h" aria-hidden="true"><span>Satz</span><span>${it.sets.some(s => s.prev) ? 'Zuletzt' : ''}</span>${t === 'time' ? html`<span></span><span></span>` : html`<span>kg</span><span>Wdh.</span>`}<span></span></div>${it.sets.map((s, k) => row(it, s, k, cur?.s.id === s.id))}</div>
    <button class="link small" data-act="addSet">Satz hinzufügen</button>`;
}
const stepper = (f, v, unit, label) => html`<div class="stepper"><button class="icon-btn" data-step="-1" data-f="${f}" aria-label="${label} verringern">${icon('minus')}</button><button class="dock-v" data-act="edit" aria-label="${label} ${v}, ändern"><b>${v}</b><i>${unit}</i></button><button class="icon-btn" data-step="1" data-f="${f}" aria-label="${label} erhöhen">${icon('plus')}</button></div>`;
function dock(d, lastDone) {
  const n = W.nextSet(d), t = d.timer;
  const timer = t ? html`<div class="dock-timer"><i id="fill"></i><b class="num" id="time">${clock(Math.ceil(A.remaining()))}</b><button data-act="less" aria-label="15 Sekunden weniger">−15</button><button data-act="moreT" aria-label="15 Sekunden mehr">+15</button><button data-act="skip">${t.phase === 'rest' ? 'Weiter' : 'Stopp'}</button></div>` : '';
  const last = lastDone && lastDone.s.rir == null && lastDone.s.type !== 'warmup' && ex(lastDone.it).m.tracking !== 'time' && store.setting('askRir', true) ? lastDone : null;
  const rir = last ? html`<div class="dock-rir" data-key="${last.it.key}" data-set="${last.s.id}"><span>Noch möglich</span>${[0, 1, 2, 3, 4].map(v => html`<button data-act="rir" data-v="${v}" aria-label="${v} Wiederholungen in Reserve">${v === 4 ? '4+' : v}</button>`)}</div>` : '';
  if (!n) return html`${timer}${rir}<div class="dock-end"><button class="btn primary big" data-act="finish">Training beenden</button></div>`;
  const e = ex(n.it), tr = e.m.tracking, s = n.s, same = n.it.sets.filter(x => (x.type === 'warmup') === (s.type === 'warmup'));
  const secs = tr === 'time' ? s.secs : d.mode === 'vol' && !n.warm ? d.work || store.params().modes.vol.work : null;
  const reps = stepper('reps', s.reps ?? '–', e.m.unilateral ? 'je Seite' : 'Wdh.', 'Wiederholungen');
  return html`${timer}${rir}<div data-key="${n.it.key}" data-set="${s.id}"><p class="dock-t"><b>${e.name}</b><span>${s.type === 'warmup' ? 'Aufwärmen' : s.type === 'drop' ? 'Drop-Satz' : 'Satz'} ${same.indexOf(s) + 1} von ${same.length}</span></p>
    <div class="dock-steps ${fromApp(n.it, s) ? 'calc' : ''}">${tr === 'time' ? stepper('secs', s.secs ?? '–', 'Sekunden', 'Zeit') : tr === 'bodyweight' && !s.weight ? reps : html`${stepper('weight', s.weight ? fmt(s.weight, 2) : '–', tr === 'assisted' ? 'kg Hilfe' : /_2x$/.test(n.it.load) ? 'kg/Hantel' : 'kg', 'Gewicht')}${reps}`}</div>
    <div class="dock-go">${secs && t?.phase !== 'work' ? html`<button class="btn big dock-play" data-act="work" data-secs="${secs}" aria-label="${secs} Sekunden starten">${icon('play', 20)}${secs} s</button>` : ''}<button class="btn primary big dock-ok" data-act="done">Satz fertig</button></div></div>`;
}
/** Nächster sinnvoller Wert: Gewicht springt zur nächsten vorhandenen Hantel. */
function stepValue(it, s, f, dir) {
  const v = s[f] || 0;
  if (f === 'reps') return Math.max(1, Math.min(200, v + dir));
  if (f === 'secs') return Math.max(5, Math.min(1800, v + dir * 5));
  const r = rackFor(it.load);
  if (!r.length) return Math.max(0, Math.min(500, v + dir * 2.5));
  return (dir > 0 ? r.find(x => x > v + 1e-6) : r.filter(x => x < v - 1e-6).at(-1)) ?? v;
}
function step(o) {
  const x = D() && W.nextSet(D()), next = x && stepValue(x.it, x.s, o.f, o.dir);
  if (!x || next === (x.s[o.f] || 0)) return;
  A.editSet(x.it, x.s, o.f, next || null); buzz(6);
}
/** Tippen = ein Schritt, Halten = fortlaufend. Reagiert schon beim Berühren, nicht erst beim Loslassen. */
function onStep(e) {
  const b = e.target.closest?.('[data-step]');
  if (!b || e.button > 0) return;
  e.preventDefault(); stopHold(); viaPointer = true;
  const o = { f: b.dataset.f, dir: +b.dataset.step }; step(o);
  hold = setTimeout(() => { hold = setInterval(() => step(o), 80); }, 380);
}
function onStepKey(e) {
  const b = e.target.closest?.('[data-step]');
  if (!b || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault(); step({ f: b.dataset.f, dir: +b.dataset.step });
  root.querySelector(`[data-step="${b.dataset.step}"][data-f="${b.dataset.f}"]`)?.focus();
}
/** Unterstützung ist kein bewegtes Gewicht. */
const moved = (load, it) => (store.exMap().get(it.exercise_id)?.m.tracking === 'assisted' ? 0 : loadFactor(load));
const stopHold = () => { clearTimeout(hold); clearInterval(hold); hold = null; setTimeout(() => { viaPointer = false; }, 80); };
/** Screenreader lösen nur «click» aus, ohne Zeigerereignis davor. */
function onStepClick(e) {
  const b = e.target.closest?.('[data-step]');
  if (b && !viaPointer) step({ f: b.dataset.f, dir: +b.dataset.step });
}

function draw() {
  const d = D();
  if (!d) return;
  const st = W.stats(d, moved), isFlex = d.mode === 'flexibility';
  patch(root.querySelector('#head'), html`<button class="icon-btn" data-act="leave" aria-label="Verkleinern">${icon('down')}</button>
    <div class="grow"><b id="clock" class="num">0:00</b><span>${isFlex ? d.title : `${st.done} von ${plural(st.total, 'Satz', 'Sätzen')}`}</span></div>
    <button class="btn slim" data-act="finish">Beenden</button><i></i>`);
  root.querySelector('#head').style.setProperty('--p', isFlex ? (d.at + 1) / d.items.length : st.total ? st.done / st.total : 0);
  tickClock();
  const box = root.querySelector('#items');
  if (isFlex) {
    const it = d.items[d.at], e = ex(it), note = store.setting('notes', {})[e.id];
    if (box._at !== d.at) {
      box._at = d.at;
      render(box, html`<div class="flex-view" data-key="${it.key}"><div class="media"></div><h2>${e.name}</h2><p class="muted">${d.at + 1} von ${d.items.length}</p>${note ? html`<p class="ex-note">${note}</p>` : ''}</div>`);
      fillMedia(box.querySelector('.media'), e);
    }
    patch(root.querySelector('#dock'), html`<div class="dock-end cols">${d.at ? html`<button class="btn big" data-act="prev">Zurück</button>` : ''}<button class="btn primary big" data-act="next">${d.at < d.items.length - 1 ? 'Weiter' : 'Fertig'}</button></div>`);
    return;
  }
  const cur = W.nextSet(d);
  const lastDone = d.items.flatMap(it => it.sets.map(s => ({ it, s }))).filter(x => x.s.done).sort((a, b) => a.s.at.localeCompare(b.s.at)).at(-1);
  const keys = d.items.map(i => i.key);
  [...box.children].forEach(c => { if (!keys.includes(c.dataset.key)) c.remove(); });
  d.items.forEach((it, i) => {
    let el = box.querySelector(`:scope > [data-key="${it.key}"]`);
    if (!el) { el = document.createElement('section'); el.dataset.key = it.key; }
    if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
    el.className = `ex ${it.group ? 'in-ss' : ''} ${it.group && d.items[i + 1]?.group === it.group ? 'ss-next' : ''}`;
    patch(el, itemHtml(d, it, i, cur));
  });
  patch(root.querySelector('#dock'), dock(d, lastDone));
  just = null; tickClock();
}
function tickClock() {
  const d = D(), q = s => root.querySelector(s);
  if (q('#clock')) q('#clock').textContent = clock(Math.floor(A.elapsed()));
  if (d?.timer && q('#time')) {
    q('#time').textContent = clock(Math.ceil(A.remaining()));
    q('#fill').style.transform = `scaleX(${Math.min(1, A.remaining() / d.timer.duration)})`;
  }
}
function scrollToNext() {
  const n = D() && W.nextSet(D());
  if (n && store.setting('autoscroll', true)) root.querySelector(`#items [data-set="${n.s.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function openValues(it, s) {
  valueSheet({
    ex: ex(it), load: it.load, set: s, mode: D().mode, title: ex(it).name,
    onChange: (f, v) => A.editSet(it, s, f, v),
    onDone: s.done ? null : e => { if (doubled(e)) return; lastTap = performance.now(); if (A.completeSet(it, s)) scrollToNext(); },
  });
}
const menu = items => html`<div class="menu">${items.filter(Boolean).map(([act, label, cls]) => html`<button data-act="${act}" class="${cls || ''}">${label}</button>`)}</div>`;

const H = {
  leave: () => go('heute'),
  media: el => showMedia(store.exMap().get(el.dataset.id)),
  edit: el => { const { it, s } = find(el); openValues(it, s); },
  done: (el, e) => { if (doubled(e)) return; const { it, s } = find(el), keys = el.matches(':focus-visible') && el.closest('.dock'); just = s.id; if (A.completeSet(it, s)) { lastTap = performance.now(); scrollToNext(); if (keys) root.querySelector('.dock-ok')?.focus(); } else openValues(it, s); },
  why: el => { const { it } = find(el); it.why = !it.why; A.active.save(); },
  reopen: (el, e) => { if (doubled(e)) return; const { it, s } = find(el); A.reopenSet(it, s); },
  rir: el => { const { it, s } = find(el); const keys = el.matches(':focus-visible'); A.editSet(it, s, 'rir', +el.dataset.v); if (keys) root.querySelector('.dock-ok')?.focus(); },
  addSet: el => { const { it } = find(el); W.addSet(it); A.renumber(it); A.active.save(); },
  useRec: el => {
    const { it } = find(el), r = rec(it);
    it.sets.forEach(s => { if (!s.done && s.type === 'work') { if (r.seconds) s.secs = r.seconds; else { s.weight = r.weight || null; s.reps = r.reps; } } });
    it.hideRec = true; A.active.save();
  },
  less: () => A.shiftTimer(-15), moreT: () => A.shiftTimer(15), skip: () => A.stopTimer(),
  work: el => {
    const { it, s } = find(el);
    A.startTimer('work', +el.dataset.secs, { key: it.key, set: s.id });
  },
  prev: () => { D().at--; A.active.save(); },
  next: () => {
    const d = D();
    d.items[d.at].sets.forEach(s => { s.done = true; s.at = new Date().toISOString(); });
    if (d.at < d.items.length - 1) { d.at++; A.active.save(); } else finish();
  },
  setMenu: el => {
    const { it, s } = find(el), i = it.sets.indexOf(s);
    const type = k => () => { s.type = k; A.renumber(it); A.active.save(); m.close(); };
    const m = sheet({
      title: `Satz ${i + 1}`,
      content: menu([s.type !== 'work' && ['work', 'Als Arbeitssatz zählen'], s.type !== 'warmup' && ['warmup', 'Als Aufwärmsatz markieren'], s.type !== 'drop' && ['drop', 'Als Drop-Satz markieren'], ['dup', 'Satz duplizieren'], ['del', 'Satz löschen', 'bad']]),
      handlers: {
        work: type('work'), warmup: type('warmup'), drop: type('drop'),
        dup: () => { it.sets.splice(i + 1, 0, { ...s, id: W.uid(), done: false, at: null, pr: false, rir: null, rpe: null, prev: null }); A.renumber(it); A.active.save(); m.close(); },
        del: () => { m.close(); A.deleteSet(it, s); },
      },
    });
  },
  itemMenu: el => itemMenu(find(el).it),
  add: async () => {
    const ids = await pickExercises({ exclude: D().items.map(i => i.exercise_id), mode: D().mode });
    if (ids.length) A.addItems(ids);
  },
  finish: () => finish(),
};

function itemMenu(it) {
  const d = D(), i = d.items.indexOf(it), e = ex(it), nextIt = d.items[i + 1];
  const grouped = nextIt && it.group && nextIt.group === it.group;
  const warm = it.sets.some(s => s.type === 'warmup') ? [] : W.warmupSets(it, rackFor(it.load));
  const run = fn => () => { m.close(); fn(); };
  const save = () => { W.normalizeGroups(d.items); A.active.save(); };
  const m = sheet({
    title: e.name,
    content: menu([
      warm.length && ['warm', `Aufwärmen mit ${warm.map(s => `${fmt(s.weight, 2)} kg × ${s.reps}`).join(', ')}`],
      ['drop', 'Drop-Satz anhängen'], ['swap', 'Übung ersetzen'],
      nextIt && ['ss', grouped ? 'Supersatz lösen' : `Supersatz mit ${ex(nextIt).name}`],
      i > 0 && ['up', 'Nach oben verschieben'], nextIt && ['down', 'Nach unten verschieben'],
      ['rest', `Pause ändern (${clock(restOf(it))})`], ['load', `Gerät ändern (${LOADS[it.load]})`], ['note', 'Notiz zur Übung'], ['rm', 'Übung entfernen', 'bad'],
    ]),
    handlers: {
      warm: run(() => { it.sets.unshift(...warm); save(); }),
      drop: run(() => { W.addSet(it, 'drop'); A.renumber(it); save(); }),
      swap: run(async () => {
        const plan = { items: d.items.map(x => ({ exercise_id: x.exercise_id, sets: x.sets.length })), dupMode: d.mode };
        const [id] = await pickExercises({ title: 'Übung ersetzen', multi: false, exclude: d.items.map(x => x.exercise_id), suggested: substitutes(plan, it.exercise_id, { dupMode: d.mode }), mode: d.mode });
        if (id) A.replaceItem(it, id);
      }),
      ss: run(() => {
        if (grouped) d.items.forEach((x, k) => { if (k > i && x.group === it.group) x.group = `${x.group}'`; });
        else { const g = nextIt.group || it.group || 'Z'; it.group = g; nextIt.group = g; }
        save();
      }),
      up: run(() => A.moveItem(it, -1)), down: run(() => A.moveItem(it, 1)),
      rest: run(() => {
        const r = sheet({ title: 'Pause nach jedem Satz', content: html`<div class="grid-n wide">${[30, 45, 60, 75, 90, 120, 150, 180, 210, 240, 300].map(v => html`<button data-act="v" data-v="${v}" aria-pressed="${restOf(it) === v}">${clock(v)}</button>`)}</div>`, handlers: { v: b => { it.rest = +b.dataset.v; save(); r.close(); } } });
      }),
      load: run(() => {
        const r = sheet({ title: 'Gerät', content: html`<div class="menu">${Object.entries(LOADS).map(([k, l]) => html`<button data-act="v" data-v="${k}">${l}${k === it.load ? ' (aktuell)' : ''}</button>`)}</div>`, handlers: { v: b => { changeLoad(it, b.dataset.v); r.close(); } } });
      }),
      note: run(() => editNote(e)),
      rm: run(async () => {
        if (!it.sets.some(s => s.done) || await confirmSheet({ title: 'Übung entfernen?', text: 'Die bereits protokollierten Sätze dieser Übung in diesem Training werden gelöscht.', confirm: 'Übung entfernen', danger: true })) A.removeItem(it);
      }),
    },
  });
}
function changeLoad(it, load) {
  if (load === it.load) return;
  it.load = load;
  const f = W.prefill(ex(it), it.sets.length, store.get('set_log'), { load, reps: it.reps, exMap: store.exMap() });
  it.sets.forEach((s, k) => { if (!s.done) Object.assign(s, { weight: f[k].weight, reps: f[k].reps, prev: f[k].prev }); });
  A.renumber(it); A.active.save();
}
export function editNote(e) {
  const s = sheet({
    title: `Notiz zu ${e.name}`,
    content: html`<textarea class="input" placeholder="Zum Beispiel Bankwinkel, Griff oder Technikhinweis">${store.setting('notes', {})[e.id] || ''}</textarea><button class="btn primary big" style="margin-top:12px" data-act="ok">Notiz speichern</button>`,
    handlers: {
      ok: () => {
        const n = { ...store.setting('notes', {}) }, v = s.body.querySelector('textarea').value.trim();
        if (v) n[e.id] = v; else delete n[e.id];
        store.saveSetting('notes', n); s.close(); toast('Notiz gespeichert');
      },
    },
  });
  s.body.querySelector('textarea').focus();
}

function finish() {
  const d = D(), st = W.stats(d, moved), isFlex = d.mode === 'flexibility', open = st.total - st.done, empty = !st.done;
  const prs = d.items.flatMap(i => i.sets).filter(s => s.pr).length;
  const ses = d.session_id && store.byId('sessions', d.session_id), changed = !isFlex && A.planChanged();
  const stat = (v, l) => html`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  const s = sheet({
    title: empty ? 'Noch nichts protokolliert' : 'Training beenden',
    content: html`${empty ? html`<p class="sheet-text">Du kannst weitertrainieren oder das Training verwerfen.</p>` : html`
      <div class="stats">${stat(Math.max(1, Math.round(A.elapsed() / 60)), 'Minuten')}${isFlex ? '' : html`${stat(st.done, st.done === 1 ? 'Satz' : 'Sätze')}${stat(fmt(st.volume, 0), 'kg bewegt')}`}${prs ? stat(prs, prs === 1 ? 'Bestwert' : 'Bestwerte') : ''}</div>
      ${open > 0 && !isFlex ? html`<p class="note" style="margin-top:16px">${plural(open, 'offener Satz wird', 'offene Sätze werden')} nicht gespeichert.</p>` : ''}
      <label class="field" style="margin-top:16px"><span>Notiz zum Training</span><textarea class="input" id="note">${d.note || ''}</textarea></label>
      ${changed ? html`<div style="margin-top:8px">${ses ? html`<label class="switch"><span>Geänderte Übungen dauerhaft in «${ses.title}» übernehmen</span><input type="checkbox" id="toPlan"></label>` : ''}<label class="switch"><span>Als neue Vorlage speichern</span><input type="checkbox" id="toTpl"></label></div>` : ''}
      <button class="btn primary big" style="margin-top:16px" data-act="save">Training speichern</button>`}
      <div class="cols" style="margin-top:8px"><button class="btn" data-act="__close">Weitertrainieren</button><button class="btn danger" data-act="discard">Verwerfen</button></div>`,
    handlers: {
      save: async () => {
        d.note = s.body.querySelector('#note').value.trim();
        const plan = A.asPlan(), title = autoTitle(d.mode, plan.map(p => p.exercise_id));
        if (s.body.querySelector('#toPlan')?.checked) store.put('sessions', { ...ses, exercise_ids: plan, title: sessionTitle(ses, d.mode, plan.map(p => p.exercise_id)) });
        if (s.body.querySelector('#toTpl')?.checked) store.put('sessions', { id: W.uid(), week: 'TEMPLATE', weekday: 'mo', dup_mode: d.mode, exercise_ids: plan, rest_seconds: d.rest, work_seconds: d.work, title, created_at: new Date().toISOString() });
        s.close(); await A.finishWorkout(); toast('Training gespeichert'); go('heute');
      },
      discard: async () => {
        s.close();
        if (empty || isFlex || await confirmSheet({ title: 'Training verwerfen?', text: `${plural(st.done, 'protokollierter Satz wird', 'protokollierte Sätze werden')} gelöscht. Das lässt sich nicht rückgängig machen.`, confirm: 'Training verwerfen', danger: true })) { await A.discardWorkout(); go('heute'); }
      },
    },
  });
}

export default {
  mount(el) {
    root = el; recs = new Map();
    const d = D();
    if (!d) { redirect('heute'); return; }
    document.body.classList.add('focus');
    render(root, html`<header class="wo-head" id="head"></header><div id="items"></div>${d.mode === 'flexibility' ? '' : html`<button class="btn big" style="margin-top:24px" data-act="add">Übung hinzufügen</button>`}<div class="dock" id="dock"></div>`);
    on(root, H); draw();
    root.addEventListener('pointerdown', onStep); root.addEventListener('keydown', onStepKey); root.addEventListener('click', onStepClick);
    root.addEventListener('contextmenu', e => { if (e.target.closest('[data-step]')) e.preventDefault(); });
    ['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, stopHold)); setTimeout(scrollToNext, 60);
    off = [
      () => { stopHold(); ['pointerup', 'pointercancel', 'blur'].forEach(t => removeEventListener(t, stopHold)); },
      A.active.on((w, x) => { if (w === 'tick') tickClock(); else if (w === 'scroll') scrollToNext(); else if (w === 'values') openValues(x.it, x.s); else if (w !== 'end') draw(); }),
      store.on(w => { if (w === 'user_settings' || w === 'thumbs') draw(); }),
    ];
  },
  unmount() { off.forEach(f => f()); off = []; document.body.classList.remove('focus'); },
};
