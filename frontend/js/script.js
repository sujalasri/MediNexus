
// API URLs
const MEDICINE_API = "http://127.0.0.1:5000/api/medicines";
const SALES_API = "http://127.0.0.1:5000/api/sales";
const ACTIVITY_API = "http://127.0.0.1:5000/api/activities";


// Display current date
const today = new Date();

document.getElementById("currentDate").textContent =
    today.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });


// Dashboard navigation
function navigateTo(page) {

    if (page === "Medicine Catalog") {
        window.location.href = "medicines.html";
    }
    else if (page === "Stock Management") {
        window.location.href = "stock.html";
    }
    else if (page === "Expiry Management") {
        window.location.href = "expiry.html";
    }
    else if (page === "Billing & Sales") {
        window.location.href = "billing.html";
    }
    else if (page === "Reports") {
        window.location.href = "reports.html";
    }
    else if (page === "Staff Management") {
        window.location.href = "users.html";
    }
    else if (page === "Dashboard") {
        window.location.href = "index.html";
    }
}


// Sidebar navigation
const navLinks = document.querySelectorAll(".nav-link");

navLinks.forEach(link => {

    link.addEventListener("click", function(event) {

        event.preventDefault();

        navigateTo(this.dataset.page);
    });
});


// Get expiry date using consistent UTC calculation
function getDaysUntilExpiry(expiryValue) {

    if (!expiryValue) {
        return null;
    }

    const parts = String(expiryValue)
        .substring(0, 10)
        .split("-")
        .map(Number);

    const [year, month, day] = parts;

    if (!year || !month || !day) {
        return null;
    }

    const expiryDate = Date.UTC(year, month - 1, day);

    const today = new Date();

    const currentDate = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    return Math.round(
        (expiryDate - currentDate) / (1000 * 60 * 60 * 24)
    );
}


// Display Critical Alerts
function displayCriticalAlerts(medicines) {

    const alertContainer =
        document.getElementById("criticalAlerts");

    if (!alertContainer) return;

    alertContainer.innerHTML = "";

    const activeMedicines = medicines.filter(
        medicine =>
            String(medicine.status).toLowerCase() !== "inactive"
    );

    const alerts = [];

    activeMedicines.forEach(medicine => {

        const quantity = Number(medicine.quantity);
        const daysLeft = getDaysUntilExpiry(medicine.expiry_date);

        // Out of stock
        if (quantity === 0) {

            alerts.push({
                type: "danger",
                title: "Out of Stock",
                message: `${medicine.name} - No stock available`,
                icon: "🚫"
            });
        }

        // Low stock
        else if (quantity > 0 && quantity <= 10) {

            alerts.push({
                type: "danger",
                title: "Low Stock",
                message: `${medicine.name} - Only ${quantity} units left`,
                icon: "📦"
            });
        }

        // Expired medicine
        if (daysLeft !== null && daysLeft < 0) {

            alerts.push({
                type: "danger",
                title: "Expired Medicine",
                message: `${medicine.name} - Expired ${Math.abs(daysLeft)} days ago`,
                icon: "⚠️"
            });
        }

        // Expiring within 30 days
        else if (
            daysLeft !== null &&
            daysLeft >= 0 &&
            daysLeft <= 30
        ) {

            alerts.push({
                type: "warning",
                title: "Expiring Soon",
                message: daysLeft === 0
                    ? `${medicine.name} - Expires today`
                    : `${medicine.name} - Expires in ${daysLeft} days`,
                icon: "🗓️"
            });
        }
    });


    // No alerts
    if (alerts.length === 0) {

        const emptyMessage = document.createElement("div");
        emptyMessage.className = "empty-state";
        emptyMessage.textContent =
            "✓ No critical alerts. All medicines are in good condition.";

        alertContainer.appendChild(emptyMessage);

        return;
    }


    // Display alert cards
    alerts.forEach(alert => {

        const alertCard = document.createElement("div");

        alertCard.style.display = "flex";
        alertCard.style.alignItems = "center";
        alertCard.style.gap = "12px";
        alertCard.style.padding = "14px";
        alertCard.style.marginBottom = "10px";
        alertCard.style.borderRadius = "8px";

        if (alert.type === "danger") {

            alertCard.style.backgroundColor = "#FEF2F2";
            alertCard.style.borderLeft = "4px solid #DC2626";

        } else {

            alertCard.style.backgroundColor = "#FFF7ED";
            alertCard.style.borderLeft = "4px solid #F59E0B";
        }


        const alertIcon = document.createElement("span");
        alertIcon.textContent = alert.icon;
        alertIcon.style.fontSize = "22px";

        const alertDetails = document.createElement("div");

        const alertTitle = document.createElement("strong");
        alertTitle.textContent = alert.title;

        alertTitle.style.display = "block";
        alertTitle.style.color =
            alert.type === "danger" ? "#B91C1C" : "#C2410C";

        const alertMessage = document.createElement("small");
        alertMessage.textContent = alert.message;
        alertMessage.style.color = "#555";

        alertDetails.append(alertTitle, alertMessage);
        alertCard.append(alertIcon, alertDetails);

        alertContainer.appendChild(alertCard);
    });
}


// Load dashboard data from MySQL
async function loadDashboard() {

    try {

        const [medicineResponse, salesResponse] =
            await Promise.all([
                fetch(MEDICINE_API),
                fetch(SALES_API)
            ]);

        if (!medicineResponse.ok || !salesResponse.ok) {
            throw new Error("Unable to fetch dashboard data");
        }

        const medicines = await medicineResponse.json();
        const sales = await salesResponse.json();


        // Total active medicines
        const activeMedicines = medicines.filter(
            medicine =>
                String(medicine.status).toLowerCase() !== "inactive"
        );

        document.getElementById("medicineCount").textContent =
            activeMedicines.length;


        // Low stock medicines
        const lowStock = activeMedicines.filter(medicine =>
            Number(medicine.quantity) > 0 &&
            Number(medicine.quantity) <= 10
        ).length;

        document.getElementById("lowStockCount").textContent =
            lowStock;


        // Expiring within 30 days (not already expired)
        const expiryCount = activeMedicines.filter(medicine => {

            const daysLeft =
                getDaysUntilExpiry(medicine.expiry_date);

            return daysLeft !== null &&
                daysLeft >= 0 &&
                daysLeft <= 30;

        }).length;

        document.getElementById("expiryCount").textContent =
            expiryCount;


        // Display Critical Alerts
        displayCriticalAlerts(medicines);


        // Today's sales
        const todayString = new Date().toLocaleDateString("en-IN");

        let todaySales = 0;

        sales.forEach(bill => {

            const billDate = new Date(bill.date);

            if (
                !isNaN(billDate.getTime()) &&
                billDate.toLocaleDateString("en-IN") === todayString
            ) {
                todaySales += Number(bill.grandTotal);
            }
        });

        document.getElementById("todaySales").textContent =
            "₹" + todaySales.toFixed(2);


    } catch (error) {

        console.error("Dashboard loading error:", error);

        const alertContainer =
            document.getElementById("criticalAlerts");

        if (alertContainer) {
            alertContainer.textContent =
                "Unable to load medicine alerts.";
        }

        alert(
            "Unable to load dashboard data. Please check whether the backend is running."
        );
    }
}


// Load Recent Activity
async function loadRecentActivity() {

    const activityContainer =
        document.getElementById("recentActivity");

    if (!activityContainer) return;

    try {

        const response = await fetch(ACTIVITY_API);

        if (!response.ok) {
            throw new Error("Unable to fetch recent activities");
        }

        const activities = await response.json();

        if (activities.length === 0) {

            activityContainer.textContent =
                "No recent activity yet.";

            return;
        }

        activityContainer.innerHTML = "";

        activities.forEach(activity => {

            const activityItem = document.createElement("div");
            activityItem.className = "activity-item";

            const activityIcon = document.createElement("span");
            activityIcon.className = "activity-icon";

            if (activity.activity_type === "Medicine") {
                activityIcon.textContent = "💊";
            }
            else if (activity.activity_type === "Stock") {
                activityIcon.textContent = "📦";
            }
            else if (activity.activity_type === "Billing") {
                activityIcon.textContent = "🧾";
            }
            else {
                activityIcon.textContent = "📋";
            }

            const activityDetails = document.createElement("div");
            activityDetails.className = "activity-details";

            const description = document.createElement("strong");
            description.textContent = activity.description;

            const activityDate = document.createElement("small");

            activityDate.textContent =
                new Date(activity.created_at).toLocaleString("en-IN");

            activityDetails.appendChild(description);
            activityDetails.appendChild(activityDate);

            activityItem.appendChild(activityIcon);
            activityItem.appendChild(activityDetails);

            activityContainer.appendChild(activityItem);
        });

    } catch (error) {

        console.error("Recent activity error:", error);

        activityContainer.textContent =
            "Unable to load recent activities.";
    }
}


// Initial dashboard loading
loadDashboard();
loadRecentActivity();
