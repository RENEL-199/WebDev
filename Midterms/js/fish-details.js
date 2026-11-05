


const API_URL =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/data/fish.json";

const IMAGE_BASE =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/";

const params = new URLSearchParams(window.location.search);

const selectedFishId = params.get("fish");

const loading = document.getElementById("detailLoading");
const error = document.getElementById("detailError");
const content = document.getElementById("fishDetailContent");




function getImage(path) {

    if (!path) return "";

    if (path.startsWith("http")) return path;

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




async function loadFishDetails() {

    if (!selectedFishId) {
        showError();
        return;
    }

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to retrieve fish.");
        }

        const data = await response.json();

        const fishCollection = Array.isArray(data)
            ? data
            : Array.isArray(data.data)
                ? data.data
                : Array.isArray(data.fish)
                    ? data.fish
                    : Object.values(data);

        const fish = fishCollection.find(item =>
            String(item.id) === selectedFishId
        );

        if (!fish) {
            throw new Error("Fish not found.");
        }

        displayFishDetails(fish);

    } catch (error) {

        console.error("Fish Details Error:", error);

        showError();

    }

}




function displayFishDetails(fish) {

    const setText = (id, value) => {

        document.getElementById(id).textContent =
            value ?? "Unknown";

    };

    const image = document.getElementById("detailImage");

    image.src = getImage(fish.image);
    image.alt = fish.name;

    image.onerror = () => {
        image.style.display = "none";
    };

    setText("detailName", fish.name);

    setText(
        "detailDescription",
        fish.description || "No description available."
    );

    setText("detailPrice", formatPrice(fish.sellPrice));

    setText(
        "detailCategory",
        capitalize(fish.category)
    );

    setText(
        "detailLocation",
        fish.location || "Unknown"
    );

    setText(
        "detailWeather",
        capitalize(fish.weather)
    );

    setText(
        "detailTime",
        fish.time || "Available at any time"
    );

    setText(
        "detailDifficulty",
        fish.difficulty != null
            ? `${fish.difficulty} / 100`
            : "Not applicable"
    );

    setText(
        "detailCatchType",
        fish.catchType === "crab-pot"
            ? "Crab Pot"
            : "Fishing Rod"
    );

    setText(
        "detailPond",
        fish.fishPond
            ? "Can be placed in a Fish Pond"
            : "No Fish Pond information available"
    );

    setText(
        "detailSmoker",
        fish.canSmoke
            ? "Can be smoked"
            : "Cannot be smoked"
    );

    

    const seasonContainer =
        document.getElementById("detailSeasons");

    seasonContainer.innerHTML = "";

    (fish.seasons || []).forEach(season => {

        const tag = document.createElement("span");

        tag.textContent = capitalize(season);

        seasonContainer.appendChild(tag);

    });

    

    const difficultyBar =
        document.getElementById("difficultyBar");

    const difficulty =
        Math.min(100, Math.max(0, Number(fish.difficulty) || 0));

    difficultyBar.style.width =
        fish.difficulty == null
            ? "0%"
            : `${difficulty}%`;

    

    document.title =
        `${fish.name} | Stardew Valley Wiki`;

    loading.classList.add("d-none");

    content.classList.remove("d-none");

}




function showError() {

    loading.classList.add("d-none");

    content.classList.add("d-none");

    error.classList.remove("d-none");

}




loadFishDetails();
