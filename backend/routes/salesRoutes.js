
const express = require("express");
const router = express.Router();
const db = require("../db");

// ==========================================
// GET ALL SALES AND THEIR ITEMS
// ==========================================

router.get("/", async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                s.id AS sale_id,
                s.bill_number,
                s.customer_name,
                s.total_amount,
                s.sale_date,
                si.medicine_id,
                si.medicine_name,
                si.price,
                si.quantity,
                si.sale_unit,
                si.sale_quantity,
                si.total
            FROM sales s
            LEFT JOIN sale_items si ON s.id = si.sale_id
            ORDER BY s.id DESC
        `);

        const salesMap = {};

        rows.forEach(row => {

            if (!salesMap[row.sale_id]) {
                salesMap[row.sale_id] = {
                    id: row.sale_id,
                    billNumber: row.bill_number,
                    customerName: row.customer_name,
                    date: row.sale_date,
                    grandTotal: Number(row.total_amount),
                    items: []
                };
            }

            if (row.medicine_id !== null) {
                salesMap[row.sale_id].items.push({
                    id: Number(row.medicine_id),
                    medicineId: Number(row.medicine_id),
                    name: row.medicine_name,
                    price: Number(row.price),

                    // Actual stock quantity deducted
                    quantity: Number(row.quantity),

                    // Preserve NULL for older bills
                    saleUnit: row.sale_unit || null,

                    saleQuantity:
                        row.sale_quantity == null
                            ? null
                            : Number(row.sale_quantity),

                    total: Number(row.total)
                });
            }
        });

        res.json(Object.values(salesMap));

    } catch (error) {
        console.error("Sales fetch error:", error);

        res.status(500).json({
            message: "Failed to fetch sales"
        });
    }
});


// ==========================================
// GENERATE BILL AND DEDUCT STOCK
// ==========================================

router.post("/", async (req, res) => {

    const { customerName, items } = req.body;

    if (
        !customerName ||
        typeof customerName !== "string" ||
        !customerName.trim() ||
        !Array.isArray(items) ||
        items.length === 0
    ) {
        return res.status(400).json({
            message: "Customer name and bill items are required"
        });
    }

    let connection;

    try {
        connection = await db.getConnection();

        await connection.beginTransaction();

        // Combine duplicate medicine entries
        const combinedItems = new Map();

        for (const item of items) {

            const medicineId = Number(item.id);
            const saleQuantity = Number(item.saleQuantity);
            const saleUnit = String(item.saleUnit || "").trim();

            if (
                !Number.isSafeInteger(medicineId) ||
                medicineId <= 0 ||
                !Number.isFinite(saleQuantity) ||
                !Number.isInteger(saleQuantity) ||
                saleQuantity <= 0 ||
                !saleUnit
            ) {
                throw new Error(
                    `Invalid medicine or quantity. Received ID: ${item.id}, quantity: ${item.saleQuantity}`
                );
            }

            if (combinedItems.has(medicineId)) {

                const existing = combinedItems.get(medicineId);

                if (existing.saleUnit !== saleUnit) {
                    throw new Error(
                        "Same medicine cannot be billed using different sale units."
                    );
                }

                existing.saleQuantity += saleQuantity;

            } else {

                combinedItems.set(medicineId, {
                    id: medicineId,
                    saleUnit,
                    saleQuantity
                });
            }
        }

        let grandTotal = 0;

        const purchasedItems = [];

        // Validate medicines and calculate totals
        for (const item of combinedItems.values()) {

            const [medicines] = await connection.execute(
                "SELECT * FROM medicines WHERE id = ? FOR UPDATE",
                [item.id]
            );

            if (medicines.length === 0) {
                throw new Error(
                    `Medicine ID ${item.id} was not found.`
                );
            }

            const medicine = medicines[0];

            const category = String(
                medicine.category || ""
            ).trim();

            const packSize = Number(
                medicine.pack_size || 1
            );

            const price = Number(medicine.price);

            const availableStock = Number(
                medicine.quantity
            );

            if (
                !Number.isFinite(packSize) ||
                packSize <= 0 ||
                !Number.isFinite(price) ||
                price < 0 ||
                !Number.isFinite(availableStock) ||
                availableStock < 0
            ) {
                throw new Error(
                    `Invalid stock, pack size, or price for ${medicine.name}.`
                );
            }

            let stockQuantity;

            const saleUnit = item.saleUnit;

            // Tablets
            if (category === "Tablets") {

                if (!["Strips", "Tablet Units"].includes(saleUnit)) {
                    throw new Error(
                        `Invalid sale unit for ${medicine.name}.`
                    );
                }

                stockQuantity =
                    saleUnit === "Strips"
                        ? item.saleQuantity * packSize
                        : item.saleQuantity;

            }

            // Capsules
            else if (category === "Capsules") {

                if (!["Strips", "Capsule Units"].includes(saleUnit)) {
                    throw new Error(
                        `Invalid sale unit for ${medicine.name}.`
                    );
                }

                stockQuantity =
                    saleUnit === "Strips"
                        ? item.saleQuantity * packSize
                        : item.saleQuantity;

            }

            // Other medicine categories
            else {

                const unitMap = {
                    "Syrups": "Bottles",
                    "Eye Drops": "Bottles",
                    "Creams": "Tubes",
                    "Injections": "Vials",
                    "Other": "Packs"
                };

                const expectedUnit = unitMap[category];

                if (!expectedUnit || saleUnit !== expectedUnit) {
                    throw new Error(
                        `Invalid sale unit for ${medicine.name}.`
                    );
                }

                stockQuantity = item.saleQuantity;
            }

            // Validate stock quantity
            if (
                !Number.isSafeInteger(stockQuantity) ||
                stockQuantity <= 0
            ) {
                throw new Error(
                    `Invalid stock quantity for ${medicine.name}.`
                );
            }

            // Check available stock
            if (availableStock < stockQuantity) {
                throw new Error(
                    `Insufficient stock for ${medicine.name}. Available: ${availableStock}, required: ${stockQuantity}.`
                );
            }

            // Calculate item total
            const total = price * stockQuantity;

            grandTotal += total;

            purchasedItems.push({
                id: medicine.id,
                name: medicine.name,
                price: price,
                quantity: stockQuantity,
                saleUnit: saleUnit,
                saleQuantity: item.saleQuantity,
                total: total
            });
        }

        // Generate bill number
        const billNumber = "MED" + Date.now();

        // Insert sale record
        const [saleResult] = await connection.execute(
            `INSERT INTO sales
            (bill_number, customer_name, total_amount)
            VALUES (?, ?, ?)`,
            [
                billNumber,
                customerName.trim(),
                grandTotal
            ]
        );

        const saleId = saleResult.insertId;

        // Insert sale items and deduct stock
        for (const item of purchasedItems) {

            await connection.execute(
                `INSERT INTO sale_items
                (sale_id, medicine_id, medicine_name, price,
                 quantity, sale_unit, sale_quantity, total)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    saleId,
                    item.id,
                    item.name,
                    item.price,
                    item.quantity,
                    item.saleUnit,
                    item.saleQuantity,
                    item.total
                ]
            );

            const [updateResult] = await connection.execute(
                `UPDATE medicines
                 SET quantity = quantity - ?
                 WHERE id = ? AND quantity >= ?`,
                [
                    item.quantity,
                    item.id,
                    item.quantity
                ]
            );

            if (updateResult.affectedRows !== 1) {
                throw new Error(
                    `Stock update failed for ${item.name}.`
                );
            }
        }

        // Commit transaction
        await connection.commit();

        res.status(201).json({
            message: "Bill generated successfully",

            bill: {
                id: saleId,
                billNumber: billNumber,
                customerName: customerName.trim(),
                date: new Date(),
                items: purchasedItems,
                grandTotal: grandTotal
            }
        });

    } catch (error) {

        if (connection) {
            await connection.rollback();
        }

        console.error("Bill generation error:", error);

        res.status(400).json({
            message: error.message || "Failed to generate bill"
        });

    } finally {

        if (connection) {
            connection.release();
        }
    }
});

module.exports = router;
