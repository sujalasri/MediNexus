
let medicines = JSON.parse(localStorage.getItem("medinexusMedicines")) || [];
let editingId = null;

const form = document.getElementById("medicineForm");

// Save medicines
function saveToStorage() {
    localStorage.setItem("medinexusMedicines", JSON.stringify(medicines));
}

// Medicine expiry and stock status
function getMedicineStatus(medicine) {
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

    const categoryFilter = document.getElementById("categoryFilter").value;

    const filteredMedicines = medicines.filter(medicine => {
        const matchesSearch = medicine.name.toLowerCase().includes(searchText.toLowerCase());
        const matchesCategory = categoryFilter === "" || medicine.category === categoryFilter;

        return matchesSearch && matchesCategory;
    });

    filteredMedicines.forEach(medicine => {
        const row = document.createElement("tr");

        const [status, statusClass] = getMedicineStatus(medicine);

        const values = [
            medicine.id,
            medicine.name,
            medicine.category,
            "₹" + medicine.price,
            medicine.quantity,
            medicine.expiry,
            medicine.supplier
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "";
            row.appendChild(cell);
        });

        const statusCell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className = "status " + statusClass;
        badge.textContent = status;

        statusCell.appendChild(badge);
        row.appendChild(statusCell);

        
const actionCell = document.createElement("td");

const editButton = document.createElement("button");
editButton.textContent = "✏️ Edit";
editButton.className = "action-btn";
editButton.onclick = () => showMedicineForm(medicine.id);

const deleteButton = document.createElement("button");
deleteButton.textContent = "🗑️ Delete";
deleteButton.className = "action-btn delete-btn";
deleteButton.onclick = () => deleteMedicine(medicine.id);

actionCell.appendChild(editButton);
actionCell.appendChild(deleteButton);

row.appendChild(actionCell);

        table.appendChild(row);
    });

    emptyMessage.style.display =
        filteredMedicines.length === 0 ? "block" : "none";

    updateSummary();
}

// Update summary cards
function updateSummary() {
    document.getElementById("totalCount").textContent = medicines.length;

    document.getElementById("lowCount").textContent =
        medicines.filter(m => Number(m.quantity) > 0 && Number(m.quantity) <= 10).length;

    document.getElementById("expiryAlerts").textContent =
        medicines.filter(m => {
            const [status] = getMedicineStatus(m);
            return status === "Expired" || status === "Expiring Soon";
        }).length;
}

// Show medicine form
function showMedicineForm(id = null) {
    form.style.display = "block";
    editingId = id;
    form.reset();

    if (id !== null) {
        const medicine = medicines.find(m => m.id === id);

        if (medicine) {
            document.getElementById("medicineName").value = medicine.name;
            document.getElementById("medicineCategory").value = medicine.category;
            document.getElementById("medicinePrice").value = medicine.price;
            document.getElementById("medicineQuantity").value = medicine.quantity;
            document.getElementById("medicineExpiry").value = medicine.expiry;
            document.getElementById("medicineSupplier").value = medicine.supplier;
        }
    }
}

// Add or update medicine
form.addEventListener("submit", function(event) {
    event.preventDefault();

    const medicine = {
        id: editingId !== null ? editingId : Date.now(),
        name: document.getElementById("medicineName").value.trim(),
        category: document.getElementById("medicineCategory").value,
        price: Number(document.getElementById("medicinePrice").value),
        quantity: Number(document.getElementById("medicineQuantity").value),
        expiry: document.getElementById("medicineExpiry").value,
        supplier: document.getElementById("medicineSupplier").value.trim()
    };

    if (editingId !== null) {
        const index = medicines.findIndex(m => m.id === editingId);
        medicines[index] = medicine;
    } else {
        medicines.push(medicine);
    }

    saveToStorage();
    form.reset();
    form.style.display = "none";
    editingId = null;

    displayMedicines();
});

// Delete medicine
function deleteMedicine(id) {
    if (confirm("Are you sure you want to delete this medicine?")) {
        medicines = medicines.filter(m => m.id !== id);
        saveToStorage();
        displayMedicines();
    }
}

// Search
document.getElementById("searchMedicine").addEventListener("input", function() {
    displayMedicines(this.value);
});

// Category filter
document.getElementById("categoryFilter").addEventListener("change", function() {
    displayMedicines(document.getElementById("searchMedicine").value);
});

// Initial display
displayMedicines();
