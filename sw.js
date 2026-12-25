// Intizom offline worker: the game is one page, so it is kept whole and served from the cache
const V = 'iz-e15ebbff6e';
const SHELL = ['./', './index.html', './app.bin', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-180.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('iz-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// the page asks a waiting version to take over when the player taps Reload
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // the list of access codes that are on, and a fresh copy the door asks for: always from the web
    if (/\/access\.json$/.test(u.pathname) || u.search.startsWith('?fresh=')) return;
    // opening the app (its folder or index.html) gets the cached page; any other address is looked up as itself
    const key = r.mode === 'navigate' && /\/(index\.html)?$/.test(u.pathname) ? './index.html' : r;
    e.respondWith(caches.open(V).then(c => c.match(key, { ignoreSearch: true })).then(m => m || fetch(r)));
    return;
  }
  // the Inter font: from the cache when offline, refreshed when online
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open('fonts-1').then(async c => {
      const m = await c.match(r);
      const f = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(() => m);
      return m || f;
    }));
  }
});
