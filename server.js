require("dotenv").config();
const express = require("express");
const path = require("path");
const fs = require("fs");
const connectDB = require("./config/db");

const app = express();

// Trust reverse proxies (Render, Cloudflare, load balancers)
app.set("trust proxy", 1);

// Enable CORS for frontend clients
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use(express.json());

// API routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/plans", require("./routes/plans"));
app.use("/api/subscriptions", require("./routes/subscriptions"));
app.use("/api/deliveries", require("./routes/deliveries"));
app.use("/api/bill", require("./routes/bill"));
app.use("/api/admin", require("./routes/admin"));

// Health check endpoint for Render zero-downtime deploys
app.get("/api/health", (req, res) =>
  res.json({ status: "ok", timestamp: new Date().toISOString() })
);

// If built frontend exists (full-stack single-service deployment), serve it
const clientDist = path.join(__dirname, "../frontend/dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(clientDist, "index.html"));
  });
} else {
  // Helpful root endpoint when accessed directly in browser on Render
  app.get("/", (req, res) =>
    res.json({
      name: "TiffinBox Backend API",
      status: "online",
      health: "/api/health",
      version: "1.0.0",
    })
  );
}

// 404 for unhandled API routes
app.use((req, res) => res.status(404).json({ message: "Route not found" }));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid ID format" });
  if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
  if (err.code === 11000) return res.status(409).json({ message: "Already exists" });
  res.status(err.status || 500).json({ message: err.message || "Server error" });
});

const PORT = process.env.PORT || 5001;
connectDB().then(() => {
  const server = app.listen(PORT, "0.0.0.0", () => console.log(`TiffinBox API on :${PORT}`));
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`\n>>> Error: Port ${PORT} is already in use.`);
      if (PORT == 5000) {
        console.error(">>> On macOS, port 5000 is reserved by AirPlay Receiver (Control Center).");
        console.error(">>> Switch PORT to 5001 in backend/.env, or turn off AirPlay Receiver in System Settings > General > AirDrop & AirPlay.\n");
      }
    }
  });
});
