const CACHE_NAME = "zhuzhu-shell-v10";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./brand.css",
  "./amap-config.js",
  "./ai-config.js",
  "./app.js",
  "./knowledge-meta.json",
  "./programs-knowledge.json",
  "./campus-spaces-knowledge.json",
  "./sources.html",
  "./assistant.webmanifest",
  "./favicon-32.png",
  "./apple-touch-icon.png",
  "./zcst-crest-white.png",
  "./zcst-logo-white.png"
];

const APP_SHELL_PATHS = new Set(
  APP_SHELL.map((path) => new URL(path, self.location.href).pathname)
);

function cacheKeyFor(requestUrl) {
  return `${requestUrl.origin}${requestUrl.pathname}`;
}

function isHtmlRequest(request, requestUrl) {
  return request.mode === "navigate"
    || requestUrl.pathname.endsWith("/")
    || requestUrl.pathname.endsWith(".html");
}

function isCacheable(response) {
  return response && response.status === 200 && response.type === "basic";
}

function fetchAndUpdate(request, cacheKey) {
  return fetch(request).then((response) => {
    if (isCacheable(response)) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
    }
    return response;
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(
        APP_SHELL.map((path) => {
          const url = new URL(path, self.location.href);
          return fetch(new Request(url, { cache: "reload" })).then((response) => {
            if (isCacheable(response)) {
              return cache.put(cacheKeyFor(url), response);
            }
            return undefined;
          });
        })
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;
  if (!APP_SHELL_PATHS.has(requestUrl.pathname)) return;

  const key = cacheKeyFor(requestUrl);

  // HTML navigations stay network-first so new deployments appear immediately.
  if (isHtmlRequest(event.request, requestUrl)) {
    event.respondWith(
      fetchAndUpdate(event.request, key).catch(() =>
        caches.match(key).then((cached) =>
          cached || caches.match(new URL("./index.html", self.location.href).href)
            || new Response("", { status: 503, statusText: "Offline" })
        )
      )
    );
    return;
  }

  // Static assets use stale-while-revalidate for fast repeat loads and offline resilience.
  event.respondWith(
    caches.match(key).then((cached) => {
      const network = fetchAndUpdate(event.request, key).catch(() => cached);
      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      return network.then((response) =>
        response || new Response("", { status: 503, statusText: "Offline" })
      );
    })
  );
});
