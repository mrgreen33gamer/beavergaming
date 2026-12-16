// Helicopter service worker.
// An earlier worker built /music/* responses itself. Safari, Firefox, and
// some Chrome builds reject those media bodies, so playback went silent.
// This worker only takes over from that one and deletes its caches.
// It has no fetch listener: a listener that never calls respondWith still
// puts <audio> on the service-worker path and breaks Range playback.
// Vercel serves the mp3s, including Range, from the network.
//
// skipWaiting + clients.claim() moves an already-controlled tab onto this
// worker. Activate drops every heli-music-* cache the old worker left behind.

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("heli-music-"))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});
