import { displayDailyTip } from './daily-tips.js';

/* The 5000-question bank (js/questions.js, about 840 KB compressed) is loaded
   only when it is needed: when CyberQuizzy opens, or at the latest when a
   mission starts. This keeps it out of the main page load. */
let questionBankPromise = null;

function loadQuestionBank() {
    if (window.CYBERQUIZ_QUESTIONS) return Promise.resolve();
    if (questionBankPromise) return questionBankPromise;

    questionBankPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'js/questions.js';
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => {
            questionBankPromise = null;   // allow a retry
            script.remove();
            reject(new Error('Question bank failed to load'));
        };
        document.head.appendChild(script);
    });

    return questionBankPromise;
}

export function initCyberQuiz() {
    'use strict';

    /* =====================================================
       1. CONFIGURATION
       ===================================================== */

    const root = document.getElementById('cyberquiz-root');

    if (!root) {
        console.warn('CyberQuizzy root was not found.');
        return;
    }

    if (root.dataset.initialised === 'true') {
        return;
    }

    root.dataset.initialised = 'true';

    // Find elements belonging to CyberQuizzy only.
    const $ = id => root.querySelector(`#${id}`);

    // Broadcast game events for the visual/sound layer (js/cyberquiz-fx.js).
    // Listeners only react; they never change scores or progress.
    const emit = (name, detail = {}) => {
        try {
            root.dispatchEvent(new CustomEvent(`cq:${name}`, { detail }));
        } catch (error) {
            console.warn('[CyberQuizzy] event error', error);
        }
    };

    // True in the new design, where js/cyberquiz-fx.js shows its own rank-up screen
    // and celebrations. The classic design keeps the toasts and confetti.
    const fxHandlesCelebrations = () => root.classList.contains('cq-fx');

    // ========================================
    // AVAILABLE CAREER ROLES
    // ========================================
    
    const CAREER_ROLES = [
        'generalist',
        'soc',
        'pentest',
        'grc',
        'security-engineering',
        'cloud-security',
        'digital-forensics'
    ];

    //const ROLE = CAREER_ROLES[0];
    //const ROLE = null;

    const CORRECT_MESSAGES = [
            'Correct!',
            'Well done!',
            'Excellent!',
            'Brilliant!',
            'Spot on!',
            'Great job!',
            'Fantastic!',
            'Superb!',
            'You got it!',
            'Perfect!'
    ];
    const INCORRECT_MESSAGES = [
            'Incorrect.',
            'Not quite.',
            'Not this time.',
            'Not quite right!',
            'That’s not it!',
            'A miss this time!',
            'Nope!',
            'Not quite there!',
            'Wrong pick!',
            'Missed it!'
    ];
    
    
    // For each rank, we have the most common job titles that the data bank support.
    const RANKS = [
    {
        name: 'Associate',
        //min: 0,
        //max: 600,
        min: 0,
        max: 1000,
        sub: 'Security fundamentals',
        skill: 'learned the foundations and demonstrated basic security awareness.',
        color: '#38c8ff',
        icon: '◈',
        svg: 
        `
        <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
                <linearGradient id="associateBadge" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#37d5ff"/>
                    <stop offset="48%" stop-color="#0876df"/>
                    <stop offset="100%" stop-color="#102e70"/>
                </linearGradient>
            </defs>
            <path d="M40 3 L72 21 L72 59 L40 77 L8 59 L8 21 Z"
                fill="#082d68" stroke="#0755a7" stroke-width="2"/>
            <path d="M40 6 L69 23 L69 57 L40 74 L11 57 L11 23 Z"
                fill="url(#associateBadge)" stroke="#70dfff" stroke-width="2.5"/>
            <path d="M40 12 L63 26 L63 54 L40 68 L17 54 L17 26 Z"
                fill="none" stroke="#b5efff" stroke-width="1.5" opacity=".85"/>
            <path d="M40 22 L57 40 L40 58 L23 40 Z"
                fill="none" stroke="#fff" stroke-width="4"/>
            <path d="M40 31 L49 40 L40 49 L31 40 Z"
                fill="none" stroke="#fff" stroke-width="3"/>
        </svg>`,
        careerOverview: 'Build foundational cybersecurity knowledge and develop the awareness needed to support security operations, testing, risk management, engineering and cloud protection.',

        careerPaths: [
            {
                role: 'soc',
                name: 'Security Operations',
                title: 'Junior SOC Analyst',
                description: 'Identify basic security alerts, recognise suspicious activity and understand fundamental incident reporting.'
            },
            {
                role: 'pentest',
                name: 'Penetration Testing',
                title: 'Junior Penetration Tester',
                description: 'Understand basic vulnerability concepts, security testing principles and responsible testing practices.'
            },
            {
                role: 'grc',
                name: 'Governance, Risk and Compliance',
                title: 'Junior GRC Analyst',
                description: 'Understand security policies, basic risk concepts, compliance requirements and information security controls.'
            },
            {
                role: 'security-engineering',
                name: 'Security Engineering',
                title: 'Junior Security Engineer',
                description: 'Understand fundamental security controls, system hardening, access management and secure configuration.'
            },
            {
                role: 'cloud-security',
                name: 'Cloud Security',
                title: 'Junior Cloud Security Analyst',
                description: 'Understand cloud security fundamentals, shared responsibility, identity management and basic cloud risks.'
            },
            {
                role: 'digital-forensics',
                name: 'Digital Forensics',
                title: 'Junior Digital Forensics Analyst',
                description: 'Develop foundational skills in digital evidence identification, preservation, acquisition and basic forensic examination.'
            },
            {
                role: 'generalist',
                name: 'Cybersecurity Generalist',
                title: 'Junior Cybersecurity Consultant',
                description: 'Develop broad cybersecurity foundations across networking, operating systems, access management and security awareness.'
            }
        ]
    },
    {
        name: 'Professional',
        //min: 600,
        //max: 1800,
        min: 1000,
        max: 2500,
        sub: 'Operational security',
        skill: 'developed operational knowledge and demonstrated the ability to handle routine security tasks.',
        color: '#43e5a4',
        icon: '⬢',
        svg:
        `
        <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
                <linearGradient id="professionalBadge" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#36f0b0"/>
                    <stop offset="48%" stop-color="#009b72"/>
                    <stop offset="100%" stop-color="#073d3b"/>
                </linearGradient>
            </defs>
            <path d="M40 3 L72 21 L72 59 L40 77 L8 59 L8 21 Z"
                fill="#06443e" stroke="#087e69" stroke-width="2"/>
            <path d="M40 6 L69 23 L69 57 L40 74 L11 57 L11 23 Z"
                fill="url(#professionalBadge)" stroke="#75ffd0" stroke-width="2.5"/>
            <path d="M40 12 L63 26 L63 54 L40 68 L17 54 L17 26 Z"
                fill="none" stroke="#b4ffe4" stroke-width="1.5" opacity=".8"/>
            <path d="M40 23 L56 31.5 L56 48.5 L40 57 L24 48.5 L24 31.5 Z"
                fill="#fff"/>
        </svg>`,

        careerOverview: 'Apply security knowledge to routine operational tasks, investigate common threats and support technical security and compliance activities.',

        careerPaths: [
            {
                role: 'soc',
                name: 'Security Operations',
                title: 'SOC Analyst (Tier 1)',
                description: 'Triage security alerts, investigate suspicious events, analyse basic logs and follow incident response playbooks.'
            },
            {
                role: 'pentest',
                name: 'Penetration Testing',
                title: 'Penetration Tester',
                description: 'Perform authorised vulnerability assessments, use common testing tools and document security weaknesses.'
            },
            {
                role: 'grc',
                name: 'Governance, Risk and Compliance',
                title: 'GRC Analyst',
                description: 'Conduct basic risk assessments, support audits, review security controls and assess compliance requirements.'
            },
            {
                role: 'security-engineering',
                name: 'Security Engineering',
                title: 'Security Engineer',
                description: 'Implement security controls, investigate technical issues and support endpoint, network and application security.'
            },
            {
                role: 'cloud-security',
                name: 'Cloud Security',
                title: 'Cloud Security Engineer',
                description: 'Configure cloud security controls, review permissions, monitor cloud environments and address common misconfigurations.'
            },
            {
                role: 'digital-forensics',
                name: 'Digital Forensics',
                title: 'Digital Forensics Analyst',
                description: 'Conduct forensic examinations, analyse digital artefacts, investigate incidents and document findings using established forensic procedures.'
            },
            {
                role: 'generalist',
                name: 'Cybersecurity Generalist',
                title: 'Cybersecurity Consultant',
                description: 'Apply broad cybersecurity knowledge across vulnerability management, network security, identity and access management, risk awareness and security compliance.'
            }
        ]
    },
    {
        name: 'Practitioner',
        //min: 1800,
        //max: 4000,
        min: 2500,
        max: 4500,
        sub: 'Hands-on investigation',
        skill: 'demonstrated practical investigation, technical assessment and problem-solving skills.',
        color: '#8b9cff',
        icon: '✥',
        svg:
        `
        <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
                <linearGradient id="practitionerBadge" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#a9a5ff"/>
                    <stop offset="48%" stop-color="#5145db"/>
                    <stop offset="100%" stop-color="#211b78"/>
                </linearGradient>
            </defs>
            <path d="M40 3 L72 21 L72 59 L40 77 L8 59 L8 21 Z"
                fill="#29216e" stroke="#5145c5" stroke-width="2"/>
            <path d="M40 6 L69 23 L69 57 L40 74 L11 57 L11 23 Z"
                fill="url(#practitionerBadge)" stroke="#bcb8ff" stroke-width="2.5"/>
            <path d="M40 12 L63 26 L63 54 L40 68 L17 54 L17 26 Z"
                fill="none" stroke="#e1ddff" stroke-width="1.5" opacity=".8"/>
            <circle cx="40" cy="40" r="14" fill="none"
                stroke="#fff" stroke-width="3"/>
            <path d="M40 17 V30 M40 50 V63 M17 40 H30 M50 40 H63"
                stroke="#fff" stroke-width="3" stroke-linecap="round"/>
            <circle cx="40" cy="40" r="4" fill="#fff"/>
        </svg>`,
        careerOverview: 'Demonstrate practical technical capability, independently investigate security problems and assess weaknesses across complex environments.',

        careerPaths: [
            {
                role: 'soc',
                name: 'Security Operations',
                title: 'SOC Analyst (Tier 2)',
                description: 'Correlate security events, investigate complex incidents, analyse attack behaviour and coordinate containment activities.'
            },
            {
                role: 'pentest',
                name: 'Penetration Testing',
                title: 'Senior Penetration Tester',
                description: 'Conduct advanced penetration tests, chain vulnerabilities, evaluate exploitation paths and communicate technical findings.'
            },
            {
                role: 'grc',
                name: 'Governance, Risk and Compliance',
                title: 'Senior GRC Analyst',
                description: 'Evaluate organisational risks, assess control effectiveness, manage audit findings and recommend risk treatments.'
            },
            {
                role: 'security-engineering',
                name: 'Security Engineering',
                title: 'Senior Security Engineer',
                description: 'Design and implement security solutions, investigate complex weaknesses and improve security across infrastructure and applications.'
            },
            {
                role: 'cloud-security',
                name: 'Cloud Security',
                title: 'Senior Cloud Security Engineer',
                description: 'Assess cloud architecture, investigate complex misconfigurations and implement identity, network and workload protections.'
            },
            {
                role: 'digital-forensics',
                name: 'Digital Forensics',
                title: 'Senior Digital Forensics Analyst',
                description: 'Lead complex forensic examinations, correlate evidence across multiple sources and reconstruct sophisticated cyber incidents.'
            },
            {
                role: 'generalist',
                name: 'Cybersecurity Generalist',
                title: 'Senior Cybersecurity Consultant',
                description: 'Independently investigate security issues, assess vulnerabilities, analyse threats, evaluate security controls and coordinate practical security improvements.'
            }
        ]
    },
    {
        name: 'Architect',
        //min: 4000,
        //max: 7200,
        min: 4500,
        max: 7500,
        sub: 'Designing secure systems',
        skill: 'demonstrated the ability to connect technical security controls with organisational risks and governance.',
        color: '#ffbf57',
        icon: '⛨',
        svg:
        `
        <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
                <linearGradient id="architectBadge" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#ffe18a"/>
                    <stop offset="48%" stop-color="#c58a16"/>
                    <stop offset="100%" stop-color="#66370b"/>
                </linearGradient>
            </defs>
            <path d="M40 3 L72 17 L72 48 Q70 64 40 77 Q10 64 8 48 L8 17 Z"
                fill="#633c12" stroke="#a16a13" stroke-width="2"/>
            <path d="M40 6 L69 19 L69 47 Q67 62 40 73 Q13 62 11 47 L11 19 Z"
                fill="url(#architectBadge)" stroke="#ffe8a8" stroke-width="2.5"/>
            <path d="M40 13 L62 23 L62 46 Q60 58 40 67 Q20 58 18 46 L18 23 Z"
                fill="none" stroke="#fff0c8" stroke-width="1.5" opacity=".85"/>
            <path d="M40 23 V53 M25 38 H55"
                stroke="#fff" stroke-width="7" stroke-linecap="square"/>
            <path d="M40 23 V53 M25 38 H55"
                stroke="#fff" stroke-width="3" stroke-linecap="square"/>
        </svg>`,
        careerOverview: 'Design and integrate security capabilities, make informed architectural decisions and align technical controls with organisational risk.',

        careerPaths: [
            {
                role: 'soc',
                name: 'Security Operations',
                title: 'SOC Lead',
                description: 'Coordinate complex incident investigations, improve detection engineering and oversee security monitoring capabilities.'
            },
            {
                role: 'pentest',
                name: 'Penetration Testing',
                title: 'Lead Penetration Tester',
                description: 'Lead complex security assessments, develop testing strategies, evaluate attack paths and guide remediation priorities.'
            },
            {
                role: 'grc',
                name: 'Governance, Risk and Compliance',
                title: 'GRC Manager',
                description: 'Oversee governance programmes, manage enterprise risk, coordinate compliance activities and evaluate control frameworks.'
            },
            {
                role: 'security-engineering',
                name: 'Security Engineering',
                title: 'Lead Security Engineer',
                description: 'Lead security architecture and engineering initiatives, integrate security controls and establish secure design principles.'
            },
            {
                role: 'cloud-security',
                name: 'Cloud Security',
                title: 'Cloud Security Architect',
                description: 'Design secure cloud architectures, establish cloud governance and integrate identity, network and workload security controls.'
            },
            {
                role: 'digital-forensics',
                name: 'Digital Forensics',
                title: 'Digital Forensics Lead',
                description: 'Lead forensic investigations, establish examination methodologies, oversee evidence handling and coordinate complex investigative activities.'
            },
            {
                role: 'generalist',
                name: 'Cybersecurity Generalist',
                title: 'Lead Cybersecurity Consultant',
                description: 'Integrate security capabilities across technical and organisational domains, evaluate complex risks and coordinate security initiatives.'
            }
        ]
    },
    {
        name: 'Expert',
        //min: 7200,
        //max: Infinity,
        min: 7500,
        max: Infinity,
        sub: 'Strategic security judgement',
        skill: 'reached the highest career rank through sustained performance and strategic security judgement.',
        color: '#ff7da9',
        icon: '✪',
        svg:
        `
        <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
                <linearGradient id="expertBadge" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#ff9ab9"/>
                    <stop offset="48%" stop-color="#ed326b"/>
                    <stop offset="100%" stop-color="#83153e"/>
                </linearGradient>
            </defs>
            <circle cx="40" cy="40" r="37" fill="#79153e"
                stroke="#a82050" stroke-width="2"/>
            <circle cx="40" cy="38" r="34"
                fill="url(#expertBadge)" stroke="#ffabc5" stroke-width="2.5"/>
            <circle cx="40" cy="38" r="27"
                fill="none" stroke="#ffd0df" stroke-width="1.5" opacity=".85"/>
            <path d="M40 16 L46 32 H63 L49 42 L54 59 L40 49 L26 59 L31 42 L17 32 H34 Z"
                fill="#fff" stroke="#fff" stroke-width="1"
                stroke-linejoin="round"/>
        </svg>`,
        
        careerOverview: 'Demonstrate strategic cybersecurity leadership, shape organisational security direction and make high-impact decisions across complex environments.',

        careerPaths: [
            {
                role: 'soc',
                name: 'Security Operations',
                title: 'Head of Security Operations',
                description: 'Set SOC strategy, oversee incident response capabilities, establish detection priorities and lead operational security teams.'
            },
            {
                role: 'pentest',
                name: 'Penetration Testing',
                title: 'Principal Penetration Tester / Red Team Lead',
                description: 'Define adversarial testing strategies, lead advanced red-team operations and advise organisations on their defensive resilience.'
            },
            {
                role: 'grc',
                name: 'Governance, Risk and Compliance',
                title: 'Head of GRC',
                description: 'Direct enterprise governance, risk and compliance strategy, oversee regulatory obligations and advise senior leadership on cyber risk.'
            },
            {
                role: 'security-engineering',
                name: 'Security Engineering',
                title: 'Security Architect',
                description: 'Define enterprise security architecture, establish engineering standards and guide strategic security technology decisions.'
            },
            {
                role: 'cloud-security',
                name: 'Cloud Security',
                title: 'Principal Cloud Security Architect',
                description: 'Set cloud security strategy, govern complex multi-cloud environments and lead enterprise-wide cloud security architecture.'
            },
            {
                role: 'digital-forensics',
                name: 'Digital Forensics',
                title: 'Principal Digital Forensics Investigator',
                description: 'Define forensic investigation strategy, provide expert technical direction and advance organisational capabilities in complex digital investigations.'
            },
            {
                role: 'generalist',
                name: 'Cybersecurity Generalist',
                title: 'Principal Cybersecurity Consultant',
                description: 'Provide strategic cybersecurity direction, advise on enterprise-wide risks, establish security governance priorities and guide organisational security transformation.'
            }
        ]
    }
        
    ];


    /*
     * =====================================================
     * CAREER PROGRESSION AND REWARD CONFIGURATION
     * =====================================================
     *
     * Centralised settings for XP rewards, streak bonuses,
     * mission accuracy thresholds and completion bonuses.
     *
     * Adjust these values to balance difficulty and reward
     * progression without changing the core game logic.
     */
    const PROGRESSION = {
        // Base XP awarded for each correct answer by rank.
        // Index 0 = Associate, 1 = Professional,
        // 2 = Practitioner, 3 = Architect, 4 = Expert.
        correctXP: [20, 25, 30, 35, 40],
    
        // Extra XP awarded for a correct answer when the
        // current correct-answer streak reaches this length.
        streakBonus: 5,
        streakLength: 3,

        //Notify only when the new best streak record every 10 streaks
        bestStreakLength: 10,

        //Notify only when the new XP streak record every 5 missions
        XPStreakLength: 5,

        //Extra XP awarded for daily challenges streak achieved 
        dailyStreakLength: 3,
        dailyStreakBonus: 50,
        //Number of questions per daily challenge
        dailyChallengeCount: 10,
    
        // Minimum accuracy required for each mission outcome.
        perfectAccuracy: 100,       // Perfect mission score.
        // 3 questions (2 correct = 66.7%),
        // 4 questions (3 correct = 75%), 5 questions (4 correct = 80%).
        strongMissionAccuracy: 66,  // Strong score and bonus.
        completionAccuracy: 60,     // "Mission complete!" title.
    
        // One-off XP bonuses for reward-eligible missions.
        perfectMissionBonus: 50,    // Awarded at perfect accuracy.
        strongMissionBonus: 25      // Awarded at strong accuracy.
    };

    const STORE = 'cyberQuiz';

/* =====================================================
       2. PLAYER STATE AND PROGRESS STORAGE
   ===================================================== */

    function freshState() {
        return {

            role: null,
            hasPlayed: false,
            xp: 0,
            credits: 3,
            answered: 0,
            correct: 0,
            streak: 0,
            // Personal records.
            bestStreak: 0,
            bestXP: 0,
            bestDailyStreak: 0,

            // Track ranks the player has started.
            startedRanks: [],

            // Track question history independently per rank.
            seenByRank: {
                0: [],
                1: [],
                2: [],
                3: [],
                4: []
            },

            // Separate history for Daily Challenge.
            seenDaily: [],

            // Save unfinished Daily Challenge questions.
            dailyMission: null,
            dailyProgress: 0,
            // Status of each answered Daily Challenge question ('correct' / 'incorrect')
            dailyResults: [],
           // and the XP earned so far, so a resumed challenge ends with the right stats.
            dailyXP: 0,
            dailyStartedDate: '',
            dailyStreak: {
                count: 0,
                date: null
            },

            completedMissions: 0,
            theme: 'dark',
            dailyDone: ''
        };
    }

    function loadState() {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORE) || '{}'
            );

            const defaults = freshState();

            // Preserve existing player progress and migrate
            // legacy question history where possible.
            const loaded = {
                ...defaults,
                ...saved
            };

            // Restore ranks the player has started.
            loaded.startedRanks = Array.isArray(saved.startedRanks)
                ? [...new Set(
                    saved.startedRanks.filter(
                        rank =>
                            Number.isInteger(rank) &&
                            rank >= 0 &&
                            rank < RANKS.length
                    )
                )]
                : [];

            const savedRankHistory =
                saved.seenByRank &&
                typeof saved.seenByRank === 'object'
                    ? saved.seenByRank
                    : {};

            loaded.seenByRank = {};

            for (let rank = 0; rank <= 4; rank++) {
                loaded.seenByRank[rank] = Array.isArray(
                    savedRankHistory[rank]
                )
                    ? savedRankHistory[rank]
                    : [];
            }

            loaded.seenDaily = Array.isArray(saved.seenDaily)
                ? saved.seenDaily
                : [];

            loaded.dailyMission = Array.isArray(saved.dailyMission)
                ? saved.dailyMission
                : null;

            loaded.dailyProgress = Number.isInteger(saved.dailyProgress)
                ? saved.dailyProgress
                : 0;

            loaded.dailyStartedDate = saved.dailyStartedDate || '';

            loaded.dailyResults = Array.isArray(saved.dailyResults)
                ? saved.dailyResults.map(r => (r === 'correct' ? 'correct' : 'incorrect'))
                : [];

            loaded.dailyXP = Number.isFinite(saved.dailyXP) && saved.dailyXP >= 0
                ? saved.dailyXP
                : 0;

            // Restore and validate Daily Challenge streak.
            const savedDailyStreak = saved.dailyStreak;
            
            loaded.dailyStreak = {
                count:
                    Number.isInteger(savedDailyStreak?.count) &&
                    savedDailyStreak.count >= 0
                        ? savedDailyStreak.count
                        : 0,
            
                date:
                    typeof savedDailyStreak?.date === 'string' &&
                    /^\d{4}-\d{2}-\d{2}$/.test(savedDailyStreak.date) &&
                    !Number.isNaN(Date.parse(savedDailyStreak.date))
                        ? savedDailyStreak.date
                        : null
            };

            // Restore and validate the selected career pathway.
            loaded.role = CAREER_ROLES.includes(saved.role)
                ? saved.role
                : null;
            
            // Restore whether the player has actually started playing.
            loaded.hasPlayed =
                saved.hasPlayed === true ||
                (
                    CAREER_ROLES.includes(saved.role) &&
                    (
                        (saved.xp || 0) > 0 ||
                        (saved.answered || 0) > 0 ||
                        (saved.completedMissions || 0) > 0 ||
                        (Array.isArray(saved.startedRanks) &&
                            saved.startedRanks.length > 0)
                    )
                );

            // Legacy state used one shared `seen` array.
            // Do not assign it to every rank, as that would
            // incorrectly mark questions as seen at all ranks.
            delete loaded.seen;

            return loaded;
        } catch {
            return freshState();
        }
    }

    function saveState() {
        try {
            localStorage.setItem(
                STORE,
                JSON.stringify(state)
            );
        } catch {
            // The game can continue if local storage is unavailable.
        }
    }

    let state = loadState();

    // ========================================
    // CAREER PATHWAY SELECTION
    // ========================================

    const careerScreen = $('cq-career-screen');
    const quizScreen = $('cq-quiz-screen');
    const careerSelect = $('cq-career-role');
    const careerStart = $('cq-career-start');
    const careerDescription = $('cq-career-description-text');

    // 2. Initialise the selected career pathway.
    let ROLE = state.role || null;

    function showCareerSelection() {
        ROLE = null;

        careerSelect.value = '';

        careerDescription.textContent =
            'Choose a pathway to discover the career opportunities and skills you will develop.';

        careerStart.disabled = true;

        careerScreen.hidden = false;
        quizScreen.hidden = true;
    }

    function showQuizInterface() {
        if (!ROLE || !CAREER_ROLES.includes(ROLE)) return;

        careerScreen.hidden = true;
        quizScreen.hidden = false;
        updateUI();
    }

    function initCareerSelection() {
        if (!careerScreen || !quizScreen || !careerSelect ||
            !careerStart || !careerDescription) return;

        careerSelect.addEventListener('change', () => {
            ROLE = careerSelect.value;

            const career = RANKS[0].careerPaths.find(
                item => item.role === ROLE
            );

            careerDescription.innerHTML  = career
                ? `Start your journey as <strong>${career.title}</strong>: ${career.description}`
                : 'Career information unavailable.';

            careerStart.disabled = !ROLE;
        });

        careerStart.addEventListener('click', () => {
            if (!ROLE) return;

            // Stop career description animation
            document.querySelector('.cq-career-description')
                ?.classList.add('cq-career-started');

            state.role = ROLE;
            saveState();
            showQuizInterface();

            // Your existing quiz-start logic goes here.
        });

        //showCareerSelection();
        // Restore an existing game or request career selection.
        if (state.hasPlayed && state.role && CAREER_ROLES.includes(state.role)) {
            ROLE = state.role;
            showQuizInterface();
        } else {
            showCareerSelection();
        }
    }
    
    initCareerSelection();

    // Retrieve the career title for a specific role at a given rank.
    // Return null if the rank or selected role is invalid or empty.
    function getCareerTitle(rankNumber, selectedRole) {
        const rank = RANKS[rankNumber];
    
        if (!rank || !selectedRole) return null;
    
        return rank.careerPaths.find(
            career => career.role === selectedRole
        )?.title || null;
    }

    // Update the main journey button based on saved progress.
    function updateStartButton() {
        const hasStarted = state.startedRanks?.includes(rankIndex()) ?? false;
        /*
        $('start').textContent = hasStarted
            ? '▶ Continue level'
            : '🚀 Start level';
        */
        const icon = hasStarted
            ? `<svg class="cq-btn-icon" viewBox="0 0 24 24"
                   fill="none" aria-hidden="true">
                   <circle cx="12" cy="12" r="9"
                       stroke="currentColor" stroke-width="1.8"/>
                   <path d="M10 8L15 12L10 16"
                       stroke="currentColor" stroke-width="2"
                       stroke-linecap="round"
                       stroke-linejoin="round"/>
               </svg>`
            : `<svg class="cq-btn-icon" viewBox="0 0 24 24"
                   fill="none" aria-hidden="true">
                   <path d="M7 4.75V19.25L19 12L7 4.75Z"
                       fill="currentColor"
                       stroke="currentColor"
                       stroke-width="1.5"
                       stroke-linejoin="round"/>
               </svg>`;
        
        $('start').innerHTML = `
            ${icon}
            <span>${hasStarted ? 'Continue level' : 'Start level'}</span>
        `;
    }

    let mission = [];
    let index = 0;
    let selected = [];
    let hintUsed = false;
    let eliminated = false;

    let sessionCorrect = 0;
    let sessionXP = 0;
    let answeredThis = 0;

    let mode = 'rank';
    let toastTimer;
    let missionRank = rankIndex();
    let missionRewardEligible = false;

    /* =====================================================
       3. RANK MANAGEMENT
       ===================================================== */

    function rankIndex(xp = state.xp) {
        let current = 0;

        RANKS.forEach((rank, i) => {
            if (xp >= rank.min) {
                current = i;
            }
        });

        return current;
    }

    function rank() {
        return RANKS[rankIndex()];
    }

    /* =====================================================
       4. NOTIFICATIONS
       ===================================================== */

    function toast(message) {
        const element = $('toast');

        if (!element) return;

        element.textContent = message;
        element.classList.add('show');

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            element.classList.remove('show');
        }, 5000);
    }

    /* =====================================================
       5. UPDATE PLAYER INTERFACE
       ===================================================== */

    function updateUI() {
        const currentRank = rank();
        const currentIndex = rankIndex();
        const nextRank = RANKS[currentIndex + 1];

        $('xp').textContent = state.xp;
        $('credits').textContent = state.credits;
        $('streak').textContent = state.streak;
        $('dailystrk').textContent = state.dailyStreak.count;

        $('hero-done').textContent = state.answered;
        
        const accuracy = state.answered > 0
          ? Math.round((state.correct / state.answered) * 100)
          : 0;
        
        $('hero-correct').textContent = state.correct;
        
        $('hero-accuracy').textContent = `${accuracy}%`;
        
        $('hero-xp').textContent = state.bestXP;
        $('hero-daily').textContent = state.bestDailyStreak;
        $('hero-streak').textContent = state.bestStreak;

        //$('rank-name').textContent = currentRank.name;

        const careerTitle = getCareerTitle(currentIndex, ROLE);
        /*
        $('rank-name').textContent =
            `${currentRank.name}${careerTitle ? ` (${careerTitle})` : ''}`;
        */
        $('rank-name').textContent =
            `${currentRank.name}${careerTitle && ROLE !== 'generalist' ? ` (${careerTitle})` : ''}`;

        // The rank symbol is included in index.html.
        $('rank-symbol').textContent = currentRank.icon;

        $('rank-sub').textContent =
            `Level ${currentIndex + 1} · ${currentRank.sub}`;

        $('rank-xp').textContent = `${state.xp} XP`;

        $('rank-next').textContent = nextRank
            ? `${Math.max(0, nextRank.min - state.xp)} XP to next rank`
            : 'Top rank unlocked';

        const progress = nextRank
            ? Math.min(
                100,
                ((state.xp - currentRank.min) /
                    (nextRank.min - currentRank.min)) * 100
            )
            : 100;

        $('rank-fill').style.width = `${progress}%`;

        renderLevels();
        renderBadges();
        updateStartButton();
        updateDailyButton();
    }

    /* =====================================================
       6. CAREER PROGRESSION CARDS
       ===================================================== */
    
    function renderLevels() {
        const host = $('levels');
    
        host.className = 'career-levels';
    
        host.innerHTML = RANKS.map((r, i) => {
            const unlocked = state.xp >= r.min;
            const current = rankIndex() === i;
    
            const hasStarted =
                state.startedRanks?.includes(i) ?? false;
    
            const progress = unlocked
                ? (i === 4 ? 'MASTERED' : `${state.xp} XP`)
                : `${r.min} XP required`;
            /*
            const buttonText = !unlocked
                ? '🔒 Keep progressing'
                : !current
                    ? 'Practise this level'
                    : hasStarted
                        ? 'Continue this level'
                        : 'Start current level';
            */
            //Eensures that Expert always displays Practise this level.
            const buttonText = !unlocked
                ? '🔒 Keep progressing'
                : i === 4
                    ? 'Practise this level'
                    : !current
                        ? 'Practise this level'
                        : hasStarted
                            ? 'Continue this level'
                            : 'Start current level';
            
            return `
                <article class="level-card
                    ${unlocked ? 'unlocked' : 'locked'}
                    ${current ? 'current' : ''}">

                    <span class="level-num">
                        RANK 0${i + 1}
                        ${i < rankIndex()
                            ? '· PASSED'
                            : current
                                ? '· CURRENT'
                                : ''}
                    </span>
    
                    <!-- <div
                        class="emblem"
                        style="background:linear-gradient(
                            145deg, ${r.color}, #173451
                        )">
                        ${r.icon}
                    </div>
                    -->
                    
                    <div 
                        class="emblem rank-emblem rank-emblem-${i + 1}"
                        style="--rank-color: ${r.color}"
                        aria-label="${r.name} expertise badge">
                        ${r.svg}
                    </div>
                    
                    <h3>${r.name}</h3>
    
                    <div class="threshold">
                        ${progress}
                    </div>
                    <!-- 
                    <div class="career-label">
                        Career directions
                    </div>
    
                    <ul class="career-list">
                        ${r.careerPaths.map(career => `
                            <li>${career.title}</li>
                        `).join('')}
                    </ul>
                    -->
                    <button
                        data-rank="${i}"
                        ${unlocked ? '' : 'disabled'}>
    
                        ${buttonText}
                    </button>
    
                </article>
            `;
        }).join('');
    
        host.querySelectorAll('button[data-rank]')
            .forEach(button => {
                button.addEventListener('click', () => {
                    startMission(
                        Number(button.dataset.rank)
                    );
                });
            });
    }


    /* =====================================================
       7. EXPERTISE BADGES
       ===================================================== */

    function renderBadges() {
        const host = $('badges-list');

        host.innerHTML = RANKS.map((r) => {
            const earned = state.xp >= r.min;

            return `
                <div class="badge ${earned ? 'earned' : ''}">

                    <div
                        class="badge-icon"
                        style="color:${r.color}">
                        ${r.icon}
                    </div>

                    <b>${r.name}</b>

                    <small>
                        ${earned ? 'EARNED' : `${r.min} XP`}
                    </small>

                </div>
            `;
        }).join('');
    }

    /* =====================================================
       8. QUESTION SELECTION
       ===================================================== */

    function shuffle(items) {
        const result = [...items];

        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [result[i], result[j]] =
                [result[j], result[i]];
        }

        return result;
    }


    function pickQuestions(rankNumber, daily = false, selectedRole = null) {
        const allQuestions = window.CYBERQUIZ_QUESTIONS || [];
        /*
        const pool = allQuestions.filter(question =>
            daily
                ? question.rank <= rankNumber
                : question.rank === rankNumber
        );
        */
        const pool = allQuestions.filter(question =>
            (
                daily
                    ? question.rank <= rankNumber
                    : question.rank === rankNumber
            ) &&
            (
                !selectedRole || question.role === selectedRole
            )
        );

        if (!pool.length) {
            return [];
        }

        // 10 questions per daily challenge
        const count = daily
            ? PROGRESSION.dailyChallengeCount
            : Math.min(5, Math.max(3, 3 + rankNumber));

        const seen = daily
            ? state.seenDaily
            : state.seenByRank[rankNumber];

        // Prioritise questions not previously selected
        // for this rank or the Daily Challenge.
        const unseen = pool.filter(question =>
            !seen.includes(question.id)
        );

        const selected = shuffle(unseen).slice(0, count);

        // Repeat questions only if there are not enough unseen ones.
        if (selected.length < count) {
            const selectedIds = selected.map(question => question.id);

            const remaining = shuffle(
                pool.filter(question =>
                    !selectedIds.includes(question.id)
                )
            );

            selected.push(
                ...remaining.slice(0, count - selected.length)
            );
        }

        return selected;
    }


    /* =====================================================
       9. START A MISSION
       ===================================================== */

    // Waits for the question bank if it has not finished loading yet.
    function startMission(...args) {
        if (window.CYBERQUIZ_QUESTIONS) return startMissionNow(...args);

        toast('Loading questions…');
        loadQuestionBank()
            .then(() => startMissionNow(...args))
            .catch(() => toast('Could not load the questions. Check your connection and try again.'));
    }

    function startMissionNow(
        rankNumber = rankIndex(),
        daily = false
    ) {
        // Prevent access to locked ranks.
        if (rankNumber > rankIndex()) {
            toast('Unlock this rank by earning more XP.');
            return;
        }

        // Record that the player has started this career rank.
        // Daily Challenges do not count as career-level starts.
        if (!daily) {
            if (!state.startedRanks.includes(rankNumber)) {
                state.startedRanks.push(rankNumber);
                saveState();
            }
        }

        // Reset the feedback panel when a new mission starts.
        const feedback = $('feedback');
        
        missionRank = rankNumber;

        // Only a mission at the player's current rank can
        // generate progression rewards.
        missionRewardEligible = rankNumber === rankIndex();
        
        mode = daily ? 'daily' : 'rank';

        //mission = pickQuestions(rankNumber, daily, ROLE);

        mission = daily && state.dailyMission?.length
            ? state.dailyMission
            : pickQuestions(rankNumber, daily, ROLE);

        if (!mission.length) {
            toast('No questions are available yet.');
            return;
        }

        if (daily && !state.dailyMission?.length) {
            state.dailyMission = mission;
            state.dailyResults = [];
            state.dailyXP = 0;
            saveState();
        }

        // Record selected questions in the relevant history.
        const seen = daily
            ? state.seenDaily
            : state.seenByRank[rankNumber];

        mission.forEach(question => {
            if (!seen.includes(question.id)) {
                seen.push(question.id);
            }
        });

        if (!state.startedRanks) {
            state.startedRanks = [];
        }
        
        if (!state.startedRanks.includes(rankNumber)) {
            state.startedRanks.push(rankNumber);
        }

        saveState();

        //index = 0;
        index = daily && state.dailyMission?.length
            ? (state.dailyProgress || 0)
            : 0;
        selected = [];
        hintUsed = false;
        eliminated = false;

        //sessionCorrect = 0;
        //sessionXP = 0;
        //answeredThis = 0;
        
        // A resumed Daily Challenge starts from what was already answered today.
        const resumingDaily = daily && index > 0;
        const earlierResults = resumingDaily
            ? (state.dailyResults || []).slice(0, index)
            : [];

        sessionCorrect = earlierResults.filter(r => r === 'correct').length;
        sessionXP = resumingDaily ? (state.dailyXP || 0) : 0;
        answeredThis = 0;

        $('quiz').classList.remove('hidden');
        $('question-view').classList.remove('hidden');
        $('result').classList.add('hidden');
        
        /*
        $('mission-title').textContent =
            `${daily
                ? 'DAILY CHALLENGE'
                : RANKS[rankNumber].name.toUpperCase()
            } · ${ROLE.toUpperCase()} MISSION`;
        */
        $('mission-title').textContent =
            `${daily
                ? 'DAILY CHALLENGE'
                : RANKS[rankNumber].name.toUpperCase()
            }${ROLE === 'generalist' ? '' : ` · ${ROLE.toUpperCase()}`} MISSION`;

        emit('start', {
            daily,
            total: mission.length,
            startIndex: index,
            rankIndex: rankNumber,
            rankName: RANKS[rankNumber].name,
            rankColor: RANKS[rankNumber].color,
            role: ROLE,
            roleTitle: getCareerTitle(rankNumber, ROLE),
            practice: !missionRewardEligible && !daily,
            // Daily Challenge streak, for the daily welcome screen (js/cyberquiz-fx.js)
            dailyStreak: { ...state.dailyStreak },
            // Statuses of questions answered earlier today (resumed Daily Challenge)
            previousResults: earlierResults.map(r => r === 'correct'),
            dailyStreakLength: PROGRESSION.dailyStreakLength,
            dailyStreakBonus: PROGRESSION.dailyStreakBonus,
        });

        renderQuestion();

        $('quiz').scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }

    /* =====================================================
       10. DISPLAY THE CURRENT QUESTION
       ===================================================== */

    function renderQuestion() {
        const question = mission[index];

        selected = [];
        hintUsed = false;
        eliminated = false;

        $('counter').textContent =
            `${index + 1} / ${mission.length}`;

        $('quiz-fill').style.width =
            `${(index / mission.length) * 100}%`;

        $('topic').textContent = question.topic;
        $('difficulty').textContent = question.difficulty;
        $('question').textContent = question.q;

        /*
         * EXHIBIT SCENARIOS INCLUDING PHISHING EMAILS
         *
         * Questions may include an "exhibit" property.
         * Display the sample output including email when it exists.
         * Otherwise, hide the scenario container.
         */

        const emailBox = $('email-scenario');
        /*
        if (emailBox) {
            if (question.exhibit) {
                emailBox.textContent = question.exhibit;
                emailBox.classList.remove('hidden');
            } else {
                emailBox.textContent = '';
                emailBox.classList.add('hidden');
            }
        }
        */

        if (emailBox) {
            if (question.exhibit) {
        
                const escapeHTML = text => text.replace(/[&<>"']/g, char => ({
                    '&': '&amp;',
                    '<': '&lt;',
                    '>': '&gt;',
                    '"': '&quot;',
                    "'": '&#39;'
                })[char]);
        
                const lines = question.exhibit
                    .trim()
                    .split('\n')
                    .filter(line => line.trim());
        
                // Detect pipe-separated table format
                const isTable = lines.length >= 2 &&
                    lines.every(line => line.includes('|'));
        
                if (isTable) {
        
                    // Convert pipe-separated lines into table cells
                    const rows = lines.map(line =>
                        line.split('|').map(cell => cell.trim())
                    );
        
                    const headers = rows[0];
                    const tableRows = rows.slice(1);
        
                    // Render HTML table
                    emailBox.innerHTML = `
                        <div class="cq-table-output">
                            <table class="cq-exhibit-table">
                                <thead>
                                    <tr>
                                        ${headers.map(header => `
                                            <th>${escapeHTML(header)}</th>
                                        `).join('')}
                                    </tr>
                                </thead>
        
                                <tbody>
                                    ${tableRows.map(row => `
                                        <tr>
                                            ${row.map(cell => `
                                                <td>${escapeHTML(cell)}</td>
                                            `).join('')}
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    `;
        
                } else {
        
                    // Retain existing code-editor rendering
                    emailBox.innerHTML = `
                        <div class="cq-code-output">
                            <div class="cq-line-numbers">
                                ${lines.map((_, i) =>
                                    `<span>${i + 1}</span>`
                                ).join('')}
                            </div>
        
                            <pre class="cq-code-content">${escapeHTML(question.exhibit)}</pre>
                        </div>
                    `;
        
                }
        
                emailBox.classList.remove('hidden');
        
            } else {
        
                emailBox.textContent = '';
                emailBox.classList.add('hidden');
        
            }
        }


        // Generate the answer options.
        const answers = $('answers');

        answers.classList.toggle(
            'true-false-mode',
            question.type === 'true-false'
        );

        answers.innerHTML = question.options
            .map((option, i) => `
                <button
                    class="answer"
                    data-option="${i}">

                    <span class="letter">
                        ${String.fromCharCode(65 + i)}
                    </span>

                    <span>${option}</span>

                </button>
            `)
            .join('');

        answers
            .querySelectorAll('button')
            .forEach(button => {
                button.addEventListener('click', () => {
                    choose(Number(button.dataset.option));
                });
            });
        
        // Display the default informational message.
        $('feedback').textContent =
            'Choose carefully. You can do this.';

        // Remove any previous correct or incorrect answer styling.
        $('feedback').classList.remove('is-correct', 'is-wrong');
        
        // Apply the neutral informational style for the new mission.
        $('feedback').classList.add('is-tip');

        $('next').disabled = true;

        $('next').innerHTML =
            index === mission.length - 1
                ? `Finish mission
                   <svg xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true">
                        <circle cx="12" cy="12" r="10"/>
                        <path d="m9 12 2 2 4-4"/>
                   </svg>`
                : 'Next <span class="pagination-arrow pagination-arrow-right" aria-hidden="true"></span>';

        /*
        $('hint-button').disabled = state.credits < 1;

        $('hint-button').textContent =
            'Use hint · 1 credit';

        $('hint-message').textContent =
            state.credits > 0
                ? 'Spend 1 credit to reveal a clue or remove two incorrect options.'
                : 'No hint credits left. Earn more by completing missions.';
        */
       
        // No hints for true or false questions: removing two options would leave only the answer.
        const isTrueFalse = question.type === 'true-false';

        $('hint-button').disabled = isTrueFalse || state.credits < 1;

        $('hint-button').textContent = isTrueFalse
            ? 'No hint'
            : 'Use hint · 1 credit';

        $('hint-message').textContent = isTrueFalse
            ? 'Hints are not available for true or false questions.'
            : state.credits > 0
                ? 'Spend 1 credit to reveal a clue or remove two incorrect options.'
                : 'No hint credits left. Earn more by completing missions.';

        emit('question', {
            index,
            total: mission.length,
            type: question.type || 'single',
            difficulty: question.difficulty,
            topic: question.topic,
            credits: state.credits,
            streak: state.streak
        });
    }

    /* =====================================================
       11.1 PROCESS THE PLAYER'S ANSWER
       ===================================================== */

    function choose(optionNumber) {

        const question = mission[index];
    
        // Prevent duplicate selections or selections after processing.
        if (selected.includes(optionNumber)) return;
    
        // Single-choice questions allow only one selection.
        if (question.type !== 'multiple-select' && selected.length > 0) {
            return;
        }
    
        // Record the selected option.
        selected.push(optionNumber);

        // Disable hint after the first selection.
        $('hint-button').disabled = true;
    
        const selectedButton = $('answers').querySelector(
            `[data-option="${optionNumber}"]`
        );
    
        // MULTIPLE-SELECT QUESTIONS
        if (question.type === 'multiple-select') {
    
            const isCorrectOption =
                question.correct.includes(optionNumber);
    
            // Immediately mark and animate the selected answer.
            if (selectedButton) {
                selectedButton.classList.add(
                    isCorrectOption ? 'correct' : 'wrong',
                    isCorrectOption ? 'answer-correct' : 'answer-wrong'
                );
            }
    
            // Wait until the required number of options is selected.
            if (selected.length < question.correct.length) {
                emit('pick', {
                    option: optionNumber,
                    correct: isCorrectOption,
                    remaining: question.correct.length - selected.length
                });
                return;
            }
    
            // The answer is correct only if all correct options were selected.
            const correct =
                selected.length === question.correct.length &&
                selected.every(option =>
                    question.correct.includes(option)
                );
    
            processAnswer(correct, selected);
            return;
        }
    
        // SINGLE-CHOICE QUESTIONS
        const correct = optionNumber === question.correct;
    
        // Immediately mark and animate the selected answer.
        if (selectedButton) {
            selectedButton.classList.add(
                correct ? 'correct' : 'wrong',
                correct ? 'answer-correct' : 'answer-wrong'
            );
        }
    
        processAnswer(correct, selected);
        
    }
    
    /* =========================================================================
       11.2 PROCESS THE PLAYER'S ANSWERS INCLUDING MULTIPLE SELECTION
       ======================================================================== */

        function processAnswer(correct, selectedOptions) {
    
        const question = mission[index];
    

        // Enable the Next button once the answer is finalised.
        $('next').disabled = false;
    
        // Disable all options once the answer is finalised.
        const answerButtons = $('answers')
            .querySelectorAll('button');
    
        answerButtons.forEach(button => {
    
            button.disabled = true;
    
            const optionIndex = Number(button.dataset.option);
    
            // Identify correct options for both question types.
            const isCorrectOption = Array.isArray(question.correct)
                ? question.correct.includes(optionIndex)
                : optionIndex === question.correct;
    
            // Check whether the user selected this option.
            const isSelected = selectedOptions.includes(optionIndex);
    
            // Reveal correct answers that the user missed.
            if (isCorrectOption && !isSelected) {
                button.classList.add('correct');
            }
    
            // Preserve selected incorrect answers.
            if (isSelected && !isCorrectOption) {
                button.classList.add('wrong');
            }
        });
    
        // Feedback styling.
        const feedback = $('feedback');
    
        feedback.classList.remove(
            'is-correct',
            'is-wrong',
            'is-tip'
        );
    
        feedback.classList.add(
            correct === true
                ? 'is-correct'
                : correct === false
                    ? 'is-wrong'
                    : 'is-tip'
        );
    
        // Eligibility is locked at mission start.
        // Only questions belonging to that starting rank
        // can generate answer rewards.
        const eligibleForRewards =
            missionRewardEligible &&
            question.rank === missionRank;

        let answerXP = 0;
        const creditsBefore = state.credits;
        
        if (correct) {
            sessionCorrect++;
            state.correct++;
            
            const randomMessage = CORRECT_MESSAGES[Math.floor(Math.random() * CORRECT_MESSAGES.length)];
            
            if (eligibleForRewards) {
                state.streak++;
                /*
                state.bestStreak = Math.max(
                    state.bestStreak,
                    state.streak
                );
                */
                
                // Update the best streak record without an additional toast.
                updatePersonalRecord(
                    'bestStreak',
                    state.streak
                );

                const totalStreakReward =
                    Math.floor(state.streak / PROGRESSION.streakLength) *
                    PROGRESSION.streakBonus;
                
                // Notify every PROGRESSION.bestStreakLength streaks
                if (
                    state.streak > 0 &&
                    state.streak % PROGRESSION.bestStreakLength === 0
                ) {
                    // New design: shown by js/cyberquiz-fx.js as a milestone banner.
                    if (fxHandlesCelebrations()) {
                        emit('milestone', { type: 'streak', streak: state.streak, xp: totalStreakReward });
                    } else {
                        toast(`🔥 Streak milestone! +${totalStreakReward} XP · ${state.streak} consecutive correct answers!`);
                    }
                }

        
                const earned =
                    PROGRESSION.correctXP[missionRank] +
                    (
                        state.streak >= PROGRESSION.streakLength
                            ? PROGRESSION.streakBonus
                            : 0
                    );
        
                state.xp += earned;
                sessionXP += earned;
                answerXP = earned;

                /*
                $('feedback').textContent =
                    `Correct! +${earned} XP · ${question.why}`;
                */
                $('feedback').textContent =
                    `${randomMessage} +${earned} XP · ${question.why}`;
            } else {
                /*
                $('feedback').textContent =
                    `Correct! Practice only · No XP or streak rewards. ${question.why}`;
                */
                $('feedback').textContent =
                    `${randomMessage} Practice only · No XP or streak rewards. ${question.why}`;
            }
        } else {
            if (eligibleForRewards) {
                state.streak = 0;
            }

            const randomMessage = INCORRECT_MESSAGES[Math.floor(Math.random() * INCORRECT_MESSAGES.length)];
            /*
            $('feedback').textContent =
                `Incorrect. ${question.why}`;
            */
            $('feedback').textContent =
                `${randomMessage} ${question.why}`;
        }


        state.answered++;
        answeredThis++;

        // Track the answered question in the appropriate history.
        const seen = mode === 'daily'
            ? state.seenDaily
            : state.seenByRank[question.rank];

        if (!seen.includes(question.id)) {
            seen.push(question.id);
        }

        // Award one hint credit for every third consecutive correct answer.
        if (
            correct &&
            eligibleForRewards &&
            state.streak > 0 &&
            state.streak % PROGRESSION.streakLength === 0
        ) {
            state.credits = Math.min(9, state.credits + 1);
        }

        emit('answer', {
            correct,
            xp: answerXP,
            eligible: eligibleForRewards,
            streak: state.streak,
            creditEarned: state.credits > creditsBefore,
            index,
            total: mission.length,
            selected: [...selectedOptions],
            correctOptions: Array.isArray(question.correct)
                ? [...question.correct]
                : [question.correct]
        });

        // Save Daily Challenge progress for resuming later.
        if (mode === 'daily') {
            state.dailyProgress = index + 1;
            state.dailyResults = state.dailyResults || [];
            state.dailyResults[index] = correct ? 'correct' : 'incorrect';
            state.dailyXP = sessionXP;
            // Mark the Daily Challenge completed after all 10 questions answered
            if (state.dailyProgress >= mission.length) {
                finishMission();
                return;
            }
        }

        saveState();
        updateUI();
        
        /*
        if (rankIndex() > question.rank) {
            //toast(`Rank unlocked: ${rank().name}!`);
            toast(`Rank unlocked: ${rank().icon} ${rank().name}!`);
            confettiExplosion()
        } */

    }

    /* =====================================================
       12. HINT SYSTEM
       ===================================================== */


    function useHint() {
        if (selected.length > 0 || hintUsed) return;
    
        if (state.credits < 1) {
            toast('You need a hint credit.');
            return;
        }
    
        const question = mission[index];
       
        // Hints are disabled for true or false questions.
        if (question.type === 'true-false') return;
       
        const answerButtons = [
            ...$('answers').querySelectorAll('button')
        ];

        /*
        const wrongAnswers = answerButtons
            .map((button, i) => ({ button, index: i }))
            .filter(item => item.index !== question.correct);
        */
       
        // Correct options as a list: one number for single-answer questions,
        // several for multiple-select questions.
        const correctOptions = Array.isArray(question.correct)
            ? question.correct
            : [question.correct];

        // Only wrong options can be eliminated, never a correct one.
        const wrongAnswers = answerButtons
            .map(button => ({ button, index: Number(button.dataset.option) }))
            .filter(item => !correctOptions.includes(item.index));
    
        if (wrongAnswers.length === 0) {
            toast('No options available to eliminate.');
            return;
        }
       
        /*
        shuffle(wrongAnswers)
            .slice(0, 2)
            .forEach(({ button }) => {
                button.classList.add('eliminated');
                button.disabled = true;
            });
        */

        const removed = shuffle(wrongAnswers).slice(0, 2);

        removed.forEach(({ button }) => {
            button.classList.add('eliminated');
            button.disabled = true;
        });
    
        state.credits--;
        hintUsed = true;
        eliminated = true;
    
        $('hint-button').disabled = true;
        $('hint-button').textContent = 'Hint used';

        /*
        $('hint-message').textContent =
            `${question.hint} Two options have been eliminated.`;
        */

        $('hint-message').textContent = removed.length === 1
            ? `${question.hint} One incorrect option has been eliminated.`
            : `${question.hint} Two incorrect options have been eliminated.`;
    
        saveState();
        updateUI();

        emit('hint', { credits: state.credits });
    }


    /* =====================================================
       13. MOVE TO THE NEXT QUESTION
       ===================================================== */

    function nextQuestion() {
        if (selected === null) return;

        if (index < mission.length - 1) {
            index++;
            renderQuestion();
            return;
        }

        finishMission();
    }

    /* =====================================================
       14. COMPLETE THE MISSION
       ===================================================== */

    function finishMission() {
        const percentage = Math.round(
            (sessionCorrect / mission.length) * 100
        );

        /*
        // Daily challenges are not counted for bonus rewards add "mode === 'daily' || " to the condition if you want so.
        const eligibleForRewards =
            missionRewardEligible &&
            mission.every(question =>
                question.rank === missionRank
            );
        */

        const eligibleForRewards =
            mode === 'daily' ||
            (
                missionRewardEligible &&
                mission.every(question =>
                    question.rank === missionRank
                )
            );
        
        const isPerfect =
            percentage >= PROGRESSION.perfectAccuracy;
    
        const isStrong =
            percentage >= PROGRESSION.strongMissionAccuracy;
    
        const bonus = eligibleForRewards
            ? isPerfect
                ? PROGRESSION.perfectMissionBonus
                : isStrong
                    ? PROGRESSION.strongMissionBonus
                    : 0
            : 0;
    
        state.xp += bonus;
        sessionXP += bonus;
        state.completedMissions++;
        
        //Update best XP record without an additional toast.
        updatePersonalRecord(
                'bestXP',
                state.xp
            );

        // Notify best XP record every PROGRESSION.XPStreakLength completed missions.
        if (state.completedMissions > 0 && 
            state.completedMissions % PROGRESSION.XPStreakLength === 0) {
                if (fxHandlesCelebrations()) {
                    emit('milestone', { type: 'xpRecord', totalXP: state.xp });
                } else {
                    toast(`🏆 New XP record! Your total XP has reached ${state.xp}!`);
                }
        }
        
        
        if (mode === 'daily') {

            const day = new Date().toISOString().slice(0, 10);
            
            updateDailyStreak(day)
            
            state.dailyDone =
                day;
            
            state.dailyMission = 
                null;

            state.dailyProgress =
                0;

            state.dailyResults = 
               [];

            state.dailyXP = 
               0;

            state.dailyStartedDate = 
                '';

        }

        if (!state.hasPlayed) {
            state.hasPlayed = true;
        }
        
        
        saveState();
        updateUI();
    
        $('question-view').classList.add('hidden');
        $('result').classList.remove('hidden');
    
        $('quiz-fill').style.width = '100%';
    
        $('result-title').textContent =
            isPerfect
                ? 'Flawless mission!'
                : percentage >= PROGRESSION.completionAccuracy
                    ? 'Mission complete!'
                    : 'Keep training';
    
        $('result-summary').textContent =
            `${RANKS[missionRank].name} ${
                mode === 'daily'
                    ? 'Daily challenge'
                    : 'Career mission'
            }`;
    
        $('result-score').textContent =
            `${percentage}%`;
    
        $('result-xp').textContent =
            `+${sessionXP}`;
    
        $('result-correct').textContent =
            `${sessionCorrect}/${mission.length}`;

        const rankCompleted = rankIndex() > missionRank;

        // Retrieve career directions for the selected role
        // from all superior ranks, excluding the current rank.
        const careerDirections = RANKS
            .slice(rankIndex() + 1)
            .flatMap(rank =>
                rank.careerPaths
                    .filter(career => career.role === ROLE)
                    .map(career => career.title)
            )
            .join(', ');

        $('result-message').innerHTML =
            !eligibleForRewards
                ? `Practice completed. No XP, streak rewards or completion bonus awarded. ${
                    RANKS[missionRank].name
                  } practice can help reinforce your knowledge.`
        
                : rankCompleted
                    ? `You completed the <strong>${
                        RANKS[missionRank].name
                      }</strong> rank! You have ${
                        RANKS[missionRank].skill
                      }`
        
                    : bonus
                        ? `Completion bonus: +${bonus} XP. ${
                            isPerfect
                                ? 'Perfect accuracy!'
                                : 'Strong work.'
                          } ${
                            rank().name
                          } career progression: <strong>${careerDirections}</strong>.`
        
                        : `No completion bonus this time. Review the feedback and try another mission. 
                        Suggested career progression: <strong>${careerDirections}</strong>.`;
    
        $('continue').innerHTML =
            rankCompleted
                ? 'Explore your new rank <span class="pagination-arrow pagination-arrow-right" aria-hidden="true"></span>'
                : 'Continue journey <span class="pagination-arrow pagination-arrow-right" aria-hidden="true"></span>';
    
        // Update the result icon according to the score.
        const resultIcon = $('result-icon');

        if (resultIcon) {
            resultIcon.textContent = isStrong
                ? (Math.random() < 0.5 ? '🎯' : '✨')
                : '📋';
        }
       
        const currentRankIndex = rankIndex();
        const hasStarted = state.startedRanks?.includes(currentRankIndex) ?? false;

        emit('finish', {
            percentage,
            xp: sessionXP,
            bonus,
            correct: sessionCorrect,
            total: mission.length,
            perfect: isPerfect,
            strong: isStrong,
            daily: mode === 'daily',
            rankUp: currentRankIndex > missionRank && !hasStarted,
            newRankIndex: currentRankIndex,
            newRankName: RANKS[currentRankIndex].name,
            newRankColor: RANKS[currentRankIndex].color,
            newRankSvg: RANKS[currentRankIndex].svg,
            newRankTitle: getCareerTitle(currentRankIndex, ROLE),
            prevRankName: RANKS[missionRank]?.name || '',
            prevRankTitle: getCareerTitle(missionRank, ROLE),
            finalRank: currentRankIndex === RANKS.length - 1,
            role: ROLE,
            totalXP: state.xp,  // for the share card (js/cyberquiz-fx.js)
            overallAccuracy: state.answered > 0
                ? Math.round((state.correct / state.answered) * 100)
                : 0,
            overallCorrect: state.correct,
            overallAnswered: state.answered
        });
        
        // New design: the rank-up screen and sparkles of js/cyberquiz-fx.js replace these.
        if (fxHandlesCelebrations()) {
            // nothing: handled by the FX layer
        } else if (currentRankIndex > missionRank && !hasStarted) {
            // Confetti celebration appears only when there is no rank celebration to avoid confetti overlap 
            if (rank().name === 'Expert') {
                toast('★ EXPERT RANK ACHIEVED! You have mastered CyberQuizzy!');
                expertCelebration();
            } else {
                toast(`Rank unlocked: ${rank().icon} ${rank().name}!`);
                confettiExplosion();
            }
        } else if (isStrong) {
            confetti();
        }

        $('result').scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });
        
    }


    /* =====================================================
       15.1 CONFETTI CELEBRATION
       ===================================================== */

    function confetti() {
        const host = $('confetti');
    
        if (!host) return;
    
        host.innerHTML = '';
    
        const colours = [
            '#27e6a2',
            '#43d9ff',
            '#ffc857',
            '#ff6fa5',
            '#8b9cff'
        ];
    
        let maxDuration = 0;
    
        for (let i = 0; i < 100; i++) {
            const piece = document.createElement('i');
    
            piece.className = 'confetti-piece';
    
            // Random horizontal position.
            piece.style.left = `${10 + Math.random() * 80}%`;
    
            // Random particle size.
            piece.style.width = `${4 + Math.random() * 6}px`;
            piece.style.height = `${6 + Math.random() * 10}px`;
    
            // Random falling duration.
            const duration = 1.8 + Math.random() * 1.5;
            // Random falling speed: 1.0–2.5 seconds.
            //const duration = 1.0 + Math.random() * 1.5;
            piece.style.animationDuration = `${duration}s`;
    
            // Random starting delay: 0–0.5 seconds.
            const delay = Math.random() * 0.5;
            piece.style.animationDelay = `${delay}s`;

            maxDuration = Math.max(maxDuration, duration + delay);
    
            // Random horizontal drift.
            piece.style.setProperty(
                '--drift',
                `${-35 + Math.random() * 70}px`
            );
    
            // Random rotation.
            piece.style.setProperty(
                '--rotation',
                `${360 + Math.random() * 720}deg`
            );
    
            // Random colour.
            piece.style.background =
                colours[Math.floor(Math.random() * colours.length)];

            /*
            // Random shape.
            const shape = Math.random();
    
            if (shape < 0.25) {
                piece.style.borderRadius = '50%';
            } else if (shape < 0.5) {
                piece.style.width = '5px';
                piece.style.height = '5px';
            }
            */
            // Random particle size.
            //piece.style.width = `${4 + Math.random() * 5}px`;
            //piece.style.height = `${4 + Math.random() * 5}px`;
    
            host.appendChild(piece);
        }

        /*
        setTimeout(() => {
            host.innerHTML = '';
        }, 2800);
        */
        setTimeout(() => {
            host.innerHTML = '';
        }, (maxDuration + 0.2) * 1000);
        
    }


    /* =====================================================
       15.2 CONFETTI EXPLOSION CELEBRATION
       ===================================================== */
    function confettiExplosion() {
        const host = $('confetti');
    
        if (!host) return;
    
        host.innerHTML = '';
    
        const colours = [
            '#27e6a2',
            '#43d9ff',
            '#ffc857',
            '#ff6fa5',
            '#8b9cff'
        ];
    
        // Create the firework rocket
        const rocket = document.createElement('i');
        rocket.className = 'confetti-rocket';
    
        rocket.style.left = '50%';
        rocket.style.top = '90%';
    
        host.appendChild(rocket);
    
        // Rocket reaches 70% screen height, then explodes
        setTimeout(() => {
            rocket.remove();
    
            const particles = 150;
            const centreX = 50;
            const centreY = 20;
    
            for (let i = 0; i < particles; i++) {
                const piece = document.createElement('i');
    
                piece.className = 'confetti-explosion-piece';
    
                const angle = (Math.PI * 2 * i) / particles;

                // Random travel distance: 180–500px (each particle travels a random distance within this range).
                //const distance = 100 + Math.random() * 180;
                const distance = 180 + Math.random() * 320;
                
                const x = Math.cos(angle) * distance;
                const y = Math.sin(angle) * distance;
    
                piece.style.left = `${centreX}%`;
                piece.style.top = `${centreY}%`;
    
                piece.style.background =
                    colours[Math.floor(Math.random() * colours.length)];
    
                piece.style.setProperty('--burst-x', `${x}px`);
                piece.style.setProperty('--burst-y', `${y}px`);
    
                piece.style.width = `${4 + Math.random() * 5}px`;
                piece.style.height = `${4 + Math.random() * 5}px`;
                piece.style.borderRadius = '50%';
    
                host.appendChild(piece);
            }
    
            setTimeout(() => {
                host.innerHTML = '';
            }, 1800);
    
        }, 750);
    }

    /* =====================================================
       15.3 CONFETTI EXPERT CELEBRATION
       ===================================================== */
    function expertCelebration() {
        const host = $('confetti');
        if (!host) return;
    
        const colours = [
            '#FFD700',
            '#FFC857',
            '#FFFFFF',
            '#43D9FF',
            '#8B9CFF',
            '#27E6A2',
            '#FF6FA5'
        ];
    
        const fireworks = 10;
        const particlesPerFirework = 55;
    
        for (let f = 0; f < fireworks; f++) {
            const centreX = 15 + Math.random() * 70;
            const centreY = 15 + Math.random() * 45;
    
            const delay = f * 450;
    
            for (let i = 0; i < particlesPerFirework; i++) {
                const piece = document.createElement('i');
                piece.className = 'confetti-firework-piece';
    
                const angle = (Math.PI * 2 * i) / particlesPerFirework;
                const distance = 100 + Math.random() * 300;
    
                const x = Math.cos(angle) * distance;
                const y = Math.sin(angle) * distance;
    
                piece.style.left = `${centreX}%`;
                piece.style.top = `${centreY}%`;
    
                piece.style.backgroundColor =
                    colours[Math.floor(Math.random() * colours.length)];
    
                piece.style.setProperty('--burst-x', `${x}px`);
                piece.style.setProperty('--burst-y', `${y}px`);
    
                piece.style.width = `${4 + Math.random() * 5}px`;
                piece.style.height = `${4 + Math.random() * 5}px`;
                piece.style.borderRadius = '50%';
    
                piece.style.animationDelay = `${delay}ms`;
                piece.style.animationDuration = '1.5s';
    
                host.appendChild(piece);
            }
        }
    
        setTimeout(() => {
            host.innerHTML = '';
        }, 5500);
    }
    /* =====================================================
       16. RESET PLAYER PROGRESS
       ===================================================== */

    // Ask with the site's modern dialog when it is available (new design),
    // otherwise with the browser's own confirm box (classic design).
    function askConfirm(message, options = {}) {
        if (typeof window.siteConfirm === 'function') {
            return window.siteConfirm({ message, ...options });
        }
        return Promise.resolve(confirm(message));
    }

    async function reset() {
        const confirmed = await askConfirm(
            'Reset all CyberQuizzy progress, XP and hint credits?',
            {
                title: 'Restart your journey?',
                message: 'This resets your CyberQuizzy progress, XP, rank and hint credits, and takes you back to choosing a career pathway.',
                note: 'Your personal bests (best streak, best XP and best daily streak) are kept.',
                confirmLabel: 'Yes, restart journey',
                cancelLabel: 'Keep playing',
                tone: 'danger',
                icon: 'restart'
            }
        );

        if (!confirmed) return;

        // Forget this journey's agent character (js/cyberquiz-fx.js); the next journey picks a new one
        try { localStorage.removeItem('cqAgent'); } catch (e) {}

        // We reset everything for a new journey except the bestStreak, bestXP and bestDailyStreak for user challenge
        const bestStreak = state.bestStreak || 0;
        const bestXP = state.bestXP || 0;
        const bestDailyStreak = state.bestDailyStreak || 0;
        
        state = freshState();
        
        state.bestStreak = bestStreak;
        state.bestXP = bestXP;
        state.bestDailyStreak = bestDailyStreak;
        
        saveState();
        updateUI();

        $('quiz').classList.add('hidden');

        //toast('Progress reset.');

        // Restart career description animation
        const careerDescription = document.querySelector('.cq-career-description');

        if (careerDescription) {
            careerDescription.classList.remove('cq-career-started');
        
            // Restart CSS animation
            void careerDescription.offsetWidth;
        }

        showCareerSelection();
    }

    /* =====================================================
       17.1 DAILY CHALLENGE
       ===================================================== */

        function startDailyChallenge() {
            console.log('[CyberQuizzy] Daily Challenge clicked');
        
            const today = new Date().toISOString().slice(0, 10);
        
            if (state.dailyDone === today) {
                //console.log('[CyberQuizzy] Already completed today');
                toast('You have already completed today’s challenge.');
                return;
            }
        
            console.log('[CyberQuizzy] Starting mission', {
                rank: rankIndex(),
                questions: (window.CYBERQUIZ_QUESTIONS || []).length
            });

            // Discard previous day's unfinished challenge.
            if (state.dailyStartedDate !== today) {
                state.dailyMission = null;
                state.dailyProgress = 0;
                state.dailyResults = [];
                state.dailyXP = 0;
                state.dailyStartedDate = today;
                saveState();
            }
        
            startMission(rankIndex(), true);
        
            //console.log('[CyberQuizzy] Mission start function returned');
        }

    /* =====================================================
       17.2 DAILY BUTTON UPDATE
       ===================================================== */
    function updateDailyButton() {
        const today = new Date().toISOString().slice(0, 10);
        const dailyButton = $('daily');
    
        const completed = state.dailyDone === today;
    
        if (completed) {
            dailyButton.setAttribute('disabled', '');
        } else {
            dailyButton.removeAttribute('disabled');
        }
    }

    /* =====================================================
       17.2 DAILY STREAK UPDATE
       ===================================================== */
    function updateDailyStreak(today) {

        // Validate existing streak data.
        if (
            !state.dailyStreak ||
            !Number.isInteger(state.dailyStreak.count) ||
            state.dailyStreak.count < 0
        ) {
            state.dailyStreak = {
                count: 0,
                date: null
            };
        }
    
        const previousDate = state.dailyStreak.date;
    
        // Prevent duplicate updates on the same day.
        if (previousDate === today) {
            return 0;
        }
    
        const todayUTC = Date.parse(`${today}T00:00:00Z`);
    
        const previousUTC = previousDate
            ? Date.parse(`${previousDate}T00:00:00Z`)
            : NaN;
    
        const oneDay = 24 * 60 * 60 * 1000;
    
        if (
            previousDate &&
            Number.isFinite(previousUTC) &&
            todayUTC - previousUTC === oneDay
        ) {
            // Consecutive daily completion.
            state.dailyStreak.count++;
        } else {
            // First completion or a missed day.
            state.dailyStreak.count = 1;
        }

        state.dailyStreak.date = today;

        // Update the best consecutive-day personal record without an additional toast.
        updatePersonalRecord(
            'bestDailyStreak',
            state.dailyStreak.count
        );

        // Award bonus at each streak milestone.
        const milestone = PROGRESSION.dailyStreakLength;
    
        if (
            Number.isInteger(milestone) &&
            milestone > 0 &&
            state.dailyStreak.count > 0 &&
            state.dailyStreak.count % milestone === 0
        ) {
            const reward = PROGRESSION.dailyStreakBonus;
    
            if (Number.isFinite(reward) && reward > 0) {
                state.xp += reward;
                sessionXP += reward;
                const totalStreakReward = Math.floor(state.dailyStreak.count / milestone) * reward;
                if (fxHandlesCelebrations()) {
                    emit('milestone', { type: 'daily', days: state.dailyStreak.count, xp: reward });
                } else {
                    toast(`🎯 Daily streak milestone! +${totalStreakReward} XP · ${state.dailyStreak.count} consecutive days completed!`);
                }
            }
        }
    }

    /* ========================================
       PERSONAL RECORDS UPDATE
    ======================================== */
    
    function updatePersonalRecord(key, value, message = null) {
    
        const previousRecord = state[key] || 0;
    
        // Only update when the existing record is beaten.
        if (value <= previousRecord) {
            return false;
        }
    
        // Update the personal record.
        state[key] = value;
    
        // Display notification only when a message is provided.
        if (message) {
            toast(message);
        }
    
        return true;
    }

    
    /* =====================================================
       18. EVENT LISTENERS
       ===================================================== */

    $('start').addEventListener('click', () => {
        startMission();
    });

    $('daily').addEventListener(
        'click',
        startDailyChallenge
    );

    $('next').addEventListener(
        'click',
        nextQuestion
    );

    $('hint-button').addEventListener(
        'click',
        useHint
    );

    $('exit').addEventListener('click', () => {
        $('quiz').classList.add('hidden');
        emit('exit', { reason: 'exit' });

        $('journey').scrollIntoView({
            behavior: 'smooth'
        });
    });

    $('continue').addEventListener('click', () => {
        $('quiz').classList.add('hidden');
        emit('exit', { reason: 'continue' });

        $('journey').scrollIntoView({
            behavior: 'smooth'
        });
        /*
        if (rankIndex() >= 4) {
            toast(
                '★ Expert rank reached. Keep practising to sharpen your judgement!'
            );
        }*/
    });

    $('reset').addEventListener('click', reset);

    /* =====================================================
       19. INITIALISE CYBERQUIZ
       ===================================================== */

    updateUI();

    // Display daily tip
    displayDailyTip();

}

/*
export function initCyberQuizModal() {
    const modal = document.getElementById('cyberquizModal');
    const toggle = document.getElementById('cyberquizToggle');
    const close = document.getElementById('cyberquizClose');
    const backdrop = document.getElementById('cyberquizBackdrop');
    const dialog = modal?.querySelector('.cyberquiz-dialog');

    if (!modal || !toggle || !close || !backdrop || !dialog) {
        console.warn('CyberQuizzy modal elements were not found.');
        return;
    }

    // Prevent duplicate event listeners.
    if (modal.dataset.modalInitialised === 'true') return;
    modal.dataset.modalInitialised = 'true';

    let previousFocus = null;

    function openModal() {
        previousFocus = document.activeElement;

        // Start downloading the question bank while the player looks around.
        loadQuestionBank().catch(() => {});

        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('cyberquiz-modal-open');

        dialog.focus();
    }

    function closeModal() {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('cyberquiz-modal-open');

        previousFocus?.focus?.();
    }

    toggle.addEventListener('click', openModal);
    close.addEventListener('click', closeModal);
    backdrop.addEventListener('click', closeModal);

    modal.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            closeModal();
        }
    });
}

*/

export function initCyberQuizModal() {
    const modal = document.getElementById('cyberquizModal');
    const toggle = document.getElementById('cyberquizToggle');
    const close = document.getElementById('cyberquizClose');
    const backdrop = document.getElementById('cyberquizBackdrop');
    const dialog = modal?.querySelector('.cyberquiz-dialog');

    if (!modal || !toggle || !close || !backdrop || !dialog) {
        console.warn('CyberQuizzy modal elements were not found.');
        return;
    }

    // Prevent duplicate event listeners.
    if (modal.dataset.modalInitialised === 'true') return;
    modal.dataset.modalInitialised = 'true';

    const CYBERQUIZZY_HASH = '#cyberquizzy';

    let previousFocus = null;

    function openModal(updateUrl = true) {
        // Avoid reopening an already open modal.
        if (modal.classList.contains('is-open')) return;

        previousFocus = document.activeElement;

        // Start downloading the question bank while the player looks around.
        loadQuestionBank().catch(() => {});

        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('cyberquiz-modal-open');

        // Update the URL when opening CyberQuizzy.
        if (updateUrl && window.location.hash !== CYBERQUIZZY_HASH) {
            history.replaceState(null, '', CYBERQUIZZY_HASH);
        }

        dialog.focus();
    }

    function closeModal(updateUrl = true) {
        if (!modal.classList.contains('is-open')) return;

        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('cyberquiz-modal-open');

        // Always return to the root URL when closing.
        if (updateUrl) {
            history.replaceState(
                null,
                '',
                window.location.pathname
            );
        }

        previousFocus?.focus?.();
    }

    // Open CyberQuizzy when the button is clicked.
    toggle.addEventListener('click', () => openModal());

    // Close CyberQuizzy.
    close.addEventListener('click', () => closeModal());
    backdrop.addEventListener('click', () => closeModal());

    // Close CyberQuizzy when Escape is pressed.
    modal.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            closeModal();
        }
    });

    // Automatically open CyberQuizzy when visiting its direct URL.
    if (window.location.hash === CYBERQUIZZY_HASH) {
        openModal(false);
    }
}



export function initCyberQuizShare() {
    const shareButton = document.getElementById('cqShareButton');
    const shareMenu = document.getElementById('cqShareMenu');
    const copyButton = document.getElementById('cqCopyShareLink');

    if (!shareButton || !shareMenu || !copyButton) return;

    // Page information
    //const pageUrl = `${window.location.origin}/#cyberquizzy`;
    const pageUrl = `${window.location.origin}/cyberquizzy.html`;
    const pageTitle = 'CyberQuizzy - Your Cybersecurity Journey';
    const shareText = 'Enjoying CyberQuizzy? Help me spread the word!';

    const url = encodeURIComponent(pageUrl);
    const text = encodeURIComponent(shareText);

    // Social media sharing links
    document.getElementById('cqShareLinkedIn').href =
        `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;

    document.getElementById('cqShareFacebook').href =
        `https://www.facebook.com/sharer/sharer.php?u=${url}`;

    document.getElementById('cqShareX').href =
        `https://twitter.com/intent/tweet?url=${url}&text=${text}`;

    document.getElementById('cqShareWhatsApp').href =
        `https://wa.me/?text=${text}%20${url}`;

    // Dropdown controls
    const toggleShareMenu = () => {
        const isOpen = shareMenu.classList.toggle('active');
        shareButton.setAttribute('aria-expanded', String(isOpen));
    };

    const closeShareMenu = () => {
        shareMenu.classList.remove('active');
        shareButton.setAttribute('aria-expanded', 'false');
    };

    // Share button
    shareButton.addEventListener('click', async () => {

        // Native sharing on supported devices
        if (navigator.share) {
            try {
                await navigator.share({
                    title: pageTitle,
                    text: shareText,
                    url: pageUrl
                });

            } catch (error) {
                // Ignore user cancellation
                if (error.name !== 'AbortError') {
                    toggleShareMenu();
                }
            }

        } else {
            toggleShareMenu();
        }
    });

    // Copy link
    copyButton.addEventListener('click', async () => {
        const copyText = copyButton.querySelector('span');

        try {
            await navigator.clipboard.writeText(pageUrl);

            if (copyText) {
                copyText.textContent = 'Link copied!';
            }

            // Restore original label
            setTimeout(() => {
                if (copyText) {
                    copyText.textContent = 'Copy link';
                }
            }, 2000);

            closeShareMenu();

        } catch {
            if (copyText) {
                copyText.textContent = 'Unable to copy';
            }
        }
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (event) => {
        if (!shareButton.contains(event.target) &&
            !shareMenu.contains(event.target)) {
            closeShareMenu();
        }
    });

    // Close dropdown with Escape key
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeShareMenu();
        }
    });
}


export function initCyberQuizApp() {
    initCyberQuiz();
    initCyberQuizModal();
    initCyberQuizShare();
}

