// Gemeinsame Hilfen der Werkzeuge: .env lesen, anmelden, REST-Zugriff.
import { readFileSync } from 'node:fs';

export function loadEnv() {
  const url = new URL('../.env', import.meta.url);
  const env = {};
  for (const line of readFileSync(url, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  for (const k of ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_EMAIL', 'SUPABASE_PASSWORD']) {
    if (!env[k]) throw new Error(`In .env fehlt ${k}`);
  }
  return env;
}

export async function connect() {
  const env = loadEnv();
  const base = env.SUPABASE_URL.replace(/\/$/, ''), apikey = env.SUPABASE_ANON_KEY;
  const res = await fetch(`${base}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey, 'content-type': 'application/json' },
    body: JSON.stringify({ email: env.SUPABASE_EMAIL, password: env.SUPABASE_PASSWORD }),
  });
  const auth = await res.json();
  if (!auth.access_token) throw new Error(`Anmeldung fehlgeschlagen (${res.status})`);
  const headers = { apikey, authorization: `Bearer ${auth.access_token}` };
  return {
    userId: auth.user.id,
    /** Dateispeicher, Bucket «media» */
    storage: (path, init = {}) => fetch(`${base}/storage/v1/${path}`, { ...init, headers: { ...headers, ...init.headers } }),
    async request(path, init = {}) {
      return fetch(`${base}/rest/v1/${path}`, { ...init, headers: { ...headers, ...init.headers } });
    },
    async count(table) {
      const r = await this.request(`${table}?select=*&limit=0`, { headers: { prefer: 'count=exact' } });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`${table}: HTTP ${r.status}`);
      return Number(r.headers.get('content-range')?.split('/')[1]);
    },
    async all(table, { order = 'id', page = 1000 } = {}) {
      const out = [];
      for (;;) {
        const r = await this.request(`${table}?select=*&order=${order}&limit=${page}&offset=${out.length}`);
        if (r.status === 404) return null; // Tabelle (noch) nicht vorhanden
        if (!r.ok) throw new Error(`${table}: HTTP ${r.status}`);
        const rows = await r.json();
        out.push(...rows);
        if (rows.length < page) return out;
      }
    },
  };
}
