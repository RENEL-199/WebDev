
/* =================================
   PELICAN PAGES - API CONFIGURATION
================================= */

// Stardew Valley community data package
const PACKAGE_VERSION = "1.1.0";

const IMAGE_CDN =
    `https://cdn.jsdelivr.net/npm/stardew-valley-data@${PACKAGE_VERSION}/`;

// =================================
// CATEGORY CONFIGURATION
// Modify this section to customize categories.
// =================================

const CATEGORY_CONFIG = {

    villagers: {
        label: "Villagers",
        eyebrow: "GET TO KNOW YOUR NEIGHBORS",

        filters: [
            { id: "all", label: "All villagers" },
            { id: "marriageable", label: "Marriage candidates" }
        ],

        loader: async api => api.villagers().get(),

        subtitle: item =>
            item.birthday
                ? `Birthday: ${item.birthday}`
                : "Pelican Town local",

        image: item => item.image,

        description: item =>
            item.description || "A familiar face around the valley.",

        filter: (items, filter) =>
            filter === "marriageable"
                ? items.filter(item => item.marriageable)
                : items
    },

    crops: {
        label: "Crops",
        eyebrow: "PLANT A LITTLE SOMETHING",

        filters: [
            { id: "all", label: "All crops" },
            { id: "spring", label: "Spring" },
            { id: "summer", label: "Summer" },
            { id: "fall", label: "Fall" }
        ],

        loader: async api => api.crops().get(),

        subtitle: item =>
            Array.isArray(item.seasons)
                ? item.seasons.join(" · ")
                : item.season || "Farm crop",

        image: item => item.image,

        description: item =>
            item.description || "A crop you can grow on your farm.",

        filter: (items, filter) =>
            filter === "all"
                ? items
                : items.filter(item =>
                    (item.seasons || [item.season])
                        .filter(Boolean)
                        .map(season => String(season).toLowerCase())
                        .includes(filter)
                )
    },

    fish: {
        label: "Fish",
        eyebrow: "SEE WHAT'S BITING",

        filters: [
            { id: "all", label: "All fish" }
        ],

        loader: async api => api.fish().get(),

        subtitle: item =>
            item.location || item.season || "A valley catch",

        image: item => item.image,

        description: item =>
            item.description || "A fish found in the waters around the valley.",

        filter: items => items
    },

    items: {
        label: "Items",
        eyebrow: "A LITTLE BIT OF EVERYTHING",

        filters: [
            { id: "all", label: "All items" }
        ],

        loader: async api => api.minerals().get(),

        subtitle: item =>
            item.category || item.type || "Mineral and gem",

        image: item => item.image,

        description: item =>
            item.description || "A curious find from around the valley.",

        filter: items => items
    }

};


// =================================
// GLOBAL VARIABLES
// =================================

let api;

let currentCategory = "villagers";
let currentFilter = "all";

let currentItems = [];
let visibleLimit = 12;

let modalInstance;


// =================================
// HTML ELEMENTS
// =================================

const grid = document.getElementById("entriesGrid");

const searchInput =
    document.getElementById("searchInput");

const loadMoreButton =
    document.getElementById("loadMore");


// =================================
// HELPER FUNCTIONS
// =================================

function escapeHTML(value = "") {

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

}


function itemName(item) {

    return item.name ||
        item.displayName ||
        item.id ||
        "Unknown entry";

}


function getImageUrl(item) {

    const path =
        CATEGORY_CONFIG[currentCategory].image(item);

    if (!path) return "";

    return path.startsWith("http")
        ? path
        : IMAGE_CDN + path.replace(/^\.?\//, "");

}


// =================================
// LOADING STATE
// =================================

function showLoading() {

    grid.innerHTML = `
        <div class="col-12">

            <div class="loading-state">

                <span class="spinner-border spinner-border-sm"></span>

                Gathering notes from the valley...

            </div>

        </div>
    `;

}


// =================================
// RENDER FILTER BUTTONS
// =================================

function renderFilters() {

    const filters =
        CATEGORY_CONFIG[currentCategory].filters;

    document.getElementById("filterRow").innerHTML =
        filters.map(filter => `

            <button
                class="filter-chip ${filter.id === currentFilter ? "active" : ""}"
                data-filter="${filter.id}">

                ${filter.label}

            </button>

        `).join("");

}


// =================================
// DISPLAY API DATA
// =================================

function renderEntries() {

    const config =
        CATEGORY_CONFIG[currentCategory];

    const query =
        searchInput.value.trim().toLowerCase();

    // Apply category filter
    let filtered =
        config.filter(currentItems, currentFilter);

    // Apply search
    if (query) {

        filtered = filtered.filter(item => {

            const searchableText = [

                itemName(item),
                item.description,
                item.location,
                item.category,
                item.type

            ].join(" ").toLowerCase();

            return searchableText.includes(query);

        });

    }

    // Limit displayed results
    const shown =
        filtered.slice(0, visibleLimit);

    // Update result count
    document.getElementById("resultsMeta").textContent =
        `${filtered.length} ${config.label.toLowerCase()} found`;

    // Show or hide Load More
    loadMoreButton.classList.toggle(
        "d-none",
        shown.length >= filtered.length
    );

    // Empty results
    if (!shown.length) {

        grid.innerHTML = `
            <div class="col-12">

                <div class="empty-state">
                    No entries found. Try another search, farmer.
                </div>

            </div>
        `;

        return;

    }

    // Generate cards
    grid.innerHTML = shown.map(item => {

        const name = itemName(item);
        const image = getImageUrl(item);
        const subtitle = config.subtitle(item) || "";

        return `

            <div class="col-6 col-md-4 col-lg-3">

                <article
                    class="entry-card"
                    data-id="${currentItems.indexOf(item)}"
                    tabindex="0"
                    role="button"
                    aria-label="View ${escapeHTML(name)}">

                    <div class="entry-image">

                        ${image ? `

                            <img
                                src="${escapeHTML(image)}"
                                alt="${escapeHTML(name)}"
                                loading="lazy"
                                onerror="this.style.display='none';
                                this.nextElementSibling.classList.remove('d-none')">

                        ` : ""}

                        <span class="image-fallback ${image ? "d-none" : ""}">
                            ✿
                        </span>

                    </div>

                    <div class="entry-body">

                        <div class="entry-type">
                            ${escapeHTML(config.label)}
                        </div>

                        <div class="entry-name">
                            ${escapeHTML(name)}
                        </div>

                        <div class="entry-sub">
                            ${escapeHTML(subtitle)}
                        </div>

                    </div>

                </article>

            </div>

        `;

    }).join("");

}


// =================================
// LOAD CATEGORY
// =================================

async function loadCategory(category) {

    currentCategory = category;
    currentFilter = "all";
    visibleLimit = 12;

    searchInput.value = "";

    const config =
        CATEGORY_CONFIG[category];

    // Update active category
    document.querySelectorAll(".category-tile")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.category === category
            );

        });

    // Update section heading
    document.getElementById("listTitle").innerHTML =
        `${config.label} <span class="heading-flower">✿</span>`;

    document.getElementById("listEyebrow").textContent =
        config.eyebrow;

    showLoading();
    renderFilters();

    try {

        currentItems =
            await config.loader(api);

        currentItems.sort((a, b) =>
            itemName(a).localeCompare(itemName(b))
        );

        renderEntries();

    } catch (error) {

        console.error("API loading error:", error);

        grid.innerHTML = `
            <div class="col-12">

                <div class="empty-state">
                    The valley's records could not be reached.
                    Check your connection and refresh the page.
                </div>

            </div>
        `;

        document.getElementById("resultsMeta").textContent =
            "Data unavailable";

    }

}


// =================================
// ENTRY DETAILS MODAL
// =================================

function openDetails(item) {

    const config =
        CATEGORY_CONFIG[currentCategory];

    const image =
        getImageUrl(item);

    const facts = [];

    if (item.birthday) {
        facts.push(`Birthday: ${item.birthday}`);
    }

    if (item.seasons) {
        facts.push(`Season: ${item.seasons.join(", ")}`);
    }

    if (item.location) {
        facts.push(`Location: ${item.location}`);
    }

    if (item.sellPrice != null) {
        facts.push(`Sell price: ${item.sellPrice}g`);
    }

    if (item.marriageable) {
        facts.push("Marriage candidate");
    }

    document.getElementById("modalContent").innerHTML = `

        <div class="detail-art">

            ${image ? `

                <img
                    src="${escapeHTML(image)}"
                    alt="${escapeHTML(itemName(item))}"
                    onerror="this.style.display='none'">

            ` : `<span class="image-fallback">✿</span>`}

        </div>

        <span class="eyebrow">
            ${escapeHTML(config.label)}
        </span>

        <h3>
            ${escapeHTML(itemName(item))}
        </h3>

        <p>
            ${escapeHTML(config.description(item))}
        </p>

        <div class="detail-facts">

            ${facts.map(fact => `

                <span class="fact-pill">
                    ${escapeHTML(fact)}
                </span>

            `).join("")}

        </div>

    `;

    modalInstance.show();

}


// =================================
// EVENT LISTENERS
// =================================

// Category selection
document.querySelectorAll(".category-tile")
    .forEach(button => {

        button.addEventListener("click", () => {

            loadCategory(button.dataset.category);

        });

    });


// Filter selection
document.getElementById("filterRow")
    .addEventListener("click", event => {

        const button =
            event.target.closest("[data-filter]");

        if (!button) return;

        currentFilter =
            button.dataset.filter;

        visibleLimit = 12;

        renderFilters();
        renderEntries();

    });


// Search
searchInput.addEventListener("input", () => {

    visibleLimit = 12;

    renderEntries();

});


// Load more
loadMoreButton.addEventListener("click", () => {

    visibleLimit += 12;

    renderEntries();

});


// Open modal
grid.addEventListener("click", event => {

    const card =
        event.target.closest(".entry-card");

    if (!card) return;

    const item =
        currentItems[Number(card.dataset.id)];

    openDetails(item);

});


// Keyboard accessibility
grid.addEventListener("keydown", event => {

    if (event.key !== "Enter" && event.key !== " ") {
        return;
    }

    const card =
        event.target.closest(".entry-card");

    if (!card) return;

    event.preventDefault();

    const item =
        currentItems[Number(card.dataset.id)];

    openDetails(item);

});


// =================================
// INITIALIZE WEBSITE
// =================================

modalInstance = new bootstrap.Modal(
    document.getElementById("entryModal")
);

async function initializeWebsite() {

    try {

        const packageModule = await import(
            "https://esm.sh/stardew-valley-data@1.1.0"
        );

        api = packageModule;
document.querySelectorAll(".category-card")
        await loadCategory(currentCategory);

    } catch (error) {

        console.error("API initialization failed:", error);

        grid.innerHTML = `
            <div class="col-12">

                <div class="empty-state">
                    Couldn't connect to the Stardew Valley data package.
                    Check your internet connection and reload.
                </div>

            </div>
        `;

        document.getElementById("resultsMeta").textContent =
            "API connection failed";

    }

}

initializeWebsite();
