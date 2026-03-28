const fs = require("fs");
const http = require("http");
const https = require("https");
const app = require("./app");
const env = require("./config/env");
const { checkDatabaseConnection } = require("./config/db");
const { setupRealtime } = require("./realtime/socketServer");
const { startMessageCleanupJob } = require("./services/messageCleanupService");

async function startServer() {
  try {
    await checkDatabaseConnection();
    const tlsEnabled = env.tlsEnabled && env.tlsKeyPath && env.tlsCertPath;
    const server = tlsEnabled
      ? https.createServer(
          {
            key: fs.readFileSync(env.tlsKeyPath),
            cert: fs.readFileSync(env.tlsCertPath),
            ...(env.tlsCaPath ? { ca: fs.readFileSync(env.tlsCaPath) } : {}),
          },
          app,
        )
      : http.createServer(app);
    setupRealtime(server);
    startMessageCleanupJob();
    server.listen(env.port, () => {
      const protocol = tlsEnabled ? "https" : "http";
      const wsProtocol = tlsEnabled ? "wss" : "ws";
      console.log(`SecureComm API listening on ${protocol}://localhost:${env.port}`);
      console.log(`SecureComm realtime listening on ${wsProtocol}://localhost:${env.port}/ws`);
    });
  } catch (error) {
    console.error("Failed to start SecureComm API:", error.message);
    process.exit(1);
  }
}

startServer();
