// Kationic Lightweight Desktop PWA Service Worker
// Provides instant app-shell startup while STRICTLY NEVER caching sensitive Supabase API data

const CACHE_NAME = 'kationic-shell-v1';

const STATIC_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/leaf.svg',
  '/icon-192.png',
  '/icon-512.png'
];

// 1. Install & pre-cache minimal static shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_SHELL_ASSETS).catch((err) => {
        console.warn('[PWA SW] Pre-caching warning:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// 2. Activate & cleanup stale caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Fetch interceptor
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // STRICT RULE: NEVER intercept or cache database, auth, or Supabase queries!
  // Live multi-tenant database queries must ALWAYS fetch straight from the network
  const isSupabase = url.hostname.includes('supabase.co');
  const isApiOrAuth = url.pathname.includes('/rest/v1') || 
                      url.pathname.includes('/auth/v1') || 
                      url.pathname.includes('/realtime');
  const isNonGet = request.method !== 'GET';
  const isUnsupportedScheme = !url.protocol.startsWith('http');

  if (isSupabase || isApiOrAuth || isNonGet || isUnsupportedScheme) {
    return; // Pass through directly to network
  }

  // Handle HTML document navigation (Network-first with index.html fallback for SPA)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => {
        return caches.match('/index.html') || caches.match('/');
      })
    );
    return;
  }

  // Handle static assets: Vite bundles, images, icons, fonts
  const isStaticAsset = url.pathname.match(/\.(js|css|svg|png|jpg|jpeg|gif|woff2?|ttf|ico)$/) ||
                        url.hostname.includes('fonts.googleapis.com') ||
                        url.hostname.includes('fonts.gstatic.com');

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          // Fetch fresh copy in background to keep cache updated
          fetch(request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(request, networkResponse));
            }
          }).catch(() => {/* Ignore background fetch failure */});

          return cachedResponse;
        }

        return fetch(request).then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
            return networkResponse;
          }
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
          return networkResponse;
        });
      })
    );
  }
});
