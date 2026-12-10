const assert = require("node:assert/strict");
const { test } = require("node:test");
const { io: connect } = require("socket.io-client");
const { createServer } = require("../server");
const { TableStore } = require("../src/tableStore");

class MemoryTable {
  constructor() { this.rows = new Map(); }
  async createTable() {}
  async getEntity(partition, row) {
    const value = this.rows.get(`${partition}/${row}`);
    if (!value) throw Object.assign(new Error("Not found"), { statusCode: 404 });
    return value;
  }
  async upsertEntity(value) { this.rows.set(`${value.partitionKey}/${value.rowKey}`, value); }
  async deleteEntity(partition, row) { this.rows.delete(`${partition}/${row}`); }
  async *listEntities({ queryOptions }) {
    const prefix = queryOptions.filter.match(/RowKey ge '([^']+)'/)[1];
    for (const entity of this.rows.values()) {
      if (entity.partitionKey === "graph" && entity.rowKey.startsWith(prefix)) yield entity;
    }
  }
  async submitTransaction(actions) {
    const next = new Map(this.rows);
    for (const [action, entity] of actions) {
      const key = `${entity.partitionKey}/${entity.rowKey}`;
      if (action === "create") {
        if (next.has(key)) throw new Error("Conflict");
        next.set(key, entity);
      } else if (action === "delete") {
        if (!next.delete(key)) throw new Error("Not found");
      } else {
        throw new Error("Unexpected action");
      }
    }
    this.rows = next;
  }
}

function waitFor(socket, event, predicate = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, listener);
      reject(new Error(`Timed out waiting for ${event}`));
    }, 3000);
    const listener = (value) => {
      if (!predicate(value)) return;
      clearTimeout(timer);
      socket.off(event, listener);
      resolve(value);
    };
    socket.on(event, listener);
  });
}

test("authenticated friends receive debounced updates; blocked and unrelated users do not", async () => {
  const graph = new MemoryTable();
  const users = new MemoryTable();
  const store = new TableStore(graph, users);
  const ids = { One: "1".repeat(32), Two: "2".repeat(32), Other: "3".repeat(32) };
  const auth = {
    issueChallenge: () => "unused",
    verify: async (username, challenge) => {
      if (!ids[username] || challenge !== `proof-${username}`) throw new Error("Invalid proof");
      return { userId: ids[username], username };
    },
  };
  const { server, io } = createServer(store, auth, { debounceMs: 40 });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${server.address().port}`;
  const clients = [];

  try {
    assert.equal((await fetch(`${url}/health`)).status, 200);
    const bad = connect(url, { autoConnect: false, reconnection: false });
    clients.push(bad);
    const rejected = waitFor(bad, "connect_error");
    bad.connect();
    assert.match((await rejected).message, /authentication failed/i);

    for (const username of Object.keys(ids)) {
      const socket = connect(url, {
        autoConnect: false,
        reconnection: false,
        auth: { username, challenge: `proof-${username}` },
      });
      clients.push(socket);
      const state = waitFor(socket, "friends:updated");
      socket.connect();
      await state;
    }
    const [, first, second, unrelated] = clients;
    const incoming = waitFor(second, "friends:updated", (state) =>
      state.incomingRequests.some((request) => request.userId === ids.One));
    first.emit("friends:request", { toUsername: "Two" });
    await incoming;
    const friends = waitFor(first, "friends:updated", (state) => state.friendIds.includes(ids.Two));
    second.emit("friends:respond", { fromUserId: ids.One, accept: true });
    await friends;

    const unrelatedEvents = [];
    unrelated.on("presence:server_changed", (value) => unrelatedEvents.push(value));
    const changes = [];
    second.on("presence:server_changed", (value) => changes.push(value));
    first.emit("presence:update", { serverTarget: { address: "one.example", port: 25565, name: "One" } });
    first.emit("presence:update", { serverTarget: { address: "two.example", port: 25565, name: "Two" } });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal(changes.length, 1);
    assert.equal(changes[0].server.address, "two.example");
    assert.equal(unrelatedEvents.length, 0);

    const blockedState = waitFor(second, "friends:updated", (state) => state.blockedIds.includes(ids.One) && !state.friendIds.includes(ids.One));
    const blockDone = waitFor(second, "friends:block:done");
    second.emit("friends:block", { targetUserId: ids.One });
    await blockedState;
    assert.deepEqual(await blockDone, { targetUserId: ids.One });
    first.emit("presence:update", { serverTarget: { address: "three.example", port: 25565, name: "Three" } });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal(changes.length, 1);
    assert.equal(await store.canShare(ids.One, ids.Two), false);
    const unblockedState = waitFor(second, "friends:updated", (state) => !state.blockedIds.includes(ids.One));
    const unblockDone = waitFor(second, "friends:unblock:done");
    second.emit("friends:unblock", { targetUserId: ids.One });
    await unblockedState;
    assert.deepEqual(await unblockDone, { targetUserId: ids.One });
    assert.deepEqual(await store.friendIds(ids.Two), []);
  } finally {
    clients.forEach((socket) => socket.disconnect());
    await new Promise((resolve) => io.close(resolve));
  }
});
