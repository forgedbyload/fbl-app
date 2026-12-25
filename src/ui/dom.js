// Minimale UI-Hilfen: sicheres HTML-Template, delegierte Ereignisse, Sheets, Toast.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const part = v => (v == null || v === false || v === true) ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(part).join('') : esc(v);

/** Template-Tag: alle eingesetzten Werte werden maskiert, ausser verschachteltes html`…`/raw(). */
export function html(strings, ...vals) {
  let out = strings[0];
  for (let i = 0; i < vals.length; i++) {
    const v = vals[i], attr = typeof v === 'boolean' && strings[i].endsWith('="'); // aria-pressed="${bool}" → "true"/"false"
    out += (attr ? String(v) : part(v)) + strings[i + 1];
  }
  return new Raw(out);
}
export function render(el, content) { el.innerHTML = part(content); return el; }

/**
 * Delegierte Ereignisse. Klick: data-act="name", Eingabe: data-input="name", Änderung: data-change="name".
 * handlers.name(el, event) – el ist das Element mit dem data-Attribut.
 */
export function on(root, handlers) {
  for (const [type, attr] of [['click', 'act'], ['input', 'input'], ['change', 'change']]) {
    root.addEventListener(type, e => {
      const el = e.target.closest?.(`[data-${attr}]`);
      if (el && root.contains(el) && !el.disabled) handlers[el.dataset[attr]]?.(el, e);
    });
  }
}

let toastTimer;
export function toast(msg, action) {
  let el = document.getElementById('toast');
  render(el, html`<span>${msg}</span>${action ? html`<button type="button">${action.label}</button>` : ''}`);
  if (action) el.querySelector('button').onclick = () => { el.classList.remove('show'); action.run(); };
  el.classList.toggle('act', !!action); el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), action ? 6000 : 2600);
}

const open = [];
/** Öffnet ein Bottom-Sheet. Zurück-Taste (Android) schliesst es. Rückgabe: {el, body, close}. */
export function sheet({ title = '', content = '', handlers = {}, onClose, className = '' }) {
  const el = document.createElement('div');
  el.className = `sheet-wrap ${className}`;
  render(el, html`<div class="sheet-back" data-act="__close"></div>
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${title}">
      <header class="sheet-head"><h2>${title}</h2>
        <button class="icon-btn" data-act="__close" aria-label="Schliessen">${icon('close')}</button></header>
      <div class="sheet-body"></div></section>`);
  const body = el.querySelector('.sheet-body');
  render(body, content);
  const prev = document.activeElement;
  let closed = false, pushed = false;
  const api = {
    el, body,
    close(fromHistory = false) {
      if (closed) return;
      closed = true;
      open.splice(open.indexOf(api), 1);
      if (!fromHistory && pushed) settled(() => { popping = true; history.back(); });
      el.classList.add('closing');
      setTimeout(() => el.remove(), 180);
      prev?.focus?.({ preventScroll: true });
      onClose?.();
    },
  };
  const live = Object.fromEntries(Object.entries(handlers).map(([k, f]) => [k, (...a) => { if (!closed) return f(...a); }])); // während des Schliessens wirkt kein zweiter Tipp
  on(el, { ...live, __close: () => api.close() });
  el.addEventListener('keydown', e => { 
    if (e.key === 'Escape') { e.stopPropagation(); api.close(); }
    if (e.key !== 'Tab') return; // Fokus bleibt im Sheet
    const f = [...el.querySelectorAll('button, input, textarea, a[href]')].filter(x => !x.disabled && x.offsetParent), i = f.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0)?.focus(); }
  });
  document.body.append(el);
  open.push(api);
  settled(() => { if (!closed) { history.pushState({ sheet: true }, ''); pushed = true; } });
  el.querySelector('.sheet').tabIndex = -1;
  el.querySelector('.sheet').focus({ preventScroll: true });
  return api;
}
// history.back() wirkt verzögert. Navigation oder ein neues Sheet direkt nach dem Schliessen muss darauf warten,
// sonst macht das verspätete Zurück den neuen Schritt wieder rückgängig.
let popping = false;
const queue = [];
export function settled(fn) { if (popping) queue.push(fn); else fn(); }
/** Vom Router aufgerufen; true = Ereignis wurde von einem Sheet verbraucht. */
export function sheetPop() {
  if (popping) { popping = false; while (queue.length && !popping) queue.shift()(); return true; }
  if (open.length) { open.at(-1).close(true); return true; }
  return false;
}
export function confirmSheet({ title, text, confirm, danger = false, cancel = 'Abbrechen' }) {
  return new Promise(res => {
    let result = false;
    const s = sheet({
      title, onClose: () => res(result),
      content: html`<p class="sheet-text">${text}</p><div class="stack">
        <button class="btn ${danger ? 'danger' : 'primary'}" data-act="ok" disabled>${confirm}</button>
        <button class="btn" data-act="__close">${cancel}</button></div>`,
      handlers: { ok: () => { result = true; s.close(); } },
    });
    // Ein Doppeltipp auf den Auslöser darf nicht gleich bestätigen
    setTimeout(() => { s.body.querySelector('[data-act=ok]').disabled = false; }, 500);
  });
}

const P = {
  close: 'M6 6l12 12M18 6L6 18', filter: 'M4 7h16M7 12h10M10 17h4', back: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M5 12.5l4.5 4.5L19 7.5',
  more: 'M12 5.5v.01M12 12v.01M12 18.5v.01', play: 'M8 5.5v13l10.5-6.5z', today: 'M4 12.5L12 5l8 7.5M6.5 10.5V19h11v-8.5',
  plan: 'M5 6.5h14v13H5zM5 10.5h14M9 4v4M15 4v4', chart: 'M4.5 19.5h15M6.5 15.5l4-5 3.5 3 4.5-7', dumbbell: 'M3.5 10v4M6.5 7.5v9M6.5 12h11M17.5 7.5v9M20.5 10v4',
  search: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20 20', pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7', lock: 'M7 11h10v8H7zM9 11V8a3 3 0 016 0v3',
  swap: 'M5 8.5h13l-3-3M19 15.5H6l3 3', timer: 'M12 20a7 7 0 100-14 7 7 0 000 14zM12 9.5V13l2 1.5M10 3.5h4', up: 'M6 14.5l6-6 6 6', down: 'M6 9.5l6 6 6-6',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12', copy: 'M8.5 8.5h10v10h-10zM5.5 15.5v-10h10', gear: 'M4 7h8.5M17.500 7H20M4 17h2.500M11.500 17H20M15 9.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM9 19.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z', edit: 'M5 19l1-4L16 5l3 3L9 18z',
  note: 'M6 4.5h12v15H6zM9 9h6M9 12.5h6M9 16h3', link: 'M10 14l4-4M8.5 11.5L6 14a3 3 0 004 4l2.500-2.500M15.500 12.500L18 10a3 3 0 00-4-4l-2.500 2.500', cloud: 'M7.500 18a4 4 0 01-.5-8 5.500 5.500 0 0110.500 1.500A3.300 3.300 0 0117 18z',
};
/** Einheitliche Strich-Icons (24er-Raster, Strichstärke 1.75). */
export function icon(name, size = 24) {
  return raw(`<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[name] || ''}"/></svg>`);
}
export const haptics = { on: true };
export const buzz = p => { if (haptics.on) try { navigator.vibrate?.(p); } catch { /* nicht unterstützt */ } };
