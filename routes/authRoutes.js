/**
 * routes/authRoutes.js
 * - POST /register
 * - POST /login
 *
 * Robust error handling (no use of `next` so "next is not found" can't occur)
 */

const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const JWT_SECRET = process.env.JWT_SECRET || "devsecret";
const generateToken = (id) => jwt.sign({ id }, JWT_SECRET, { expiresIn: "7d" });

/* Helper to send error: in dev include stack, otherwise generic */
function sendServerError(res, err) {
  if (process.env.NODE_ENV === "development") {
    return res.status(500).json({ message: err.message || "Server error", stack: err.stack });
  }
  return res.status(500).json({ message: "Server error" });
}

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "Please provide name, email, password and role" });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ message: "User already exists" });

    const user = await User.create({ name, email: email.toLowerCase(), password, role });
    const token = generateToken(user._id);

    return res.status(201).json({ token, role: user.role, name: user.name });
  } catch (err) {
    console.error("Register error:", err && (err.stack || err.message || err));
    if (err && err.code === 11000) return res.status(400).json({ message: "Email already registered" });
    return sendServerError(res, err);
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Please provide email and password" });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ message: "Invalid email or password" });

    const matched = await user.matchPassword(password);
    if (!matched) return res.status(400).json({ message: "Invalid email or password" });

    const token = generateToken(user._id);
    return res.json({ token, role: user.role, name: user.name });
  } catch (err) {
    console.error("Login error:", err && (err.stack || err.message || err));
    return sendServerError(res, err);
  }
});

module.exports = router;
