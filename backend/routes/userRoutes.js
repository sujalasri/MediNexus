
const express = require("express");
const router = express.Router();

const db = require("../db");
const { verifyToken, isAdmin } = require("../middleware/authMiddleware");

// Get all registered users (Admin only)
router.get("/", verifyToken, isAdmin, async (req, res) => {
    try {
        const [users] = await db.execute(
            `SELECT id, name, email, role, created_at
             FROM users
             ORDER BY id DESC`
        );

        res.json(users);

    } catch (error) {
        console.error("Fetch users error:", error);

        res.status(500).json({
            message: "Unable to fetch users"
        });
    }
});

// Change a user's role (Admin only)
router.patch("/:id/role", verifyToken, isAdmin, async (req, res) => {
    try {
        const userId = Number(req.params.id);
        const { role } = req.body;

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        if (!["admin", "staff"].includes(role)) {
            return res.status(400).json({
                message: "Please select a valid role"
            });
        }

        if (userId === Number(req.user.id)) {
            return res.status(400).json({
                message: "You cannot change your own role"
            });
        }

        const [result] = await db.execute(
            "UPDATE users SET role = ? WHERE id = ?",
            [role, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({
            message: "User role updated successfully"
        });

    } catch (error) {
        console.error("Update role error:", error);

        res.status(500).json({
            message: "Unable to update user role"
        });
    }
});

// Remove a Staff account (Admin only)
router.delete("/:id", verifyToken, isAdmin, async (req, res) => {
    try {
        const userId = Number(req.params.id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        if (userId === Number(req.user.id)) {
            return res.status(400).json({
                message: "You cannot remove your own account"
            });
        }

        const [users] = await db.execute(
            "SELECT role FROM users WHERE id = ?",
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (users[0].role !== "staff") {
            return res.status(403).json({
                message: "Only Staff accounts can be removed"
            });
        }

        await db.execute(
            "DELETE FROM users WHERE id = ?",
            [userId]
        );

        res.json({
            message: "Staff account removed successfully"
        });

    } catch (error) {
        console.error("Remove staff error:", error);

        res.status(500).json({
            message: "Unable to remove Staff account"
        });
    }
});

module.exports = router;
