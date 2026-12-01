// The browser version was taken down: this replaces its old offline worker, clears its copies and leaves.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll())
      .then((list) => list.forEach((c) => c.navigate('../'))),
  );
});
