const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { mkdir, mkdtemp, readFile, rm, writeFile } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { prepareReleaseAssets } = require("../scripts/prepare-release-assets.cjs");
const { version } = require("../package.json");

test("stages updater assets with metadata-matching names and SHA-256 sums", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "solkair-release-assets-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const input = path.join(root, "build");
  const output = path.join(root, "upload");
  await mkdir(input);

  const installer = Buffer.from("test installer bytes");
  const installerName = `Solkair-Launcher-Setup-${version}.exe`;
  const latest = [
    `version: ${version}`,
    "files:",
    `  - url: ${installerName}`,
    `    sha512: ${createHash("sha512").update(installer).digest("base64")}`,
    `    size: ${installer.byteLength}`,
    `path: ${installerName}`,
    `sha512: ${createHash("sha512").update(installer).digest("base64")}`,
    "releaseDate: '2026-12-10T00:00:00.000Z'",
    "",
  ].join("\n");
  await writeFile(path.join(input, "latest.yml"), latest);
  await writeFile(path.join(input, `Solkair Launcher Setup ${version}.exe`), installer);
  await writeFile(path.join(input, `Solkair Launcher Setup ${version}.exe.blockmap`), "blockmap");

  const result = await prepareReleaseAssets(input, output);
  assert.equal(result.version, version);
  assert.deepEqual(result.assets, ["latest.yml", installerName, `${installerName}.blockmap`]);
  assert.deepEqual(await readFile(path.join(output, installerName)), installer);

  const sums = await readFile(path.join(output, "SHA256SUMS.txt"), "utf8");
  assert.match(sums, new RegExp(`${createHash("sha256").update(installer).digest("hex")}  ${installerName}`));
  assert.match(sums, new RegExp(`${createHash("sha256").update(latest).digest("hex")}  latest\\.yml`));
});

test("refuses an installer that does not match latest.yml", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "solkair-release-invalid-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const input = path.join(root, "build");
  await mkdir(input);
  const installerName = `Solkair-Launcher-Setup-${version}.exe`;
  const installerSha512 = createHash("sha512").update("bad").digest("base64");
  await writeFile(path.join(input, "latest.yml"), [
    `version: ${version}`,
    "files:",
    `  - url: ${installerName}`,
    `    sha512: ${installerSha512}`,
    "    size: 4",
    `path: ${installerName}`,
    "sha512: invalid",
    "",
  ].join("\n"));
  await writeFile(path.join(input, `Solkair Launcher Setup ${version}.exe`), "bad");
  await writeFile(path.join(input, `Solkair Launcher Setup ${version}.exe.blockmap`), "blockmap");

  await assert.rejects(prepareReleaseAssets(input, path.join(root, "upload")), /size does not match/);
});
