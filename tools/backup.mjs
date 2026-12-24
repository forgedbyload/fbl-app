// Vollständige Sicherung der Datenbank (nur lesend).
//   node tools/backup.mjs                   → backups/<Datum>/<tabelle>.json
//   node tools/backup.mjs --verify <ordner> → Backup prüfen und mit der Datenbank vergleichen
//   node tools/backup.mjs --restore-help    → Vorgehen zur Wiederherstellung
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { connect } from './env.mjs';

const TABLES = {
  exercises: { page: 5 }, sessions: {}, training_log: {}, set_log: {}, app_state: {},
  user_settings: {}, exercise_media: { order: 'exercise_id', page: 10 },
};
const sha = s => createHash('sha256').update(s).digest('hex');
const arg = process.argv[2];

if (arg === '--restore-help') {
  console.log(`Wiederherstellen (bewusst manuell, es wird nichts automatisch überschrieben):
1. Leeres Supabase-Projekt anlegen; 001_initial.sql und 002_overhaul.sql ausführen.
2. Im Table Editor die JSON-Dateien in dieser Reihenfolge einspielen, z. B. im SQL-Editor:
   insert into exercises select * from jsonb_populate_recordset(null::exercises, '<Inhalt der Datei>'::jsonb) on conflict (id) do nothing;
   Reihenfolge: exercises, sessions, training_log, set_log, user_settings, exercise_media.
   Vor app_state die Standardzeile entfernen: delete from app_state;
   Vor set_log den Trigger pausieren: alter table set_log disable trigger trigger_update_pr; danach wieder «enable».
3. Mit --verify <ordner> die Zeilenzahlen vergleichen.`);
} else if (arg === '--verify') {
  const dir = process.argv[3];
  const manifest = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const api = await connect();
  let ok = true;
  for (const [t, m] of Object.entries(manifest.tables)) {
    const raw = readFileSync(path.join(dir, `${t}.json`), 'utf8');
    const intact = sha(raw) === m.sha256 && JSON.parse(raw).length === m.rows;
    ok &&= intact;
    console.log(`${t.padEnd(16)} Backup ${m.rows}  Datenbank ${await api.count(t) ?? '–'}  Datei ${intact ? 'in Ordnung' : 'BESCHÄDIGT'}`);
  }
  process.exitCode = ok ? 0 : 1;
} else {
  const api = await connect();
  const d = new Date(), stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const base = new URL('../backups/', import.meta.url);
  mkdirSync(base, { recursive: true });
  let name = stamp;
  for (let i = 2; existsSync(new URL(name, base)); i++) name = `${stamp}-${i}`;
  const dir = new URL(`${name}/`, base);
  mkdirSync(dir);
  const manifest = { created: d.toISOString(), tables: {} };
  for (const [t, opt] of Object.entries(TABLES)) {
    const rows = await api.all(t, opt);
    if (!rows) { console.log(`${t.padEnd(16)} nicht vorhanden (vor Migration 002)`); continue; }
    const n = await api.count(t);
    if (n !== rows.length) throw new Error(`${t}: ${rows.length} von ${n} Zeilen gelesen – bitte wiederholen`);
    const raw = JSON.stringify(rows);
    writeFileSync(new URL(`${t}.json`, dir), raw);
    manifest.tables[t] = { rows: rows.length, bytes: Buffer.byteLength(raw), sha256: sha(raw) };
    console.log(`${t.padEnd(16)} ${String(rows.length).padStart(6)} Zeilen  ${(Buffer.byteLength(raw) / 1e6).toFixed(2)} MB`);
  }
  // Animationen aus dem Dateispeicher (eigenes Konto)
  const files = [];
  for (;;) {
    const r = await api.storage('object/list/media', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prefix: api.userId, limit: 100, offset: files.length, sortBy: { column: 'name', order: 'asc' } }) });
    if (!r.ok) { if (files.length) throw new Error(`Dateispeicher: HTTP ${r.status}`); console.log('Dateispeicher    nicht vorhanden (vor Migration 007)'); break; }
    const page = await r.json(); files.push(...page); if (page.length < 100) break;
  }
  if (files.length) {
    mkdirSync(new URL('media/', dir)); manifest.media = {};
    for (let i = 0; i < files.length; i += 8) await Promise.all(files.slice(i, i + 8).map(async f => {
      const r = await api.storage(`object/authenticated/media/${api.userId}/${f.name}`); if (!r.ok) throw new Error(`${f.name}: HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer()), ext = f.metadata.mimetype.split('/')[1];
      writeFileSync(new URL(`media/${f.name}.${ext}`, dir), buf); manifest.media[`${f.name}.${ext}`] = sha(buf);
    }));
    console.log(`Dateispeicher    ${files.length} Animationen`);
  }
  // Trainingsdaten aller Konten; der Server erlaubt das nur dem Hauptkonto
  const ex = await api.request('rpc/export_accounts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  if (ex.ok) {
    const raw = await ex.text(), list = JSON.parse(raw); writeFileSync(new URL('accounts.json', dir), raw);
    manifest.accounts = { count: list.length, sha256: sha(raw) }; console.log(`Alle Konten      ${list.length} gesichert`);
  } else console.log(ex.status === 404 ? 'Alle Konten      nicht verfügbar (vor Migration 006)' : `Alle Konten      übersprungen (HTTP ${ex.status})`);
  writeFileSync(new URL('manifest.json', dir), JSON.stringify(manifest, null, 2));
  console.log(`Gesichert in backups/${name}/ (${readdirSync(dir).length} Dateien)`);
}
