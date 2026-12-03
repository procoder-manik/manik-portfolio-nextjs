/* Service worker for the installed admin app (scope /admin).
   Pages always come fresh from the network (admin data must never be stale); when the phone is offline
   a small "you are offline" page is shown instead. Nothing from the admin is stored. */
const OFFLINE = '/admin-offline.html';
self.addEventListener('install', (e) => { e.waitUntil(caches.open('admin-v1').then((c) => c.add(OFFLINE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== 'admin-v1').map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE)));
});
// Tapping a notification opens (or focuses) the admin on the right page.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || '/admin';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const w = list.find((c) => c.url.includes('/admin'));
    if (w) { w.focus(); return w.navigate(url); }
    return self.clients.openWindow(url);
  }));
});
