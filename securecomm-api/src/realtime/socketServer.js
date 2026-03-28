const jwt = require("jsonwebtoken");
const { WebSocketServer } = require("ws");
const env = require("../config/env");

let websocketServer = null;
const socketsByUserId = new Map();
let queuedMessageRelayHandler = null;

function getTokenFromRequest(request) {
  try {
    const requestUrl = new URL(request.url, `http://${request.headers.host}`);
    const queryToken = requestUrl.searchParams.get("token");
    if (queryToken) {
      return queryToken;
    }
  } catch {
  }

  const authHeader = request.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return "";
}

function trackSocket(userId, socket) {
  const key = String(userId);
  const current = socketsByUserId.get(key) ?? new Set();
  current.add(socket);
  socketsByUserId.set(key, current);
}

function untrackSocket(userId, socket) {
  const key = String(userId);
  const current = socketsByUserId.get(key);
  if (!current) {
    return;
  }

  current.delete(socket);
  if (current.size === 0) {
    socketsByUserId.delete(key);
  }
}

function emitToUser(userId, type, payload) {
  const current = socketsByUserId.get(String(userId));
  if (!current || current.size === 0) {
    return false;
  }

  const message = JSON.stringify({
    type,
    payload,
  });

  current.forEach((socket) => {
    if (socket.readyState === socket.OPEN) {
      socket.send(message);
    }
  });

  return true;
}

function isUserOnline(userId) {
  const current = socketsByUserId.get(String(userId));
  return Boolean(current && current.size > 0);
}

function setQueuedMessageRelayHandler(handler) {
  queuedMessageRelayHandler = handler;
}

function setupRealtime(httpServer) {
  websocketServer = new WebSocketServer({
    server: httpServer,
    path: "/ws",
  });

  websocketServer.on("connection", (socket, request) => {
    const token = getTokenFromRequest(request);
    if (!token) {
      socket.close(1008, "Missing auth token");
      return;
    }

    try {
      const payload = jwt.verify(token, env.jwtSecret);
      const userId = payload.sub;
      trackSocket(userId, socket);

      socket.send(
        JSON.stringify({
          type: "session:ready",
          payload: {
            userId,
          },
        }),
      );

      if (queuedMessageRelayHandler) {
        void queuedMessageRelayHandler(userId);
      }

      socket.on("close", () => {
        untrackSocket(userId, socket);
      });
    } catch {
      socket.close(1008, "Invalid auth token");
    }
  });

  return websocketServer;
}

module.exports = {
  setupRealtime,
  emitToUser,
  isUserOnline,
  setQueuedMessageRelayHandler,
};
