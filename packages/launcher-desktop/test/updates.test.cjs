const assert = require("node:assert/strict");
const { test } = require("node:test");
const { UpdateService } = require("../dist-electron/updates.js");

test("checks automatically without downloading and requires approval before install", async () => {
  const calls = [];
  const updater = {
    checkForUpdates: async () => ({ isUpdateAvailable: true, updateInfo: { version: "0.2.0" } }),
    downloadUpdate: async () => { calls.push("download"); return ["installer.exe"]; },
    quitAndInstall: (...args) => { calls.push(args); },
  };
  const service = new UpdateService(updater);
  const states = [];
  service.subscribe((state) => states.push(state.status));
  await service.check();
  assert.deepEqual(service.getSnapshot(), { status: "available", version: "0.2.0", error: null });
  assert.deepEqual(calls, []);
  assert.throws(() => service.install(), /No update/);
  await service.download();
  assert.equal(service.getSnapshot().status, "ready");
  service.install();
  assert.deepEqual(calls, ["download", [false, true]]);
  assert.deepEqual(states, ["checking", "available", "downloading", "ready"]);
});

test("reports unconfigured and failed updates without success-shaped results", async () => {
  await assert.rejects(new UpdateService(null).check(), /not configured/);
  const service = new UpdateService({
    checkForUpdates: async () => { throw new Error("offline"); },
    downloadUpdate: async () => [],
    quitAndInstall: () => { throw new Error("unexpected install"); },
  });
  await assert.rejects(service.check(), /offline/);
  assert.deepEqual(service.getSnapshot(), { status: "error", version: null, error: "offline" });
});

test("rejects overlapping checks and empty downloads", async () => {
  let resolveCheck;
  const service = new UpdateService({
    checkForUpdates: () => new Promise((resolve) => { resolveCheck = resolve; }),
    downloadUpdate: async () => [],
    quitAndInstall: () => {},
  });
  const checking = service.check();
  await assert.rejects(service.check(), /already in progress/);
  resolveCheck({ isUpdateAvailable: true, updateInfo: { version: "0.2.0" } });
  await checking;
  await assert.rejects(service.download(), /did not download/);
  assert.equal(service.getSnapshot().status, "error");
});
