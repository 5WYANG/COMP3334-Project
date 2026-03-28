const env = require("../config/env");
const messageService = require("./messageService");

function startMessageCleanupJob() {
  const intervalMs = Math.max(10000, Number(env.messageCleanupIntervalMs) || 60000);

  const runCleanup = async () => {
    try {
      const deletedCount = await messageService.cleanupExpiredMessages();
      if (deletedCount > 0) {
        console.log(`Message cleanup removed ${deletedCount} expired message(s).`);
      }
    } catch (error) {
      console.error("Message cleanup failed:", error.message);
    }
  };

  void runCleanup();
  const timer = setInterval(runCleanup, intervalMs);
  timer.unref();

  return timer;
}

module.exports = {
  startMessageCleanupJob,
};
