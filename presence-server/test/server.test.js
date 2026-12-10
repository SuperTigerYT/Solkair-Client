const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const net = require("node:net");
const path = require("node:path");
const { test } = require("node:test");
const { io } = require("socket.io-client");

async function getFreePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  const address = listener.address();
  if (!address || typeof address === "string") throw new Error("Could not allocate a test port.");
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return address.port;
}

function waitFor(socket, event, predicate = () => true, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, listener);
      reject(new Error(`Timed out waiting for ${event}.`));
    }, timeoutMs);
    const listener = (value) => {
      if (!predicate(value)) return;
      clearTimeout(timer);
      socket.off(event, listener);
      resolve(value);
    };
    socket.on(event, listener);
  });
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function waitForHealth(port, process, getOutput) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (process.exitCode !== null) throw new Error(`Presence server exited: ${getOutput()}`);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/`);
      if (response.ok && (await response.json()).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Presence server did not become healthy: ${getOutput()}`);
}

async function connect(url) {
  const socket = io(url, { transports: ["websocket"], reconnection: false });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error("Timed out connecting test client.")), 5000);
    const connected = () => finish();
    const failed = (error) => finish(error);
    const finish = (error) => {
      clearTimeout(timer);
      socket.off("connect", connected);
      socket.off("connect_error", failed);
      if (error) {
        socket.disconnect();
        reject(error);
      } else {
        resolve();
      }
    };
    socket.once("connect", connected);
    socket.once("connect_error", failed);
  });
  return socket;
}

test("friend requests update links and expose presence only to friends", { timeout: 15000 }, async () => {
  const port = await getFreePort();
  let output = "";
  const serverProcess = spawn(process.execPath, ["server.js"], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, PORT: String(port), PRESENCE_CORS_ORIGIN: "http://localhost" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  serverProcess.stdout.on("data", (chunk) => { output += chunk.toString(); });
  serverProcess.stderr.on("data", (chunk) => { output += chunk.toString(); });
  const clients = [];

  try {
    await waitForHealth(port, serverProcess, () => output);
    const url = `http://127.0.0.1:${port}`;
    clients.push(await connect(url), await connect(url), await connect(url));
    const [first, second, unrelated] = clients;

    const initialStates = clients.map((client) => waitFor(client, "friends:updated"));
    first.emit("presence:identify", { userId: "player-one", username: "One" });
    second.emit("presence:identify", { userId: "player-two", username: "Two" });
    unrelated.emit("presence:identify", { userId: "unrelated", username: "Other" });
    await Promise.all(initialStates);

    const incomingRequest = waitFor(second, "friends:incoming", (request) =>
      request.userId === "player-one"
    );
    first.emit("friends:request", { toUserId: "player-two" });
    await incomingRequest;

    const acceptedState = waitFor(first, "friends:updated", (state) =>
      state.friendIds.includes("player-two")
    );
    const firstSeesFriend = waitFor(first, "presence:list", (users) =>
      users.some((user) => user.userId === "player-two")
    );
    const secondSeesFriend = waitFor(second, "presence:list", (users) =>
      users.some((user) => user.userId === "player-one")
    );
    const unrelatedSeesNoOne = waitFor(unrelated, "presence:list", (users) =>
      Array.isArray(users) && users.length === 0
    );
    second.emit("friends:respond", { fromUserId: "player-one", accept: true });
    await Promise.all([acceptedState, firstSeesFriend, secondSeesFriend, unrelatedSeesNoOne]);

    const removedState = waitFor(second, "friends:updated", (state) =>
      !state.friendIds.includes("player-one")
    );
    const clearedPresence = waitFor(first, "presence:list", (users) =>
      Array.isArray(users) && users.length === 0
    );
    first.emit("friends:remove", { targetUserId: "player-two" });
    await Promise.all([removedState, clearedPresence]);

    const usernameRequest = waitFor(unrelated, "friends:incoming", (request) =>
      request.userId === "player-one"
    );
    first.emit("friends:request", { toUsername: "oThEr" });
    await usernameRequest;

    const proximityReady = clients.map((client) => waitFor(client, "proximity:ready"));
    first.emit("proximity:join", {
      userId: "player-one",
      username: "One",
      serverId: "play.example.net",
      dimension: "minecraft:overworld",
      x: 0,
      y: 64,
      z: 0,
    });
    second.emit("proximity:join", {
      userId: "player-two",
      username: "Two",
      serverId: "play.example.net",
      dimension: "minecraft:overworld",
      x: 40,
      y: 64,
      z: 0,
    });
    unrelated.emit("proximity:join", {
      userId: "unrelated",
      username: "Other",
      serverId: "play.example.net",
      dimension: "minecraft:overworld",
      x: 70,
      y: 64,
      z: 0,
    });
    const nearbyMessage = waitFor(second, "proximity:message", (message) =>
      message.message === "Hello nearby"
    );
    const outOfRangeMessages = [];
    unrelated.on("proximity:message", (message) => outOfRangeMessages.push(message));
    await Promise.all(proximityReady);
    first.emit("proximity:message", { message: "Hello nearby" });
    await nearbyMessage;
    await delay(100);
    assert.deepEqual(outOfRangeMessages, []);

    const updatedDimension = waitFor(unrelated, "proximity:position:updated");
    unrelated.emit("proximity:position", {
      userId: "unrelated",
      username: "Other",
      serverId: "play.example.net",
      dimension: "minecraft:the_nether",
      x: 5,
      y: 64,
      z: 0,
    });
    await updatedDimension;
    await delay(800);
    const differentDimensionMessage = waitFor(second, "proximity:message", (message) =>
      message.message === "Dimension isolation"
    );
    first.emit("proximity:message", { message: "Dimension isolation" });
    await differentDimensionMessage;
    await delay(100);
    assert.deepEqual(outOfRangeMessages, []);

    const updatedServer = waitFor(unrelated, "proximity:position:updated");
    unrelated.emit("proximity:position", {
      userId: "unrelated",
      username: "Other",
      serverId: "different.example.net",
      dimension: "minecraft:overworld",
      x: 5,
      y: 64,
      z: 0,
    });
    await updatedServer;
    await delay(800);
    const differentServerMessage = waitFor(second, "proximity:message", (message) =>
      message.message === "Server isolation"
    );
    first.emit("proximity:message", { message: "Server isolation" });
    await differentServerMessage;
    await delay(100);
    assert.deepEqual(outOfRangeMessages, []);

    const invalidPosition = waitFor(first, "proximity:error", (message) =>
      message.includes("finite Minecraft coordinate")
    );
    first.emit("proximity:position", {
      userId: "player-one",
      username: "One",
      serverId: "play.example.net",
      dimension: "minecraft:overworld",
      x: Infinity,
      y: 64,
      z: 0,
    });
    await invalidPosition;

    const invalidRequest = waitFor(first, "presence:error", (message) =>
      message.includes("unsupported characters")
    );
    first.emit("friends:request", { toUserId: "invalid user id" });
    await invalidRequest;
    assert.equal((await (await fetch(url)).json()).onlineCount, 3);
  } finally {
    clients.forEach((client) => client.disconnect());
    if (serverProcess.exitCode === null) {
      const exited = once(serverProcess, "exit");
      serverProcess.kill();
      await exited;
    }
  }
});
