const express = require("express");
const authController = require("../controllers/authController");
const { loginLimiter, otpLimiter, registerLimiter } = require("../middlewares/rateLimitMiddleware");

const router = express.Router();

router.post("/register", registerLimiter, authController.register);
router.post("/login", loginLimiter, authController.login);
router.post("/verify-otp", otpLimiter, authController.verifyOtp);
router.post("/logout", authController.logout);

module.exports = router;
