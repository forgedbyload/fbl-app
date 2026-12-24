import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

const sql = f => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8');
const U1 = '00000000-0000-0000-0000-0000000000a1', U2 = '00000000-0000-0000-0000-0000000000a2';
const EX = '00000000-0000-0000-0000-000000000001', EX2 = '00000000-0000-0000-0000-000000000002';
const S1 = '00000000-0000-0000-0000-000000000011', S2 = '00000000-0000-0000-0000-000000000012';
const T1 = '00000000-0000-0000-0000-000000000021';

async function legacy() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth;
    grant usage on schema auth to anon, authenticated;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
  await db.exec(sql('001_initial.sql'));
  const gif = Buffer.from('original').toString('base64');
  await db.exec(`
    insert into exercises (id, name, gif_base64, strength_weights) values
      ('${EX}', 'Bench', '${gif}', '[{"type":"dumbbell_2x","personal_record":30},{"type":"barbell"}]'), ('${EX2}', 'Crunch', '${gif}', null);
    insert into sessions (id, week, weekday, dup_mode, exercise_ids) values ('${S1}','A','mo','kraft','[]'), ('${S2}','B','di','hyper','[]');
    insert into training_log (id, date, session_id, duration_minutes) values ('${T1}','2026-06-01','${S1}',30);
    insert into training_log (date, session_id) values ('2026-06-02','${S2}'), ('2026-06-02','${S2}');
    insert into set_log (exercise_id, session_id, session_date, set_number, total_sets_in_session, weight_kg, reps) values
      ('${EX}','${S1}','2026-06-01',1,3,28,8), ('${EX}','${S2}','2026-06-02',1,3,28,8), ('${EX}','${S1}','2026-06-09',1,3,-5,8), ('${EX2}','${S1}','2026-06-01',2,3,null,12);`);
  return db;
}
const rows = async (db, q) => (await db.query(q)).rows;
const OLD = 'id, exercise_id, session_id, session_date, set_number, total_sets_in_session, weight_kg, reps, rir, equipment, dup_mode, week, created_at';
const as = async (db, role, uid, fn) => {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${uid}', false);`);
  try { return await fn(); } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
};

test('002 ist mehrfach ausführbar und lässt Altdaten unverändert', async () => {
  const db = await legacy();
  const before = await rows(db, `select ${OLD} from set_log order by id`);
  const ex = await rows(db, 'select id, name, gif_base64, strength_weights from exercises order by id');
  await db.exec(sql('002_overhaul.sql'));
  await db.exec(sql('002_overhaul.sql'));
  assert.deepEqual(await rows(db, `select ${OLD} from set_log order by id`), before);
  assert.deepEqual(await rows(db, 'select id, name, gif_base64, strength_weights from exercises order by id'), ex);
  const w = await rows(db, 'select session_date::text d, workout_id, set_type from set_log order by session_date, set_number');
  assert.deepEqual(w.map(r => r.workout_id), [T1, T1, null, null], 'nur eindeutige Trainings verknüpft');
  assert.ok(w.every(r => r.set_type === 'work'));
});

test('Prüfregeln und Trigger', async () => {
  const db = await legacy();
  await db.exec(sql('002_overhaul.sql'));
  const ins = (extra, vals) => db.exec(`insert into set_log (exercise_id, session_date, set_number, total_sets_in_session, ${extra}) values ('${EX}','2026-07-01',1,3,${vals})`);
  await assert.rejects(ins('weight_kg', '-1'));
  await assert.rejects(ins('reps', '-1'));
  await assert.rejects(ins('set_type', `'quatsch'`));
  await assert.rejects(ins('rpe', '11'));
  await ins('workout_id', `gen_random_uuid()`); // Satz vor dem Training: erlaubt

  const pr = async () => (await rows(db, `select strength_weights w from exercises where id='${EX}'`))[0].w;
  await ins('weight_kg, equipment, set_type', `99, 'dumbbell_2x', 'warmup'`);
  assert.equal((await pr())[0].personal_record, 30, 'Aufwärmsatz ist kein Rekord');
  await ins('weight_kg, equipment', `32.5, 'dumbbell_2x'`);
  assert.equal((await pr())[0].personal_record, 32.5);
  assert.equal((await pr()).length, 2);
  for (const odd of [`'[]'`, `'{}'`, `'[{"type":"dumbbell_2x","personal_record":null}]'`, `'[{"type":"dumbbell_2x","personal_record":"x"}]'`]) {
    await db.exec(`update exercises set strength_weights = ${odd} where id='${EX}'`);
    await ins('weight_kg, equipment', `40, 'dumbbell_2x'`);
    assert.notEqual(await pr(), null, odd);
  }
  await db.exec(`update sessions set updated_at='2000-01-01'`);
  assert.ok((await rows(db, 'select updated_at u from sessions'))[0].u > new Date('2020-01-01'));
});

test('RLS: anon sieht nichts, Einstellungen gehören dem Nutzer', async () => {
  const db = await legacy();
  await db.exec(sql('002_overhaul.sql'));
  await as(db, 'authenticated', U1, async () => {
    const up = v => db.exec(`insert into user_settings (id, value) values ('pins', '${v}') on conflict (user_id, id) do update set value = excluded.value`);
    await up('["a"]'); await up('["b"]');
    assert.deepEqual((await rows(db, 'select value from user_settings')).map(r => r.value), [['b']]);
    assert.equal((await rows(db, 'select * from set_log')).length, 4);
  });
  await as(db, 'authenticated', U2, async () => {
    assert.equal((await rows(db, 'select * from user_settings')).length, 0);
    await assert.rejects(db.exec(`insert into user_settings (user_id, id) values ('${U1}', 'x')`));
  });
  await as(db, 'anon', '', async () => {
    for (const t of ['exercises', 'sessions', 'training_log', 'set_log', 'app_state', 'user_settings', 'exercise_media']) {
      const r = await rows(db, `select * from ${t}`).catch(() => []);
      assert.equal(r.length, 0, t);
    }
  });
  // Auch mit Tabellenrechten (wie in der produktiven DB) greift RLS für anon
  await db.exec('grant all on all tables in schema public to anon');
  await as(db, 'anon', '', async () => assert.equal((await rows(db, 'select * from set_log')).length, 0));
});

test('003 löscht nur verifizierte Originale; Rollback schützt danach die Medien', async () => {
  const db = await legacy();
  await db.exec(sql('002_overhaul.sql'));
  const data = Buffer.from('webp'), sha = createHash('sha256').update(data).digest('hex');
  await db.exec(`insert into exercise_media (exercise_id, mime, data, bytes, sha256) values
    ('${EX}','image/webp','${data.toString('base64')}',4,'${sha}'), ('${EX2}','image/webp','${data.toString('base64')}',4,'falsch')`);
  await db.exec(sql('003_media_cleanup.sql'));
  const g = await rows(db, 'select gif_base64 g from exercises order by id');
  assert.equal(g[0].g, null); assert.ok(g[1].g);
  await assert.rejects(db.exec(sql('002_rollback.sql')), /Abbruch/);
});

test('Rollback stellt den Ausgangszustand her', async () => {
  const db = await legacy();
  const cols = () => rows(db, `select table_name, column_name from information_schema.columns where table_schema='public' order by 1, 2`);
  const before = await cols(), sets = await rows(db, `select ${OLD} from set_log order by id`);
  await db.exec(sql('002_overhaul.sql'));
  await db.exec(sql('002_rollback.sql'));
  assert.deepEqual(await cols(), before);
  assert.deepEqual(await rows(db, `select ${OLD} from set_log order by id`), sets);
  await db.exec(`insert into set_log (exercise_id, session_date, set_number, total_sets_in_session, weight_kg, equipment) values ('${EX}','2026-07-01',1,3,50,'dumbbell_2x')`);
});

// ── 005: mehrere Konten ───────────────────────────────
const DATA = ['exercises', 'sessions', 'training_log', 'set_log', 'app_state'];
async function multi({ users = [U1], twice = false } = {}) {
  const db = await legacy();
  await db.exec(`create table auth.users (id uuid primary key, email text, created_at timestamptz default now(), last_sign_in_at timestamptz);`);
  for (const [i, u] of users.entries()) await db.exec(`insert into auth.users (id, email, created_at) values ('${u}', 'konto${i + 1}@example.com', '2026-01-0${i + 1}')`);
  await db.exec(sql('002_overhaul.sql')); await db.exec(sql('004_media_video.sql'));
  const before = await rows(db, `select ${OLD}, updated_at from set_log order by id`);
  await db.exec(sql('005_multiuser.sql')); if (twice) await db.exec(sql('005_multiuser.sql'));
  return { db, before };
}
const second = db => db.exec(`insert into auth.users (id, email, created_at) values ('${U2}', 'test@example.com', '2026-02-01')`);

test('005 gibt alle Zeilen dem Hauptkonto, ist wiederholbar und verändert sonst nichts', async () => {
  const { db, before } = await multi({ twice: true });
  assert.deepEqual(await rows(db, `select ${OLD}, updated_at from set_log order by id`), before);
  for (const t of DATA) assert.deepEqual((await rows(db, `select distinct user_id u from ${t}`)).map(r => r.u), [U1], t);
  await second(db); await db.exec(sql('005_multiuser.sql')); // auch später, mit mehreren Konten, wiederholbar
});
test('005 bricht bei mehreren Konten ohne klaren Besitzer ab', async () => {
  await assert.rejects(multi({ users: [U1, U2] }), /genau eines sein/);
});
test('Konten sind vollständig getrennt', async () => {
  const { db } = await multi(); await second(db);
  await db.exec(`insert into exercise_media (exercise_id, mime, data, bytes, sha256) values ('${EX}','image/webp','eA==',1,'x')`);
  const own = await as(db, 'authenticated', U1, async () => Promise.all([...DATA, 'exercise_media'].map(async t => (await rows(db, `select 1 from ${t}`)).length)));
  assert.ok(own.every(n => n > 0), 'Hauptkonto sieht alles');
  await as(db, 'authenticated', U2, async () => {
    for (const t of [...DATA, 'exercise_media']) {
      assert.equal((await rows(db, `select 1 from ${t}`)).length, 0, `${t} lesen`);
      assert.equal((await rows(db, `delete from ${t} returning 1`)).length, 0, `${t} löschen`);
    }
    assert.equal((await rows(db, `update exercises set name = 'x' returning 1`)).length, 0);
    // Upsert auf eine fremde ID, Verweis auf fremde Übung, fremder Besitzer: alles abgelehnt
    await assert.rejects(db.exec(`insert into exercises (id, name) values ('${EX}', 'x') on conflict (id) do update set name = excluded.name`), /row-level security/);
    await assert.rejects(db.exec(`insert into set_log (exercise_id, session_date, set_number, total_sets_in_session) values ('${EX}','2026-07-01',1,1)`), /row-level security/);
    await assert.rejects(db.exec(`insert into exercises (name, user_id) values ('x', '${U1}')`), /row-level security/);
    await assert.rejects(db.exec(`insert into exercise_media (exercise_id, mime, data, bytes, sha256) values ('${EX2}','image/webp','eA==',1,'x')`), /row-level security/);
    // Eigenes funktioniert ohne Angabe des Kontos, wie es die App sendet
    await db.exec(`insert into exercises (id, name, strength_weights) values ('${T1}', 'Mein Bankdrücken', '[{"type":"dumbbell_2x"}]') on conflict (id) do update set name = excluded.name`);
    await db.exec(`insert into set_log (exercise_id, session_date, set_number, total_sets_in_session, weight_kg, equipment) values ('${T1}','2026-07-01',1,1,20,'dumbbell_2x')`);
    assert.equal((await rows(db, 'select strength_weights w from exercises'))[0].w[0].personal_record, 20, 'Rekord-Trigger');
    await assert.rejects(db.exec(`update exercises set user_id = '${U1}'`), /row-level security/);
    await assert.rejects(db.exec(`insert into exercise_media (exercise_id, mime, data, bytes, sha256) values ('${T1}','image/webp', repeat('x', 6000001),1,'x')`), /zu gross/);
    for (const f of ['select * from account_overview()', `select delete_account('konto1@example.com')`]) await assert.rejects(db.query(f), /permission denied/);
  });
  assert.equal((await rows(db, `select name n from exercises where id='${EX}'`))[0].n, 'Bench');
  await as(db, 'anon', '', async () => {
    assert.equal((await rows(db, 'select * from app_state')).length, 0, 'Wachhalten bleibt möglich');
    await assert.rejects(db.query('select * from set_log'), /permission denied/);
  });
});
test('Konten verwalten: Übersicht, Testkonto löschen, Hauptkonto geschützt', async () => {
  const { db } = await multi(); await second(db);
  await as(db, 'authenticated', U2, () => db.exec(`insert into exercises (id, name) values ('${T1}','Test'); insert into set_log (exercise_id, session_date, set_number, total_sets_in_session) values ('${T1}','2026-07-01',1,1)`));
  assert.deepEqual((await rows(db, 'select email, saetze::int s from account_overview()')).map(r => r.s), [4, 1]);
  await assert.rejects(db.exec(`delete from auth.users where id='${U1}'`), /foreign key/);
  await assert.rejects(db.query(`select delete_account('konto1@example.com')`), /Hauptkonto/);
  await assert.rejects(db.exec(sql('005_rollback.sql')), /Abbruch/); await db.exec('rollback');
  await db.query(`select delete_account('TEST@example.com')`);
  assert.equal((await rows(db, 'select 1 from auth.users')).length, 1); assert.equal((await rows(db, 'select 1 from set_log')).length, 4);
  await db.exec(sql('005_rollback.sql'));
  await as(db, 'authenticated', U1, async () => assert.equal((await rows(db, 'select * from set_log')).length, 4));
});

// ── 006 und 007: Beta-Betrieb ─────────────────────────
const clean = async () => { const m = await multi(); await m.db.exec(`delete from set_log where weight_kg < 0 or reps < 0`); return m.db; };
test('006 begrenzt auf vier Konten, auch für neue Anmeldungen', async () => {
  const db = await clean(); await db.exec(sql('006_beta.sql')); await db.exec(sql('006_beta.sql'));
  const free = () => as(db, 'anon', '', async () => (await rows(db, 'select free_seats() n'))[0].n);
  assert.equal(await free(), 3);
  for (const i of [2, 3, 4]) await db.exec(`insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a${i}', 'k${i}@example.com')`);
  assert.equal(await free(), 0);
  await assert.rejects(db.exec(`insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a5', 'k5@example.com')`), /vergeben/);
  await db.query(`select delete_account('k4@example.com')`); assert.equal(await free(), 1, 'gelöschtes Konto gibt den Platz frei');
  await as(db, 'anon', '', async () => { for (const f of ['sync_state()', 'export_accounts()', 'limit_accounts()']) await assert.rejects(db.query(`select ${f}`)); });
});
test('sync_state zählt nur eigene Zeilen und bemerkt jede Änderung', async () => {
  const db = await clean(); await db.exec(sql('006_beta.sql')); await second(db);
  const state = u => as(db, 'authenticated', u, async () => (await rows(db, 'select sync_state() s'))[0].s);
  const a = await state(U1), b = await state(U2);
  assert.ok(a.set_log.n > 0 && a.set_log.at); assert.equal(b.set_log.n, 0); assert.equal(b.set_log.at, null);
  assert.deepEqual(await state(U1), a);
  await db.exec(`update sessions set title = 'neu' where id = '${S1}'`);
  const c = await state(U1); assert.notEqual(c.sessions.sum, a.sessions.sum); assert.deepEqual(c.set_log, a.set_log);
});
test('Tägliche Sicherung: alle Konten, Wiederherstellen ergänzt nur Fehlendes', async () => {
  const db = await clean(); await second(db); await db.exec(sql('006_beta.sql'));
  assert.equal((await rows(db, 'select * from backup.list()')).length, 2);
  const full = `select id, exercise_id, weight_kg, reps, user_id, updated_at from set_log order by id`, before = await rows(db, full);
  await db.exec(`delete from set_log; update sessions set title = 'behalten' where id = '${S1}'`);
  const r = (await rows(db, `select backup.restore('konto1@example.com', current_date) r`))[0].r;
  assert.equal(r.set_log, before.length); assert.equal(r.sessions, 0);
  assert.deepEqual(await rows(db, full), before); assert.equal((await rows(db, `select title t from sessions where id='${S1}'`))[0].t, 'behalten');
  await db.exec(`insert into backup.snapshots (day, user_id, data) values (current_date - 40, '${U1}', '{}'), (current_date - 5, '${U1}', '{}')`);
  await db.exec('select backup.take()'); assert.equal((await rows(db, `select 1 from backup.snapshots where user_id='${U1}'`)).length, 2, 'älter als 30 Tage ist weg');
  await as(db, 'authenticated', U1, async () => { assert.equal((await rows(db, 'select export_accounts() x'))[0].x.length, 2); await assert.rejects(db.query('select * from backup.snapshots'), /permission denied/); });
  await as(db, 'authenticated', U2, () => assert.rejects(db.query('select export_accounts()'), /Hauptkonto/));
  await db.exec(sql('006_rollback.sql')); assert.ok((await rows(db, 'select 1 from backup.snapshots')).length);
});
test('007 trennt Dateien nach Konto und begrenzt den Platz', async () => {
  const db = await clean(); await second(db);
  await db.exec(`create schema storage; grant usage on schema storage to authenticated, anon;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb, unique (bucket_id, name));
    alter table storage.objects enable row level security; grant all on storage.objects to authenticated, anon;`);
  await db.exec(sql('007_storage.sql')); await db.exec(sql('007_storage.sql'));
  const put = (u, size = 1) => db.exec(`insert into storage.objects (bucket_id, name, metadata) values ('media', '${u}/' || gen_random_uuid(), '{"size":${size}}')`);
  await as(db, 'authenticated', U1, () => put(U1));
  await as(db, 'authenticated', U2, async () => {
    assert.equal((await rows(db, 'select 1 from storage.objects')).length, 0);
    await assert.rejects(put(U1), /row-level security/);
    await put(U2, 50000000); await assert.rejects(put(U2), /row-level security/, 'Platz voll');
    assert.equal((await rows(db, `delete from storage.objects where name like '${U1}%' returning 1`)).length, 0);
  });
  await as(db, 'anon', '', async () => { assert.equal((await rows(db, 'select 1 from storage.objects')).length, 0); await assert.rejects(put(U1), /row-level security/); });
});
