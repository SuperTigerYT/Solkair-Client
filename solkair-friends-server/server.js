require("dotenv").config();

const express = require("express");
const http = require("node:http");
const { Server } = require("socket.io");
const { MinecraftAuth } = require("./src/minecraftAuth");
const { TableStore } = require("./src/tableStore");
const { setupPresence } = require("./src/presence");

function createServer(store, auth, options = {}) {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: process.env.PRESENCE_CORS_ORIGIN || false, methods: ["GET", "POST"] },
    maxHttpBufferSize: 10_000,
  });
  const challenges = new Map();

  app.get("/health", (_request, response) => response.status(200).json({ ok: true }));
  app.get("/", (_request, response) => response.status(200).json({ service: "solkair-friends" }));
  app.post("/auth/challenge", (request, response) => {
    const now = Date.now();
    for (const [ip, value] of challenges) {
      if (value.expiresAt <= now) challenges.delete(ip);
    }
    const ip = request.socket.remoteAddress;
    const previous = challenges.get(ip);
    if (previous && previous.count >= 30) return response.status(429).json({ error: "Too many requests." });
    challenges.set(ip, previous
      ? { ...previous, count: previous.count + 1 }
      : { count: 1, expiresAt: now + 60_000 });
    try {
      return response.json({ challenge: auth.issueChallenge() });
    } catch (error) {
      console.error("Could not issue authentication challenge:", error);
      return response.status(503).json({ error: "Authentication unavailable." });
    }
  });
  setupPresence(io, store, auth, options);
  return { server, io };
}

async function main() {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  if (!connectionString) throw new Error("AZURE_STORAGE_CONNECTION_STRING is required.");
  const port = Number(process.env.PORT || 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT.");
  const store = TableStore.fromConnectionString(connectionString);
  await store.initialize();
  const { server } = createServer(store, new MinecraftAuth());
  server.listen(port, () => console.log(`Solkair friends service listening on port ${port}`));
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Could not start friends service:", error instanceof Error ? error.name : "Unknown error");
    process.exitCode = 1;
  });
}

module.exports = { createServer };
