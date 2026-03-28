const express = require("express");
const { requireAuth } = require("../middlewares/authMiddleware");
const { friendRequestLimiter } = require("../middlewares/rateLimitMiddleware");
const contactController = require("../controllers/contactController");

const router = express.Router();

router.use(requireAuth);

router.get("/", contactController.listContacts);
router.get("/search", contactController.searchUsers);
router.get("/blocked", contactController.listBlockedContacts);
router.post("/friend-requests", friendRequestLimiter, contactController.sendFriendRequest);
router.get("/friend-requests", contactController.listFriendRequests);
router.post("/friend-requests/:requestId/accept", friendRequestLimiter, contactController.acceptFriendRequest);
router.post("/friend-requests/:requestId/decline", friendRequestLimiter, contactController.declineFriendRequest);
router.post("/friend-requests/:requestId/cancel", friendRequestLimiter, contactController.cancelFriendRequest);
router.post("/:contactUserId/verify", contactController.verifyContact);
router.post("/:contactUserId/unblock", contactController.unblockContact);
router.post("/block", contactController.blockContact);
router.delete("/:contactUserId", contactController.removeContact);

module.exports = router;
