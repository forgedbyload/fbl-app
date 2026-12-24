// Nur für den Rückweg zur ursprünglichen App: diese Datei als sw.js im Wurzelverzeichnis ausliefern (docs/deployment.md).
// Installierte Geräte löschen damit den App-Cache und melden den Service Worker ab. IndexedDB mit noch nicht übertragenen Sätzen bleibt erhalten.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('fbl-')) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
