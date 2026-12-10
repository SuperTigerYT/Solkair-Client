const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { test } = require("node:test");
const { PresenceService } = require("../dist-electron/presence.js");
const { SpotifyControlBridge } = require("../dist-electron/spotifyControlBridge.js");

const uuid = "0123456789abcdef0123456789abcdef";
const friend = "123456789abcdef0123456789abcdef0";
const challenge = "a".repeat(40);

class FakeSocket extends EventEmitter {
  connected = false;
  sent = [];
  connect() { this.connected = true; super.emit("connect"); }
  disconnect() { this.connected = false; }
  emit(event, ...args) {
    this.sent.push([event, ...args]);
    if (event === "identity:register" && typeof args.at(-1) === "function") args.at(-1)({ playerNumber: 7 });
    return true;
  }
  receive(event, ...args) { return super.emit(event, ...args); }
}

test("authenticates with a Mojang challenge and requires confirmed friend actions", async () => {
  const calls = [];
  const socket = new FakeSocket();
  const connected = new Promise((resolve) => socket.on("connect", resolve));
  let auth;
  const service = new PresenceService(
    async () => ({ uuid, username: "Player", mcAccessToken: "private-token" }),
    async (url, init) => {
      calls.push({ url: String(url), init });
      return String(url).includes("/auth/challenge")
        ? new Response(JSON.stringify({ challenge }))
        : new Response(null, { status: 204 });
    },
    "https://friends.example",
    (_url, options) => { auth = options.auth; return socket; }
  );
  try {
    let playerNumber;
    service.onPlayerNumber((value) => { playerNumber = value; });
    service.setAccount({ uuid, username: "Player" });
    await connected;
    assert.equal(service.getSnapshot().status, "connected");
    assert.equal(playerNumber, 7);
    assert.deepEqual(auth, { username: "Player", challenge });
    assert.equal(JSON.stringify(auth).includes("private-token"), false);
    assert.equal(JSON.parse(calls[1].init.body).accessToken, "private-token");
    assert.equal(service.getSnapshot().shareServer, false);
    await assert.rejects(service.blockFriend(friend, true), /does not support blocking/);
    socket.receive("friends:updated", { friendIds: [friend], incomingRequests: [], blockedIds: [] });
    const block = service.blockFriend(friend, true);
    socket.receive("friends:updated", { friendIds: [], incomingRequests: [], blockedIds: [friend] });
    let blocked = false;
    block.then(() => { blocked = true; });
    await Promise.resolve();
    assert.equal(blocked, false);
    socket.receive("friends:block:done", { targetUserId: friend });
    await block;
    assert.deepEqual(service.getSnapshot().blockedIds, [friend]);
    const unblock = service.blockFriend(friend, false);
    socket.receive("friends:updated", { friendIds: [], incomingRequests: [], blockedIds: [] });
    socket.receive("friends:unblock:done", { targetUserId: friend });
    await unblock;
    service.setServerTarget({ address: "example.com", port: 25565, name: "" });
    assert.deepEqual(socket.sent.at(-1), ["presence:update", { serverTarget: null }]);
    service.setShareServer(true);
    assert.equal(socket.sent.at(-1)[1].serverTarget.address, "example.com");
    service.setShareServer(false);
    assert.equal(socket.sent.at(-1)[1].serverTarget, null);
    const request = service.requestFriend(friend);
    let confirmed = false;
    request.then(() => { confirmed = true; });
    socket.receive("friends:request:sent", { toUserId: uuid });
    await Promise.resolve();
    assert.equal(confirmed, false);
    socket.receive("friends:request:sent", { toUserId: friend });
    await request;
    const remove = service.removeFriend(friend);
    socket.receive("presence:error", "Operation failed.");
    await assert.rejects(remove, /Operation failed/);
    service.setAccount(null);
    assert.equal(service.getSnapshot().shareServer, false);
  } finally {
    service.disconnect();
  }
});

test("does not submit a stale Mojang join when the account changes during a challenge", async () => {
  let release;
  const waiting = new Promise((resolve) => { release = resolve; });
  let calls = 0;
  let started;
  const challengeStarted = new Promise((resolve) => { started = resolve; });
  const service = new PresenceService(
    async () => ({ uuid, username: "Player", mcAccessToken: "private-token" }),
    async () => { calls++; started(); await waiting; return new Response(JSON.stringify({ challenge })); },
    "https://friends.example",
    () => { throw new Error("Unexpected socket"); }
  );
  service.setAccount({ uuid, username: "Player" });
  await challengeStarted;
  service.setAccount(null);
  release();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls, 1);
  assert.equal(service.getSnapshot().status, "disabled");
  service.disconnect();
});

test("only exposes valid shared Minecraft server targets for joining", async () => {
  const socket = new FakeSocket();
  const connected = new Promise((resolve) => socket.on("connect", resolve));
  const service = new PresenceService(
    async () => ({ uuid, username: "Player", mcAccessToken: "private-token" }),
    async (url) => String(url).includes("/auth/challenge")
      ? new Response(JSON.stringify({ challenge })) : new Response(null, { status: 204 }),
    "https://friends.example",
    () => socket
  );
  try {
    service.setAccount({ uuid, username: "Player" });
    await connected;
    const user = { userId: friend, username: "Friend", status: "online" };
    const server = (target) => {
      socket.receive("presence:list", [{ ...user, serverTarget: target }]);
      return service.getSnapshot().users[0].server;
    };
    assert.equal(server(null), null);
    assert.equal(server({ address: "bad host", port: 25565, name: "" }), null);
    assert.equal(server({ address: "example.com", port: 65536, name: "" }), null);
    assert.equal(server({ address: "example.com", port: 25565, name: "" }), "example.com:25565");
  } finally {
    service.disconnect();
  }
});

test("reconnects with a fresh challenge and only alerts for friends", async () => {
  const sockets = [];
  let challenges = 0;
  const alerts = [];
  let connectedCount = 0;
  let resolveReconnect;
  const reconnected = new Promise((resolve) => { resolveReconnect = resolve; });
  const service = new PresenceService(
    async () => ({ uuid, username: "Player", mcAccessToken: "private-token" }),
    async (url) => String(url).includes("/auth/challenge")
      ? new Response(JSON.stringify({ challenge: (++challenges).toString(16).padStart(40, "0") }))
      : new Response(null, { status: 204 }),
    "https://friends.example",
    () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    }
  );
  service.onAlert((alert) => alerts.push(alert));
  let resolveFirst;
  const firstConnected = new Promise((resolve) => { resolveFirst = resolve; });
  let wasConnected = false;
  service.subscribe((snapshot) => {
    const connected = snapshot.status === "connected";
    if (connected && !wasConnected && ++connectedCount === 1) resolveFirst();
    else if (connected && !wasConnected && connectedCount === 2) resolveReconnect();
    wasConnected = connected;
  });
  try {
    service.setAccount({ uuid, username: "Player" });
    await firstConnected;
    sockets[0].receive("friends:updated", { friendIds: [friend], incomingRequests: [] });
    sockets[0].receive("friend:online", { userId: uuid, username: "Stranger" });
    sockets[0].receive("friend:online", { userId: friend, username: "Friend" });
    assert.equal(alerts.length, 1);
    const request = { userId: uuid, username: "Requester", createdAt: 123 };
    sockets[0].receive("friends:updated", { friendIds: [friend], incomingRequests: [request] });
    sockets[0].receive("friends:updated", { friendIds: [friend], incomingRequests: [request] });
    assert.equal(alerts.length, 2);
    assert.equal(alerts[1].kind, "request");
    sockets[0].receive("disconnect");
    await reconnected;
    sockets[1].receive("friends:updated", { friendIds: [friend], incomingRequests: [request] });
    assert.equal(alerts.length, 2);
    assert.equal(challenges, 2);
    assert.equal(sockets.length, 2);
  } finally {
    service.disconnect();
  }
});

test("local bridge requires its token, gates server sharing, and bounds alerts", async () => {
  let enabled = false;
  let target;
  const bridge = new SpotifyControlBridge(
    { getSnapshot: () => ({}), control: async () => {} },
    () => enabled,
    (value) => { target = value; }
  );
  await bridge.listen();
  try {
    const args = bridge.getJvmArguments();
    const port = args[0].split("=")[1];
    const token = args[1].split("=")[1];
    const url = `http://127.0.0.1:${port}`;
    assert.equal((await fetch(`${url}/friends/state`)).status, 401);
    const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    const post = (address) => fetch(`${url}/friends/server`, {
      method: "POST", headers, body: JSON.stringify({ address }),
    });
    assert.equal((await post("example.com")).status, 403);
    enabled = true;
    bridge.sharingChanged(true);
    assert.equal((await post("example.com:25566")).status, 200);
    assert.deepEqual(target, { address: "example.com", port: 25566, name: "" });
    assert.equal((await post("not valid")).status, 400);
    for (let i = 0; i < 21; i++) bridge.queueFriendAlert(`alert ${i}`);
    const state = await (await fetch(`${url}/friends/state`, { headers })).json();
    assert.equal(state.sharingRevision, 1);
    assert.equal(state.alerts.length, 20);
    assert.equal(state.alerts[0], "alert 1");
    assert.deepEqual((await (await fetch(`${url}/friends/state`, { headers })).json()).alerts, []);
    bridge.queueFriendAlert("Alex is online.", { kind: "online", userId: "alex-id", username: "Alex", server: null });
    const structured = await (await fetch(`${url}/friends/state`, { headers })).json();
    assert.deepEqual(structured.alerts, ["Alex is online."]);
    assert.equal(structured.events.length, 1);
    assert.match(structured.events[0].id, /^[0-9a-f-]{36}$/);
    assert.deepEqual({ ...structured.events[0], id: undefined }, {
      id: undefined, type: "friend:online", userId: "alex-id", username: "Alex", message: "Alex is online.",
    });
    assert.deepEqual((await (await fetch(`${url}/friends/state`, { headers })).json()).events, []);
    bridge.clearFriendAlerts();
    assert.equal((await (await fetch(`${url}/friends/state`, { headers })).json()).alertsRevision, 1);
  } finally {
    bridge.close();
  }
});
