
const SALES_API = "http://localhost:5000/api/sales";

let sales = [];

// Load sales records from MySQL
async function loadSales() {
    try {
        const response = await fetch(SALES_API);

        if (!response.ok) {
            throw new Error("Failed to load sales reports");
        }

        sales = await response.json();

        displayReports();

    } catch (error) {
        console.error("Reports loading error:", error);

        alert(
            "Unable to load sales reports. Check whether the backend is running."
        );
    }
}

// Display purchased medicine names and quantities
function displayPurchasedMedicines(items) {
    if (!Array.isArray(items) || items.length === 0) {
        return "No medicine details available";
    }

    const medicineList = document.createElement("div");
    medicineList.className = "medicine-list";

    items.forEach(item => {
        const medicineEntry = document.createElement("div");
        medicineEntry.className = "medicine-entry";

        // Use sale quantity for newer bills.
        // Use stock quantity for older bills.
        const saleQuantity =
            item.saleQuantity != null &&
            Number(item.saleQuantity) > 0
                ? Number(item.saleQuantity)
                : Number(item.quantity || 0);

        // Use the saved sale unit when available.
        // Older bills use their stored stock quantity.
        const saleUnit =
            item.saleUnit ||
            (item.name ? "Stock Units" : "Units");

        medicineEntry.textContent =
            `${item.name} (${saleQuantity} ${saleUnit})`;

        medicineList.appendChild(medicineEntry);
    });

    return medicineList;
}

// Display sales reports
function displayReports() {

    const table = document.getElementById("salesTableBody");

    const emptyMessage =
        document.getElementById("salesEmptyMessage");

    table.innerHTML = "";

    let totalSales = 0;
    let totalItemsSold = 0;

    sales.forEach(bill => {

        totalSales += Number(bill.grandTotal || 0);

        const items = Array.isArray(bill.items)
            ? bill.items
            : [];

        // Total stock units sold
        const itemsSold = items.reduce(
            (total, item) =>
                total + Number(item.quantity || 0),
            0
        );

        totalItemsSold += itemsSold;

        const row = document.createElement("tr");

        const billDate = bill.date
            ? new Date(bill.date).toLocaleString("en-IN")
            : "-";

        // Bill number
        const billNumberCell = document.createElement("td");
        billNumberCell.textContent = bill.billNumber || "-";
        row.appendChild(billNumberCell);

        // Customer name
        const customerCell = document.createElement("td");
        customerCell.textContent = bill.customerName || "-";
        row.appendChild(customerCell);

        // Date
        const dateCell = document.createElement("td");
        dateCell.textContent = billDate;
        row.appendChild(dateCell);

        // Medicines purchased
        const medicineCell = document.createElement("td");

        medicineCell.appendChild(
            displayPurchasedMedicines(items)
        );

        row.appendChild(medicineCell);

        // Items sold
        const itemsCell = document.createElement("td");
        itemsCell.textContent = itemsSold;
        row.appendChild(itemsCell);

        // Total amount
        const amountCell = document.createElement("td");

        amountCell.textContent =
            "₹" + Number(bill.grandTotal || 0).toFixed(2);

        row.appendChild(amountCell);

        table.appendChild(row);
    });

    // Update summary cards
    document.getElementById("totalSales").textContent =
        "₹" + totalSales.toFixed(2);

    document.getElementById("totalBills").textContent =
        sales.length;

    document.getElementById("totalItemsSold").textContent =
        totalItemsSold;

    // Show empty message
    emptyMessage.style.display =
        sales.length === 0 ? "block" : "none";
}

// Initial loading from MySQL
loadSales();
