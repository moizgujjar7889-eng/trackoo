// Trackoo service worker: the whole game is downloaded on the first online visit and then works offline.
// `npm run build` writes dist/precache.json (every file the game needs) and replaces __BUILD__ below.
const CACHE = 'trackoo-__BUILD__';
const scope = self.registration.scope;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    (async () => {
      let list = [];
      try {
        const r = await fetch(new URL('precache.json', scope), { cache: 'no-store' });
        if (r.ok) list = await r.json();
      } catch (err) { /* offline or dev server: runtime caching below still works */ }
      const cache = await caches.open(CACHE);
      // one failing file (or a full storage quota, e.g. in incognito) must never break the install
      let i = 0;
      const worker = async () => {
        while (i < list.length) {
          const f = list[i++];
          try { await cache.add(new Request(new URL(f, scope), { cache: 'reload' })); } catch (err) { /* ignore */ }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
    })(),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate' || req.destination === 'document';
  if (isPage) {
    // page: network first (gets updates quickly), the cached copy when offline
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(new URL('./', scope).href, copy)).catch(() => {}); }
          return res;
        })
        .catch(() => caches.match(new URL('./', scope).href, { ignoreSearch: true }).then((r) => r || caches.match(new URL('index.html', scope).href))),
    );
    return;
  }
  // everything else (js, models, textures, audio): cache first, fill the cache on the way
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        }),
    ),
  );
});
