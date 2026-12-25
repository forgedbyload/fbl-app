import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../tools/sw-manifest.mjs';
test('sw.js enthält die aktuelle Dateiliste und den aktuellen Hash', () => {
  const { sw, next, page, nextPage } = build();
  assert.equal(sw.replace(/\r\n/g, '\n'), next.replace(/\r\n/g, '\n'), 'Bitte npm run build:sw ausführen');
  assert.equal(page, nextPage, 'Vorladeliste in index.html veraltet, bitte npm run build:sw ausführen');
  assert.ok(nextPage.includes('src/ui/views/heute.js') && !nextPage.includes('stage3d'), '3D-Teil gehört nicht in den Start');
});
