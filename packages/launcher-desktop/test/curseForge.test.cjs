const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { mkdtemp, readFile, rm } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { CurseForgeClient } = require("../dist-electron/curseForge.js");

test("requires a key and never sends it to an untrusted download host", async () => {
  const missing = new CurseForgeClient(() => undefined, () => { throw new Error("Unexpected request"); });
  await assert.rejects(missing.search("test", "1.21.4"), /API key/);
  const api = new CurseForgeClient(() => "test-key", async () => Response.json({
    data: [{ fileName: "test.jar", fileLength: 1, hashes: [{ algo: 1, value: "a".repeat(40) }], downloadUrl: "https://example.com/file.jar" }],
  }));
  await assert.rejects(api.install("123", "1.21.4", "C:\\unused"), /untrusted/);
});

test("downloads a verified compatible CurseForge mod into the instance", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "solkair-curse-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const bytes = Buffer.from("sample jar");
  const calls = [];
  const api = new CurseForgeClient(() => "test-key", async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).includes("/mods/search")) return Response.json({ data: [{ id: 123, name: "Test", slug: "test", summary: "Test mod", downloadCount: 1 }] });
    if (String(url).includes("/mods/123/files")) return Response.json({ data: [{
      fileName: "test.jar", fileLength: bytes.length, hashes: [{ algo: 1, value: createHash("sha1").update(bytes).digest("hex") }],
      downloadUrl: "https://mediafilez.forgecdn.net/files/1234/567/test.jar",
    }] });
    return new Response(bytes);
  });
  assert.equal((await api.search("test", "1.21.4"))[0].projectId, "123");
  assert.equal((await api.install("123", "1.21.4", root)).fileName, "test.jar");
  assert.deepEqual(await readFile(path.join(root, "mods", "test.jar")), bytes);
  assert.match(calls.at(-1).url, /^https:\/\/edge\.forgecdn\.net/);
  assert.equal(calls.every((call) => call.options.redirect === "error"), true);
  await assert.rejects(api.install("123", "1.21.4", root), /EEXIST/);
});

test("rejects a CurseForge download when its checksum does not match", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "solkair-curse-bad-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const api = new CurseForgeClient(() => "test-key", async (url) =>
    String(url).includes("/mods/123/files")
      ? Response.json({ data: [{ fileName: "bad.jar", fileLength: 3, hashes: [{ algo: 1, value: "a".repeat(40) }], downloadUrl: "https://edge.forgecdn.net/files/1234/567/bad.jar" }] })
      : new Response("bad"));
  await assert.rejects(api.install("123", "1.21.4", root), /checksum/);
});
