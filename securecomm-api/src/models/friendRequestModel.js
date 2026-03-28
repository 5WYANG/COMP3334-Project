const { pool } = require("../config/db");

async function createFriendRequest({ senderId, receiverId }) {
  const [result] = await pool.query(
    `
      INSERT INTO friend_requests (sender_id, receiver_id, status, created_at, updated_at)
      VALUES (?, ?, 'pending', NOW(), NOW())
    `,
    [senderId, receiverId],
  );

  const [rows] = await pool.query(
    `
      SELECT id, sender_id, receiver_id, status, created_at, updated_at
      FROM friend_requests
      WHERE id = ?
      LIMIT 1
    `,
    [result.insertId],
  );

  return rows[0] || null;
}

async function findPendingByUsers({ senderId, receiverId }) {
  const [rows] = await pool.query(
    `
      SELECT id, sender_id, receiver_id, status
      FROM friend_requests
      WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'
      LIMIT 1
    `,
    [senderId, receiverId],
  );

  return rows[0] || null;
}

async function findIncomingPendingByUserId(userId) {
  const [rows] = await pool.query(
    `
      SELECT fr.id, fr.sender_id, fr.receiver_id, fr.status, fr.created_at, u.username AS sender_username, u.email AS sender_email
      FROM friend_requests fr
      JOIN users u ON u.id = fr.sender_id
      WHERE fr.receiver_id = ? AND fr.status = 'pending'
      ORDER BY fr.created_at DESC
    `,
    [userId],
  );

  return rows;
}

async function findOutgoingPendingByUserId(userId) {
  const [rows] = await pool.query(
    `
      SELECT fr.id, fr.sender_id, fr.receiver_id, fr.status, fr.created_at, u.username AS receiver_username, u.email AS receiver_email
      FROM friend_requests fr
      JOIN users u ON u.id = fr.receiver_id
      WHERE fr.sender_id = ? AND fr.status = 'pending'
      ORDER BY fr.created_at DESC
    `,
    [userId],
  );

  return rows;
}

async function findById(requestId) {
  const [rows] = await pool.query(
    `
      SELECT id, sender_id, receiver_id, status, created_at, updated_at
      FROM friend_requests
      WHERE id = ?
      LIMIT 1
    `,
    [requestId],
  );

  return rows[0] || null;
}

async function updateStatus({ requestId, status }) {
  await pool.query(
    `
      UPDATE friend_requests
      SET status = ?, updated_at = NOW()
      WHERE id = ?
    `,
    [status, requestId],
  );
}

module.exports = {
  createFriendRequest,
  findPendingByUsers,
  findIncomingPendingByUserId,
  findOutgoingPendingByUserId,
  findById,
  updateStatus,
};
