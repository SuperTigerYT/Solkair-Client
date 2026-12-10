const assert = require("node:assert/strict");
const { mkdtemp, rm } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

if (!process.versions.electron) {
  test("dev test profiles stay separate from Microsoft sessions", {
    skip: "Run this SQLite test with the Electron Node runtime.",
  }, () => {});
} else {
  const Database = require("better-sqlite3");
  const { SqliteSessionRepository } = require("../dist/database/sessionRepository.js");

  test("dev test profiles stay separate from Microsoft sessions", async (t) => {
    const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-dev-profile-test-"));
    const databasePath = path.join(directory, "sessions.sqlite");
    const repository = new SqliteSessionRepository(databasePath);
    const inspectionDatabase = new Database(databasePath);

    t.after(() => {
      inspectionDatabase.close();
      repository.close();
      return rm(directory, { recursive: true, force: true });
    });

    const devAccount = repository.activateDevTestProfile();
    assert.equal(devAccount.username, "SolkairDev");
    assert.equal(devAccount.isDevTestProfile, true);
    assert.equal(repository.getActiveRefreshToken(() => {
      throw new Error("A dev profile must not try to decrypt a Microsoft token.");
    }), null);

    const storedDevProfile = inspectionDatabase.prepare(`
      SELECT placeholder_token FROM dev_test_profiles WHERE is_active = 1
    `).get();
    assert.equal(storedDevProfile.placeholder_token, "DEV_TEST_TOKEN_NOT_FOR_AUTH");
    assert.equal(
      inspectionDatabase.prepare("SELECT COUNT(*) AS count FROM auth_sessions WHERE is_active = 1").get().count,
      0
    );

    const microsoftAccount = repository.saveActiveSession({
      uuid: "0123456789abcdef0123456789abcdef",
      username: "MicrosoftTester",
      mcAccessToken: "mock-minecraft-access-token",
      mcExpiresAt: 2000,
      msRefreshToken: "mock-microsoft-refresh-token",
      msExpiresAt: 3000,
    }, (token) => `encrypted:${token}`);

    assert.equal(microsoftAccount.isDevTestProfile, false);
    assert.equal(microsoftAccount.username, "MicrosoftTester");
    assert.equal(microsoftAccount.playerNumber, undefined);
    const numberedAccount = repository.setPlayerNumber(microsoftAccount.uuid, 1);
    assert.equal(numberedAccount.playerNumber, 1);
    assert.equal(repository.getActiveAccount().playerNumber, 1);
    assert.equal(
      repository.getActiveRefreshToken((token) => token.replace("encrypted:", "")),
      "mock-microsoft-refresh-token"
    );

    const switchedBack = repository.activateDevTestProfile();
    assert.equal(switchedBack.isDevTestProfile, true);
    assert.equal(repository.getActiveRefreshToken(() => "unexpected"), null);
    assert.equal(
      inspectionDatabase.prepare("SELECT COUNT(*) AS count FROM auth_sessions WHERE is_active = 1").get().count,
      0
    );
  });
}
