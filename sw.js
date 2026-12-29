
const CACHE_NAME = 'azkari-v8-20261229';

const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './poster.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// تثبيت النسخة الجديدة
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(APP_FILES);
    })
  );

  self.skipWaiting();
});

// تفعيل النسخة الجديدة وحذف القديمة
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// تحميل الملفات وتحديث الصفحة
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // تحديث الصفحة الرئيسية دائماً من الإنترنت
  if (url.origin === self.location.origin &&
      (url.pathname.endsWith('/') ||
       url.pathname.endsWith('/index.html'))) {

    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache =>
              cache.put('./index.html', copy)
            );
          }
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );

    return;
  }

  // بقية الملفات: المخزن أولاً ثم الإنترنت
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request).then(response => {
        if (response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache =>
            cache.put(event.request, copy)
          );
        }
        return response;
      });
    })
  );
});
