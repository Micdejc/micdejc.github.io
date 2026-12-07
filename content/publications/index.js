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

    buildYearFilters(container);

}

 
const PUBLICATIONS_PER_PAGE = 2;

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
        publication.dataset.title =
            (publication.querySelector("h3")?.textContent || "")
                .replace(/\s+/g, " ").trim().toLowerCase();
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

    // Title search
    //if (search) {
    // Title search: only offered when the publications fill more than one page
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
