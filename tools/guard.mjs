// Verhindert, dass Zugangsdaten, Backups oder grosse Medien in Git landen. Läuft als pre-commit-Hook und in den Tests.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const git = (...a) => execFileSync('git', a, { encoding: 'buffer', maxBuffer: 1 << 28 });
export const PATHS = /(^|\/)(\.env(\.[\w-]+)?|backups|media-out|media-import|studio-data|dist-preview)(\/|$)|\.(pem|key|dump|bak)$/i;
const SECRETS = [/SUPABASE_PASSWORD\s*=\s*\S/, /sb_secret_[\w-]{10,}/, /service_role["'\s:=]+ey/, /-----BEGIN [A-Z ]*PRIVATE KEY/, /\b(ghp|gho|github_pat)_\w{20,}/, /postgres(ql)?:\/\/[^\s:]+:[^\s@]+@/];
export function check(files, read) {
  const out = [];
  let own = []; try { own = fs.readFileSync('.env', 'utf8').split(/\r?\n/).filter(l => /PASSWORD|SECRET|EMAIL/i.test(l)).map(l => l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')).filter(v => v.length > 5); } catch { /* keine .env */ }
  for (const f of files) {
    if (PATHS.test(f)) { out.push(`${f}: gehört nicht ins Repository`); continue; }
    const b = read(f); if (!b) continue;
    if (b.length > 5e6) out.push(`${f}: ${(b.length / 1e6).toFixed(1)} MB ist zu gross`);
    const s = b.toString('latin1'), u = b.toString('utf8');
    if (f !== 'tools/guard.mjs' && SECRETS.some(r => r.test(s))) out.push(`${f}: enthält ein Geheimnis`);
    if (own.some(v => u.includes(v))) out.push(`${f}: enthält einen Wert aus .env`);
    if (/data:image\/(gif|webp|png|jpeg);base64,[A-Za-z0-9+/]{20000,}/.test(s)) out.push(`${f}: enthält eingebettete Medien`);
  }
  return out;
}
if (process.argv[2] === '--staged') {
  const files = git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z').toString().split('\0').filter(Boolean);
  const bad = check(files, f => git('show', `:${f}`));
  if (bad.length) { console.error(`Commit abgebrochen:\n${bad.join('\n')}`); process.exit(1); }
}
