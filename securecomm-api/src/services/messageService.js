const crypto = require("crypto");
const env = require("../config/env");
const HttpError = require("../utils/httpError");
const contactModel = require("../models/contactModel");
const conversationModel = require("../models/conversationModel");
const messageModel = require("../models/messageModel");
const identityKeyModel = require("../models/identityKeyModel");
const sessionModel = require("../models/sessionModel");
const userModel = require("../models/userModel");
const { emitToUser, isUserOnline, setQueuedMessageRelayHandler } = require("../realtime/socketServer");

function computeFingerprint(publicKey) {
  return crypto.createHash("sha256").update(publicKey).digest("hex");
}

function resolveClientMessageId({ clientMessageId, ciphertext, nonce, aadMetadata, receiverId }) {
  if (clientMessageId) {
    return String(clientMessageId);
  }

  // Fallback keeps older clients working while still de-duping exact retries.
  return crypto
    .createHash("sha256")
    .update(JSON.stringify({ ciphertext, nonce, aadMetadata, receiverId }))
    .digest("hex");
}

async function registerIdentityKey({ userId, publicKey }) {
  if (!publicKey) {
    throw new HttpError(400, "publicKey is required.");
  }

  const fingerprint = computeFingerprint(publicKey);
  const existingKey = await identityKeyModel.findCurrentKeyByUserId(userId);

  if (existingKey && existingKey.fingerprint === fingerprint) {
    return existingKey;
  }

  await identityKeyModel.clearCurrentKeys(userId);
  if (existingKey && existingKey.fingerprint !== fingerprint) {
    await contactModel.markKeyChangedForTarget(userId);
    const watchers = await contactModel.findWatchersByContactTarget(userId);
    watchers.forEach((watcher) => {
      emitToUser(watcher.user_id, "contact:key-changed", {
        contactUserId: userId,
        fingerprint,
      });
    });
  }

  const createdKey = await identityKeyModel.createIdentityKey({
    userId,
    publicKey,
    fingerprint,
    isCurrent: true,
  });

  emitToUser(userId, "identity-key:registered", {
    userId,
    fingerprint,
  });

  return createdKey;
}

async function getIdentityKey(userId) {
  const key = await identityKeyModel.findCurrentKeyByUserId(userId);
  if (!key) {
    throw new HttpError(404, "Current identity key not found.");
  }

  return key;
}

async function listConversations(userId) {
  return conversationModel.findByParticipant(userId);
}

async function createOrGetConversation({ userId, otherUserId }) {
  const contact = await contactModel.findContactPair({ userId, contactUserId: otherUserId });
  if (!contact) {
    throw new HttpError(403, "Direct messaging is only available for accepted contacts.");
  }

  const existingConversation = await conversationModel.findByUsers(userId, otherUserId);
  if (existingConversation) {
    return existingConversation;
  }

  return conversationModel.createConversation(userId, otherUserId);
}

async function sendMessage({
  userId,
  receiverIdentifier,
  clientMessageId,
  ciphertext,
  nonce,
  aadMetadata,
  ttlSeconds,
}) {
  const receiver = await userModel.findByIdentifier(receiverIdentifier);
  if (!receiver) {
    throw new HttpError(404, "Receiver not found.");
  }

  const contact = await contactModel.findContactPair({
    userId,
    contactUserId: receiver.id,
  });
  if (!contact) {
    throw new HttpError(403, "You can only send messages to accepted contacts.");
  }

  if (contact.blocked) {
    throw new HttpError(403, "This contact is currently blocked.");
  }

  const conversation = await createOrGetConversation({
    userId,
    otherUserId: receiver.id,
  });
  const resolvedClientMessageId = resolveClientMessageId({
    clientMessageId,
    ciphertext,
    nonce,
    aadMetadata,
    receiverId: receiver.id,
  });

  const existingMessage = await messageModel.findByClientMessageId({
    conversationId: conversation.id,
    senderId: userId,
    clientMessageId: resolvedClientMessageId,
  });
  if (existingMessage) {
    return existingMessage;
  }

  const receiverOnline =
    isUserOnline(receiver.id) || (await sessionModel.hasActiveSessionByUserId(receiver.id));
  const deliveryStatus = receiverOnline ? "sent" : "queued";
  const expiresAt =
    ttlSeconds && Number(ttlSeconds) > 0
      ? new Date(Date.now() + Number(ttlSeconds) * 1000)
      : null;

  let message;
  try {
    message = await messageModel.createMessage({
      conversationId: conversation.id,
      senderId: userId,
      receiverId: receiver.id,
      clientMessageId: resolvedClientMessageId,
      ciphertext,
      nonce,
      aadMetadata,
      ttlSeconds: ttlSeconds ? Number(ttlSeconds) : null,
      expiresAt,
      deliveryStatus,
    });
  } catch (error) {
    if (error && error.code === "ER_DUP_ENTRY") {
      const duplicate = await messageModel.findByClientMessageId({
        conversationId: conversation.id,
        senderId: userId,
        clientMessageId: resolvedClientMessageId,
      });

      if (duplicate) {
        return duplicate;
      }
    }

    throw error;
  }

  await conversationModel.touchConversation(conversation.id);

  emitToUser(receiver.id, "message:created", {
    id: message.id,
    conversationId: conversation.id,
    senderId: userId,
    receiverId: receiver.id,
    ciphertext,
    nonce,
    aadMetadata,
    deliveryStatus,
    ttlSeconds: ttlSeconds ? Number(ttlSeconds) : null,
    sentAt: message.sent_at,
  });

  emitToUser(userId, "message:queued-status", {
    id: message.id,
    conversationId: conversation.id,
    deliveryStatus,
  });

  return message;
}

async function listMessages({ userId, conversationId, beforeMessageId, limit }) {
  const conversations = await conversationModel.findByParticipant(userId);
  if (!conversations.some((conversation) => Number(conversation.id) === Number(conversationId))) {
    throw new HttpError(404, "Conversation not found.");
  }

  await messageModel.markConversationRead({ conversationId, readerId: userId });
  return messageModel.findByConversation(conversationId, {
    beforeMessageId,
    limit,
  });
}

async function markDelivered({ userId, messageId }) {
  const message = await messageModel.findById(messageId);
  if (!message) {
    throw new HttpError(404, "Message not found.");
  }

  if (Number(message.receiver_id) !== Number(userId)) {
    throw new HttpError(403, "Only the intended recipient can mark a message as delivered.");
  }

  await messageModel.updateDeliveryStatus({
    messageId,
    deliveryStatus: "delivered",
  });

  emitToUser(message.sender_id, "message:delivered", {
    messageId,
    conversationId: message.conversation_id,
    deliveredBy: userId,
  });

  return {
    messageId,
    deliveredBy: userId,
  };
}

async function cleanupExpiredMessages() {
  return messageModel.deleteExpiredMessages({
    deliveredRetentionHours: env.deliveredMessageRetentionHours,
    queuedRetentionHours: env.queuedMessageRetentionHours,
    sentRetentionHours: env.sentMessageRetentionHours,
  });
}

async function relayQueuedMessagesToUser(userId) {
  const queuedMessages = await messageModel.findQueuedByReceiver(userId);
  if (queuedMessages.length === 0) {
    return 0;
  }

  await messageModel.markMessagesSent(queuedMessages.map((message) => message.id));

  queuedMessages.forEach((message) => {
    emitToUser(message.receiver_id, "message:created", {
      id: message.id,
      conversationId: message.conversation_id,
      senderId: message.sender_id,
      receiverId: message.receiver_id,
      ciphertext: message.ciphertext,
      nonce: message.nonce,
      aadMetadata: message.aad_metadata,
      deliveryStatus: "sent",
      ttlSeconds: message.ttl_seconds,
      sentAt: message.sent_at,
    });

    emitToUser(message.sender_id, "message:queued-status", {
      id: message.id,
      conversationId: message.conversation_id,
      deliveryStatus: "sent",
    });
  });

  return queuedMessages.length;
}

setQueuedMessageRelayHandler((userId) => relayQueuedMessagesToUser(userId));

module.exports = {
  registerIdentityKey,
  getIdentityKey,
  listConversations,
  createOrGetConversation,
  sendMessage,
  listMessages,
  markDelivered,
  cleanupExpiredMessages,
  relayQueuedMessagesToUser,
};
