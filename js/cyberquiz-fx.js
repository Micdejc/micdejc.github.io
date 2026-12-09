/* =====================================================================
   CYBERQUIZZY — FX ENGINE
   ---------------------------------------------------------------------
   Game-feel layer for CyberQuizzy. It listens to the events emitted by
   js/cyberquiz.js (cq:start, cq:question, cq:pick, cq:answer, cq:hint,
   cq:finish, cq:exit) and adds presentation only:

   - role cards on the career screen
   - focus mode while a mission is running
   - mission briefing with a 3-2-1 countdown
   - HUD: answer timer, streak flame, hint credits
   - segmented progress bar (green / red per answer)
   - question transitions, XP pop-ups, particle bursts, combo banners
   - synthesised sound effects with a mute toggle
   - keyboard shortcuts (A–E or 1–5, H, Enter)
   - result screen with grade ring, stars, answer review and count-ups
   - rank-up overlay

   It never changes XP, streaks, credits or saved progress.
   ===================================================================== */

(function () {

    "use strict";

    const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const MUTE_KEY = "cqSoundMuted";

    let root, modal, dialog, fxLayer;
    let mission = null;          // { total, results[], times[], daily, ... }
    let qStart = 0;              // timestamp when the current question became answerable
    let qAnswered = false;
    let timerId = null;
    let briefingOpen = false;
    let lastStreak = 0;
    let bypassNext = false;


    /* =========================================================
       SMALL HELPERS
       ========================================================= */

    const $ = (sel, scope = root) => scope ? scope.querySelector(sel) : null;
    const $$ = (sel, scope = root) => scope ? Array.from(scope.querySelectorAll(sel)) : [];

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

    function formatTime(ms) {
        const total = Math.max(0, Math.floor(ms / 1000));
        const m = String(Math.floor(total / 60)).padStart(2, "0");
        const s = String(total % 60).padStart(2, "0");
        return `${m}:${s}`;
    }

    function countUp(node, to, { prefix = "", suffix = "", duration = 1100 } = {}) {
        if (!node) return;
        if (REDUCED || !Number.isFinite(to)) {
            node.textContent = `${prefix}${to}${suffix}`;
            return;
        }
        const start = performance.now();
        const step = (now) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            node.textContent = `${prefix}${Math.round(to * eased)}${suffix}`;
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }

    const ICONS = {
        clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
        flame: '<svg class="cq-flame" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22c4.4 0 7-3.1 7-7.1 0-2.7-1.5-5-4-7.1.2 2.3-1 3.4-2 4.1C12.5 7.5 10.2 4.5 8 2c.2 4-1 6.1-2.4 8.2C4.5 12 4 13.5 4 15c0 4 3.2 7 8 7Z"/></svg>',
        bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2Z"/></svg>',
        soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
        soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>',
        star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z"/></svg>'
    };


    /* =========================================================
       SOUND ENGINE (Web Audio, no files)
       ========================================================= */

    const Sound = (() => {
        let ctx = null;
        let master = null;
        let muted = false;

        try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) { /* storage unavailable */ }

        function ensure() {
            if (muted) return null;
            if (!ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                ctx = new AC();
                master = ctx.createGain();
                master.gain.value = 0.16;
                master.connect(ctx.destination);
            }
            if (ctx.state === "suspended") ctx.resume();
            return ctx;
        }

        function tone(freq, { at = 0, dur = 0.14, type = "sine", vol = 1, slide = 0 } = {}) {
            const c = ensure();
            if (!c) return;
            const t = c.currentTime + at;
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, t);
            if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            osc.connect(gain).connect(master);
            osc.start(t);
            osc.stop(t + dur + 0.02);
        }

        return {
            get muted() { return muted; },
            setMuted(value) {
                muted = value;
                try { localStorage.setItem(MUTE_KEY, value ? "1" : "0"); } catch (e) { /* ignore */ }
            },
            click()   { tone(880, { dur: 0.05, type: "square", vol: 0.25 }); },
            select()  { tone(660, { dur: 0.07, type: "triangle", vol: 0.5 }); },
            correct() {
                tone(523.25, { dur: 0.12, type: "triangle" });
                tone(659.25, { at: 0.08, dur: 0.12, type: "triangle" });
                tone(783.99, { at: 0.16, dur: 0.22, type: "triangle" });
            },
            wrong() {
                tone(220, { dur: 0.18, type: "sawtooth", vol: 0.45, slide: -80 });
                tone(160, { at: 0.12, dur: 0.24, type: "sawtooth", vol: 0.4, slide: -60 });
            },
            tick()    { tone(740, { dur: 0.09, type: "square", vol: 0.35 }); },
            go()      { tone(1046.5, { dur: 0.25, type: "square", vol: 0.4 }); tone(1318.5, { at: 0.06, dur: 0.25, type: "triangle", vol: 0.4 }); },
            zap()     { tone(1200, { dur: 0.25, type: "sawtooth", vol: 0.25, slide: -900 }); },
            combo() {
                [659.25, 783.99, 987.77, 1318.5].forEach((f, i) =>
                    tone(f, { at: i * 0.06, dur: 0.12, type: "square", vol: 0.3 }));
            },
            coin()    { tone(987.77, { dur: 0.08, type: "square", vol: 0.3 }); tone(1318.5, { at: 0.07, dur: 0.2, type: "square", vol: 0.3 }); },
            finish(good) {
                const notes = good ? [523.25, 659.25, 783.99, 1046.5] : [392, 349.23, 329.63];
                notes.forEach((f, i) => tone(f, { at: i * 0.12, dur: 0.28, type: "triangle", vol: 0.7 }));
            },
            levelUp() {
                [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
                    tone(f, { at: i * 0.1, dur: 0.35, type: i % 2 ? "triangle" : "square", vol: 0.45 }));
            }
        };
    })();


    /* =========================================================
       PARTICLES & POP-UPS
       ========================================================= */

    // Read a colour token from the current theme (see css/cyberquiz-arena.css).
    function tok(name, fallback = "#2ee6d6") {
        if (!modal) return fallback;
        const value = getComputedStyle(modal).getPropertyValue(name).trim();
        return value || fallback;
    }

    function centerOf(node) {
        const r = node.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
    }

    function burst(x, y, { count = 18, colors = null, spread = 120 } = {}) {
        colors = colors || [tok("--cq-green")];
        if (REDUCED || !fxLayer) return;
        for (let i = 0; i < count; i++) {
            const s = el("i", "cq-spark");
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
            const dist = spread * (0.45 + Math.random() * 0.75);
            s.style.left = `${x}px`;
            s.style.top = `${y}px`;
            s.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
            s.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
            s.style.setProperty("--rot", `${Math.random() * 540 - 270}deg`);
            s.style.setProperty("--c", colors[i % colors.length]);
            fxLayer.appendChild(s);
            setTimeout(() => s.remove(), 900);
        }
    }

    function pop(x, y, text, variant = "") {
        if (!fxLayer) return;
        const p = el("div", `cq-xp-pop ${variant}`.trim());
        p.textContent = text;
        p.style.left = `${x}px`;
        p.style.top = `${y}px`;
        fxLayer.appendChild(p);
        setTimeout(() => p.remove(), 1400);
    }

    function comboBanner(streak) {
        if (!fxLayer) return;
        fxLayer.querySelectorAll(".cq-combo").forEach(n => n.remove());
        const labels = { 3: "ON FIRE", 5: "UNSTOPPABLE", 10: "LEGENDARY" };
        const label = labels[streak] || (streak >= 15 ? "GODLIKE" : "ON A ROLL");
        const b = el("div", "cq-combo", `🔥 ${streak}x STREAK<small>${label}</small>`);
        fxLayer.appendChild(b);
        setTimeout(() => b.remove(), 1700);
    }


    /* ---------- Milestone banners ----------
       Streak milestone, daily streak milestone and new XP record (sent by
       js/cyberquiz.js as cq:milestone). Several in a row are shown one after
       another, never on top of each other. */

    const milestoneQueue = [];
    let milestoneBusy = false;

    function milestoneBanner(detail) {
        milestoneQueue.push(detail);
        if (!milestoneBusy) nextMilestone();
    }

    function nextMilestone() {
        const d = milestoneQueue.shift();
        if (!d || !fxLayer) { milestoneBusy = false; return; }
        milestoneBusy = true;

        const kinds = {
            streak: {
                icon: "🔥", cls: "is-streak",
                title: "Streak milestone!",
                text: `${d.streak} correct answers in a row`
            },
            daily: {
                icon: "🎯", cls: "is-daily",
                title: "Daily streak bonus!",
                text: `${d.days} days of Daily Challenges in a row`
            },
            xpRecord: {
                icon: "🏆", cls: "is-record",
                title: "New XP record!",
                text: `Your total XP has reached ${d.totalXP}`
            }
        };
        const k = kinds[d.type];
        if (!k) { nextMilestone(); return; }

        const banner = el("div", `cq-milestone ${k.cls}`, `
            <span class="cq-milestone-icon" aria-hidden="true">${k.icon}</span>
            <span class="cq-milestone-copy"><b></b><small></small></span>
            ${Number.isFinite(d.xp) && d.xp > 0 ? `<span class="cq-milestone-xp">+${d.xp} XP</span>` : ""}
        `);
        banner.setAttribute("role", "status");
        banner.querySelector("b").textContent = k.title;
        banner.querySelector("small").textContent = k.text;
        fxLayer.appendChild(banner);

        Sound.coin();
        const c = centerOf(banner);
        burst(c.x, c.y, { count: 12, colors: [tok("--cq-gold"), tok("--primary"), tok("--accent")], spread: 120 });

        setTimeout(() => {
            banner.remove();
            setTimeout(nextMilestone, 200);
        }, REDUCED ? 3000 : 2800);
    }


    /* =========================================================
       SETUP
       ========================================================= */

    function setup() {
        modal = root.closest(".cyberquiz-modal");
        dialog = root.closest(".cyberquiz-dialog");
        if (!modal || !dialog) return;

        root.classList.add("cq-fx");
        watchOverlays();

        fxLayer = el("div", "cq-fx-layer");
        fxLayer.setAttribute("aria-hidden", "true");
        modal.appendChild(fxLayer);

        buildSoundToggle();
        buildRoleCards();
        watchMissionMode();
        watchStatBumps();
        buildShortcuts();
        bindEvents();
        bindKeyboard();
        bindNextTransition();
    }


    /* ---------- Sound toggle ---------- */

    function buildSoundToggle() {
        const wrap = el("div", "cq-fx-controls");
        const btn = el("button", "cq-fx-iconbtn");
        btn.type = "button";

        const paint = () => {
            btn.innerHTML = Sound.muted ? ICONS.soundOff : ICONS.soundOn;
            btn.setAttribute("aria-pressed", String(Sound.muted));
            btn.setAttribute("aria-label", Sound.muted ? "Turn sound on" : "Turn sound off");
            btn.title = Sound.muted ? "Sound off" : "Sound on";
        };

        btn.addEventListener("click", () => {
            Sound.setMuted(!Sound.muted);
            paint();
            if (!Sound.muted) Sound.select();
        });

        paint();
        wrap.appendChild(btn);
        dialog.appendChild(wrap);
    }


    /* ---------- Role cards ---------- */

    const ROLE_INFO = {
        "generalist": "Broad defence",
        "soc": "Detect & respond",
        "pentest": "Offensive security",
        "grc": "Risk & policy",
        "security-engineering": "Build secure systems",
        "cloud-security": "Protect the cloud",
        "digital-forensics": "Investigate incidents"
    };

    function buildRoleCards() {
        const select = $("#cq-career-role");
        const anchor = $(".cq-career-description");
        if (!select || !anchor) return;

        const grid = el("div", "cq-role-grid");
        grid.setAttribute("role", "group");
        grid.setAttribute("aria-label", "Career pathways");

        Array.from(select.options)
            .filter(o => o.value && !o.disabled)
            .forEach((option, i) => {
                const text = option.textContent.trim();
                const firstSpace = text.indexOf(" ");
                const emoji = firstSpace > 0 ? text.slice(0, firstSpace) : "🛡️";
                const name = firstSpace > 0 ? text.slice(firstSpace + 1) : text;

                const card = el("button", "cq-role-card", `
                    <span class="cq-role-emoji" aria-hidden="true">${emoji}</span>
                    <span class="cq-role-name"></span>
                    <span class="cq-role-code">${ROLE_INFO[option.value] || "Cyber pathway"}</span>
                `);
                card.type = "button";
                card.dataset.role = option.value;
                card.style.setProperty("--i", i);
                card.setAttribute("aria-pressed", "false");
                card.querySelector(".cq-role-name").textContent = name;

                card.addEventListener("click", () => {
                    preloadAgent(option.value, true);   // new journey: fresh random pick
                    select.value = option.value;
                    select.dispatchEvent(new Event("change", { bubbles: true }));
                    sync();
                    Sound.select();
                    const c = centerOf(card.querySelector(".cq-role-emoji"));
                    burst(c.x, c.y, { count: 12, colors: [tok("--primary"), tok("--accent"), tok("--cq-blue")], spread: 70 });
                });

                card.addEventListener("pointermove", (e) => {
                    const r = card.getBoundingClientRect();
                    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
                    card.style.setProperty("--my", `${e.clientY - r.top}px`);
                });

                grid.appendChild(card);
            });

        function sync() {
            grid.querySelectorAll(".cq-role-card").forEach(card => {
                card.setAttribute("aria-pressed", String(card.dataset.role === select.value));
            });
        }

        select.addEventListener("change", sync);
        anchor.parentNode.insertBefore(grid, anchor);

        // Re-sync whenever the career screen is shown again (e.g. after a reset).
        const screen = $("#cq-career-screen");
        if (screen) {
            new MutationObserver(sync).observe(screen, { attributes: true, attributeFilter: ["hidden"] });
        }

        const start = $("#cq-career-start");
        start?.addEventListener("click", () => {
            Sound.go();
            const role = select.value;
            const option = select.selectedOptions[0];
            const description = $("#cq-career-description-text");
            if (role) agentWelcome(role, option ? option.textContent.trim() : "", description);
        });

        sync();
    }


    /* ---------- Focus mode while a mission is open ---------- */

    function watchMissionMode() {
        const quiz = $("#quiz");
        if (!quiz) return;

        const apply = () => {
            const inMission = !quiz.classList.contains("hidden");
            const was = root.classList.contains("cq-in-mission");
            root.classList.toggle("cq-in-mission", inMission);

            if (inMission && !was) {
                dialog.scrollTop = 0;
            }
            if (!inMission && was) {
                stopTimer();
                closeOverlays();
            }
        };

        new MutationObserver(apply).observe(quiz, { attributes: true, attributeFilter: ["class"] });
        apply();
    }


    /* ---------- Bump animation when a dashboard stat changes ---------- */

    function watchStatBumps() {
        ["xp", "credits", "streak", "dailystrk", "hero-done", "hero-correct", "hero-accuracy", "hero-xp", "hero-streak", "hero-daily"]
            .forEach(id => {
                const node = $(`#${id}`);
                if (!node) return;
                node.dataset.fxValue = node.textContent;
                new MutationObserver(() => {
                    const value = node.textContent;
                    if (value !== node.dataset.fxValue) {
                        node.dataset.fxValue = value;
                        restartClass(node, "cq-bump");
                    }
                }).observe(node, { childList: true, characterData: true, subtree: true });
            });
    }


    /* ---------- Keyboard shortcut legend ---------- */

    function buildShortcuts() {
        const foot = $(".cq-quiz-foot");
        if (!foot) return;
        const legend = el("div", "cq-shortcuts", `
            <span><kbd>A</kbd>–<kbd>E</kbd> or <kbd>1</kbd>–<kbd>5</kbd> answer</span>
            <span><kbd>H</kbd> hint</span>
            <span><kbd>Enter</kbd> next</span>
        `);
        legend.setAttribute("aria-hidden", "true");
        foot.insertAdjacentElement("afterend", legend);
    }


    /* =========================================================
       AGENT WELCOME — character for the chosen career pathway
       ========================================================= */
    // SITE_ROOT is set by the offline apps (apps/…/index.html) so paths work from their folder.
    const SITE_ROOT = window.SITE_ROOT || "";
    // Each pathway has one or more characters; when there are several, one is picked at random.
    //const CHAR_DIR = "assets/cyberquiz/characters/";
    const CHAR_DIR = SITE_ROOT + "assets/cyberquiz/characters/";
    const AGENT_IMAGES = {
        "generalist":           ["generalist.webp?v=5", "generalist-2.webp?v=5"],   // Security Consultant, Infosec Consultant
        "soc":                  ["soc.webp?v=5"],                                    // SOC Analyst
        "pentest":              ["pentest.webp?v=5"],                                // Penetration Tester
        "grc":                  ["grc.webp?v=5"],                                    // GRC Professional
        "security-engineering": ["security-engineering.webp?v=5", "security-engineering-2.webp?v=5"], // DevSecOps, Security Engineer
        "cloud-security":       ["cloud-security.webp?v=5", "cloud-security-2.webp?v=5"],             // Cloud Security Expert, Cloud Security Consultant
        "digital-forensics":    ["digital-forensics.webp?v=5"]                       // Forensic Analyst
    };

    const AGENT_TIME = 9000;         // ms before the welcome closes by itself
    const AGENT_TIME_QUOTES = 14500; // longer, so the speech bubbles can be read

    // While an overlay is up, a class on the modal pauses the animations behind it
    // (one class change instead of a live :has() check on every frame).
    function watchOverlays() {
        if (!modal || modal._cqOverlayWatch) return;
        modal._cqOverlayWatch = new MutationObserver(() => {
            const up = !!modal.querySelector(":scope > .cq-overlay");
            modal.classList.toggle("cq-overlay-up", up);
            document.body.classList.toggle("cq-overlay-up", up);
        });
        modal._cqOverlayWatch.observe(modal, { childList: true });
    }

    // Portraits are fetched and decoded ahead of time, so no decode pause lands mid-animation.
    // ===== SETTING: what the badge on the welcome screen shows =====
    //   true  -> the character's name and country flag (e.g. [flag] Felix Mbakira)
    //   false -> a random agent ID, as originally (e.g. AGENT ID · 4821)
    const SHOW_AGENT_NAMES = true;

    // ===== SETTING: speech bubbles on the welcome screen =====
    //   true  -> the character "speaks": two of their quotes, then your mission
    //   false -> no speech bubbles
    const SHOW_AGENT_QUOTES = true;

    // Name and country flag of each character, shown on the welcome screen (Start Journey).
    // Flags: assets/cyberquiz/flags/<code>.svg (from flag-icons, MIT licence).
    //const FLAG_DIR = "assets/cyberquiz/flags/";
    const FLAG_DIR = SITE_ROOT + "assets/cyberquiz/flags/";
    const AGENT_PROFILES = {
        "soc.webp": {
            name: "Felix Mbakira", country: "Cameroon", flag: "cm",
            quotes: ["One alert ignored could be one organisation compromised.",
                     "Every alert matters. Sometimes the difference is just someone paying attention."],
            mission: "Train your eye to catch the one alert everyone else misses."
        },
        "pentest.webp": {
            name: "Yoann Soxxx", country: "France", flag: "fr",
            quotes: ["Think like an attacker. Protect like a defender.",
                     "If you don't test your defences, someone else eventually will."],
            mission: "Find the weaknesses before the real attackers do."
        },
        "cloud-security.webp": {
            name: "Helen Pringle", country: "Switzerland", flag: "ch",
            quotes: ["The cloud has no borders. Neither do cyber threats.",
                     "Cloud security shouldn't be a mystery reserved for experts."],
            mission: "Master the cloud and explain it so anyone can understand."
        },
        "grc.webp": {
            name: "Eva Dorrata", country: "Bulgaria", flag: "bg",
            quotes: ["Security without governance is just technology without direction.",
                     "Even the best technology needs the right people and decisions behind it."],
            mission: "Turn cyber risk into clear decisions the business can act on."
        },
        "generalist.webp": {
            name: "Corver Strauss", country: "Germany", flag: "de",
            quotes: ["The best cyberattack is the one that never succeeds.",
                     "Sometimes the greatest victory is the disaster that never happens."],
            mission: "Connect the dots and stop threats before they happen."
        },
        "security-engineering.webp": {
            name: "Kumar Sundai", country: "India", flag: "in",
            quotes: ["Build fast. Secure from the start. Lead with vision.",
                     "Build fast, but never forget security."],
            mission: "Build security into every stage, from the first line of code."
        },
        "digital-forensics.webp": {
            name: "Amaka Stavey", country: "Nigeria", flag: "ng",
            quotes: ["Every digital footprint tells a story.",
                     "Talent is everywhere. Opportunity should be too."],
            mission: "Follow the evidence and uncover what really happened."
        },
        "cloud-security-2.webp": {
            name: "Zenet Hijabi", country: "Saudi Arabia", flag: "sa",
            quotes: ["Protecting tomorrow starts with protecting our children today.",
                     "Cybersecurity education should start long before the workplace."],
            mission: "Keep the cloud, and the people who rely on it, safe."
        },
        "security-engineering-2.webp": {
            name: "Yin Lik Yo", country: "Hong Kong", flag: "hk",
            quotes: ["Don't just identify vulnerabilities. Engineer them out.",
                     "Security should never be an afterthought."],
            mission: "Design systems where security is built in, not bolted on."
        },
        "generalist-2.webp": {
            name: "Thomas Chin", country: "China", flag: "cn",
            quotes: ["Innovation needs protection. Startups need security.",
                     "Innovate quickly, but never let security become an afterthought."],
            mission: "Become the security advisor every team wants on their side."
        }
    };

    function agentProfile(src) {
        return AGENT_PROFILES[String(src).slice(CHAR_DIR.length).split("?")[0]] || null;
    }

    // Fills a name badge (<span class="cq-agent-id">) or removes it if the character has no profile.
    function fillNameBadge(badge, src) {
        if (!badge) return;
        if (!SHOW_AGENT_NAMES) {
            badge.classList.add("cq-agent-id--code");
            badge.textContent = `AGENT ID · ${Math.floor(1000 + Math.random() * 9000)}`;
            return;
        }
        const p = agentProfile(src);
        if (!p) { badge.remove(); return; }
        badge.innerHTML = '<img class="cq-agent-flag" width="20" height="15" decoding="async"><strong></strong>';
        const flag = badge.firstChild;
        flag.src = FLAG_DIR + p.flag + ".svg";
        flag.alt = flag.title = p.country;          // country name stays available to screen readers and on hover
        flag.addEventListener("error", () => flag.remove(), { once: true });
        badge.lastChild.textContent = p.name;
    }

    // Speech bubbles: quote, quote, then the mission. They take turns in one spot,
    // timed by CSS (opacity/transform only), each starting with a short "typing" pause.
    // Returns true when bubbles were added.
    function fillTalk(talk, src) {
        if (!talk) return false;
        const p = SHOW_AGENT_QUOTES && src ? agentProfile(src) : null;
        const lines = p ? [...(p.quotes || []).slice(0, 2).map(q => ({ text: q })),
                           ...(p.mission ? [{ text: p.mission, mission: true }] : [])] : [];
        return renderTalk(talk, lines);
    }

    // Draws speech bubbles from lines [{ text, mission?, tag? }]: they take turns, the last one stays.
    function renderTalk(talk, lines) {
        if (!talk) return false;
        if (!lines.length) { talk.remove(); return false; }

        const START = 1.1, SLOT = 3.9;   // seconds: first bubble, time per bubble
        lines.forEach((line, i) => {
            const last = i === lines.length - 1;
            const b = el("div", "cq-bubble" + (line.mission ? " cq-bubble--mission" : "") + (last ? " is-last" : ""),
                '<span class="cq-bubble-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="cq-bubble-text"></span>');
            if (line.mission) {
                const tag = el("b", "cq-bubble-tag", line.tag || "YOUR MISSION");
                b.querySelector(".cq-bubble-text").append(tag);
            }
            b.querySelector(".cq-bubble-text").append(document.createTextNode(line.text));
            b.style.setProperty("--d", `${(START + i * SLOT).toFixed(2)}s`);
            b.style.setProperty("--slot", `${SLOT}s`);
            talk.appendChild(b);
        });
        return true;
    }

    // Each journey keeps one character. A random pick is made when the player starts a
    // journey (Start Journey) and is saved, so every rank-up shows the same agent, even
    // after a refresh. Starting a new journey (after a reset or a new pathway) picks again.
    const AGENT_KEY = "cqAgent";   // localStorage: { role, file }
    const agentCache = {};         // src -> decode promise
    const agentPick = {};          // role -> src chosen for the next appearance

    function agentSrc(role, file) {
        const list = AGENT_IMAGES[role] || [];
        const entry = list.find(f => f.split("?")[0] === file);   // keeps the current ?v= number
        return entry ? CHAR_DIR + entry : "";
    }

    function savedAgent(role) {
        try {
            const saved = JSON.parse(localStorage.getItem(AGENT_KEY) || "null");
            return saved && saved.role === role ? agentSrc(role, saved.file) : "";
        } catch (e) { return ""; }
    }

    function saveAgent(role, src) {
        if (!src) return;
        const file = src.slice(CHAR_DIR.length).split("?")[0];
        try { localStorage.setItem(AGENT_KEY, JSON.stringify({ role, file })); } catch (e) {}
    }

    // fresh = true for a new journey; otherwise the journey's saved agent is used.
    function pickAgent(role, fresh) {
        const list = AGENT_IMAGES[role];
        if (!list || !list.length) return "";
        if (!fresh) {
            const saved = savedAgent(role);
            if (saved) return (agentPick[role] = saved);
        }
        if (!agentPick[role]) {
            agentPick[role] = (!fresh && savedAgent(role)) ||
                CHAR_DIR + list[Math.floor(Math.random() * list.length)];
        }
        return agentPick[role];
    }

    // Download and decode ahead of time, so no decode pause lands mid-animation.
    function preloadAgent(role, fresh) {
        const src = pickAgent(role, fresh);
        if (!src || agentCache[src]) return;
        const img = new Image();
        img.decoding = "async";
        img.src = src;
        agentCache[src] = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    }

    // Take the portrait for display and remember it as this journey's agent.
    function takeAgent(role, fresh) {
        const src = pickAgent(role, fresh);
        delete agentPick[role];
        saveAgent(role, src);
        return src;
    }

    function agentWelcome(role, optionText, descriptionNode) {
        if (!modal) return;
        closeOverlays();

        // "🛡️ Security Operations (SOC)" -> emoji + pathway name
        const firstSpace = optionText.indexOf(" ");
        const emoji = firstSpace > 0 ? optionText.slice(0, firstSpace) : "🛡️";
        const pathway = firstSpace > 0 ? optionText.slice(firstSpace + 1) : optionText;
        const careerTitle = descriptionNode?.querySelector("strong")?.textContent.trim() || "";

        const overlay = el("div", "cq-overlay", `
            <div class="cq-agent" role="dialog" aria-modal="true" aria-labelledby="cqAgentName">
                <div class="cq-agent-stage" aria-hidden="true">
                    <span class="cq-agent-id"></span>
                    <img class="cq-agent-portrait" alt="" decoding="async">
                    <span class="cq-agent-scan"></span>
                </div>
                <div class="cq-agent-copy">
                    <div class="cq-agent-kicker">CAREER PATHWAY UNLOCKED</div>
                    <h3 id="cqAgentName"></h3>
                    <div class="cq-agent-title"></div>
                    <div class="cq-agent-talk" aria-live="polite"></div>
                    <p class="cq-agent-desc"></p>
                    <p class="cq-agent-luck"></p>
                    <div class="cq-agent-actions">
                        <button type="button">Let's go 🚀</button>
                        <div class="cq-agent-timer" aria-hidden="true"><span></span></div>
                    </div>
                </div>
            </div>
        `);

        overlay.querySelector("h3").textContent = `${emoji} ${pathway}`;

        const titleChip = overlay.querySelector(".cq-agent-title");
        if (careerTitle) titleChip.textContent = `Your role: ${careerTitle}`;
        else titleChip.remove();

        // The same description the career screen shows ("Start your journey as …").
        const desc = overlay.querySelector(".cq-agent-desc");
        if (descriptionNode) {
            Array.from(descriptionNode.childNodes).forEach(n => desc.appendChild(n.cloneNode(true)));
        }

        overlay.querySelector(".cq-agent-luck").textContent =
            `Welcome to CyberQuizzy, ${careerTitle || "agent"}! Answer questions, earn XP and climb from Associate to Expert. Best of luck on your journey! 🍀`;

        const img = overlay.querySelector(".cq-agent-portrait");
        const src = takeAgent(role, true);
        if (src) {
            img.src = src;
            fillNameBadge(overlay.querySelector(".cq-agent-id"), src);
        } else overlay.querySelector(".cq-agent-stage").remove();

        const talking = fillTalk(overlay.querySelector(".cq-agent-talk"), src);
        const AGENT_WAIT = talking ? AGENT_TIME_QUOTES : AGENT_TIME;
        overlay.style.setProperty("--cq-agent-time", `${AGENT_WAIT}ms`);

        let closed = false;
        let timer = 0;

        const close = () => {
            if (closed) return;
            closed = true;
            clearTimeout(timer);
            document.removeEventListener("keydown", onKey, true);
            overlay.classList.add("is-leaving");
            setTimeout(() => overlay.remove(), 280);
        };

        const onKey = (e) => {
            if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                close();
            }
        };

        overlay.addEventListener("click", (e) => {
            if (e.target === overlay || e.target.closest("button")) close();
        });

        // Pause the auto-close while the pointer is over the card.
        const card = overlay.querySelector(".cq-agent");
        let remaining = AGENT_WAIT;
        let startedAt = performance.now();
        const arm = () => { startedAt = performance.now(); timer = setTimeout(close, remaining); };
        card.addEventListener("pointerenter", () => { clearTimeout(timer); remaining -= performance.now() - startedAt; });
        card.addEventListener("pointerleave", () => { if (!closed) arm(); });

        document.addEventListener("keydown", onKey, true);
        modal.appendChild(overlay);
        arm();

        overlay.querySelector("button")?.focus({ preventScroll: true });

        setTimeout(() => {
            if (closed) return;
            Sound.levelUp();
            const stage = overlay.querySelector(".cq-agent-stage") || card;
            const c = centerOf(stage);
            burst(c.x, c.y, { count: 14, colors: [tok("--primary"), tok("--accent"), tok("--cq-gold")], spread: 170 });
        }, 450);
    }


    /* =========================================================
       MISSION FLOW
       ========================================================= */

    function buildHud() {
        const head = $(".cq-quiz-head");
        const counter = $("#counter");
        if (!head || !counter || head.querySelector(".cq-hud-timer")) return;

        const timer = el("span", "cq-hud-chip cq-hud-timer", `${ICONS.clock}<b>00:00</b>`);
        timer.title = "Time on this question";
        const streak = el("span", "cq-hud-chip cq-hud-streak", `${ICONS.flame}<b>0</b>`);
        streak.title = "Current streak";
        const credits = el("span", "cq-hud-chip cq-hud-credits", `${ICONS.bulb}<b>0</b>`);
        credits.title = "Hint credits";

        head.insertBefore(timer, counter);
        head.insertBefore(streak, counter);
        head.insertBefore(credits, counter);
    }

    function setHud({ streak, credits } = {}) {
        if (Number.isFinite(streak)) {
            const chip = $(".cq-hud-streak");
            if (chip) {
                chip.querySelector("b").textContent = streak;
                chip.classList.toggle("is-hot", streak >= 3);
            }
        }
        if (Number.isFinite(credits)) {
            const chip = $(".cq-hud-credits b");
            if (chip) chip.textContent = credits;
        }
    }

    function buildSegments(total, startIndex) {
        $(".cq-segments")?.remove();
        const track = $(".cq-thin-track");
        if (!track) return;

        const bar = el("div", "cq-segments");
        bar.style.setProperty("--n", total);
        bar.setAttribute("aria-hidden", "true");

        for (let i = 0; i < total; i++) {
            const seg = el("span", "cq-seg");
            //if (i < startIndex) seg.classList.add("is-done");
            if (i < startIndex) {
                const earlier = mission?.results?.[i];
                seg.classList.add(earlier === true ? "is-right" : earlier === false ? "is-wrong" : "is-done");
            }
            bar.appendChild(seg);
        }

        track.insertAdjacentElement("afterend", bar);
    }

    function segment(i) {
        return $$(".cq-seg")[i];
    }

    function startTimer() {
        stopTimer();
        qStart = performance.now();
        qAnswered = false;
        const label = $(".cq-hud-timer b");
        if (label) label.textContent = "00:00";
        timerId = setInterval(() => {
            if (qAnswered || briefingOpen) return;
            if (label) label.textContent = formatTime(performance.now() - qStart);
        }, 250);
    }

    function stopTimer() {
        if (timerId) clearInterval(timerId);
        timerId = null;
    }

    /* ---------- Daily Challenge welcome ----------
       Before a Daily Challenge (and before its countdown), the player's character
       encourages them to keep their daily streak alive and wishes them luck.
       The message is one of three templates; the streak status is live. */

    const DAILY_MESSAGES = [
        "Every day counts! Complete the Daily Challenge every day to keep your streak alive. {n} days in a row earns you +{xp} bonus XP.",
        "Consistency is a cyber superpower. Show up daily, keep your streak burning, and every {n} consecutive days unlocks +{xp} bonus XP.",
        "Attackers never take a day off, and neither do defenders! Finish today's challenge to keep your streak going: {n} days in a row = +{xp} XP."
    ];

    const DAILY_LUCK = "Best of luck with today's Daily Challenge! You've got this. 🍀";

    function dailyStreakStatus(d) {
        const L = Number(d.dailyStreakLength) || 3;
        const xp = Number(d.dailyStreakBonus) || 0;
        const count = Number(d.dailyStreak?.count) || 0;
        const last = d.dailyStreak?.date || null;

        const day = (offset) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
        const doneToday = last === day(0);
        const alive = doneToday || last === day(1);

        const current = alive ? count : 0;              // streak before today's challenge
        const afterToday = doneToday ? count : current + 1;
        const inCycle = afterToday % L === 0 ? L : afterToday % L;   // pips lit after today
        const daysLeft = L - (afterToday % L || L);     // 0 = today completes a cycle

        // What the screen shows restarts after every completed cycle of L days
        // (the game's own streak count keeps growing; only the display resets).
        const shown = doneToday ? (count % L || L) : current % L;

        return { L, xp, current, shown, afterToday, inCycle, daysLeft, doneToday, alive };
    }

    function dailyWelcome(d, onDone) {
        if (!modal) { onDone(); return; }
        closeOverlays();
        briefingOpen = true;   // keeps the question timer stopped

        const st = dailyStreakStatus(d);
        const message = DAILY_MESSAGES[Math.floor(Math.random() * DAILY_MESSAGES.length)]
            .replace("{n}", st.L).replace("{xp}", st.xp);

        const chip = st.doneToday
            ? `✅ Today's challenge completed · 🔥 ${st.shown}-day streak`
            : st.shown > 0
                ? `🔥 ${st.shown}-day streak · keep it alive today!`
                : "🔥 Start a new streak today!";

        const reward = st.doneToday
            ? "Come back tomorrow to keep your streak going."
            : st.daysLeft === 0
                ? `Complete today's challenge to earn +${st.xp} bonus XP!`
                : `${st.daysLeft} more day${st.daysLeft === 1 ? "" : "s"} after today to your +${st.xp} XP bonus`;

        const overlay = el("div", "cq-overlay", `
            <div class="cq-agent cq-agent--daily" role="dialog" aria-modal="true" aria-labelledby="cqDailyTitle">
                <div class="cq-agent-stage" aria-hidden="true">
                    <img class="cq-agent-portrait" alt="" decoding="async">
                    <span class="cq-agent-scan"></span>
                </div>
                <div class="cq-agent-copy">
                    <div class="cq-agent-kicker">DAILY CHALLENGE</div>
                    <h3 id="cqDailyTitle">Ready for today's challenge?</h3>
                    <div class="cq-agent-title"></div>
                    <div class="cq-daily-streak">
                        <div class="cq-daily-pips" role="img"></div>
                        <span class="cq-daily-reward"></span>
                    </div>
                    <div class="cq-agent-talk" aria-live="polite"></div>
                    <div class="cq-agent-actions">
                        <button type="button">Start challenge ⚡</button>
                        <div class="cq-agent-timer" aria-hidden="true"><span></span></div>
                    </div>
                </div>
            </div>
        `);

        overlay.querySelector(".cq-agent-title").textContent = chip;
        overlay.querySelector(".cq-daily-reward").textContent = reward;

        // One pip per day of the streak cycle; today's pip pulses until it is earned.
        const pips = overlay.querySelector(".cq-daily-pips");
        pips.setAttribute("aria-label", `Daily streak: ${st.inCycle} of ${st.L} days in this cycle, including today`);
        for (let i = 1; i <= st.L; i++) {
            const pip = el("span", "cq-daily-pip");
            if (i < st.inCycle || (st.doneToday && i === st.inCycle)) pip.classList.add("is-done");
            else if (i === st.inCycle) pip.classList.add("is-today");
            if (i === st.L) pip.classList.add("is-reward");
            pips.appendChild(pip);
        }

        // The journey's own character (no name badge here)
        const role = d.role || currentRole();
        const img = overlay.querySelector(".cq-agent-portrait");
        const src = takeAgent(role);
        if (src) img.src = src;
        else overlay.querySelector(".cq-agent-stage").remove();

        renderTalk(overlay.querySelector(".cq-agent-talk"), [
            { text: message },
            { text: DAILY_LUCK, mission: true, tag: "GOOD LUCK" }
        ]);

        const WAIT = AGENT_TIME_QUOTES - 3000;   // two bubbles instead of three
        overlay.style.setProperty("--cq-agent-time", `${WAIT}ms`);

        let closed = false;
        let timer = 0;

        const close = () => {
            if (closed) return;
            closed = true;
            clearTimeout(timer);
            document.removeEventListener("keydown", onKey, true);
            overlay.classList.add("is-leaving");
            setTimeout(() => { overlay.remove(); onDone(); }, 280);
        };

        const onKey = (e) => {
            if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                close();
            }
        };

        overlay.addEventListener("click", (e) => {
            if (e.target === overlay || e.target.closest("button")) close();
        });

        // Pause the auto-continue while the pointer is over the card.
        const card = overlay.querySelector(".cq-agent");
        let remaining = WAIT;
        let startedAt = performance.now();
        const arm = () => { startedAt = performance.now(); timer = setTimeout(close, remaining); };
        card.addEventListener("pointerenter", () => { clearTimeout(timer); remaining -= performance.now() - startedAt; });
        card.addEventListener("pointerleave", () => { if (!closed) arm(); });

        document.addEventListener("keydown", onKey, true);
        modal.appendChild(overlay);
        arm();

        overlay.querySelector("button")?.focus({ preventScroll: true });
        setTimeout(() => { if (!closed) Sound.levelUp(); }, 450);
    }

    /* ---------- Mission briefing + countdown ---------- */

    function closeOverlays() {
        modal?.querySelectorAll(".cq-overlay").forEach(o => o.remove());
        briefingOpen = false;
    }

    function briefing(detail) {
        if (REDUCED) return;

        closeOverlays();
        briefingOpen = true;

        const title = detail.daily
            ? "Daily Challenge"
            : (detail.roleTitle || `${detail.rankName} mission`);

        const tag = detail.daily
            ? "DAILY CHALLENGE"
            : `${String(detail.rankName).toUpperCase()} · MISSION BRIEFING`;

        const mode = detail.practice ? "Practice mode · no XP" : "XP enabled";
        const remaining = detail.total - (detail.startIndex || 0);

        const R = 66;
        const C = 2 * Math.PI * R;

        const overlay = el("div", "cq-overlay", `
            <div class="cq-brief" role="status" aria-live="assertive">
                <span class="cq-brief-tag">${tag}</span>
                <h3></h3>
                <p>${remaining} question${remaining === 1 ? "" : "s"} · ${mode}</p>
                <div class="cq-count">
                    <svg viewBox="0 0 150 150" aria-hidden="true">
                        <circle class="track" cx="75" cy="75" r="${R}"/>
                        <circle class="bar" cx="75" cy="75" r="${R}"
                            stroke-dasharray="${C}" stroke-dashoffset="0"/>
                    </svg>
                    <span class="cq-count-num">3</span>
                </div>
                <small>CLICK OR PRESS ANY KEY TO SKIP</small>
            </div>
        `);
        overlay.querySelector("h3").textContent = title;
        modal.appendChild(overlay);

        const num = overlay.querySelector(".cq-count-num");
        const bar = overlay.querySelector(".bar");
        const steps = ["3", "2", "1", "GO"];
        let step = 0;
        let ended = false;
        let stepTimer;

        const finish = () => {
            if (ended) return;
            ended = true;
            clearTimeout(stepTimer);
            document.removeEventListener("keydown", onKey, true);
            overlay.classList.add("is-leaving");
            setTimeout(() => overlay.remove(), 280);
            briefingOpen = false;
            startTimer();
            $("#answers .answer")?.focus({ preventScroll: true });
        };

        const onKey = (e) => {
            if (e.key === "Escape") return; // let the modal close
            e.preventDefault();
            e.stopPropagation();
            finish();
        };

        const tick = () => {
            if (ended) return;
            num.textContent = steps[step];
            restartClass(num, "tick");
            bar.style.transition = step === 0 ? "none" : "stroke-dashoffset 0.6s cubic-bezier(.16,1,.3,1)";
            bar.style.strokeDashoffset = `${(C * step) / 3}`;

            if (steps[step] === "GO") {
                Sound.go();
                stepTimer = setTimeout(finish, 520);
                return;
            }

            Sound.tick();
            step++;
            stepTimer = setTimeout(tick, 680);
        };

        overlay.addEventListener("click", finish);
        document.addEventListener("keydown", onKey, true);
        setTimeout(tick, 380);
    }

    /* ---------- Per-question presentation ---------- */

    function decorateQuestion(detail) {
        const view = $("#question-view");
        const diff = $("#difficulty");
        if (diff) diff.dataset.level = String(detail.difficulty || "").toUpperCase();

        $$("#answers .answer").forEach((btn, i) => {
            btn.style.setProperty("--i", i);
            if (!btn.querySelector(".cq-kbd")) {
                const k = el("span", "cq-kbd", String.fromCharCode(65 + i));
                k.setAttribute("aria-hidden", "true");
                btn.appendChild(k);
            }
        });

        $(".cq-hint")?.classList.remove("cq-hint-used");

        if (view) {
            view.classList.remove("cq-q-leave");
            restartClass(view, "cq-q-enter");
        }
    }

    /* ---------- Animate the outgoing question before Next ---------- */

    function bindNextTransition() {
        root.addEventListener("click", (e) => {
            const next = e.target.closest && e.target.closest("#next");
            if (!next || next.disabled || bypassNext || REDUCED) return;

            e.stopPropagation();
            e.preventDefault();

            Sound.click();
            const view = $("#question-view");
            view?.classList.remove("cq-q-enter");
            view?.classList.add("cq-q-leave");

            setTimeout(() => {
                view?.classList.remove("cq-q-leave");
                bypassNext = true;
                next.click();
                bypassNext = false;
            }, 210);
        }, true);
    }


    /* =========================================================
       GAME EVENTS
       ========================================================= */

    function bindEvents() {

        root.addEventListener("cq:start", (e) => {
            const d = e.detail;
            mission = {
                total: d.total,
                results: new Array(d.total).fill(null),
                times: [],
                daily: d.daily,
                startIndex: d.startIndex || 0,
                bestStreakThisRun: 0
            };
            lastStreak = 0;
           
            // Resumed Daily Challenge: show the questions answered earlier today as right/wrong.
            (d.previousResults || []).forEach((ok, i) => { mission.results[i] = ok; });

            // Ready the player's portrait in case this mission ends in a rank-up.
            preloadAgent(d.role || currentRole());

            buildHud();
            buildSegments(d.total, d.startIndex || 0);
            clearResultExtras();

            // Daily Challenge: the character's welcome first, then the usual countdown.
            if (d.daily && !(d.startIndex > 0)) {
                dailyWelcome(d, () => {
                    briefingOpen = false;
                    if (REDUCED) {
                        startTimer();
                        $("#answers .answer")?.focus({ preventScroll: true });
                    } else {
                        briefing(d);
                    }
                });
            } else {
                briefing(d);
            }
        });

        root.addEventListener("cq:question", (e) => {
            const d = e.detail;
            if (!mission) return;

            $$(".cq-seg").forEach((seg, i) => seg.classList.toggle("is-active", i === d.index && !seg.classList.contains("is-right") && !seg.classList.contains("is-wrong")));
            setHud({ streak: d.streak, credits: d.credits });
            lastStreak = d.streak;
            decorateQuestion(d);

            if (!briefingOpen) startTimer();
            else stopTimer();
        });

        root.addEventListener("cq:pick", (e) => {
            const btn = $(`#answers [data-option="${e.detail.option}"]`);
            if (!btn) return;
            const c = centerOf(btn.querySelector(".letter") || btn);
            if (e.detail.correct) {
                Sound.select();
                burst(c.x, c.y, { count: 10, spread: 60 });
            } else {
                Sound.wrong();
            }
            pop(c.x, c.r.top, `${e.detail.remaining} more to pick`, "is-info");
        });

        root.addEventListener("cq:answer", (e) => {
            const d = e.detail;
            qAnswered = true;
            stopTimer();

            const elapsed = performance.now() - qStart;
            if (mission) {
                mission.results[d.index] = d.correct;
                mission.times.push(elapsed);
                if (d.streak > mission.bestStreakThisRun) mission.bestStreakThisRun = d.streak;
            }

            const seg = segment(d.index);
            if (seg) {
                seg.classList.remove("is-active");
                seg.classList.add(d.correct ? "is-right" : "is-wrong");
            }

            const panel = $("#quiz");
            const lastPicked = $(`#answers [data-option="${d.selected[d.selected.length - 1]}"]`);
            const anchor = lastPicked || $("#answers");
            const c = anchor ? centerOf(anchor) : { x: innerWidth / 2, y: innerHeight / 2, r: { top: innerHeight / 2 } };

            if (d.correct) {
                Sound.correct();
                restartClass(panel, "cq-flash-right");
                burst(c.x - c.r.width * 0.3 || c.x, c.y, { count: 22, colors: [tok("--cq-green"), tok("--primary"), tok("--cq-blue")], spread: 140 });
                pop(c.x, c.r.top, d.xp > 0 ? `+${d.xp} XP` : (d.eligible ? "Correct!" : "Correct · practice"));

                const isCombo = d.eligible && d.streak >= 3 && (d.streak === 3 || d.streak % 5 === 0);
                if (isCombo) {
                    setTimeout(() => { comboBanner(d.streak); Sound.combo(); }, 260);
                }
                if (d.creditEarned) {
                    setTimeout(() => { pop(c.x + 70, c.r.top - 10, "+1 HINT", "is-info"); Sound.coin(); }, 520);
                }
            } else {
                Sound.wrong();
                restartClass(panel, "cq-flash-wrong");
                burst(c.x, c.y, { count: 10, colors: [tok("--cq-red"), tok("--cq-pink")], spread: 70 });
                pop(c.x, c.r.top, lastStreak >= 3 && d.eligible ? "Streak lost" : "Miss", "is-miss");

                d.correctOptions.forEach(opt => {
                    const btn = $(`#answers [data-option="${opt}"]`);
                    btn?.classList.add("cq-reveal");
                });
            }

            setHud({ streak: d.streak });
            lastStreak = d.streak;

            // Speed + XP meta inside the feedback box.
            const feedback = $("#feedback");
            if (feedback && !feedback.querySelector(".cq-feedback-meta")) {
                const secs = elapsed / 1000;
                const speed = secs <= 6 ? "⚡ LIGHTNING" : secs <= 15 ? "🚀 QUICK" : "🧠 CONSIDERED";
                const meta = el("div", "cq-feedback-meta");
                meta.innerHTML = `<span>⏱ ${secs.toFixed(1)}s</span><span>${speed}</span>` +
                    (d.eligible && d.streak >= 2 ? `<span>🔥 ${d.streak} streak</span>` : "");
                feedback.appendChild(meta);
            }

            $("#next")?.focus({ preventScroll: true });
        });

        root.addEventListener("cq:hint", (e) => {
            Sound.zap();
            setHud({ credits: e.detail.credits });
            $(".cq-hint")?.classList.add("cq-hint-used");
            const hintBtn = $("#hint-button");
            if (hintBtn) {
                const c = centerOf(hintBtn);
                burst(c.x, c.y, { count: 12, colors: [tok("--cq-gold"), tok("--cq-orange")], spread: 70 });
                pop(c.x, c.r.top, "−1 credit", "is-info");
            }
        });

        root.addEventListener("cq:finish", (e) => {
            stopTimer();
            const d = e.detail;
            enhanceResult(d);
            addShareButton(d);
            Sound.finish(d.strong);
           
            /*
            if (d.rankUp) {
                setTimeout(() => rankUp(d), 2500);
            }*/

            if (d.rankUp) {
                // After any milestone banners (daily bonus, XP record) have been shown.
                setTimeout(function waitForBanners() {
                    if (milestoneBusy) setTimeout(waitForBanners, 250);
                    else rankUp(d);
                }, 2500);
            }
        });

        root.addEventListener("cq:milestone", (e) => milestoneBanner(e.detail || {}));

        root.addEventListener("cq:exit", () => {
            stopTimer();
            closeOverlays();
            mission = null;
        });
    }


    /* =========================================================
       RESULT SCREEN
       ========================================================= */

    function clearResultExtras() {
        $$(".cq-fx-added").forEach(n => n.remove());
    }

    function grade(pct) {
        if (pct >= 100) return "S";
        if (pct >= 80) return "A";
        if (pct >= 60) return "B";
        if (pct >= 40) return "C";
        return "D";
    }

    function enhanceResult(d) {
        const result = $("#result");
        if (!result) return;

        clearResultExtras();

        const pct = d.percentage;
        const R = 70;
        const C = 2 * Math.PI * R;

        // Grade ring
        const ring = el("div", "cq-ring cq-fx-added", `
            <svg viewBox="0 0 168 168" aria-hidden="true">
                <defs>
                    <linearGradient id="cqRingGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" style="stop-color: var(--primary)"/>
                        <stop offset="55%" style="stop-color: var(--cq-blue)"/>
                        <stop offset="100%" style="stop-color: var(--accent)"/>
                    </linearGradient>
                </defs>
                <circle class="track" cx="84" cy="84" r="${R}"/>
                <circle class="bar" cx="84" cy="84" r="${R}"
                    stroke-dasharray="${C}" stroke-dashoffset="${C}"/>
            </svg>
            <div class="cq-ring-center">
                <span class="cq-ring-grade">${grade(pct)}</span>
                <span class="cq-ring-pct">${pct}% accuracy</span>
            </div>
        `);
        ring.setAttribute("role", "img");
        ring.setAttribute("aria-label", `Grade ${grade(pct)}, ${pct}% accuracy`);

        // Stars
        const starsOn = d.perfect ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
        const stars = el("div", "cq-stars cq-fx-added");
        stars.setAttribute("aria-label", `${starsOn} of 3 stars`);
        for (let i = 0; i < 3; i++) {
            const s = el("span", `cq-star${i < starsOn ? " on" : ""}`, ICONS.star);
            s.style.setProperty("--i", i);
            stars.appendChild(s);
        }

        const overline = result.querySelector(".cq-overline");
        result.insertBefore(ring, overline);
        result.insertBefore(stars, overline);

        requestAnimationFrame(() => requestAnimationFrame(() => {
            const bar = ring.querySelector(".bar");
            bar.style.strokeDashoffset = `${C * (1 - pct / 100)}`;
        }));

        // Answer review strip
        if (mission) {
            const review = el("div", "cq-review cq-fx-added");
            review.setAttribute("aria-label", "Answer review");
            mission.results.forEach((r, i) => {
                const chip = el("span", r === true ? "r" : r === false ? "w" : "n", String(i + 1));
                chip.style.setProperty("--i", i);
                chip.title = r === true ? `Question ${i + 1}: correct` : r === false ? `Question ${i + 1}: incorrect` : `Question ${i + 1}: earlier session`;
                review.appendChild(chip);
            });
            $("#result-summary")?.insertAdjacentElement("afterend", review);

            // Extra stat: average answer time
            const stats = result.querySelector(".cq-result-stats");
            if (stats && mission.times.length) {
                const avg = mission.times.reduce((a, b) => a + b, 0) / mission.times.length / 1000;
                const box = el("div", "cq-fx-added", `<strong>${avg.toFixed(1)}s</strong><span>Avg time</span>`);
                stats.appendChild(box);
                stats.style.gridTemplateColumns = "repeat(4, minmax(0, 1fr))";
            }
        }

        // Count-ups
        countUp($("#result-score"), pct, { suffix: "%" });
        countUp($("#result-xp"), d.xp, { prefix: "+" });

        // Sparkle burst behind the ring for strong results
        if (d.strong) {
            setTimeout(() => {
                const c = centerOf(ring);
                burst(c.x, c.y, { count: 30, colors: [tok("--primary"), tok("--accent"), tok("--cq-gold"), tok("--cq-green")], spread: 190 });
            }, 900);
        }
    }


    /* =========================================================
       RANK-UP OVERLAY
       ========================================================= */

    // The player's pathway, from the game event or the saved progress.
    function currentRole(d) {
        if (d && d.role) return d.role;
        try { return JSON.parse(localStorage.getItem("cyberQuiz") || "{}").role || ""; }
        catch (e) { return ""; }
    }

    function rankUp(d) {
        if (!modal || !root.classList.contains("cq-in-mission")) return;
        closeOverlays();

        const role = currentRole(d);
        const heroSrc = takeAgent(role);

        const overlay = el("div", "cq-overlay", heroSrc ? `
            <div class="cq-rankup cq-rankup--hero" role="dialog" aria-modal="true" aria-labelledby="cqRankName">
                <div class="cq-rankup-stage" aria-hidden="true">
                    <div class="cq-rankup-rays"></div>
                    <img class="cq-rankup-hero" alt="" decoding="async">
                    <div class="cq-rankup-emblem">${d.newRankSvg || ""}</div>
                    <span class="cq-rankup-level">LEVEL ${d.newRankIndex + 1}</span>
                </div>
                <div class="cq-rankup-copy">
                    <div class="cq-rankup-kicker"></div>
                    <h3 id="cqRankName"></h3>
                    <div class="cq-rankup-promo"></div>
                    <p></p>
                    <div class="cq-rankup-actions">
                        <button type="button" class="cq-primary">Claim rank</button>
                        <button type="button" class="cq-share-inline" data-share>📣 Share</button>
                    </div>
                </div>
            </div>
        ` : `
            <div class="cq-rankup" role="dialog" aria-modal="true" aria-labelledby="cqRankName">
                <div class="cq-rankup-rays" aria-hidden="true"></div>
                <div class="cq-rankup-emblem">${d.newRankSvg || ""}</div>
                <div class="cq-rankup-kicker"></div>
                <h3 id="cqRankName"></h3>
                <p></p>
                <button type="button" class="cq-primary">Claim rank</button>
            </div>
        `);
        overlay.style.setProperty("--rc", d.newRankColor || "#2ee6d6");

        overlay.querySelector(".cq-rankup-kicker").textContent = d.prevRankName
            ? `${d.prevRankName.toUpperCase()} COMPLETE · LEVEL ${d.newRankIndex + 1} UNLOCKED`
            : `RANK UNLOCKED · LEVEL ${d.newRankIndex + 1}`;
        overlay.querySelector("h3").textContent = d.newRankName;

        // Promotion: previous career title -> new career title
        const promo = overlay.querySelector(".cq-rankup-promo");
        if (promo) {
            if (d.prevRankTitle && d.newRankTitle) {
                promo.innerHTML = '<span class="was"></span><svg class="arrow-icon"><use href="#icon-arrow-right"></use></svg><span class="now"></span>';
                promo.querySelector(".was").textContent = d.prevRankTitle;
                promo.querySelector(".now").textContent = d.newRankTitle;
            } else if (d.newRankTitle) {
                promo.innerHTML = '<span class="now"></span>';
                promo.querySelector(".now").textContent = d.newRankTitle;
            } else {
                promo.remove();
            }
        }

        const who = d.newRankTitle || "agent";
        overlay.querySelector("p").textContent = d.finalRank
            ? `Outstanding, ${who}! You've reached the highest rank in CyberQuizzy. Keep sharpening your skills and defend your title. 🏆`
            : d.prevRankName
                ? `Congratulations, ${who}! You've completed the ${d.prevRankName} rank. Tougher scenarios await at ${d.newRankName} level. Keep going, and good luck! 🍀`
                : `Congratulations, ${who}! Tougher scenarios await. Keep building your expertise. 🍀`;

        if (heroSrc) {
            const hero = overlay.querySelector(".cq-rankup-hero");
            hero.src = heroSrc;
            hero.addEventListener("error", () => hero.remove(), { once: true });
        }

        const close = () => {
            overlay.classList.add("is-leaving");
            setTimeout(() => overlay.remove(), 280);
        };

        overlay.addEventListener("click", (e) => {
            if (e.target.closest("[data-share]")) {
                overlay.remove();
                openShare(d);
                return;
            }
            if (e.target === overlay || e.target.closest("button")) close();
        });

        modal.appendChild(overlay);
        Sound.levelUp();

        const colours = [d.newRankColor || tok("--primary"), tok("--accent"), tok("--cq-gold")];

        // Burst when the emblem lands, and again as the character celebrates.
        setTimeout(() => {
            const emblem = overlay.querySelector(".cq-rankup-emblem");
            if (emblem) {
                const c = centerOf(emblem);
                burst(c.x, c.y, { count: 20, colors: colours, spread: 220 });
            }
        }, heroSrc ? 1150 : 500);

        if (heroSrc) {
            setTimeout(() => {
                const stage = overlay.querySelector(".cq-rankup-stage");
                if (!stage) return;
                const r = stage.getBoundingClientRect();
                burst(r.left + r.width * 0.3, r.top + r.height * 0.35, { count: 10, colors: colours, spread: 150 });
                burst(r.left + r.width * 0.7, r.top + r.height * 0.35, { count: 10, colors: colours, spread: 150 });
            }, 600);
        }

        overlay.querySelector("button")?.focus({ preventScroll: true });
    }


    /* =========================================================
       SHARE YOUR ACHIEVEMENT
       A 1200 × 630 image (the size social networks preview) with the
       player's character, rank, XP and accuracy, and a congratulation
       from the creator. Shared with the phone's share sheet when it
       supports images, otherwise downloaded, with links to post on
       LinkedIn, X, Facebook or WhatsApp and a ready-made message.
       ========================================================= */

    //const SHARE_URL = "https://micdejc.github.io/#cyberquizzy";
    const SHARE_URL = "https://micdejc.github.io/cyberquizzy.html";
    const SHARE_CREATOR = "Michael Tchuindjang";
    const SHARE_TAG = "#CyberQuizzyChallenge";
    const SHARE_DISCLAIMER = "Disclaimer: These levels are learning milestones, not professional certifications.";

    function shareFacts(d) {
        const rankName = d.newRankName || "";
        const title = d.newRankTitle || rankName;
        const xp = Number.isFinite(d.totalXP) ? d.totalXP
            : Number(($("#xp")?.textContent || "0").replace(/\D/g, "")) || 0;
        // Overall accuracy across all questions answered (falls back to the dashboard figure)
        const pct = Number.isFinite(d.overallAccuracy) ? d.overallAccuracy
            : Number(($("#hero-accuracy")?.textContent || "0").replace(/\D/g, "")) || 0;
        
        // Overall correct answers out of all questions answered
        const correct = Number.isFinite(d.overallCorrect) ? d.overallCorrect
            : Number(($("#hero-correct")?.textContent || "0").replace(/\D/g, "")) || 0;
        const answered = Number.isFinite(d.overallAnswered) ? d.overallAnswered : null;
        return { rankName, title, xp, pct, correct, answered, rankUp: !!d.rankUp, daily: !!d.daily,
        //return { rankName, title, xp, pct, rankUp: !!d.rankUp, daily: !!d.daily,
                 color: /^#[0-9a-f]{6}$/i.test(d.newRankColor || "") ? d.newRankColor : "#2ee6d6" };
    }

    function shareMessage(f) {
        const head = f.rankUp
            ? `🏆 I just reached ${f.rankName} level on CyberQuizzy as a ${f.title}, with ${f.xp} XP and ${f.pct}% overall accuracy!`
            : `🛡️ I'm a ${f.title} on CyberQuizzy with ${f.xp} XP and ${f.pct}% overall accuracy!`;
        return `${head}\n\nThink you can beat me? Join the ${SHARE_TAG} 👉 ${SHARE_URL}\n\n#Cybersecurity #CyberQuizzy`;
    }

    function addShareButton(d) {
        const cont = $("#continue");
        if (!cont) return;
        const btn = el("button", "cq-share-btn cq-fx-added", "📣 Share my achievement");
        btn.type = "button";
        btn.addEventListener("click", () => openShare(d));
        cont.insertAdjacentElement("beforebegin", btn);
    }

    function loadImage(src) {
        return new Promise((resolve) => {
            if (!src) return resolve(null);
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = src;
        });
    }

    function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    // Wraps text into lines that fit maxWidth; returns the y after the last line.
    function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
        const words = text.split(" ");
        let line = "";
        let lines = 0;
        for (let i = 0; i < words.length; i++) {
            const test = line ? `${line} ${words[i]}` : words[i];
            if (ctx.measureText(test).width > maxWidth && line) {
                ctx.fillText(line, x, y);
                y += lineHeight;
                line = words[i];
                if (++lines >= maxLines - 1) {
                    const rest = words.slice(i).join(" ");
                    let last = rest;
                    while (ctx.measureText(last + "…").width > maxWidth && last.length) last = last.slice(0, -1);
                    ctx.fillText(last === rest ? rest : last + "…", x, y);
                    return y + lineHeight;
                }
            } else line = test;
        }
        if (line) { ctx.fillText(line, x, y); y += lineHeight; }
        return y;
    }

    async function drawShareCard(d) {
        const f = shareFacts(d);
        const W = 1200, H = 630;
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");

        try { await document.fonts?.ready; } catch (e) { /* fonts optional */ }
        const SANS = '"Space Grotesk", "Inter", "Segoe UI", Arial, sans-serif';
        const BODY = '"Inter", "Segoe UI", Arial, sans-serif';
        const MONO = '"JetBrains Mono", Consolas, monospace';

        // Background: deep navy, grid, glow in the rank colour
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, "#060a14");
        bg.addColorStop(1, "#0d1830");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.strokeStyle = "rgba(46, 230, 214, 0.06)";
        ctx.lineWidth = 1;
        for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

        const glow = ctx.createRadialGradient(250, 330, 20, 250, 330, 330);
        glow.addColorStop(0, f.color + "66");
        glow.addColorStop(1, "transparent");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 600, H);

        // Character, standing on the left
        const role = d.role || currentRole();
        const portrait = await loadImage(savedAgent(role) || pickAgent(role));
        ctx.strokeStyle = f.color;
        ctx.globalAlpha = 0.5;
        ctx.setLineDash([10, 10]);
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(250, 330, 215, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        if (portrait) {
            // Fit within the left half: 560 px tall, or narrower for wide poses
            let ph = 560;
            let pw = portrait.width * (ph / portrait.height);
            if (pw > 500) { ph *= 500 / pw; pw = 500; }
            const px = 250 - pw / 2;
            ctx.save();
            ctx.shadowColor = f.color;
            ctx.shadowBlur = 30;
            ctx.drawImage(portrait, px, H - ph, pw, ph);
            ctx.restore();
        }

        // Right column
        const X = 530, RW = 620;
        let y = 70;

        ctx.fillStyle = "#2ee6d6";
        ctx.font = `700 22px ${MONO}`;
        ctx.fillText("CYBERQUIZZY", X, y);
        ctx.fillStyle = "rgba(234, 255, 253, 0.55)";
        ctx.font = `500 22px ${MONO}`;
        //ctx.fillText(f.rankUp ? " · RANK ACHIEVED" : f.daily ? " · DAILY CHALLENGE" : " · MISSION COMPLETE",
        ctx.fillText(f.rankUp ? " · RANK ACHIEVED" : " · MY PROGRESS",
            X + ctx.measureText("CYBERQUIZZY").width + 4, y);

        y += 70;
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 60px ${SANS}`;
        ctx.fillText(f.rankName || "CyberQuizzy", X, y);

        // Career title pill
        y += 22;
        ctx.font = `700 24px ${BODY}`;
        const pillW = Math.min(RW, ctx.measureText(f.title).width + 40);
        roundRect(ctx, X, y, pillW, 44, 22);
        const pill = ctx.createLinearGradient(X, y, X + pillW, y);
        pill.addColorStop(0, "#2ee6d6");
        pill.addColorStop(1, "#7c5cff");
        ctx.fillStyle = pill;
        ctx.fill();
        ctx.fillStyle = "#06121a";
        ctx.fillText(f.title, X + 20, y + 30, RW - 40);

        // Stats
        y += 74;
        /* const stats = [
            [`${f.xp}`, "TOTAL XP"],
            [`${f.pct}%`, "OVERALL ACCURACY"]
        ];
        const bw = (RW - 16) / 2; */
        const stats = [
            [`${f.xp}`, "TOTAL XP"],
            [f.answered != null ? `${f.correct}/${f.answered}` : `${f.correct}`, "CORRECT"],
            [`${f.pct}%`, "ACCURACY"]
        ];
        const bw = (RW - 2 * 16) / 3;
        stats.forEach(([value, label], i) => {
            const bx = X + i * (bw + 16);
            roundRect(ctx, bx, y, bw, 104, 16);
            ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
            ctx.fill();
            ctx.strokeStyle = "rgba(46, 230, 214, 0.35)";
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.font = `700 40px ${SANS}`;
            ctx.fillText(value, bx + 20, y + 54, bw - 40);
            ctx.fillStyle = "#7af5ea";
            ctx.font = `600 16px ${MONO}`;
            ctx.fillText(label, bx + 20, y + 84);
        });

        // Congratulation from the creator
        y += 136;
        const congrats = f.rankUp
            ? `Congratulations on reaching ${f.rankName}! Your skills are making the digital world safer. Keep going!`
            : `Congratulations, ${f.title}! Every mission makes you a stronger defender. Keep climbing!`;
        roundRect(ctx, X, y, RW, 150, 18);
        ctx.fillStyle = "rgba(255, 210, 92, 0.08)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 210, 92, 0.5)";
        ctx.stroke();
        ctx.fillStyle = "#fff6dc";
        ctx.font = `600 23px ${BODY}`;
        const after = wrapText(ctx, `“${congrats}”`, X + 22, y + 40, RW - 44, 31, 3);
        ctx.fillStyle = "#ffd25c";
        ctx.font = `700 19px ${BODY}`;
        ctx.fillText(`— ${SHARE_CREATOR}, Creator of CyberQuizzy`, X + 22, Math.min(after + 6, y + 134));

        // Disclaimer
        ctx.fillStyle = "rgba(234, 255, 253, 0.55)";
        ctx.font = `italic 500 16px ${BODY}`;
        ctx.fillText(SHARE_DISCLAIMER, X, y + 182, RW);
        // Footer
        ctx.fillStyle = "rgba(234, 255, 253, 0.8)";
        ctx.font = `700 22px ${BODY}`;
        ctx.fillText(`Join the ${SHARE_TAG}`, X, H - 30);
        ctx.fillStyle = "#2ee6d6";
        ctx.font = `600 20px ${MONO}`;
        const site = "micdejc.github.io";
        ctx.fillText(site, X + RW - ctx.measureText(site).width, H - 30);

        return canvas;
    }

    async function openShare(d) {
        if (!modal) return;
        closeOverlays();

        const f = shareFacts(d);
        const message = shareMessage(f);
        const enc = encodeURIComponent;

        const overlay = el("div", "cq-overlay", `
            <div class="cq-share" role="dialog" aria-modal="true" aria-labelledby="cqShareTitle">
                <button type="button" class="cq-share-close" aria-label="Close">&times;</button>
                <div class="cq-agent-kicker">SHARE YOUR ACHIEVEMENT</div>
                <h3 id="cqShareTitle">Challenge your network 🚀</h3>
                <div class="cq-share-preview"><span>Creating your card…</span></div>
                <label class="cq-share-label" for="cqShareText">Your post</label>
                <textarea id="cqShareText" class="cq-share-text" rows="4" readonly></textarea>
                <div class="cq-share-actions">
                    <button type="button" class="cq-share-main" data-act="native" hidden>📤 Share…</button>
                    <button type="button" data-act="download">⬇️ Download image</button>
                    <button type="button" data-act="copy">📋 Copy post</button>
                </div>
                <div class="cq-share-networks">
                    <a data-net="linkedin" target="_blank" rel="noopener">LinkedIn</a>
                    <a data-net="x" target="_blank" rel="noopener">X</a>
                    <a data-net="facebook" target="_blank" rel="noopener">Facebook</a>
                    <a data-net="whatsapp" target="_blank" rel="noopener">WhatsApp</a>
                </div>
                <p class="cq-share-tip">Tip: download the image, then add it to your post along with the message.</p>
            </div>
        `);

        overlay.querySelector("textarea").value = message;

        const links = {
            linkedin: `https://www.linkedin.com/feed/?shareActive=true&text=${enc(message)}`,
            x: `https://twitter.com/intent/tweet?text=${enc(message)}`,
            facebook: `https://www.facebook.com/sharer/sharer.php?u=${enc(SHARE_URL)}`,
            whatsapp: `https://wa.me/?text=${enc(message)}`
        };
        overlay.querySelectorAll("[data-net]").forEach(a => { a.href = links[a.dataset.net]; });

        let file = null;
        let objectUrl = "";

        const close = () => {
            document.removeEventListener("keydown", onKey, true);
            overlay.classList.add("is-leaving");
            setTimeout(() => { overlay.remove(); if (objectUrl) URL.revokeObjectURL(objectUrl); }, 280);
        };
        const onKey = (e) => {
            if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
        };

        const status = (button, text) => {
            const original = button.dataset.label || button.textContent;
            button.dataset.label = original;
            button.textContent = text;
            setTimeout(() => { button.textContent = original; }, 1800);
        };

        overlay.addEventListener("click", async (e) => {
            if (e.target === overlay || e.target.closest(".cq-share-close")) { close(); return; }
            const act = e.target.closest("[data-act]")?.dataset.act;
            const button = e.target.closest("button");
            if (!act) return;

            if (act === "copy") {
                try { await navigator.clipboard.writeText(message); status(button, "✅ Copied"); }
                catch (err) { overlay.querySelector("textarea").select(); status(button, "Select and copy"); }
            }
            if (act === "download" && objectUrl) {
                const a = document.createElement("a");
                a.href = objectUrl;
                a.download = "cyberquizzy-achievement.png";
                document.body.appendChild(a);
                a.click();
                a.remove();
                status(button, "✅ Downloaded");
            }
            if (act === "native" && file) {
                try {
                    await navigator.share({ files: [file], text: message, title: "CyberQuizzy" });
                } catch (err) { /* cancelled */ }
            }
        });

        document.addEventListener("keydown", onKey, true);
        modal.appendChild(overlay);
        overlay.querySelector(".cq-share-close").focus({ preventScroll: true });

        // Draw the card, then show it and enable sharing
        try {
            const canvas = await drawShareCard(d);
            const blob = await new Promise(r => canvas.toBlob(r, "image/png"));
            if (!blob) throw new Error("no image");
            objectUrl = URL.createObjectURL(blob);
            file = new File([blob], "cyberquizzy-achievement.png", { type: "image/png" });

            const preview = overlay.querySelector(".cq-share-preview");
            preview.innerHTML = "";
            const img = el("img");
            img.src = objectUrl;
            img.alt = `CyberQuizzy achievement card: ${f.rankName}, ${f.title}, ${f.xp} XP, ${f.pct}% overall accuracy`;
            preview.appendChild(img);

            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                overlay.querySelector('[data-act="native"]').hidden = false;
            }
        } catch (err) {
            overlay.querySelector(".cq-share-preview").textContent = "The image could not be created, but you can still share the post.";
            overlay.querySelector('[data-act="download"]').hidden = true;
        }
    }


    /* =========================================================
       KEYBOARD SHORTCUTS
       ========================================================= */

    function bindKeyboard() {
        document.addEventListener("keydown", (e) => {
            if (!modal?.classList.contains("is-open")) return;
            if (!root.classList.contains("cq-in-mission") || briefingOpen) return;
            if (e.ctrlKey || e.metaKey || e.altKey) return;

            const tag = (e.target.tagName || "").toLowerCase();
            if (tag === "input" || tag === "textarea" || tag === "select") return;
            if (modal.querySelector(".cq-overlay")) return;

            const questionVisible = !$("#question-view")?.classList.contains("hidden");
            const key = e.key.toLowerCase();

            if (questionVisible) {
                let idx = -1;
                if (/^[a-e]$/.test(key)) idx = key.charCodeAt(0) - 97;
                else if (/^[1-5]$/.test(key)) idx = Number(key) - 1;

                if (idx >= 0) {
                    const btn = $$("#answers .answer")[idx];
                    if (btn && !btn.disabled) {
                        e.preventDefault();
                        btn.click();
                    }
                    return;
                }

                if (key === "h") {
                    const hint = $("#hint-button");
                    if (hint && !hint.disabled) {
                        e.preventDefault();
                        hint.click();
                    }
                    return;
                }
            }

            if (key === "enter" || key === "arrowright") {
                // Let Enter activate a focused button natively.
                if (key === "enter" && tag === "button" && e.target.id !== "next") return;

                const target = questionVisible ? $("#next") : $("#continue");
                if (target && !target.disabled && (questionVisible || key === "enter")) {
                    e.preventDefault();
                    target.click();
                }
            }
        });
    }


    /* =========================================================
       BOOT — wait for the component to be injected by main.js
       ========================================================= */

    function tryBoot() {
        const found = document.getElementById("cyberquiz-root");
        if (!found || found.dataset.fxReady === "true") return !!found;
        root = found;
        root.dataset.fxReady = "true";
        setup();
        return true;
    }

    function boot() {
        if (tryBoot()) return;
        const observer = new MutationObserver(() => {
            if (tryBoot()) observer.disconnect();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }

})();
