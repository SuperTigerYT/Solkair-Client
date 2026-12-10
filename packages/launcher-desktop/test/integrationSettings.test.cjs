const assert = require("node:assert/strict");
const { mkdtemp, rmdir, unlink, writeFile } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const {
  DEFAULT_DISCORD_APPLICATION_ID,
  DEFAULT_SPOTIFY_CLIENT_ID,
  readIntegrationSettings,
} = require("../dist-electron/integrationSettings.js");

test("uses built-in IDs when saved IDs are blank, without changing existing IDs", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-integrations-"));
  const file = path.join(directory, "integrations.json");
  try {
    await writeFile(file, JSON.stringify({ discordApplicationId: "", spotifyClientId: "  " }));
    assert.deepEqual(await readIntegrationSettings(file), {
      discordApplicationId: DEFAULT_DISCORD_APPLICATION_ID,
      spotifyClientId: DEFAULT_SPOTIFY_CLIENT_ID,
    });

    await writeFile(file, JSON.stringify({ discordApplicationId: "123", spotifyClientId: "custom-client-id" }));
    assert.deepEqual(await readIntegrationSettings(file), {
      discordApplicationId: "123",
      spotifyClientId: "custom-client-id",
    });
  } finally {
    await unlink(file);
    await rmdir(directory);
  }
});
