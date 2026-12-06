
const API_URL = "http://127.0.0.1:5000/api/medicines";

let medicines = [];
let editingId = null;

const form = document.getElementById("medicineForm");

const categoryInput = document.getElementById("medicineCategory");
const quantityInput = document.getElementById("medicineQuantity");
const packSizeInput = document.getElementById("packSize");
const packUnitInput = document.getElementById("packSizeUnit");
const quantityNote = document.getElementById("quantityNote");

// Category configuration
const categorySettings = {
    "Tablets": {
        stockUnit: "tablets",
        packUnit: "tablet/strip",
        packPlaceholder: "Tablets per Strip"
    },
    "Capsules": {
        stockUnit: "capsules",
        packUnit: "capsule/strip",
        packPlaceholder: "Capsules per Strip"
    },
    "Syrups": {
        stockUnit: "bottles",
        packUnit: "ml/bottle",
        packPlaceholder: "Bottle size in ml"
    },
    "Eye Drops": {
        stockUnit: "bottles",
        packUnit: "ml/bottle",
        packPlaceholder: "Bottle size in ml"
    },
    "Creams": {
        stockUnit: "tubes",
        packUnit: "g/tube",
        packPlaceholder: "Tube size in grams"
    },
    "Injections": {
        stockUnit: "vials",
        packUnit: "ml/vial",
        packPlaceholder: "Vial size in ml"
    },
    "Other": {
        stockUnit: "units",
        packUnit: "unit/pack",
        packPlaceholder: "Units per Pack"
    }
};

// Get category settings
function getCategorySettings(category) {
    return categorySettings[category] || categorySettings["Other"];
}

// Get stock unit
function getMedicineUnit(category) {
    return getCategorySettings(category).stockUnit;
}

// Update fields when category changes
function updateCategoryFields() {
    const category = categoryInput.value;
    const settings = categorySettings[category];

    quantityInput.placeholder =
        `Stock quantity (${getMedicineUnit(category)})`;

    if (settings) {
        packSizeInput.placeholder = settings.packPlaceholder;
        packUnitInput.value = settings.packUnit;

        quantityNote.textContent =
            `Enter stock quantity in ${settings.stockUnit} and the pack size in ${settings.packUnit}.`;
    } else {
        packSizeInput.placeholder = "Pack Size";
        packUnitInput.value = "";

        quantityNote.textContent =
            "Select a medicine category to set its pack size.";
    }
}

// Format database medicine records
function formatMedicine(medicine) {
    return {
        id: medicine.id,
        name: medicine.name,
        category: medicine.category || "",
        price: Number(medicine.price),
        quantity: Number(medicine.quantity),

        packSize: Number(
            medicine.pack_size ??
            medicine.packSize ??
            medicine.tablets_per_strip ??
            1
        ),

        packSizeUnit:
            medicine.pack_size_unit ||
            medicine.packSizeUnit ||
            (
                medicine.category === "Tablets"
                    ? "tablet/strip"
                    : medicine.category === "Capsules"
                    ? "capsule/strip"
                    : ""
            ),

        expiry: String(medicine.expiry_date).slice(0, 10),
        supplier: medicine.supplier || "",
        status: medicine.status || "Active"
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

        medicines = data.map(formatMedicine);

        displayMedicines();

    } catch (error) {
        console.error("Loading error:", error);

        alert(
            "Unable to load medicines. Check whether the backend is running."
        );
    }
}

// Get medicine status
function getMedicineStatus(medicine) {
    if (medicine.status === "Inactive") {
        return ["Inactive", "inactive"];
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiryDate = new Date(medicine.expiry);

    const daysLeft = Math.ceil(
        (expiryDate - today) / (1000 * 60 * 60 * 24)
    );

    if (daysLeft < 0) {
        return ["Expired", "expired"];
    }

    if (daysLeft <= 30) {
        return ["Expiring Soon", "expiring"];
    }

    if (Number(medicine.quantity) === 0) {
        return ["Out of Stock", "out-stock"];
    }

    if (Number(medicine.quantity) <= 10) {
        return ["Low Stock", "low"];
    }

    return ["Available", "available"];
}

// Display medicines
function displayMedicines(searchText = "") {
    const table = document.getElementById("medicineTableBody");
    const emptyMessage = document.getElementById("emptyMessage");

    table.innerHTML = "";

    const categoryFilter =
        document.getElementById("categoryFilter").value;

    const filteredMedicines = medicines.filter(medicine => {
        const matchesSearch = medicine.name
            .toLowerCase()
            .includes(searchText.toLowerCase());

        const matchesCategory =
            categoryFilter === "" ||
            medicine.category === categoryFilter;

        return matchesSearch && matchesCategory;
    });

    filteredMedicines.forEach(medicine => {
        const row = document.createElement("tr");

        const [status, statusClass] =
            getMedicineStatus(medicine);

        const stockUnit =
            getMedicineUnit(medicine.category);

        const packSizeText =
            medicine.packSize > 0 && medicine.packSizeUnit
                ? `${medicine.packSize} ${medicine.packSizeUnit}`
                : "—";

        const values = [
            medicine.id,
            medicine.name,
            medicine.category,
            "₹" + medicine.price,
            medicine.quantity + " " + stockUnit,
            packSizeText,
            medicine.expiry
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "";
            row.appendChild(cell);
        });

        // Status
        const statusCell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className = "status-label " + statusClass;
        badge.textContent = status;

        statusCell.appendChild(badge);
        row.appendChild(statusCell);

        // Actions
        const actionCell = document.createElement("td");

        if (medicine.status === "Inactive") {
            const activateButton =
                document.createElement("button");

            activateButton.textContent = "↻ Reactivate";
            activateButton.className = "action-btn";

            activateButton.onclick = () =>
                changeMedicineStatus(medicine.id, "Active");

            actionCell.appendChild(activateButton);

        } else {
            const editButton =
                document.createElement("button");

            editButton.textContent = "✏️ Edit";
            editButton.className = "action-btn";

            editButton.onclick = () =>
                showMedicineForm(medicine.id);

            const deactivateButton =
                document.createElement("button");

            deactivateButton.textContent = "Deactivate";
            deactivateButton.className =
                "action-btn delete-btn";

            deactivateButton.onclick = () =>
                changeMedicineStatus(medicine.id, "Inactive");

            actionCell.appendChild(editButton);
            actionCell.appendChild(deactivateButton);
        }

        row.appendChild(actionCell);
        table.appendChild(row);
    });

    emptyMessage.style.display =
        filteredMedicines.length === 0 ? "block" : "none";

    updateSummary();
}

// Update summary cards
function updateSummary() {
    const activeMedicines = medicines.filter(
        medicine => medicine.status === "Active"
    );

    document.getElementById("totalCount").textContent =
        activeMedicines.length;

    document.getElementById("lowCount").textContent =
        activeMedicines.filter(m =>
            Number(m.quantity) > 0 &&
            Number(m.quantity) <= 10
        ).length;

    document.getElementById("expiryAlerts").textContent =
        activeMedicines.filter(m => {
            const [status] = getMedicineStatus(m);

            return status === "Expired" ||
                status === "Expiring Soon";
        }).length;
}

// Show medicine form
function showMedicineForm(id = null) {
    form.style.display = "block";

    editingId = id;

    form.reset();

    if (id !== null) {
        const medicine = medicines.find(
            m => m.id === id
        );

        if (medicine) {
            document.getElementById("medicineName").value =
                medicine.name;

            categoryInput.value = medicine.category;

            document.getElementById("medicinePrice").value =
                medicine.price;

            quantityInput.value =
                medicine.quantity;

            packSizeInput.value =
                medicine.packSize;

            packUnitInput.value =
                medicine.packSizeUnit;

            document.getElementById("medicineExpiry").value =
                medicine.expiry;

            document.getElementById("medicineSupplier").value =
                medicine.supplier;
        }
    }

    updateCategoryFields();

    // Restore saved pack unit after category settings
    if (id !== null) {
        const medicine = medicines.find(m => m.id === id);

        if (medicine && medicine.packSizeUnit) {
            packUnitInput.value = medicine.packSizeUnit;
        }
    }

    document.getElementById("formTitle").textContent =
        id !== null ? "Edit Medicine" : "Add New Medicine";
}

// Hide medicine form
function hideMedicineForm() {
    form.style.display = "none";

    form.reset();

    editingId = null;

    updateCategoryFields();

    document.getElementById("formTitle").textContent =
        "Add New Medicine";
}

// Add or update medicine
form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const category = categoryInput.value;

    const medicine = {
        name: document.getElementById("medicineName").value.trim(),

        category: category,

        price: Number(
            document.getElementById("medicinePrice").value
        ),

        quantity: Number(quantityInput.value),

        pack_size: Number(packSizeInput.value),

        pack_size_unit: packUnitInput.value,

        expiry_date:
            document.getElementById("medicineExpiry").value,

        supplier:
            document.getElementById("medicineSupplier").value.trim()
    };

    // Validate quantity
    if (
        !Number.isInteger(medicine.quantity) ||
        medicine.quantity < 0
    ) {
        alert("Quantity must be a valid whole number.");
        return;
    }

    // Validate pack size
    if (
        !Number.isFinite(medicine.pack_size) ||
        medicine.pack_size <= 0
    ) {
        alert("Please enter a valid pack size.");
        return;
    }

    if (!medicine.pack_size_unit) {
        alert("Please select a pack size unit.");
        return;
    }

    try {
        const url = editingId !== null
            ? `${API_URL}/${editingId}`
            : API_URL;

        const response = await fetch(url, {
            method: editingId !== null ? "PUT" : "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(medicine)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Medicine operation failed"
            );
        }

        alert(result.message);

        hideMedicineForm();

        await loadMedicines();

    } catch (error) {
        console.error("Save error:", error);

        alert(error.message);
    }
});

// Change medicine status
async function changeMedicineStatus(id, status) {
    const action =
        status === "Inactive" ? "deactivate" : "reactivate";

    if (!confirm(
        `Are you sure you want to ${action} this medicine?`
    )) {
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/${id}/status`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({ status })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message ||
                "Failed to update medicine status"
            );
        }

        alert(result.message);

        await loadMedicines();

    } catch (error) {
        console.error("Status update error:", error);

        alert(error.message);
    }
}

// Category change
categoryInput.addEventListener(
    "change",
    updateCategoryFields
);

// Search
document.getElementById("searchMedicine")
    .addEventListener("input", function() {
        displayMedicines(this.value);
    });

// Category filter
document.getElementById("categoryFilter")
    .addEventListener("change", function() {
        displayMedicines(
            document.getElementById("searchMedicine").value
        );
    });

// Initial setup
updateCategoryFields();
loadMedicines();
