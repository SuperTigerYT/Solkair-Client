const assert = require("node:assert/strict");
const { mkdtemp, readFile, rm, writeFile } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { LauncherStateStore } = require("../dist/launcher/launcherStateStore.js");

test("launcher state store seeds servers and persists settings and custom profiles", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-state-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filePath = path.join(directory, "launcher-state.json");
  const store = new LauncherStateStore(filePath);

  const initialServers = await store.listServers();
  assert.equal(initialServers.length, 4);
  assert.equal(initialServers[0].name, "Hypixel");

  const server = await store.addServer({
    name: "Local Server",
    address: "localhost",
    port: 25566,
    requiredMcVersion: "1.21.1",
  });
  assert.equal(server.featured, false);
  assert.equal(server.address, "localhost");

  await store.updateSettings({
    locale: "zh-SG",
    theme: "custom",
    accentColor: "#ab12cd",
    fontFamily: "rounded",
  });
  const reloaded = new LauncherStateStore(filePath);
  assert.deepEqual(await reloaded.getSettings(), {
    locale: "zh-SG",
    theme: "custom",
    accentColor: "#ab12cd",
    fontFamily: "rounded",
    minecraftDirectory: path.join(directory, "minecraft"),
    logsDirectory: path.join(directory, "logs"),
    javaPath: "java",
    javaMajor: null,
  });
  assert.equal((await reloaded.listServers()).length, 5);

  await reloaded.deleteServer(server.id);
  assert.equal((await reloaded.listServers()).length, 4);
  assert.match(await readFile(filePath, "utf8"), /"schemaVersion": 1/);
});

test("launcher state store rejects invalid server endpoints and preferences", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-state-validation-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = new LauncherStateStore(path.join(directory, "launcher-state.json"));

  await assert.rejects(
    store.addServer({ name: "Bad", address: "https://example.com", port: 25565 }),
    /valid server hostname/
  );
  await assert.rejects(
    store.addServer({ name: "Bad", address: "example.com/path", port: 25565 }),
    /valid server hostname/
  );
  await assert.rejects(store.updateSettings({ locale: "xx" }), /Unsupported launcher language/);
  await assert.rejects(
    store.updateSettings({ fontFamily: "comic" }),
    /Unsupported launcher font/
  );
});

test("launcher state store migrates existing settings without a font preference", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-state-font-migration-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filePath = path.join(directory, "launcher-state.json");
  await writeFile(filePath, JSON.stringify({
    schemaVersion: 1,
    settings: {
      locale: "en",
      theme: "emerald",
      accentColor: "#10b981",
      minecraftDirectory: path.join(directory, "minecraft"),
      logsDirectory: path.join(directory, "logs"),
      javaPath: "java",
      javaMajor: null,
    },
    servers: [],
  }));

  const store = new LauncherStateStore(filePath);
  assert.equal((await store.getSettings()).fontFamily, "system");
});

test("saved language takes precedence over a new installer default", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-state-locale-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filePath = path.join(directory, "launcher-state.json");
  const first = new LauncherStateStore(filePath, { locale: "fr" });
  assert.equal((await first.getSettings()).locale, "fr");
  await first.updateSettings({ locale: "nl" });
  const upgraded = new LauncherStateStore(filePath, { locale: "ja" });
  assert.equal((await upgraded.getSettings()).locale, "nl");
});
