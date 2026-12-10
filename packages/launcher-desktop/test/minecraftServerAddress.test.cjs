const assert = require("node:assert/strict");
const { test } = require("node:test");
const { parseMinecraftServerAddress } = require("../dist-electron/minecraftServerAddress.js");

test("parses Minecraft hosts with the default or explicit port", () => {
  assert.deepEqual(parseMinecraftServerAddress(" play.example.net "), {
    address: "play.example.net",
    port: 25565,
  });
  assert.deepEqual(parseMinecraftServerAddress("play.example.net:25566"), {
    address: "play.example.net",
    port: 25566,
  });
});

test("parses bracketed IPv6 Minecraft addresses", () => {
  assert.deepEqual(parseMinecraftServerAddress("[2001:db8::1]:25566"), {
    address: "2001:db8::1",
    port: 25566,
  });
});

test("rejects malformed or out-of-range Minecraft server addresses", () => {
  for (const address of ["", "play.example.net:abc", "play.example.net:65536", "https://example.net"]) {
    assert.throws(() => parseMinecraftServerAddress(address), /valid Minecraft server address/);
  }
});
