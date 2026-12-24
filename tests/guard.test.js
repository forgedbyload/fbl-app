import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { check } from '../tools/guard.mjs';
test('keine Geheimnisse, Backups oder Medien im Repository', () => {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  assert.deepEqual(check(files, f => (fs.existsSync(f) ? fs.readFileSync(f) : null)), []);
});
test('der Wächter erkennt verbotene Dateien und Inhalte', () => {
  const f = { '.env': 'x', 'backups/a.json': 'x', 'a.js': `k = "${'sb_sec' + 'ret_'}abcdefghijkl"`, 'b.json': `data:image/gif;base64,${'A'.repeat(30000)}`, 'ok.js': 'x' };
  assert.equal(check(Object.keys(f), k => Buffer.from(f[k])).length, 4);
});
