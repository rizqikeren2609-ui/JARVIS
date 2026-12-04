/* =========================================
   JARVIS V2.0
   PWA SERVICE WORKER
   ========================================= */

const CACHE_NAME = "jarvis-v2.0.0";

const BASE = "/JARVIS/";

const CORE_FILES = [
    BASE,
    BASE + "index.html",
    BASE + "style.css",
    BASE + "script.js",
    BASE + "voice-settings.js",
    BASE + "voice-settings.css",
    BASE + "manifest.json",
    BASE + "icon-192.png",
    BASE + "icon-512.png"
];

/* INSTALL SYSTEM */

self.addEventListener("install", event => {

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(CORE_FILES))
            .then(() => self.skipWaiting())
    );

});

/* ACTIVATE SYSTEM */

self.addEventListener("activate", event => {

    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("jarvis-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );

});

/* NETWORK AND OFFLINE SYSTEM */

self.addEventListener("fetch", event => {

    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== "GET") return;

    if (url.origin !== self.location.origin) return;

    if (!url.pathname.startsWith(BASE)) return;

    if (request.headers.has("range")) return;

    event.respondWith(

        fetch(request)
            .then(response => {

                if (response.ok && response.status === 200) {

                    const copy = response.clone();

                    event.waitUntil(
                        caches.open(CACHE_NAME)
                            .then(cache =>
                                cache.put(request, copy)
                            )
                            .catch(() => {})
                    );

                }

                return response;

            })
            .catch(async () => {

                const cached = await caches.match(
                    request,
                    { ignoreSearch: true }
                );

                if (cached) return cached;

                if (request.mode === "navigate") {

                    const offlinePage = await caches.match(
                        BASE + "index.html"
                    );

                    if (offlinePage) return offlinePage;

                }

                return new Response(
                    "JARVIS OFFLINE",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain"
                        }
                    }
                );

            })

    );

});

/* =========================================
   END JARVIS SERVICE WORKER
   ========================================= */
