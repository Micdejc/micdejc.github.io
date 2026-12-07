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

 
/* ================= YEAR FILTER =================
   One button per year found in the publications' <span class="publication-year">,
   newest first, plus "All". Under "All", a divider line separates the years.
   It reuses the news filter button style. */

function buildYearFilters(container) {

    const filters = document.getElementById("publication-filters");

    if (!filters) {
        return;
    }

    const publications = Array.from(
        container.querySelectorAll(".publication")
    );

    // Remember each publication's year.
    publications.forEach(publication => {
        publication.dataset.year =
            publication.querySelector(".publication-year")?.textContent.trim() || "";
    });

    // Newest year first (publications of the same year keep their order),
    // with a divider line before each year.
    container.querySelectorAll(".publication-year-divider").forEach(d => d.remove());

    publications
        .slice()
        .sort((a, b) => b.dataset.year.localeCompare(a.dataset.year))
        .forEach(publication => container.appendChild(publication));

    const dividers = [];
    let previousYear = null;

    Array.from(container.querySelectorAll(".publication")).forEach(publication => {
        const year = publication.dataset.year;
        if (year && year !== previousYear) {
            const divider = document.createElement("div");
            divider.className = "publication-year-divider";
            divider.setAttribute("role", "separator");
            divider.textContent = year;
            container.insertBefore(divider, publication);
            dividers.push(divider);
        }
        previousYear = year;
    });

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
        button.setAttribute("aria-pressed", String(value === "all"));

        button.addEventListener("click", () => {

            filters.querySelectorAll("button").forEach(b =>
                b.setAttribute("aria-pressed", String(b === button))
            );

            publications.forEach(publication => {
                publication.hidden =
                    value !== "all" && publication.dataset.year !== value;
            });

            // Divider lines only when "All" is selected
            dividers.forEach(divider => {
                divider.hidden = value !== "all";
            });

        });

        filters.appendChild(button);

    });

}

window.loadPublications = loadPublications;
