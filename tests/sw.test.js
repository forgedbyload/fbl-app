import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../tools/sw-manifest.mjs';
test('sw.js enthält die aktuelle Dateiliste und den aktuellen Hash', () => {
  const { sw, next } = build();
  assert.equal(sw.replace(/\r\n/g, '\n'), next.replace(/\r\n/g, '\n'), 'Bitte npm run build:sw ausführen');
});
