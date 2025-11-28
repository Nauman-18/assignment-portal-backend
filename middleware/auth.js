// backend/middleware/auth.js
const jwt = require("jsonwebtoken");

/**
 * auth middleware
 * - If Authorization: Bearer <token> present and valid -> sets req.user = { id, payload }
 * - If no token or invalid token -> calls next() without failing (non-blocking)
 *
 * This lets routes decide whether authentication is required.
 */
module.exports = function auth(req, res, next) {
  try {
    const header = req.headers.authorization || req.headers.Authorization;
    if (!header || !header.startsWith("Bearer ")) {
      // No token present — continue without req.user
      return next();
    }

    const token = header.split(" ")[1];
    const secret = process.env.JWT_SECRET || "devsecret";
    const payload = jwt.verify(token, secret);

    // normalize id
    const id = payload?.id || payload?._id || payload?.userId || null;
    req.user = { id, payload };

    return next();
  } catch (err) {
    // Invalid token -> log and continue (do not block)
    console.warn("auth middleware - invalid token:", err.message);
    return next();
  }
};
