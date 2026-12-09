/* Service worker for the installed website app (scope: the whole site).
   - Pages always come from the network, so content is never stale. Offline, a small page says so.
   - Built files (/_next/static) never change, so they are kept for speed.
   - The admin, account, checkout and API are never touched: the admin has its own worker (admin-sw.js). */
const V = 'site-v1'; const OFFLINE = '/offline.html';
const SKIP = /^\/(admin|api|account|checkout|order|invoice)(\/|$)/;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll([OFFLINE, '/app-icon-192.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('site-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin || SKIP.test(u.pathname)) return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => caches.match(OFFLINE))); return; }
  if (u.pathname.startsWith('/_next/static/')) {
    e.respondWith(caches.open(V).then((c) => c.match(r).then((hit) => hit || fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }))));
  }
});
