/* ==========================================
   STARDEW VALLEY VILLAGERS API
========================================== */

const API_URL =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/data/villagers.json";

const IMAGE_BASE =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/";

// DOM ELEMENTS
const villagerGrid = document.getElementById("villagerGrid");
const villagerCount = document.getElementById("villagerCount");
const marriageableCount = document.getElementById("marriageableCount");
const resultsCount = document.getElementById("resultsCount");
const searchInput = document.getElementById("villagerSearch");
const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const emptyState = document.getElementById("emptyState");
const retryButton = document.getElementById("retryButton");
const modalContent = document.getElementById("villagerModalContent");
const villagerModalElement = document.getElementById("villagerModal");

// APPLICATION STATE
let villagers = [];
let visibleVillagers = [];   // what the grid currently shows (used for prev/next)
let currentFilter = "all";
let currentSeason = "all";
let searchQuery = "";

// Gift categories, in the order the in-game gift tab uses
const GIFT_TASTES = [
    { key: "loves",    label: "Loves",    icon: "bi-heart-fill" },
    { key: "likes",    label: "Likes",    icon: "bi-hand-thumbs-up-fill" },
    { key: "neutral",  label: "Neutral",  icon: "bi-dash-circle-fill" },
    { key: "dislikes", label: "Dislikes", icon: "bi-hand-thumbs-down-fill" },
    { key: "hates",    label: "Hates",    icon: "bi-x-circle-fill" }
];

const SEASON_ICONS = {
    spring: "🌸", summer: "☀️", fall: "🍂", winter: "❄️"
};


// ==========================================
// FETCH API DATA
// ==========================================

async function loadVillagers() {

    loadingState.classList.remove("d-none");
    errorState.classList.add("d-none");
    emptyState.classList.add("d-none");

    villagerGrid.innerHTML = "";

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to fetch villager data.");
        }

        const data = await response.json();

        villagers = Array.isArray(data) ? data : data.data;

        if (!Array.isArray(villagers)) {
            throw new Error("Invalid villager data format.");
        }

        villagerCount.textContent = villagers.length;
        if (marriageableCount) {
            marriageableCount.textContent =
                villagers.filter(villager => villager.marriageable).length;
        }
        loadingState.classList.add("d-none");

        displayVillagers();

    } catch (error) {

        console.error("Villager API Error:", error);

        loadingState.classList.add("d-none");
        errorState.classList.remove("d-none");

        resultsCount.textContent = "Unable to load villagers.";

    }

}


// ==========================================
// HELPERS
// ==========================================

function getVillagerImage(imagePath) {

    if (!imagePath) {
        return "";
    }

    if (imagePath.startsWith("https://") || imagePath.startsWith("http://")) {
        return imagePath;
    }

    return IMAGE_BASE + imagePath.replace(/^\.?\//, "");

}

function capitalize(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

function formatBirthday(birthday) {

    if (!birthday || !birthday.season) {
        return "Birthday unknown";
    }

    return `${capitalize(birthday.season)} ${birthday.day}`;

}

// Gift entries can be plain strings or objects with a name
function giftName(gift) {
    return typeof gift === "string" ? gift : (gift && gift.name) || "";
}

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];

    });

}


// ==========================================
// FILTER VILLAGERS
// ==========================================

function getFilteredVillagers() {

    return villagers.filter(villager => {

        const matchesSearch =
            villager.name.toLowerCase().includes(searchQuery);

        const matchesType =
            currentFilter === "all" ||
            (currentFilter === "marriageable" && villager.marriageable) ||
            (currentFilter === "other" && !villager.marriageable);

        const matchesSeason =
            currentSeason === "all" ||
            villager.birthday?.season?.toLowerCase() === currentSeason;

        return matchesSearch && matchesType && matchesSeason;

    });

}


// ==========================================
// DISPLAY VILLAGER CARDS
// ==========================================

function displayVillagers() {

    visibleVillagers = getFilteredVillagers();

    villagerGrid.innerHTML = "";

    resultsCount.textContent =
        `Showing ${visibleVillagers.length} of ${villagers.length} villagers`;

    emptyState.classList.toggle("d-none", visibleVillagers.length !== 0);

    visibleVillagers.forEach(villager => {

        const image = getVillagerImage(villager.image);
        const birthday = formatBirthday(villager.birthday);
        const type = villager.marriageable ? "Marriage Candidate" : "Villager";

        const column = document.createElement("div");
        column.className = "col-6 col-md-4 col-lg-3 col-xl-2";

        column.innerHTML = `

            <article
                class="villager-card"
                tabindex="0"
                role="button"
                aria-label="View ${escapeHTML(villager.name)} details"
            >

                <div class="villager-portrait">
                    <img
                        src="${escapeHTML(image)}"
                        alt="${escapeHTML(villager.name)}"
                        loading="lazy"
                        onerror="this.style.display='none'"
                    >
                </div>

                <h3 class="villager-name">${escapeHTML(villager.name)}</h3>

                <p class="villager-birthday">
                    <i class="bi bi-calendar-heart"></i>
                    ${escapeHTML(birthday)}
                </p>

                <span class="villager-type">${type}</span>

            </article>

        `;

        const card = column.querySelector(".villager-card");

        card.addEventListener("click", () => showVillagerDetails(villager));

        card.addEventListener("keydown", event => {

            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                showVillagerDetails(villager);
            }

        });

        villagerGrid.appendChild(column);

    });

}


// ==========================================
// VILLAGER PROFILE MODAL
// ==========================================

function buildFacts(villager) {

    const facts = [
        ["Birthday", formatBirthday(villager.birthday)],
        ["Home", villager.address],
        ["Job", villager.occupation],
        ["Romance", villager.marriageable ? "Can be married" : "Not a candidate"]
    ];

    // Skip rows the API has no data for (except birthday, which always shows)
    return facts
        .filter(([label, value]) => label === "Birthday" || value)
        .map(([label, value]) => `
            <div class="vp-fact">
                <dt>${label}</dt>
                <span class="vp-leader" aria-hidden="true"></span>
                <dd>${escapeHTML(value)}</dd>
            </div>
        `).join("");

}

function buildGiftSection(villager) {

    // Only show the tastes that actually have gifts
    const tastes = GIFT_TASTES
        .map(taste => ({
            ...taste,
            items: (villager[taste.key] || []).map(giftName).filter(Boolean)
        }))
        .filter(taste => taste.items.length);

    if (!tastes.length) {
        return `<p class="vp-empty">No gift preferences listed for this villager.</p>`;
    }

    const tabs = tastes.map((taste, index) => `
        <button
            type="button"
            role="tab"
            class="vp-tab ${index === 0 ? "active" : ""}"
            data-taste="${taste.key}"
            aria-selected="${index === 0}"
        >
            <i class="bi ${taste.icon}"></i>
            ${taste.label}
            <span class="vp-tab-count">${taste.items.length}</span>
        </button>
    `).join("");

    const panels = tastes.map((taste, index) => `
        <ul
            class="vp-gifts ${index === 0 ? "" : "d-none"}"
            role="tabpanel"
            data-panel="${taste.key}"
        >
            ${taste.items.map(item => `<li class="gift-item">${escapeHTML(item)}</li>`).join("")}
        </ul>
    `).join("");

    return `
        <div class="vp-tabs" role="tablist">${tabs}</div>
        ${panels}
    `;

}

function showVillagerDetails(villager) {

    const image = getVillagerImage(villager.image);
    const season = (villager.birthday?.season || "").toLowerCase();

    // Position in the current list, for the prev / next buttons
    const index = visibleVillagers.indexOf(villager);
    const canBrowse = index !== -1 && visibleVillagers.length > 1;

    modalContent.innerHTML = `

        <article class="vp" data-season="${escapeHTML(season)}">

            <header class="vp-header">

                <div class="vp-portrait">
                    <img
                        src="${escapeHTML(image)}"
                        alt="${escapeHTML(villager.name)}"
                        onerror="this.style.display='none'"
                    >
                </div>

                <div class="vp-intro">

                    <h2 class="vp-name">${escapeHTML(villager.name)}</h2>

                    <div class="vp-badges">
                        <span class="vp-badge">
                            ${villager.marriageable ? "Marriage Candidate" : "Villager"}
                        </span>
                        <span class="vp-badge vp-badge-season">
                            ${SEASON_ICONS[season] || ""}
                            ${escapeHTML(formatBirthday(villager.birthday))}
                        </span>
                    </div>

                    <p class="vp-description">
                        ${escapeHTML(villager.description || "No description available.")}
                    </p>

                </div>

            </header>

            <section class="vp-section">
                <h3 class="vp-title">Profile</h3>
                <dl class="vp-facts">${buildFacts(villager)}</dl>
            </section>

            <section class="vp-section">
                <h3 class="vp-title">Gift Preferences</h3>
                ${buildGiftSection(villager)}
            </section>

            ${canBrowse ? `
                <nav class="vp-nav" aria-label="Browse villagers">
                    <button type="button" class="vp-nav-btn" data-dir="-1">
                        <i class="bi bi-chevron-left"></i> Previous
                    </button>
                    <span class="vp-nav-pos">${index + 1} / ${visibleVillagers.length}</span>
                    <button type="button" class="vp-nav-btn" data-dir="1">
                        Next <i class="bi bi-chevron-right"></i>
                    </button>
                </nav>
            ` : ""}

        </article>

    `;

    // Gift tabs
    modalContent.querySelectorAll(".vp-tab").forEach(tab => {

        tab.addEventListener("click", () => {

            modalContent.querySelectorAll(".vp-tab").forEach(t => {
                t.classList.toggle("active", t === tab);
                t.setAttribute("aria-selected", t === tab);
            });

            modalContent.querySelectorAll(".vp-gifts").forEach(panel => {
                panel.classList.toggle("d-none", panel.dataset.panel !== tab.dataset.taste);
            });

        });

    });

    // Previous / next villager
    modalContent.querySelectorAll(".vp-nav-btn").forEach(button => {

        button.addEventListener("click", () => {
            stepVillager(index, Number(button.dataset.dir));
        });

    });

    bootstrap.Modal.getOrCreateInstance(villagerModalElement).show();

}

function stepVillager(index, direction) {

    const total = visibleVillagers.length;
    const next = (index + direction + total) % total;

    showVillagerDetails(visibleVillagers[next]);

}

// Arrow keys browse villagers while the profile is open
document.addEventListener("keydown", event => {

    if (!villagerModalElement.classList.contains("show")) {
        return;
    }

    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
        return;
    }

    const nav = modalContent.querySelector(".vp-nav-pos");

    if (!nav) {
        return;
    }

    const current = parseInt(nav.textContent, 10) - 1;

    stepVillager(current, event.key === "ArrowLeft" ? -1 : 1);

});


// ==========================================
// SEARCH
// ==========================================

searchInput.addEventListener("input", event => {

    searchQuery = event.target.value.toLowerCase().trim();
    displayVillagers();

});


// ==========================================
// TYPE FILTERS
// ==========================================

document.querySelectorAll(".filter-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        currentFilter = button.dataset.filter;

        displayVillagers();

    });

});


// ==========================================
// SEASON FILTERS
// ==========================================

document.querySelectorAll(".season-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".season-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        currentSeason = button.dataset.season;

        displayVillagers();

    });

});


// ==========================================
// RETRY API
// ==========================================

retryButton.addEventListener("click", loadVillagers);


// ==========================================
// GLOBAL SEARCH
// ==========================================

document.getElementById("globalSearch").addEventListener("keydown", event => {

    if (event.key === "Enter") {

        searchInput.value = event.target.value;
        searchQuery = event.target.value.toLowerCase().trim();

        displayVillagers();

        document.querySelector(".villager-results")
            .scrollIntoView({ behavior: "smooth" });

    }

});


// ==========================================
// INITIALIZE
// ==========================================

loadVillagers();