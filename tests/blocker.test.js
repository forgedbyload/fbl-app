import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Werbeblocker sperren Dateien nach Namen. «analyse.js» liess sich deshalb in Chrome nicht laden, und der Offline-Speicher wurde nie installiert.
test('Keine ausgelieferte Datei heisst wie ein Tracking- oder Werbeskript', () => {
  const files = JSON.parse(fs.readFileSync('sw.js', 'utf8').match(/FILES = (\[[\s\S]*?\]);/)[1]);
  assert.ok(files.length > 50);
  const risky = files.filter(f => /analy[stz]|track|stat(s|istic)|metric|telemetr|pixel|beacon|banner|advert|(^|[-_.])ads?([-_.]|$)|sponsor|popup/i.test(f.split('/').pop()));
  assert.deepEqual(risky, []);
});
