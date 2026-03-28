const asyncHandler = require("../utils/asyncHandler");
const HttpError = require("../utils/httpError");
const contactService = require("../services/contactService");
const {
  optionalPositiveInteger,
  requireIdentifier,
  requireStringField,
} = require("../utils/validation");

const sendFriendRequest = asyncHandler(async (req, res) => {
  const { receiverIdentifier } = req.body;

  if (!receiverIdentifier) {
    throw new HttpError(400, "receiverIdentifier is required.");
  }

  const request = await contactService.sendFriendRequest({
    senderId: req.auth.sub,
    receiverIdentifier: requireIdentifier(receiverIdentifier, "receiverIdentifier"),
  });

  res.status(201).json({
    ok: true,
    message: "Friend request sent.",
    data: request,
  });
});

const listFriendRequests = asyncHandler(async (req, res) => {
  const requests = await contactService.listFriendRequests(req.auth.sub);

  res.status(200).json({
    ok: true,
    message: "Friend requests fetched successfully.",
    data: requests,
  });
});

const searchUsers = asyncHandler(async (req, res) => {
  const query = requireStringField(String(req.query.q || ""), "query", { min: 1, max: 64 });

  const users = await contactService.searchUsers({
    userId: req.auth.sub,
    query,
  });

  res.status(200).json({
    ok: true,
    message: "Search results fetched successfully.",
    data: users,
  });
});

const acceptFriendRequest = asyncHandler(async (req, res) => {
  await contactService.acceptFriendRequest({
    requestId: optionalPositiveInteger(req.params.requestId, "requestId"),
    userId: req.auth.sub,
  });

  res.status(200).json({
    ok: true,
    message: "Friend request accepted.",
  });
});

const declineFriendRequest = asyncHandler(async (req, res) => {
  await contactService.declineFriendRequest({
    requestId: optionalPositiveInteger(req.params.requestId, "requestId"),
    userId: req.auth.sub,
  });

  res.status(200).json({
    ok: true,
    message: "Friend request declined.",
  });
});

const cancelFriendRequest = asyncHandler(async (req, res) => {
  await contactService.cancelFriendRequest({
    requestId: optionalPositiveInteger(req.params.requestId, "requestId"),
    userId: req.auth.sub,
  });

  res.status(200).json({
    ok: true,
    message: "Friend request cancelled.",
  });
});

const listContacts = asyncHandler(async (req, res) => {
  const contacts = await contactService.listContacts(req.auth.sub);

  res.status(200).json({
    ok: true,
    message: "Contacts fetched successfully.",
    data: contacts,
  });
});

const listBlockedContacts = asyncHandler(async (req, res) => {
  const blocked = await contactService.listBlockedContacts(req.auth.sub);

  res.status(200).json({
    ok: true,
    message: "Blocked contacts fetched successfully.",
    data: blocked,
  });
});

const verifyContact = asyncHandler(async (req, res) => {
  await contactService.verifyContact({
    userId: req.auth.sub,
    contactUserId: optionalPositiveInteger(req.params.contactUserId, "contactUserId"),
  });

  res.status(200).json({
    ok: true,
    message: "Contact verification status updated.",
  });
});

const blockContact = asyncHandler(async (req, res) => {
  const { contactUserId } = req.body;

  if (!contactUserId) {
    throw new HttpError(400, "contactUserId is required.");
  }

  await contactService.blockContact({
    userId: req.auth.sub,
    contactUserId: optionalPositiveInteger(contactUserId, "contactUserId"),
  });

  res.status(200).json({
    ok: true,
    message: "Contact blocked.",
  });
});

const unblockContact = asyncHandler(async (req, res) => {
  await contactService.unblockContact({
    userId: req.auth.sub,
    contactUserId: optionalPositiveInteger(req.params.contactUserId, "contactUserId"),
  });

  res.status(200).json({
    ok: true,
    message: "Contact unblocked.",
  });
});

const removeContact = asyncHandler(async (req, res) => {
  await contactService.removeContact({
    userId: req.auth.sub,
    contactUserId: optionalPositiveInteger(req.params.contactUserId, "contactUserId"),
  });

  res.status(200).json({
    ok: true,
    message: "Contact removed.",
  });
});

module.exports = {
  sendFriendRequest,
  listFriendRequests,
  searchUsers,
  acceptFriendRequest,
  declineFriendRequest,
  cancelFriendRequest,
  listContacts,
  listBlockedContacts,
  verifyContact,
  blockContact,
  unblockContact,
  removeContact,
};
