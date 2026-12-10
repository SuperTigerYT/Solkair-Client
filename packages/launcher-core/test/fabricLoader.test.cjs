const assert = require("node:assert/strict");
const { test } = require("node:test");
const { FabricLoader } = require("../dist/launcher/fabricLoader.js");

const profile = {
  id: "fabric-loader-0.16.10-1.21.4",
  inheritsFrom: "1.21.4",
  mainClass: "net.fabricmc.loader.impl.launch.knot.KnotClient",
  libraries: [{ name: "net.fabricmc:fabric-loader:0.16.10", url: "https://maven.fabricmc.net/" }],
  arguments: { game: [], jvm: ["-Dfabric.test=true"] },
};

test("lists stable loaders and retrieves the explicitly selected profile", async () => {
  const calls = [];
  const loader = new FabricLoader(async (url) => {
    calls.push(url);
    return Response.json(String(url).endsWith("/profile/json") ? profile : [
      { loader: { version: "0.17.0", stable: false } },
      { loader: { version: "0.16.10", stable: true } },
    ]);
  });
  assert.deepEqual(await loader.listVersions("1.21.4"), ["0.16.10"]);
  assert.deepEqual(await loader.getProfile("1.21.4", "0.16.10"), profile);
  assert.match(calls.at(-1), /1\.21\.4\/0\.16\.10\/profile\/json$/);
  await assert.rejects(loader.getProfile("1.21.4", "0.17.0"), /No stable Fabric/);
});

test("rejects mismatched profiles and untrusted library URLs", async () => {
  for (const invalid of [
    { ...profile, inheritsFrom: "1.20.1" },
    { ...profile, libraries: [{ name: "../x:y:z", url: "https://maven.fabricmc.net/" }] },
    { ...profile, libraries: [{ name: "x:y:z", url: "https://example.com/" }] },
  ]) {
    const loader = new FabricLoader(async (url) => Response.json(String(url).endsWith("/profile/json")
      ? invalid : [{ loader: { version: "0.16.10", stable: true } }]));
    await assert.rejects(loader.getProfile("1.21.4"), /invalid/i);
  }
});
