// Service worker : l'application se lance même sans réseau (page + bibliothèque + polices mises en cache).
// Les appels à Supabase ne sont jamais interceptés : la synchronisation est gérée par l'application.
const C = "budget-v3";
const CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
const SHELL = ["./", "index.html", "config.js", "manifest.json", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/favicon.ico"];
self.addEventListener("install", e => e.waitUntil(
  caches.open(C).then(c => Promise.all([
    ...SHELL.map(u => c.add(u).catch(() => {})),
    fetch(CDN, { mode: "no-cors" }).then(r => c.put(CDN, r)).catch(() => {})
  ])).then(() => self.skipWaiting())
));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
const STATIC_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (u.origin === location.origin) {
    e.respondWith(
      fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })
        .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("index.html") || caches.match("./")))
    );
  } else if (STATIC_HOSTS.includes(u.hostname)) {
    e.respondWith(
      caches.match(r).then(m => m || fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; }))
    );
  }
});
