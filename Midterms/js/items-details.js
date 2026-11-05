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

const params = new URLSearchParams(window.location.search);
const selectedName = params.get("item");
const selectedCategory = params.get("category");

async function loadItemDetails() {
    if (!selectedName) {
        showError();
        return;
    }

    try {
        const requests = SOURCES.map(async ([category, filename]) => {
            const response = await fetch(DATA_ROOT + filename);
            if (!response.ok) return [];

            const data = await response.json();
            const collection = Array.isArray(data) ? data : Object.values(data);
            return collection
                .filter(item => item && item.name)
                .map(item => ({ item, category }));
        });

        const matches = (await Promise.all(requests))
            .flat()
            .filter(({ item, category }) =>
                item.name === selectedName &&
                (!selectedCategory || category === selectedCategory)
            );

        if (!matches.length) {
            showError();
            return;
        }

        displayItemDetails(matches[0].item, matches[0].category);
    } catch (error) {
        console.error("Item Details Error:", error);
        showError();
    }
}

function displayItemDetails(item, category) {
    document.getElementById("detailLoading").classList.add("d-none");
    document.getElementById("itemDetailContent").classList.remove("d-none");

    const image = item.image || item.levels?.find(level => level.image)?.image;
    const detailImage = document.getElementById("detailImage");

    if (image) {
        detailImage.src = getImage(image);
        detailImage.alt = item.name;
    } else {
        detailImage.style.display = "none";
    }

    document.getElementById("detailName").textContent = item.name;
    document.getElementById("detailCategory").textContent = category.toUpperCase();
    document.getElementById("detailDescription").textContent =
        item.description || item.recipe || "A valuable item found throughout Stardew Valley.";
    document.getElementById("detailType").textContent =
        item.type ? capitalize(item.type) : category;

    const info = [
        ["bi-tag", "Item ID", item.id ?? "Not listed"],
        ["bi-box-seam", "Category", category],
        ["bi-coin", "Sell price", formatPrice(item.sellPrice ?? item.price)],
        ["bi-lightning-charge", "Damage", getDamage(item)]
    ];

    document.getElementById("itemInfoGrid").innerHTML = info.map(([icon, label, value]) => `
        <div class="col-12 col-md-6 col-xl-3">
            <div class="item-info-card">
                <i class="bi ${icon}"></i>
                <small>${label}</small>
                <strong>${escapeHTML(String(value))}</strong>
            </div>
        </div>
    `).join("");

    document.getElementById("itemAvailability").textContent =
        item.obtain ||
        item.locations?.join(", ") ||
        item.source ||
        item.recipe ||
        item.description ||
        "Availability information is not listed for this item.";
}

function getImage(path) {
    if (!path) return "";
    if (path.startsWith("http")) return path;
    return IMAGE_ROOT + path.replace(/^\/+/, "");
}

function formatPrice(price) {
    return price == null ? "Not listed" : `${Number(price).toLocaleString("en-US")}g`;
}

function getDamage(item) {
    if (item.damageMin == null && item.damageMax == null) return "Not applicable";
    return `${item.damageMin ?? 0}-${item.damageMax ?? 0}`;
}

function capitalize(value) {
    return String(value)
        .replace(/-/g, " ")
        .replace(/\b\w/g, character => character.toUpperCase());
}

function showError() {
    document.getElementById("detailLoading").classList.add("d-none");
    document.getElementById("detailError").classList.remove("d-none");
}

function escapeHTML(value) {
    const element = document.createElement("div");
    element.textContent = String(value ?? "");
    return element.innerHTML;
}

loadItemDetails();
