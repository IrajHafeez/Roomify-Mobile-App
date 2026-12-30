const CACHE = "roomify-mobile-v2";
const ASSETS = [
  "./index.html",
  "./src/styles.css",
  "./src/data.js",
  "./src/icons.js",
  "./src/app.js",
  "./vendor/react.production.min.js",
  "./vendor/react-dom.production.min.js",
  "./vendor/three.min.js",
  "./assets/hero-living.jpg",
  "./assets/room-bedroom.jpg",
  "./assets/room-dining.jpg"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).catch(() => caches.match("./index.html"))));
});
