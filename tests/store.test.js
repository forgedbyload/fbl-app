import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, mergeRow } from '../src/core/store.js';
import { memoryDb } from '../src/core/idb.js';
import { toJson, toCsv, importJson } from '../src/core/export.js';

const err = (kind, m) => Object.assign(new Error(m), { kind });
/** Server-Attrappe mit Upsert-Semantik, Schema-Version und simulierten Ausfällen. */
function fakeServer(schema = 2) {
  const db = Object.fromEntries(['exercises', 'sessions', 'training_log', 'set_log', 'user_settings'].map(t => [t, new Map()]));
  const s = {
    db, schemaV: schema, mode: 'ok', onUpsert: null, reject: null,
    available: () => true,
    gate() { if (s.mode === 'offline') throw err('offline', 'offline'); },
    async schema() { s.gate(); return s.schemaV; },
    async all(t, cols) { s.gate(); const c = cols.split(','); return [...db[t].values()].map(r => Object.fromEntries(c.map(k => [k, r[k] ?? null]))); },
    async upsert(t, rows) {
      s.gate();
      assert.equal(new Set(rows.map(r => Object.keys(r).join())).size, 1, 'PostgREST verlangt gleiche Schlüssel');
      if (s.reject && rows.some(s.reject)) throw err('api', 'constraint');
      await s.onUpsert?.(t, rows);
      rows.forEach(r => db[t].set(r.id, { ...db[t].get(r.id), ...r }));
      if (s.mode === 'lostReply') throw err('offline', 'Antwort verloren');
    },
    async remove(t, ids) { s.gate(); ids.forEach(i => db[t].delete(i)); },
    async thumbs() { return []; }, async media() { return null; }, async saveMedia() {},
  };
  return s;
}
const make = async (remote, db = memoryDb()) => ({ db, st: await createStore({ db, remote, autoSync: false }).init() });
const set = (id, o = {}) => ({ id, exercise_id: 'e1', session_id: null, session_date: '2026-01-01', set_number: 1, total_sets_in_session: 3, weight_kg: 20, reps: 8, rir: null, equipment: null, dup_mode: 'hyper', week: 'A', created_at: '2026-01-01T10:00:00Z', set_type: 'work', ...o });

test('offline protokollieren, neu starten, verbinden: alles kommt genau einmal an', async () => {
  const srv = fakeServer(); srv.mode = 'offline';
  const a = await make(srv);
  await a.st.put('set_log', set('s1')); await a.st.put('set_log', set('s2', { set_number: 2 }));
  assert.equal(await a.st.sync(), false);
  assert.equal(a.st.status.state, 'offline');
  const b = await make(srv, a.db); // App-Neustart
  assert.equal(b.st.get('set_log').length, 2); assert.equal(b.st.status.pending, 2);
  srv.mode = 'ok';
  assert.equal(await b.st.sync(), true);
  assert.equal(srv.db.set_log.size, 2); assert.equal(b.st.status.pending, 0);
});
test('verlorene Antwort und wiederholte Synchronisation erzeugen keine Duplikate', async () => {
  const srv = fakeServer(); const { st } = await make(srv);
  await st.put('set_log', set('s1'));
  srv.mode = 'lostReply'; await st.sync(); assert.equal(st.status.pending, 1);
  srv.mode = 'ok'; for (let i = 0; i < 4; i++) await st.sync();
  assert.equal(srv.db.set_log.size, 1); assert.equal(st.get('set_log').length, 1); assert.equal(st.status.pending, 0);
});
test('Änderung während des Sendens geht nicht verloren', async () => {
  const srv = fakeServer(); const { st } = await make(srv);
  await st.put('set_log', set('s1'));
  srv.onUpsert = async () => { srv.onUpsert = null; await st.put('set_log', { ...st.byId('set_log', 's1'), reps: 12 }); };
  await st.sync(); assert.equal(st.status.pending, 1);
  await st.sync(); assert.equal(srv.db.set_log.get('s1').reps, 12); assert.equal(st.status.pending, 0);
});
test('zwei Geräte: getrennte Felder werden zusammengeführt, echte Konflikte gemeldet', async () => {
  const srv = fakeServer(); const a = (await make(srv)).st, b = (await make(srv)).st;
  await a.put('set_log', set('s1')); await a.sync(); await b.sync();
  await a.put('set_log', { ...a.byId('set_log', 's1'), reps: 10 }); await a.sync();
  await b.put('set_log', { ...b.byId('set_log', 's1'), rir: 1 }); await b.sync();
  assert.equal(srv.db.set_log.get('s1').reps, 10); assert.equal(srv.db.set_log.get('s1').rir, 1); assert.equal(b.status.conflicts.length, 0);
  await a.sync();
  await a.put('set_log', { ...a.byId('set_log', 's1'), weight_kg: 22 }); await a.sync();
  await b.put('set_log', { ...b.byId('set_log', 's1'), weight_kg: 24 }); await b.sync();
  assert.equal(srv.db.set_log.get('s1').weight_kg, 24);
  assert.deepEqual(b.status.conflicts.map(c => [c.field, c.local, c.server]), [['weight_kg', 24, 22]]);
});
test('Löschungen wandern in beide Richtungen', async () => {
  const srv = fakeServer(); const a = (await make(srv)).st, b = (await make(srv)).st;
  await a.putMany('set_log', [set('s1'), set('s2')]); await a.sync(); await b.sync();
  await a.remove('set_log', 's1'); await a.sync(); await b.sync();
  assert.deepEqual(b.get('set_log').map(s => s.id), ['s2']); assert.equal(srv.db.set_log.size, 1);
});
test('leere Serverantwort löscht niemals den lokalen Bestand', async () => {
  const srv = fakeServer(); const { st } = await make(srv);
  await st.putMany('set_log', Array.from({ length: 10 }, (_, i) => set('s' + i))); await st.sync();
  srv.db.set_log.clear(); await st.sync();
  assert.equal(st.get('set_log').length, 10); assert.equal(st.status.state, 'error');
});
test('fehlerhafte Zeile blockiert die übrigen nicht', async () => {
  const srv = fakeServer(); const { st } = await make(srv); srv.reject = r => r.reps < 0;
  await st.putMany('set_log', [set('gut'), set('schlecht', { reps: -1 }), set('gut2')]); await st.sync();
  assert.equal(srv.db.set_log.size, 2); assert.equal(st.status.failed.length, 1); assert.equal(st.status.pending, 1); assert.equal(st.get('set_log').length, 3);
});
test('altes Schema: App funktioniert, neue Felder werden nach der Migration nachgereicht', async () => {
  const srv = fakeServer(1); const { st } = await make(srv);
  await st.put('set_log', set('s1', { workout_id: 'w1', rpe: 8 })); await st.saveSetting('pins', ['e1']); await st.sync();
  assert.equal('workout_id' in srv.db.set_log.get('s1'), false); assert.equal(st.byId('set_log', 's1').workout_id, 'w1');
  await st.sync(); assert.equal(st.byId('set_log', 's1').rpe, 8); assert.equal(srv.db.user_settings.size, 0);
  srv.schemaV = 2; await st.sync();
  assert.equal(srv.db.set_log.get('s1').workout_id, 'w1'); assert.equal(srv.db.set_log.get('s1').rpe, 8);
  assert.deepEqual(srv.db.user_settings.get('pins').value, ['e1']); assert.deepEqual(st.setting('pins'), ['e1']);
});
test('mergeRow behält Felder, die der Server nicht kennt', () => {
  assert.deepEqual(mergeRow({ id: 1, a: 1 }, { id: 1, a: 1, neu: 5 }, { id: 1, a: 2 }).row, { id: 1, a: 2, neu: 5 });
});
test('Export und Import sind verlustfrei und wiederholbar', async () => {
  const { st } = await make(fakeServer()); await st.put('exercises', { id: 'e1', name: 'Test, "Übung"', dup_modes: ['hyper'] }); await st.put('set_log', set('s1'));
  const other = (await make(fakeServer())).st; const text = toJson(st);
  assert.equal(await importJson(other, text), 2); assert.equal(await importJson(other, text), 0);
  assert.deepEqual(other.get('set_log'), st.get('set_log'));
  assert.match(toCsv(st), /"Test, ""Übung"""/);
});
test('Migration mit offener Änderung behält alle nur lokal vorhandenen Felder', async () => {
  const srv = fakeServer(1); const { st } = await make(srv);
  await st.put('set_log', set('s1', { set_type: 'drop', rpe: 8, workout_id: 'w1' })); await st.sync();
  await st.put('set_log', { ...st.byId('set_log', 's1'), reps: 9 });
  srv.schemaV = 2; srv.db.set_log.get('s1').set_type = 'work';
  await st.sync();
  const r = srv.db.set_log.get('s1'); assert.deepEqual([r.set_type, r.rpe, r.workout_id, r.reps], ['drop', 8, 'w1', 9]);
});
test('Einstellungen zweier Geräte werden je Eintrag zusammengeführt', async () => {
  const srv = fakeServer(1), a = (await make(srv)).st, b = (await make(srv)).st;
  await a.saveSetting('notes', { x: 'Handy', z: 'a' }); await b.saveSetting('notes', { y: 'PC', z: 'b' });
  await a.saveSetting('pins', ['1']); await b.saveSetting('pins', ['2']);
  srv.schemaV = 2; await a.sync(); await b.sync(); await a.sync();
  assert.deepEqual(a.setting('notes'), { x: 'Handy', y: 'PC', z: 'b' }); assert.deepEqual([...a.setting('pins')].sort(), ['1', '2']);
  assert.equal(b.status.conflicts.length, 1);
  await a.saveSetting('pins', ['2']); await a.sync(); await b.sync(); assert.deepEqual(b.setting('pins'), ['2'], 'Entfernen bleibt entfernt');
});
test('Abmelden während eines Abgleichs hinterlässt keine Daten', async () => {
  const srv = fakeServer(); srv.db.set_log.set('s1', set('s1')); const { st, db } = await make(srv);
  const all = srv.all; let go; srv.all = async (...x) => { if (x[0] === 'set_log') await new Promise(r => { go = r; }); return all(...x); };
  const p = st.sync(); while (!go) await new Promise(r => setTimeout(r, 1));
  await st.wipe(); go(); await p;
  assert.equal((await db.getAll('set_log')).length, 0); assert.equal(st.get('set_log').length, 0);
});
test('unvollständige Serverantwort löscht nicht den Grossteil des Bestands', async () => {
  const srv = fakeServer(); const { st } = await make(srv);
  await st.putMany('set_log', Array.from({ length: 50 }, (_, i) => set(`s${i}`))); await st.sync();
  [...srv.db.set_log.keys()].slice(1).forEach(k => srv.db.set_log.delete(k));
  assert.equal(await st.sync(), false); assert.equal(st.get('set_log').length, 50);
});
test('Import überspringt unvollständige Zeilen', async () => {
  const { st } = await make(fakeServer());
  assert.equal(await importJson(st, JSON.stringify({ format: 'fbl-export', exercises: [{ id: '1', name: 'A' }, { id: '2' }] })), 1); assert.equal(st.exercises().length, 1);
});
test('Migration belebt nichts wieder, was ein anderes Gerät gelöscht hat', async () => {
  const srv = fakeServer(1), pc = (await make(srv)).st, phone = (await make(srv)).st;
  await phone.putMany('set_log', ['s1', 's2', 's3'].map(id => set(id))); await phone.sync(); await pc.sync(); // nur das Handy kennt set_type
  await pc.remove('set_log', 's2'); await pc.sync();
  srv.schemaV = 2;
  for (const d of [phone, pc, phone]) await d.sync();
  assert.deepEqual([...srv.db.set_log.keys()].sort(), ['s1', 's3']);
  assert.equal(phone.get('set_log').length, 2); assert.equal(phone.status.pending, 0);
});
test('Offline trainierte Session bleibt bestehen, auch wenn sie anderswo gelöscht wurde', async () => {
  const srv = fakeServer(), pc = (await make(srv)).st, phone = (await make(srv)).st;
  await pc.put('sessions', { id: 'x', week: 'A', weekday: 'mo', dup_mode: 'hyper', title: 'T', created_at: '2026-01-01T10:00:00Z', exercise_ids: [] }); await pc.sync(); await phone.sync();
  await phone.put('set_log', set('s1', { session_id: 'x' }));
  await pc.remove('sessions', 'x'); await pc.sync();
  srv.reject = r => r.session_id && !srv.db.sessions.has(r.session_id); // Fremdschlüssel
  await phone.sync();
  assert.ok(srv.db.sessions.has('x')); assert.ok(srv.db.set_log.has('s1')); assert.equal(phone.status.failed.length, 0);
});
test('Zielbereiche werden als Ganzes übernommen, Listen je Eintrag', async () => {
  const srv = fakeServer(), a = (await make(srv)).st, b = (await make(srv)).st;
  await a.saveSetting('targets', { chest: [8, 12] }); await a.sync(); await b.sync();
  await a.saveSetting('targets', { chest: [10, 12] }); await b.saveSetting('targets', { chest: [8, 10] });
  await a.sync(); await b.sync(); await a.sync();
  assert.deepEqual(a.setting('targets').chest, [8, 10]); assert.deepEqual(b.setting('targets').chest, [8, 10]);
});
test('Andere Schlüsselreihenfolge und Zeitschreibweise des Servers sind kein Konflikt', () => {
  const base = { v: [{ sets: 3, exercise_id: 'a' }], at: '2026-01-01T10:00:00+00:00' }, local = { v: [{ exercise_id: 'a', sets: 4 }], at: '2026-01-01T10:00:00.000Z' };
  const r = mergeRow(base, local, { v: [{ exercise_id: 'a', sets: 3 }], at: '2026-01-01T10:00:00Z' });
  assert.equal(r.conflicts.length, 0); assert.equal(r.row.v[0].sets, 4);
});

/** Attrappe mit Änderungszeit und Prüfsumme wie Migration 006. */
function deltaServer() {
  const s = fakeServer(), all = s.all, up = s.upsert; let clock = Date.parse('2026-01-01T00:00:00Z'); s.pulls = [];
  s.tick = ms => { clock += ms; }; s.stamp = (t, id, o = {}) => s.db[t].set(id, { ...s.db[t].get(id), id, ...o, updated_at: new Date(clock).toISOString() });
  s.state = async () => { s.gate(); return Object.fromEntries(Object.entries(s.db).map(([t, m]) => { const a = [...m.values()].map(r => r.updated_at).sort(); return [t, { n: a.length, at: a.at(-1) || null, sum: String(a.reduce((x, d) => x + Date.parse(d), 0)) }]; })); };
  s.all = async (t, c, since) => { const rows = await all(t, `${c},updated_at`), r = rows.filter(x => !since || x.updated_at >= since).map(({ updated_at, ...x }) => x); s.pulls.push(`${t}${since ? '+' : ''} ${r.length}`); return r; };
  s.upsert = async (t, rows) => { await up(t, rows); rows.forEach(r => s.stamp(t, r.id)); };
  return s;
}
test('Teilabgleich: zufällige Änderungen auf zwei Geräten führen zum gleichen Stand wie ein voller Abgleich', async () => {
  for (let seed = 1; seed <= 25; seed++) {
    let x = seed * 7919; const rnd = n => (x = (x * 48271) % 2147483647) % n;
    const srv = deltaServer(), dev = [await make(srv), await make(srv)];
    for (let i = 0; i < 60; i++) {
      const d = dev[rnd(2)], id = `s${rnd(15)}`; srv.tick(rnd(4) * 200000);
      const k = rnd(10);
      if (k < 5) await d.st.put('set_log', { ...(d.st.byId('set_log', id) || set(id)), reps: rnd(30) });
      else if (k < 7) await d.st.remove('set_log', id);
      else if (k === 7) { srv.mode = 'offline'; await d.st.sync(); srv.mode = 'ok'; }
      else if (k === 8) dev[dev.indexOf(d)] = await make(srv, d.db); // Neustart
      else assert.equal(await d.st.sync(), true);
    }
    for (let r = 0; r < 3; r++) for (const d of dev) assert.equal(await d.st.sync(), true);
    const rows = st => Object.fromEntries(st.get('set_log').map(r => [r.id, r.reps])), want = Object.fromEntries([...srv.db.set_log.values()].map(r => [r.id, r.reps]).sort());
    for (const d of dev) { assert.deepEqual(rows(d.st), want, `Durchlauf ${seed}`); assert.equal(d.st.status.pending, 0); }
    srv.pulls.length = 0; await dev[0].st.sync(); assert.deepEqual(srv.pulls, [], 'unverändert: nichts laden');
  }
});
