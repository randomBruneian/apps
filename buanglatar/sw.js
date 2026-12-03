// Buang Latar service worker: app shell precache + cache-first for everything else.
const SHELL = 'buanglatar-shell-v3';
const MODELS = 'buanglatar-models-v2';
const FILES = ['./', 'index.html', 'lib/engine.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'assets/resources.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('buanglatar-') && k !== SHELL && k !== MODELS) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isAsset = req.url.includes('/assets/') && !req.url.endsWith('resources.json');
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) {
      // refresh the shell quietly when online
      if (!isAsset) fetch(req).then(r => r.ok && caches.open(SHELL).then(c => c.put(req, r))).catch(() => {});
      return hit;
    }
    try {
      const r = await fetch(req);
      if (r.ok) { const copy = r.clone(); caches.open(isAsset ? MODELS : SHELL).then(c => c.put(req, copy)); }
      return r;
    } catch (err) {
      if (req.mode === 'navigate') return caches.match('index.html');
      throw err;
    }
  })());
});
