const assert = require("node:assert/strict");
const { mkdtemp, rm, writeFile } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { readInstallerLanguage } = require("../dist-electron/installerLanguage.js");

test("reads supported installer languages and rejects invalid settings", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-installer-language-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  assert.equal(await readInstallerLanguage(directory), undefined);
  for (const locale of ["en", "es", "ja", "zh-SG", "fr", "nl"]) {
    await writeFile(path.join(directory, "installer-language.txt"), locale);
    assert.equal(await readInstallerLanguage(directory), locale);
  }
  await writeFile(path.join(directory, "installer-language.txt"), "unknown");
  await assert.rejects(readInstallerLanguage(directory), /invalid/);
});
