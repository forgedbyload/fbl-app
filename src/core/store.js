// Local-first-Datenhaltung. Jede Änderung landet zuerst in IndexedDB (Zeile + Änderungsvermerk in einer
// Transaktion) und wird danach im Hintergrund abgeglichen. IDs entstehen auf dem Gerät, Uploads sind
// Upserts auf diese IDs – mehrfaches Senden kann deshalb keine doppelten Sätze erzeugen.
import { mergeParams } from '../engine/params.js';
import { resolveMeta } from '../engine/taxonomy.js';

export const TABLES = ['exercises', 'sessions', 'training_log', 'set_log', 'user_settings'];
const V1 = {
  exercises: ['id', 'name', 'body_regions', 'movement_patterns', 'muscle_groups_anatomical', 'week_assignment', 'created_at', 'dup_modes', 'strength_weights'],
  sessions: ['id', 'week', 'weekday', 'dup_mode', 'work_seconds', 'rest_seconds', 'title', 'created_at', 'exercise_ids'],
  training_log: ['id', 'date', 'session_id', 'duration_minutes', 'exercises_skipped', 'created_at'],
  set_log: ['id', 'exercise_id', 'session_id', 'session_date', 'set_number', 'total_sets_in_session', 'weight_kg', 'reps', 'rir', 'equipment', 'created_at', 'dup_mode', 'week'],
  user_settings: [],
};
const V2 = {
  exercises: ['meta'], sessions: [],
  training_log: ['title', 'note', 'started_at', 'ended_at', 'source'],
  set_log: ['workout_id', 'set_type', 'rpe', 'duration_seconds'],
  user_settings: ['id', 'value'],
};
export const columns = (table, schema) => (schema >= 2 ? [...V1[table], ...V2[table]] : V1[table]);

const ISO = /^\d{4}-\d\d-\d\dT/;
/** Inhaltlich gleich: Postgres ordnet jsonb-Schlüssel um und schreibt Zeitpunkte als +00:00 statt Z. */
const same = (a, b) => {
  if (a === b || (a == null && b == null)) return true;
  if (typeof a === 'string' && typeof b === 'string') return ISO.test(a) && ISO.test(b) && Date.parse(a) === Date.parse(b);
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b) || (Array.isArray(a) && a.length !== b.length)) return false;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => same(a[k], b[k]));
};

/** Drei-Wege-Abgleich je Feld. Beidseitig geändert → lokal gewinnt, Serverwert wird als Konflikt gemeldet. */
export function mergeRow(base, local, server) {
  const row = { ...local }, conflicts = [];
  for (const k of Object.keys(server)) {
    const mine = !base || !same(local[k], base[k]);
    if (!mine) row[k] = server[k];
    else if (base && (k in base || !['set_type', 'workout_id'].includes(k)) && !same(server[k], base[k]) && !same(server[k], local[k])) conflicts.push({ field: k, local: local[k], server: server[k] });
  }
  return { row, conflicts };
}

const plain = v => v && typeof v === 'object' && !Array.isArray(v);
/** Einstellungen bestehen aus Listen und Verzeichnissen: je Eintrag zusammenführen statt das Ganze zu ersetzen. */
export function mergeValue(base, local, server, tuples = false) {
  if (same(local, server) || server === undefined) return { value: local, conflict: false };
  if (base !== undefined && same(local, base)) return { value: server, conflict: false };
  if (!tuples && Array.isArray(local) && Array.isArray(server)) {
    const b = Array.isArray(base) ? base : [], has = (l, x) => l.some(y => same(x, y));
    return { value: [...server.filter(x => has(local, x) || !has(b, x)), ...local.filter(x => !has(server, x) && !has(b, x))], conflict: false };
  }
  if (plain(local) && plain(server)) {
    const value = {}; let conflict = false;
    for (const k of new Set([...Object.keys(server), ...Object.keys(local)])) {
      const b = plain(base) ? base[k] : undefined;
      if (!(k in local)) { if (b === undefined) value[k] = server[k]; continue; }
      if (!(k in server)) { if (b === undefined || !same(local[k], b)) value[k] = local[k]; continue; }
      const m = mergeValue(b, local[k], server[k], tuples); value[k] = m.value; conflict ||= m.conflict;
    }
    return { value, conflict };
  }
  return { value: local, conflict: base === undefined || !same(server, base) };
}

export function createStore({ db, remote, autoSync = true }) {
  const T = Object.fromEntries(TABLES.map(t => [t, new Map()]));
  const ver = Object.fromEntries(TABLES.map(t => [t, 0]));
  const dirty = new Map(), subs = new Set(), thumbs = new Map(), urls = new Map(), mimes = new Map(), memo = new Map();
  // Stand des Servers je Tabelle beim letzten Holen: { n, at, sum, ids }. Damit genügt es, Geändertes zu laden.
  const cursor = new Map();
  let rev = 1, schema = 1, running = null, timer = null, gen = 0, writes = Promise.resolve();
  const status = { state: 'idle', at: null, error: null, pending: 0, conflicts: [], failed: [] };

  const emit = what => { status.pending = dirty.size; subs.forEach(f => f(what)); };
  // Sofort abschicken statt auf frühere Schreibvorgänge zu warten: Wird die App gleich nach dem Antippen beendet, ist der Satz sonst weg.
  // Die Reihenfolge sichert IndexedDB, weil sich überschneidende Transaktionen nacheinander laufen.
  const persist = ops => {
    const p = db.batch(ops).catch(e => { status.error = `Lokales Speichern fehlgeschlagen: ${e?.message}`; status.state = 'storage'; emit('status'); throw e; });
    writes = Promise.all([writes, p.catch(() => {})]);
    return p;
  };
  const cached = (key, tables, fn) => {
    const v = tables.map(t => ver[t]).join();
    const hit = memo.get(key);
    if (hit?.v === v) return hit.r;
    const r = fn(); memo.set(key, { v, r }); return r;
  };

  function mark(table, id, op, prev) {
    const key = `${table}:${id}`, old = dirty.get(key);
    const d = { id: key, table, row: id, op, rev: rev++, base: old ? old.base : (prev ? { ...prev } : null) };
    dirty.set(key, d);
    return { store: 'dirty', put: d };
  }
  function putMany(table, rows) {
    const ops = [];
    for (const row of rows) {
      const prev = T[table].get(row.id);
      T[table].set(row.id, row);
      ops.push({ store: table, put: row }, mark(table, row.id, 'upsert', prev));
    }
    ver[table]++;
    const p = persist(ops);
    emit(table); schedule();
    return p;
  }
  function removeMany(table, ids) {
    const ops = [];
    for (const id of ids) {
      const prev = T[table].get(id);
      if (!prev) continue;
      T[table].delete(id);
      ops.push({ store: table, del: id }, mark(table, id, 'delete', prev));
      if (table === 'exercises' && dirty.delete(`media:${id}`)) ops.push({ store: 'dirty', del: `media:${id}` });
    }
    ver[table]++;
    const p = persist(ops);
    emit(table); schedule();
    return p;
  }

  // ── Synchronisation ──────────────────────────────────
  const schedule = (ms = 1500) => { if (!autoSync) return; clearTimeout(timer); timer = setTimeout(() => sync(), ms); };

  const ABORT = Object.assign(new Error('Abgleich abgebrochen'), { kind: 'abort' });
  const FULL_EVERY = 7 * 864e5; // einmal pro Woche trotzdem alles, als Netz gegen unbemerkte Abweichungen
  /** Holt je Tabelle nichts, nur Geändertes oder alles. `part`: Die Zeilen sind nicht der ganze Bestand. */
  async function fetchTable(t, next, now, full) {
    const cols = columns(t, next).join(','), c = cursor.get(t);
    const all = async () => { const rows = await remote.all(t, cols); return { rows, part: false, cur: now && { ...now, ids: rows.map(r => r.id), full: Date.now() } }; };
    if (!now || !c || full || Date.now() - c.full > FULL_EVERY) return all();
    if (c.n === now.n && c.sum === now.sum && c.ids.length === now.n) return { rows: [], part: true, cur: null };
    if (!c.at || !now.at) return all();
    const rows = await remote.all(t, cols, new Date(Date.parse(c.at) - 5 * 60000).toISOString()); // Überlappung für gleichzeitig laufende Schreibzugriffe
    const ids = new Set(c.ids); rows.forEach(r => ids.add(r.id));
    return ids.size === now.n ? { rows, part: true, cur: { ...now, ids: [...ids], full: c.full } } : all(); // Anzahl passt nicht: anderswo gelöscht
  }
  async function pull(alive, full) {
    const now = await remote.state?.() || null, next = now ? 2 : await remote.schema(); alive();
    const tables = TABLES.filter(t => next >= 2 || t !== 'user_settings');
    const up = next > schema;
    const got = await Promise.all(tables.map(t => fetchTable(t, next, now?.[t], full || up))), data = got.map(g => g.rows);
    alive();
    tables.forEach((t, i) => {
      if ((up && t === 'user_settings') || got[i].part) return;
      const clean = [...T[t].keys()].filter(id => !dirty.has(`${t}:${id}`)).length;
      const ids = new Set(data[i].map(r => r.id)), gone = [...T[t].keys()].filter(id => !ids.has(id) && !dirty.has(`${t}:${id}`)).length;
      if ((!data[i].length && clean > 5) || (gone > 20 && gone > clean / 2)) throw new Error(`Server liefert für ${t} auffallend wenige Daten. Der Abgleich wurde abgebrochen, lokal ist alles erhalten.`);
    });
    if (up) {
      // Migration wurde eingespielt: bisher nur lokal gehaltene Felder nachreichen
      const ops = [];
      const known = Object.fromEntries(tables.map((t, i) => [t, new Set(data[i].map(r => r.id))]));
      for (const t of TABLES) for (const r of T[t].values()) {
        if (t !== 'user_settings' && !known[t].has(r.id)) continue; // auf dem Server gelöscht: nicht wiederbeleben
        if ((t === 'user_settings' || V2[t].some(c => r[c] != null)) && !dirty.has(`${t}:${r.id}`)) {
          const base = { ...r }; V2[t].forEach(c => { delete base[c]; });
          ops.push(mark(t, r.id, 'upsert', base));
        }
      }
      // Zeilen mit offener Änderung: der Server kannte diese Felder noch nicht, lokal gilt deshalb
      for (const d of dirty.values()) if (V2[d.table]?.length && d.table !== 'user_settings' && d.base && V2[d.table].some(c => c in d.base)) {
        d.base = { ...d.base }; V2[d.table].forEach(c => { delete d.base[c]; }); ops.push({ store: 'dirty', put: d });
      }
      await persist(ops);
    }
    schema = next;
    await persist([{ store: 'kv', put: { id: 'schema', value: schema } }]);
    const ops = [], needed = new Set();
    for (const d of dirty.values()) if (d.op === 'upsert' && ['set_log', 'training_log'].includes(d.table)) {
      const x = T[d.table].get(d.row); needed.add(`exercises:${x?.exercise_id}`).add(`sessions:${x?.session_id}`);
    }
    let changed = false;
    tables.forEach((t, i) => {
      const seen = new Set();
      let hit = false;
      for (const s of data[i]) {
        seen.add(s.id);
        const d = dirty.get(`${t}:${s.id}`), local = T[t].get(s.id);
        if (d?.op === 'delete') continue;
        let row;
        if (d && local) {
          let m;
          if (t === 'user_settings') { const v = mergeValue(d.base?.value, local.value, s.value, ['targets', 'engine'].includes(s.id)); m = { row: { ...local, value: v.value }, conflicts: v.conflict ? [{ field: s.id, local: local.value, server: s.value }] : [] }; }
          else m = mergeRow(d.base, local, s);
          row = m.row;
          if (d.base || t === 'user_settings') { d.base = { ...d.base, ...s }; ops.push({ store: 'dirty', put: d }); }
          m.conflicts.forEach(c => status.conflicts.push({ table: t, id: s.id, at: new Date().toISOString(), ...c }));
        } else row = { ...local, ...s };
        if (local && same(local, row)) continue;
        T[t].set(s.id, row); ops.push({ store: t, put: row }); hit = true;
      }
      if (!got[i].part) for (const id of [...T[t].keys()]) {
        if (seen.has(id) || dirty.has(`${t}:${id}`)) continue; // ungesendete lokale Zeilen bleiben immer erhalten
        if (needed.has(`${t}:${id}`)) { ops.push(mark(t, id, 'upsert', null)); continue; } // offline trainiert: Übung oder Session behalten
        T[t].delete(id); ops.push({ store: t, del: id }); hit = true;
      }
      if (hit) { ver[t]++; changed = true; }
    });
    if (status.conflicts.length) ops.push({ store: 'kv', put: { id: 'conflicts', value: status.conflicts.slice(-100) } });
    // Der neue Stand gilt erst, wenn die Zeilen dazu gespeichert sind (gleiche Transaktion)
    tables.forEach((t, i) => { if (got[i].cur) { cursor.set(t, got[i].cur); ops.push({ store: 'kv', put: { id: `cursor:${t}`, value: got[i].cur } }); } });
    await persist(ops);
    if (changed) emit('sync');
  }

  async function push() {
    status.failed = [];
    const done = async (d, sent) => {
      const cur = dirty.get(d.id);
      if (cur?.rev === d.rev) { dirty.delete(d.id); await persist([{ store: 'dirty', del: d.id }]); }
      else if (cur) { cur.base = sent; await persist([{ store: 'dirty', put: cur }]); } // während des Sendens weiterbearbeitet
    };
    const send = async (items, fn) => {
      try { await fn(items); }
      catch (e) {
        if (e.kind !== 'api') throw e;
        if (items.length > 1) { for (const x of items) await send([x], fn); }
        else if (e.code === '23503' && items[0].d.op === 'delete') await done(items[0].d, null); // wird noch gebraucht: kommt beim nächsten Holen zurück
        else status.failed.push({ table: items[0].d.table, id: items[0].d.row, message: e.message });
        return;
      }
      for (const x of items) await done(x.d, x.row);
    };
    for (const t of TABLES) {
      if (t === 'user_settings' && schema < 2) continue;
      const cols = columns(t, schema), groups = new Map();
      for (const d of dirty.values()) {
        const src = d.table === t && d.op === 'upsert' && T[t].get(d.row);
        if (!src) continue;
        const body = {};
        cols.forEach(c => { if (src[c] !== undefined) body[c] = src[c]; });
        const sig = Object.keys(body).join();
        if (!groups.has(sig)) groups.set(sig, []);
        groups.get(sig).push({ d: { ...d }, row: { ...src }, body });
      }
      for (const items of groups.values()) for (let i = 0; i < items.length; i += 200) await send(items.slice(i, i + 200), xs => remote.upsert(t, xs.map(x => x.body)));
    }
    for (const t of [...TABLES].reverse()) {
      if (t === 'user_settings' && schema < 2) continue;
      const items = [...dirty.values()].filter(d => d.table === t && d.op === 'delete').map(d => ({ d: { ...d }, row: null }));
      for (let i = 0; i < items.length; i += 100) await send(items.slice(i, i + 100), async xs => {
        await remote.remove(t, xs.map(x => x.d.row));
        const c = cursor.get(t), gone = new Set(xs.map(x => x.d.row));
        if (c) { c.ids = c.ids.filter(id => !gone.has(id)); await persist([{ store: 'kv', put: { id: `cursor:${t}`, value: c } }]); }
      });
    }
    for (const d of [...dirty.values()].filter(x => x.table === 'media')) {
      const m = await db.get('media', d.row);
      if (m) await send([{ d: { ...d }, row: null }], () => remote.saveMedia(d.row, { ...m, thumb: thumbs.get(d.row) }, schema));
    }
  }

  async function pullThumbs(alive) {
    const need = [...T.exercises.keys()].filter(id => !thumbs.has(id));
    for (let i = 0; i < need.length; i += 40) {
      const rows = await remote.thumbs(need.slice(i, i + 40)), at = Date.now(); alive();
      rows.forEach(r => thumbs.set(r.id, r.thumbnail_base64 || null));
      await persist(rows.map(r => ({ store: 'thumbs', put: { id: r.id, data: r.thumbnail_base64 || null, at } })));
      emit('thumbs');
    }
  }

  /** Abgleich: erst holen und zusammenführen, dann senden. Läuft nie doppelt. */
  function sync({ full = false } = {}) {
    if (running) { running.again = true; return running.p; }
    if (!remote.available()) { status.state = 'login'; emit('status'); return Promise.resolve(false); }
    const run = running = { again: false };
    const mine = gen, alive = () => { if (mine !== gen) throw ABORT; };
    const work = async () => {
      await writes;
      // Änderungen anderer Tabs übernehmen, bevor irgendetwas als «gelöscht» gelten könnte
      for (const d of await db.getAll('dirty')) if (!dirty.has(d.id)) {
        dirty.set(d.id, d);
        if (T[d.table] && d.op === 'upsert') { const r = await db.get(d.table, d.row); if (r) { T[d.table].set(d.row, r); ver[d.table]++; } }
      }
      status.state = 'syncing'; status.error = null; emit('status');
      await pull(alive, full); await push(); alive();
      status.at = Date.now(); status.state = status.failed.length ? 'failed' : 'idle';
      await persist([{ store: 'kv', put: { id: 'syncedAt', value: status.at } }]);
      emit('status');
      await pullThumbs(alive).catch(() => {});
      return true;
    };
    const locked = autoSync && globalThis.navigator?.locks ? navigator.locks.request('fbl-sync', work) : work();
    run.p = locked.catch(e => {
      if (e.kind === 'abort') return false;
      status.state = e.kind === 'auth' ? 'login' : e.kind === 'offline' ? 'offline' : 'error';
      status.error = e.message; emit('status');
      if (e.kind !== 'auth') schedule(60000);
      return false;
    }).finally(() => { running = null; if (run.again) schedule(300); });
    return run.p;
  }

  const api = {
    status, on(fn) { subs.add(fn); return () => subs.delete(fn); },
    async init() {
      const all = await Promise.all([...TABLES, 'dirty', 'thumbs', 'kv'].map(s => db.getAll(s)));
      const n = TABLES.length;
      dirty.clear();
      TABLES.forEach((t, i) => { T[t].clear(); all[i].forEach(r => T[t].set(r.id, r)); ver[t]++; });
      all[n].forEach(d => { dirty.set(d.id, d); rev = Math.max(rev, d.rev + 1); });
      all[n + 1].forEach(r => { if (r.data) thumbs.set(r.id, r.data); });
      const kv = Object.fromEntries(all[n + 2].map(r => [r.id, r.value]));
      cursor.clear(); TABLES.forEach(t => { if (kv[`cursor:${t}`]) cursor.set(t, kv[`cursor:${t}`]); });
      schema = kv.schema || 1; status.at = kv.syncedAt || null; status.conflicts = kv.conflicts || [];
      status.pending = dirty.size;
      return api;
    },
    get schema() { return schema; },
    version: () => TABLES.map(t => ver[t]).join(),
    get: t => cached(`get:${t}`, [t], () => [...T[t].values()]),
    byId: (t, id) => T[t].get(id),
    exercises: () => cached('ex', ['exercises'], () => [...T.exercises.values()].map(e => ({ ...e, m: resolveMeta(e) })).sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'))),
    exMap: () => cached('exMap', ['exercises'], () => new Map(api.exercises().map(e => [e.id, e]))),
    put: (t, row) => putMany(t, [row]), putMany,
    remove: (t, id) => removeMany(t, [id]), removeMany,
    setting: (id, fallback = null) => T.user_settings.get(id)?.value ?? fallback,
    saveSetting: (id, value) => putMany('user_settings', [{ id, value }]),
    params: () => cached('params', ['user_settings'], () => mergeParams({
      ...api.setting('engine', {}), targets: api.setting('targets', {}), priorities: api.setting('priorities', {}),
    })),
    kv: {
      get: async id => { await writes; return (await db.get('kv', id))?.value; },
      set: (id, value) => persist([{ store: 'kv', put: { id, value } }]),
      del: id => persist([{ store: 'kv', del: id }]),
    },
    thumb: id => thumbs.get(id) || null,
    mediaMime: id => mimes.get(id) || null,
    hasMedia: async id => !!(await db.get('media', id)),
    async media(id) {
      if (urls.has(id)) return urls.get(id);
      let m = await db.get('media', id);
      if (!m) {
        if (!remote.available()) return null;
        m = await remote.media(id, schema).catch(() => undefined);
        if (m === undefined) return null; // offline: später erneut versuchen
        if (!m) { urls.set(id, null); return null; }
        await persist([{ store: 'media', put: { id, ...m } }]).catch(() => {}); // Speicher voll → trotzdem anzeigen
      }
      const bin = Uint8Array.from(atob(m.data), c => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bin], { type: m.mime }));
      urls.set(id, url); mimes.set(id, m.mime);
      return url;
    },
    async setMedia(id, m) {
      urls.delete(id); thumbs.set(id, m.thumb);
      const d = { id: `media:${id}`, table: 'media', row: id, op: 'upsert', rev: rev++, base: null };
      dirty.set(d.id, d);
      await persist([{ store: 'media', put: { id, mime: m.mime, data: m.data } }, { store: 'thumbs', put: { id, data: m.thumb, at: Date.now() } }, { store: 'dirty', put: d }]);
      emit('thumbs'); schedule();
    },
    clearConflicts() { status.conflicts = []; emit('status'); return persist([{ store: 'kv', del: 'conflicts' }]); },
    sync, flush: () => writes,
    async wipe() {
      clearTimeout(timer); gen++; dirty.clear(); // laufender Abgleich darf nichts mehr schreiben
      await persist(['dirty', 'kv', 'media', 'thumbs', ...TABLES].map(s => ({ store: s, clear: true })));
      TABLES.forEach(t => { T[t].clear(); ver[t]++; }); dirty.clear(); thumbs.clear(); urls.clear(); cursor.clear();
      Object.assign(status, { state: 'idle', at: null, error: null, pending: 0, conflicts: [], failed: [] }); schema = 1;
    },
  };
  return api;
}
