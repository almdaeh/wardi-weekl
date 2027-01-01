const CACHE_NAME = 'azkari-cache-2027-01-01-03';

const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './poster.png'
];

// تثبيت النسخة الجديدة
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    await Promise.allSettled(
      APP_FILES.map(file => cache.add(file))
    );

    await self.skipWaiting();
  })());
});

// تفعيل النسخة الجديدة وحذف التخزين القديم
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key =>
          key.startsWith('azkari-cache-') &&
          key !== CACHE_NAME
        )
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

// معالجة الطلبات
self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // تحديث الصفحة الرئيسية من الإنترنت أولاً
  if (
    request.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/')
  ) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request, {
          cache: 'no-store'
        });

        if (response.ok) {
          await cache.put(request, response.clone());
        }

        return response;

      } catch (error) {
        return (
          await cache.match(request) ||
          await cache.match('./index.html') ||
          Response.error()
        );
      }
    })());

    return;
  }

  // الملفات الأخرى
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);

    const update = fetch(request)
      .then(response => {
        if (response.ok) {
          cache.put(request, response.clone());
        }
        return response;
      })
      .catch(() => null);

    if (cached) {
      event.waitUntil(update);
      return cached;
    }

    return (await update) || Response.error();
  })());
});
