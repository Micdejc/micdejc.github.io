const publicationFiles = [
    "refusalguard-m.html",
    "human-machine-agreement.html",
    "cutcaptcha.html",
    "grammatical-mirage.html"
];

export async function loadPublications() {

    const container = document.getElementById("publication-list");

    if (!container) {
        return;
    }

    for (const file of publicationFiles) {

        try {

            const response = await fetch(
                `content/publications/${file}`
            );

            if (!response.ok) {
                console.error(`Could not load ${file}`);
                continue;
            }

            const html = await response.text();

            container.insertAdjacentHTML(
                "beforeend",
                html
            );

        } catch (error) {

            console.error(
                `Error loading publication ${file}:`,
                error
            );

        }

    }

    addAbstractToggles(container);

    addCitationButtons(container);

    buildYearFilters(container);

}


/* ================= ABSTRACTS =================
   A publication with a <p class="publication-abstract">…</p> in its HTML
   file shows its abstract under the authors, cut to three lines, with a
   "Read more" button to show it all. Publications without one are unchanged. */

const ABSTRACT_PREVIEW_CHARS = 240;   // shorter abstracts are shown in full, without a button

function addAbstractToggles(container) {

    container.querySelectorAll(".publication-abstract").forEach((abstract, index) => {

        if (abstract.dataset.ready === "true") {
            return;
        }

        abstract.dataset.ready = "true";
        abstract.id = abstract.id || `publication-abstract-${index}`;

        if (abstract.textContent.trim().length <= ABSTRACT_PREVIEW_CHARS) {
            return;
        }

        abstract.classList.add("is-clamped");

        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "publication-abstract-toggle";
        toggle.textContent = "Read more";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", abstract.id);

        toggle.addEventListener("click", () => {
            const open = abstract.classList.toggle("is-open");
            toggle.textContent = open ? "Show less" : "Read more";
            toggle.setAttribute("aria-expanded", String(open));
        });

        abstract.after(toggle);

        // If it already fits in three lines (wide screens), no button is needed.
        requestAnimationFrame(() => {
            if (abstract.offsetParent !== null && abstract.scrollHeight <= abstract.clientHeight + 1) {
                abstract.classList.remove("is-clamped");
                toggle.remove();
            }
        });

    });

}


/* ================= BIBTEX CITATION =================
   A publication with a <pre class="publication-bibtex" hidden>…</pre> in its
   HTML file gets a "Cite" button next to its links. Clicking it shows the
   BibTeX with a "Copy" button. Publications without that tag are unchanged. */

function addCitationButtons(container) {

    container.querySelectorAll(".publication").forEach((publication, index) => {

        const source = publication.querySelector(".publication-bibtex");
        const links = publication.querySelector(".publication-links");

        if (!source || !links || publication.querySelector(".publication-cite-btn")) {
            return;
        }

        // Tidy the BibTeX: drop the indentation it has in the HTML file.
        const lines = source.textContent.replace(/^\n+|\s+$/g, "").split("\n");
        const indent = Math.min(...lines.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length));
        const bibtex = lines.map(l => l.slice(indent)).join("\n");

        // "Cite" button, styled like the other links
        const button = document.createElement("button");
        button.type = "button";
        button.className = "text-link publication-cite-btn";
        //button.textContent = "Cite";
        button.innerHTML =
            '<svg class="cite-icon" viewBox="0 0 24 24" aria-hidden="true">' +
            '<path d="M10 7H5v6h3l-2 4h3l2-4V7zm9 0h-5v6h3l-2 4h3l2-4V7z"/></svg>Cite';
        button.setAttribute("aria-label", "Cite this publication (show BibTeX)");
        button.setAttribute("aria-expanded", "false");

        // Panel with the BibTeX and a Copy button
        const panel = document.createElement("div");
        panel.className = "publication-bibtex-panel";
        panel.id = `publication-bibtex-${index}`;
        panel.hidden = true;
        button.setAttribute("aria-controls", panel.id);

        const pre = document.createElement("pre");
        pre.textContent = bibtex;

        const copy = document.createElement("button");
        copy.type = "button";
        copy.className = "text-link publication-copy-btn";
        copy.textContent = "Copy BibTeX";

        panel.append(pre, copy);
        links.appendChild(button);
        links.after(panel);

        button.addEventListener("click", () => {
            panel.hidden = !panel.hidden;
            button.setAttribute("aria-expanded", String(!panel.hidden));
        });

        copy.addEventListener("click", async () => {
            let copied = false;

            try {
                await navigator.clipboard.writeText(bibtex);
                copied = true;
            } catch (error) {
                // Older browsers: select the text and copy it
                const range = document.createRange();
                range.selectNodeContents(pre);
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                try { copied = document.execCommand("copy"); } catch (e) {}
            }

            copy.textContent = copied ? "Copied ✓" : "Select and copy the text above";
            setTimeout(() => { copy.textContent = "Copy BibTeX"; }, 2000);
        });

    });

}


/* ================= YEAR FILTER, TITLE SEARCH AND PAGINATION =================
   - One button per year found in the publications' <span class="publication-year">,
     newest first, plus "All".
   - A search box on the titles (<h3>).
   - Pages of PUBLICATIONS_PER_PAGE results, like the news archive.
   - Under "All", a divider line separates the years.
   All of them work together and reuse the news styles. */

const PUBLICATIONS_PER_PAGE = 5;

function buildYearFilters(container) {

    const filters = document.getElementById("publication-filters");
    const search = document.getElementById("publicationSearch");
    const clearSearch = document.getElementById("clearPublicationSearch");
    const empty = document.getElementById("publication-empty");
    const count = document.getElementById("publication-results-count");
    const pagination = document.getElementById("publication-pagination");
    const previous = document.getElementById("publicationPrevious");
    const next = document.getElementById("publicationNext");
    const pageStatus = document.getElementById("publicationPageStatus");

    // Newest year first; publications of the same year keep their order.
    const publications = Array.from(container.querySelectorAll(".publication"));

    publications.forEach(publication => {
        publication.dataset.year =
            publication.querySelector(".publication-year")?.textContent.trim() || "";
        /*
        publication.dataset.title =
            (publication.querySelector("h3")?.textContent || "")
                .replace(/\s+/g, " ").trim().toLowerCase();*/
        // Search text: the title and, when there is one, the abstract
        publication.dataset.title =
            [
                publication.querySelector("h3")?.textContent || "",
                publication.querySelector(".publication-abstract")?.textContent || ""
            ].join(" ").replace(/\s+/g, " ").trim().toLowerCase();
    });

    publications.sort((a, b) => b.dataset.year.localeCompare(a.dataset.year));
    publications.forEach(publication => container.appendChild(publication));

    let activeYear = "all";
    let query = "";
    let currentPage = 1;

    function render() {

        // Publications that match the year and the search
        const matches = publications.filter(publication =>
            (activeYear === "all" || publication.dataset.year === activeYear) &&
            (!query || publication.dataset.title.includes(query))
        );

        const totalPages = Math.max(1, Math.ceil(matches.length / PUBLICATIONS_PER_PAGE));
        currentPage = Math.min(Math.max(currentPage, 1), totalPages);

        const start = (currentPage - 1) * PUBLICATIONS_PER_PAGE;
        const pageItems = new Set(matches.slice(start, start + PUBLICATIONS_PER_PAGE));

        // Show only this page's publications
        publications.forEach(publication => {
            publication.hidden = !pageItems.has(publication);
        });

        // Year dividers (only under "All"), before the first publication of each year on this page
        container.querySelectorAll(".publication-year-divider").forEach(d => d.remove());

        if (activeYear === "all") {
            let previousYear = null;
            publications.forEach(publication => {
                if (publication.hidden) return;
                const year = publication.dataset.year;
                if (year && year !== previousYear) {
                    const divider = document.createElement("div");
                    divider.className = "publication-year-divider";
                    divider.setAttribute("role", "separator");
                    divider.textContent = year;
                    container.insertBefore(divider, publication);
                }
                previousYear = year;
            });
        }

        // Count, empty message and pagination
        const total = matches.length;

        if (empty) empty.hidden = total > 0;

        if (count) {
            count.hidden = total === 0;
            count.textContent = total
                ? `Showing ${total} publication${total === 1 ? "" : "s"}`
                : "";
        }

        if (pagination) pagination.hidden = total <= PUBLICATIONS_PER_PAGE;
        if (previous) previous.disabled = currentPage <= 1;
        if (next) next.disabled = currentPage >= totalPages;
        if (pageStatus) pageStatus.textContent = `Page ${currentPage} of ${totalPages}`;
    }

    // Year buttons
    if (filters) {

        const years = [...new Set(
            publications.map(p => p.dataset.year).filter(Boolean)
        )].sort((a, b) => b.localeCompare(a));

        filters.replaceChildren();

        [["all", "All"], ...years.map(y => [y, y])].forEach(([value, label]) => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "news-filter-btn";
            button.textContent = label;
            button.dataset.year = value;
            button.setAttribute("aria-pressed", String(value === activeYear));

            button.addEventListener("click", () => {
                activeYear = value;
                currentPage = 1;
                filters.querySelectorAll("button").forEach(b =>
                    b.setAttribute("aria-pressed", String(b === button))
                );
                render();
            });

            filters.appendChild(button);

        });

    }

    // Title and abstract search
    //if (search) {
    // Title and abstract search: only offered when the publications fill more than one page
    const searchBox = search?.closest(".publication-search");
    const manyPages = publications.length > PUBLICATIONS_PER_PAGE;

    if (searchBox) searchBox.style.display = manyPages ? "" : "none";

    if (search && manyPages) {

        const updateSearch = () => {
            query = search.value.replace(/\s+/g, " ").trim().toLowerCase();
            if (clearSearch) clearSearch.hidden = search.value.length === 0;
            currentPage = 1;
            render();
        };

        search.oninput = updateSearch;

        if (clearSearch) {
            clearSearch.onclick = () => {
                search.value = "";
                updateSearch();
                search.focus();
            };
        }

    }

    // Previous / Next
    if (previous) previous.onclick = () => { currentPage--; render(); };
    if (next) next.onclick = () => { currentPage++; render(); };

    render();

}

window.loadPublications = loadPublications;
