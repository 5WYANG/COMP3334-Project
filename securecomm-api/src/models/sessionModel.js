const { pool } = require("../config/db");

async function createSession({ userId, tokenHash, expiresAt }) {
  const [result] = await pool.query(
    `
      INSERT INTO user_sessions (user_id, token_hash, expires_at, created_at)
      VALUES (?, ?, ?, NOW())
    `,
    [userId, tokenHash, expiresAt],
  );

  return {
    id: result.insertId,
    userId,
    expiresAt,
  };
}

async function revokeSessionByTokenHash(tokenHash) {
  await pool.query(
    `
      UPDATE user_sessions
      SET revoked_at = NOW()
      WHERE token_hash = ? AND revoked_at IS NULL
    `,
    [tokenHash],
  );
}

async function findActiveSessionByTokenHash(tokenHash) {
  const [rows] = await pool.query(
    `
      SELECT id, user_id, token_hash, expires_at, revoked_at
      FROM user_sessions
      WHERE token_hash = ?
        AND revoked_at IS NULL
        AND expires_at > NOW()
      LIMIT 1
    `,
    [tokenHash],
  );

  return rows[0] || null;
}

async function hasActiveSessionByUserId(userId) {
  const [rows] = await pool.query(
    `
      SELECT id
      FROM user_sessions
      WHERE user_id = ?
        AND revoked_at IS NULL
        AND expires_at > NOW()
      LIMIT 1
    `,
    [userId],
  );

  return Boolean(rows[0]);
}

module.exports = {
  createSession,
  findActiveSessionByTokenHash,
  revokeSessionByTokenHash,
  hasActiveSessionByUserId,
};
