const dotenv = require("dotenv");

dotenv.config();

function requireEnv(name, fallback = "") {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

module.exports = {
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
  messageCleanupIntervalMs: Number(process.env.MESSAGE_CLEANUP_INTERVAL_MS || 60000),
  requestBodyLimit: process.env.REQUEST_BODY_LIMIT || "64kb",
  deliveredMessageRetentionHours: Number(process.env.DELIVERED_MESSAGE_RETENTION_HOURS || 168),
  queuedMessageRetentionHours: Number(process.env.QUEUED_MESSAGE_RETENTION_HOURS || 168),
  sentMessageRetentionHours: Number(process.env.SENT_MESSAGE_RETENTION_HOURS || 168),
  tlsEnabled: String(process.env.TLS_ENABLED || "false").toLowerCase() === "true",
  tlsKeyPath: process.env.TLS_KEY_PATH || "",
  tlsCertPath: process.env.TLS_CERT_PATH || "",
  tlsCaPath: process.env.TLS_CA_PATH || "",
  jwtSecret: requireEnv("JWT_SECRET", "dev-secret-change-me"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    name: requireEnv("DB_NAME", "securecomm"),
    user: requireEnv("DB_USER", "root"),
    password: process.env.DB_PASSWORD || "",
  },
};
