
const express = require("express");
const router = express.Router();
const db = require("../db");

// Save activity without interrupting the main operation
async function logActivity(description) {
    try {
        await db.execute(
            `INSERT INTO activity_logs (activity_type, description)
             VALUES (?, ?)`,
            ["Medicine", description]
        );
    } catch (error) {
        console.error("Activity logging error:", error);
    }
}

// Pack units based on medicine category
const categoryPackUnits = {
    "Tablets": "tablet/strip",
    "Capsules": "capsule/strip",
    "Syrups": "ml/bottle",
    "Eye Drops": "ml/bottle",
    "Creams": "g/tube",
    "Injections": "ml/vial",
    "Other": "unit/pack"
};

// Validate medicine data
function validateMedicine(body) {
    const {
        name, category, price, quantity,
        expiry_date, pack_size, pack_size_unit
    } = body;

    if (
        !name || !category ||
        price === undefined ||
        quantity === undefined ||
        !expiry_date ||
        pack_size === undefined ||
        !pack_size_unit
    ) {
        return "Please provide all required fields";
    }

    if (!categoryPackUnits[category]) {
        return "Invalid medicine category";
    }

    if (
        !Number.isFinite(Number(price)) ||
        Number(price) < 0 ||
        !Number.isInteger(Number(quantity)) ||
        Number(quantity) < 0 ||
        !Number.isFinite(Number(pack_size)) ||
        Number(pack_size) <= 0
    ) {
        return "Invalid price, quantity or pack size";
    }

    if (pack_size_unit !== categoryPackUnits[category]) {
        return "Invalid pack size unit for this category";
    }

    if (
        ["Tablets", "Capsules"].includes(category) &&
        !Number.isInteger(Number(pack_size))
    ) {
        return "Pack size must be a whole number";
    }

    return null;
}

// 1. Get all medicines and search medicines
router.get("/", async (req, res) => {
    try {
        const search = req.query.search || "";

        const [results] = await db.execute(
            `SELECT * FROM medicines
             WHERE name LIKE ? OR category LIKE ?
             ORDER BY id DESC`,
            [`%${search}%`, `%${search}%`]
        );

        res.json(results);
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to fetch medicines"
        });
    }
});

// 2. Add a new medicine
router.post("/", async (req, res) => {
    try {
        const {
            name, category, price, quantity,
            expiry_date, supplier, pack_size, pack_size_unit
        } = req.body;

        const validationError = validateMedicine(req.body);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const packSize = Number(pack_size);

        // Keep the old column synchronized for compatibility
        const tabletsPerStrip =
            ["Tablets", "Capsules"].includes(category)
                ? packSize
                : 1;

        const [result] = await db.execute(
            `INSERT INTO medicines
             (name, category, price, quantity, expiry_date,
              supplier, tablets_per_strip, pack_size, pack_size_unit)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                name,
                category,
                Number(price),
                Number(quantity),
                expiry_date,
                supplier || null,
                tabletsPerStrip,
                packSize,
                pack_size_unit
            ]
        );

        await logActivity(`Added medicine: ${name}`);

        res.status(201).json({
            message: "Medicine added successfully",
            id: result.insertId
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to add medicine"
        });
    }
});

// 3. Update a medicine
router.put("/:id", async (req, res) => {
    try {
        const {
            name, category, price, quantity,
            expiry_date, supplier, pack_size, pack_size_unit
        } = req.body;

        const { id } = req.params;

        const validationError = validateMedicine(req.body);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const packSize = Number(pack_size);

        // Keep the old column synchronized for compatibility
        const tabletsPerStrip =
            ["Tablets", "Capsules"].includes(category)
                ? packSize
                : 1;

        const [result] = await db.execute(
            `UPDATE medicines
             SET name = ?,
                 category = ?,
                 price = ?,
                 quantity = ?,
                 expiry_date = ?,
                 supplier = ?,
                 tablets_per_strip = ?,
                 pack_size = ?,
                 pack_size_unit = ?
             WHERE id = ?`,
            [
                name,
                category,
                Number(price),
                Number(quantity),
                expiry_date,
                supplier || null,
                tabletsPerStrip,
                packSize,
                pack_size_unit,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        await logActivity(`Updated medicine: ${name}`);

        res.json({
            message: "Medicine updated successfully"
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to update medicine"
        });
    }
});

// 4. Change medicine status (Active / Inactive)
router.patch("/:id/status", async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Active", "Inactive"].includes(status)) {
            return res.status(400).json({
                message: "Invalid medicine status"
            });
        }

        const [result] = await db.execute(
            "UPDATE medicines SET status = ? WHERE id = ?",
            [status, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        await logActivity(
            `Medicine ${status === "Active" ? "reactivated" : "marked inactive"} (ID: ${req.params.id})`
        );

        res.json({
            message: `Medicine marked ${status}`
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to update medicine status"
        });
    }
});

// 5. Delete a medicine by marking it inactive
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.execute(
            "UPDATE medicines SET status = 'Inactive' WHERE id = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Medicine not found"
            });
        }

        await logActivity(
            `Medicine marked inactive (ID: ${req.params.id})`
        );

        res.json({
            message: "Medicine marked as inactive successfully"
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Failed to deactivate medicine"
        });
    }
});

module.exports = router;
