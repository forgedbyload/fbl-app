// Direkter Zugriff auf Supabase Auth + PostgREST (ersetzt supabase-js).
import { SUPABASE_URL, SUPABASE_KEY, PREVIEW } from '../config.js';

const REF = new URL(SUPABASE_URL).hostname.split('.')[0];
const KEY = `sb-${REF}-auth-token`; // gleicher Schlüssel wie supabase-js: bestehende Anmeldung bleibt gültig

export class ApiError extends Error {
  constructor(status, code, message) { super(message || code || `HTTP ${status}`); this.kind = 'api'; this.status = status; this.code = code; }
}
export class OfflineError extends Error { kind = 'offline'; }
export class AuthError extends Error { kind = 'auth'; }

const loadSession = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const saveSession = s => { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); };

async function http(path, { blob = false, ...opt } = {}, timeout = 20000) {
  if (PREVIEW) throw new OfflineError('Vorschau ohne Server');
  let r, text;
  try {
    r = await fetch(SUPABASE_URL + path, { ...opt, signal: AbortSignal.timeout(timeout), headers: { apikey: SUPABASE_KEY, ...opt.headers } });
    if (blob && r.ok) return await r.blob();
    text = await r.text();
  } catch (e) { throw new OfflineError(e.message); }
  if (r.status >= 500) throw new OfflineError(`Server ${r.status}`);
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { throw new OfflineError('Unerwartete Antwort'); }
  if (!r.ok) throw new ApiError(r.status, body?.code || body?.error_code, body?.message || body?.msg || body?.error_description);
  return body;
}

async function token(grant, payload) {
  const s = await http(`/auth/v1/token?grant_type=${grant}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  s.expires_at ??= Math.floor(Date.now() / 1000) + s.expires_in;
  if (grant !== 'password') saveSession(s);
  return s;
}

let refreshing = null;
function refresh() {
  const run = async () => {
    const s = loadSession(); // evtl. hat ein anderer Tab bereits erneuert
    if (!s?.refresh_token) throw new AuthError('Nicht angemeldet');
    if (s.expires_at - Date.now() / 1000 > 60) return s;
    try { return await token('refresh_token', { refresh_token: s.refresh_token }); }
    catch (e) { if (e.kind === 'api' && e.status !== 429) throw new AuthError('Anmeldung abgelaufen'); throw e; }
  };
  refreshing ??= (navigator.locks ? navigator.locks.request('fbl-auth', run) : run()).finally(() => { refreshing = null; });
  return refreshing;
}

export const auth = {
  user: () => (PREVIEW ? null : loadSession())?.user || null,
  /** Prüft die Zugangsdaten. Gültig wird die Anmeldung erst mit use(), damit kein Abgleich mit Daten eines anderen Kontos startet. */
  login: (email, password) => token('password', { email, password }),
  use: saveSession,
  /** Freie Plätze der Beta. */
  seats: () => http('/rest/v1/rpc/free_seats', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }),
  /** Neues Konto. Rückgabe: Anmeldung, oder null, falls zuerst eine E-Mail bestätigt werden muss. */
  async signup(email, password) {
    const s = await http('/auth/v1/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
    if (!s?.access_token) return null;
    s.expires_at ??= Math.floor(Date.now() / 1000) + s.expires_in;
    return s;
  },
  /** Das bisherige Passwort wird geprüft; dabei entsteht eine frische Anmeldung, die Supabase für die Änderung verlangen kann. */
  async changePassword(old, next) {
    const s = await token('password', { email: auth.user().email, password: old });
    await http('/auth/v1/user', { method: 'PUT', headers: { Authorization: `Bearer ${s.access_token}`, 'content-type': 'application/json' }, body: JSON.stringify({ password: next }) });
    saveSession(s);
  },
  async logout() {
    const s = loadSession();
    saveSession(null);
    if (s) await http('/auth/v1/logout?scope=local', { method: 'POST', headers: { Authorization: `Bearer ${s.access_token}` } }).catch(() => {});
  },
};

const rest = (path, opt, timeout) => authed(`/rest/v1/${path}`, opt, timeout);
async function authed(path, opt = {}, timeout) {
  let s = loadSession();
  if (!s) throw new AuthError('Nicht angemeldet');
  if (!s.expires_at || s.expires_at - Date.now() / 1000 < 60) s = await refresh();
  try {
    return await http(path, { ...opt, headers: { Authorization: `Bearer ${s.access_token}`, 'content-type': 'application/json', ...opt.headers } }, timeout);
  } catch (e) {
    if (e.kind === 'api' && e.status === 401) throw new AuthError('Anmeldung abgelaufen');
    throw e;
  }
}

const inList = ids => `in.(${ids.map(encodeURIComponent).join(',')})`;
const mediaPath = id => `${auth.user().id}/${id}`;
const toBase64 = async b => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const UPSERT = { Prefer: 'resolution=merge-duplicates,return=minimal' };

/** Gegenstelle für die Synchronisation; in Tests durch eine Attrappe ersetzbar. */
export const remote = {
  available: () => !PREVIEW && !!loadSession(),
  /** 2 = Migration 002 ist eingespielt, 1 = ursprüngliches Schema */
  async schema() {
    try { await rest('user_settings?select=id&limit=1'); return 2; }
    catch (e) { if (e.kind === 'api' && (e.status === 404 || e.code === 'PGRST205' || e.code === '42P01')) return 1; throw e; }
  },
  /** Anzahl, jüngste Änderung und Prüfsumme je Tabelle; null, solange Migration 006 fehlt. */
  async state() {
    try { return await rest('rpc/sync_state', { method: 'POST', body: '{}' }); }
    catch (e) { if (e.kind === 'api' && e.status === 404) return null; throw e; }
  },
  /** Alle Zeilen einer Tabelle, mit `since` nur die seither geänderten. */
  async all(table, columns, since = null) {
    const out = [], size = 1000, filter = since ? `&updated_at=gte.${encodeURIComponent(since)}` : '';
    for (let off = 0; ; off += size) {
      const page = await rest(`${table}?select=${columns}&order=id&limit=${size}&offset=${off}${filter}`);
      out.push(...page);
      if (page.length < size) return out;
    }
  },
  upsert: (table, rows) => rest(`${table}?on_conflict=${table === 'user_settings' ? 'user_id,id' : 'id'}`, { method: 'POST', headers: UPSERT, body: JSON.stringify(rows) }),
  async remove(table, ids) {
    await rest(`${table}?id=${inList(ids)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    if (table === 'exercises') await authed('/storage/v1/object/media', { method: 'DELETE', body: JSON.stringify({ prefixes: ids.map(mediaPath) }) }).catch(() => {});
  },
  thumbs: ids => rest(`exercises?select=id,thumbnail_base64&id=${inList(ids)}`),
  /** Dateispeicher zuerst; ältere Animationen liegen noch in der Datenbank. */
  async media(id, schema) {
    try { const b = await authed(`/storage/v1/object/authenticated/media/${mediaPath(id)}`, { blob: true }, 60000); return { mime: b.type, data: await toBase64(b) }; }
    catch (e) { if (e.kind !== 'api') throw e; }
    if (schema >= 2) {
      const [m] = await rest(`exercise_media?select=mime,data&exercise_id=eq.${id}`, {}, 60000);
      if (m) return m;
    }
    const [r] = await rest(`exercises?select=gif_base64&id=eq.${id}`, {}, 60000);
    const hit = /^data:([^;]+);base64,(.*)$/s.exec(r?.gif_base64 || '');
    return hit ? { mime: hit[1], data: hit[2] } : null;
  },
  async saveMedia(id, m) {
    await authed(`/storage/v1/object/media/${mediaPath(id)}`, { method: 'POST', headers: { 'content-type': m.mime, 'x-upsert': 'true' }, body: Uint8Array.from(atob(m.data), c => c.charCodeAt(0)) }, 90000);
    await rest(`exercises?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ thumbnail_base64: m.thumb }) }, 90000);
  },
};
