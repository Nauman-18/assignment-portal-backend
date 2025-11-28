// backend/server.js
const express = require("express");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
dotenv.config();

const app = express();

// CORS
app.use(cors());
app.use(express.json());

// MongoDB connect
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/assignment_portal";
mongoose
  .connect(MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => {
    console.error("MongoDB connection error:", err && (err.stack || err.message));
    process.exit(1);
  });

// auth routes
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

// mount auth middleware and assignment routes
const authMiddleware = require("./middleware/auth");
const assignmentRoutes = require("./routes/assignmentRoutes");
app.use("/api/assignments", authMiddleware, assignmentRoutes);

// optionally mount submissions if you have them
try {
  const submissionRoutes = require("./routes/submissionRoutes");
  app.use("/api/submissions", authMiddleware, submissionRoutes);
} catch (err) {
  console.warn("submissionRoutes not found, skipping.");
}

// health
app.get("/", (req, res) => res.json({ status: "API running" }));

// global error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err && (err.stack || err.message));
  res.status(err.status || 500).json({ message: err.message || "Server error" });
});

// start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
