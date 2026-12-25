// Filter des Übungskatalogs: Leiste mit Schnellwahl und Sheet mit allen Merkmalen samt Trefferzahlen.
import { html, render, icon, sheet } from './dom.js';
import { FACETS, KEYS, countFilter, emptyFilter } from '../engine/filter.js';
import { fmt } from '../engine/util.js';

const flip = (a, v) => (a.includes(v) ? a.filter(x => x !== v) : [...a, v]);
/** Suchfeld und Schnellwahl. Gewählte Filter stehen vorne und lassen sich dort wieder entfernen. */
export const filterBar = (f, q, label = 'Übung suchen') => html`<div class="find"><input class="input" type="search" placeholder="${label}" aria-label="${label}" data-input="q" value="${q}" autocomplete="off" enterkeyhint="search"><button class="btn find-b" data-act="filter" aria-label="Filter${countFilter(f) ? `, ${countFilter(f)} aktiv` : ''}">${icon('filter', 22)}${countFilter(f) ? html`<b class="num">${countFilter(f)}</b>` : ''}</button></div>
  <div class="chips scroll quick">${quick(f)}</div>`;
export function quick(f) {
  const on = KEYS.flatMap(k => f[k].map(v => [k, v]));
  const chip = (k, v, sel) => html`<button class="chip" data-act="quick" data-f="${k}" data-k="${v}" aria-pressed="${sel}">${FACETS[k].opts[v]}${sel ? icon('close', 16) : ''}</button>`;
  return html`${on.map(([k, v]) => chip(k, v, true))}<button class="chip" data-act="quick" data-f="mine" aria-pressed="${f.mine}">Meine Geräte${f.mine ? icon('close', 16) : ''}</button>${Object.keys(FACETS.muscle.opts).filter(v => !f.muscle.includes(v)).map(v => chip('muscle', v, false))}`;
}
/** Wendet einen Tipp auf die Schnellwahl an. */
export const applyQuick = (f, el) => (el.dataset.f === 'mine' ? { ...f, mine: !f.mine } : { ...f, [el.dataset.f]: flip(f[el.dataset.f], el.dataset.k) });

/** count(f) → { total, counts }, onChange(f) wirkt sofort auf die Liste dahinter. */
export function filterSheet(f, { count, onChange }) {
  const wide = new Set();
  const view = () => {
    const { total, counts } = count(f);
    return html`${KEYS.map(k => {
      const all = Object.entries(FACETS[k].opts).map(([v, l]) => [v, l, counts[k].get(v) || 0]).filter(([v, , n]) => n || f[k].includes(v)), few = all.length > 12 && !wide.has(k), shown = few ? all.filter(([v], i) => i < 9 || f[k].includes(v)) : all;
      return all.length ? html`<section class="facet"><h3 class="label">${FACETS[k].label}</h3><div class="chips">${shown.map(([v, l, n]) => html`<button class="chip" data-act="opt" data-f="${k}" data-k="${v}" aria-pressed="${f[k].includes(v)}">${l}<span class="chip-n tnum">${fmt(n)}</span></button>`)}${few ? html`<button class="chip" data-act="wide" data-f="${k}">Weitere …</button>` : ''}</div></section>` : '';
    })}<label class="switch"><span>Nur mit meinen Geräten möglich</span><input type="checkbox" data-change="mine" ${f.mine ? html`checked` : ''}></label>
    <div class="picker-foot cols"><button class="btn big" data-act="reset" ${countFilter(f) ? '' : html`disabled`}>Zurücksetzen</button><button class="btn primary big" data-act="show">${total ? `${fmt(total)} zeigen` : 'Keine Treffer'}</button></div>`;
  };
  const upd = (next, focus) => { f = next; onChange(f); const y = s.body.scrollTop; render(s.body, view()); s.body.scrollTop = y; if (focus) s.body.querySelector(focus)?.focus({ preventScroll: true }); };
  const s = sheet({
    title: 'Filter', className: 'tall', content: view(),
    handlers: {
      opt: b => upd({ ...f, [b.dataset.f]: flip(f[b.dataset.f], b.dataset.k) }, `[data-f="${b.dataset.f}"][data-k="${b.dataset.k}"]`),
      wide: b => { wide.add(b.dataset.f); upd(f); }, mine: i => upd({ ...f, mine: i.checked }, '[data-change=mine]'),
      reset: () => upd(emptyFilter()), show: () => s.close(),
    },
  });
  return s;
}
