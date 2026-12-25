// <ex-figure>: 3D-Figur einer Übung, als Vorschaubild oder drehbar (live). data-lib = Bibliotheks-ID, data-ex = eigene Übung.
// Alle Figuren teilen sich einen Grafikkontext (stage3d.js). Ohne WebGL2 oder ohne passende Bewegung bleibt der bisherige Inhalt.
import { store } from '../core/app-store.js';
import { loadFigures, figuresReady, move, hasMove } from '../core/figures.js';
import { html, raw, render, icon } from './dom.js';
import { figure } from './figure.js';
import { openLibrary, ready, libraryId } from './library.js';

let stage = null, broken = false, loopSeconds = null; // der 3D-Teil lädt erst, wenn eine Figur sichtbar wird
/** Lädt Daten und Grafik. Wirft, wenn beides nicht geht. */
async function getStage() {
  if (broken) throw new Error('WebGL2 fehlt');
  const [d, g] = await Promise.all([loadFigures(), import('./stage3d.js')]); loopSeconds = g.loopSeconds;
  if (!stage || stage.lost) { try { stage = g.createStage(d.meta, d.bin); } catch (e) { broken = true; throw e; } }
  return stage;
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ownFirst = id => store.setting('own_media', []).includes(id);
/** Bibliotheks-ID zu einer eigenen Übung, sofern nicht eine eigene Datei Vorrang hat. */
const idOf = el => (el.dataset.lib ? el.dataset.lib : ownFirst(el.dataset.ex) ? null : libraryId(store.exMap().get(el.dataset.ex)));

// ── Vorschaubilder ── ein neues Bild je Bildschirmbild, damit das Scrollen ruhig bleibt
const shots = new Map(), queue = new Set(); let running = false;
const themeOf = el => { const s = getComputedStyle(el), v = n => s.getPropertyValue(n).trim(); return { dark: document.documentElement.dataset.theme !== 'light', bg: v('--fig-bg') || v('--surface'), ink: v('--ink'), hot: v('--muscle') }; };
const keyOf = (id, px, th) => `${id} ${px} ${th.bg}`;
function shot(id, px, th) {
  const k = keyOf(id, px, th); let c = shots.get(k);
  if (c) { shots.delete(k); shots.set(k, c); return c; }
  const m = move(id), at = m.time.slice(0, m.still).reduce((s, [h, d]) => s + h + d, 0) + (m.time[m.still]?.[0] || 0) / 2;
  stage.draw(m, at, { yaw: m.cam[0], el: m.cam[1], bare: true, zoom: 1.12, gain: px < 220 ? 1.7 : 1.15 }, th, px);
  c = document.createElement('canvas'); c.className = 'in'; stage.copy(c, px); shots.set(k, c);
  if (shots.size > 90) shots.delete(shots.keys().next().value);
  return c;
}
function pump() {
  let th = null; // schon gezeichnete Bilder kosten fast nichts, darum nur bei einem neuen aufhören
  for (const el of queue) { queue.delete(el); if (!el.isConnected) continue; const px = el.size || el.px(); th ??= themeOf(el); const known = shots.has(keyOf(el.id3, px, th)); el.paint(px, th); if (!known) break; }
  running = queue.size > 0; if (running) requestAnimationFrame(pump);
}
const near = new IntersectionObserver(l => l.forEach(x => x.target.seen(x.isIntersecting, x.boundingClientRect.width)), { rootMargin: '300px' });
const STYLE = ':host{display:block;position:relative;width:100%;height:100%;overflow:hidden}canvas{display:block;width:100%;height:100%}canvas.in{animation:i .18s ease-out}@keyframes i{from{opacity:0}}:host([data-live]) canvas{touch-action:pan-y;cursor:grab}:host([data-live]) canvas:active{cursor:grabbing}button{position:absolute;right:6px;bottom:6px;width:48px;height:48px;border:0;background:none;color:var(--muted);display:grid;place-items:center;cursor:pointer}p{position:absolute;left:16px;bottom:18px;margin:0;font-size:13px;color:var(--muted);pointer-events:none;transition:opacity .2s}p.off{opacity:0}[hidden]{display:none!important}@media(prefers-reduced-motion:reduce){canvas.in{animation:none}}';
const sheetCss = new CSSStyleSheet(); sheetCss.replaceSync(STYLE);
// Neu eingefügte Figuren gemeinsam vor dem nächsten Bild behandeln: erst alle messen, dann alle zeichnen
let fresh = [];
function settle() {
  const list = fresh.filter(e => e.isConnected); fresh = []; list.forEach(e => near.observe(e));
  if (!figuresReady() || !stage || stage.lost || !shots.size) return;
  const hit = list.filter(e => !e.live && (e.dataset.lib || ready())).map(e => { const id = idOf(e); return id && hasMove(id) ? [e, id, e.px()] : null; }).filter(x => x?.[2]); if (!hit.length) return;
  const th = themeOf(hit[0][0]); for (const [e, id, px] of hit) if (shots.has(keyOf(id, px, th))) { e.id3 = id; e.paint(px, th); }
}
const PAUSE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>', PLAY = String(icon('play', 22));

class ExFigure extends HTMLElement {
  static observedAttributes = ['data-lib', 'data-ex'];
  constructor() { super(); const r = this.attachShadow({ mode: 'open' }); r.adoptedStyleSheets = [sheetCss]; r.append(document.createElement('slot')); }
  attributeChangedCallback(n, old, now) { if (this.isConnected && old !== null && old !== now) { this.stop(); this.id3 = undefined; this.drawn = false; this.resolve(); } }
  connectedCallback() { if (!fresh.length) queueMicrotask(settle); fresh.push(this); }
  disconnectedCallback() { near.unobserve(this); queue.delete(this); this.stop(); }
  get live() { return this.hasAttribute('data-live'); }
  px(w = this.clientWidth) { return Math.min(420, Math.round(w * Math.min(devicePixelRatio || 1, 2.5))); }
  seen(v, w) {
    this.visible = v; if (w) this.size = this.px(w);
    if (v) this.resolve();
    else { queue.delete(this); this.stop(); if (this.drawn && !this.live) { this.canvas.remove(); this.canvas = null; this.drawn = false; } } // Speicher freigeben
  }
  async resolve() {
    if (this.id3 === undefined) {
      try { if (this.dataset.ex && !ownFirst(this.dataset.ex) && !store.exMap().get(this.dataset.ex)?.meta?.library_id) await openLibrary(); await getStage(); } catch (e) { this.fail(e); return; }
      const id = idOf(this); this.id3 = id && hasMove(id) ? id : null;
    } else if (this.id3) try { await getStage(); } catch (e) { this.fail(e); return; }
    if (!this.isConnected) return;
    if (!this.id3) { this.fail(); return; }
    if (this.live) { if (this.visible) this.start(); } else if (this.visible && !this.drawn) { queue.add(this); if (!running) { running = true; requestAnimationFrame(pump); } }
  }
  /** Keine Figur möglich: eigene Datei, schematische Figur oder Symbol. */
  fail(err) {
    this.shadowRoot.replaceChildren(document.createElement('slot')); this.canvas = null;
    this.toggleAttribute('data-none', true); this.dispatchEvent(new CustomEvent('nofigure', { detail: err }));
    if (this.live || this.firstChild) return;
    const ex = store.exMap().get(this.dataset.ex), t = ex && store.thumb(ex.id), f = ex && !t && figure(ex);
    render(this, t ? html`<img src="${t}" alt="" loading="lazy" decoding="async">` : f ? raw(f) : icon('dumbbell', 22));
  }
  frame() {
    if (this.canvas) return this.canvas;
    this.canvas = document.createElement('canvas'); this.canvas.className = 'in'; this.shadowRoot.replaceChildren(this.canvas); return this.canvas;
  }
  paint(px = this.px(), th = themeOf(this)) {
    if (!px || !this.id3 || !this.isConnected || stage.lost) return;
    const src = shot(this.id3, px, th); this.drawn = true; if (this.canvas === src) return;
    // Das gezeichnete Bild direkt einhängen; kopiert wird nur, wenn dieselbe Figur schon anderswo steht
    let c = src; if (src.isConnected) { c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); }
    this.canvas = c; this.shadowRoot.replaceChildren(c);
  }

  // ── Drehbare Ansicht ──
  start() {
    if (this.raf) return;
    if (!this.view) this.build();
    if (this.view.id !== this.id3) { const m = move(this.id3); this.m = m; Object.assign(this.view, { id: this.id3, t: 0, dirty: true }); if (!this.view.touched) Object.assign(this.view, { yaw: m.cam[0], el: m.cam[1] }); this.view.home = m.cam[0]; const still = m.keys.length < 2; this.btn.hidden = still; this.view.len = loopSeconds(m); if (calm.matches && !still) this.view.t = m.time.slice(0, m.still).reduce((s, [h, d]) => s + h + d, 0); }
    let last = 0, slow = 0, n = 0;
    const tick = now => {
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min(.1, last ? (now - last) / 1000 : 0), v = this.view, gap = now - last; last = now;
      // Schafft das Gerät keine 30 Bilder je Sekunde, sinkt die Auflösung
      if (gap < 400 && v.play && ++n > 20) { slow = slow * .9 + gap * .1; if (slow > 36 && v.res > .5) { v.res -= .25; slow = 0; n = 0; } }
      if (v.play && v.len) { v.t += dt; v.dirty = true; }
      if (!v.grab) {
        if (Math.abs(v.vy) > .5) { v.yaw += v.vy * dt; v.vy *= Math.exp(-dt * 3.2); v.dirty = true; }
        else if (!v.touched && !calm.matches) { v.age += dt; v.yaw = v.len ? v.home + Math.sin(v.age * .45) * 16 : v.home + v.age * 14; v.dirty = true; }
      }
      const c = this.canvas, d = Math.min(devicePixelRatio || 1, 2.5) * v.res, w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d);
      if (!w || (!v.dirty && c.width === w && c.height === h)) return;
      if (stage.lost) { this.stop(); this.resolve(); return; }
      v.dirty = false; stage.draw(this.m, v.t, v, themeOf(this), w, h); stage.copy(c, w, h);
    };
    this.raf = requestAnimationFrame(tick);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  build() {
    const v = this.view = { yaw: 0, el: 0, zoom: 1, t: 0, vy: 0, age: 0, res: 1, play: !calm.matches, touched: false, grab: false, dirty: true };
    const c = this.frame(), p = new Map(), root = this.shadowRoot; let tap = 0, lastT = 0, pinch = 0;
    root.append(Object.assign(document.createElement('p'), { textContent: 'Ziehen zum Drehen' }), this.btn = document.createElement('button')); const hint = root.querySelector('p'); hint.hidden = !!localStorage.getItem('fbl-3d');
    c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Ausführung${this.getAttribute('label') ? ` ${this.getAttribute('label')}` : ''}, 3D-Figur. Pfeiltasten drehen, Leertaste hält an.`);
    const label = () => { this.btn.innerHTML = v.play ? PAUSE : PLAY; this.btn.setAttribute('aria-label', v.play ? 'Anhalten' : 'Abspielen'); }, toggle = () => { v.play = !v.play; label(); }; label(); this.btn.type = 'button'; this.btn.onclick = toggle;
    const turned = () => { v.touched = true; v.dirty = true; if (!hint.hidden && !hint.className) { hint.className = 'off'; localStorage.setItem('fbl-3d', '1'); } };
    const span = () => { const [a, b] = [...p.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    c.addEventListener('pointerdown', e => { if (e.button) return; try { c.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } p.set(e.pointerId, { x: e.clientX, y: e.clientY }); v.grab = true; v.vy = 0; lastT = e.timeStamp; if (p.size === 2) pinch = span() / v.zoom; });
    c.addEventListener('pointermove', e => {
      const q = p.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y, dt = Math.max(8, e.timeStamp - lastT); q.x = e.clientX; q.y = e.clientY; lastT = e.timeStamp; if (!dx && !dy) return;
      if (p.size > 1) { v.zoom = Math.min(2.6, Math.max(.7, span() / pinch)); turned(); return; }
      const k = 260 / c.clientWidth; v.yaw -= dx * k; v.el = Math.min(85, Math.max(-12, v.el + dy * k * .6)); v.vy = v.vy * .6 - dx * k / dt * 1000 * .4; turned();
    });
    const up = e => { if (!p.delete(e.pointerId)) return; v.grab = p.size > 0; if (e.timeStamp - lastT > 80 || calm.matches) v.vy = 0; if (e.type === 'pointerup' && !p.size) { if (e.timeStamp - tap < 320 && Math.abs(v.vy) < 20) { Object.assign(v, { zoom: 1, yaw: this.m.cam[0], el: this.m.cam[1], vy: 0, touched: false, age: 0, dirty: true }); tap = 0; } else tap = Math.abs(v.vy) < 20 ? e.timeStamp : 0; } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('keydown', e => { const d = { ArrowLeft: [15, 0], ArrowRight: [-15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]; if (d) { v.yaw += d[0]; v.el = Math.min(85, Math.max(-12, v.el + d[1])); turned(); e.preventDefault(); } else if (e.key === ' ' && v.len) { toggle(); e.preventDefault(); } });
  }
}
customElements.define('ex-figure', ExFigure);
new MutationObserver(() => { shots.clear(); document.querySelectorAll('ex-figure').forEach(e => { if (e.live) { if (e.view) e.view.dirty = true; } else if (e.drawn) e.paint(); }); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
/** Für das Vorladen vor einem Training und «offline speichern». */
export const preload = () => loadFigures().then(() => true, () => false);
