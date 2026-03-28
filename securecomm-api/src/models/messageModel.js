const { pool } = require("../config/db");

async function nextMessageCounter(conversationId) {
  const [rows] = await pool.query(
    `
      SELECT COALESCE(MAX(message_counter), 0) AS current_counter
      FROM messages
      WHERE conversation_id = ?
    `,
    [conversationId],
  );

  return Number(rows[0]?.current_counter || 0) + 1;
}

async function createMessage({
  conversationId,
  senderId,
  receiverId,
  clientMessageId,
  ciphertext,
  nonce,
  aadMetadata,
  ttlSeconds,
  expiresAt,
  deliveryStatus,
}) {
  const messageCounter = await nextMessageCounter(conversationId);
  const [result] = await pool.query(
    `
      INSERT INTO messages (
        conversation_id,
        sender_id,
        receiver_id,
        ciphertext,
        nonce,
        client_message_id,
        aad_metadata,
        message_counter,
        delivery_status,
        ttl_seconds,
        expires_at,
        sent_at,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `,
    [
      conversationId,
      senderId,
      receiverId,
      ciphertext,
      nonce,
      clientMessageId,
      aadMetadata ? JSON.stringify(aadMetadata) : null,
      messageCounter,
      deliveryStatus,
      ttlSeconds,
      expiresAt,
    ],
  );

  const [rows] = await pool.query(
    `
      SELECT id, conversation_id, sender_id, receiver_id, ciphertext, nonce, client_message_id, aad_metadata,
             message_counter, delivery_status, ttl_seconds, expires_at, sent_at, delivered_at, read_at, created_at
      FROM messages
      WHERE id = ?
      LIMIT 1
    `,
    [result.insertId],
  );

  return rows[0] || null;
}

async function findByConversation(conversationId, options = {}) {
  const { beforeMessageId = null, limit = 20 } = options;
  const normalizedLimit = Math.max(1, Math.min(Number(limit) || 20, 100));
  const queryParams = [conversationId];
  const beforeClause = beforeMessageId ? "AND id < ?" : "";
  if (beforeMessageId) {
    queryParams.push(beforeMessageId);
  }
  queryParams.push(normalizedLimit + 1);

  const [rows] = await pool.query(
    `
      SELECT id, conversation_id, sender_id, receiver_id, ciphertext, nonce, client_message_id, aad_metadata,
             message_counter, delivery_status, ttl_seconds, expires_at, sent_at, delivered_at, read_at, created_at
      FROM messages
      WHERE conversation_id = ?
        AND (expires_at IS NULL OR expires_at > NOW())
        ${beforeClause}
      ORDER BY id DESC
      LIMIT ?
    `,
    queryParams,
  );

  const hasMore = rows.length > normalizedLimit;
  const items = rows.slice(0, normalizedLimit).reverse();

  return {
    items,
    hasMore,
    nextCursor: items.length > 0 ? items[0].id : null,
  };
}

async function findById(messageId) {
  const [rows] = await pool.query(
    `
      SELECT id, conversation_id, sender_id, receiver_id, ciphertext, nonce, client_message_id, aad_metadata,
             message_counter, delivery_status, ttl_seconds, expires_at, sent_at, delivered_at, read_at, created_at
      FROM messages
      WHERE id = ?
      LIMIT 1
    `,
    [messageId],
  );

  return rows[0] || null;
}

async function findByClientMessageId({ conversationId, senderId, clientMessageId }) {
  const [rows] = await pool.query(
    `
      SELECT id, conversation_id, sender_id, receiver_id, ciphertext, nonce, client_message_id, aad_metadata,
             message_counter, delivery_status, ttl_seconds, expires_at, sent_at, delivered_at, read_at, created_at
      FROM messages
      WHERE conversation_id = ?
        AND sender_id = ?
        AND client_message_id = ?
      LIMIT 1
    `,
    [conversationId, senderId, clientMessageId],
  );

  return rows[0] || null;
}

async function findQueuedByReceiver(receiverId) {
  const [rows] = await pool.query(
    `
      SELECT id, conversation_id, sender_id, receiver_id, ciphertext, nonce, client_message_id, aad_metadata,
             message_counter, delivery_status, ttl_seconds, expires_at, sent_at, delivered_at, read_at, created_at
      FROM messages
      WHERE receiver_id = ?
        AND delivery_status = 'queued'
        AND (expires_at IS NULL OR expires_at > NOW())
      ORDER BY created_at ASC
    `,
    [receiverId],
  );

  return rows;
}

async function updateDeliveryStatus({ messageId, deliveryStatus }) {
  await pool.query(
    `
      UPDATE messages
      SET delivery_status = ?,
          delivered_at = CASE WHEN ? = 'delivered' THEN NOW() ELSE delivered_at END
      WHERE id = ?
    `,
    [deliveryStatus, deliveryStatus, messageId],
  );
}

async function markConversationRead({ conversationId, readerId }) {
  await pool.query(
    `
      UPDATE messages
      SET read_at = NOW()
      WHERE conversation_id = ?
        AND receiver_id = ?
        AND read_at IS NULL
        AND (expires_at IS NULL OR expires_at > NOW())
    `,
    [conversationId, readerId],
  );
}

async function markMessagesSent(messageIds) {
  if (messageIds.length === 0) {
    return;
  }

  const placeholders = messageIds.map(() => "?").join(", ");
  await pool.query(
    `
      UPDATE messages
      SET delivery_status = 'sent'
      WHERE id IN (${placeholders})
    `,
    messageIds,
  );
}

async function deleteExpiredMessages(retention = {}) {
  const {
    deliveredRetentionHours = 168,
    queuedRetentionHours = 168,
    sentRetentionHours = 168,
  } = retention;
  const deliveredCutoff = new Date(Date.now() - deliveredRetentionHours * 60 * 60 * 1000);
  const queuedCutoff = new Date(Date.now() - queuedRetentionHours * 60 * 60 * 1000);
  const sentCutoff = new Date(Date.now() - sentRetentionHours * 60 * 60 * 1000);
  const [result] = await pool.query(
    `
      DELETE FROM messages
      WHERE (
        expires_at IS NOT NULL
        AND expires_at <= NOW()
      ) OR (
        delivery_status = 'delivered'
        AND delivered_at IS NOT NULL
        AND delivered_at <= ?
      ) OR (
        delivery_status = 'queued'
        AND created_at <= ?
      ) OR (
        delivery_status = 'sent'
        AND created_at <= ?
      )
    `,
    [deliveredCutoff, queuedCutoff, sentCutoff],
  );

  return Number(result.affectedRows || 0);
}

module.exports = {
  createMessage,
  findByConversation,
  findById,
  findByClientMessageId,
  findQueuedByReceiver,
  markConversationRead,
  updateDeliveryStatus,
  markMessagesSent,
  deleteExpiredMessages,
};
