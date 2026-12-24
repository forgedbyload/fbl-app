// Verwaltung der Medien im Studio: Quellen, Rechte, Zuordnung, Duplikate, Freigabe. Alles liegt lokal in studio-data/.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { matchName, slug } from '../media.mjs';
import { hashDistance } from './analyse.mjs';

export const RIGHTS = {
  eigen: { label: 'Eigene Aufnahme', dist: true, need: [] },
  lizenziert: { label: 'Lizenziert oder mit Erlaubnis', dist: true, need: ['holder', 'evidence'] },
  gemeinfrei: { label: 'Gemeinfrei (CC0, Public Domain)', dist: true, need: ['evidence'] },
  'ungeklärt': { label: 'Ungeklärt, nur privat', dist: false, need: [] },
};
/** Fehlende Angaben, die eine Freigabe verhindern. */
export function rightsProblems(r) {
  if (!RIGHTS[r?.status]) return ['Lizenzstatus wählen'];
  return RIGHTS[r.status].need.filter(k => !String(r[k] || '').trim()).map(k => ({ holder: 'Rechteinhaber angeben', evidence: 'Nachweis angeben (Lizenz, Link oder Vereinbarung)' }[k]));
}
export const distributable = a => !STOCK.has(a.sha256) && a.status === 'freigegeben' && !!a.output && !!RIGHTS[a.rights?.status]?.dist && !rightsProblems(a.rights).length;

/** Bekannter Altbestand mit ungeklärten Rechten, erkannt an der Prüfsumme. */
const STOCK = new Map(JSON.parse(fs.readFileSync(new URL('./rechte-bestand.json', import.meta.url), 'utf8')).medien.map(m => [m.sha256, m]));
export function knownRights(sha) { const m = STOCK.get(sha); return m && { status: m.status, holder: '', evidence: m.kennzeichen ? `Kennzeichen im Bild: ${m.kennzeichen}` : 'Bestand aus der ersten Version, Herkunft nicht belegt', note: '' }; }

const secs = t => { if (!t) return 0; if (/^\d+s?$/.test(t)) return parseInt(t, 10); const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
/** Social-Media-Link erkennen und auf die reine Adresse ohne Tracking reduzieren. Es wird nichts heruntergeladen. */
export function parseReference(text) {
  let u; try { u = new URL(String(text).trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const h = u.hostname.replace(/^(www|m|music)\./, ''), p = u.pathname.split('/').filter(Boolean), t = secs(u.searchParams.get('t') || u.searchParams.get('start')); let id;
  if (h === 'youtu.be') id = p[0]; else if (h === 'youtube.com' || h === 'youtube-nocookie.com') id = p[0] === 'watch' ? u.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(p[0]) ? p[1] : null;
  if (id && /^[\w-]{11}$/.test(id)) { const short = p[0] === 'shorts'; return { platform: short ? 'YouTube Shorts' : 'YouTube', key: `yt:${id}`, url: short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`, timestamp: t }; }
  if (h === 'instagram.com') { const i = p.findIndex(x => ['reel', 'reels', 'p', 'tv'].includes(x)); if (i >= 0 && /^[\w-]{5,}$/.test(p[i + 1] || '')) return { platform: 'Instagram', key: `ig:${p[i + 1]}`, url: `https://www.instagram.com/${p[i] === 'p' ? 'p' : 'reel'}/${p[i + 1]}/`, timestamp: t }; }
  return null;
}

const NOISE = /\b(how to|do|proper|form|exercise|exercises|tutorial|demo|demonstration|technique|workout|video|(side|front|back|rear) view|slow motion|shorts?|reel|the|a|perfect|correct(ly)?|img|vid|mov|final|copy|kopie|uebung|übung|\d{3,})\b/gi;
/** Übung aus Dateiname oder Titel. Automatisch nur bei klarer Übereinstimmung, sonst Vorschläge. */
export function associate(name, exercises) {
  const n = String(name).replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[#|()[\]]/g, ' ').replace(/[_-]+/g, ' ').replace(NOISE, ' '), pool = exercises.slice(), top = [];
  if (!slug(n)) return { exercise: null, score: 0, suggestions: [] };
  for (let i = 0; i < 5 && pool.length; i++) { const m = matchName(n, pool); if (!m || m.score < 0.3) break; top.push({ id: m.ex.id, name: m.ex.name, score: +m.score.toFixed(2) }); pool.splice(pool.indexOf(m.ex), 1); }
  const sure = top[0]?.score >= 0.8 && (!top[1] || top[0].score - top[1].score >= 0.08);
  return { exercise: sure ? { id: top[0].id, name: top[0].name } : null, score: top[0]?.score || 0, suggestions: top };
}

export function createLibrary(dir) {
  fs.mkdirSync(path.join(dir, 'quellen'), { recursive: true }); fs.mkdirSync(path.join(dir, 'ausgabe'), { recursive: true });
  const file = path.join(dir, 'studio.json'); let d = { version: 1, assets: [] };
  if (fs.existsSync(file)) d = JSON.parse(fs.readFileSync(file, 'utf8'));
  const save = () => { const t = `${file}.tmp`; fs.writeFileSync(t, JSON.stringify(d, null, 1)); fs.renameSync(t, file); };
  const lib = {
    dir, all: () => d.assets, get: id => d.assets.find(a => a.id === id),
    add(a) { const x = { id: randomUUID(), created: new Date().toISOString(), status: 'offen', rights: { status: null, holder: '', evidence: '', note: '' }, exercise: null, suggestions: [], ...a }; d.assets.unshift(x); save(); return x; },
    update(id, patch) { const a = lib.get(id); if (a) { Object.assign(a, patch); save(); } return a; },
    remove(id) { const a = lib.get(id); if (!a) return; for (const f of [a.file, a.proxy, a.output?.file]) if (f) fs.rmSync(path.join(dir, f), { force: true }); d.assets = d.assets.filter(x => x !== a); save(); },
    /** exakt gleiche Datei oder optisch gleiche Bewegung, auch bei anderer Grösse oder Kompression */
    duplicates(a) { return d.assets.filter(b => b !== a && b.id !== a.id && ((a.sha256 && a.sha256 === b.sha256) || (a.reference?.key && a.reference.key === b.reference?.key) || hashDistance(a.hashes, b.hashes) <= 6)).map(b => ({ id: b.id, name: b.name, exact: !!a.sha256 && a.sha256 === b.sha256 })); },
  };
  return lib;
}

/** Private Datei für «Eigene Daten einlesen» der Vorschau. */
export function previewFile(lib) {
  const media = lib.all().filter(a => a.status === 'freigegeben' && a.output && a.exercise?.id).map(a => ({ id: a.exercise.id, mime: a.output.mime, data: fs.readFileSync(path.join(lib.dir, a.output.file)).toString('base64'), thumb: a.output.thumb }));
  return { format: 'fbl-export', version: 2, media };
}
/** Nur Medien mit geklärten Rechten, samt Quellenangaben. */
export function exportDistributable(lib, to) {
  fs.mkdirSync(to, { recursive: true }); const list = lib.all().filter(distributable);
  // Dateien eines früheren Exports entfernen: Rechte können inzwischen entzogen sein. Fremde Dateien bleiben unberührt.
  const idx = path.join(to, 'quellen.json'); if (fs.existsSync(idx)) for (const { file } of JSON.parse(fs.readFileSync(idx, 'utf8'))) if (file === path.basename(file)) fs.rmSync(path.join(to, file), { force: true });
  const credits = list.map(a => { const f = path.basename(a.output.file); fs.copyFileSync(path.join(lib.dir, a.output.file), path.join(to, f)); return { file: f, exercise: a.exercise?.name, sha256: a.output.sha256, license: a.rights.status, holder: a.rights.holder, evidence: a.rights.evidence, note: a.rights.note }; });
  fs.writeFileSync(path.join(to, 'quellen.json'), JSON.stringify(credits, null, 1)); return { exported: list.length, excluded: lib.all().filter(a => a.status === 'freigegeben' && !distributable(a)).length };
}
