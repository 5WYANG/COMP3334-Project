const jwt = require("jsonwebtoken");
const env = require("../config/env");
const HttpError = require("../utils/httpError");
const sessionModel = require("../models/sessionModel");
const { hashToken } = require("../services/tokenService");

async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  const token = header && header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    return next(new HttpError(401, "Authentication token is required."));
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const activeSession = await sessionModel.findActiveSessionByTokenHash(hashToken(token));
    if (!activeSession) {
      return next(new HttpError(401, "Authentication session is invalid or expired."));
    }
    req.auth = payload;
    return next();
  } catch (error) {
    return next(new HttpError(401, "Authentication token is invalid or expired."));
  }
}

module.exports = {
  requireAuth,
};
