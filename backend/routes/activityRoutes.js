
const express = require("express");
const router = express.Router();
const db = require("../db");

// Get latest 5 activities
router.get("/", async (req, res) => {
    try {
        const [activities] = await db.execute(
            `SELECT id, activity_type, description, created_at
             FROM activity_logs
             ORDER BY created_at DESC, id DESC
             LIMIT 5`
        );

        res.json(activities);

    } catch (error) {
        console.error("Activity fetch error:", error);

        res.status(500).json({
            message: "Unable to fetch recent activities"
        });
    }
});

module.exports = router;
