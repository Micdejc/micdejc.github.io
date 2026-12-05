/* =====================================================================
   OVERLAY & TERMINAL EFFECTS
   ---------------------------------------------------------------------
   Presentation only. Pairs with css/overlays-modern.css and
   css/terminal-modern.css.

   DLN game   – range radar that narrows after each guess, guess
                history, stat/level bump animations, win/lose effects.
   Calendar   – category colours and staggered entrance for events.
   Terminal   – digital rain background and a short boot sequence
                when Terminal Mode is switched on.

   Game rules, scores and saved data are never touched.
   ===================================================================== */

(function () {

    "use strict";

    const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function el(tag, className, html) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (html != null) node.innerHTML = html;
        return node;
    }

    function restartClass(node, className) {
        if (!node) return;
        node.classList.remove(className);
        void node.offsetWidth;
        node.classList.add(className);
    }

    function cssVar(name, scope = document.body) {
        return getComputedStyle(scope).getPropertyValue(name).trim();
    }

    function burst(x, y, colors, count = 22, spread = 150) {
        if (REDUCED) return;
        for (let i = 0; i < count; i++) {
            const s = el("i", "ov-spark");
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
            const dist = spread * (0.4 + Math.random() * 0.8);
            s.style.left = `${x}px`;
            s.style.top = `${y}px`;
            s.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
            s.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
            s.style.setProperty("--rot", `${Math.random() * 540 - 270}deg`);
            s.style.setProperty("--c", colors[i % colors.length]);
            document.body.appendChild(s);
            setTimeout(() => s.remove(), 950);
        }
    }

    /* Run callbacks once elements exist (components load async).
       One shared observer, disconnected as soon as everything is found. */
    const waiting = new Map();
    let waitObserver = null;

    function checkWaiting() {
        waiting.forEach((callback, id) => {
            const node = document.getElementById(id);
            if (node) {
                waiting.delete(id);
                callback(node);
            }
        });
        if (!waiting.size && waitObserver) {
            waitObserver.disconnect();
            waitObserver = null;
        }
    }

    function whenReady(id, callback) {
        waiting.set(id, callback);
        checkWaiting();
        if (waiting.size && !waitObserver) {
            waitObserver = new MutationObserver(checkWaiting);
            waitObserver.observe(document.body, { childList: true, subtree: true });
        }
    }


    /* =========================================================
       DLN GAME
       ========================================================= */

    function initGame(modal) {
        if (modal.dataset.ovReady) return;
        modal.dataset.ovReady = "true";

        const instruction = modal.querySelector("#dlnInstruction");
        const feedback = modal.querySelector("#dlnFeedback");
        const input = modal.querySelector("#dlnNumber");
        const levelNode = modal.querySelector("#dlnLevel");
        const content = modal.querySelector(".game-modal-content");
        if (!instruction || !feedback || !input) return;

        /* ---------- Radar markup ---------- */

        const radar = el("div", "ov-radar", `
            <div class="ov-radar-head">
                <span>POSSIBLE RANGE</span>
                <b class="ov-radar-range">–</b>
            </div>
            <div class="ov-radar-track">
                <span class="ov-radar-window"></span>
            </div>
            <div class="ov-radar-scale"><span class="ov-min">1</span><span class="ov-max">10</span></div>
            <div class="ov-history" aria-label="Your guesses"></div>
            <div class="ov-hint-pin" hidden>
                <span aria-hidden="true">💡</span>
                <div><span class="ov-hint-text"></span><small>HINT · KEPT FOR THIS LEVEL</small></div>
            </div>
        `);
        radar.setAttribute("aria-live", "polite");
        instruction.insertAdjacentElement("afterend", radar);

        const track = radar.querySelector(".ov-radar-track");
        const windowEl = radar.querySelector(".ov-radar-window");
        const rangeLabel = radar.querySelector(".ov-radar-range");
        const minLabel = radar.querySelector(".ov-min");
        const maxLabel = radar.querySelector(".ov-max");
        const history = radar.querySelector(".ov-history");
        const hintPin = radar.querySelector(".ov-hint-pin");
        const hintText = radar.querySelector(".ov-hint-text");

        let min = 1, max = 10, lo = 1, hi = 10;
        let pending = null;
        let rangeKey = "";

        const pct = (n) => ((n - min) / Math.max(1, max - min)) * 100;

        function paint() {
            const left = pct(lo);
            const right = pct(hi);
            windowEl.style.left = `${Math.max(0, left - (lo === hi ? 1.5 : 0))}%`;
            windowEl.style.width = `${Math.max(3, right - left + (lo === hi ? 3 : 0))}%`;
            rangeLabel.textContent = lo === hi ? `${lo}` : `${lo} – ${hi}`;
            minLabel.textContent = min;
            maxLabel.textContent = max;
        }

        function reset() {
            const m = instruction.textContent.match(/(\d+)\D+(\d+)/);
            if (m) {
                min = Number(m[1]);
                max = Number(m[2]);
            }
            lo = min;
            hi = max;
            pending = null;
            track.querySelectorAll(".ov-radar-mark").forEach(n => n.remove());
            history.innerHTML = "";
            hintPin.hidden = true;
            hintText.textContent = "";
            rangeKey = `${min}-${max}-${levelNode?.textContent}`;
            paint();
        }

        function mark(value, kind) {
            const m = el("span", `ov-radar-mark ${kind}`);
            m.style.left = `${pct(value)}%`;
            m.title = `${value}`;
            track.appendChild(m);

            const arrow = kind === "low" ? "↑" : kind === "high" ? "↓" : "✓";
            history.appendChild(el("span", `ov-guess ${kind}`, `${value} ${arrow}`));
        }

        // Reset when a new level starts (instruction or level number changes).
        new MutationObserver(() => {
            const key = `${(instruction.textContent.match(/(\d+)\D+(\d+)/) || []).slice(1).join("-")}-${levelNode?.textContent}`;
            if (key !== rangeKey) reset();
        }).observe(instruction, { childList: true, characterData: true, subtree: true });

        if (levelNode) {
            levelNode.dataset.ovValue = levelNode.textContent;
            new MutationObserver(() => {
                if (levelNode.textContent !== levelNode.dataset.ovValue) {
                    levelNode.dataset.ovValue = levelNode.textContent;
                    restartClass(levelNode, "ov-bump");
                    reset();
                }
            }).observe(levelNode, { childList: true, characterData: true, subtree: true });
        }

        // Capture the guess just before the game reads it.
        const capture = () => {
            const value = parseInt(input.value, 10);
            pending = Number.isFinite(value) ? value : null;
        };

        modal.addEventListener("click", (e) => {
            if (e.target.closest && e.target.closest("#dlnValidate")) capture();
        }, true);

        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") capture();
        }, true);

        // React to the game's feedback.
        new MutationObserver(() => {
            const cls = feedback.classList;
            if (!cls.contains("show")) return;

            // Pin hint clues so the target stays calculable for the whole level.
            const clue = feedback.textContent.match(/The target is\s+(\d+)\s+step\(s\)\s+(higher|lower|around)\s+from\s+(\d+)/i);
            if (clue) {
                const [, distance, direction, reference] = clue;
                hintText.textContent = direction.toLowerCase() === "around"
                    ? `The target is ${reference}.`
                    : `The target is ${distance} step(s) ${direction.toLowerCase()} than ${reference}.`;
                hintPin.hidden = false;
                restartClass(hintPin, "ov-hint-flash");
            }

            if (pending != null && pending >= min && pending <= max) {
                if (cls.contains("low")) {
                    lo = Math.max(lo, pending + 1);
                    mark(pending, "low");
                    paint();
                } else if (cls.contains("high")) {
                    hi = Math.min(hi, pending - 1);
                    mark(pending, "high");
                    paint();
                } else if (cls.contains("success")) {
                    lo = hi = pending;
                    mark(pending, "hit");
                    paint();
                    celebrate();
                }
                pending = null;
            }

            if (cls.contains("failure")) {
                const shown = feedback.textContent.match(/(\d+)/);
                if (shown) {
                    const n = Number(shown[1]);
                    lo = hi = n;
                    mark(n, "hit");
                    paint();
                }
                restartClass(content, "ov-lose");
            }
        }).observe(feedback, { attributes: true, attributeFilter: ["class"], childList: true, characterData: true, subtree: true });

        function celebrate() {
            restartClass(content, "ov-win");
            const target = levelNode || content;
            const r = target.getBoundingClientRect();
            burst(r.left + r.width / 2, r.top + r.height / 2, [
                cssVar("--primary") || "#4f46e5",
                cssVar("--accent") || "#0891b2",
                "#10b981",
                "#f59e0b"
            ], 28, 170);
        }

        // Stat bump animation.
        ["dlnAttempts", "dlnSuperHits", "dlnScore", "dlnRecord"].forEach(id => {
            const node = modal.querySelector(`#${id}`);
            if (!node) return;
            node.dataset.ovValue = node.textContent;
            new MutationObserver(() => {
                if (node.textContent !== node.dataset.ovValue) {
                    node.dataset.ovValue = node.textContent;
                    restartClass(node, "ov-bump");
                }
            }).observe(node, { childList: true, characterData: true, subtree: true });
        });

        reset();
    }


    /* =========================================================
       CALENDAR
       ========================================================= */

    const CATEGORY_RULES = [
        ["bank", "bank"],
        ["international", "international"],
        ["cultural", "cultural"],
        ["christian", "christian"],
        ["muslim", "muslim"],
        ["jewish", "jewish"],
        ["hindu", "hindu"],
        ["cyber", "cyber"]
    ];

    function categoryOf(text) {
        const t = String(text || "").toLowerCase();
        const rule = CATEGORY_RULES.find(([needle]) => t.includes(needle));
        return rule ? rule[1] : "";
    }

    function decorateCalendar(root) {
        root.querySelectorAll(".calendar-event").forEach((event, i) => {
            if (event.dataset.ovDone) return;
            event.dataset.ovDone = "true";
            const chip = event.querySelector(".calendar-event-category");
            const cat = categoryOf(chip?.textContent);
            if (cat) event.dataset.cat = cat;
            event.style.setProperty("--i", Math.min(i, 10));
            event.classList.add("ov-in");
        });

        root.querySelectorAll(".calendar-next-event-category").forEach(chip => {
            const cat = categoryOf(chip.textContent);
            if (cat) chip.dataset.cat = cat;
        });
    }

    function initCalendar(modal) {
        if (modal.dataset.ovReady) return;
        modal.dataset.ovReady = "true";

        decorateCalendar(modal);
        new MutationObserver(() => decorateCalendar(modal))
            .observe(modal, { childList: true, subtree: true });
    }


    /* =========================================================
       TERMINAL MODE — digital rain + boot sequence
       ========================================================= */

    const Rain = (() => {
        let canvas = null, ctx = null, cols = [], raf = 0, last = 0, running = false;
        const glyphs = "01アイウエオカキクケコサシスセソタチツテト<>/{}[]$#*+=-;:".split("");
        const SIZE = 16;

        function resize() {
            if (!canvas) return;
            const dpr = 1; // the rain is a faint background; full resolution is not needed
            canvas.width = innerWidth * dpr;
            canvas.height = innerHeight * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const count = Math.ceil(innerWidth / SIZE);
            cols = Array.from({ length: count }, () => Math.random() * -innerHeight / SIZE);
        }

        function frame(now) {
            if (!running) return;
            raf = requestAnimationFrame(frame);
            if (now - last < 80) return; // ~12 fps is plenty for a faint background
            last = now;

            ctx.fillStyle = "rgba(5, 7, 11, 0.12)";
            ctx.fillRect(0, 0, innerWidth, innerHeight);
            ctx.font = `${SIZE - 2}px "JetBrains Mono", monospace`;

            for (let i = 0; i < cols.length; i++) {
                const y = cols[i] * SIZE;
                const ch = glyphs[(Math.random() * glyphs.length) | 0];
                ctx.fillStyle = Math.random() > 0.97 ? "#d8ffe9" : "#4af69a";
                ctx.fillText(ch, i * SIZE, y);
                if (y > innerHeight && Math.random() > 0.975) cols[i] = 0;
                cols[i] += 1;
            }
        }

        function start() {
            if (REDUCED || running) return;
            if (!canvas) {
                canvas = el("canvas", "t-rain");
                canvas.setAttribute("aria-hidden", "true");
                document.body.prepend(canvas);
                ctx = canvas.getContext("2d");
                window.addEventListener("resize", resize, { passive: true });
            }
            resize();
            running = true;
            raf = requestAnimationFrame(frame);
        }

        function stop() {
            running = false;
            cancelAnimationFrame(raf);
            if (ctx) ctx.clearRect(0, 0, innerWidth, innerHeight);
        }

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) stop();
            else if (document.body.classList.contains("terminal-mode")) start();
        });

        return { start, stop };
    })();

    function bootSequence() {
        if (REDUCED || document.querySelector(".t-boot")) return;

        const lines = [
            ['<span class="dim">michael-os 2.6.0 · secure shell · tty1</span>'],
            ['<span class="ok">[  OK  ]</span> Loading kernel modules: <span class="info">llm-security adversarial-ai</span>'],
            ['<span class="ok">[  OK  ]</span> Mounting <span class="info">/home/michael/research</span>'],
            ['<span class="ok">[  OK  ]</span> Starting threat-intelligence daemon'],
            ['<span class="ok">[  OK  ]</span> Verifying TLS certificate chain'],
            ['<span class="warn">[ WARN ]</span> 0 vulnerabilities found · caffeine level low'],
            ['<span class="ok">[  OK  ]</span> Establishing encrypted session'],
            ['<span class="dim">$</span> ssh visitor@micdejc.github.io']
        ];

        const overlay = el("div", "t-boot", `
            <div class="t-boot-window" role="status" aria-live="polite">
                <div class="t-boot-lines"></div>
                <div class="t-boot-bar"><span></span></div>
                <div class="t-boot-skip">CLICK OR PRESS ANY KEY TO SKIP</div>
            </div>
        `);
        document.body.appendChild(overlay);

        const out = overlay.querySelector(".t-boot-lines");
        const bar = overlay.querySelector(".t-boot-bar span");
        let i = 0, done = false, timer;

        const finish = () => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            document.removeEventListener("keydown", onKey, true);
            overlay.classList.add("is-leaving");
            setTimeout(() => overlay.remove(), 460);
        };

        const onKey = (e) => {
            e.preventDefault();
            finish();
        };

        const step = () => {
            if (done) return;
            if (i < lines.length) {
                out.appendChild(el("div", "t-boot-line", lines[i][0]));
                i++;
                bar.style.width = `${(i / lines.length) * 100}%`;
                timer = setTimeout(step, 120 + Math.random() * 90);
            } else {
                out.appendChild(el("div", "t-boot-banner", "ACCESS GRANTED"));
                timer = setTimeout(finish, 750);
            }
        };

        overlay.addEventListener("click", finish);
        document.addEventListener("keydown", onKey, true);
        timer = setTimeout(step, 120);
    }

    function initTerminal() {
        const body = document.body;
        let wasTerminal = body.classList.contains("terminal-mode");
        let ready = false;

        if (wasTerminal) Rain.start();

        // Ignore the class changes made while main.js restores the saved theme.
        setTimeout(() => {
            ready = true;
            wasTerminal = body.classList.contains("terminal-mode");
            if (wasTerminal) Rain.start();
        }, 600);

        new MutationObserver(() => {
            const isTerminal = body.classList.contains("terminal-mode");
            if (isTerminal === wasTerminal) return;
            wasTerminal = isTerminal;

            if (isTerminal) {
                Rain.start();
                if (ready) bootSequence();
            } else {
                Rain.stop();
            }
        }).observe(body, { attributes: true, attributeFilter: ["class"] });
    }


    /* =========================================================
       SITE SEARCH — command palette helpers
       ========================================================= */

    function initSearch(overlay) {
        if (overlay.dataset.ovReady) return;
        overlay.dataset.ovReady = "true";

        const dialog = overlay.querySelector(".site-search-dialog");
        const input = overlay.querySelector("#siteSearchInput");
        const results = overlay.querySelector("#siteSearchResults");
        if (!dialog || !input || !results) return;

        // Keyboard hints footer.
        const footer = el("div", "sp-footer", `
            <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
            <span><kbd>↵</kbd> open</span>
            <span><kbd>esc</kbd> close</span>
            <span class="sp-brand">micdejc.github.io</span>
        `);
        footer.setAttribute("aria-hidden", "true");
        dialog.appendChild(footer);

        let active = -1;
        const items = () => Array.from(results.querySelectorAll(".site-search-result"));

        function setActive(index, scroll = true) {
            const list = items();
            list.forEach(item => item.classList.remove("is-active"));
            if (!list.length) { active = -1; return; }
            active = (index + list.length) % list.length;
            const item = list[active];
            item.classList.add("is-active");
            if (scroll) item.scrollIntoView({ block: "nearest" });
            input.setAttribute("aria-activedescendant", item.id || "");
        }

        // Stagger + reset the active result whenever results change.
        new MutationObserver(() => {
            items().forEach((item, i) => {
                item.style.setProperty("--i", Math.min(i, 12));
                if (!item.id) item.id = `sp-result-${i}`;
            });
            active = -1;
            if (items().length && input.value.trim()) setActive(0, false);
        }).observe(results, { childList: true });

        overlay.addEventListener("keydown", (e) => {
            if (!overlay.classList.contains("active")) return;
            const list = items();

            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                if (!list.length) return;
                e.preventDefault();
                setActive(active + (e.key === "ArrowDown" ? 1 : -1));
                return;
            }

            if (e.key === "Enter" && e.target === input && list.length) {
                e.preventDefault();
                (list[active] || list[0]).click();
            }
        });

        results.addEventListener("pointermove", (e) => {
            const item = e.target.closest && e.target.closest(".site-search-result");
            if (!item) return;
            const index = items().indexOf(item);
            if (index !== active) setActive(index, false);
        });
    }


    /* =========================================================
       CONFIRM DIALOG — window.siteConfirm(options) → Promise<boolean>
       Used by CyberQuizzy and the DLN game for resets. Theme-aware,
       keyboard friendly, and focus stays inside while it is open.
       ========================================================= */

    const CONFIRM_ICONS = {
        restart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
        warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></svg>',
        info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>'
    };

    let confirmOpen = null;

    function siteConfirm(options = {}) {
        const opts = Object.assign({
            title: "Are you sure?",
            message: "",
            note: "",
            confirmLabel: "Confirm",
            cancelLabel: "Cancel",
            tone: "danger",        // "danger" | "primary"
            icon: "warning"        // "restart" | "warning" | "info"
        }, options);

        // Only one dialog at a time: a new request cancels the old one.
        if (confirmOpen) confirmOpen(false);

        return new Promise((resolve) => {
            const previousFocus = document.activeElement;
            const id = `sc-${Date.now()}`;

            const overlay = el("div", `sc-overlay sc-${opts.tone}`, `
                <div class="sc-dialog" role="alertdialog" aria-modal="true"
                     aria-labelledby="${id}-title" aria-describedby="${id}-message">
                    <div class="sc-icon" aria-hidden="true">${CONFIRM_ICONS[opts.icon] || CONFIRM_ICONS.warning}</div>
                    <h2 class="sc-title" id="${id}-title"></h2>
                    <p class="sc-message" id="${id}-message"></p>
                    <p class="sc-note"></p>
                    <div class="sc-actions">
                        <button type="button" class="sc-cancel"></button>
                        <button type="button" class="sc-confirm"></button>
                    </div>
                </div>
            `);

            overlay.querySelector(".sc-title").textContent = opts.title;
            overlay.querySelector(".sc-message").textContent = opts.message;
            const note = overlay.querySelector(".sc-note");
            if (opts.note) note.textContent = opts.note; else note.remove();

            const cancelBtn = overlay.querySelector(".sc-cancel");
            const confirmBtn = overlay.querySelector(".sc-confirm");
            cancelBtn.textContent = opts.cancelLabel;
            confirmBtn.textContent = opts.confirmLabel;

            let done = false;
            const finish = (result) => {
                if (done) return;
                done = true;
                confirmOpen = null;
                document.removeEventListener("keydown", onKey, true);
                overlay.classList.add("is-leaving");
                setTimeout(() => overlay.remove(), 220);
                if (previousFocus && previousFocus.focus) {
                    try { previousFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
                }
                resolve(result);
            };
            confirmOpen = finish;

            const onKey = (e) => {
                if (e.key === "Escape") {
                    e.preventDefault();
                    e.stopImmediatePropagation();   // don't also close the game window
                    finish(false);
                    return;
                }
                if (e.key === "Tab") {             // keep focus inside the dialog
                    const items = [cancelBtn, confirmBtn];
                    const i = items.indexOf(document.activeElement);
                    e.preventDefault();
                    items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
                    return;
                }
                // Stop page shortcuts (e.g. CyberQuizzy keys) while the dialog is open.
                if (!["Enter", " "].includes(e.key)) e.stopImmediatePropagation();
            };

            cancelBtn.addEventListener("click", () => finish(false));
            confirmBtn.addEventListener("click", () => finish(true));
            overlay.addEventListener("click", (e) => { if (e.target === overlay) finish(false); });

            document.addEventListener("keydown", onKey, true);
            document.body.appendChild(overlay);

            // Safe default for destructive actions: focus Cancel.
            (opts.tone === "danger" ? cancelBtn : confirmBtn).focus({ preventScroll: true });
        });
    }

    window.siteConfirm = siteConfirm;


    /* =========================================================
       BOOT
       ========================================================= */

    function boot() {
        whenReady("gameModal", initGame);
        whenReady("calendarModal", initCalendar);
        whenReady("siteSearchOverlay", initSearch);
        initTerminal();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }

})();
