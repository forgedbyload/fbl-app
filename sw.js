// Service Worker: komplette App aus dem Cache, Aktualisierung nur nach Zustimmung.
// VERSION und FILES werden von tools/sw-manifest.mjs erzeugt (npm run build:sw); ein Test prüft die Aktualität.
/* manifest:start */
const VERSION = '4fc309824e';
const LIBRARY = '6ae3bb9272';
const FILES = [
  "assets/fonts/inter.woff2",
  "assets/icons/apple-touch-180.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon.svg",
  "assets/icons/maskable-512.png",
  "assets/icons/monochrome-512.png",
  "assets/icons/monochrome.svg",
  "css/app.css",
  "css/auswertung.css",
  "css/views.css",
  "index.html",
  "manifest.webmanifest",
  "src/app.js",
  "src/config.js",
  "src/core/api.js",
  "src/core/app-store.js",
  "src/core/coach.js",
  "src/core/export.js",
  "src/core/figures.js",
  "src/core/idb.js",
  "src/core/library.js",
  "src/core/starter.js",
  "src/core/store.js",
  "src/core/workout.js",
  "src/engine/catalog.js",
  "src/engine/curves.js",
  "src/engine/duration.js",
  "src/engine/explain.js",
  "src/engine/filter.js",
  "src/engine/forecast.js",
  "src/engine/history.js",
  "src/engine/params.js",
  "src/engine/planner.js",
  "src/engine/pose.js",
  "src/engine/programs.js",
  "src/engine/progress.js",
  "src/engine/progression.js",
  "src/engine/props.js",
  "src/engine/taxonomy.js",
  "src/engine/util.js",
  "src/engine/volume.js",
  "src/engine/zones.js",
  "src/theme.js",
  "src/ui/active.js",
  "src/ui/bodydots.js",
  "src/ui/charts.js",
  "src/ui/common.js",
  "src/ui/dom.js",
  "src/ui/figure.js",
  "src/ui/figures.js",
  "src/ui/filtersheet.js",
  "src/ui/goals.js",
  "src/ui/library.js",
  "src/ui/lifts.js",
  "src/ui/musclemap.js",
  "src/ui/musclepaths.js",
  "src/ui/planview.js",
  "src/ui/ring.js",
  "src/ui/stage3d.js",
  "src/ui/views/auswertung.js",
  "src/ui/views/einstellungen.js",
  "src/ui/views/generator.js",
  "src/ui/views/heute.js",
  "src/ui/views/plan.js",
  "src/ui/views/programm.js",
  "src/ui/views/protokoll.js",
  "src/ui/views/training.js",
  "src/ui/views/uebungen.js",
  "src/ui/views/ziel.js"
];
/* manifest:end */
const CACHE = `fbl-${VERSION}`;
const LIB = `fbl-lib-${LIBRARY}`; // Bibliotheksdaten: erst bei Bedarf geladen, danach offline verfügbar, unabhängig von App-Updates
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', ...FILES].map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fbl-') && k !== CACHE && !k.startsWith('fbl-lib-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase nie zwischenspeichern
  if (/\/assets\/(library|figures)\/[^/]+\.(json|bin)$/.test(u.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(LIB), hit = await c.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const res = await fetch(e.request, { cache: 'no-cache' });
        if (res.ok) {
          await c.put(e.request, res.clone());
          if (u.pathname.endsWith('/index.json')) for (const k of await caches.keys()) if (k.startsWith('fbl-lib-') && k !== LIB) await caches.delete(k);
        }
        return res;
      } catch (err) { // offline nach einem Datenupdate: der bisherige Stand ist besser als keiner
        const old = await caches.match(e.request, { ignoreSearch: true });
        if (old) return old;
        throw err;
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(w => (w[0] ? w[0].focus() : self.clients.openWindow('./#/training'))));
});
