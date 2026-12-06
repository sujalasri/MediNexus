
const API_URL = "http://127.0.0.1:5000/api/medicines";

let medicines = [];

const LOW_STOCK_LIMIT = 10;

// Check whether medicine is Tablets or Capsules
function usesPackCalculation(medicine) {
    return (
        medicine.category === "Tablets" ||
        medicine.category === "Capsules"
    );
}

// Get stock unit for each category
function getStockUnit(category) {
    const units = {
        "Tablets": "tablets",
        "Capsules": "capsules",
        "Syrups": "bottles",
        "Eye Drops": "bottles",
        "Creams": "tubes",
        "Injections": "vials",
        "Other": "units"
    };

    return units[category] || "units";
}

// Calculate complete packs and remaining loose units
function getStockDetails(medicine) {
    const quantity = Number(medicine.quantity);

    if (usesPackCalculation(medicine)) {
        const packSize = Number(medicine.packSize) || 1;

        const packsLeft = Math.floor(quantity / packSize);
        const looseUnits = quantity % packSize;

        const packLabel =
            medicine.packSizeUnit.split("/")[1] || "pack";

        const pluralPackLabel =
            packsLeft === 1
                ? packLabel
                : packLabel + "s";

        const stockUnit = getStockUnit(medicine.category);

        let displayQuantity =
            `${packsLeft} ${pluralPackLabel}`;

        if (looseUnits > 0) {
            displayQuantity +=
                ` + ${looseUnits} loose ${stockUnit}`;
        }

        displayQuantity += ` (${quantity} ${stockUnit})`;

        return {
            displayQuantity,
            isLowStock: quantity > 0 &&
                packsLeft <= LOW_STOCK_LIMIT
        };
    }

    const stockUnit = getStockUnit(medicine.category);

    return {
        displayQuantity: `${quantity} ${stockUnit}`,
        isLowStock: quantity > 0 &&
            quantity <= LOW_STOCK_LIMIT
    };
}

// Load medicines from MySQL
async function loadMedicines() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load medicines");
        }

        const data = await response.json();

        medicines = data.map(medicine => ({
            id: medicine.id,
            name: medicine.name,
            category: medicine.category || "",
            price: Number(medicine.price),
            quantity: Number(medicine.quantity),
            expiry: String(medicine.expiry_date).slice(0, 10),
            supplier: medicine.supplier || "",
            status: medicine.status || "Active",

            packSize: Number(
                medicine.pack_size ??
                medicine.tablets_per_strip ??
                1
            ),

            packSizeUnit:
                medicine.pack_size_unit || "unit/pack",

            tabletsPerStrip:
                Number(medicine.tablets_per_strip) || 1
        }));

        displayStock();

    } catch (error) {
        console.error("Loading error:", error);
        alert("Unable to load stock. Check whether the backend is running.");
    }
}

// Display stock details using search and filter
function displayStock() {
    const table = document.getElementById("stockTableBody");
    const emptyMessage = document.getElementById("stockEmptyMessage");

    const searchText =
        document.getElementById("stockSearch").value.toLowerCase().trim();

    const selectedFilter =
        document.getElementById("stockFilter").value;

    table.innerHTML = "";

    const activeMedicines = medicines.filter(
        medicine => medicine.status !== "Inactive"
    );

    let lowStock = 0;
    let outOfStock = 0;

    activeMedicines.forEach(medicine => {
        const details = getStockDetails(medicine);

        if (medicine.quantity === 0) {
            outOfStock++;
        } else if (details.isLowStock) {
            lowStock++;
        }
    });

    document.getElementById("totalStockMedicines").textContent =
        activeMedicines.length;

    document.getElementById("lowStockMedicines").textContent =
        lowStock;

    document.getElementById("outOfStockMedicines").textContent =
        outOfStock;

    // Search and filter
    const filteredMedicines = activeMedicines.filter(medicine => {
        const matchesSearch = medicine.name
            .toLowerCase()
            .includes(searchText);

        const details = getStockDetails(medicine);

        let matchesFilter = true;

        if (selectedFilter === "available") {
            matchesFilter =
                medicine.quantity > 0 && !details.isLowStock;
        } else if (selectedFilter === "low") {
            matchesFilter = details.isLowStock;
        } else if (selectedFilter === "out") {
            matchesFilter = medicine.quantity === 0;
        }

        return matchesSearch && matchesFilter;
    });

    emptyMessage.style.display =
        filteredMedicines.length === 0 ? "block" : "none";

    // Display medicine rows
    filteredMedicines.forEach(medicine => {
        const details = getStockDetails(medicine);

        let status = "";
        let statusClass = "";

        if (medicine.quantity === 0) {
            status = "Out of Stock";
            statusClass = "out-stock";
        } else if (details.isLowStock) {
            status = "Low Stock";
            statusClass = "low-stock";
        } else {
            status = "In Stock";
            statusClass = "in-stock";
        }

        const row = document.createElement("tr");

        const values = [
            medicine.id,
            medicine.name,
            medicine.category,
            details.displayQuantity,
            status
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");

            if (index === 4) {
                const badge = document.createElement("span");
                badge.className = "stock-status " + statusClass;
                badge.textContent = value;
                cell.appendChild(badge);
            } else {
                cell.textContent = value ?? "";
            }

            row.appendChild(cell);
        });

        // Stock In and Stock Out buttons
        const actionCell = document.createElement("td");

        const stockInButton = document.createElement("button");
        stockInButton.textContent = "Stock In";
        stockInButton.className = "update-btn stock-in-btn";

        stockInButton.addEventListener("click", () => {
            updateStock(medicine.id, "in");
        });

        const stockOutButton = document.createElement("button");
        stockOutButton.textContent = "Stock Out";
        stockOutButton.className = "update-btn stock-out-btn";

        stockOutButton.addEventListener("click", () => {
            updateStock(medicine.id, "out");
        });

        actionCell.appendChild(stockInButton);
        actionCell.appendChild(stockOutButton);

        row.appendChild(actionCell);
        table.appendChild(row);
    });
}

// Validate quantity input
function getValidQuantity(message) {
    const quantity = prompt(message);

    if (quantity === null) {
        return null;
    }

    if (
        quantity.trim() === "" ||
        !Number.isInteger(Number(quantity)) ||
        Number(quantity) <= 0
    ) {
        alert("Enter a valid quantity greater than 0.");
        return null;
    }

    return Number(quantity);
}

// Update stock in MySQL
async function updateStock(id, action) {
    const medicine = medicines.find(
        item => item.id === id
    );

    if (!medicine) return;

    const unit = getStockUnit(medicine.category);

    const quantity = getValidQuantity(
        `Enter quantity to ${
            action === "in" ? "add to" : "remove from"
        } ${medicine.name} (in ${unit})`
    );

    if (quantity === null) return;

    let newQuantity = Number(medicine.quantity);

    if (action === "in") {
        newQuantity += quantity;
    } else {
        if (quantity > newQuantity) {
            alert(
                "Insufficient stock! Available quantity: " +
                newQuantity + " " + unit
            );
            return;
        }

        newQuantity -= quantity;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: medicine.name,
                category: medicine.category,
                price: medicine.price,
                quantity: newQuantity,
                expiry_date: medicine.expiry,
                supplier: medicine.supplier,

                pack_size: medicine.packSize,
                pack_size_unit: medicine.packSizeUnit,
                tablets_per_strip: medicine.tabletsPerStrip
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Stock update failed");
        }

        alert(
            action === "in"
                ? "Stock added successfully!"
                : "Stock removed successfully!"
        );

        await loadMedicines();

    } catch (error) {
        console.error("Stock update error:", error);
        alert(error.message);
    }
}

// Search medicines
document.getElementById("stockSearch").addEventListener(
    "input",
    displayStock
);

// Filter medicines
document.getElementById("stockFilter").addEventListener(
    "change",
    displayStock
);

// Initial loading
loadMedicines();
