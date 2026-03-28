const express = require("express");
const authRoutes = require("./authRoutes");
const contactRoutes = require("./contactRoutes");
const messageRoutes = require("./messageRoutes");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    ok: true,
    message: "SecureComm API is running.",
  });
});

router.use("/auth", authRoutes);
router.use("/contacts", contactRoutes);
router.use("/messaging", messageRoutes);

module.exports = router;
