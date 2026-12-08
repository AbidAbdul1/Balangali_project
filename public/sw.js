/**
 * AI-TravelMate Offline Service Worker
 *
 * Caching strategies:
 * 1. App Shell & Static Assets (Stale-While-Revalidate / Network-First for HTML)
 * 2. Map Tiles (OpenStreetMap / Carto / OpenTopoMap) -> Cache-First with bounded LRU eviction
 * 3. Saved Itineraries & Reference Data (/api/saved-trips, /api/destinations, /api/regions, /api/currency/rates)
 *    -> Network-First with Offline Cache Fallback
 * 4. Live Auth & Live Ludo Group Rooms (/api/auth/*, /api/trips/*) -> Network-Only (never stale)
 */

const SHELL_CACHE = 'ai-travelmate-shell-v2';
const TILE_CACHE = 'ai-travelmate-tiles-v2';
const DATA_CACHE = 'ai-travelmate-data-v2';
const ACTIVE_CACHES = [SHELL_CACHE, TILE_CACHE, DATA_CACHE];

const MAX_TILE_ENTRIES = 250;
const STATIC_SHELL_ASSETS = ['/', '/index.html', '/manifest.json'];

const MAP_TILE_HOSTS = [
  'tile.openstreetmap.org',
  'a.tile.openstreetmap.org',
  'b.tile.openstreetmap.org',
  'c.tile.openstreetmap.org',
  'basemaps.cartocdn.com',
  'tile.opentopomap.org',
];

function isMapTileRequest(url) {
  return MAP_TILE_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
}

function isCacheableItineraryApi(url) {
  return (
    url.pathname.startsWith('/api/saved-trips') ||
    url.pathname.startsWith('/api/destinations') ||
    url.pathname.startsWith('/api/regions') ||
    url.pathname === '/api/currency/rates'
  );
}

function isLiveNetworkOnlyApi(url) {
  return (
    url.pathname.startsWith('/api/auth') ||
    url.pathname.startsWith('/api/trips/') ||
    url.pathname.startsWith('/api/assistant') ||
    url.pathname.startsWith('/api/geocode')
  );
}

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxEntries) {
      const excess = keys.length - maxEntries;
      await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
    }
  } catch {
    // Ignore cache quota cleanup errors
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(STATIC_SHELL_ASSETS))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !ACTIVE_CACHES.includes(k)).map((k) => caches.delete(k)))
      )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'CLEAR_TILE_CACHE') {
    event.waitUntil(caches.delete(TILE_CACHE));
  } else if (data.type === 'CLEAR_USER_DATA_CACHE') {
    event.waitUntil(caches.delete(DATA_CACHE));
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept live auth or real-time Ludo room APIs
  if (isLiveNetworkOnlyApi(url)) {
    return;
  }

  // 1. Map Tiles -> Cache-First for instant offline/online panning
  if (isMapTileRequest(url)) {
    event.respondWith(
      caches.open(TILE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const networkResp = await fetch(request);
          if (networkResp && (networkResp.ok || networkResp.type === 'opaque')) {
            cache.put(request, networkResp.clone()).then(() => trimCache(TILE_CACHE, MAX_TILE_ENTRIES));
          }
          return networkResp;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // 2. Saved Itineraries & Reference API -> Network-First with Offline Fallback
  if (isCacheableItineraryApi(url)) {
    event.respondWith(
      fetch(request)
        .then((resp) => {
          if (resp.ok) {
            const clone = resp.clone();
            caches.open(DATA_CACHE).then((cache) => cache.put(request, clone));
          }
          return resp;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response(
            JSON.stringify({ success: false, offline: true, trips: [], message: 'Offline mode' }),
            { status: 503, headers: { 'Content-Type': 'application/json', 'X-Offline-Cache': 'miss' } }
          );
        })
    );
    return;
  }

  // 3. Static JS/CSS/Image Assets -> Stale-While-Revalidate
  if (url.origin === self.location.origin && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/images/'))) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((resp) => {
            if (resp.ok) cache.put(request, resp.clone());
            return resp;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  // 4. App Navigation (HTML) -> Network-First with offline shell fallback
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((resp) => {
          if (resp.ok) {
            const clone = resp.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put('/index.html', clone));
          }
          return resp;
        })
        .catch(async () => (await caches.match('/index.html')) || (await caches.match('/')))
    );
  }
});
