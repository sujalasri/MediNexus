
const express = require("express");
const router = express.Router();

const db = require("../db");

const {
    register,
    login,
    logout
} = require("../controllers/authController");

const { verifyToken } = require("../middleware/authMiddleware");

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

router.get("/me", verifyToken, async (req, res) => {
    try {
        const [users] = await db.execute(
            "SELECT id, name, email, role FROM users WHERE id = ?",
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "User not found"
            });
        }

        res.json({
            message: "User authenticated",
            user: users[0]
        });

    } catch (error) {
        console.error("User check error:", error);
        res.status(500).json({
            message: "Unable to verify user"
        });
    }
});

module.exports = router;
