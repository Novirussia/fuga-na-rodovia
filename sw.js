/* Jogo sem internet: com rede usa sempre a versão nova; sem rede, a última guardada. */
const CACHE = 'fuga';
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE),
        page = await fetch('./', { cache: 'no-cache' }),
        html = await page.clone().text();
      await cache.put('./', page);
      const files = [...html.matchAll(/(?:src|href)="([^":#]+)"/g)].map((m) => m[1]);
      await cache.addAll(files.map((f) => new Request(f, { cache: 'no-cache' })));
    })(),
  );
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(e.request, { signal: AbortSignal.timeout(6000) });
        if (res.ok) e.waitUntil(cache.put(key, res.clone()));
        return res;
      } catch (err) {
        return (await cache.match(key)) || Response.error();
      }
    })(),
  );
});
