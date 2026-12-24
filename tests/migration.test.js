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
