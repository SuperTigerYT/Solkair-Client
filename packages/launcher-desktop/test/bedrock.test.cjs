const assert = require("node:assert/strict");
const { test } = require("node:test");
const { BedrockIntegration } = require("../dist-electron/bedrock.js");

test("detects and requests launch of the registered Minecraft for Windows app", async () => {
  const calls = [];
  const appId = "Microsoft.MinecraftUWP_8wekyb3d8bbwe!App";
  const integration = new BedrockIntegration("win32", async (file, args) => {
    calls.push({ file, args });
    return file === "powershell.exe" ? appId : "";
  });
  assert.equal(await integration.isInstalled(), true);
  await integration.launch();
  assert.deepEqual(calls.at(-1), {
    file: "explorer.exe",
    args: [`shell:AppsFolder\\${appId}`],
  });
});

test("does not launch if Bedrock is missing or the registered app ID is invalid", async () => {
  const missing = new BedrockIntegration("win32", async () => "");
  assert.equal(await missing.isInstalled(), false);
  await assert.rejects(missing.launch(), /not installed/);
  const invalid = new BedrockIntegration("win32", async () => "unexpected-app");
  await assert.rejects(invalid.isInstalled(), /invalid application identifier/);
  await assert.rejects(new BedrockIntegration("linux").isInstalled(), /only available on Windows/);
});
