const rateLimit = require("express-rate-limit");

function buildLimiter(windowMs, max, message) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      ok: false,
      message,
    },
  });
}

const apiLimiter = buildLimiter(15 * 60 * 1000, 300, "Too many API requests. Please slow down.");
const registerLimiter = buildLimiter(15 * 60 * 1000, 10, "Too many registration attempts. Please try again later.");
const loginLimiter = buildLimiter(15 * 60 * 1000, 20, "Too many login attempts. Please try again later.");
const otpLimiter = buildLimiter(10 * 60 * 1000, 20, "Too many OTP verification attempts. Please wait before retrying.");
const friendRequestLimiter = buildLimiter(60 * 60 * 1000, 30, "Too many friend request actions. Please try again later.");
const messageWriteLimiter = buildLimiter(60 * 1000, 120, "Too many message submissions. Please slow down.");

module.exports = {
  apiLimiter,
  friendRequestLimiter,
  loginLimiter,
  messageWriteLimiter,
  otpLimiter,
  registerLimiter,
};
