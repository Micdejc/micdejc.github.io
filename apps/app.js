/* =====================================================================
   OFFLINE APPS — shared script for apps/cyberquizzy, apps/dln, apps/calendar
   ---------------------------------------------------------------------
   Each app page loads ONE module of the website (its component, styles
   and scripts) and nothing else. Its service worker (apps/app-sw.js)
   saves only that module, so the rest of the website is never stored on
   the device and cannot be browsed offline.

   This script:
   - loads the module's component and starts it, then opens it;
   - shows the app's home screen when the module is closed;
   - registers the app's service worker and shows when it is ready offline;
   - offers "Install app" (Android / desktop) or instructions (iPhone).
   ===================================================================== */

const APP = document.body.dataset.app;
const ROOT = window.SITE_ROOT || "../../";

const MODULES = {
    cyberquizzy: {
        component: "components/cyberquiz.html",
        container: "cyberquizContainer",
        toggle: "cyberquizToggle",
        start: async () => (await import("../js/cyberquiz.js")).initCyberQuizApp()
    },
    dln: {
        component: "components/game.html",
        container: "gameContainer",
        toggle: "gameToggle",
        start: async () => (await import("../js/game.js")).initDLN()
    },
    calendar: {
        component: "components/calendar.html",
        container: "calendarContainer",
        toggle: "calendarToggle",
        start: async () => window.initialiseCalendar && window.initialiseCalendar()
    }
};

const module = MODULES[APP];
const status = document.getElementById("appStatus");

const isInstalled = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

function setStatus(text, tone = "") {
    if (!status) return;
    status.textContent = text;
    status.dataset.tone = tone;
}

/* ---------- Load and start the module ---------- */

async function loadModule() {
    const container = document.getElementById(module.container);
    const response = await fetch(ROOT + module.component);
    if (!response.ok) throw new Error(`Could not load ${module.component}`);

    // Paths in the component start from the website root.
    const html = (await response.text())
        .replace(/(src|href)="assets\//g, `$1="${ROOT}assets/`);

    container.innerHTML = html;
    await module.start();

    // Open the module straight away; closing it shows the app's home screen.
    document.getElementById(module.toggle)?.click();
}

/* ---------- Offline readiness ---------- */

async function registerOffline() {
    if (!("serviceWorker" in navigator) || !("caches" in window)) {
        setStatus("Offline use is not supported in this browser.");
        return;
    }

    try {
        await navigator.serviceWorker.register(`../app-sw.js?app=${APP}`, { scope: "./" });
    } catch (error) {
        setStatus("Offline use could not be set up in this browser.");
        return;
    }

    // The worker leaves a marker once every file of this app is saved.
    const marker = new URL("__offline-ready", location.href).href;
    setStatus(navigator.onLine ? "Saving this app for offline use…" : "");

    for (let i = 0; i < 120; i++) {
        if (await caches.match(marker)) {
            setStatus("✓ Ready to use offline", "ok");
            return;
        }
        await new Promise(r => setTimeout(r, 1000));
    }

    if (!navigator.onLine) setStatus("Connect to the internet once to finish saving this app.");
}

/* ---------- Install ---------- */

function setupInstall() {
    const box = document.getElementById("appInstall");
    const text = document.getElementById("appInstallText");
    const button = document.getElementById("appInstallButton");
    if (!box || isInstalled()) return;

    const ua = navigator.userAgent;
    const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    
    const desktopFirefox = /Firefox/.test(ua) && !/Android|Mobile/.test(ua);
    const bookmarkTip = "Or bookmark this page: after this visit, it opens even offline.";

    /*
    box.hidden = false;
    text.textContent = iOS
        ? "In Safari, tap the Share button, then “Add to Home Screen”."
        : "Use your browser menu: “Install app” or “Add to Home screen”.";
    */

    box.hidden = false;
    text.textContent = iOS
        ? "In Safari, tap the Share button, then “Add to Home Screen”."
        : desktopFirefox
        ? "Bookmark this page (Ctrl+D, or ⌘+D on Mac): after this visit, it opens even offline."
        : "Use your browser menu: “Install app” or “Add to Home screen”. " + bookmarkTip;

    /* How to remove it later, for this device */
    const removeTip = document.createElement("p");
    removeTip.className = "app-uninstall";
    removeTip.textContent = iOS
        ? "To remove it: press and hold the app icon → “Remove App”."
        : /Android/.test(ua)
        ? "To remove it: press and hold the app icon → “Uninstall”."
        : desktopFirefox
        ? "To remove it: delete the bookmark, then padlock icon → “Clear cookies and site data”."
        : "To remove it: open the app → ⋮ menu → “Uninstall”.";
    box.appendChild(removeTip);

    let deferred = null;
    window.addEventListener("beforeinstallprompt", (event) => {
        event.preventDefault();
        deferred = event;
        button.hidden = false;
        //text.textContent = "Add this app to your home screen. It works offline.";
        text.textContent = "Add this app to your home screen. It works offline. " + bookmarkTip;
    });

    button.addEventListener("click", async () => {
        if (!deferred) return;
        deferred.prompt();
        await deferred.userChoice.catch(() => null);
        deferred = null;
        button.hidden = true;
    });

    window.addEventListener("appinstalled", () => {
        box.hidden = true;
        setStatus("✓ Installed. Open it from your home screen.", "ok");
    });
}

/* ---------- Website link: needs the internet ---------- */

function watchConnection() {
    const link = document.querySelector(".app-site");
    const update = () => link?.classList.toggle("is-offline", !navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    update();
}

/* ---------- Start ---------- */

if (module) {
    setupInstall();
    watchConnection();
    loadModule().catch(() => {
        setStatus("This app could not start. Connect to the internet and open it again.", "error");
    });
    registerOffline();
}
