// Lädt freigegebene Medien in die eigene, private Datenbank. Läuft nur über «npm run studio -- --upload», nie automatisch.
import fs from 'node:fs';
import path from 'node:path';
export function toRow(a, dir) {
  const b = fs.readFileSync(path.join(dir, a.output.file)), o = a.output;
  return { exercise_id: a.exercise.id, mime: o.mime, data: b.toString('base64'), bytes: b.length, width: o.width, height: o.height, frames: Math.round(o.duration * o.fps), sha256: o.sha256, source: a.reference?.url || a.rights.evidence || a.name, license: [a.rights.status, a.rights.holder].filter(Boolean).join(', '),
    license_status: a.rights.status, duration_ms: Math.round(o.duration * 1000), source_url: a.reference?.url || null, source_seconds: a.reference?.timestamp ?? null };
}
export async function upload(studio) {
  const api = await (await import('../env.mjs')).connect(), list = studio.lib.all().filter(a => a.status === 'freigegeben' && a.output && a.exercise?.id);
  const has = await api.request('exercise_media?select=license_status&limit=1'); if (!has.ok) throw new Error('Migration 004 fehlt (docs/medien.md).');
  const post = async (p, method, body) => { const r = await api.request(p, { method, headers: { 'content-type': 'application/json', prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 200)}`); };
  for (const a of list) { await post('exercise_media?on_conflict=exercise_id', 'POST', [toRow(a, studio.dir)]); await post(`exercises?id=eq.${a.exercise.id}`, 'PATCH', { thumbnail_base64: a.output.thumb }); console.log(`Hochgeladen: ${a.exercise.name}`); }
  console.log(`${list.length} Medien übertragen.`);
}
