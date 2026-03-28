const express = require("express");
const { requireAuth } = require("../middlewares/authMiddleware");
const { messageWriteLimiter } = require("../middlewares/rateLimitMiddleware");
const messageController = require("../controllers/messageController");

const router = express.Router();

router.use(requireAuth);

router.post("/identity-keys", messageController.registerIdentityKey);
router.get("/identity-keys/:userId", messageController.getIdentityKey);
router.get("/conversations", messageController.listConversations);
router.post("/conversations", messageController.createOrGetConversation);
router.post("/messages", messageWriteLimiter, messageController.sendMessage);
router.get("/messages/:conversationId", messageController.listMessages);
router.post("/messages/:messageId/delivered", messageController.markDelivered);

module.exports = router;
