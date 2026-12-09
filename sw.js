/* =====================================================================
   OFFLINE SUPPORT (service worker)
   ---------------------------------------------------------------------
   Saves the website on the visitor's device so it, and its games, work
   without a connection, and lets phones install it as an app.

   - On the first visit, the files listed in PRECACHE are saved.
   - Pages: the latest version is fetched when online; the saved copy is
     used offline.
   - Other files (CSS, JS, images, components, fonts): the saved copy is
     shown straight away and quietly refreshed in the background, so
     updates appear on the next visit. Anything not listed below (news
     and blog images, for example) is saved the first time it is viewed.

   When you change many files at once, raise CACHE_VERSION (v1 -> v2) to
   make every device download a fresh copy.
   ===================================================================== */

const CACHE_VERSION = "v1";
const CACHE_NAME = `micdejc-site-${CACHE_VERSION}`;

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

// Google Fonts are saved too, so the site keeps its fonts offline.
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        // One file at a time, so a single missing file does not stop the rest.
        await Promise.all(PRECACHE.map(async (url) => {
            try {
                const response = await fetch(url, { cache: "reload" });
                if (response.ok) await cache.put(url, response);
            } catch (error) {
                /* skipped: it will be saved when first used */
            }
        }));
        await self.skipWaiting();
    })());
});

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names
            .filter(name => name.startsWith("micdejc-site-") && name !== CACHE_NAME)
            .map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

// Saved copy for a request; files with ?v= numbers also match their saved copy without it.
async function fromCache(cache, request) {
    return (await cache.match(request)) || (await cache.match(request, { ignoreSearch: true }));
}

self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    const sameOrigin = url.origin === self.location.origin;
    const isFont = FONT_HOSTS.includes(url.hostname);

    if (!sameOrigin && !isFont) return;   // analytics, social links etc.: normal network

    // Pages: network first (latest version), saved copy when offline.
    if (request.mode === "navigate") {
        event.respondWith((async () => {
            const cache = await caches.open(CACHE_NAME);
            try {
                const response = await fetch(request);
                if (response.ok) cache.put(request, response.clone());
                return response;
            } catch (error) {
                return (await fromCache(cache, request)) ||
                       (await cache.match("index.html")) ||
                       Response.error();
            }
        })());
        return;
    }

    // Everything else: saved copy at once, refreshed in the background.
    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await fromCache(cache, request);

        const refresh = fetch(request)
            .then(response => {
                if (response.ok || response.type === "opaque") cache.put(request, response.clone());
                return response;
            })
            .catch(() => null);

        if (cached) {
            event.waitUntil(refresh);
            return cached;
        }

        return (await refresh) || Response.error();
    })());
});
