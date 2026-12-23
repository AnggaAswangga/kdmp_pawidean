const STATIC_CACHE = 'kdmp-pawidean-static-v2.1';
const DATA_CACHE = 'kdmp-pawidean-data-v2.1';
const OFFLINE_URL = '/offline.html';

// Precache only critical shell & core images (lazy chunks & PDFs are loaded on-demand)
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/js/store-supabase.js',
  '/js/components-ui.js',
  '/js/app-core.js',
  '/Logo_Koperasi_Desa_Merah_Putih.ico',
  '/favicon.ico',
  '/Logo_Koperasi_Desa_Merah_Putih-sm.webp',
  '/Logo_Koperasi_Desa_Merah_Putih.webp',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/icon-maskable-512x512.png',
  '/assets/hero-mobile.webp',
  '/assets/hero.webp',
  '/assets/bibit.webp',
  '/assets/buah.webp',
  '/assets/olahan.webp',
  '/assets/sembako.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== DATA_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

function isSensitiveRequest(url, request) {
  if (request.headers.get('Authorization')) return true;
  return (
    url.pathname.startsWith('/api/sync/') ||
    url.pathname.startsWith('/api/public/transaction') ||
    url.pathname.includes('/auth/v1/') ||
    url.pathname.includes('/rest/v1/members') ||
    url.pathname.includes('/rest/v1/users') ||
    url.pathname.includes('/rest/v1/orders') ||
    url.pathname.includes('/rest/v1/payments')
  );
}

function isDataRequest(url) {
  return (
    url.pathname.startsWith('/api/') ||
    url.pathname.includes('/rest/v1/') ||
    url.hostname.includes('supabase.co')
  );
}

function isJsModule(url) {
  return url.origin === self.location.origin && url.pathname.startsWith('/js/') && url.pathname.endsWith('.js');
}

function isStaticMedia(url) {
  return /\.(?:css|webp|png|jpg|jpeg|svg|ico|woff2?|webmanifest)$/i.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Never cache authenticated or PII endpoints (members, users, auth tokens)
  if (isSensitiveRequest(url, event.request)) {
    return;
  }

  // Network-First with cache fallback for public Supabase read endpoints
  if (isDataRequest(url)) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(DATA_CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Network-First for code-split ES modules so updates deploy cleanly while supporting offline fallback
  if (isJsModule(url)) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-First for immutable static assets (CSS, icons, fonts, WebP images)
  if (isStaticMedia(url)) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // Navigation requests: Network-First with /offline.html fallback
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() =>
        caches.match(event.request).then((cached) => cached || caches.match(OFFLINE_URL))
      )
    );
  }
});
