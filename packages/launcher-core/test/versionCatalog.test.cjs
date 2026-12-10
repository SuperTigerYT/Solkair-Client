const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  getMinecraftJavaMajor,
  MinecraftVersionCatalog,
} = require("../dist/launcher/versionCatalog.js");

const versions = [
  {
    id: "26.3",
    type: "release",
    releaseTime: "2026-03-01T00:00:00+00:00",
    url: "https://piston-meta.mojang.com/versions/26.3.json",
  },
  {
    id: "26.4-rc-1",
    type: "snapshot",
    releaseTime: "2026-04-01T00:00:00+00:00",
    url: "https://piston-meta.mojang.com/versions/26.4-rc-1.json",
  },
  {
    id: "b1.7.3",
    type: "old_beta",
    releaseTime: "2011-07-08T00:00:00+00:00",
    url: "https://piston-meta.mojang.com/versions/b1.7.3.json",
  },
  {
    id: "a1.2.6",
    type: "old_alpha",
    releaseTime: "2010-09-10T00:00:00+00:00",
    url: "https://piston-meta.mojang.com/versions/a1.2.6.json",
  },
  {
    id: "1.14 Pre-Release 4",
    type: "snapshot",
    releaseTime: "2019-05-14T00:00:00+00:00",
    url: "https://piston-meta.mojang.com/versions/1.14-pre-release-4.json",
  },
];

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function createFetch(metadata) {
  return async (input) => {
    const url = String(input);
    if (url.endsWith("/version_manifest_v2.json")) {
      return jsonResponse({ versions });
    }
    return jsonResponse(metadata);
  };
}

test("catalog includes releases, snapshots, Beta, and Alpha versions", async () => {
  const catalog = new MinecraftVersionCatalog(createFetch({ id: "b1.7.3" }));
  const result = await catalog.listVersions();

  assert.deepEqual(result.map(({ type }) => type), [
    "release",
    "snapshot",
    "old_beta",
    "old_alpha",
    "snapshot",
  ]);
  assert.deepEqual(result.map(({ id }) => id), versions.map(({ id }) => id));
  assert.ok(result.some(({ id }) => id === "1.14 Pre-Release 4"));
});

test("version metadata is resolved only from the official catalog", async () => {
  const metadata = {
    id: "b1.7.3",
    downloads: {
      client: { url: "https://launcher.mojang.com/downloads/b1.7.3.jar" },
    },
    libraries: [{ url: "https://libraries.minecraft.net/" }],
  };
  const catalog = new MinecraftVersionCatalog(createFetch(metadata));

  const result = await catalog.getVersion("b1.7.3");
  assert.equal(result.type, "old_beta");
  assert.equal(result.metadata.id, "b1.7.3");
});

test("catalog rejects unsafe identifiers and untrusted download hosts", async () => {
  const catalog = new MinecraftVersionCatalog(createFetch({
    id: "b1.7.3",
    downloads: { client: { url: "http://127.0.0.1/private.jar" } },
  }));

  await assert.rejects(catalog.getVersion("../private"), /Invalid Minecraft version identifier/);
  await assert.rejects(catalog.getVersion("b1.7.3"), /untrusted download host/);
});

test("reads the Java requirement from each official version metadata record", () => {
  assert.equal(getMinecraftJavaMajor({
    id: "26.3",
    type: "release",
    releaseTime: "2026-03-01T00:00:00Z",
    url: "https://piston-meta.mojang.com/versions/26.3.json",
    metadata: { id: "26.3", javaVersion: { component: "java-runtime-epsilon", majorVersion: 25 } },
  }), 25);
  assert.equal(getMinecraftJavaMajor({
    id: "b1.8.1",
    type: "old_beta",
    releaseTime: "2011-09-15T00:00:00Z",
    url: "https://piston-meta.mojang.com/versions/b1.8.1.json",
    metadata: { id: "b1.8.1", javaVersion: { component: "jre-legacy", majorVersion: 8 } },
  }), 8);
  assert.throws(() => getMinecraftJavaMajor({
    id: "unknown",
    type: "release",
    releaseTime: "",
    url: "",
    metadata: { id: "unknown" },
  }), /does not declare a supported Java runtime version/);
});
