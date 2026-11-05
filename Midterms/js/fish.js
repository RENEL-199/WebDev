


const API_URL =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/data/fish.json";

const IMAGE_BASE =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/";

const fishGrid = document.getElementById("fishGrid");
const fishCount = document.getElementById("fishCount");
const locationCount = document.getElementById("locationCount");
const legendaryCount = document.getElementById("legendaryCount");
const resultsCount = document.getElementById("resultsCount");

const searchInput = document.getElementById("fishSearch");
const globalSearch = document.getElementById("globalSearch");

const locationFilter = document.getElementById("locationFilter");
const weatherFilter = document.getElementById("weatherFilter");

const loadingState = document.getElementById("fishLoading");
const errorState = document.getElementById("fishError");
const emptyState = document.getElementById("fishEmpty");

let fishCollection = [];

let currentType = "all";
let currentSeason = "all";
let currentLocation = "all";
let currentWeather = "all";
let searchQuery = "";




async function loadFish() {

    loadingState.classList.remove("d-none");
    errorState.classList.add("d-none");
    emptyState.classList.add("d-none");

    fishGrid.innerHTML = "";

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to retrieve fish data.");
        }

        const data = await response.json();

        fishCollection = Array.isArray(data)
            ? data
            : Array.isArray(data.data)
                ? data.data
                : Array.isArray(data.fish)
                    ? data.fish
                    : Object.values(data);

        if (
            !fishCollection.length ||
            !fishCollection.every(fish => fish.name)
        ) {
            throw new Error("Invalid fish data.");
        }

        fishCollection.sort((a, b) =>
            a.name.localeCompare(b.name)
        );

        updateStatistics();
        populateLocations();

        loadingState.classList.add("d-none");

        displayFish();

    } catch (error) {

        console.error("Fish API Error:", error);

        loadingState.classList.add("d-none");
        errorState.classList.remove("d-none");

        resultsCount.textContent = "Unable to load fish.";

    }

}




function updateStatistics() {

    const locations = new Set(
        fishCollection
            .map(fish => fish.location)
            .filter(Boolean)
    );

    const legendary = fishCollection.filter(fish =>
        String(fish.category || "").startsWith("legendary")
    );

    fishCount.textContent = fishCollection.length;

    locationCount.textContent = locations.size;

    legendaryCount.textContent = legendary.length;

}




function getFishImage(path) {

    if (!path) return "";

    if (path.startsWith("http")) {
        return path;
    }

    let imagePath = path.replace(/^\/+/, "");

    if (!imagePath.startsWith("images/")) {
        imagePath = "images/" + imagePath;
    }

    return IMAGE_BASE + imagePath;

}




function capitalize(value) {

    if (!value) return "Unknown";

    return String(value)
        .replace(/-/g, " ")
        .replace(/\b\w/g, character =>
            character.toUpperCase()
        );

}




function formatPrice(price) {

    if (price == null) return "N/A";

    return `${Number(price).toLocaleString("en-US")}g`;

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




function populateLocations() {

    const locations = [...new Set(
        fishCollection
            .map(fish => fish.location)
            .filter(Boolean)
    )].sort();

    locationFilter.innerHTML =
        '<option value="all">All locations</option>';

    locations.forEach(location => {

        const option = document.createElement("option");

        option.value = location;
        option.textContent = location;

        locationFilter.appendChild(option);

    });

}




function getFilteredFish() {

    return fishCollection.filter(fish => {

        const matchesSearch =
            fish.name.toLowerCase().includes(searchQuery);

        const matchesType =
            currentType === "all" ||
            fish.catchType === currentType;

        const seasons = (fish.seasons || []).map(season =>
            season.toLowerCase()
        );

        const matchesSeason =
            currentSeason === "all" ||
            seasons.includes(currentSeason);

        const matchesLocation =
            currentLocation === "all" ||
            fish.location === currentLocation;

        const weather = (fish.weather || "").toLowerCase();

        const matchesWeather =
            currentWeather === "all" ||
            (currentWeather === "sunny" &&
                (weather === "sunny" || weather === "both")) ||
            (currentWeather === "rainy" &&
                (weather === "rainy" || weather === "both")) ||
            (currentWeather === "both" &&
                weather === "both");

        return matchesSearch &&
            matchesType &&
            matchesSeason &&
            matchesLocation &&
            matchesWeather;

    });

}




function displayFish() {

    const filteredFish = getFilteredFish();

    fishGrid.innerHTML = "";

    resultsCount.textContent =
        `Showing ${filteredFish.length} of ${fishCollection.length} fish`;

    emptyState.classList.toggle(
        "d-none",
        filteredFish.length !== 0
    );

    filteredFish.forEach(fish => {

        const column = document.createElement("div");

        column.className = "col-6 col-md-4 col-lg-3 col-xl-2";

        const image = getFishImage(fish.image);

        const seasons = (fish.seasons || [])
            .map(capitalize)
            .join(", ");

        const isLegendary =
            String(fish.category || "").startsWith("legendary");

        column.innerHTML = `

            <article
                class="fish-card"
                tabindex="0"
                role="link"
                aria-label="View ${escapeHTML(fish.name)} details">

                <div class="fish-image">

                    <img
                        src="${escapeHTML(image)}"
                        alt="${escapeHTML(fish.name)}"
                        loading="lazy"
                        onerror="this.style.display='none'">

                </div>

                <h3 class="fish-name">
                    ${escapeHTML(fish.name)}
                </h3>

                <div class="fish-card-tags">

                    <span class="fish-tag">
                        ${escapeHTML(seasons || "Unknown")}
                    </span>

                    <span class="fish-tag">
                        ${escapeHTML(fish.catchType === "crab-pot"
                            ? "Crab Pot"
                            : "Fishing Rod")}
                    </span>

                    ${isLegendary ? `
                        <span class="fish-tag legendary-tag">
                            Legendary
                        </span>
                    ` : ""}

                </div>

                <p class="fish-price">
                    <i class="bi bi-coin"></i>
                    ${formatPrice(fish.sellPrice)}
                </p>

            </article>

        `;

        const card = column.querySelector(".fish-card");

        function openFish() {

            const fishId = encodeURIComponent(fish.id);

            window.location.href =
                `fish-details.html?fish=${fishId}`;

        }

        card.addEventListener("click", openFish);

        card.addEventListener("keydown", event => {

            if (event.key === "Enter" || event.key === " ") {

                event.preventDefault();
                openFish();

            }

        });

        fishGrid.appendChild(column);

    });

}




searchInput.addEventListener("input", event => {

    searchQuery = event.target.value.toLowerCase().trim();

    displayFish();

});




document.querySelectorAll(".fish-type-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".fish-type-btn").forEach(btn =>
            btn.classList.remove("active")
        );

        button.classList.add("active");

        currentType = button.dataset.type;

        displayFish();

    });

});




document.querySelectorAll(".fish-season-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".fish-season-btn").forEach(btn =>
            btn.classList.remove("active")
        );

        button.classList.add("active");

        currentSeason = button.dataset.season;

        displayFish();

    });

});




locationFilter.addEventListener("change", event => {

    currentLocation = event.target.value;

    displayFish();

});




weatherFilter.addEventListener("change", event => {

    currentWeather = event.target.value;

    displayFish();

});




if (globalSearch) {

    globalSearch.addEventListener("keydown", event => {

        if (event.key === "Enter") {

            searchInput.value = globalSearch.value;

            searchQuery = globalSearch.value.toLowerCase().trim();

            displayFish();

            document.querySelector(".fish-results")
                .scrollIntoView({ behavior: "smooth" });

        }

    });

}




document.getElementById("retryFish").addEventListener(
    "click",
    loadFish
);




loadFish();
