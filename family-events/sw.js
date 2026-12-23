// Her app's own files, for quick and offline starts: from the network when it answers (so updates arrive at once), else as kept.
// The events themselves come live from the shared place. Step 3 adds notifications here.
const CACHE = 'fe-web-2.12.3';   // the build writes the version
const FILES = ['./', 'index.html', "app.css", "fb.js", "qr.js", "pair.js", "data.js", "feeds.js", "ideas.js", "icons.js", "core.js", "look.js", "sky.js", "now.js", "next.js", "dayof.js", "find.js", "map.js", "week.js", "detail.js", "places.js", "event.js", "send.js", "links.js", "sources.js", "together.js", "plans.js", "outing.js", "decide.js", "tour.js", "after.js", "feed.js", "widgetmodel.js", "settings.js", "widgettaps.js", "year.js", "tix.js", "shell.js", "fonts/space-grotesk.woff2", "sky/clouds-day.webp", "sky/clouds-dusk.webp", "sky/clouds-night.webp", "sky/clouds-rain.webp", "sky/dawn-clear.webp", "sky/dawn-cloudy.webp", "sky/day-clear.webp", "sky/day-cloudy.webp", "sky/dusk-clear.webp", "sky/dusk-cloudy.webp", "sky/moon.webp", "sky/night-clear.webp", "sky/night-cloudy.webp", "sky/rain-day.webp", "sky/rain-night.webp", "sky/rain.webp", "sky/snow-day.webp", "sky/snow-night.webp", "sky/snow.webp", "web.css", "web.js", "fe-config.js", 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];   // 2.0: the build fills in the app's parts from index.html
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/e\/(index\.html|e\.js|e\.css)?$/.test(u.pathname)) return;   // 2.1: the shared-event page is the browser's own, never her app
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
