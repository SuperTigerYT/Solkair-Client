const { InputError, playerId } = require("./tableStore");

function readServer(value) {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object" || Array.isArray(value)) throw new InputError("Invalid server.");
  const { address, port, name } = value;
  if (
    typeof address !== "string" || !address.trim() || address.length > 255 ||
    /[\s/\\]/.test(address) ||
    !Number.isInteger(port) || port < 1 || port > 65535 ||
    typeof name !== "string" || name.length > 80
  ) throw new InputError("Invalid Minecraft server.");
  return { address: address.trim().toLowerCase(), port, name: name.trim() };
}

function sameServer(first, second) {
  return first === second || Boolean(first && second &&
    first.address === second.address && first.port === second.port && first.name === second.name);
}

function setupPresence(io, store, auth, { debounceMs = 2000 } = {}) {
  const online = new Map();
  const connecting = new Map();
  const pendingTimers = new Map();

  io.use(async (socket, next) => {
    try {
      const { username, challenge } = socket.handshake.auth;
      const user = await auth.verify(username, challenge);
      if (online.has(user.userId) || connecting.has(user.userId)) {
        return next(new Error("This player is already connected."));
      }
      connecting.set(user.userId, socket);
      socket.conn.once("close", () => {
        if (connecting.get(user.userId) === socket) connecting.delete(user.userId);
      });
      try {
        await store.saveUser(user);
      } catch (error) {
        if (connecting.get(user.userId) === socket) connecting.delete(user.userId);
        throw error;
      }
      if (socket.conn.readyState === "closed") {
        if (connecting.get(user.userId) === socket) connecting.delete(user.userId);
        return next(new Error("Connection closed."));
      }
      socket.data.user = user;
      next();
    } catch (error) {
      console.error("Presence authentication failed:", error.message);
      next(new Error("Minecraft authentication failed."));
    }
  });

  async function sendState(userId) {
    const entry = online.get(userId);
    if (!entry) return;
    const [friendIds, incomingRequests, blockedIds] = await Promise.all([
      store.friendIds(userId),
      store.incomingRequests(userId),
      store.blockedIds(userId),
    ]);
    entry.socket.emit("friends:updated", { friendIds, incomingRequests, blockedIds });
    const users = [];
    for (const friendId of friendIds) {
      const friend = online.get(friendId);
      if (friend && await store.canShare(friendId, userId)) {
        users.push(snapshot(friend));
      }
    }
    entry.socket.emit("presence:list", users);
  }

  function snapshot(entry) {
    const target = entry.server;
    return {
      userId: entry.user.userId,
      username: entry.user.username,
      status: "online",
      gameStatus: target ? "in-game" : "online",
      activity: target ? "Playing Minecraft" : "In Solkair Launcher",
      server: target ? `${target.address}:${target.port}` : null,
      serverTarget: target,
      lastSeen: Date.now(),
    };
  }

  async function publish(userId, event, payload) {
    const friendIds = await store.friendIds(userId);
    for (const friendId of friendIds) {
      const friend = online.get(friendId);
      if (friend && await store.canShare(userId, friendId)) {
        if (event) friend.socket.emit(event, payload);
        await sendState(friendId);
      }
    }
  }

  function report(socket, error) {
    if (!(error instanceof InputError)) {
      console.error("Friends operation failed:", error instanceof Error ? error.name : "Unknown error");
    }
    socket.emit("presence:error", error instanceof InputError ? error.message : "Friends service error.");
  }

  io.on("connection", (socket) => {
    const user = socket.data.user;
    const id = user.userId;
    if (connecting.get(id) === socket) connecting.delete(id);
    const entry = { user, socket, server: null };
    online.set(id, entry);
    let eventWindowStart = Date.now();
    let eventCount = 0;
    socket.use((_packet, next) => {
      const now = Date.now();
      if (now - eventWindowStart >= 10_000) {
        eventWindowStart = now;
        eventCount = 0;
      }
      eventCount += 1;
      if (eventCount > 30) return next(new Error("Too many requests."));
      next();
    });
    socket.on("error", (error) => {
      if (error.message === "Too many requests.") socket.emit("presence:error", error.message);
      else report(socket, error);
    });
    void sendState(id).then(() => publish(id, "friend:online", { userId: id, username: user.username }))
      .catch((error) => report(socket, error));

    socket.on("presence:update", (value, ack) => {
      try {
        if (typeof value !== "object" || value === null || Array.isArray(value)) {
          throw new InputError("Invalid presence update.");
        }
        const target = readServer(value.serverTarget);
        const previous = pendingTimers.get(id);
        if (previous) clearTimeout(previous);
        pendingTimers.delete(id);
        if (!sameServer(entry.server, target)) {
          const timer = setTimeout(() => {
            pendingTimers.delete(id);
            if (online.get(id) !== entry || sameServer(entry.server, target)) return;
            entry.server = target;
            void publish(id, "presence:server_changed", {
              userId: id, username: user.username, server: target,
            }).catch((error) => report(socket, error));
          }, debounceMs);
          pendingTimers.set(id, timer);
        }
        if (typeof ack === "function") ack({ ok: true });
      } catch (error) {
        report(socket, error);
        if (typeof ack === "function") ack({ ok: false });
      }
    });

    socket.on("friends:request", async (payload) => {
      try {
        if (!payload || typeof payload !== "object") throw new InputError("Invalid friend request.");
        let targetId;
        if (typeof payload.toUserId === "string") {
          targetId = playerId(payload.toUserId);
        } else if (typeof payload.toUsername === "string") {
          const name = payload.toUsername.trim().toLowerCase();
          const matches = [...online.values()].filter((item) => item.user.username.toLowerCase() === name);
          if (matches.length !== 1) throw new InputError("No unique online player has that username.");
          targetId = matches[0].user.userId;
        } else {
          throw new InputError("Enter a player ID or username.");
        }
        await store.request(id, user.username, targetId);
        await sendState(targetId);
        socket.emit("friends:request:sent", { toUserId: targetId });
      } catch (error) { report(socket, error); }
    });

    socket.on("friends:respond", async (payload) => {
      try {
        if (!payload || typeof payload !== "object") throw new InputError("Invalid friend response.");
        const fromId = playerId(payload.fromUserId);
        await store.respond(id, fromId, payload.accept);
        await Promise.all([sendState(id), sendState(fromId)]);
      } catch (error) { report(socket, error); }
    });

    socket.on("friends:remove", async (payload) => {
      try {
        const otherId = playerId(payload?.targetUserId);
        await store.remove(id, otherId);
        await Promise.all([sendState(id), sendState(otherId)]);
      } catch (error) { report(socket, error); }
    });

    socket.on("friends:block", async (payload) => {
      try {
        const otherId = playerId(payload?.targetUserId);
        await store.block(id, otherId);
        await Promise.all([sendState(id), sendState(otherId)]);
        socket.emit("friends:block:done", { targetUserId: otherId });
      } catch (error) { report(socket, error); }
    });

    socket.on("friends:unblock", async (payload) => {
      try {
        const otherId = playerId(payload?.targetUserId);
        await store.unblock(id, otherId);
        await sendState(id);
        socket.emit("friends:unblock:done", { targetUserId: otherId });
      } catch (error) { report(socket, error); }
    });

    socket.on("disconnect", () => {
      const timer = pendingTimers.get(id);
      if (timer) clearTimeout(timer);
      pendingTimers.delete(id);
      if (online.get(id) === entry) {
        online.delete(id);
        void publish(id, "friend:offline", { userId: id, username: user.username })
          .catch((error) => console.error("Could not publish disconnect:", error instanceof Error ? error.name : "Unknown error"));
      }
    });
  });
}

module.exports = { setupPresence, readServer };
