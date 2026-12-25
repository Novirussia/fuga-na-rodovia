/* Abre da cópia guardada, na hora. Em segundo plano confere o site; se mudou, baixa a versão nova inteira
   e só então troca, para nunca misturar pedaços de versões diferentes. */
const PREFIX = 'fuga-v-',
  VOICES = 'fuga-falas', // o nome de cada fala muda junto com o texto: nunca fica velha
  DONE = './completa';
const stampOf = (res) => Date.parse(res.headers.get('last-modified')) || 0;

async function versions() {
  const done = [];
  for (const name of (await caches.keys()).filter((k) => k.startsWith(PREFIX)).sort().reverse()) {
    const cache = await caches.open(name);
    if (await cache.match(DONE)) done.push([name, cache]);
  }
  return done;
}
const current = async () => (await versions())[0]?.[1];

async function download() {
  const get = async (url) => {
    const res = await fetch(new Request(url, { cache: 'no-cache' }));
    if (!res.ok) throw new Error(url + ' ' + res.status);
    return res;
  };
  const page = await get('./'),
    html = await page.clone().text(),
    files = [...html.matchAll(/(?:src|href)="([^":#]+)"/g)].map((m) => m[1]),
    all = await Promise.all(files.map(async (f) => [f, await get(f)]));
  /* o site mudou no meio do caminho? tenta de novo na próxima */
  if (stampOf(await get('./')) !== stampOf(page)) throw new Error('versão mudando');
  const cache = await caches.open(PREFIX + Date.now());
  await cache.put('./', page);
  for (const [f, res] of all) await cache.put(f, res);
  await cache.put(DONE, new Response('ok'));
  /* guarda a nova e a anterior, que ainda pode estar abrindo; o resto sai */
  const keep = new Set([VOICES, ...(await versions()).slice(0, 2).map(([name]) => name)]);
  for (const name of await caches.keys()) if (name.startsWith('fuga') && !keep.has(name)) await caches.delete(name);
}

let checking = null,
  checkedAt = 0;
async function check() {
  if (Date.now() - checkedAt < 30000) return;
  checkedAt = Date.now();
  const cache = await current(),
    mine = cache && stampOf(await cache.match('./')),
    site = await fetch('./', { method: 'HEAD', cache: 'no-store' });
  if (!site.ok || !(stampOf(site) > (mine || 0))) return;
  await download();
  for (const client of await clients.matchAll()) client.postMessage('versao-nova');
}
const checkOnce = () => (checking ||= check().catch(() => {}).finally(() => (checking = null)));

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(download());
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => {
  if (e.data === 'conferir') e.waitUntil(checkOnce());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const page = e.request.mode === 'navigate',
    voice = url.pathname.includes('/voz/');
  if (page) e.waitUntil(checkOnce());
  e.respondWith(
    (async () => {
      const cache = voice ? await caches.open(VOICES) : await current(),
        saved = cache && (await cache.match(page ? './' : e.request, { ignoreSearch: true }));
      if (saved) return saved;
      const res = await fetch(e.request);
      if (voice && res.status === 200) e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    })(),
  );
});
