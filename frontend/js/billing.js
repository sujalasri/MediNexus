
const MEDICINE_API = "http://127.0.0.1:5000/api/medicines";
const SALES_API = "http://127.0.0.1:5000/api/sales";

let medicines = [];
let billItems = [];

// Get stock unit based on medicine category
function getStockUnit(category) {
    const units = {
        "Tablets": "tablets",
        "Capsules": "capsules",
        "Syrups": "bottles",
        "Eye Drops": "bottles",
        "Creams": "tubes",
        "Injections": "vials",
        "Other": "packs"
    };

    return units[category] || "units";
}

// Get sale units based on category
function getSaleUnits(category) {
    const units = {
        "Tablets": ["Strips", "Tablet Units"],
        "Capsules": ["Strips", "Capsule Units"],
        "Syrups": ["Bottles"],
        "Eye Drops": ["Bottles"],
        "Creams": ["Tubes"],
        "Injections": ["Vials"],
        "Other": ["Packs"]
    };

    return units[category] || ["Packs"];
}

// Get pack information
function getPackInfo(medicine) {
    return `${medicine.packSize} ${medicine.packSizeUnit}`;
}

// Convert sale quantity into stock quantity
function calculateStockQuantity(medicine, saleQuantity, saleUnit) {
    if (
        (medicine.category === "Tablets" ||
         medicine.category === "Capsules") &&
        saleUnit === "Strips"
    ) {
        return saleQuantity * medicine.packSize;
    }

    return saleQuantity;
}

// Load medicines
async function loadMedicines() {
    try {
        const response = await fetch(MEDICINE_API);

        if (!response.ok) {
            throw new Error("Failed to load medicines.");
        }

        const data = await response.json();

        medicines = data
            .filter(medicine =>
                medicine.status === "Active" &&
                Number(medicine.quantity) > 0
            )
            .map(medicine => ({
                id: Number(medicine.id),
                name: medicine.name,
                category: medicine.category,
                price: Number(medicine.price),
                quantity: Number(medicine.quantity),
                packSize: Number(medicine.pack_size ?? 1),
                packSizeUnit: medicine.pack_size_unit || "unit/pack",
                stockUnit: getStockUnit(medicine.category)
            }));

        const medicineSelect =
            document.getElementById("medicineSelect");

        medicineSelect.innerHTML =
            '<option value="">Select a medicine</option>';

        medicines.forEach(medicine => {
            const option = document.createElement("option");

            option.value = medicine.id;

            option.textContent =
                `${medicine.name} (${getPackInfo(medicine)} | Available: ${medicine.quantity} ${medicine.stockUnit})`;

            medicineSelect.appendChild(option);
        });

        resetSaleUnit();

    } catch (error) {
        console.error("Loading error:", error);
        alert(error.message || "Unable to load medicines.");
    }
}

// Reset sale unit
function resetSaleUnit() {
    const saleUnit = document.getElementById("saleUnit");
    const hint = document.getElementById("saleUnitHint");

    saleUnit.innerHTML =
        '<option value="">Select a medicine first</option>';

    saleUnit.disabled = true;

    hint.textContent =
        "Select a medicine to view its sale unit.";
}

// Update sale units
function updateSaleUnits() {
    const medicineId =
        document.getElementById("medicineSelect").value;

    const saleUnit = document.getElementById("saleUnit");
    const hint = document.getElementById("saleUnitHint");

    const medicine = medicines.find(
        item => String(item.id) === String(medicineId)
    );

    saleUnit.innerHTML = "";

    if (!medicine) {
        resetSaleUnit();
        return;
    }

    getSaleUnits(medicine.category).forEach(unit => {
        const option = document.createElement("option");

        option.value = unit;
        option.textContent = unit;

        saleUnit.appendChild(option);
    });

    saleUnit.disabled = false;

    if (
        medicine.category === "Tablets" ||
        medicine.category === "Capsules"
    ) {
        hint.textContent =
            `One strip contains ${medicine.packSize} ${medicine.stockUnit}.`;
    } else {
        hint.textContent =
            `Available stock: ${medicine.quantity} ${medicine.stockUnit}.`;
    }
}

// Add medicine to bill
function addItemToBill() {
    const medicineId =
        Number(document.getElementById("medicineSelect").value);

    const saleUnit =
        document.getElementById("saleUnit").value;

    const saleQuantity = Number(
        document.getElementById("billQuantity").value
    );

    if (!Number.isInteger(medicineId) || medicineId <= 0) {
        alert("Please select a valid medicine.");
        return;
    }

    if (!saleUnit) {
        alert("Please select a sale unit.");
        return;
    }

    if (!Number.isInteger(saleQuantity) || saleQuantity <= 0) {
        alert("Please enter a valid whole-number quantity.");
        return;
    }

    const medicine = medicines.find(
        item => item.id === medicineId
    );

    if (!medicine) {
        alert("Medicine not found.");
        return;
    }

    const stockQuantity = calculateStockQuantity(
        medicine,
        saleQuantity,
        saleUnit
    );

    if (!Number.isInteger(stockQuantity) || stockQuantity <= 0) {
        alert("Invalid sale quantity.");
        return;
    }

    const existingItem = billItems.find(
        item => item.id === medicineId
    );

    if (existingItem && existingItem.saleUnit !== saleUnit) {
        alert(
            `This medicine is already added using ${existingItem.saleUnit}. Please use the same sale unit.`
        );
        return;
    }

    const totalStockQuantity = existingItem
        ? existingItem.quantity + stockQuantity
        : stockQuantity;

    if (totalStockQuantity > medicine.quantity) {
        alert(
            `Insufficient stock for ${medicine.name}. Available: ${medicine.quantity} ${medicine.stockUnit}. Required: ${totalStockQuantity} ${medicine.stockUnit}.`
        );
        return;
    }

    if (existingItem) {
        existingItem.saleQuantity += saleQuantity;
        existingItem.quantity += stockQuantity;
    } else {
        billItems.push({
            id: medicine.id,
            name: medicine.name,
            category: medicine.category,
            price: medicine.price,
            quantity: stockQuantity,
            saleUnit: saleUnit,
            saleQuantity: saleQuantity,
            packSize: medicine.packSize,
            packSizeUnit: medicine.packSizeUnit,
            stockUnit: medicine.stockUnit
        });
    }

    displayBill();

    document.getElementById("billQuantity").value = "";
    document.getElementById("medicineSelect").value = "";

    resetSaleUnit();
}

// Display bill
function displayBill() {
    const table = document.getElementById("billTableBody");

    table.innerHTML = "";

    let grandTotal = 0;

    if (billItems.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="4" class="bill-empty">
                    No medicines added yet.
                </td>
            </tr>
        `;
    }

    billItems.forEach(item => {
        const itemTotal = item.price * item.quantity;

        grandTotal += itemTotal;

        const row = document.createElement("tr");

        const values = [
            `${item.name} (${getPackInfo(item)})`,
            `${item.saleQuantity} ${item.saleUnit}`,
            `₹${item.price.toFixed(2)} / ${item.category === "Tablets" ? "tablet" : item.category === "Capsules" ? "capsule" : getStockUnit(item.category).replace(/s$/, "")}`,
            `₹${itemTotal.toFixed(2)}`
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });

    document.getElementById("grandTotal").textContent =
        "₹" + grandTotal.toFixed(2);
}

// Display receipt
function displayReceipt(bill) {
    document.getElementById("receiptBillNumber").textContent =
        bill.billNumber;

    document.getElementById("receiptCustomer").textContent =
        bill.customerName;

    document.getElementById("receiptDate").textContent =
        new Date(bill.date || Date.now()).toLocaleString("en-IN");

    const receiptItems =
        document.getElementById("receiptItems");

    receiptItems.innerHTML = "";

    bill.items.forEach(item => {
        const medicine = medicines.find(
            med => String(med.id) === String(item.id)
        );

        const medicineName = medicine
            ? `${item.name} (${getPackInfo(medicine)})`
            : item.name;

        const saleQuantity =
            item.saleQuantity ?? item.quantity;

        const saleUnit =
            item.saleUnit ||
            (medicine ? medicine.stockUnit : "units");

        const row = document.createElement("tr");

        const values = [
            medicineName,
            `${saleQuantity} ${saleUnit}`,
            "₹" + Number(item.price).toFixed(2),
            "₹" + Number(item.total).toFixed(2)
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        receiptItems.appendChild(row);
    });

    document.getElementById("receiptGrandTotal").textContent =
        "₹" + Number(bill.grandTotal).toFixed(2);

    document.getElementById("receiptPanel").style.display = "block";

    document.getElementById("receiptPanel").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// Print receipt
function printReceipt() {
    window.print();
}

// Generate bill
async function generateBill() {
    const customerName =
        document.getElementById("customerName").value.trim();

    if (!customerName) {
        alert("Please enter the customer name.");
        return;
    }

    if (billItems.length === 0) {
        alert("Please add at least one medicine to the bill.");
        return;
    }

    const requestItems = billItems.map(item => ({
        id: Number(item.id),
        saleUnit: String(item.saleUnit),
        saleQuantity: Number(item.saleQuantity)
    }));

    // Validate request before sending
    const invalidItem = requestItems.find(item =>
        !Number.isInteger(item.id) ||
        item.id <= 0 ||
        !item.saleUnit ||
        !Number.isInteger(item.saleQuantity) ||
        item.saleQuantity <= 0
    );

    if (invalidItem) {
        console.error("Invalid bill item:", invalidItem);
        alert("Invalid medicine details. Please remove and add the medicine again.");
        return;
    }

    const requestData = {
        customerName: customerName,
        items: requestItems
    };

    console.log("Sending bill data:", requestData);

    const generateButton =
        document.getElementById("generateBillBtn");

    generateButton.disabled = true;

    try {
        const response = await fetch(SALES_API, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestData)
        });

        const result = await response.json();

        console.log("Backend response:", result);

        if (!response.ok) {
            throw new Error(
                result.message || "Bill generation failed."
            );
        }

        displayReceipt(result.bill);

        billItems = [];

        document.getElementById("customerName").value = "";
        document.getElementById("billQuantity").value = "";

        displayBill();

        await loadMedicines();

        alert("Bill generated successfully!");

    } catch (error) {
        console.error("Bill generation error:", error);
        alert(error.message || "Unable to generate bill.");

    } finally {
        generateButton.disabled = false;
    }
}

// Event listeners
document.getElementById("medicineSelect").addEventListener(
    "change",
    updateSaleUnits
);

document.getElementById("addItemBtn").addEventListener(
    "click",
    addItemToBill
);

document.getElementById("generateBillBtn").addEventListener(
    "click",
    generateBill
);

// Initial loading
displayBill();
loadMedicines();
