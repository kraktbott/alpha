// Pages always try the network first, so a new release is picked up on the next visit.
// Built files have hashed names, so they can come straight from the cache.
const CACHE = 'castle-__VERSION__';
const FILES = __FILES__;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('castle-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') {
    const fromCache = () => caches.match('./', { ignoreSearch: true, ignoreVary: true });
    const net = fetch(request, { cache: 'no-cache' });
    // On a dead-slow connection, fall back to the copy on the phone after 4 seconds.
    const slow = new Promise((r) => setTimeout(r, 4000)).then(fromCache).then((c) => c || net);
    e.respondWith(Promise.race([net, slow]).catch(() => fromCache().then((c) => c || Response.error())));
    return;
  }
  // Hosts may add 'Vary: Origin'. The files are the same for everyone, so ignore it or nothing ever matches.
  e.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit || fetch(request)));
});
