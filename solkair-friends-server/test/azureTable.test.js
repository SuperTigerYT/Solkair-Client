const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { test } = require("node:test");
const { TableStore } = require("../src/tableStore");

const connectionString = process.env.SOLKAIR_TEST_STORAGE_CONNECTION_STRING;

test("Azure Table friend graph persists and blocks atomically", {
  skip: !connectionString,
}, async () => {
  const first = randomBytes(16).toString("hex");
  const second = randomBytes(16).toString("hex");
  const store = TableStore.fromConnectionString(connectionString);
  const rowKeys = [
    `incoming:${second}:${first}`,
    `outgoing:${first}:${second}`,
    `friend:${first}:${second}`,
    `friend:${second}:${first}`,
    `block:${second}:${first}`,
  ];
  try {
    await store.initialize();
    await store.saveUser({ userId: first, username: "TestPlayer" });
    await store.request(first, "TestPlayer", second);
    assert.equal((await store.incomingRequests(second))[0].userId, first);
    await store.respond(second, first, true);
    const reopened = TableStore.fromConnectionString(connectionString);
    assert.deepEqual(await reopened.friendIds(first), [second]);
    assert.equal(await reopened.canShare(first, second), true);
    await reopened.block(second, first);
    assert.equal(await store.canShare(first, second), false);
    assert.deepEqual(await store.friendIds(first), []);
    await reopened.unblock(second, first);
  } finally {
    for (const rowKey of rowKeys) {
      try {
        await store.graph.deleteEntity("graph", rowKey);
      } catch (error) {
        if (error.statusCode !== 404) throw error;
      }
    }
    try {
      await store.users.deleteEntity("users", first);
    } catch (error) {
      if (error.statusCode !== 404) throw error;
    }
  }
});
