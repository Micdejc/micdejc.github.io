/* =====================================================================
   OFFLINE APPS — choose an app to install
   ---------------------------------------------------------------------
   Opens from "Offline apps" in the Extras menu (or any element with
   data-offline-open). Visitors pick:
   - CyberQuizzy, DLN or the Holidays & Events calendar: each is a
     separate app (apps/<app>/) that saves only its own module;
   - or the entire website (sw.js), saved only if they choose it.

   Nothing is saved until a visitor chooses an option, so the normal
   website is not affected.
   ===================================================================== */

(function () {

    "use strict";

    const APPS = [
        {
            id: "cyberquizzy",
            name: "CyberQuizzy",
            desc: "The cybersecurity quiz game: missions, Daily Challenges and career ranks.",
            size: "about 4.5 MB"
        },
        {
            id: "dln",
            name: "DLN · Guess the Number",
            desc: "Find the hidden number in as few guesses as possible.",
            size: "about 0.3 MB"
        },
        {
            id: "calendar",
            name: "Holidays & Events",
            desc: "Holidays and events from around the world, including Islamic, Jewish and Indian dates.",
            size: "about 1 MB"
        }
    ];

    /* ---------- Entire website (sw.js, root scope) ---------- */

    const WEBSITE_KEY = "websiteOffline";    // "1" when the visitor saved the whole site
    const supported = "serviceWorker" in navigator && "caches" in window;
    const rootScope = new URL("./", location.href).href;
    let installPrompt = null;

    function websiteSaved() {
        try {
            // Visitors of the earlier "choose what to save" version had the whole site saved.
            const old = JSON.parse(localStorage.getItem("offlineModules") || "[]");
            if (Array.isArray(old) && old.length) {
                localStorage.setItem(WEBSITE_KEY, "1");
                localStorage.removeItem("offlineModules");
            }
            return localStorage.getItem(WEBSITE_KEY) === "1";
        } catch (e) { return false; }
    }

    // App links for installing the whole website, added only once it is saved.
    function addAppLinks() {
        if (document.head.querySelector("link[rel=manifest]")) return;
        const add = (tag, attrs) => {
            const node = document.createElement(tag);
            Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
            node.dataset.websiteOffline = "";
            document.head.appendChild(node);
        };
        add("link", { rel: "manifest", href: "manifest.json" });
        add("link", { rel: "apple-touch-icon", href: "assets/icons/apple-touch-icon.png" });
        add("meta", { name: "apple-mobile-web-app-capable", content: "yes" });
        add("meta", { name: "apple-mobile-web-app-title", content: "Michael T." });
    }

    async function waitForReady(onTick) {
        const marker = new URL("__website-offline-ready", rootScope).href;
        for (let i = 0; i < 240; i++) {
            if (await caches.match(marker)) return true;
            onTick && onTick(i);
            await new Promise(r => setTimeout(r, 1000));
        }
        return false;
    }

    async function saveWebsite(onTick) {
        localStorage.setItem(WEBSITE_KEY, "1");
        addAppLinks();
        await navigator.serviceWorker.register("sw.js");
        return waitForReady(onTick);
    }

    async function removeWebsite() {
        localStorage.removeItem(WEBSITE_KEY);
        document.head.querySelectorAll("[data-website-offline]").forEach(n => n.remove());
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.filter(r => r.scope === rootScope).map(r => r.unregister()));
        const names = await caches.keys();
        await Promise.all(names.filter(n => n.startsWith("micdejc-site-") || n.startsWith("micdejc-offline-"))
            .map(n => caches.delete(n)));
    }

    // On every visit: keep the saved website up to date, or remove leftovers
    // of the website worker from visitors who did not choose it.
    async function checkWebsiteOffline() {
        if (!supported) return;
        try {
            if (websiteSaved()) {
                addAppLinks();
                await navigator.serviceWorker.register("sw.js");
            } else {
                const registrations = await navigator.serviceWorker.getRegistrations();
                await Promise.all(registrations.filter(r => r.scope === rootScope).map(r => r.unregister()));
                const names = await caches.keys();
                await Promise.all(names.filter(n => n.startsWith("micdejc-site-") || n.startsWith("micdejc-offline-"))
                    .map(n => caches.delete(n)));
            }
        } catch (e) { /* offline support unavailable */ }
    }

    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        installPrompt = e;
    });

    function installHelp() {
        const ua = navigator.userAgent || "";
        const iOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && "ontouchend" in document);
        return iOS
            ? "To add it to your home screen: in Safari, tap Share, then “Add to Home Screen”."
            : "To add it to your home screen: browser menu → “Install app” or “Add to Home screen”.";
    }

    /* ---------- Panel ---------- */

    function ensureStyles() {
        if (document.getElementById("offlineCss")) return;
        const link = document.createElement("link");
        link.id = "offlineCss";
        link.rel = "stylesheet";
        link.href = "css/offline.css";
        document.head.appendChild(link);
    }

    function openPanel() {
        if (document.querySelector(".offline-overlay")) return;
        ensureStyles();

        const overlay = document.createElement("div");
        overlay.className = "offline-overlay";
        overlay.innerHTML = `
            <div class="offline-panel" role="dialog" aria-modal="true" aria-labelledby="offlineTitle">
                <button type="button" class="offline-close" aria-label="Close">&times;</button>
                <h2 id="offlineTitle">Offline apps</h2>
                <p class="offline-intro">Install a game or the calendar on your phone or computer.
                    Each app works offline, and only the app you choose is saved on your device.</p>
                <div class="offline-list"></div>
                <h3 class="offline-sub">Or the entire website</h3>
                <div class="offline-website"></div>
                <p class="offline-note">Without the entire website saved, the rest of this website needs an internet connection.</p>
            </div>
        `;

        const list = overlay.querySelector(".offline-list");
        APPS.forEach(app => {
            const card = document.createElement("a");
            card.className = "offline-app";
            card.href = `apps/${app.id}/`;
            card.innerHTML = `
                <img src="apps/${app.id}/icons/icon-192.png" alt="" width="56" height="56" loading="lazy">
                <span class="offline-app-copy">
                    <strong></strong>
                    <span class="offline-app-desc"></span>
                    <span class="offline-app-size"></span>
                </span>
                <span class="offline-app-go">Get the app</span>
            `;
            card.querySelector("strong").textContent = app.name;
            card.querySelector(".offline-app-desc").textContent = app.desc;
            card.querySelector(".offline-app-size").textContent = `Space needed: ${app.size}`;
            list.appendChild(card);
        });

        renderWebsiteOption(overlay.querySelector(".offline-website"));

        const close = () => {
            document.removeEventListener("keydown", onKey, true);
            overlay.remove();
        };
        const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };

        overlay.addEventListener("click", (e) => {
            if (e.target === overlay || e.target.closest(".offline-close")) close();
        });
        document.addEventListener("keydown", onKey, true);

        document.body.appendChild(overlay);
        overlay.querySelector(".offline-close").focus({ preventScroll: true });
    }

    function renderWebsiteOption(box) {
        const saved = websiteSaved();
        box.innerHTML = `
            <div class="offline-app offline-app--site">
                <img src="assets/icons/icon-192.png" alt="" width="56" height="56" loading="lazy">
                <span class="offline-app-copy">
                    <strong>Entire website</strong>
                    <span class="offline-app-desc">Every page, publications and news, plus CyberQuizzy, DLN and the calendar.</span>
                    <span class="offline-app-size">Space needed: about 11 MB (news and blog photos are saved once viewed)</span>
                </span>
                <button type="button" class="offline-app-go"></button>
            </div>
            <p class="offline-site-status" role="status" aria-live="polite"></p>
            <div class="offline-site-actions"></div>
        `;
        const button = box.querySelector(".offline-app-go");
        const status = box.querySelector(".offline-site-status");
        const actions = box.querySelector(".offline-site-actions");

        const showSaved = () => {
            status.textContent = "✓ The entire website is saved on this device and works offline. " + installHelp();
            status.dataset.tone = "ok";
            button.textContent = "Remove";
            button.classList.add("is-remove");
            actions.innerHTML = "";
            if (installPrompt) {
                const install = document.createElement("button");
                install.type = "button";
                install.className = "offline-install";
                install.textContent = "Install app";
                install.addEventListener("click", async () => {
                    installPrompt.prompt();
                    await installPrompt.userChoice.catch(() => null);
                    installPrompt = null;
                    install.remove();
                });
                actions.appendChild(install);
            }
        };

        if (!supported) {
            button.textContent = "Not available";
            button.disabled = true;
            status.textContent = "This browser cannot save websites for offline use.";
            return;
        }

        if (saved) showSaved();
        else button.textContent = "Save for offline";

        button.addEventListener("click", async () => {
            button.disabled = true;
            try {
                if (websiteSaved()) {
                    await removeWebsite();
                    button.textContent = "Save for offline";
                    button.classList.remove("is-remove");
                    status.textContent = "Removed: the website is no longer saved on this device.";
                    status.dataset.tone = "";
                    actions.innerHTML = "";
                } else {
                    status.dataset.tone = "";
                    status.textContent = "Saving the website… keep this page open.";
                    const ok = await saveWebsite(i => {
                        status.textContent = `Saving the website… keep this page open (${i + 1}s)`;
                    });
                    if (ok) showSaved();
                    else status.textContent = "Saving is taking longer than expected. Keep the page open, or try again on Wi-Fi.";
                }
            } catch (e) {
                status.textContent = "Something went wrong. Please try again.";
            }
            button.disabled = false;
        });
    }

    // Open from the Extras menu or any [data-offline-open] element.
    document.addEventListener("click", (e) => {
        if (e.target.closest && e.target.closest("#offlineToggle, [data-offline-open]")) {
            e.preventDefault();
            openPanel();
        }
    });

    window.addEventListener("load", checkWebsiteOffline);
    window.openOfflinePanel = openPanel;

})();
