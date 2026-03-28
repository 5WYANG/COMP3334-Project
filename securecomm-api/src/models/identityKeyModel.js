const { pool } = require("../config/db");

async function clearCurrentKeys(userId) {
  await pool.query(
    `
      UPDATE identity_keys
      SET is_current = FALSE
      WHERE user_id = ?
    `,
    [userId],
  );
}

async function createIdentityKey({ userId, publicKey, fingerprint, isCurrent = true }) {
  const [result] = await pool.query(
    `
      INSERT INTO identity_keys (user_id, public_key, fingerprint, is_current, created_at)
      VALUES (?, ?, ?, ?, NOW())
    `,
    [userId, publicKey, fingerprint, isCurrent],
  );

  const [rows] = await pool.query(
    `
      SELECT id, user_id, public_key, fingerprint, is_current, created_at
      FROM identity_keys
      WHERE id = ?
      LIMIT 1
    `,
    [result.insertId],
  );

  return rows[0] || null;
}

async function findCurrentKeyByUserId(userId) {
  const [rows] = await pool.query(
    `
      SELECT id, user_id, public_key, fingerprint, is_current, created_at
      FROM identity_keys
      WHERE user_id = ? AND is_current = TRUE
      ORDER BY created_at DESC
      LIMIT 1
    `,
    [userId],
  );

  return rows[0] || null;
}

async function findLatestKeyByUserId(userId) {
  const [rows] = await pool.query(
    `
      SELECT id, user_id, public_key, fingerprint, is_current, created_at
      FROM identity_keys
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 1
    `,
    [userId],
  );

  return rows[0] || null;
}

module.exports = {
  clearCurrentKeys,
  createIdentityKey,
  findCurrentKeyByUserId,
  findLatestKeyByUserId,
};
