// The web version's offline cache (src/pwa.js registers it; the Android app never does).
// The page itself: from the network when there is one (so a new version shows up), else the copy here.
// Everything else (scripts with a hash in the name, models, music): from here once it has been
// downloaded, so the game starts fast and plays with no connection. A new version clears old copies.
const CACHE = `squishy-${new URL(location.href).searchParams.get('v') ?? '1'}`; // (sw.js?v=<build>: a new build, a new cache)
const SKIP = /supabase|googleapis|google\.com|gstatic/; // sign-in, cloud save, league: always live

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || SKIP.test(url.href)) return;
  const page = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  if (page || url.pathname.endsWith('sw.js') || url.pathname.endsWith('.webmanifest')) {
    // network first
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true })),
    );
    return;
  }
  // cache first
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
