/* =====================================================================
   OFFLINE APPS — service worker (apps/app-sw.js)
   ---------------------------------------------------------------------
   Registered by each app page with ?app=cyberquizzy | dln | calendar and
   the scope of that app's folder (apps/<app>/). It saves ONLY the files
   that app needs, so the rest of the website is never stored on the
   device and cannot be browsed offline. Website pages are outside its
   scope and are not affected.

   Online: every file comes from the live website (saved copy refreshed).
   Offline: saved copies are used.

   After changing a module's files, raise CACHE_VERSION (v1 -> v2) so
   installed apps download a fresh copy.
   ===================================================================== */

const CACHE_VERSION = "v1";
const APP = new URL(self.location.href).searchParams.get("app") || "";
const CACHE_NAME = `micdejc-app-${APP}-${CACHE_VERSION}`;

// Paths from the website root. Files not listed are saved when first used.
const FILES = {
    cyberquizzy: [
        "apps/cyberquizzy/index.html",
        "apps/cyberquizzy/manifest.json",
        "apps/cyberquizzy/icons/apple-touch-icon.png",
        "apps/cyberquizzy/icons/icon-192.png",
        "apps/cyberquizzy/icons/icon-512.png",
        "apps/cyberquizzy/icons/icon-maskable-512.png",
        "css/style.css",
        "css/modern.css",
        "css/overlays-modern.css",
        "js/overlays-fx.js",
        "apps/app.js",
        "apps/app.css",
        "components/cyberquiz.html",
        "css/cyberquiz.css",
        "css/cyberquiz-arena.css",
        "js/questions.js",
        "js/cyberquiz.js",
        "js/daily-tips.js",
        "js/cyberquiz-fx.js",
        "assets/cyberquizzy-icon.png",
        "assets/cyberquiz/characters/cloud-security-2.webp",
        "assets/cyberquiz/characters/cloud-security.webp",
        "assets/cyberquiz/characters/digital-forensics.webp",
        "assets/cyberquiz/characters/generalist-2.webp",
        "assets/cyberquiz/characters/generalist.webp",
        "assets/cyberquiz/characters/grc.webp",
        "assets/cyberquiz/characters/pentest.webp",
        "assets/cyberquiz/characters/security-engineering-2.webp",
        "assets/cyberquiz/characters/security-engineering.webp",
        "assets/cyberquiz/characters/soc.webp",
        "assets/cyberquiz/flags/bg.svg",
        "assets/cyberquiz/flags/ch.svg",
        "assets/cyberquiz/flags/cm.svg",
        "assets/cyberquiz/flags/cn.svg",
        "assets/cyberquiz/flags/de.svg",
        "assets/cyberquiz/flags/fr.svg",
        "assets/cyberquiz/flags/hk.svg",
        "assets/cyberquiz/flags/in.svg",
        "assets/cyberquiz/flags/ng.svg",
        "assets/cyberquiz/flags/sa.svg"
    ],
    dln: [
        "apps/dln/index.html",
        "apps/dln/manifest.json",
        "apps/dln/icons/apple-touch-icon.png",
        "apps/dln/icons/icon-192.png",
        "apps/dln/icons/icon-512.png",
        "apps/dln/icons/icon-maskable-512.png",
        "css/style.css",
        "css/modern.css",
        "css/overlays-modern.css",
        "js/overlays-fx.js",
        "apps/app.js",
        "apps/app.css",
        "components/game.html",
        "css/game.css",
        "js/game.js"
    ],
    calendar: [
        "apps/calendar/index.html",
        "apps/calendar/manifest.json",
        "apps/calendar/icons/apple-touch-icon.png",
        "apps/calendar/icons/icon-192.png",
        "apps/calendar/icons/icon-512.png",
        "apps/calendar/icons/icon-maskable-512.png",
        "css/style.css",
        "css/modern.css",
        "css/overlays-modern.css",
        "js/overlays-fx.js",
        "apps/app.js",
        "apps/app.css",
        "components/calendar.html",
        "css/calendar.css",
        "js/calendar.js"
    ]
};

// Outside files the apps use: Google Fonts, and the calendar's holiday
// libraries on cdn.jsdelivr.net (saved the first time the calendar opens online).
const OUTSIDE_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

// The calendar's holiday libraries (versions as in CALENDAR_CONFIG, js/calendar.js),
// saved with everything they import. Update the versions here if you change them there.
const LIBRARIES = {
    calendar: [
        "https://cdn.jsdelivr.net/npm/islamic-date/+esm",
        "https://cdn.jsdelivr.net/npm/@hebcal/core@6.9.2/+esm",
        "https://cdn.jsdelivr.net/npm/@aryanjsx/indian-festivals@1.0.1/+esm"
    ]
};

// Saves a library and the /npm/… files it imports (a few levels deep).
async function saveLibrary(cache, url, seen, depth = 0) {
    if (seen.has(url) || depth > 3) return;
    seen.add(url);
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) throw new Error(url);
    await cache.put(url, response.clone());
    const code = await response.text();
    const deps = [...code.matchAll(/["'](\/npm\/[^"']+)["']/g)].map(m => "https://cdn.jsdelivr.net" + m[1]);
    await Promise.all(deps.map(dep => saveLibrary(cache, dep, seen, depth + 1).catch(() => {})));
}

const ROOT = new URL("../", self.location.href);               // website root
const SCOPE = self.registration.scope;                          // apps/<app>/
const READY = new URL("__offline-ready", SCOPE).href;           // "all saved" marker

self.addEventListener("install", (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        const list = FILES[APP] || [];
        let missing = 0;

        await Promise.all(list.map(async (path) => {
            const url = new URL(path, ROOT).href;
            try {
                const response = await fetch(url, { cache: "reload" });
                if (response.ok) await cache.put(url, response);
                else missing++;
            } catch (error) {
                missing++;
            }
        }));

        const seen = new Set();
        await Promise.all((LIBRARIES[APP] || []).map(url =>
            saveLibrary(cache, url, seen).catch(() => { missing++; })));

        if (!missing) await cache.put(READY, new Response("ok"));
        await self.skipWaiting();
    })());
});

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names
            .filter(n => n.startsWith(`micdejc-app-${APP}-`) && n !== CACHE_NAME)
            .map(n => caches.delete(n)));
        await self.clients.claim();
    })());
});

async function fromCache(request) {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(request)) || (await cache.match(request, { ignoreSearch: true }));
}

self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    const sameOrigin = url.origin === self.location.origin;
    if (!sameOrigin && !OUTSIDE_HOSTS.includes(url.hostname)) return;
    if (url.href === READY) return;

    event.respondWith((async () => {
        try {
            const response = await fetch(request);
            if (response.ok || response.type === "opaque") {
                const cache = await caches.open(CACHE_NAME);
                cache.put(request, response.clone());
            }
            return response;
        } catch (error) {
            const cached = await fromCache(request);
            if (cached) return cached;
            if (request.mode === "navigate") {
                const home = await fromCache(new Request(new URL("index.html", SCOPE).href));
                if (home) return home;
            }
            return Response.error();
        }
    })());
});
