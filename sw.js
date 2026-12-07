const V = "v1", F = ["./", "index.html", "js/app.js", "js/core/calc.js", "js/core/schema.js", "js/core/report.js", "data/tipicos.json", "icon.svg", "manifest.webmanifest"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(F))));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x != V).map(x => caches.delete(x))))));
self.addEventListener("fetch", e => e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request))));
