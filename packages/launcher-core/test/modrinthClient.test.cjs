const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { mkdtemp, readFile, rm } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { ModrinthClient } = require("../dist/modrinth/client.js");

test("Modrinth search filters by project type, version, and loader", async () => {
  let requestedUrl;
  const client = new ModrinthClient(async (url) => {
    requestedUrl = new URL(String(url));
    return Response.json({
      hits: [{
        project_id: "project-id",
        title: "Test Mod",
        description: "Test description",
        slug: "test-mod",
        icon_url: "https://cdn.modrinth.com/data/project/icon.png",
        downloads: 123,
        author: "ModAuthor",
        license: "MIT",
      }],
    });
  });

  const results = await client.searchProjects("test", "1.21.1", "fabric");
  assert.equal(results[0].title, "Test Mod");
  assert.equal(results[0].author, "ModAuthor");
  assert.equal(results[0].license, "MIT");
  assert.deepEqual(JSON.parse(requestedUrl.searchParams.get("facets")), [
    ["project_type:mod"],
    ["versions:1.21.1"],
    ["categories:fabric"],
  ]);
});

test("Modrinth search leaves unavailable attribution absent", async () => {
  const client = new ModrinthClient(async () => Response.json({
    hits: [{ project_id: "missing", title: "Unknown", description: "", slug: "unknown", downloads: 0 }],
  }));
  const [project] = await client.searchProjects("", "1.21.1", "fabric");
  assert.equal(project.author, undefined);
  assert.equal(project.license, undefined);
});

test("Modrinth installs only checksum-verified files from its CDN", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-modrinth-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const bytes = Buffer.from("safe fixture jar");
  const sha512 = createHash("sha512").update(bytes).digest("hex");
  let requestIndex = 0;
  const client = new ModrinthClient(async (input) => {
    requestIndex += 1;
    if (requestIndex === 1) {
      return Response.json([{
        files: [{
          filename: "example.jar",
          primary: true,
          url: "https://cdn.modrinth.com/data/project/example.jar",
          size: bytes.length,
          hashes: { sha512 },
        }],
      }]);
    }
    return new Response(bytes, {
      headers: { "content-length": String(bytes.length) },
    });
  });

  const installed = await client.installProject("project-id", "1.21.1", "fabric", directory);
  assert.equal(installed.fileName, "example.jar");
  assert.deepEqual(
    await readFile(path.join(directory, "mods", "example.jar")),
    bytes
  );
});

test("Modrinth rejects untrusted artifact hosts", async () => {
  const client = new ModrinthClient(async () => Response.json([{
    files: [{
      filename: "example.jar",
      primary: true,
      url: "https://attacker.example/example.jar",
      hashes: { sha512: "00" },
    }],
  }]));
  await assert.rejects(
    client.installProject("project-id", "1.21.1", "fabric", "C:\\minecraft"),
    /untrusted host/
  );
});

test("installs required dependencies and avoids duplicate mod files on retry", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-dependencies-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const calls = [];
  const files = { main: Buffer.from("main"), api: Buffer.from("api") };
  const client = new ModrinthClient(async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.includes("/project/")) {
      const name = url.includes("/project/main/") ? "main" : "api";
      return Response.json([{
        files: [{ filename: `${name}.jar`, url: `https://cdn.modrinth.com/${name}.jar`, hashes: { sha1: createHash("sha1").update(files[name]).digest("hex") } }],
        dependencies: name === "main" ? [
          { dependency_type: "required", project_id: "api", version_id: null },
          { dependency_type: "optional", project_id: "optional", version_id: null },
        ] : [],
      }]);
    }
    return new Response(url.endsWith("/main.jar") ? files.main : files.api);
  });

  await client.installProject("main", "1.21.4", "fabric", directory);
  await client.installProject("api", "1.21.4", "fabric", directory);
  assert.deepEqual(await readFile(path.join(directory, "mods", "main.jar")), files.main);
  assert.deepEqual(await readFile(path.join(directory, "mods", "api.jar")), files.api);
  assert.equal(calls.some((url) => url.includes("/project/optional/")), false);
  const { readdir } = require("node:fs/promises");
  assert.deepEqual((await readdir(path.join(directory, "mods"))).sort(), ["api.jar", "main.jar"]);
});

test("installs verified shader packs into the shaderpacks folder", async (t) => {
  const AdmZip = require("adm-zip");
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-shader-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const zip = new AdmZip();
  zip.addFile("shaders/composite.fsh", Buffer.from("shader"));
  const bytes = zip.toBuffer();
  const client = new ModrinthClient(async (input) => String(input).includes("/project/")
    ? Response.json([{ files: [{ filename: "shader.zip", url: "https://cdn.modrinth.com/shader.zip", hashes: { sha1: createHash("sha1").update(bytes).digest("hex") } }] }])
    : new Response(bytes));
  await client.installProject("shader", "1.21.4", "fabric", directory, "shader");
  assert.deepEqual(await readFile(path.join(directory, "shaderpacks", "shader.zip")), bytes);
});

test("resolves and installs an explicitly pinned dependency version", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-pinned-dep-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const data = Buffer.from("pinned");
  const main = Buffer.from("main");
  const entry = { filename: "pinned.jar", url: "https://cdn.modrinth.com/pinned.jar", hashes: { sha1: createHash("sha1").update(data).digest("hex") } };
  const mainEntry = { filename: "main.jar", url: "https://cdn.modrinth.com/main.jar", hashes: { sha1: createHash("sha1").update(main).digest("hex") } };
  const client = new ModrinthClient(async (input) => {
    const url = String(input);
    if (url.includes("/version/pinned")) return Response.json({ project_id: "dependency", game_versions: ["1.21.4"], loaders: ["fabric"], files: [entry] });
    if (url.includes("/project/main/")) return Response.json([{ files: [mainEntry], dependencies: [{ dependency_type: "required", version_id: "pinned", project_id: null }] }]);
    return new Response(url.endsWith("/main.jar") ? main : data);
  });
  await client.installProject("main", "1.21.4", "fabric", directory);
  assert.deepEqual(await readFile(path.join(directory, "mods", "pinned.jar")), data);
  assert.deepEqual(await readFile(path.join(directory, "mods", "main.jar")), main);
});

test("reports conflicting pinned versions of the same required dependency", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-conflict-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const bytes = Buffer.from("dependency");
  const file = { filename: "dependency.jar", url: "https://cdn.modrinth.com/dependency.jar", hashes: { sha1: createHash("sha1").update(bytes).digest("hex") } };
  const client = new ModrinthClient(async (input) => {
    const url = String(input);
    if (url.includes("/project/main/")) return Response.json([{ files: [file], dependencies: [
      { dependency_type: "required", project_id: "dependency", version_id: "first" },
      { dependency_type: "required", project_id: "dependency", version_id: "second" },
    ] }]);
    if (url.includes("/version/first")) return Response.json({ project_id: "dependency", game_versions: ["1.21.4"], loaders: ["fabric"], files: [file] });
    return new Response(bytes);
  });
  await assert.rejects(client.installProject("main", "1.21.4", "fabric", directory), /Conflicting required versions/);
});
