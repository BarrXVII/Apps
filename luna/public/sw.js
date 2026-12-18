// Service worker minimale: cache dell'app per l'uso offline. Nessun dato utente passa da qui.
const CACHE = 'luna-v3';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html'])));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    // Solo le cache di questa app: le altre app del sito usano la stessa origine.
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('luna-') && k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Le altre app dello stesso sito (/garage/, /vero/, /spunta/) hanno il loro service worker.
  if (url.pathname.includes('/garage/') || url.pathname.includes('/vero/') || url.pathname.includes('/spunta/')) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});
