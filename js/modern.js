/* =====================================================================
   MODERN DESIGN — INTERACTIONS
   ---------------------------------------------------------------------
   Pairs with css/modern.css:
   - scroll progress bar + "is-scrolled" state for the floating nav
   - scroll reveal for cards and headings (works with sections that are
     loaded asynchronously by main.js, via a MutationObserver)
   - mouse spotlight on cards (sets --mx / --my)
   - subtle 3D tilt on the hero profile card
   Everything is skipped gracefully if the browser lacks support or the
   visitor prefers reduced motion.
   ===================================================================== */

(function () {

    "use strict";

    // The classic design (Theme menu → Classic design) uses only the original files.
    if (document.documentElement.classList.contains("design-classic")) return;

    const reduceMotion =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const finePointer =
        window.matchMedia("(hover: hover) and (pointer: fine)").matches;


    /* ---------------------------------------------------------
       SCROLL PROGRESS + NAV STATE
    --------------------------------------------------------- */

    const progress = document.createElement("div");
    progress.className = "scroll-progress";
    progress.setAttribute("aria-hidden", "true");

    function mountProgress() {
        if (!progress.isConnected) {
            document.body.appendChild(progress);
        }
    }

    let ticking = false;

    function updateScroll() {
        const max =
            document.documentElement.scrollHeight - window.innerHeight;

        const ratio = max > 0 ? Math.min(window.scrollY / max, 1) : 0;

        progress.style.setProperty("--progress", ratio.toFixed(4));

        document.body.classList.toggle("is-scrolled", window.scrollY > 24);

        ticking = false;
    }

    window.addEventListener("scroll", () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(updateScroll);
        }
    }, { passive: true });

    window.addEventListener("resize", updateScroll, { passive: true });


    /* ---------------------------------------------------------
       SCROLL REVEAL
    --------------------------------------------------------- */

    const REVEAL_SELECTOR = [
        ".section-header",
        ".research-statement",
        ".about-text",
        ".stat",
        ".research-card",
        ".flagship",
        ".publication",
        ".news-featured",
        ".news-list .news-card",
        ".project",
        ".profile-link",
        ".timeline-item",
        ".award",
        ".service",
        ".feature-card",
        ".blog-card",
        ".testimonials-list",
        ".contact-box"
    ].join(",");

    const canReveal =
        !reduceMotion && "IntersectionObserver" in window;

    let revealObserver = null;

    if (canReveal) {

        document.documentElement.classList.add("reveal-ready");

        revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    revealObserver.unobserve(entry.target);
                }
            });
        }, {
            rootMargin: "0px 0px -8% 0px",
            threshold: 0.08
        });
    }

    function prepareReveal(root) {

        if (!revealObserver || !root.querySelectorAll) return;

        const candidates = [];

        if (root.matches && root.matches(REVEAL_SELECTOR)) {
            candidates.push(root);
        }

        root.querySelectorAll(REVEAL_SELECTOR).forEach(el => candidates.push(el));

        candidates.forEach(el => {

            if (el.classList.contains("reveal")) return;

            // Never hide things inside the hero, nav or overlays.
            if (el.closest("#home, nav, #calendarContainer, #gameContainer, #cyberquizContainer, #cookieContainer")) {
                return;
            }

            // Stagger siblings of the same kind (max 5 steps).
            const parent = el.parentElement;
            let index = 0;

            if (parent) {
                const siblings = Array.from(parent.children)
                    .filter(child => child.matches(REVEAL_SELECTOR));
                index = Math.min(siblings.indexOf(el), 5);
            }

            el.style.setProperty("--reveal-delay", `${Math.max(index, 0) * 80}ms`);
            el.classList.add("reveal");
            revealObserver.observe(el);
        });
    }


    /* ---------------------------------------------------------
       CARD SPOTLIGHT (mouse-follow glow)
    --------------------------------------------------------- */

    const SPOTLIGHT_SELECTOR = [
        ".stat",
        ".research-card",
        ".flagship",
        ".project",
        ".profile-link",
        ".award",
        ".service",
        ".feature-card",
        ".blog-card",
        ".publication",
        ".testimonial",
        ".news-featured .news-card",
        ".contact-box"
    ].join(",");

    if (finePointer && !reduceMotion) {

        // Update at most once per frame to keep pointer movement cheap.
        let pending = null;
        let frame = 0;

        document.addEventListener("pointermove", (event) => {
            pending = event;
            if (frame) return;

            frame = requestAnimationFrame(() => {
                frame = 0;
                const e = pending;
                const card = e.target.closest
                    ? e.target.closest(SPOTLIGHT_SELECTOR)
                    : null;

                if (!card) return;

                const rect = card.getBoundingClientRect();

                card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
                card.style.setProperty("--my", `${e.clientY - rect.top}px`);
            });
        }, { passive: true });
    }


    /* ---------------------------------------------------------
       HERO PROFILE CARD TILT
    --------------------------------------------------------- */

    function bindTilt(card) {

        if (!card || card.dataset.tiltBound || !finePointer || reduceMotion) return;

        card.dataset.tiltBound = "true";

        card.addEventListener("pointermove", (event) => {

            if (document.body.classList.contains("terminal-mode")) return;

            const rect = card.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width - 0.5;
            const y = (event.clientY - rect.top) / rect.height - 0.5;

            card.style.transform =
                `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateY(-4px)`;
        });

        card.addEventListener("pointerleave", () => {
            card.style.transform = "";
        });
    }


    /* ---------------------------------------------------------
       WATCH ASYNC-LOADED SECTIONS
    --------------------------------------------------------- */

    function scan(root) {
        prepareReveal(root);
        bindTilt(document.querySelector(".profile-card"));
    }

    function init() {

        mountProgress();
        updateScroll();
        scan(document.body);

        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === 1) scan(node);
                });
            }
            updateScroll();
        });

        observer.observe(document.body, { childList: true, subtree: true });

        // Safety net: never leave content hidden if something goes wrong.
        window.setTimeout(() => {
            document.querySelectorAll(".reveal:not(.is-visible)").forEach(el => {
                const rect = el.getBoundingClientRect();
                if (rect.top < window.innerHeight && rect.bottom > 0) {
                    el.classList.add("is-visible");
                }
            });
        }, 2500);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();
