// Probelauf ohne Netz: Backup in eine lokale PostgreSQL-Datenbank (PGlite) einspielen, die Migrationen 002 und 004 samt Rückweg ausführen
// und jede Zeile mit dem Backup vergleichen. Aufruf: npm run restore-test -- backups/<Datum>
import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
const dir = process.argv[2]; if (!dir) { console.error('Aufruf: npm run restore-test -- backups/<Datum>'); process.exit(1); }
const sql = f => fs.readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8');
const TABLES = ['exercises', 'sessions', 'training_log', 'set_log', 'app_state'], data = Object.fromEntries(TABLES.map(t => [t, JSON.parse(fs.readFileSync(path.join(dir, `${t}.json`), 'utf8'))]));
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth; create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$; create table auth.users (id uuid primary key, email text, created_at timestamptz default now(), last_sign_in_at timestamptz); insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000a1');`);
await db.exec(sql('001_initial.sql'));
await db.exec('delete from app_state'); // 001 legt eine Standardzeile an
await db.exec('alter table set_log disable trigger trigger_update_pr');
for (const t of TABLES) for (let i = 0; i < data[t].length; i += 10) await db.query(`insert into ${t} select * from jsonb_populate_recordset(null::${t}, $1::jsonb)`, [JSON.stringify(data[t].slice(i, i + 10))]);
await db.exec('alter table set_log enable trigger trigger_update_pr');
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
let bad = 0;
async function compare(step) {
  for (const t of TABLES) {
    const cols = Object.keys(data[t][0] || {}); let diff = 0;
    const got = new Map((await db.query(`select id, to_jsonb(x) as j from ${t} x`)).rows.map(r => [r.id, r.j]));
    for (const r of data[t]) { const g = got.get(r.id); if (!g || cols.some(c => canon(g[c]) !== canon(r[c]) && +new Date(g[c]) !== +new Date(r[c]))) diff++; }
    if (diff || got.size !== data[t].length) bad++;
    console.log(`${step.padEnd(22)} ${t.padEnd(13)} ${String(got.size).padStart(4)} Zeilen  ${diff ? `${diff} ABWEICHEND` : 'identisch'}`);
  }
}
await compare('Wiederhergestellt');
let t0 = Date.now(); await db.exec(sql('002_overhaul.sql')); console.log(`Migration 002: ${Date.now() - t0} ms`); await compare('nach Migration');
const l = (await db.query('select count(*)::int n, count(workout_id)::int w from set_log')).rows[0]; console.log(`Sätze einem Training zugeordnet: ${l.w} von ${l.n}`);
await db.exec(sql('002_overhaul.sql')); await compare('Migration wiederholt');
await db.exec(sql('004_media_video.sql')); await db.exec(sql('004_media_video.sql')); await compare('nach 004 (zweimal)');
t0 = Date.now(); await db.exec(sql('005_multiuser.sql')); console.log(`Migration 005: ${Date.now() - t0} ms`); await compare('nach 005');
await db.exec(sql('005_multiuser.sql')); await compare('005 wiederholt');
t0 = Date.now(); await db.exec(sql('006_beta.sql')); console.log(`Migration 006: ${Date.now() - t0} ms`); await compare('nach 006');
console.log('Tagessicherung:', JSON.stringify((await db.query('select trainings, saetze, groesse from backup.list()')).rows));
await db.exec(sql('006_rollback.sql')); await db.exec(sql('005_rollback.sql')); await compare('005 zurückgenommen');
await db.exec(sql('004_rollback.sql')); await compare('004 zurückgenommen');
await db.exec(sql('002_rollback.sql')); await compare('nach Rollback');
console.log(bad ? 'FEHLER: Abweichungen gefunden' : 'Alles identisch: Backup, Migration und Rollback funktionieren.'); process.exit(bad ? 1 : 0);
