// Blackmoor Repair HQ — keeps the app on the phone. Each version has its own name, so an update replaces the old one.
// It only ever deletes its own old copies: other apps on this site (and the old Repair HQ) keep theirs.
const NAME = "repair-hq-9159af526f", FILES = ["./","app.css?v=9159af526f","app.js?v=9159af526f","data.js?v=9159af526f","manifest.webmanifest","fonts/atkinson-next.woff2","fonts/fraunces.woff2","fonts/atkinson-mono.woff2","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("repair-hq-") && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith(new URL("./", self.registration.scope).pathname)) return;
  const page = e.request.mode === "navigate";
  // a copy missing from the cache (another app on this site may have cleared it) is fetched and put back
  e.respondWith(caches.open(NAME).then(c => c.match(page ? "./" : e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(page ? "./" : e.request, r.clone()); return r; }))));
});
