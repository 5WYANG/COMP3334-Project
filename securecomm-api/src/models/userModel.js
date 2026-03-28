const { pool } = require("../config/db");

async function findByIdentifier(identifier) {
  const [rows] = await pool.query(
    `
      SELECT id, username, email, password_hash, totp_secret, totp_enabled, created_at, updated_at
      FROM users
      WHERE username = ? OR email = ?
      LIMIT 1
    `,
    [identifier, identifier],
  );

  return rows[0] || null;
}

async function findById(userId) {
  const [rows] = await pool.query(
    `
      SELECT id, username, email, password_hash, totp_secret, totp_enabled, created_at, updated_at
      FROM users
      WHERE id = ?
      LIMIT 1
    `,
    [userId],
  );

  return rows[0] || null;
}

async function createUser({ username, email, passwordHash, totpSecret, totpEnabled }) {
  const [result] = await pool.query(
    `
      INSERT INTO users (username, email, password_hash, totp_secret, totp_enabled, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, NOW(), NOW())
    `,
    [username, email, passwordHash, totpSecret, totpEnabled],
  );

  const [rows] = await pool.query(
    `
      SELECT id, username, email, totp_enabled, created_at, updated_at
      FROM users
      WHERE id = ?
      LIMIT 1
    `,
    [result.insertId],
  );

  return rows[0] || null;
}

async function searchUsers({ userId, query }) {
  const keyword = `%${query}%`;
  const [rows] = await pool.query(
    `
      SELECT id, username, email, created_at
      FROM users
      WHERE id != ?
        AND (username LIKE ? OR email LIKE ?)
      ORDER BY username ASC
      LIMIT 20
    `,
    [userId, keyword, keyword],
  );

  return rows;
}

module.exports = {
  findById,
  findByIdentifier,
  createUser,
  searchUsers,
};
