const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { mkdtemp, mkdir, writeFile, readdir, readFile, rm } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const AdmZip = require("adm-zip");
const { installSolkairFabricMods } = require("../dist/launcher/solkairModInstaller.js");

function jar(id, minecraft, marker = "") {
  const zip = new AdmZip();
  zip.addFile("fabric.mod.json", Buffer.from(JSON.stringify({ id, depends: { minecraft } })));
  zip.addFile("marker", Buffer.from(marker));
  return zip.toBuffer();
}

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "solkair-managed-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const game = path.join(root, "game");
  const resources = path.join(root, "resources");
  await mkdir(resources);
  const hashes = {};
  for (const version of ["26.1", "26.2"]) {
    const api = jar("fabric-api", `~${version}-`, version);
    hashes[version] = createHash("sha512").update(api).digest("hex");
    await writeFile(path.join(resources, `fabric-api-${version}.jar`), api);
    await writeFile(path.join(resources, `solkairclient-${version}.jar`), jar("solkairclient", version));
  }
  return { game, resources, hashes };
}

test("installs and switches managed jars while preserving unrelated mods", async (t) => {
  const { game, resources, hashes } = await fixture(t);
  await installSolkairFabricMods(game, resources, "26.1", "0.20.1", hashes);
  await writeFile(path.join(game, "mods", "other.jar"), jar("other", "*"));
  await installSolkairFabricMods(game, resources, "26.1", "0.20.1", hashes);
  await installSolkairFabricMods(game, resources, "26.2", "0.20.1", hashes);
  assert.deepEqual((await readdir(path.join(game, "mods"))).sort(), [
    "other.jar", "solkair-managed-api-26.2.jar", "solkair-managed-client-26.2.jar",
  ]);
  await installSolkairFabricMods(game, resources, "1.21.4", "0.20.1", hashes);
  assert.deepEqual(await readdir(path.join(game, "mods")), ["other.jar"]);
});

test("retains a compatible user-installed Fabric API and rejects an incompatible one", async (t) => {
  const { game, resources, hashes } = await fixture(t);
  await mkdir(path.join(game, "mods"), { recursive: true });
  const api = path.join(game, "mods", "user-api.jar");
  const compatible = jar("fabric-api", "~26.1-");
  await writeFile(api, compatible);
  await installSolkairFabricMods(game, resources, "26.1", "0.20.1", hashes);
  assert.deepEqual(await readFile(api), compatible);
  assert.equal((await readdir(path.join(game, "mods"))).includes("solkair-managed-api-26.1.jar"), false);
  await assert.rejects(installSolkairFabricMods(game, resources, "26.2", "0.20.1", hashes), /not known to support/);
  assert.deepEqual(await readFile(api), compatible);
});

test("does not overwrite modified managed files or accept an old Fabric loader", async (t) => {
  const { game, resources, hashes } = await fixture(t);
  await assert.rejects(installSolkairFabricMods(game, resources, "26.1", "0.16.10", hashes), /0.20.1/);
  await installSolkairFabricMods(game, resources, "26.1", "0.20.1", hashes);
  const file = path.join(game, "mods", "solkair-managed-client-26.1.jar");
  const modified = jar("solkairclient", "26.1", "modified");
  await writeFile(file, modified);
  await assert.rejects(installSolkairFabricMods(game, resources, "26.2", "0.20.1", hashes), /was modified/);
  assert.deepEqual(await readFile(file), modified);
});

test("upgrades previously installed managed jars without accepting user modifications", async (t) => {
  const { game, resources, hashes } = await fixture(t);
  await installSolkairFabricMods(game, resources, "26.1", "0.20.1", hashes);
  const source = path.join(resources, "solkairclient-26.1.jar");
  const installed = path.join(game, "mods", "solkair-managed-client-26.1.jar");
  const upgraded = jar("solkairclient", "26.1", "new release");
  await writeFile(source, upgraded);
  await installSolkairFabricMods(game, resources, "26.1", "0.20.1", hashes);
  assert.deepEqual(await readFile(installed), upgraded);
  const modified = jar("solkairclient", "26.1", "user modified");
  await writeFile(installed, modified);
  await writeFile(source, jar("solkairclient", "26.1", "another release"));
  await assert.rejects(installSolkairFabricMods(game, resources, "26.1", "0.20.1", hashes), /was modified/);
  assert.deepEqual(await readFile(installed), modified);
});

test("rejects conflicting Solkair mods and invalid bundled API files without modifying user files", async (t) => {
  const { game, resources, hashes } = await fixture(t);
  await mkdir(path.join(game, "mods"), { recursive: true });
  const existing = path.join(game, "mods", "custom.jar");
  const custom = jar("solkair_client", "1.21.4");
  await writeFile(existing, custom);
  await assert.rejects(installSolkairFabricMods(game, resources, "26.1", "0.20.1", hashes), /Another Solkair mod/);
  assert.deepEqual(await readdir(path.join(game, "mods")), ["custom.jar"]);
  await writeFile(path.join(resources, "fabric-api-26.1.jar"), jar("fabric-api", "~26.1-", "tampered"));
  await assert.rejects(installSolkairFabricMods(game, resources, "26.1", "0.20.1", hashes), /Invalid bundled api/);
  assert.deepEqual(await readFile(existing), custom);
});
