const CACHE_NAME = "ji-xiaozhu-shell-v43";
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
  "./CONTENT-AUDIT.md",
  "./assistant.webmanifest",
  "./assistant-icon.png",
  "./favicon-32.png",
  "./apple-touch-icon.png",
  "./og-image.png",
  "./zcst-crest-white.png",
  "./zcst-logo-white.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map((path) => new Request(
        new URL(path, self.location.href),
        { cache: "reload" }
      ))))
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
  const appPaths = new Set(APP_SHELL.map((path) => new URL(path, self.location.href).pathname));
  if (!appPaths.has(requestUrl.pathname)) return;

  event.respondWith(
    fetch(new Request(event.request, { cache: "reload" }))
      .then((response) => {
        if (!response || response.status !== 200 || response.type !== "basic") {
          return response;
        }
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return event.request.mode === "navigate"
          ? caches.match("./index.html", { ignoreSearch: true })
          : new Response("", { status: 503, statusText: "Offline" });
      }))
  );
});
