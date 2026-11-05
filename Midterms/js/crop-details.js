
/* ==========================================
   CROP DETAILS API
========================================== */

const API_URL =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/data/crops.json";

const IMAGE_BASE =
    "https://cdn.jsdelivr.net/npm/stardew-valley-data@1.1.0/";

const params = new URLSearchParams(window.location.search);
const cropName = params.get("crop");

const loading = document.getElementById("detailLoading");
const error = document.getElementById("detailError");
const content = document.getElementById("cropDetailContent");


/* HELPERS */

function imageURL(path) {

    if (!path) return "";

    if (path.startsWith("http")) return path;

    return IMAGE_BASE + path.replace(/^\.?\//, "");

}

function formatPrice(price) {

    if (price == null) return "Not available";

    return `${Number(price).toLocaleString("en-US")}g`;

}

function capitalize(value) {

    if (!value) return "Unknown";

    return value.charAt(0).toUpperCase() + value.slice(1);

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


/* LOAD SELECTED CROP */

async function loadCropDetails() {

    try {

        if (!cropName) {
            throw new Error("No crop was selected.");
        }

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to fetch crop data.");
        }

        const data = await response.json();

        const crops = Array.isArray(data)
            ? data
            : Array.isArray(data.data)
                ? data.data
                : Object.values(data);

        const crop = crops.find(item =>
            item.name.toLowerCase() === cropName.toLowerCase()
        );

        if (!crop) {
            throw new Error("Crop not found.");
        }

        displayCropDetails(crop);

        loading.classList.add("d-none");
        content.classList.remove("d-none");

        document.title = `${crop.name} | Stardew Valley Wiki`;

    } catch (err) {

        console.error(err);

        loading.classList.add("d-none");
        error.classList.remove("d-none");

    }

}


/* DISPLAY CROP */

function displayCropDetails(crop) {

    document.getElementById("detailName").textContent = crop.name;

    document.getElementById("detailImage").src =
        imageURL(crop.image);

    document.getElementById("detailImage").alt = crop.name;

    document.getElementById("detailCategory").textContent =
        crop.category || "Crop";

    document.getElementById("detailDescription").textContent =
        crop.description || "A wonderful crop grown in Stardew Valley.";

    /* SEASONS */

    const seasons = crop.seasons || [];

    document.getElementById("detailSeasons").innerHTML =
        seasons.map(season => `
            <span>${escapeHTML(capitalize(season))}</span>
        `).join("") || "<span>Unknown season</span>";


    /* GROWING INFORMATION */

    const harvest = crop.harvestQuantity || {};

    const growingInfo = [

        {
            icon: "bi-hourglass-split",
            label: "Growth time",
            value: crop.growDays != null
                ? `${crop.growDays} days`
                : "Unknown"
        },

        {
            icon: "bi-arrow-repeat",
            label: "Regrowth",
            value: crop.regrowDays != null
                ? `${crop.regrowDays} days`
                : "Single harvest"
        },

        {
            icon: "bi-basket",
            label: "Harvest quantity",
            value: `${harvest.min ?? "?"} - ${harvest.max ?? "?"}`
        },

        {
            icon: "bi-currency-dollar",
            label: "Selling price",
            value: formatPrice(crop.cropSellPrice)
        },

        {
            icon: "bi-tree",
            label: "Giant crop",
            value: crop.giant ? "Possible" : "No"
        },

        {
            icon: "bi-signpost",
            label: "Trellis",
            value: crop.trellis ? "Required" : "Not required"
        }

    ];

    document.getElementById("growingInfo").innerHTML =
        growingInfo.map(info => `

            <div class="col-6 col-md-4">

                <div class="growing-info-card">

                    <i class="bi ${info.icon}"></i>

                    <small>${info.label}</small>

                    <strong>${info.value}</strong>

                </div>

            </div>

        `).join("");


    /* GROWTH STAGES */

    const stages = crop.stages || [];

    document.getElementById("growthStages").innerHTML =
        stages.length
            ? stages.map(stage => `

                <div class="growth-stage">

                    <img
                        src="${escapeHTML(imageURL(stage.image))}"
                        alt="${escapeHTML(stage.name)}"
                        onerror="this.style.display='none'"
                    >

                    <small>${escapeHTML(stage.name)}</small>

                </div>

            `).join("")
            : "<p>No growth-stage images available.</p>";


    /* SEED INFORMATION */

    const seedPrices = crop.seedBuyPrices || [];

    document.getElementById("seedInformation").innerHTML = `

        <div class="seed-display">

            <img
                src="${escapeHTML(imageURL(crop.seedImage))}"
                alt="Seed packet"
                onerror="this.style.display='none'"
            >

            <strong>${escapeHTML(crop.seedName || "Unknown seed")}</strong>

        </div>

        ${
            seedPrices.length
                ? seedPrices.map(seed => `
                    <p>
                        <strong>${escapeHTML(seed.place)}:</strong>
                        ${formatPrice(seed.price)}
                    </p>
                `).join("")
                : "<p>Seed prices unavailable.</p>"
        }

    `;


    /* SELLING INFORMATION */

    document.getElementById("sellingInformation").innerHTML = `

        <p>
            <strong>Base selling price:</strong>
            ${formatPrice(crop.cropSellPrice)}
        </p>

        <p>
            <strong>Harvest quantity:</strong>
            ${harvest.min ?? "?"} - ${harvest.max ?? "?"}
        </p>

        <p>
            <strong>Regrowth:</strong>
            ${crop.regrowDays != null
                ? `${crop.regrowDays} days`
                : "No regrowth"}
        </p>

    `;

}


/* INITIALIZE */

loadCropDetails();
