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
