const assert = require("node:assert/strict");
const { mkdtemp, readFile, rm, writeFile } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { QuickInstanceStore } = require("../dist-electron/quickInstances.js");

test("persists isolated instances and prevents competing writes to one slot", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "solkair-instances-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = new QuickInstanceStore(root);
  const entry = { slot: 0, name: "Fabric test", version: "1.21.4", loader: "fabric", loaderVersion: "0.16.10" };
  const [first, second] = await Promise.allSettled([store.create(entry), store.create(entry)]);
  assert.equal(first.status, "fulfilled");
  assert.equal(second.status, "rejected");
  const instance = first.value;
  assert.equal(store.directory(instance.id), path.join(root, "instances", instance.id));
  assert.deepEqual(await new QuickInstanceStore(root).list(), [instance]);
  assert.throws(() => store.directory(".."), /Invalid instance/);
  await assert.rejects(store.create({ ...entry, slot: 1, loader: "vanilla" }), /Invalid instance/);
  await writeFile(path.join(store.directory(instance.id), "world-data"), "kept");
  await store.remove(instance.id);
  assert.deepEqual(await store.list(), []);
  assert.equal(await readFile(path.join(store.directory(instance.id), "world-data"), "utf8"), "kept");
});

test("updates instance settings without changing its slot, identity, or files", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "solkair-instance-edit-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = new QuickInstanceStore(root);
  const instance = await store.create({ slot: 2, name: "Original", version: "1.21.4", loader: "fabric", loaderVersion: "0.16.10" });
  await writeFile(path.join(store.directory(instance.id), "world-data"), "kept");
  const updated = await store.update(instance.id, { name: "Renamed", version: "1.20.1", loader: "vanilla", loaderVersion: null, slot: 7 });
  assert.equal(updated.id, instance.id);
  assert.equal(updated.slot, 2);
  assert.deepEqual(await new QuickInstanceStore(root).list(), [updated]);
  assert.equal(await readFile(path.join(store.directory(instance.id), "world-data"), "utf8"), "kept");
  await assert.rejects(store.update(instance.id, { name: "Invalid", version: "1.20.1", loader: "fabric", loaderVersion: null }), /Invalid instance/);
  assert.deepEqual(await store.list(), [updated]);
  await assert.rejects(store.update("missing", { name: "Missing", version: "1.20.1", loader: "vanilla", loaderVersion: null }), /Instance not found/);
});
