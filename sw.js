const CACHE_NAME = 'azkari-cache-v9';

const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './poster.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    await Promise.all(APP_FILES.map(async file => {
      try {
        const response = await fetch(file, {
          cache: 'reload'
        });

        if (response.ok) {
          await cache.put(file, response);
        }
      } catch (_) {}
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key => key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );

    await self.clients.claim();

    const clients = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    clients.forEach(client => {
      client.postMessage({
        type: 'AZKARI_UPDATED'
      });
    });
  })());
});

self.addEventListener('message', event => {
  if (
    event.data &&
    event.data.type === 'SKIP_WAITING'
  ) {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // تحديث صفحات HTML من الإنترنت أولاً
  if (
    request.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname === '/'
  ) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request, {
          cache: 'no-store'
        });

        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE_NAME);

          await cache.put(
            './index.html',
            fresh.clone()
          );
        }

        return fresh;

      } catch (_) {
        return (
          await caches.match(request) ||
          await caches.match('./index.html')
        );
      }
    })());

    return;
  }

  // الصور والملفات الأخرى
  event.respondWith((async () => {
    const cached = await caches.match(request);

    if (cached) return cached;

    try {
      const fresh = await fetch(request);

      if (fresh && fresh.ok) {
        const cache = await caches.open(CACHE_NAME);

        cache.put(request, fresh.clone());
      }

      return fresh;

    } catch (_) {
      return new Response('', {
        status: 503,
        statusText: 'Offline'
      });
    }
  })());
});
