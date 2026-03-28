const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

function createAuthToken(payload) {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function computeExpiryDate(days = 7) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + days);
  return expiresAt;
}

module.exports = {
  createAuthToken,
  hashToken,
  computeExpiryDate,
};
