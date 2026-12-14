// Opens the app without a connection. The API is never cached here.
const CACHE = 'ebee-agents-1';
const keep = (request, response) => {
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
};

self.addEventListener('install', (event) => {
  self.skipWaiting();
  // The page and the files it names, so that the very first visit already works offline.
  event.waitUntil(fetch('/').then(async (page) => {
    const html = await page.clone().text();
    const cache = await caches.open(CACHE);
    await cache.put('/', page);
    await cache.addAll([...new Set(html.match(/\/_next\/static\/[^"'\\ )]+/g) || []), '/manifest.webmanifest', '/icon-192.png']);
  }).catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api')) return;
  // Pages: the newest from the server, or the saved one without a connection. The server is always asked, as the
  // browser would otherwise show its own old copy once after a release, pointing at files that are gone.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request, { cache: 'no-cache' }).then((r) => (url.pathname === '/' ? keep('/', r) : r)).catch(() => caches.match('/')));
    return;
  }
  // Built files carry their contents in their names, so a saved copy is always right.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(caches.match(request).then((saved) => saved || fetch(request).then((r) => keep(request, r))));
  }
});

// An order or payment message from the server.
self.addEventListener('push', (event) => {
  let message = {};
  try { message = event.data.json(); } catch { return; }
  const data = message.data || {};
  const title = data.title || message.notification?.title;
  if (!title) return;
  const url = data.type?.startsWith('order') && data.referenceId ? `/order/${data.referenceId}` : '/alerts';
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, {
      body: data.message || message.notification?.body, icon: '/icon-192.png', data: { url },
      ...(data.referenceId && { tag: data.referenceId, renotify: true }),
    }),
    self.clients.matchAll({ type: 'window' }).then((open) => open.forEach((c) => c.postMessage({ type: 'push' }))),
  ]));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/alerts';
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then(([open]) => {
    if (!open) return self.clients.openWindow(url);
    open.postMessage({ type: 'open', url });
    return open.focus();
  }));
});
