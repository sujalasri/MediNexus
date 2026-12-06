
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
require("dotenv").config();

const app = express();

// Import routes
const medicineRoutes = require("./routes/medicineRoutes");
const salesRoutes = require("./routes/salesRoutes");
const authRoutes = require("./routes/authRoutes");
const activityRoutes = require("./routes/activityRoutes");
const userRoutes = require("./routes/userRoutes");

// Check route imports
console.log("Medicine:", typeof medicineRoutes);
console.log("Sales:", typeof salesRoutes);
console.log("Auth:", typeof authRoutes);
console.log("Activity:", typeof activityRoutes);
console.log("Users:", typeof userRoutes);

// Middleware
app.use(cors({
    origin: true,
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Log incoming requests
app.use((req, res, next) => {
    console.log("INCOMING REQUEST:", req.method, req.originalUrl);
    next();
});

// Home route
app.get("/", (req, res) => {
    res.send("Welcome to MediNexus Backend!");
});

// Test route
app.get("/api/test", (req, res) => {
    res.send("Medicine API route is connected!");
});

// API routes
app.use("/api/medicines", medicineRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/users", userRoutes);

// Database connection
require("./db");

// Handle unknown routes
app.use((req, res) => {
    console.log("ROUTE NOT FOUND:", req.originalUrl);

    res.status(404).json({
        message: "API route not found",
        requestedURL: req.originalUrl
    });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log("MEDINEXUS SERVER STARTED");
    console.log(`Server running on port ${PORT}`);
});
