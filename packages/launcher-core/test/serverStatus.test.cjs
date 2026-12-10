const assert = require("node:assert/strict");
const { createServer } = require("node:net");
const { once } = require("node:events");
const { test } = require("node:test");
const { pingMinecraftServer } = require("../dist/launcher/serverStatus.js");

function encodeVarInt(value) {
  const bytes = [];
  let remaining = value;
  do {
    let byte = remaining & 0x7f;
    remaining >>>= 7;
    if (remaining) byte |= 0x80;
    bytes.push(byte);
  } while (remaining);
  return Buffer.from(bytes);
}

test("pings a Minecraft server and parses player/version status", async (t) => {
  const server = createServer((socket) => {
    socket.once("data", () => {
      const json = Buffer.from(JSON.stringify({
        version: { name: "1.21.1" },
        players: { online: 12, max: 100 },
        description: { text: "Welcome ", extra: [{ text: "to the server" }] },
      }));
      const packetBody = Buffer.concat([Buffer.from([0]), encodeVarInt(json.length), json]);
      socket.write(Buffer.concat([encodeVarInt(packetBody.length), packetBody]));
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === "object");

  const status = await pingMinecraftServer("127.0.0.1", address.port);
  assert.equal(status.online, true);
  assert.equal(status.version, "1.21.1");
  assert.equal(status.playersOnline, 12);
  assert.equal(status.playersMax, 100);
  assert.equal(status.description, "Welcome to the server");
});

test("rejects invalid Minecraft status requests", async () => {
  assert.throws(() => pingMinecraftServer("", 25565), /valid Minecraft server/);
  assert.throws(() => pingMinecraftServer("localhost", 0), /valid Minecraft server/);
});
