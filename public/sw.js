const VERSION = 'shideng-inn-v1';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './art/icon-192.png',
  './art/icon-512.png',
  './art/icon-maskable-512.png',
  './art/festival-courtyard.png',
  './art/festival-hall.png',
  './art/hostess-qipao.png',
  './music/lamp-theme.wav',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key !== VERSION).map(key => caches.delete(key))
  )));
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    const copy = response.clone();
    void caches.open(VERSION).then(cache => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match('./index.html'))));
});
