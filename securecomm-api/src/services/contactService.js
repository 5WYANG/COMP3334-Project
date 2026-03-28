const HttpError = require("../utils/httpError");
const userModel = require("../models/userModel");
const friendRequestModel = require("../models/friendRequestModel");
const contactModel = require("../models/contactModel");

async function sendFriendRequest({ senderId, receiverIdentifier }) {
  const receiver = await userModel.findByIdentifier(receiverIdentifier);
  if (!receiver) {
    throw new HttpError(404, "Target user not found.");
  }

  if (receiver.id === senderId) {
    throw new HttpError(400, "You cannot send a friend request to yourself.");
  }

  const existingContact = await contactModel.findContactPair({
    userId: senderId,
    contactUserId: receiver.id,
  });
  if (existingContact) {
    throw new HttpError(409, "This user is already in your contacts.");
  }

  const existingPending = await friendRequestModel.findPendingByUsers({
    senderId,
    receiverId: receiver.id,
  });
  if (existingPending) {
    throw new HttpError(409, "A pending friend request already exists.");
  }

  return friendRequestModel.createFriendRequest({
    senderId,
    receiverId: receiver.id,
  });
}

async function listFriendRequests(userId) {
  const [incoming, outgoing] = await Promise.all([
    friendRequestModel.findIncomingPendingByUserId(userId),
    friendRequestModel.findOutgoingPendingByUserId(userId),
  ]);

  return { incoming, outgoing };
}

async function acceptFriendRequest({ requestId, userId }) {
  const request = await friendRequestModel.findById(requestId);
  if (!request || request.receiver_id !== userId || request.status !== "pending") {
    throw new HttpError(404, "Pending incoming friend request not found.");
  }

  const existingForward = await contactModel.findContactPair({
    userId: request.sender_id,
    contactUserId: request.receiver_id,
  });
  const existingReverse = await contactModel.findContactPair({
    userId: request.receiver_id,
    contactUserId: request.sender_id,
  });

  if (!existingForward) {
    await contactModel.createContact({
      userId: request.sender_id,
      contactUserId: request.receiver_id,
    });
  }

  if (!existingReverse) {
    await contactModel.createContact({
      userId: request.receiver_id,
      contactUserId: request.sender_id,
    });
  }

  await friendRequestModel.updateStatus({
    requestId,
    status: "accepted",
  });
}

async function declineFriendRequest({ requestId, userId }) {
  const request = await friendRequestModel.findById(requestId);
  if (!request || request.receiver_id !== userId || request.status !== "pending") {
    throw new HttpError(404, "Pending incoming friend request not found.");
  }

  await friendRequestModel.updateStatus({
    requestId,
    status: "declined",
  });
}

async function cancelFriendRequest({ requestId, userId }) {
  const request = await friendRequestModel.findById(requestId);
  if (!request || request.sender_id !== userId || request.status !== "pending") {
    throw new HttpError(404, "Pending outgoing friend request not found.");
  }

  await friendRequestModel.updateStatus({
    requestId,
    status: "cancelled",
  });
}

async function listContacts(userId) {
  return contactModel.findContactsByUserId(userId);
}

async function listBlockedContacts(userId) {
  return contactModel.findBlockedContactsByUserId(userId);
}

async function searchUsers({ userId, query }) {
  return userModel.searchUsers({ userId, query });
}

async function verifyContact({ userId, contactUserId }) {
  const existing = await contactModel.findContactPair({ userId, contactUserId });
  if (!existing) {
    throw new HttpError(404, "Contact not found.");
  }

  await contactModel.updateVerified({
    userId,
    contactUserId,
    verified: !existing.verified,
  });
}

async function blockContact({ userId, contactUserId }) {
  const existing = await contactModel.findContactPair({ userId, contactUserId });
  if (!existing) {
    throw new HttpError(404, "Contact not found.");
  }

  await contactModel.updateBlocked({
    userId,
    contactUserId,
    blocked: true,
  });
}

async function unblockContact({ userId, contactUserId }) {
  const existing = await contactModel.findContactPair({ userId, contactUserId });
  if (!existing) {
    throw new HttpError(404, "Blocked contact not found.");
  }

  await contactModel.updateBlocked({
    userId,
    contactUserId,
    blocked: false,
  });
}

async function removeContact({ userId, contactUserId }) {
  const existing = await contactModel.findContactPair({ userId, contactUserId });
  if (!existing) {
    throw new HttpError(404, "Contact not found.");
  }

  await Promise.all([
    contactModel.deleteContactPair({ userId, contactUserId }),
    contactModel.deleteContactPair({ userId: contactUserId, contactUserId: userId }),
  ]);
}

module.exports = {
  sendFriendRequest,
  listFriendRequests,
  acceptFriendRequest,
  declineFriendRequest,
  cancelFriendRequest,
  listContacts,
  listBlockedContacts,
  searchUsers,
  verifyContact,
  blockContact,
  unblockContact,
  removeContact,
};
