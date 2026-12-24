import { bestAspect, clampBox, fitAspect } from '/analyse.mjs';

const $ = (s, r = document) => r.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), time = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
const RIGHTS = { eigen: 'Eigene Aufnahme', lizenziert: 'Lizenziert oder mit Erlaubnis', gemeinfrei: 'Gemeinfrei (CC0, Public Domain)', 'ungeklärt': 'Ungeklärt, nur privat' };
const FILTER = { offen: 'Offen', freigegeben: 'Freigegeben', alle: 'Alle' }, RATIO = { '1:1': 1, '3:4': .75, '4:3': 4 / 3 };
let S = { assets: [], exercises: [], pose: false }, cur = null, filter = 'offen', raf = 0, drawn = null, drag = null, saveT, pollT;

function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('show'), 4500); }
async function api(p, body) {
  const r = await fetch(`/api/${p}`, body === undefined ? {} : { method: 'POST', headers: { 'x-studio': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json();
  if (!r.ok) throw new Error(j.error); return j;
}
const guard = fn => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message); } };
const asset = () => S.assets.find(a => a.id === cur);
const put = a => { const i = S.assets.findIndex(x => x.id === a.id); if (i < 0) S.assets.unshift(a); else S.assets[i] = a; };

const stage = a => a && [a.id, a.file, a.state, a.error, !!a.edit].join();
const reload = guard(async () => {
  clearTimeout(pollT); const before = stage(asset()); S = await api('state'); if (cur && !asset()) cur = null;
  list(); if (stage(asset()) !== before) show(); // nur neu zeichnen, wenn sich der Bearbeitungsstand geändert hat
  if (S.assets.some(x => x.state)) pollT = setTimeout(reload, 900);
});

function status(a) {
  if (a.state || a.error) return a.state || a.error;
  if (a.status === 'freigegeben') return a.distributable ? 'Freigegeben, verteilbar' : 'Freigegeben, nur privat';
  return !a.file ? `${a.reference.platform}, Video fehlt` : a.exercise ? 'Bereit zur Prüfung' : 'Übung zuordnen';
}
function list() {
  const n = k => S.assets.filter(a => k === 'alle' || a.status === k).length, l = S.assets.filter(a => filter === 'alle' || a.status === filter);
  $('#filter').innerHTML = Object.entries(FILTER).map(([k, t]) => `<button role="tab" data-act="filter" data-k="${k}" aria-selected="${k === filter}">${t} ${n(k)}</button>`).join('');
  $('#list').innerHTML = l.map(a => `<button class="row" data-act="open" data-id="${a.id}" aria-current="${a.id === cur}">${a.proxy ? `<video src="/file/${a.id}/proxy#t=${(a.edit?.start || 0).toFixed(1)}" muted preload="metadata"></video>` : `<span class="ph">${a.file ? '…' : 'Link'}</span>`}<span><b>${esc(a.exercise?.name || a.name)}</b><span class="s">${esc(status(a))}</span></span></button>`).join('') || '<p class="note" style="padding:16px 8px">Hier ist noch nichts.</p>';
}

const exField = a => `<div class="field"><span>Übung</span><input class="input" id="ex" list="exs" value="${esc(a.exercise?.name)}" placeholder="Name eingeben" aria-label="Übung" autocomplete="off"><datalist id="exs">${S.exercises.map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>${!a.exercise && a.suggestions.length ? `<div class="chips">${a.suggestions.slice(0, 3).map(x => `<button class="chip" data-act="pick" data-id="${x.id}">${esc(x.name)}</button>`).join('')}</div>` : ''}</div>`;
const link = (url, text) => `<a class="plain" href="${esc(url)}" target="_blank" rel="noreferrer noopener">${esc(text)}</a>`;
const missing = a => [a.exercise ? '' : 'Übung zuordnen', ...a.missing].filter(Boolean).join(', ');
const canApprove = a => a.status !== 'freigegeben' && !missing(a);

function show() {
  cancelAnimationFrame(raf); drawn = null; const a = asset(), m = $('#main');
  if (!a) m.innerHTML = `<div class="start"><h2>Aus einem Video wird eine Übungsschleife</h2><p>Lege eine Datei ab. Das Studio sucht eine saubere Wiederholung, schlägt Ausschnitt und Übung vor und entfernt den Ton. Du prüfst das Ergebnis und gibst es frei.</p><p><strong>Links zu Instagram und YouTube</strong> werden als Referenz mit Zeitpunkt gemerkt. Das Studio lädt von dort nichts herunter, weil die Nutzungsbedingungen das nicht erlauben. Mit Zustimmung der Person kannst du die Originaldatei zum Link hinzufügen.</p></div>`;
  else if (!a.file) m.innerHTML = refView(a);
  else if (a.state || a.error || !a.edit) m.innerHTML = `<div class="start"><h2>${esc(a.name)}</h2><p>${esc(a.error || a.state || 'Wartet auf Analyse')}</p>${a.error ? '<p><button class="btn" data-act="remove">Entfernen</button></p>' : ''}</div>`;
  else {
    m.innerHTML = editor(a); const v = $('#v');
    v.addEventListener('loadedmetadata', () => { place(); v.currentTime = a.edit.start; v.play().catch(() => {}); }); place(); loop();
  }
}
function refView(a) {
  const r = a.reference, at = r.timestamp && r.platform.startsWith('YouTube') ? `${r.url}${r.url.includes('?') ? '&' : '?'}t=${Math.floor(r.timestamp)}s` : r.url;
  return `<div class="refbox"><h2 class="title">${esc(a.name)}</h2><p>${link(at, `Auf ${r.platform} ansehen`)}${r.author ? `<span class="muted">, von ${esc(r.author)}</span>` : ''}</p>
    <label class="field" style="max-width:220px"><span>Zeitpunkt in Sekunden</span><input class="input" id="ts" type="number" min="0" step="0.5" value="${r.timestamp}"></label>${exField(a)}
    <label class="drop" data-ref="${a.id}"><strong>Originaldatei hinzufügen</strong><span>mit Erlaubnis der Person oder aus eigener Aufnahme</span><input type="file" data-reffile="${a.id}" accept="video/*,.mkv,.gif" hidden></label>
    <p class="note">Von ${esc(r.platform.split(' ')[0])} wird nichts heruntergeladen. Der Link bleibt als Referenz gespeichert.</p><p><button class="btn danger" data-act="remove">Entfernen</button></p></div>`;
}
function editor(a) {
  const s = a.suggestion, e = a.edit, r = a.rights, conf = s.confidence >= .5 ? 'Klare Wiederholung' : s.confidence >= .2 ? 'Wahrscheinlich eine Wiederholung' : 'Unsicher, bitte von Hand prüfen';
  const nud = (f, l) => `<span class="nud">${l} <button data-act="nudge" data-f="${f}" data-d="-1" aria-label="${l} ein Bild früher">‹</button><output id="o-${f}"></output><button data-act="nudge" data-f="${f}" data-d="1" aria-label="${l} ein Bild später">›</button></span>`;
  return `<div class="ed"><h2 class="title">${esc(a.name)}</h2><div>
    <div class="stage"><div class="src"><video id="v" src="/file/${a.id}/proxy" muted playsinline preload="auto"></video><div class="shade"><div class="dim"><i id="dim"></i></div><div class="crop" id="crop">${['nw', 'ne', 'sw', 'se'].map(h => `<i data-h="${h}"></i>`).join('')}</div></div></div>
      <div class="loop"><canvas id="loop" width="440" height="440"></canvas><p>So läuft die Schleife</p></div></div>
    <div class="tl" id="tl">${wave(a)}<div class="sel" id="sel"><b data-e="start"></b><b data-e="end"></b></div><div class="head" id="head"></div></div>
    <div class="bar">${nud('start', 'Anfang')}${nud('end', 'Ende')}<span>Länge <output id="o-len"></output></span><button class="chip" data-act="play">Anhalten</button><button class="chip" data-act="suggest">Vorschlag wiederherstellen</button></div>
    <p class="find"><strong>${conf}.</strong> ${s.period ? `Eine Wiederholung dauert ${s.period.toFixed(1)} s, der Vorschlag enthält ${s.reps}.` : ''} ${s.notes.map(esc).join(' ')}</p>
    <div class="bar crops">${[['1:1', 'Quadrat'], ['3:4', 'Hoch'], ['4:3', 'Quer'], ['frei', 'Frei'], ['voll', 'Ganzes Bild']].map(([k, l]) => `<button class="chip" data-act="aspect" data-k="${k}" aria-pressed="${e.aspect === k}">${l}</button>`).join('')}<button class="chip" data-act="pose">Körper erkennen</button></div>
  </div><div class="form">${exField(a)}
    <div class="field"><span>Rechte am Video</span><div class="radio">${Object.entries(RIGHTS).map(([k, l]) => `<label><input type="radio" name="status" value="${k}" ${r.status === k ? 'checked' : ''}>${l}</label>`).join('')}</div></div>
    ${r.status && r.status !== 'eigen' ? `<label class="field"><span>Rechteinhaber</span><input class="input" data-r="holder" value="${esc(r.holder)}"></label><label class="field"><span>${r.status === 'ungeklärt' ? 'Herkunft' : 'Nachweis (Lizenz, Link oder Vereinbarung)'}</span><input class="input" data-r="evidence" value="${esc(r.evidence)}"></label>` : ''}
    ${r.status === 'ungeklärt' ? '<p class="note">Bleibt auf deinen Geräten und wird von jeder verteilbaren Version ausgeschlossen.</p>' : ''}
    ${a.reference ? `<div class="field"><span>Referenz</span>${link(a.reference.url, a.reference.url)}</div>` : ''}
    <div class="field"><span>Format</span><div class="seg">${[['webm', 'WebM (VP9)'], ['mp4', 'MP4 (H.264)']].map(([k, l]) => `<button data-act="format" data-k="${k}" aria-pressed="${e.format === k}">${l}</button>`).join('')}</div></div>
    ${a.duplicates.length ? `<div class="field"><span>Möglicherweise doppelt</span>${a.duplicates.map(d => `<button class="btn slim" data-act="open" data-id="${d.id}">${esc(d.name)}${d.exact ? ' (gleiche Datei)' : ''}</button>`).join('')}</div>` : ''}
    ${a.output && a.status === 'freigegeben' ? `<div class="field"><span>Freigegebene Datei</span><video id="out" src="/file/${a.id}/output?${a.output.sha256.slice(0, 8)}" autoplay loop muted playsinline></video><p class="note">${Math.round(a.output.bytes / 1000)} kB, ${a.output.width} × ${a.output.height}, ohne Ton</p></div>` : ''}
  </div></div><div class="act"><button class="btn danger" data-act="remove">Entfernen</button><span class="grow"></span><button class="btn primary" data-act="approve"></button></div>`;
}
function wave(a) {
  const m = a.motion || [], top = Math.max(4, ...m), w = 100 / (m.length || 1);
  return `<svg viewBox="0 0 100 84" preserveAspectRatio="none" aria-hidden="true">${m.map((v, i) => { const h = 3 + v / top * 62; return `<rect class="wave" x="${(i * w).toFixed(3)}" width="${(w * .7).toFixed(3)}" y="${(42 - h / 2).toFixed(1)}" height="${h.toFixed(1)}"/>`; }).join('')}</svg>`;
}

function place() {
  const a = asset(); if (!a?.edit || !$('#crop')) return; const e = a.edit, d = a.info.duration, c = { left: `${e.crop.x * 100}%`, top: `${e.crop.y * 100}%`, width: `${e.crop.w * 100}%`, height: `${e.crop.h * 100}%` };
  Object.assign($('#crop').style, c); Object.assign($('#dim').style, c); Object.assign($('#sel').style, { left: `${e.start / d * 100}%`, width: `${(e.end - e.start) / d * 100}%` });
  $('#o-start').textContent = time(e.start); $('#o-end').textContent = time(e.end); $('#o-len').textContent = `${(e.end - e.start).toFixed(2)} s`;
  const w = document.querySelectorAll('.wave'); w.forEach((x, i) => { const t = (i + .5) / w.length * d; x.classList.toggle('in', t >= e.start && t <= e.end); }); bottom();
}
function bottom() {
  const a = asset(), b = $('.act .primary'); if (!a || !b) return; const done = a.status === 'freigegeben';
  b.disabled = !canApprove(a); b.textContent = done ? 'Freigegeben' : 'Freigeben'; $('.act .grow').textContent = done ? 'Eine Änderung verlangt eine neue Freigabe.' : missing(a);
}
function loop() {
  const v = $('#v'), a = asset(); if (!v || !a?.edit) return; const e = a.edit;
  if (!v.paused && !v.seeking && (v.currentTime >= e.end - .02 || v.currentTime < e.start - .15)) v.currentTime = e.start;
  if (v.ended) { v.currentTime = e.start; v.play().catch(() => {}); }
  $('#head').style.left = `${v.currentTime / a.info.duration * 100}%`;
  if (v.videoWidth && !v.seeking && v.currentTime !== drawn) {
    const cv = $('#loop'), c = e.crop, w = c.w * v.videoWidth, h = c.h * v.videoHeight, H = Math.round(440 * h / w); if (Math.abs(cv.height - H) > 1) cv.height = H;
    cv.getContext('2d').drawImage(v, c.x * v.videoWidth, c.y * v.videoHeight, w, h, 0, 0, 440, cv.height); drawn = v.currentTime;
  }
  raf = requestAnimationFrame(loop);
}

// Speichern: Ziehen gesammelt nach kurzer Pause, alles andere sofort
let pending = null; const bodies = new Map(); // erkannter Körper je Video
const flush = guard(async () => { clearTimeout(saveT); if (!pending) return; const { id, body } = pending; pending = null; const r = await api(`asset/${id}/edit`, body); if (!pending) put(r); list(); if (id === cur) bottom(); });
const store = body => { pending = { id: cur, body: { ...(pending?.id === cur && pending.body), ...body } }; clearTimeout(saveT); saveT = setTimeout(flush, 250); };
const now = guard(async body => { await flush(); const id = cur, r = await api(`asset/${id}/edit`, body); put(r); list(); if (id === cur) show(); });
const setEdit = p => { Object.assign(asset().edit, p); drawn = null; place(); store({ edit: asset().edit }); };

const A = {
  filter: el => { filter = el.dataset.k; list(); },
  open: async el => { const id = el.dataset.id; await flush(); cur = id; if (filter !== 'alle' && asset()?.status !== filter) filter = 'alle'; list(); show(); },
  nudge: el => { const a = asset(), e = a.edit, f = el.dataset.f, t = e[f] + el.dataset.d / (a.info.fps || 25); setEdit({ [f]: f === 'start' ? cl(t, 0, e.end - .3) : cl(t, e.start + .3, a.info.duration) }); $('#v').currentTime = f === 'start' ? e.start : e.end - .05; },
  play: el => { const v = $('#v'); if (v.paused) { v.play(); el.textContent = 'Anhalten'; } else { v.pause(); el.textContent = 'Abspielen'; } },
  suggest: () => { const a = asset(); now({ edit: { start: a.suggestion.start, end: a.suggestion.end, ...bestAspect(bodies.get(a.id) || a.box, a.info.width, a.info.height) } }); },
  aspect: el => { const a = asset(), k = el.dataset.k; now({ edit: { aspect: k, crop: k === 'voll' ? { x: 0, y: 0, w: 1, h: 1 } : k === 'frei' ? a.edit.crop : fitAspect(bodies.get(a.id) || a.box, a.info.width, a.info.height, RATIO[k]) } }); },
  format: el => now({ edit: { format: el.dataset.k } }), pick: el => now({ exercise: el.dataset.id }),
  approve: guard(async el => { await flush(); el.disabled = true; el.textContent = 'Wird erstellt …'; try { const a = await api(`asset/${cur}/approve`, {}); put(a); toast(`${a.exercise.name} freigegeben, ${Math.round(a.output.bytes / 1000)} kB`); } finally { list(); show(); } }),
  remove: guard(async el => {
    if (el.dataset.sure) { pending = null; await api(`asset/${cur}/remove`, {}); S.assets = S.assets.filter(a => a.id !== cur); cur = null; list(); show(); return; }
    el.dataset.sure = 1; el.textContent = 'Wirklich entfernen?'; setTimeout(() => { if (el.isConnected) { delete el.dataset.sure; el.textContent = 'Entfernen'; } }, 3000);
  }),
  preview: guard(async () => { const r = await api('preview-file', {}); toast(r.count ? `${r.count} Medien in ${r.file}` : 'Noch keine freigegebenen Medien mit Übung.'); }),
  pose: guard(async el => {
    const id = cur; el.disabled = true;
    try {
      if (!S.pose) { el.textContent = 'Wird einmalig geladen …'; await api('pose', {}); S.pose = true; } el.textContent = 'Erkennt Körper …';
      const { detectBody } = await import('./pose.js'), a = asset(), v = $('#v'); v.pause(); const box = await detectBody(v, a.edit.start, a.edit.end); if (id !== cur) return; v.play().catch(() => {});
      if (!box) { toast('Kein Körper erkannt. Der Ausschnitt aus der Bewegung bleibt.'); return; }
      const body = clampBox(box); await now({ edit: bestAspect(body, a.info.width, a.info.height) }); bodies.set(id, body);
    } finally { if (el.isConnected) { el.disabled = false; el.textContent = 'Körper erkennen'; } }
  }),
};
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el && !el.disabled) A[el.dataset.act]?.(el); });

// Ziehen: Zeitleiste und Ausschnitt
document.addEventListener('pointerdown', e => {
  const tl = e.target.closest('#tl'), box = e.target.closest('#crop'), a = asset(); if (!a?.edit || !(tl || box)) return; e.preventDefault(); const D = a.info.duration, v = $('#v');
  if (tl) {
    const r = tl.getBoundingClientRect(), t = x => (x - r.left) / r.width * D, edge = e.target.dataset.e, s0 = { ...a.edit }, t0 = t(e.clientX), len = s0.end - s0.start;
    if (!e.target.closest('#sel')) { const st = cl(t0 - len / 2, 0, D - len); setEdit({ start: st, end: st + len }); v.currentTime = st; return; }
    drag = x => {
      const d = t(x.clientX) - t0;
      if (edge === 'start') { const s = cl(s0.start + d, 0, s0.end - .3); setEdit({ start: s }); v.currentTime = s; }
      else if (edge === 'end') { const n = cl(s0.end + d, s0.start + .3, D); setEdit({ end: n }); v.currentTime = Math.max(s0.start, n - .05); }
      else { const s = cl(s0.start + d, 0, D - len); setEdit({ start: s, end: s + len }); v.currentTime = s; }
    };
  } else {
    const r = $('.src').getBoundingClientRect(), c = { ...a.edit.crop }, h = e.target.dataset.h, x0 = e.clientX, y0 = e.clientY, ratio = RATIO[a.edit.aspect] && RATIO[a.edit.aspect] * a.info.height / a.info.width;
    drag = x => {
      const dx = (x.clientX - x0) / r.width, dy = (x.clientY - y0) / r.height; if (!h) { setEdit({ crop: { ...c, x: cl(c.x + dx, 0, 1 - c.w), y: cl(c.y + dy, 0, 1 - c.h) } }); return; }
      const L = h.includes('w'), T = h.includes('n'), fx = L ? c.x + c.w : c.x, fy = T ? c.y + c.h : c.y, mw = L ? fx : 1 - fx, mh = T ? fy : 1 - fy; let w = cl(c.w + (L ? -dx : dx), .1, mw), hh = cl(c.h + (T ? -dy : dy), .1, mh);
      if (ratio) { w = Math.min(Math.max(w, hh * ratio), mw, mh * ratio); hh = w / ratio; }
      setEdit({ crop: { x: L ? fx - w : fx, y: T ? fy - hh : fy, w, h: hh }, ...(a.edit.aspect === 'voll' && { aspect: 'frei' }) });
    };
  }
});
document.addEventListener('pointermove', e => drag?.(e));
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { drag = null; });

document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'files' || t.dataset.reffile) { upload([...t.files], t.dataset.reffile); t.value = ''; }
  if (t.id === 'ex') { const n = t.value.trim().toLowerCase(), x = S.exercises.find(q => q.name.toLowerCase() === n); if (n && !x) toast('Diese Übung gibt es nicht. Bitte aus der Liste wählen.'); else now({ exercise: x?.id || null }); }
  if (t.id === 'ts') store({ timestamp: +t.value }); if (t.name === 'status') now({ rights: { status: t.value } }); if (t.dataset.r) { asset().rights[t.dataset.r] = t.value; store({ rights: asset().rights }); }
});
const upload = guard(async (files, ref) => {
  for (const f of files) {
    const r = await fetch(`/api/upload?name=${encodeURIComponent(f.name)}${ref ? `&ref=${ref}` : ''}`, { method: 'POST', headers: { 'x-studio': '1' }, body: f }), j = await r.json();
    if (!r.ok) { toast(`${f.name}: ${j.error}`); continue; } put(j); if (!asset()) cur = j.id;
  }
  filter = 'offen'; list(); show(); reload();
});
for (const t of ['dragover', 'dragleave', 'drop']) document.addEventListener(t, e => { e.preventDefault(); const z = e.target.closest?.('.drop') || $('#drop'); z.classList.toggle('over', t === 'dragover'); if (t === 'drop' && e.dataTransfer.files.length) upload([...e.dataTransfer.files], z.dataset.ref); });
$('#drop').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#files').click(); } });
$('#refForm').addEventListener('submit', guard(async e => { e.preventDefault(); const f = e.target, a = await api('reference', { url: f.elements.url.value }); if (a.already) toast('Dieser Link ist schon gespeichert.'); f.reset(); await flush(); cur = a.id; filter = a.status; await reload(); show(); }));

document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
await reload(); show();
