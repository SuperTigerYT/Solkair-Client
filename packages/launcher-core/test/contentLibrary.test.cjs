const assert = require("node:assert/strict");
const { mkdtemp, readFile, rm, stat, writeFile } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const AdmZip = require("adm-zip");
const { LauncherContentLibrary } = require("../dist/modpacks/contentLibrary.js");

async function createTempDirectory(t) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-content-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

function createMrpack(manifest, overrides = {}) {
  const archive = new AdmZip();
  archive.addFile("modrinth.index.json", Buffer.from(JSON.stringify(manifest)));
  for (const [filePath, contents] of Object.entries(overrides)) {
    archive.addFile(filePath, Buffer.from(contents));
  }
  return archive;
}

function createManifest() {
  return {
    formatVersion: 1,
    game: "minecraft",
    versionId: "test-pack",
    name: "Test Pack",
    dependencies: { minecraft: "1.21.1", "fabric-loader": "0.16.0" },
    files: [],
  };
}

test("installs an mrpack into the local library and lists its manifest", async (t) => {
  const directory = await createTempDirectory(t);
  const sourcePath = path.join(directory, "test.mrpack");
  createMrpack(createManifest(), {
    "overrides/config/example.txt": "installed override",
  }).writeZip(sourcePath);

  const library = new LauncherContentLibrary(path.join(directory, "content"));
  const progress = [];
  const installed = await library.installModpack(sourcePath, (stage, percent) => {
    progress.push({ stage, percent });
  });

  assert.equal(installed.name, "Test Pack");
  assert.equal(installed.minecraftVersion, "1.21.1");
  assert.equal(installed.modloader, "fabric");
  assert.equal((await library.list()).modpacks[0].id, installed.id);
  assert.equal(
    await readFile(path.join(directory, "content", "modpacks", installed.id, "config", "example.txt"), "utf8"),
    "installed override"
  );
  assert.equal(progress.at(-1).percent, 100);
});

test("rejects modpack override paths outside its staging directory", async (t) => {
  const directory = await createTempDirectory(t);
  const sourcePath = path.join(directory, "unsafe.mrpack");
  const safeEntryName = Buffer.from("overrides/aa/escaped.txt");
  const traversalEntryName = Buffer.from("overrides/../escaped.txt");
  const archive = createMrpack(createManifest(), {
    "overrides/aa/escaped.txt": "must not be written",
  });
  const archiveBytes = archive.toBuffer();
  let entryIndex = archiveBytes.indexOf(safeEntryName);
  while (entryIndex >= 0) {
    traversalEntryName.copy(archiveBytes, entryIndex);
    entryIndex = archiveBytes.indexOf(safeEntryName, entryIndex + traversalEntryName.length);
  }
  await writeFile(sourcePath, archiveBytes);

  const library = new LauncherContentLibrary(path.join(directory, "content"));
  await assert.rejects(
    library.installModpack(sourcePath, () => {}),
    /Zip-Slip path traversal detected/
  );
  await assert.rejects(stat(path.join(directory, "escaped.txt")), { code: "ENOENT" });
});

test("imports only ZIP resource packs with a root pack.mcmeta", async (t) => {
  const directory = await createTempDirectory(t);
  const resourcePackPath = path.join(directory, "Green Fields.zip");
  const archive = new AdmZip();
  archive.addFile("pack.mcmeta", Buffer.from('{"pack":{"pack_format":34,"description":"Test"}}'));
  archive.addFile("assets/example.txt", Buffer.from("asset"));
  archive.writeZip(resourcePackPath);

  const library = new LauncherContentLibrary(path.join(directory, "content"));
  const imported = await library.importResourcePack(resourcePackPath);
  const listed = (await library.list()).resourcePacks[0];

  assert.equal(imported.fileName, "Green Fields.zip");
  assert.equal(listed.id, imported.id);
  assert.equal(listed.fileName, imported.fileName);
  assert.equal(listed.sizeBytes, imported.sizeBytes);

  const invalidPath = path.join(directory, "not-a-resource-pack.zip");
  const invalidArchive = new AdmZip();
  invalidArchive.addFile("readme.txt", Buffer.from("not a resource pack"));
  invalidArchive.writeZip(invalidPath);
  await assert.rejects(library.importResourcePack(invalidPath), /pack.mcmeta must be at the archive root/);
});

test("installs dropped mods and validated resource packs into the Minecraft folders", async (t) => {
  const directory = await createTempDirectory(t);
  const modPath = path.join(directory, "example.jar");
  await writeFile(modPath, "test mod");
  const resourcePackPath = path.join(directory, "textures.zip");
  const resourcePack = new AdmZip();
  resourcePack.addFile("pack.mcmeta", Buffer.from('{"pack":{"description":"test"}}'));
  resourcePack.writeZip(resourcePackPath);

  const library = new LauncherContentLibrary(path.join(directory, "content"));
  const installedMods = await library.importDroppedContent([modPath], "mod", path.join(directory, "game"));
  const installedPacks = await library.importDroppedContent(
    [resourcePackPath],
    "resourcepack",
    path.join(directory, "game")
  );
  assert.deepEqual(installedMods, ["example.jar"]);
  assert.deepEqual(installedPacks, ["textures.zip"]);
  assert.equal(await readFile(path.join(directory, "game", "mods", "example.jar"), "utf8"), "test mod");
  assert.ok(await stat(path.join(directory, "game", "resourcepacks", "textures.zip")));
});
