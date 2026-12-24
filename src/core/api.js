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

async function http(path, opt = {}, timeout = 20000) {
  if (PREVIEW) throw new OfflineError('Vorschau ohne Server');
  let r, text;
  try {
    r = await fetch(SUPABASE_URL + path, { ...opt, signal: AbortSignal.timeout(timeout), headers: { apikey: SUPABASE_KEY, ...opt.headers } });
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

async function rest(path, opt = {}, timeout) {
  let s = loadSession();
  if (!s) throw new AuthError('Nicht angemeldet');
  if (!s.expires_at || s.expires_at - Date.now() / 1000 < 60) s = await refresh();
  try {
    return await http(`/rest/v1/${path}`, { ...opt, headers: { Authorization: `Bearer ${s.access_token}`, 'content-type': 'application/json', ...opt.headers } }, timeout);
  } catch (e) {
    if (e.kind === 'api' && e.status === 401) throw new AuthError('Anmeldung abgelaufen');
    throw e;
  }
}

const inList = ids => `in.(${ids.map(encodeURIComponent).join(',')})`;
const UPSERT = { Prefer: 'resolution=merge-duplicates,return=minimal' };

/** Gegenstelle für die Synchronisation; in Tests durch eine Attrappe ersetzbar. */
export const remote = {
  available: () => !PREVIEW && !!loadSession(),
  /** 2 = Migration 002 ist eingespielt, 1 = ursprüngliches Schema */
  async schema() {
    try { await rest('user_settings?select=id&limit=1'); return 2; }
    catch (e) { if (e.kind === 'api' && (e.status === 404 || e.code === 'PGRST205' || e.code === '42P01')) return 1; throw e; }
  },
  async all(table, columns) {
    const out = [], size = 1000;
    for (let off = 0; ; off += size) {
      const page = await rest(`${table}?select=${columns}&order=id&limit=${size}&offset=${off}`);
      out.push(...page);
      if (page.length < size) return out;
    }
  },
  upsert: (table, rows) => rest(`${table}?on_conflict=${table === 'user_settings' ? 'user_id,id' : 'id'}`, { method: 'POST', headers: UPSERT, body: JSON.stringify(rows) }),
  remove: (table, ids) => rest(`${table}?id=${inList(ids)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }),
  thumbs: ids => rest(`exercises?select=id,thumbnail_base64&id=${inList(ids)}`),
  async media(id, schema) {
    if (schema >= 2) {
      const [m] = await rest(`exercise_media?select=mime,data&exercise_id=eq.${id}`, {}, 60000);
      if (m) return m;
    }
    const [r] = await rest(`exercises?select=gif_base64&id=eq.${id}`, {}, 60000);
    const hit = /^data:([^;]+);base64,(.*)$/s.exec(r?.gif_base64 || '');
    return hit ? { mime: hit[1], data: hit[2] } : null;
  },
  async saveMedia(id, m, schema) {
    const patch = { thumbnail_base64: m.thumb };
    if (schema >= 2) {
      const bin = Uint8Array.from(atob(m.data), c => c.charCodeAt(0));
      const sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bin))].map(b => b.toString(16).padStart(2, '0')).join('');
      await rest('exercise_media?on_conflict=exercise_id', { method: 'POST', headers: UPSERT, body: JSON.stringify([{ exercise_id: id, mime: m.mime, data: m.data, bytes: bin.length, sha256, source: 'app-upload' }]) }, 90000);
    } else patch.gif_base64 = `data:${m.mime};base64,${m.data}`;
    await rest(`exercises?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(patch) }, 90000);
  },
};
