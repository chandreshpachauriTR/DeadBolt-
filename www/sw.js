/* Offline cache: the whole game is static files, so cache them all on install. */
var CACHE = "deadbolt-v6";
var FILES = ["./", "index.html", "manifest.webmanifest", "schedule.json", "css/app.css", "fonts/bungee.woff2", "fonts/roboto.woff2",
  "config.js", "js/online.js", "js/core.js", "js/icons.js", "js/engine.js", "js/ui.js", "js/main.js", "js/scenes/study.js", "js/scenes/cafe.js", "js/scenes/garden.js", "js/scenes/library.js", "js/scenes/newsroom.js",
  "img/thumb-study.jpg", "img/thumb-cafe.jpg", "img/thumb-garden.jpg", "img/thumb-library.jpg", "img/thumb-newsroom.jpg", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
/* Network first so players always get the newest game when online; the cache is the offline fallback. The API is never cached. */
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.indexOf("/api/") === 0 || u.pathname === "/healthz") return;
  e.respondWith(fetch(e.request).then(function (res) {
    if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return res;
  }).catch(function () { return caches.match(e.request).then(function (hit) { return hit || caches.match("index.html"); }); }));
});
