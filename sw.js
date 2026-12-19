const CACHE_NAME = 'henkaten-pwa-v2';

// Aset inti + media lokal yang disimpan permanen untuk mode offline
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './etika-berjalan.mp4',
  './shindan.mp4',
  './henkaten.mp4',
  './shindan-report.mp4',
  './Slide1.PNG',
  './Slide2.PNG',
  './Slide3.PNG',
  './Slide4.PNG'
];

// Install: simpan semua aset ke Cache Storage
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        ASSETS_TO_CACHE.map((url) => cache.add(url))
      );
    }).then(() => self.skipWaiting())
  );
});

// Activate: hapus cache versi lama
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch (HYBRID):
// - HTML & Navigasi -> Network-First (ambil update terbaru saat online, fallback cache saat offline)
// - Media (.mp4, .png, .jpg, ikon) -> Cache-First (cepat & aman 100% offline)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = event.request.url;
  const isHtml = event.request.mode === 'navigate' || url.endsWith('.html') || url.endsWith('/');
  const isMedia = /\.(mp4|webm|png|jpe?g|webp|gif|svg|ico)(\?.*)?$/i.test(url);

  if (isHtml) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  if (isMedia) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // Request lain: Network-First dengan fallback cache
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
