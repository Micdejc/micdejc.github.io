# Michael Tchuindjang | Personal Website

Personal academic and professional website of **Michael Tchuindjang**, designed and developed by him to showcase his work in cybersecurity, AI security research, academic publications, professional activities, and selected achievements.

The website is hosted as a static GitHub Pages site and follows a modular structure so that new content can be added without unnecessarily modifying the main page.

---

## Website Structure

```text
micdejc.github.io/
│
├── index.html
├── cyberquizzy.html            CyberQuizzy landing page (link previews, opens the game)
├── manifest.json               (NEW) app details for the "Entire website" offline option
├── sw.js                       (NEW) saves the entire website offline, only if a visitor chooses it
│
├── apps/                       (NEW) offline apps: one module each, the website is not saved
│   ├── app.js                  shared script: loads one module, opens it, install button, offline status
│   ├── app.css                 the app's home screen (shown when the module is closed)
│   ├── app-sw.js               offline worker per app: saves only that app's files
│   ├── cyberquizzy/            CyberQuizzy app: index.html, manifest.json, icons/
│   ├── dln/                    DLN app: index.html, manifest.json, icons/
│   └── calendar/               Holidays & Events app: index.html, manifest.json, icons/
│
├── components/
│   ├── nav.html
│   ├── hero.html
│   ├── calendar.html
│   ├── game.html
│   ├── cyberquiz.html
│   ├── cookie.html
│   └── footer.html
│
├── sections/
│   ├── about.html
│   ├── research-statement.html
│   ├── research.html
│   ├── flagship.html
│   ├── publications.html
│   ├── news.html
│   ├── projects.html
│   ├── profiles.html
│   ├── experience.html
│   ├── achievements.html
│   ├── service.html
│   ├── mentorship.html
│   ├── features.html
│   ├── blog.html
│   ├── testimonials.html
│   └── contact.html
│
├── content/
│   ├── publications/
│   ├── news/
│   ├── flagship/
│   ├── mentorship/
│   ├── testimonials/
│   └── features/
│
├── blog/
│   └── posts/
│       ├── my-brief-introductory-story.html
│       ├── my-new-cybersecurity-article.html
│       └── ...
│
├── css/
│   ├── style.css
│   ├── terminal.css
│   ├── calendar.css
│   ├── feature-modal.css
│   ├── blog.css
│   ├── game.css
│   ├── cyberquiz.css
│   ├── cookie.css
│   ├── testimonials.css
│   ├── search.css
│   ├── modern.css              (NEW) site-wide modern design & theme colours
│   ├── cyberquiz-arena.css     (NEW) CyberQuizzy arena theme
│   ├── overlays-modern.css     (NEW) DLN game & calendar windows
│   ├── terminal-modern.css     (NEW) modern Terminal Mode
│   ├── search-modern.css       (NEW) search command palette
│   └── offline.css             (NEW) "Offline apps" window
│
├── js/
│   ├── main.js
│   ├── calendar.js
│   ├── feature.js
│   ├── feature-contributions.txt
│   ├── blog.js
│   ├── game.js
│   ├── cyberquiz.js
│   ├── question.js
│   ├── blog-posts.js
│   ├── daily-tips.js
│   ├── blog-data.txt
│   ├── search.js
│   ├── modern.js               (NEW) scroll reveal, card spotlight, progress bar
│   ├── cyberquiz-fx.js         (NEW) CyberQuizzy animations, sounds & shortcuts
│   ├── overlays-fx.js          (NEW) DLN radar, calendar colours, terminal boot & rain, search keys
│   └── offline.js              (NEW) "Offline apps" window: choose an app or the entire website
│
├── assets/
│   ├── favicon.png
│   ├── profile.png
│   ├── news/
│   ├── testimonials/
│   ├── features/
│   ├── icons/                  (NEW) app icons for the saved entire website ("Michael T.")
│   └── cyberquiz/
│       ├── characters/         (NEW) agent portraits (welcome and rank-up; *-2.webp = alternate characters, picked at random)
│       └── flags/              (NEW) country flags for the character name badges (flag-icons, MIT)
│
├── CV.pdf
└── README.md
```

---

# How the Website Is Organized

The website is divided into four main layers.

### `index.html`

The main entry point of the website.

It brings the overall page together and should generally only be modified when the site's overall structure or navigation needs to change.

### `components/`

Contains reusable site-wide elements such as:

- Navigation
- Hero/profile area
- Footer

### `sections/`

Contains the major sections displayed on the website.

Examples:

- About
- Research
- Publications
- News
- Features
- Mentorship
- Achievements
- Service
- Blogs
- Testimonials
- Contact

### `content/`

Contains individual items that belong to dynamic sections.

Examples:

- Individual publications
- Individual news items
- Individual flagship research
- Individual mentorship entries
- Individual testimonial quotes
- Individual professional features

This is normally where new content should be added.

---

# Adding New Content

The general rule is:

> **Add a new content file to the appropriate category, then register it with that category's content list.**

Do not create new content directly inside `index.html` unless the content is part of the permanent page structure.

---

# Publications

Publications are stored in:

```text
content/publications/
```

For example:

```text
content/publications/
├── refusalguard-m.html
├── human-machine-agreement.html
├── cutcaptcha.html
└── grammatical-mirage.html
```

## To add a new publication

1. Create a new HTML file inside:

```text
content/publications/
```

2. Give it a descriptive filename.

For example:

```text
content/publications/new-paper-title.html
```

3. Add the publication to the publication list in:

```text
content/publications/index.js
```

4. Add any associated image or asset under the appropriate `assets/` directory if required.

5. Test the website locally.

6. Commit and push the changes.

### Recommended filename format

Use lowercase and hyphens:

```text
new-paper-title.html
```

Avoid spaces and unnecessarily short names such as:

```text
paper1.html
```

---

# News & Updates

News items are stored in:

```text
content/news/
```

For example:

```text
content/news/
├── refusalguard-m.html
├── ieee-csr-2026.html
├── ukci-2025.html
└── uwe-engineering-showcase.html
```

## To add a new news item

1. Create a new file in:

```text
content/news/
```

2. Use a descriptive filename.

Example:

```text
content/news/new-award.html
```

3. Add the filename to the news content list.

```text
content/news/index.js
```

4. If the item has an image, place it in:

```text
assets/news/
```

5. Test locally.

6. Commit and push.

---

# Professional Features

The **Features** section is used for external professional contributions and appearances, such as:

- Expert contributions
- Industry reports
- Professional publications
- Media analysis
- Cybersecurity organizations
- AI reports
- External platforms

Features are stored in:

```text
content/features/
```

Current examples include:

```text
content/features/
├── uk-cyber-security-council.html
├── heads-talk.html
└── ai-and-partners.html
```

Associated logos are stored in:

```text
assets/features/
```

For example:

```text
assets/features/
├── uk-cyber-security-council.png
├── heads-talk.png
└── ai-and-partners.png
```

## To add a new feature

1. Create a new HTML file in:

```text
content/features/
```

2. Use a descriptive filename.

Example:

```text
content/features/new-organization.html
```

3. Add the organization's or publication's official logo to:

```text
assets/features/
```

4. Add the new feature to the Features content list.

```text
content/features/index.js
```

5. Include the relevant external link.

6. Ensure the logo has appropriate alternative text.

7. Test the feature on desktop and mobile.

8. Commit and push.

## Adding a Feature Contribution

Feature contributions are managed in `js/feature-contribution.txt` (NEW) in replacement of management in `js/feature-contribution.js` (OLD). You can add a new feature contribution by creating an entry in the feature contributions object, using a unique identifier as the key.

### 1. Feature Contribution Structure

Use the following syntax when adding a new feature contribution:

```javascript
"feature-contribution-name": {
    title: "Feature Contribution Title",

    type: "Feature Contribution Type",

    description:
        "Feature Contribution Brief Description",

    contributions: [
        {
            title: "Contribution title",

            description:
                "Contribution brief description.",

            url:
                "https://example.com",

            type:
                "Contribution Type"
        }

        // Add more contributions here.
    ]
},
```

### 2. Field Reference

#### Feature contribution properties

| Property | Description |
|---|---|
| `feature-contribution-name` | Unique identifier for the feature contribution. Use a descriptive, URL-friendly name. |
| `title` | Display title of the feature contribution. |
| `type` | Type or category of the feature contribution. |
| `description` | Brief description of the feature contribution. |
| `contributions` | Array containing the individual contributions associated with the feature. |

#### Individual contribution properties

| Property | Description |
|---|---|
| `title` | Title of the individual contribution. |
| `description` | Brief description of the contribution. |
| `url` | URL linking to the contribution or its associated resource. |
| `type` | Category or format of the contribution, such as `Expert Analysis`, `Publication`, or `Interview`. |

### 3. Example

The following example demonstrates how to add a feature contribution with multiple entries:

```javascript
"heads-talk-analysis": {
    title: "Heads Talk Analysis",

    type: "Media Contributions",

    description:
        "Expert analysis and commentary on cybersecurity and emerging technology.",

    contributions: [
        {
            title: "Cybersecurity Expert Analysis",

            description:
                "Expert insights on emerging cybersecurity threats and industry developments.",

            url:
                "https://example.com/contribution",

            type:
                "Expert Analysis"
        },

        {
            title:
                "Another Heads Talk Contribution",

            description:
                "Short description of the contribution.",

            url:
                "https://example.com/another-contribution",

            type:
                "Expert Analysis"
        }
    ]
},
```

---

# Mentorship

Mentorship entries are stored in:

```text
content/mentorship/
```

For example:

```text
content/mentorship/
├── chris-mayo.html
└── mohammed-almasabi.html
```

## To add a new mentorship entry

1. Create a new HTML file in:

```text
content/mentorship/
```

2. Use a descriptive filename.

Example:

```text
content/mentorship/student-name.html
```

3. Add the file to the mentorship content list.

```text
content/mentorship/index.js
```

4. Add any relevant external publication or project links.

5. Test locally.

6. Commit and push.

---

# Testimonials

Testimonials are stored in:

```text
content/testimonials/
```

For example:

```text
content/testimonials/
├── amy.html
├── phil.html
├── thilini.html
└── douglas.html
```

## To add a new testimonial

1. Create a new HTML file inside:

```text
content/testimonials/
```

2. Give it a descriptive filename.

For example:

```text
content/testimonials/new-testimonial-title.html
```

3. Add the testimonial to the testimonial list in:

```text
content/testimonials/index.js
```

4. Add any associated image or asset under the appropriate `assets/` directory if required.

5. Test the website locally.

6. Commit and push the changes.

---

# Blog

The website includes a modular Blog system for publishing cybersecurity, AI security, LLM security, research, and professional insights.

### Add a New Blog Post

1. Create a new HTML file in:

```text
blog/posts/
```

Example:

```text
blog/posts/ai-security-governance.html
```

2. Add the article using this structure:
```html
<article class="blog-article">

    <header class="blog-article-header">

        <h1>
            Your Blog Title
        </h1>

        <div class="blog-article-meta">
            <span>
                22 September 2026
            </span>
        </div>

    </header>

    <div class="blog-content">

        <p>
            Your article content goes here.
        </p>

        <h2>
            Your Section
        </h2>

        <p>
            More content goes here.
        </p>

    </div>

</article>
```
3. Register the post in:

```text
js/blog-data.txt (NEW)
```
in replacement of

```text
sections/blog.html (OLD)
```
Add the following inside `#blog-source`:
```html
<article
    class="blog-entry"
    data-title="Your Blog Title"
    data-slug="your-blog-title"
    data-date="2026-09-22"
    data-category="AI Security"
    data-type="internal"
    data-url="blog/posts/ai-security-governance.html"
    data-description="A short description of the article."
    data-tags="AI Security,Cybersecurity"
></article>
```
4. Save and refresh the website.

A template for new blog posts is provided in `blog/posts/my-new-cybersecurity-article.html` for reference. The Blog system automatically generates the preview, calculates reading time from `.blog-content`, and handles filtering, pagination, and the full article view.

---

# Adding Images and Other Assets

Static assets are stored under:

```text
assets/
```

Use the appropriate subdirectory whenever possible.

### Profile images

```text
assets/profile.png
```

### News images

```text
assets/news/
```

### Feature logos

```text
assets/features/
```

If a new content category requires many images, create a dedicated directory.

For example:

```text
assets/projects/
```

Keep filenames descriptive and use lowercase with hyphens.

---

# Adding a New Content Category

If a new type of content is needed in the future, follow the existing modular pattern.

For example, a future **Talks & Presentations** category could use:

```text
content/talks/
├── conference-presentation.html
├── webinar.html
└── guest-lecture.html
```

with a corresponding section under:

```text
sections/
```

and any required assets under:

```text
assets/
```

The new category should follow the same organizational principles as Publications, News, Mentorship, and Features.

---

# Adding a New Website Section

A new section should normally be created when the website needs to introduce a **new type of information**, rather than simply adding another item to an existing category.

Examples of appropriate future sections:

- Talks & Presentations
- Media
- Teaching
- Research Datasets
- Software & Tools
- Consulting
- Press Coverage

Before creating a new section, check whether the content already belongs naturally in an existing category.

For example:

- A new paper → **Publications**
- A new award announcement → **News**
- A new external report contribution → **Features**
- A new student project → **Mentorship**
- A new research tool → potentially **Projects**

This keeps the website organized and prevents unnecessary duplication.

---

# Naming Conventions

Use descriptive, lowercase filenames with hyphens.

Recommended:

```text
refusalguard-m.html
grammatical-mirage.html
uk-cyber-security-council.html
new-research-award.html
```

Avoid:

```text
Paper1.html
New Paper.html
feature_01.html
test.html
```

The filename should make the purpose of the content immediately clear.

---

# External Links

When adding external content, link directly to the relevant official publication, organization, report, paper, or profile whenever possible.

Examples include:

- Official organization websites
- Publisher pages
- Conference pages
- Research repositories
- Professional reports
- Media articles
- GitHub repositories
- ORCID
- Google Scholar
- LinkedIn

Avoid unnecessary intermediary links.

---

# Logos and Branding

For professional Features, use the official logo of the relevant organization or publication whenever appropriate.

Recommended location:

```text
assets/features/
```

Keep logos:

- High quality
- Appropriately sized
- Proportionally displayed
- Clearly identifiable

Do not unnecessarily edit or distort organizational logos.

---

# Updating Existing Content

If an existing item needs to be corrected or updated:

1. Locate the relevant file under `content/`.
2. Edit that file directly.
3. Do not create a duplicate unless the update represents a genuinely new item.
4. Check associated assets and links.
5. Test locally.
6. Commit and push.

---

# Changing the Website Structure

Changes to the overall structure should generally be made in:

```text
index.html
```

or:

```text
sections/
components/
```

Examples include:

- Adding a new navigation item
- Reordering major sections
- Changing the hero area
- Adding a new permanent section
- Modifying the footer

Routine content additions should **not** require restructuring the website.

---

# Styling

General website styling is located in:

```text
css/style.css
```

Terminal-mode styling is located in:

```text
css/terminal.css
```

When introducing a new component, prefer adding new CSS selectors rather than modifying unrelated existing components.

This reduces the risk of unintentionally changing other parts of the website.

---

# JavaScript

The main JavaScript file is:

```text
js/main.js
```

The content categories have their own loaders inside:

```text
content/
```

For normal content updates, there should usually be no need to modify `main.js`.

Only modify the JavaScript structure when:

- Adding a new content category
- Changing how content is loaded
- Adding a new interactive feature
- Changing the website's overall behavior

---

# Calendar

The website includes an integrated calendar designed to provide a broad view of important dates, holidays, and observances throughout the year.

## Features

- **UK public holidays** and bank holidays
- **Religious observances** from multiple traditions
- **Cultural and international observances**
- **Awareness days and commemorative events**
- **Upcoming-event notifications** with dynamically generated reminders
- **Responsive calendar interface** for desktop and mobile devices

## Data Sources

The calendar combines data from established calendar and holiday datasets to provide broader coverage than a standard UK public-holiday calendar.

The implementation currently uses:

- **Hebcal** for Jewish holidays and observances
- **Hindu festival data** for Hindu religious observances
- Additional calendar data sources for UK holidays and broader international observances

Where possible, events are represented using their official or commonly recognized names, dates, and relevant descriptions.

---

# Games & Hobbies

The website includes **DLN (Deviner Le Nombre)**, an interactive number-guessing game designed and developed by me.

Players progress through increasingly challenging levels by guessing a randomly generated number, with attempts, hints, bonuses, super hits, and scores tracked throughout the session. The game also includes animated feedback for correct and incorrect guesses, level progression, and new records.

The game runs entirely in the browser and does **not require a database or server-side storage**. Game progress and the current high score are stored locally in the browser using `localStorage`, allowing them to persist across page refreshes and browser sessions. The saved data is specific to each browser and device and is not shared between users.

The game is integrated directly into the website through a responsive modal and automatically follows the site's light and dark themes.


# CyberQuizzy

**CyberQuizzy** is an interactive cybersecurity quiz available on my personal website, developed by me, and designed to test cybersecurity knowledge, strengthen security awareness, and develop practical skills through engaging, scenario-based questions.

## Seven cybersecurity pathways
- 🧑‍💼 **Cybersecurity Consultant:** Build broad cybersecurity knowledge and expertise across multiple domains.
- 🛡️ **Security Operations (SOC):** Detect, investigate and respond to cyber threats.
- 🎯 **Penetration Testing:** Identify vulnerabilities and assess security weaknesses.
- ⚖️ **Governance, Risk & Compliance (GRC):** Manage security risks, governance and compliance.
- 🧑‍💻 **Security Engineering:** Design, implement and maintain secure systems.
- ☁️ **Cloud Security:** Protect cloud infrastructure, applications and data.
- 🕵️ **Digital Forensics:** Investigate incidents and analyse digital evidence.

## Five Progressive Levels

- 🥉 **Associate** – Build foundational cybersecurity knowledge.
- 🥈 **Professional** – Apply security principles to everyday workplace scenarios.
- 🥇 **Practitioner** – Analyse threats and make practical security decisions.
- 🎖️ **Architect** – Explore security architecture, risk management, and system design.
- 🏆 **Expert** – Tackle advanced challenges involving security strategy, governance, and emerging threats.

## Key Features

- **Topic-based questions:** Explore phishing, password security, identity and access management, incident response, cloud security, AI security, and more.
- **5,000 Unique Questions:** Access an extensive question bank covering a wide range of cybersecurity topics, career paths and difficulty levels.
- **Explanations:** Learn why an answer is correct and reinforce key cybersecurity concepts.
- **Hints:** Get guidance when you need help answering a question.
- **Multiple Question Formats:** Test your knowledge with True or False, Single-Choice and Multiple-Selection questions.
- **Daily Challenge:** Put your knowledge to the test with a daily challenge.
- **Interactive learning:** Strengthen your cybersecurity knowledge through practical scenarios and progressive difficulty levels.

CyberQuizzy aims to make cybersecurity learning practical, engaging, and accessible, helping users recognise threats, apply security principles, and make better-informed security decisions. Game progress is saved locally in the browser using `localStorage`, ensuring persistence across page refreshes and browser sessions.

**Disclaimer:** These levels are learning milestones, not professional certifications. 

---
# Local Testing

Before publishing changes, test the website locally.

Because the site loads some content dynamically, it should be served through a local web server rather than opened directly as a `file://` document.

For example:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

Check the website on:

- Desktop
- Tablet
- Mobile

Also check the browser console for errors.

---

# Content Addition Checklist

Before adding new content:

- [ ] Identify the correct category.
- [ ] Create a descriptive filename.
- [ ] Add the content to the appropriate `content/` directory.
- [ ] Register the new item with the category.
- [ ] Add required images or logos.
- [ ] Check all external links.
- [ ] Check image alternative text.
- [ ] Test desktop layout.
- [ ] Test mobile layout.
- [ ] Check terminal mode if relevant.
- [ ] Check the browser console.
- [ ] Commit the changes.
- [ ] Push to GitHub.

---

# New Category Checklist

When creating a completely new category:

- [ ] Create the appropriate directory under `content/`.
- [ ] Create the corresponding section under `sections/`.
- [ ] Create the category's content list/loader.
- [ ] Add the category to the main website structure.
- [ ] Add navigation if appropriate.
- [ ] Create any required CSS.
- [ ] Create an assets directory if needed.
- [ ] Test desktop and mobile layouts.
- [ ] Test terminal mode if applicable.
- [ ] Update this README.

---

# GitHub Pages Deployment

The website is hosted through GitHub Pages.

After making changes:

```bash
git add .
git commit -m "Update website"
git push
```

GitHub Pages will deploy the updated repository according to the repository's configured Pages settings.

Allow a short period for the changes to become visible online.

---

# Recommended Commit Messages

Keep commit messages short and descriptive.

Examples:

```text
Add new publication
Add UKCSC feature
Update research profile
Add conference news
Update mentorship section
Add new professional achievement
Update website navigation
```

Avoid vague messages such as:

```text
update
changes
stuff
website
```

---

# Maintenance Principles

The website should remain:

- **Modular**: content is separated into manageable files.
- **Simple**: avoid unnecessary frameworks or infrastructure.
- **Maintainable**: future updates should be straightforward.
- **Consistent**: new content should follow existing layouts.
- **Accessible**: images, links, and navigation should remain usable.
- **Responsive**: content should work across desktop, tablet, and mobile.
- **Professional**: external links and organizational branding should be accurate.
- **Lightweight**: avoid unnecessary dependencies.

---

# Quick Reference

| Task                   | Location                 |
| ---------------------- | ------------------------ |
| Main website structure | `index.html`             |
| Navigation             | `components/nav.html`    |
| Hero/profile           | `components/hero.html`   |
| Footer                 | `components/footer.html` |
| Cookie Notice          | `components/cookie.html` |
| Major page sections    | `sections/`              |
| Blogs                  | `blog/posts/`          |
| Publications           | `content/publications/`  |
| News                   | `content/news/`          |
| Mentorship             | `content/mentorship/`    |
| Professional Features  | `content/features/`      |
| General styling        | `css/style.css`          |
| Terminal styling       | `css/terminal.css`       |
| Main JavaScript        | `js/main.js`             |
| Calendar JavaScript    | `js/calendar.js`         |
| Game JavaScript        | `js/game.js`             |
| Cyber quiz JavaScript  | `js/cyberquiz.js`        |
| Cyber quiz Database    | `js/question.js`         |
| Blog JavaScript        | `js/blog.js`             |
| Daily tip JavaScript   | `js/daily-tips.js`             |
| Profile assets         | `assets/`                |
| News images            | `assets/news/`           |
| Feature logos          | `assets/features/`       |
| CV                     | `CV.pdf`                 |

---

# General Rule for Future Updates

When adding something new, first ask:

> **Is this a new type of content, or is it another item within an existing category?**

If it belongs to an existing category, add a new content item there.

If it represents a genuinely new type of information, consider creating a new section and category.

The goal is to keep the website easy to maintain as the number of publications, achievements, professional contributions, research activities, and other content grows.


# Copyright and Intellectual Property

© Michael Tchuindjang. All rights reserved.

All original content, website design, visual elements, branding, graphics, and source code contained in this repository are the intellectual property of Michael Tchuindjang.

---

## Design Layer

The visual design is applied by two files that load after everything else:

- `css/modern.css`: colour tokens for the Light, Dark-Light and Dark themes, plus the floating glass navigation, aurora background, gradient typography, glowing cards and responsive tweaks. Terminal Mode is left untouched.
- `js/modern.js`: scroll-progress bar, scroll-reveal animations, the mouse-follow spotlight on cards and the tilt on the hero profile card. It respects `prefers-reduced-motion`.

Fonts: Space Grotesk (headings), Inter (body) and JetBrains Mono (labels), loaded from Google Fonts in `index.html`.

To return to the previous look, remove the `css/modern.css` link and the `js/modern.js` script from `index.html`.

---

## CyberQuizzy Arena

CyberQuizzy has its own "cyber range" look and game effects, layered on top of the existing game. It follows the site theme (Light, Dark-Light or Dark; Terminal Mode uses Dark):

- `css/cyberquiz-arena.css`: the arena theme, with one colour-token set per site theme at the top of the file, role cards, mission HUD, answer states, result screen and overlays. It also recolours the Performance overview tooltips, including the arrow under each tooltip (`.cq-stat-tooltip-message::before` and `::after`), so the arrow matches the tooltip's border and background.
- `js/cyberquiz-fx.js`: mission briefing with a 3-2-1 countdown, focus mode during missions, answer timer, segmented progress bar, XP pop-ups, particle bursts, streak combos, synthesised sound effects (with a mute button), keyboard shortcuts (A–E or 1–5, H for hint, Enter for next), graded result ring with stars, and the rank-up overlay.
- **Agent welcome:** after a player picks a career pathway and presses *Start Journey*, the matching character from the CyberQuizzy artwork materialises on a holographic stage with the pathway name, the career title, speech bubbles and a good-luck message. It closes after 14.5 seconds (9 seconds with speech bubbles off), on *Let's go* or on Enter/Esc. Portraits are in `assets/cyberquiz/characters/` and load only when needed. Each pathway has one or more characters, listed in `AGENT_IMAGES` in `js/cyberquiz-fx.js`. When a pathway has several, one is picked at random when the player starts a journey (*Start Journey*). That character is saved in the browser (`localStorage` key `cqAgent`) and appears at every rank-up of that journey, even after a refresh. Resetting the journey deletes the saved character (in `reset()` in `js/cyberquiz.js`), and the next *Start Journey* makes a new random pick. To add a character, put a new `.webp` in the folder and add its file name to that pathway's list. To replace art, keep the file name and bump its `?v=` number so browsers fetch the new image. Current characters:
  - Generalist: `generalist.webp` (Security Consultant, Corver Strauss, Germany), `generalist-2.webp` (Infosec Consultant, Thomas Chin, China)
  - SOC: `soc.webp` (SOC Analyst, Felix Mbakira, Cameroon)
  - Pentest: `pentest.webp` (Penetration Tester, Yoann Soxxx, France)
  - GRC: `grc.webp` (GRC Professional, Eva Dorrata, Bulgaria)
  - Security Engineering: `security-engineering.webp` (DevSecOps, Kumar Sundai, India), `security-engineering-2.webp` (Security Engineer, Yin Lik Yo, Hong Kong)
  - Cloud Security: `cloud-security.webp` (Cloud Security Expert, Helen Pringle, Switzerland), `cloud-security-2.webp` (Cloud Security Consultant, Zenet Hijabi, Saudi Arabia)
  - Digital Forensics: `digital-forensics.webp` (Forensic Analyst, Amaka Stavey, Nigeria)

  Each character's name and country flag appear in a badge on the welcome screen only (bottom-left), when the player starts a journey. The country name shows on hover and is read by screen readers. Names, countries and flag codes are set in `AGENT_PROFILES` in `js/cyberquiz-fx.js`. To switch back to the original random agent ID badge (`AGENT ID · 4821`), set `const SHOW_AGENT_NAMES = false;` near the top of the agent section of that file; set it to `true` for names and flags. Either way, the badge is only on the welcome screen.

  **Share your achievement:** the result screen has a **📣 Share my achievement** button, and the rank-up screen has **📣 Share** next to *Claim rank*. Both open a share window with a 1200 × 630 image made in the browser (the size social networks preview). The image shows the player's character, rank, career title, total XP and overall accuracy (across every question they have answered), plus a congratulation signed "Michael Tchuindjang, Creator of CyberQuizzy" and "Join the #CyberQuizzyChallenge". The window offers:
  - *Share…* (the phone's share sheet with the image, where supported),
  - *Download image* and *Copy post*,
  - links to LinkedIn, X, Facebook and WhatsApp with a ready-made post that challenges others to play.

  The post text, link and hashtag are `SHARE_URL`, `SHARE_TAG` and `shareMessage()` in `js/cyberquiz-fx.js`. Nothing is uploaded: the image is created on the player's device.

  **Daily Challenge welcome:** before a Daily Challenge, and before its countdown, the player's journey character appears. It shows the daily streak (for example "🔥 2-day streak · keep it alive today!") and one circle per day of the 3-day cycle, where the last circle is the +50 XP bonus day. A line says how many days are left to the bonus. The character then says one of three encouraging messages (`DAILY_MESSAGES` in `js/cyberquiz-fx.js`) and wishes the player luck. After *Start challenge*, Enter, or about 11.5 seconds, the usual 3-2-1 countdown starts. The streak length and bonus come from `PROGRESSION.dailyStreakLength` and `dailyStreakBonus` in `js/cyberquiz.js`.

  **Speech bubbles:** on the welcome screen the character "speaks" in speech bubbles next to them. First come two of their quotes, from the CyberQuizzy character stories. Then comes **Your mission**, which links their story to the player's career and stays on screen. Each bubble starts with a short "typing…" animation. Hovering the card pauses the bubbles and the auto-close timer. With speech bubbles on, the welcome closes after 14.5 seconds instead of 9. The quotes and missions are in `AGENT_PROFILES` (`quotes` and `mission`), and are shown upright, without quotation marks. To turn the bubbles off, set `const SHOW_AGENT_QUOTES = false;` just below `SHOW_AGENT_NAMES`. With reduced motion turned on, all three bubbles are shown at once without animation. The pathway description ("Start your journey as …") is hidden on the welcome screen with `display: none` on `.cq-agent-desc` in `css/cyberquiz-arena.css`, because the career screen already shows it. Delete that line to show it again. The rank-up screen shows just the character, the rank emblem and the `LEVEL n` label, as originally. The flags are small SVG files in `assets/cyberquiz/flags/`, from [flag-icons](https://github.com/lipis/flag-icons) (MIT licence). To add a country, copy its `4x3/<code>.svg` file from that project into the folder. A new character needs an entry there too, or it is shown without a badge.
- **Rank-up celebration:** when a player completes a rank, their pathway character jumps for joy on a stage tinted with the new rank's colour, the rank emblem flies in and lands beside them, and the screen shows the completed rank, the promotion (old career title → new career title) and a congratulations message (a special one for reaching Expert).
- `js/cyberquiz.js` emits events (`cq:start`, `cq:question`, `cq:pick`, `cq:answer`, `cq:hint`, `cq:finish`, `cq:exit`) that the FX layer listens to. Scoring, XP, streaks, credits and saved progress are unchanged.

To return to the previous CyberQuizzy look, remove `css/cyberquiz-arena.css` and `js/cyberquiz-fx.js` from the loader script at the end of `index.html`.

---

## Games, Calendar & Terminal Mode

- `css/overlays-modern.css`: modern, theme-aware windows for the DLN game and the Events & Holidays calendar (and the holiday notification), built on the site theme colours from `css/modern.css`.
- `css/terminal-modern.css`: the modern Terminal Mode: phosphor palette, JetBrains Mono, window title bars with traffic lights, powerline prompt, glowing headings, CRT scanlines and vignette.
- `js/overlays-fx.js`: the DLN range radar and guess history, stat and win/lose animations, calendar category colours and entrance animation, the digital-rain background and the boot sequence shown when Terminal Mode is switched on.

- **Confirm dialog:** `js/overlays-fx.js` also provides `window.siteConfirm({ title, message, note, confirmLabel, cancelLabel })`, a modern, theme-aware confirmation dialog (returns a Promise). CyberQuizzy's *Restart journey* and the DLN game's *Start new game* / *Restart* use it; in the classic design they fall back to the browser's own confirm box.
- `css/search-modern.css`: the site search as an animated, theme-aware command palette (Ctrl/⌘ K). `js/overlays-fx.js` adds arrow-key navigation, Enter to open the highlighted result and the keyboard-hints footer.

Game rules, scores, search results and saved data are unchanged. To return to the previous look, remove the `css/terminal-modern.css` link and the other files from the loader script at the end of `index.html`.

### Performance

The design is tuned to stay as light as the original theme:

- No backdrop blur on page content (only on the navigation bar and on open windows).
- No endless repainting animations on the page; the few that remain run a few times and use transform/opacity only. Animations inside the game, calendar and search windows pause while those windows are closed.
- The styles and scripts for CyberQuizzy, the DLN game, the calendar and search (`css/cyberquiz-arena.css`, `css/overlays-modern.css`, `css/search-modern.css`, `js/cyberquiz-fx.js`, `js/overlays-fx.js`) load after the page has finished loading, or immediately on the first click or key press, so they never delay the first paint.
- Character animations (the agent welcome and the rank-up) move only with transform and opacity. Glows are drawn once rather than animated, the overlay uses a solid backdrop instead of a live blur, the spinning halo and rays stop after two turns, and there are fewer sparks. While a character overlay is open, every animation behind it is paused. Each portrait is downloaded and decoded before it is needed: when a role is picked for the welcome, and when a mission starts for the rank-up. With reduced motion turned on, the portraits appear without moving.

---

## Design Switch (Modern / Classic)

Visitors can switch between the modern design and the original (classic) design with the **New design** toggle switch (on = new design, off = original design). The switch is always in the **Theme** menu; on wide screens (1280 px and up, outside Terminal Mode) it is also shown directly in the navigation bar. The choice is remembered in the browser (`localStorage` key `siteDesign`) and the page reloads in the chosen design.

- The switches live in `components/nav.html` (buttons with `role="switch"` and the class `js-design-toggle`). Its styles are in a small `<style>` block in the `<head>` of `index.html`, so it looks right in both designs.
- A small script in the `<head>` of `index.html` switches off `css/modern.css` and `css/terminal-modern.css` before the first paint when the classic design is chosen.
- In the classic design, `js/modern.js` does nothing and the loader at the end of `index.html` skips the CyberQuizzy, game, calendar and search styles and effects, so the original design runs exactly as before.

## Offline apps (CyberQuizzy, DLN, Holidays & Events)

Visitors can install **one module at a time** as an offline app, or choose to save the **entire website**. Nothing is saved unless they choose an option.

**How visitors get an app:** Extras menu → **Offline apps** (`js/offline.js`, styles in `css/offline.css`). It lists the three apps; *Get the app* opens the app's page, where they install it:
- Android / desktop Chrome: the **Install app** button on the app page, or the browser menu → *Install app*.
- iPhone (Safari): Share → *Add to Home Screen*.
- Desktop Firefox (no *Install* button): on Windows, the **Add tab to taskbar** button in the address bar pins the app as its own window.
- Any desktop browser, without installing: open the app page once while online and **bookmark it** (for example `micdejc.github.io/apps/cyberquizzy/`). The bookmark then opens the app even with no internet.

On desktop, installed apps appear in the Start menu (Windows) or `~/Applications/` (Mac); the saved files are kept in the browser's own storage, not in the Downloads folder. Clearing the browser's data for the site deletes the offline copy; one online visit saves it again.

Each app page shows "✓ Ready to use offline" once its files are saved.

**Files:**

```
apps/
├── app.js            shared script: loads ONE module, opens it, install button, offline status
├── app.css           the app's home screen (shown when the module is closed)
├── app-sw.js         service worker, registered per app with ?app=… and that app's folder as scope;
│                     saves only that app's files (FILES) and, for the calendar, the holiday libraries
├── cyberquizzy/      index.html, manifest.json, icons/   (~4.5 MB on the device)
├── dln/              index.html, manifest.json, icons/   (~0.3 MB)
└── calendar/         index.html, manifest.json, icons/   (~1 MB with holiday libraries)
```

- Each app page sets `window.SITE_ROOT = "../../"` so shared scripts find the site's assets (used by `js/cyberquiz-fx.js` for characters and flags).
- Online, every file comes from the live website, so apps always show your latest version. Offline, saved copies are used.
- Progress (CyberQuizzy, DLN) and the theme are shared with the website on the same device.
- **After changing a module's files,** raise `CACHE_VERSION` in `apps/app-sw.js`. **If you change the calendar library versions** in `CALENDAR_CONFIG` (`js/calendar.js`), update `LIBRARIES` in `apps/app-sw.js` too.
**Entire website:** the last option in the window, *Save for offline*. It registers the root `sw.js`, which saves about 11 MB (pages, components, CSS, JS, CyberQuizzy, profile photo; news and blog photos once viewed) and shows "✓ saved". It also adds `manifest.json` (icons in `assets/icons/`) so the site can be installed as the "Michael T." app. *Remove* deletes it from the device. The choice is remembered in `localStorage` (`websiteOffline`); for visitors who never choose it, `js/offline.js` makes sure no website worker or saved copy is left. The single-module apps keep working on their own, because their workers have a more specific scope (`apps/<app>/`). After a large site update, raise `CACHE_VERSION` in `sw.js`.
