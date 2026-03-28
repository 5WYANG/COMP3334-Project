const { pool } = require("../config/db");

function normalizePair(userId, otherUserId) {
  return userId < otherUserId ? [userId, otherUserId] : [otherUserId, userId];
}

async function findByUsers(userId, otherUserId) {
  const [userAId, userBId] = normalizePair(userId, otherUserId);
  const [rows] = await pool.query(
    `
      SELECT id, user_a_id, user_b_id, created_at, updated_at
      FROM conversations
      WHERE user_a_id = ? AND user_b_id = ?
      LIMIT 1
    `,
    [userAId, userBId],
  );

  return rows[0] || null;
}

async function createConversation(userId, otherUserId) {
  const [userAId, userBId] = normalizePair(userId, otherUserId);
  const [result] = await pool.query(
    `
      INSERT INTO conversations (user_a_id, user_b_id, created_at, updated_at)
      VALUES (?, ?, NOW(), NOW())
    `,
    [userAId, userBId],
  );

  const [rows] = await pool.query(
    `
      SELECT id, user_a_id, user_b_id, created_at, updated_at
      FROM conversations
      WHERE id = ?
      LIMIT 1
    `,
    [result.insertId],
  );

  return rows[0] || null;
}

async function findByParticipant(userId) {
  const [rows] = await pool.query(
    `
      SELECT c.id, c.user_a_id, c.user_b_id, c.created_at, c.updated_at,
             ua.username AS user_a_username, ub.username AS user_b_username,
             (
               SELECT COUNT(*)
               FROM messages m_unread
               WHERE m_unread.conversation_id = c.id
                 AND m_unread.receiver_id = ?
                 AND m_unread.read_at IS NULL
                 AND (m_unread.expires_at IS NULL OR m_unread.expires_at > NOW())
             ) AS unread_count,
             (
               SELECT MAX(m_last.created_at)
               FROM messages m_last
               WHERE m_last.conversation_id = c.id
             ) AS last_message_at
      FROM conversations c
      JOIN users ua ON ua.id = c.user_a_id
      JOIN users ub ON ub.id = c.user_b_id
      WHERE c.user_a_id = ? OR c.user_b_id = ?
      ORDER BY COALESCE(last_message_at, c.updated_at) DESC
    `,
    [userId, userId, userId],
  );

  return rows;
}

async function touchConversation(conversationId) {
  await pool.query(
    `
      UPDATE conversations
      SET updated_at = NOW()
      WHERE id = ?
    `,
    [conversationId],
  );
}

module.exports = {
  findByUsers,
  createConversation,
  findByParticipant,
  touchConversation,
};
