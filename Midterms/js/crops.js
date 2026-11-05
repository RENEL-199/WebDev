


const API_URL =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/data/crops.json";

const IMAGE_BASE =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/";

const cropGrid = document.getElementById("cropGrid");
const resultsCount = document.getElementById("resultsCount");
const cropCount = document.getElementById("cropCount");

const searchInput = document.getElementById("cropSearch");

const loadingState = document.getElementById("cropLoading");
const errorState = document.getElementById("cropError");
const emptyState = document.getElementById("cropEmpty");

const retryButton = document.getElementById("retryCrops");

let crops = [];
let currentFilter = "all";
let currentSeason = "all";
let searchQuery = "";




async function loadCrops() {

    if (!cropGrid || !loadingState || !errorState ||
        !emptyState || !resultsCount) {
        console.error("Required crop HTML elements are missing.");
        return;
    }

    loadingState.classList.remove("d-none");
    errorState.classList.add("d-none");
    emptyState.classList.add("d-none");

    cropGrid.innerHTML = "";

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();

        crops = Array.isArray(data)
            ? data
            : Array.isArray(data.data)
                ? data.data
                : Object.values(data);

        crops = crops.filter(crop => crop && crop.name);

        if (!crops.length) {
            throw new Error("No valid crop data found.");
        }

        crops.sort((a, b) =>
            a.name.localeCompare(b.name)
        );

        if (cropCount) {
            cropCount.textContent = crops.length;
        }

        loadingState.classList.add("d-none");

        displayCrops();

    } catch (error) {

        console.error("Crop loading failed:", error);

        loadingState.classList.add("d-none");
        errorState.classList.remove("d-none");

        resultsCount.textContent = "Unable to load crops.";

    }

}




function getCropImage(path) {

    if (!path) return "";

    if (path.startsWith("http")) return path;

    return new URL(
        path.replace(/^\/+/, ""),
        IMAGE_BASE
    ).href;

}




function getCategory(crop) {

    const category = (crop.category || "").toLowerCase();

    if (category.includes("flower")) return "flower";
    if (category.includes("fruit")) return "fruit";
    if (category.includes("vegetable")) return "vegetable";

    return "other";

}




function formatPrice(price) {

    if (price == null || isNaN(Number(price))) {
        return "N/A";
    }

    return `${Number(price).toLocaleString("en-US")}g`;

}




function getSeasonClass(crop) {

    const seasons = crop.seasons || [];

    return seasons.length === 1
        ? `season-${seasons[0].toLowerCase()}`
        : "";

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




function getFilteredCrops() {

    return crops.filter(crop => {

        const matchesSearch =
            crop.name.toLowerCase().includes(searchQuery);

        const matchesCategory =
            currentFilter === "all" ||
            getCategory(crop) === currentFilter;

        const seasons = (crop.seasons || []).map(
            season => season.toLowerCase()
        );

        const matchesSeason =
            currentSeason === "all" ||
            seasons.includes(currentSeason);

        return matchesSearch &&
            matchesCategory &&
            matchesSeason;

    });

}




function displayCrops() {

    const filteredCrops = getFilteredCrops();

    cropGrid.innerHTML = "";

    resultsCount.textContent =
        `Showing ${filteredCrops.length} of ${crops.length} crops`;

    emptyState.classList.toggle(
        "d-none",
        filteredCrops.length !== 0
    );

    filteredCrops.forEach(crop => {

        const column = document.createElement("div");

        column.className = "col-6 col-md-4 col-lg-3 col-xl-2";

        const image = getCropImage(crop.image);

        const seasons = (crop.seasons || [])
            .map(season =>
                season.charAt(0).toUpperCase() + season.slice(1)
            )
            .join(", ");

        column.innerHTML = `
            <article class="crop-card ${getSeasonClass(crop)}"
                tabindex="0"
                role="link"
                aria-label="View ${escapeHTML(crop.name)} details">

                <div class="crop-image">
                    <img src="${escapeHTML(image)}"
                        alt="${escapeHTML(crop.name)}"
                        loading="lazy"
                        onerror="this.style.display='none'">
                </div>

                <h3 class="crop-name">
                    ${escapeHTML(crop.name)}
                </h3>

                <div class="crop-card-info">

                    <span class="crop-tag">
                        ${escapeHTML(getCategory(crop))}
                    </span>

                    <span class="crop-tag">
                        ${escapeHTML(seasons || "Unknown")}
                    </span>

                </div>

                <p class="crop-price">
                    <i class="bi bi-coin"></i>
                    ${formatPrice(crop.cropSellPrice)}
                </p>

            </article>
        `;

        const card = column.querySelector(".crop-card");

        function openCrop() {

            window.location.href =
                `crop-details.html?crop=${encodeURIComponent(crop.name)}`;

        }

        card.addEventListener("click", openCrop);

        card.addEventListener("keydown", event => {

            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openCrop();
            }

        });

        cropGrid.appendChild(column);

    });

}




if (searchInput) {

    searchInput.addEventListener("input", event => {

        searchQuery = event.target.value.toLowerCase().trim();

        displayCrops();

    });

}




document.querySelectorAll(".crop-filter-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".crop-filter-btn").forEach(btn =>
            btn.classList.remove("active")
        );

        button.classList.add("active");

        currentFilter = button.dataset.filter;

        displayCrops();

    });

});




document.querySelectorAll(".crop-season-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".crop-season-btn").forEach(btn =>
            btn.classList.remove("active")
        );

        button.classList.add("active");

        currentSeason = button.dataset.season;

        displayCrops();

    });

});




const globalSearch = document.getElementById("globalSearch");

if (globalSearch && searchInput) {

    globalSearch.addEventListener("keydown", event => {

        if (event.key === "Enter") {

            searchInput.value = globalSearch.value;

            searchQuery = globalSearch.value.toLowerCase().trim();

            displayCrops();

            document.querySelector(".crop-results")
                ?.scrollIntoView({ behavior: "smooth" });

        }

    });

}




if (retryButton) {
    retryButton.addEventListener("click", loadCrops);
}




loadCrops();
