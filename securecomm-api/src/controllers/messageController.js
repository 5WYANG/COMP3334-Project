const asyncHandler = require("../utils/asyncHandler");
const HttpError = require("../utils/httpError");
const messageService = require("../services/messageService");
const {
  ensureJsonSize,
  optionalPositiveInteger,
  requireIdentifier,
  requireStringField,
} = require("../utils/validation");

const registerIdentityKey = asyncHandler(async (req, res) => {
  const publicKey = requireStringField(req.body.publicKey, "publicKey", {
    min: 32,
    max: 8192,
    trim: false,
  });

  const key = await messageService.registerIdentityKey({
    userId: req.auth.sub,
    publicKey,
  });

  res.status(201).json({
    ok: true,
    message: "Identity key registered.",
    data: key,
  });
});

const getIdentityKey = asyncHandler(async (req, res) => {
  const key = await messageService.getIdentityKey(optionalPositiveInteger(req.params.userId, "userId"));

  res.status(200).json({
    ok: true,
    message: "Identity key fetched successfully.",
    data: key,
  });
});

const listConversations = asyncHandler(async (req, res) => {
  const conversations = await messageService.listConversations(req.auth.sub);

  res.status(200).json({
    ok: true,
    message: "Conversations fetched successfully.",
    data: conversations,
  });
});

const createOrGetConversation = asyncHandler(async (req, res) => {
  const otherUserId = optionalPositiveInteger(req.body.otherUserId, "otherUserId");

  if (!otherUserId) {
    throw new HttpError(400, "otherUserId is required.");
  }

  const conversation = await messageService.createOrGetConversation({
    userId: req.auth.sub,
    otherUserId,
  });

  res.status(200).json({
    ok: true,
    message: "Conversation ready.",
    data: conversation,
  });
});

const sendMessage = asyncHandler(async (req, res) => {
  const receiverIdentifier = requireIdentifier(req.body.receiverIdentifier, "receiverIdentifier");
  const clientMessageId = req.body.clientMessageId
    ? requireStringField(req.body.clientMessageId, "clientMessageId", { min: 8, max: 255 })
    : undefined;
  const ciphertext = requireStringField(req.body.ciphertext, "ciphertext", {
    min: 16,
    max: 65535,
    trim: false,
  });
  const nonce = requireStringField(req.body.nonce, "nonce", {
    min: 8,
    max: 512,
    trim: false,
  });
  const aadMetadata = ensureJsonSize(req.body.aadMetadata ?? {}, "aadMetadata", 8192);
  const ttlSeconds = optionalPositiveInteger(req.body.ttlSeconds, "ttlSeconds", { min: 1, max: 604800 });

  const message = await messageService.sendMessage({
    userId: req.auth.sub,
    receiverIdentifier,
    clientMessageId,
    ciphertext,
    nonce,
    aadMetadata,
    ttlSeconds,
  });

  res.status(201).json({
    ok: true,
    message: "Message stored for delivery.",
    data: message,
  });
});

const listMessages = asyncHandler(async (req, res) => {
  const messages = await messageService.listMessages({
    userId: req.auth.sub,
    conversationId: optionalPositiveInteger(req.params.conversationId, "conversationId"),
    beforeMessageId: optionalPositiveInteger(req.query.beforeMessageId, "beforeMessageId"),
    limit: optionalPositiveInteger(req.query.limit, "limit", { min: 1, max: 100 }),
  });

  res.status(200).json({
    ok: true,
    message: "Messages fetched successfully.",
    data: messages,
  });
});

const markDelivered = asyncHandler(async (req, res) => {
  const result = await messageService.markDelivered({
    userId: req.auth.sub,
    messageId: optionalPositiveInteger(req.params.messageId, "messageId"),
  });

  res.status(200).json({
    ok: true,
    message: "Message marked as delivered.",
    data: result,
  });
});

module.exports = {
  registerIdentityKey,
  getIdentityKey,
  listConversations,
  createOrGetConversation,
  sendMessage,
  listMessages,
  markDelivered,
};
