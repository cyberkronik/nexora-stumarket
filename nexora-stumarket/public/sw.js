// Nexora Market — minimal service worker
// Its presence is required for Android Chrome to offer "Install app".
// We don't cache anything yet — network-first by default.

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // No-op fetch handler — the presence of this listener is what
  // qualifies the site as installable. Requests pass through to the network.
});