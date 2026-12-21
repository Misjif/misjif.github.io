// Her app's own files, for quick and offline starts: from the network when it answers (so updates arrive at once), else as kept.
// The events themselves come live from the shared place. Step 3 adds notifications here.
const CACHE = 'fe-web-VERSION';   // the build writes the version
const FILES = ['./', 'index.html', 'app.css', 'web.css', 'app.js', 'data.js', 'ideas.js', 'icons.js', 'fb.js', 'qr.js', 'pair.js', 'fe-config.js', 'web.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
