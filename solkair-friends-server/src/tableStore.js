const { TableClient } = require("@azure/data-tables");

const PARTITION = "graph";
const ID_PATTERN = /^[a-f0-9]{32}$/;

class InputError extends Error {}

function playerId(value) {
  const id = typeof value === "string" ? value.replace(/-/g, "").toLowerCase() : "";
  if (!ID_PATTERN.test(id)) throw new InputError("Invalid Minecraft player ID.");
  return id;
}

function key(kind, owner, other) {
  return `${kind}:${owner}:${other}`;
}

class TableStore {
  constructor(graph, users) {
    this.graph = graph;
    this.users = users;
    this.queue = Promise.resolve();
  }

  static fromConnectionString(connectionString) {
    return new TableStore(
      TableClient.fromConnectionString(connectionString, "friendships"),
      TableClient.fromConnectionString(connectionString, "users")
    );
  }

  async initialize() {
    await this.graph.createTable();
    await this.users.createTable();
  }

  async saveUser(user) {
    const id = playerId(user.userId);
    await this.users.upsertEntity({
      partitionKey: "users",
      rowKey: id,
      username: user.username,
      updatedAt: Date.now(),
    }, "Replace");
  }

  async getUser(id) {
    return this.get(this.users, "users", playerId(id));
  }

  async get(client, partitionKey, rowKey) {
    try {
      return await client.getEntity(partitionKey, rowKey);
    } catch (error) {
      if (error.statusCode === 404) return null;
      throw error;
    }
  }

  async getGraph(rowKey) {
    return this.get(this.graph, PARTITION, rowKey);
  }

  async list(kind, owner) {
    const prefix = `${kind}:${playerId(owner)}:`;
    const filter = `PartitionKey eq '${PARTITION}' and RowKey ge '${prefix}' and RowKey lt '${prefix}~'`;
    const results = [];
    for await (const entity of this.graph.listEntities({ queryOptions: { filter } })) {
      results.push(entity);
    }
    return results;
  }

  async friendIds(id) {
    return (await this.list("friend", id)).map((entity) => entity.otherId);
  }

  async blockedIds(id) {
    return (await this.list("block", id)).map((entity) => entity.otherId);
  }

  async incomingRequests(id) {
    return (await this.list("incoming", id)).map((entity) => ({
      userId: entity.otherId,
      username: entity.username,
      createdAt: entity.createdAt,
    }));
  }

  async outgoingRequests(id) {
    return (await this.list("outgoing", id)).map((entity) => ({
      userId: entity.otherId,
      createdAt: entity.createdAt,
    }));
  }

  async canShare(user, viewer) {
    user = playerId(user);
    viewer = playerId(viewer);
    const [friend, block, reverseBlock] = await Promise.all([
      this.getGraph(key("friend", user, viewer)),
      this.getGraph(key("block", user, viewer)),
      this.getGraph(key("block", viewer, user)),
    ]);
    return Boolean(friend && !block && !reverseBlock);
  }

  async mutate(operation) {
    const result = this.queue.then(operation);
    this.queue = result.then(() => undefined, () => undefined);
    return result;
  }

  entity(rowKey, fields = {}) {
    return { partitionKey: PARTITION, rowKey, ...fields };
  }

  async request(fromId, fromName, toId) {
    fromId = playerId(fromId);
    toId = playerId(toId);
    if (fromId === toId) throw new InputError("You cannot add yourself.");
    return this.mutate(async () => {
      const [friend, blocked, reverseBlocked, incoming, outgoing] = await Promise.all([
        this.getGraph(key("friend", fromId, toId)),
        this.getGraph(key("block", fromId, toId)),
        this.getGraph(key("block", toId, fromId)),
        this.getGraph(key("incoming", fromId, toId)),
        this.getGraph(key("incoming", toId, fromId)),
      ]);
      if (blocked || reverseBlocked) throw new InputError("Cannot send a request to this player.");
      if (friend) throw new InputError("This player is already your friend.");
      if (incoming) throw new InputError("This player has already sent you a request.");
      if (outgoing) throw new InputError("A friend request is already pending.");
      const createdAt = Date.now();
      await this.graph.submitTransaction([
        ["create", this.entity(key("incoming", toId, fromId), {
          otherId: fromId, username: fromName, createdAt,
        })],
        ["create", this.entity(key("outgoing", fromId, toId), { otherId: toId, createdAt })],
      ]);
    });
  }

  async respond(userId, fromId, accept) {
    userId = playerId(userId);
    fromId = playerId(fromId);
    if (typeof accept !== "boolean") throw new InputError("Invalid friend response.");
    return this.mutate(async () => {
      const incoming = await this.getGraph(key("incoming", userId, fromId));
      if (!incoming) throw new InputError("Friend request was not found.");
      const actions = [
        ["delete", this.entity(key("incoming", userId, fromId))],
        ["delete", this.entity(key("outgoing", fromId, userId))],
      ];
      if (accept) {
        const [blocked, reverseBlocked] = await Promise.all([
          this.getGraph(key("block", userId, fromId)),
          this.getGraph(key("block", fromId, userId)),
        ]);
        if (blocked || reverseBlocked) throw new InputError("Cannot accept this request.");
        actions.push(
          ["create", this.entity(key("friend", userId, fromId), { otherId: fromId })],
          ["create", this.entity(key("friend", fromId, userId), { otherId: userId })]
        );
      }
      await this.graph.submitTransaction(actions);
    });
  }

  async remove(userId, otherId) {
    userId = playerId(userId);
    otherId = playerId(otherId);
    return this.mutate(async () => {
      if (!await this.getGraph(key("friend", userId, otherId))) {
        throw new InputError("This player is not your friend.");
      }
      await this.graph.submitTransaction([
        ["delete", this.entity(key("friend", userId, otherId))],
        ["delete", this.entity(key("friend", otherId, userId))],
      ]);
    });
  }

  async block(userId, otherId) {
    userId = playerId(userId);
    otherId = playerId(otherId);
    if (userId === otherId) throw new InputError("You cannot block yourself.");
    return this.mutate(async () => {
      const blockKey = key("block", userId, otherId);
      if (await this.getGraph(blockKey)) return;
      const candidates = [
        key("friend", userId, otherId), key("friend", otherId, userId),
        key("incoming", userId, otherId), key("outgoing", otherId, userId),
        key("incoming", otherId, userId), key("outgoing", userId, otherId),
      ];
      const existing = await Promise.all(candidates.map((rowKey) => this.getGraph(rowKey)));
      const actions = [["create", this.entity(blockKey, { otherId })]];
      for (let index = 0; index < candidates.length; index += 1) {
        if (existing[index]) actions.push(["delete", this.entity(candidates[index])]);
      }
      await this.graph.submitTransaction(actions);
    });
  }

  async unblock(userId, otherId) {
    userId = playerId(userId);
    otherId = playerId(otherId);
    return this.mutate(async () => {
      const rowKey = key("block", userId, otherId);
      if (await this.getGraph(rowKey)) await this.graph.deleteEntity(PARTITION, rowKey);
    });
  }
}

module.exports = { InputError, TableStore, playerId };
