/* Service worker: keeps the app fast and installable. Never touches api.php (your photos & login). */
const V = 'kiarah-v6';
const CORE = ['login.html', 'gallery.html', 'manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (/api\.php|icon\.php|db_test\.php/.test(u.pathname)) return;           // never cache these

  if (u.pathname.includes('/assets/chibi/')) {                               // chibi pictures: cache first
    e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(r, copy)); }
      return res;
    })));
    return;
  }
  // pages, css, js: network first (always fresh), cache only as a fallback when offline
  e.respondWith(fetch(r).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r).then((hit) => hit || (r.mode === 'navigate' ? caches.match('login.html') : Response.error()))));
});
