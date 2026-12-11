const CACHE_NAME = "e-raport-stk-v2";
const APP_ROOT = self.registration.scope;
const APP_SHELL = [
  "",
  "manifest.webmanifest",
  "logo-app.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
].map((path) => new URL(path, APP_ROOT).href);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("e-raport-stk-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      ),
      self.clients.claim(),
    ])
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (!response.ok) return response;
          return caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(APP_ROOT, response.clone()).then(() => response));
        })
        .catch(() => caches.match(APP_ROOT))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cachedResponse) =>
        cachedResponse ||
        fetch(request).then((response) => {
          if (!response.ok) return response;
          return caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, response.clone()).then(() => response));
        })
    )
  );
});
