// keeps the app on the phone. Each version of the page has its own name here, so an update replaces the old one
const NAME = "little-milestones-335a81b54a", FILES = ["./", "index.html", "lexend.woff2", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("little-milestones-") && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const page = e.request.mode === "navigate";
  e.respondWith(caches.open(NAME).then(c => c.match(page ? "index.html" : e.request, { ignoreSearch: true })).then(hit => hit ?? fetch(e.request)));
});
