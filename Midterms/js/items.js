const DATA_ROOT =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/data/";
const IMAGE_ROOT =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/";

const SOURCES = [
    ["Tools", "tools.json"],
    ["Weapons", "weapons.json"],
    ["Minerals", "minerals.json"],
    ["Forageables", "forageables.json"],
    ["Artisan Goods", "artisan-goods.json"],
    ["Crafting", "crafting.json"],
    ["Rings", "rings.json"],
    ["Special Items", "special-items.json"]
];

const itemGrid = document.getElementById("itemGrid");
const itemCount = document.getElementById("itemCount");
const categoryCount = document.getElementById("categoryCount");
const resultsCount = document.getElementById("resultsCount");
const itemSearch = document.getElementById("itemSearch");
const globalSearch = document.getElementById("globalSearch");
const categoryFilters = document.getElementById("categoryFilters");
const loadingState = document.getElementById("itemLoading");
const errorState = document.getElementById("itemError");
const emptyState = document.getElementById("itemEmpty");
const retryButton = document.getElementById("retryItems");

let items = [];
let currentCategory = "all";
let searchQuery = "";

async function loadItems() {
    loadingState.classList.remove("d-none");
    errorState.classList.add("d-none");
    emptyState.classList.add("d-none");
    itemGrid.innerHTML = "";

    try {
        const responses = await Promise.all(
            SOURCES.map(async ([category, filename]) => {
                const response = await fetch(DATA_ROOT + filename);
                if (!response.ok) {
                    throw new Error(`Unable to load ${category}.`);
                }

                const data = await response.json();
                const collection = Array.isArray(data) ? data : Object.values(data);
                return collection
                    .filter(item => item && item.name)
                    .map(item => normalizeItem(item, category));
            })
        );

        items = responses
            .flat()
            .filter((item, index, collection) =>
                collection.findIndex(other => other.name === item.name) === index
            )
            .sort((a, b) => a.name.localeCompare(b.name));

        if (!items.length) {
            throw new Error("No valid item data was found.");
        }

        updateStatistics();
        buildCategoryFilters();
        loadingState.classList.add("d-none");
        displayItems();
    } catch (error) {
        console.error("Items API Error:", error);
        loadingState.classList.add("d-none");
        errorState.classList.remove("d-none");
        resultsCount.textContent = "Unable to load items.";
    }
}

function normalizeItem(item, category) {
    const levelImage = item.levels && item.levels.length
        ? item.levels.find(level => level.image)?.image
        : null;

    return {
        name: item.name,
        category,
        description: item.description || item.recipe || "A valuable Stardew Valley item.",
        image: item.image || levelImage,
        sellPrice: item.sellPrice ?? item.price ?? null,
        damage: item.damageMin || item.damageMax
            ? `${item.damageMin ?? 0}-${item.damageMax ?? 0}`
            : null,
        type: item.type || item.kind || null
    };
}

function updateStatistics() {
    itemCount.textContent = items.length;
    categoryCount.textContent = new Set(items.map(item => item.category)).size;
}

function buildCategoryFilters() {
    categoryFilters.innerHTML =
        '<button class="item-category-btn active" data-category="all">All items</button>';

    [...new Set(items.map(item => item.category))].forEach(category => {
        const button = document.createElement("button");
        button.className = "item-category-btn";
        button.dataset.category = category;
        button.textContent = category;
        categoryFilters.appendChild(button);
    });

    categoryFilters.querySelectorAll(".item-category-btn").forEach(button => {
        button.addEventListener("click", () => {
            categoryFilters.querySelectorAll(".item-category-btn").forEach(other =>
                other.classList.remove("active")
            );
            button.classList.add("active");
            currentCategory = button.dataset.category;
            displayItems();
        });
    });
}

function getItemImage(imagePath) {
    if (!imagePath) return "";
    if (imagePath.startsWith("http")) return imagePath;
    return IMAGE_ROOT + imagePath.replace(/^\/+/, "");
}

function displayItems() {
    const query = searchQuery.toLowerCase();
    const filteredItems = items.filter(item => {
        const matchesCategory = currentCategory === "all" ||
            item.category === currentCategory;
        const matchesSearch = !query ||
            item.name.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query) ||
            item.category.toLowerCase().includes(query);
        return matchesCategory && matchesSearch;
    });

    itemGrid.innerHTML = "";
    emptyState.classList.toggle("d-none", filteredItems.length > 0);
    resultsCount.textContent = `${filteredItems.length} item${filteredItems.length === 1 ? "" : "s"}`;

    filteredItems.forEach(item => {
        const column = document.createElement("div");
        column.className = "col-6 col-md-4 col-lg-3 col-xl-2";

        const image = getItemImage(item.image);
        const value = item.sellPrice
            ? `<div class="item-card-value">${item.sellPrice}g sell price</div>`
            : item.damage
                ? `<div class="item-card-value">${item.damage} damage</div>`
                : "";

        column.innerHTML = `
            <article class="item-card">
                <div class="item-image">
                    ${image
                        ? `<img src="${escapeAttribute(image)}" alt="${escapeHTML(item.name)}" loading="lazy">`
                        : `<i class="bi bi-box-seam item-image-fallback"></i>`}
                </div>
                <h3 class="item-name">${escapeHTML(item.name)}</h3>
                <span class="item-card-category">${escapeHTML(item.category)}</span>
                <p class="item-description">${escapeHTML(item.description)}</p>
                ${value}
            </article>
        `;
        column.querySelector(".item-card").addEventListener("click", () => {
            window.location.href =
                `items-details.html?item=${encodeURIComponent(item.name)}&category=${encodeURIComponent(item.category)}`;
        });
        column.querySelector(".item-card").style.cursor = "pointer";
        itemGrid.appendChild(column);
    });
}

itemSearch.addEventListener("input", event => {
    searchQuery = event.target.value.trim();
    displayItems();
});

globalSearch.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        itemSearch.value = globalSearch.value;
        searchQuery = globalSearch.value.trim();
        displayItems();
        document.querySelector(".items-results")
            .scrollIntoView({ behavior: "smooth" });
    }
});

retryButton.addEventListener("click", loadItems);
loadItems();

function escapeHTML(value) {
    const element = document.createElement("div");
    element.textContent = String(value ?? "");
    return element.innerHTML;
}

function escapeAttribute(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;");
}
