// Newest version when online, last saved version when not. Only this site's own files are kept; live feeds are never stored.
const NAME = 'hour-eleven-v6';
const FILES = ['./', 'styles.css', 'places.js', 'heat-data.js', 'weather-data.js', 'core.js', 'waste-atlas.js', 'city-packs.js', 'events.js', 'portal.js', 'journal.js', 'facts.js', 'art.js', 'home.js', 'fonts/yeseva-one.woff2', 'fonts/newsreader.woff2', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== NAME).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(NAME).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
