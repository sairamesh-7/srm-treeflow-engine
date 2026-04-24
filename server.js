// server.js  –  Entry point for the BFHL Hierarchy Engine

const express = require("express");
const cors = require("cors");
const path = require("path");
const { processHierarchy } = require("./routes/bfhl");

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ─── API Route ─────────────────────────────────────────────────────────────────
app.post("/bfhl", (req, res) => {
  const start = Date.now();

  try {
    const { data } = req.body;

    if (!data) {
      return res.status(400).json({
        error: "Missing 'data' field in request body.",
        example: { data: ["A->B", "A->C", "B->D"] },
      });
    }

    const result = processHierarchy(data);
    const elapsed = Date.now() - start;

    // Attach processing time as a header for transparency
    res.setHeader("X-Processing-Time-Ms", elapsed);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// ─── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── Fallback: serve frontend ──────────────────────────────────────────────────
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ─── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n  🌳  SRM TreeFlow Engine`);
  console.log(`  ┌──────────────────────────────────────┐`);
  console.log(`  │  Server running on port ${PORT}          │`);
  console.log(`  │  POST /bfhl  →  hierarchy processor   │`);
  console.log(`  │  GET  /      →  frontend UI            │`);
  console.log(`  └──────────────────────────────────────┘\n`);
});

module.exports = app;
