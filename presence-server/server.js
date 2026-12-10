const express = require("express");
const http = require("node:http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.PRESENCE_CORS_ORIGIN || "*",
    methods: ["GET", "POST"],
  },
  maxHttpBufferSize: 10_000,
});

const onlineUsers = new Map();
const friendsByUser = new Map();
const incomingRequestsByUser = new Map();
const proximityPlayers = new Map();
const USER_ID_PATTERN = /^[A-Za-z0-9._:-]{1,128}$/;
const ALLOWED_STATUSES = new Set(["online", "idle", "do_not_disturb"]);
const PROXIMITY_RADIUS_BLOCKS = 64;
const PROXIMITY_RADIUS_SQUARED = PROXIMITY_RADIUS_BLOCKS ** 2;

function getPresenceList(userId) {
  return getFriendIds(userId).flatMap((friendId) => {
    const presence = onlineUsers.get(friendId);
    if (!presence) return [];
    const { socketId, ...publicPresence } = presence;
    return [publicPresence];
  });
}

function broadcastPresence() {
  for (const socket of io.sockets.sockets.values()) {
    const userId = socket.data.userId;
    if (userId) socket.emit("presence:list", getPresenceList(userId));
  }
}

function getFriendIds(userId) {
  return Array.from(friendsByUser.get(userId) || []);
}

function getIncomingRequests(userId) {
  return Array.from(incomingRequestsByUser.get(userId)?.values() || []);
}

function sendFriendState(userId) {
  io.to(`user:${userId}`).emit("friends:updated", {
    friendIds: getFriendIds(userId),
    incomingRequests: getIncomingRequests(userId),
  });
}

function getOrCreateSet(map, userId) {
  let values = map.get(userId);
  if (!values) {
    values = new Set();
    map.set(userId, values);
  }
  return values;
}

function readUserId(value) {
  const userId = readString(value, "userId", 128);
  if (!USER_ID_PATTERN.test(userId)) throw new Error("userId contains unsupported characters.");
  return userId;
}

function findOnlineUserIdByUsername(value) {
  const username = readString(value, "username", 32).toLowerCase();
  const matches = Array.from(onlineUsers.values())
    .filter((presence) => presence.username.toLowerCase() === username)
    .map((presence) => presence.userId);
  if (matches.length === 0) throw new Error("No online player has that username.");
  if (matches.length > 1) throw new Error("More than one online player has that username; use their ID.");
  return matches[0];
}

function readString(value, field, maxLength, fallback) {
  if (value === undefined && fallback !== undefined) return fallback;
  if (typeof value !== "string") throw new Error(`${field} must be a string.`);
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) {
    throw new Error(`${field} must be between 1 and ${maxLength} characters.`);
  }
  return normalized;
}

function readServer(value) {
  if (value === null || value === undefined || value === "") return null;
  return readString(value, "server", 255);
}

function readProximityPosition(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Proximity position must be an object.");
  }
  return {
    userId: readUserId(value.userId),
    username: readString(value.username, "username", 32),
    serverId: readString(value.serverId, "serverId", 255),
    dimension: readString(value.dimension, "dimension", 128),
    x: readCoordinate(value.x, "x"),
    y: readCoordinate(value.y, "y"),
    z: readCoordinate(value.z, "z"),
  };
}

function readCoordinate(value, field) {
  if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > 30_000_000) {
    throw new Error(`${field} must be a finite Minecraft coordinate.`);
  }
  return value;
}

function reportProximityError(socket, error) {
  socket.emit(
    "proximity:error",
    error instanceof Error ? error.message : "Invalid proximity chat event."
  );
}

function reportSocketError(socket, error) {
  socket.emit("presence:error", error instanceof Error ? error.message : "Invalid presence update.");
}

app.get("/", (_request, response) => {
  response.status(200).json({
    ok: true,
    service: "solkair-presence",
    onlineCount: onlineUsers.size,
  });
});

io.on("connection", (socket) => {
  let currentUserId = null;

  socket.on("presence:identify", (payload = {}) => {
    try {
      if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
        throw new Error("Presence identity must be an object.");
      }
      const userId = readString(payload.userId, "userId", 128);
      if (!USER_ID_PATTERN.test(userId)) throw new Error("userId contains unsupported characters.");
      const current = onlineUsers.get(userId);
      if (current && current.socketId !== socket.id) {
        throw new Error("This user is already connected.");
      }
      const username = readString(payload.username, "username", 32, "Player");
      const status = payload.status === undefined ? "online" : payload.status;
      if (!ALLOWED_STATUSES.has(status)) throw new Error("Unsupported presence status.");
      const activity = readString(payload.activity, "activity", 80, "In Solkair Launcher");
      const presence = {
        userId,
        username,
        status,
        activity,
        server: readServer(payload.server),
        lastSeen: Date.now(),
        socketId: socket.id,
      };

      if (currentUserId && currentUserId !== userId) {
        const previous = onlineUsers.get(currentUserId);
        if (previous?.socketId === socket.id) onlineUsers.delete(currentUserId);
        socket.leave(`user:${currentUserId}`);
      }

      currentUserId = userId;
      socket.data.userId = userId;
      socket.join(`user:${userId}`);
      onlineUsers.set(userId, presence);
      sendFriendState(userId);
      broadcastPresence();
    } catch (error) {
      reportSocketError(socket, error);
    }
  });

  socket.on("presence:update", (patch = {}) => {
    const userId = currentUserId || socket.data.userId;
    const existing = userId ? onlineUsers.get(userId) : undefined;
    if (!existing || existing.socketId !== socket.id) {
      reportSocketError(socket, new Error("Identify before updating presence."));
      return;
    }

    try {
      if (typeof patch !== "object" || patch === null || Array.isArray(patch)) {
        throw new Error("Presence update must be an object.");
      }
      const status = patch.status === undefined ? existing.status : patch.status;
      if (!ALLOWED_STATUSES.has(status)) throw new Error("Unsupported presence status.");
      const updated = {
        ...existing,
        username: patch.username === undefined
          ? existing.username
          : readString(patch.username, "username", 32),
        status,
        activity: patch.activity === undefined
          ? existing.activity
          : readString(patch.activity, "activity", 80),
        server: patch.server === undefined ? existing.server : readServer(patch.server),
        lastSeen: Date.now(),
      };
      onlineUsers.set(userId, updated);
      broadcastPresence();
    } catch (error) {
      reportSocketError(socket, error);
    }
  });

  socket.on("presence:heartbeat", () => {
    const userId = currentUserId || socket.data.userId;
    const existing = userId ? onlineUsers.get(userId) : undefined;
    if (existing?.socketId === socket.id) {
      onlineUsers.set(userId, { ...existing, lastSeen: Date.now() });
    }
  });

  socket.on("proximity:join", (payload = {}) => {
    try {
      const position = readProximityPosition(payload);
      proximityPlayers.set(socket.id, {
        ...position,
        lastSeen: Date.now(),
        lastMessageAt: 0,
      });
      socket.emit("proximity:ready", { radius: PROXIMITY_RADIUS_BLOCKS });
    } catch (error) {
      reportProximityError(socket, error);
    }
  });

  socket.on("proximity:position", (payload = {}) => {
    const existing = proximityPlayers.get(socket.id);
    if (!existing) {
      reportProximityError(socket, new Error("Join proximity chat before sending positions."));
      return;
    }
    try {
      const position = readProximityPosition(payload);
      proximityPlayers.set(socket.id, {
        ...existing,
        ...position,
        lastSeen: Date.now(),
      });
      socket.emit("proximity:position:updated");
    } catch (error) {
      reportProximityError(socket, error);
    }
  });

  socket.on("proximity:message", (payload = {}) => {
    const sender = proximityPlayers.get(socket.id);
    if (!sender) {
      reportProximityError(socket, new Error("Join proximity chat before sending messages."));
      return;
    }
    try {
      if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
        throw new Error("Proximity message must be an object.");
      }
      const message = readString(payload.message, "message", 256);
      if (/[\u0000-\u001f\u007f§]/.test(message)) {
        throw new Error("Proximity messages cannot contain formatting or control characters.");
      }

      const now = Date.now();
      if (now - sender.lastMessageAt < 750) {
        throw new Error("Wait briefly before sending another proximity message.");
      }
      sender.lastMessageAt = now;
      sender.lastSeen = now;

      const messageEvent = {
        userId: sender.userId,
        username: sender.username,
        message,
      };
      for (const [socketId, recipient] of proximityPlayers.entries()) {
        if (
          recipient.serverId !== sender.serverId ||
          recipient.dimension !== sender.dimension
        ) {
          continue;
        }
        const dx = recipient.x - sender.x;
        const dy = recipient.y - sender.y;
        const dz = recipient.z - sender.z;
        if (dx * dx + dy * dy + dz * dz <= PROXIMITY_RADIUS_SQUARED) {
          io.to(socketId).emit("proximity:message", messageEvent);
        }
      }
    } catch (error) {
      reportProximityError(socket, error);
    }
  });

  socket.on("proximity:leave", () => {
    proximityPlayers.delete(socket.id);
  });

  socket.on("friends:request", (payload = {}) => {
    const fromUserId = currentUserId || socket.data.userId;
    if (!fromUserId) {
      reportSocketError(socket, new Error("Identify before sending friend requests."));
      return;
    }

    try {
      if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
        throw new Error("Friend request must be an object.");
      }
      const hasUserId = payload.toUserId !== undefined;
      const hasUsername = payload.toUsername !== undefined;
      if (hasUserId === hasUsername) {
        throw new Error("Provide either a player ID or username for the friend request.");
      }
      const toUserId = hasUserId
        ? readUserId(payload.toUserId)
        : findOnlineUserIdByUsername(payload.toUsername);
      if (toUserId === fromUserId) throw new Error("You cannot add yourself as a friend.");
      if (friendsByUser.get(fromUserId)?.has(toUserId)) {
        throw new Error("This user is already your friend.");
      }
      if (incomingRequestsByUser.get(fromUserId)?.has(toUserId)) {
        throw new Error("This user has already sent you a friend request.");
      }

      const request = {
        userId: fromUserId,
        username: onlineUsers.get(fromUserId)?.username ?? "Player",
        createdAt: Date.now(),
      };
      let targetRequests = incomingRequestsByUser.get(toUserId);
      if (!targetRequests) {
        targetRequests = new Map();
        incomingRequestsByUser.set(toUserId, targetRequests);
      }
      targetRequests.set(fromUserId, request);
      socket.emit("friends:request:sent", { toUserId });
      io.to(`user:${toUserId}`).emit("friends:incoming", request);
      sendFriendState(toUserId);
    } catch (error) {
      reportSocketError(socket, error);
    }
  });

  socket.on("friends:respond", (payload = {}) => {
    const userId = currentUserId || socket.data.userId;
    if (!userId) {
      reportSocketError(socket, new Error("Identify before responding to friend requests."));
      return;
    }

    try {
      if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
        throw new Error("Friend response must be an object.");
      }
      const fromUserId = readUserId(payload.fromUserId);
      if (typeof payload.accept !== "boolean") {
        throw new Error("Friend response accept must be a boolean.");
      }
      const requests = incomingRequestsByUser.get(userId);
      if (!requests?.has(fromUserId)) throw new Error("Friend request was not found.");
      requests.delete(fromUserId);
      if (requests.size === 0) incomingRequestsByUser.delete(userId);

      if (payload.accept) {
        getOrCreateSet(friendsByUser, userId).add(fromUserId);
        getOrCreateSet(friendsByUser, fromUserId).add(userId);
        sendFriendState(userId);
        sendFriendState(fromUserId);
        broadcastPresence();
      } else {
        io.to(`user:${fromUserId}`).emit("friends:response", {
          userId,
          accepted: false,
        });
        sendFriendState(userId);
      }
    } catch (error) {
      reportSocketError(socket, error);
    }
  });

  socket.on("friends:remove", (payload = {}) => {
    const userId = currentUserId || socket.data.userId;
    if (!userId) {
      reportSocketError(socket, new Error("Identify before removing friends."));
      return;
    }

    try {
      if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
        throw new Error("Friend removal must be an object.");
      }
      const targetUserId = readUserId(payload.targetUserId);
      if (!friendsByUser.get(userId)?.has(targetUserId)) {
        throw new Error("This user is not in your friends list.");
      }
      friendsByUser.get(userId).delete(targetUserId);
      friendsByUser.get(targetUserId)?.delete(userId);
      sendFriendState(userId);
      sendFriendState(targetUserId);
      broadcastPresence();
    } catch (error) {
      reportSocketError(socket, error);
    }
  });

  socket.on("presence:logout", () => {
    const userId = currentUserId || socket.data.userId;
    const existing = userId ? onlineUsers.get(userId) : undefined;
    if (existing?.socketId === socket.id) {
      onlineUsers.delete(userId);
      socket.leave(`user:${userId}`);
      currentUserId = null;
      delete socket.data.userId;
      broadcastPresence();
    }
  });

  socket.on("disconnect", () => {
    proximityPlayers.delete(socket.id);
    const userId = currentUserId || socket.data.userId;
    const existing = userId ? onlineUsers.get(userId) : undefined;
    if (existing?.socketId === socket.id) {
      onlineUsers.delete(userId);
      broadcastPresence();
    }
  });
});

const stalePresenceTimer = setInterval(() => {
  const now = Date.now();
  let changed = false;

  for (const [userId, presence] of onlineUsers.entries()) {
    if (now - presence.lastSeen > 90_000) {
      onlineUsers.delete(userId);
      changed = true;
    }
  }

  for (const [socketId, player] of proximityPlayers.entries()) {
    if (now - player.lastSeen > 15_000) proximityPlayers.delete(socketId);
  }

  if (changed) broadcastPresence();
}, 30_000);

stalePresenceTimer.unref();

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a whole number between 1 and 65535.");
}

server.listen(port, () => {
  console.log(`Solkair presence server listening on port ${port}`);
});

function shutdown() {
  clearInterval(stalePresenceTimer);
  io.close(() => process.exit(0));
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
