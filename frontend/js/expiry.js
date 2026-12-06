
const API_URL = "http://localhost:5000/api/medicines";

let medicines = [];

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
            quantity: Number(medicine.quantity),
            expiry: String(medicine.expiry_date || "").slice(0, 10),
            status: medicine.status || "Active"
        }));

        displayExpiry(
            document.getElementById("expirySearch").value
        );

    } catch (error) {
        console.error("Loading error:", error);
        alert("Unable to load expiry details. Check whether the backend is running.");
    }
}


// Get expiry status using UTC date calculation
function getExpiryStatus(medicine) {

    // Ignore inactive medicines and medicines with zero stock
    if (
        medicine.status.toLowerCase() === "inactive" ||
        medicine.quantity <= 0
    ) {
        return ["Not Applicable", "not-applicable", null];
    }

    if (!medicine.expiry) {
        return ["Invalid Date", "not-applicable", null];
    }

    const parts = medicine.expiry
        .substring(0, 10)
        .split("-")
        .map(Number);

    const [year, month, day] = parts;

    if (!year || !month || !day) {
        return ["Invalid Date", "not-applicable", null];
    }

    const expiryDate = Date.UTC(year, month - 1, day);

    const today = new Date();

    const currentDate = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    const daysLeft = Math.round(
        (expiryDate - currentDate) / (1000 * 60 * 60 * 24)
    );

    // Already expired
    if (daysLeft < 0) {
        return ["Expired", "expired", daysLeft];
    }

    // Expires within 30 days
    if (daysLeft <= 30) {
        return ["Expiring Soon", "expiring-soon", daysLeft];
    }

    // Expires within 31–60 days
    if (daysLeft <= 60) {
        return ["Upcoming", "upcoming", daysLeft];
    }

    return ["Safe", "safe", daysLeft];
}


// Display expiry details
function displayExpiry(searchText = "") {

    const table = document.getElementById("expiryTableBody");
    const emptyMessage = document.getElementById("expiryEmptyMessage");

    if (!table || !emptyMessage) {
        console.error("Expiry table elements not found.");
        return;
    }

    table.innerHTML = "";

    let expired = 0;
    let expiringSoon = 0;
    let upcoming = 0;
    let safe = 0;

    // Count only active medicines with available stock
    medicines.forEach(medicine => {

        const [status] = getExpiryStatus(medicine);

        if (status === "Expired") {
            expired++;
        } else if (status === "Expiring Soon") {
            expiringSoon++;
        } else if (status === "Upcoming") {
            upcoming++;
        } else if (status === "Safe") {
            safe++;
        }
    });

    document.getElementById("expiredCount").textContent = expired;
    document.getElementById("expiringSoonCount").textContent = expiringSoon;
    document.getElementById("upcomingCount").textContent = upcoming;
    document.getElementById("safeCount").textContent = safe;

    // Exclude zero-stock and inactive medicines from expiry table
    const filteredMedicines = medicines.filter(medicine => {

        return (
            medicine.status.toLowerCase() !== "inactive" &&
            medicine.quantity > 0 &&
            medicine.name.toLowerCase().includes(
                searchText.toLowerCase().trim()
            )
        );
    });

    emptyMessage.style.display =
        filteredMedicines.length === 0 ? "block" : "none";

    filteredMedicines.forEach(medicine => {

        const [status, statusClass, daysLeft] =
            getExpiryStatus(medicine);

        const row = document.createElement("tr");

        const values = [
            medicine.id,
            medicine.name,
            medicine.category,
            medicine.quantity,
            medicine.expiry
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "";
            row.appendChild(cell);
        });

        const statusCell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className = "expiry-status " + statusClass;

        if (status === "Expired") {
            badge.textContent = "Expired";
        } else if (status === "Safe") {
            badge.textContent = "Safe";
        } else {
            badge.textContent =
                status + " (" + daysLeft + " days)";
        }

        statusCell.appendChild(badge);
        row.appendChild(statusCell);

        table.appendChild(row);
    });
}


// Search medicines
document.getElementById("expirySearch").addEventListener(
    "input",
    function() {
        displayExpiry(this.value);
    }
);


// Initial loading from MySQL
loadMedicines();
