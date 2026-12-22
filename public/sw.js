const CACHE = "protocol-v2";
const OFFLINE_FALLBACK = "/Protocol/";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll([
      "/Protocol/",
      "/Protocol/manifest.json",
      "/Protocol/icon.svg",
    ])).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(event.request);
      const network = fetch(event.request)
        .then((res) => {
          if (res.ok && url.pathname.startsWith("/Protocol/")) {
            cache.put(event.request, res.clone());
          }
          return res;
        })
        .catch(() => cached || cache.match(OFFLINE_FALLBACK));
      return cached || network;
    })
  );
});
