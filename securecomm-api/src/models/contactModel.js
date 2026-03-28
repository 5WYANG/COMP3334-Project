const { pool } = require("../config/db");

async function findContactPair({ userId, contactUserId }) {
  const [rows] = await pool.query(
    `
      SELECT id, user_id, contact_user_id, verified, key_changed, blocked, created_at, updated_at
      FROM contacts
      WHERE user_id = ? AND contact_user_id = ?
      LIMIT 1
    `,
    [userId, contactUserId],
  );

  return rows[0] || null;
}

async function createContact({ userId, contactUserId }) {
  const [result] = await pool.query(
    `
      INSERT INTO contacts (user_id, contact_user_id, verified, key_changed, blocked, created_at, updated_at)
      VALUES (?, ?, FALSE, FALSE, FALSE, NOW(), NOW())
    `,
    [userId, contactUserId],
  );

  return result.insertId;
}

async function findContactsByUserId(userId) {
  const [rows] = await pool.query(
    `
      SELECT c.id, c.user_id, c.contact_user_id, c.verified, c.blocked, c.created_at, c.updated_at,
             c.key_changed,
             u.username AS contact_username, u.email AS contact_email
      FROM contacts c
      JOIN users u ON u.id = c.contact_user_id
      WHERE c.user_id = ?
        AND c.blocked = FALSE
      ORDER BY u.username ASC
    `,
    [userId],
  );

  return rows;
}

async function findBlockedContactsByUserId(userId) {
  const [rows] = await pool.query(
    `
      SELECT c.id, c.user_id, c.contact_user_id, c.verified, c.blocked, c.created_at, c.updated_at,
             c.key_changed,
             u.username AS contact_username, u.email AS contact_email
      FROM contacts c
      JOIN users u ON u.id = c.contact_user_id
      WHERE c.user_id = ?
        AND c.blocked = TRUE
      ORDER BY u.username ASC
    `,
    [userId],
  );

  return rows;
}

async function findWatchersByContactTarget(contactUserId) {
  const [rows] = await pool.query(
    `
      SELECT user_id, contact_user_id, verified, key_changed, blocked
      FROM contacts
      WHERE contact_user_id = ?
    `,
    [contactUserId],
  );

  return rows;
}

async function updateVerified({ userId, contactUserId, verified }) {
  await pool.query(
    `
      UPDATE contacts
      SET verified = ?, key_changed = FALSE, updated_at = NOW()
      WHERE user_id = ? AND contact_user_id = ?
    `,
    [verified, userId, contactUserId],
  );
}

async function updateBlocked({ userId, contactUserId, blocked }) {
  await pool.query(
    `
      UPDATE contacts
      SET blocked = ?, updated_at = NOW()
      WHERE user_id = ? AND contact_user_id = ?
    `,
    [blocked, userId, contactUserId],
  );
}

async function markKeyChangedForTarget(contactUserId) {
  await pool.query(
    `
      UPDATE contacts
      SET verified = FALSE,
          key_changed = TRUE,
          updated_at = NOW()
      WHERE contact_user_id = ?
    `,
    [contactUserId],
  );
}

async function deleteContactPair({ userId, contactUserId }) {
  await pool.query(
    `
      DELETE FROM contacts
      WHERE user_id = ? AND contact_user_id = ?
    `,
    [userId, contactUserId],
  );
}

module.exports = {
  findContactPair,
  createContact,
  findContactsByUserId,
  findBlockedContactsByUserId,
  findWatchersByContactTarget,
  updateVerified,
  updateBlocked,
  markKeyChangedForTarget,
  deleteContactPair,
};
