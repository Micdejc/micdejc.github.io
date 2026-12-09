/* =====================================================================
   ENTIRE WEBSITE OFFLINE (service worker, root scope)
   ---------------------------------------------------------------------
   Registered ONLY when a visitor chooses "Entire website" in the
   Offline apps window (js/offline.js). Visitors who don't are not
   affected. The single-module apps in apps/ have their own workers.

   - When switched on, the files in PRECACHE are saved.
   - Online: every file comes from the live website (saved copy refreshed).
   - Offline: saved copies are used. Files not listed (news and blog
     images, for example) are saved the first time they are viewed.

   After a large update, raise CACHE_VERSION (v1 -> v2).
   ===================================================================== */

const CACHE_VERSION = "v1";
const CACHE_NAME = `micdejc-site-${CACHE_VERSION}`;
const READY = new URL("__website-offline-ready", self.registration.scope).href;

const PRECACHE = [
    "./",
    "index.html",
    "cyberquizzy.html",
    "manifest.json",
    "components/calendar.html",
    "components/cookie.html",
    "components/cyberquiz.html",
    "components/footer.html",
    "components/game.html",
    "components/hero.html",
    "components/nav.html",
    "sections/about.html",
    "sections/achievements.html",
    "sections/blog.html",
    "sections/contact.html",
    "sections/experience.html",
    "sections/features.html",
    "sections/flagship.html",
    "sections/mentorship.html",
    "sections/news.html",
    "sections/profiles.html",
    "sections/projects.html",
    "sections/publications.html",
    "sections/research-statement.html",
    "sections/research.html",
    "sections/service.html",
    "sections/testimonials.html",
    "content/features/ai-and-partners.html",
    "content/features/heads-talk.html",
    "content/features/teachsomebody.html",
    "content/features/thinkers360.html",
    "content/features/transformer.html",
    "content/features/uk-cyber-security-council.html",
    "content/flagship/flagship-grammatical-mirage.html",
    "content/flagship/flagship-refusalguard.html",
    "content/mentorship/anas-ashfaq.html",
    "content/mentorship/chris-mayo.html",
    "content/mentorship/donovan-isom.html",
    "content/mentorship/mohammed-almasabi.html",
    "content/mentorship/yusuf-adebayo.html",
    "content/news/13th-isncc-conference-2026.html",
    "content/news/4th-cardiff-nlp-workshop.html",
    "content/news/ai-900.html",
    "content/news/aires2027-pcm.html",
    "content/news/bashfam-series.html",
    "content/news/biotonezki-board-member.html",
    "content/news/cambridge-press-reviewer.html",
    "content/news/cyber-drama-series.html",
    "content/news/cyberquizzy.html",
    "content/news/head-talks-analyst.html",
    "content/news/ieee-csr-2026.html",
    "content/news/ms-900.html",
    "content/news/msc-uwe-graduation.html",
    "content/news/refusalguard-m.html",
    "content/news/sc-900.html",
    "content/news/startupbootcamp-mentor.html",
    "content/news/thinkers360-thought-leaders.html",
    "content/news/uea-teaching-assistant.html",
    "content/news/uk-afhea.html",
    "content/news/uk-ascp.html",
    "content/news/ukci-2025.html",
    "content/news/ukcsc-assessor.html",
    "content/news/uwe-associate-lecturer.html",
    "content/news/uwe-engineering-showcase.html",
    "content/publications/cutcaptcha.html",
    "content/publications/grammatical-mirage.html",
    "content/publications/human-machine-agreement.html",
    "content/publications/refusalguard-m.html",
    "content/testimonials/amy.html",
    "content/testimonials/douglas.html",
    "content/testimonials/phil.html",
    "content/testimonials/t-scott.html",
    "content/testimonials/thilini.html",
    "content/features/index.js",
    "content/flagship/index.js",
    "content/mentorship/index.js",
    "content/news/index.js",
    "content/publications/index.js",
    "content/testimonials/index.js",
    "css/blog.css",
    "css/calendar.css",
    "css/cookie.css",
    "css/cyberquiz-arena.css",
    "css/cyberquiz.css",
    "css/features-modal.css",
    "css/game.css",
    "css/modern.css",
    "css/offline.css",
    "css/overlays-modern.css",
    "css/search-modern.css",
    "css/search.css",
    "css/style.css",
    "css/terminal-modern.css",
    "css/terminal.css",
    "css/testimonials.css",
    "js/blog-posts.js",
    "js/blog.js",
    "js/calendar.js",
    "js/cyberquiz-fx.js",
    "js/cyberquiz.js",
    "js/daily-tips.js",
    "js/feature-contributions.js",
    "js/features.js",
    "js/game.js",
    "js/main.js",
    "js/modern.js",
    "js/offline.js",
    "js/overlays-fx.js",
    "js/questions.js",
    "js/search.js",
    "js/utility-dropdowns.js",
    "blog/posts/bashfam-series-blog.html",
    "blog/posts/my-brief-introductory-story.html",
    "blog/posts/my-cyberquiz-blog.html",
    "blog/posts/my-new-cybersecurity-article.html",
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
    "assets/cyberquiz/flags/sa.svg",
    "assets/features/ai-and-partners.png",
    "assets/features/heads-talk.png",
    "assets/features/teachsomebody.png",
    "assets/features/thinkers360.png",
    "assets/features/transformer.png",
    "assets/features/uk-cyber-security-council.png",
    "assets/testimonials/female-icon.png",
    "assets/testimonials/male-icon.png",
    "assets/icons/apple-touch-icon.png",
    "assets/icons/icon-192.png",
    "assets/icons/icon-512.png",
    "assets/icons/icon-maskable-512.png",
    "assets/favicon.png",
    "assets/cyberquizzy-icon.png",
    "assets/profile.png"
];

// Outside files the site uses: Google Fonts and the calendar's holiday libraries.
const OUTSIDE_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

self.addEventListener("install", (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        let missing = 0;
        await Promise.all(PRECACHE.map(async (path) => {
            try {
                const response = await fetch(path, { cache: "reload" });
                if (response.ok) await cache.put(path, response);
                else missing++;
            } catch (error) {
                missing++;
            }
        }));
        if (!missing) await cache.put(READY, new Response("ok"));
        await self.skipWaiting();
    })());
});

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names
            // older versions of this cache, and the retired "choose what to save" data
            .filter(n => (n.startsWith("micdejc-site-") && n !== CACHE_NAME) || n.startsWith("micdejc-offline-"))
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
                const home = await fromCache(new Request(new URL("index.html", self.registration.scope).href));
                if (home) return home;
            }
            return Response.error();
        }
    })());
});
