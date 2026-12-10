const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { mkdtemp, readFile, rm } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { PassThrough } = require("node:stream");
const { test } = require("node:test");
const { GameLauncher } = require("../dist/launcher/runner.js");

class MockChildProcess extends EventEmitter {
  constructor() {
    super();
    this.stdin = new PassThrough();
    this.stdout = new PassThrough();
    this.stderr = new PassThrough();
    this.exitCode = null;
    this.signalCode = null;
    this.pid = 1234;
  }
}

class TestGameLauncher extends GameLauncher {
  async launch(options) {
    this.options = options;
    this.emit("progress", { type: "assets", task: 3, total: 10 });
    const child = new MockChildProcess();
    setImmediate(() => child.emit("spawn"));
    return child;
  }
}

test("writes a pinned Fabric profile and launches the isolated instance with it", async (t) => {
  const gameDirectory = await mkdtemp(path.join(os.tmpdir(), "solkair-fabric-launch-"));
  t.after(() => rm(gameDirectory, { recursive: true, force: true }));
  const launcher = new TestGameLauncher();
  const version = { id: "1.21.4", type: "release", metadata: { id: "1.21.4" } };
  const fabricProfile = {
    id: "fabric-loader-0.16.10-1.21.4", inheritsFrom: "1.21.4",
    mainClass: "net.fabricmc.loader.impl.launch.knot.KnotClient",
    libraries: [{ name: "net.fabricmc:fabric-loader:0.16.10", url: "https://maven.fabricmc.net/" }],
    arguments: { game: [], jvm: ["-Dfabric.test=true"] },
  };
  const context = { gameDirectory, version, fabricProfile, jvmArgs: ["-Dbridge=enabled"],
    minRamMb: 2048, maxRamMb: 4096,
    auth: { accessToken: "test", uuid: "0123456789abcdef0123456789abcdef", name: "Player" } };
  await launcher.launchInstance(context, () => {}, () => {});
  assert.equal(launcher.options.version.custom, fabricProfile.id);
  assert.equal(launcher.options.root, gameDirectory);
  assert.deepEqual(launcher.options.customArgs, ["-Dfabric.test=true", "-Dbridge=enabled"]);
  assert.deepEqual(JSON.parse(await readFile(path.join(gameDirectory, "versions", fabricProfile.id, `${fabricProfile.id}.json`), "utf8")), fabricProfile);
  await assert.rejects(launcher.launchInstance({ ...context, fabricProfile: { ...fabricProfile, inheritsFrom: "1.20.1" } }, () => {}, () => {}), /does not match/);
});

test("MCLC constructs a Fabric launch using the custom profile and vanilla game arguments", async (t) => {
  const Handler = require("minecraft-launcher-core/components/handler");
  const original = {};
  const replacements = {
    checkJava: async () => ({ run: true }),
    getNatives: async () => "natives",
    getJar: async function () {
      const { writeFile } = require("node:fs/promises");
      await writeFile(this.options.mcPath, "fixture");
    },
    getAssets: async () => {},
    downloadToDirectory: async (_directory, libraries) => libraries.map((item) => item.name),
  };
  for (const [key, value] of Object.entries(replacements)) {
    original[key] = Handler.prototype[key];
    Handler.prototype[key] = value;
  }
  t.after(() => { for (const [key, value] of Object.entries(original)) Handler.prototype[key] = value; });
  const gameDirectory = await mkdtemp(path.join(os.tmpdir(), "solkair-real-fabric-"));
  t.after(() => rm(gameDirectory, { recursive: true, force: true }));
  class CapturingLauncher extends GameLauncher {
    startMinecraft(args) {
      this.captured = args;
      const child = new MockChildProcess();
      setImmediate(() => child.emit("spawn"));
      return child;
    }
  }
  const launcher = new CapturingLauncher();
  const fabricProfile = {
    id: "fabric-loader-0.16.10-1.21.4", inheritsFrom: "1.21.4",
    mainClass: "net.fabricmc.loader.impl.launch.knot.KnotClient",
    libraries: [{ name: "net.fabricmc:fabric-loader:0.16.10", url: "https://maven.fabricmc.net/" }],
    arguments: { game: [], jvm: ["-Dfabric.test=true"] },
  };
  await launcher.launchInstance({
    gameDirectory,
    version: { id: "1.21.4", type: "release", metadata: {
      id: "1.21.4", assets: "1.21", libraries: [],
      arguments: { game: ["--username", "${auth_player_name}", "--version", "${version_name}", "--gameDir", "${game_directory}", "--accessToken", "${auth_access_token}", "--assetsDir", "${assets_root}", "--assetIndex", "${assets_index_name}"] },
    } },
    fabricProfile, minRamMb: 2048, maxRamMb: 4096,
    auth: { accessToken: "test", uuid: "0123456789abcdef0123456789abcdef", name: "Player" },
  }, () => {}, () => {});
  assert.ok(launcher.captured.includes(fabricProfile.mainClass));
  assert.ok(launcher.captured.includes("-Dfabric.test=true"));
  assert.ok(launcher.captured.some((arg) => arg.includes("net.fabricmc:fabric-loader:0.16.10")));
  assert.ok(launcher.captured.includes("Player"));
  assert.ok(launcher.captured.includes(gameDirectory));
});

test("launch installs official version metadata and passes the selected version to MCLC", async () => {
  const gameDirectory = await mkdtemp(path.join(os.tmpdir(), "solkair-game-launch-"));
  const launcher = new TestGameLauncher();
  const progressEvents = [];
  const version = {
    id: "26.3",
    type: "release",
    releaseTime: "2026-03-01T00:00:00+00:00",
    url: "https://piston-meta.mojang.com/versions/26.3.json",
    metadata: {
      id: "26.3",
      downloads: {
        client: { url: "https://launcher.mojang.com/downloads/26.3.jar" },
      },
    },
  };

  try {
    const child = await launcher.launchInstance(
      {
        gameDirectory,
        version,
        server: { address: "play.example.net", port: 25566 },
        minRamMb: 2048,
        maxRamMb: 4096,
        auth: {
          accessToken: "test-access-token",
          uuid: "0123456789abcdef0123456789abcdef",
          name: "SolkairTester",
        },
      },
      () => {},
      (stage, current, total) => progressEvents.push({ stage, current, total })
    );

    const savedMetadata = JSON.parse(await readFile(
      path.join(gameDirectory, "versions", "26.3", "26.3.json"),
      "utf8"
    ));
    assert.deepEqual(savedMetadata, version.metadata);
    assert.equal(launcher.options.version.number, "26.3");
    assert.equal(launcher.options.version.type, "release");
    assert.equal(launcher.options.authorization.meta.type, "msa");
    assert.equal(launcher.options.root, gameDirectory);
    assert.deepEqual(launcher.options.quickPlay, {
      type: "multiplayer",
      identifier: "play.example.net:25566",
    });
    assert.deepEqual(progressEvents, [{ stage: "assets", current: 3, total: 10 }]);
    assert.ok(child);
  } finally {
    await rm(gameDirectory, { recursive: true, force: true });
  }
});

test("game launcher reports a missing Java runtime instead of a false successful launch", async () => {
  class MissingJavaLauncher extends GameLauncher {
    async launch() {
      const child = new MockChildProcess();
      setImmediate(() => {
        const error = new Error("spawn java ENOENT");
        error.code = "ENOENT";
        child.emit("error", error);
      });

      test("game launcher uses legacy server quick play for pre-1.20 and historical versions", async (t) => {
        const gameDirectory = await mkdtemp(path.join(os.tmpdir(), "solkair-game-legacy-"));
        t.after(() => rm(gameDirectory, { recursive: true, force: true }));
        const launcher = new TestGameLauncher();
        await launcher.launchInstance(
          {
            gameDirectory,
            version: {
              id: "1.19.4",
              type: "release",
              releaseTime: "2023-03-14T00:00:00Z",
              url: "https://piston-meta.mojang.com/versions/1.19.4.json",
              metadata: { id: "1.19.4" },
            },
            server: { address: "2001:db8::1", port: 25565 },
            minRamMb: 2048,
            maxRamMb: 4096,
            auth: {
              accessToken: "test-access-token",
              uuid: "0123456789abcdef0123456789abcdef",
              name: "SolkairTester",
            },
          },
          () => {},
          () => {}
        );
        assert.deepEqual(launcher.options.quickPlay, {
          type: "legacy",
          identifier: "[2001:db8::1]",
        });

        await launcher.launchInstance(
          {
            gameDirectory,
            version: {
              id: "b1.8.1",
              type: "old_beta",
              releaseTime: "2011-09-15T00:00:00Z",
              url: "https://piston-meta.mojang.com/versions/b1.8.1.json",
              metadata: { id: "b1.8.1" },
            },
            server: { address: "play.example.net", port: 25565 },
            minRamMb: 2048,
            maxRamMb: 4096,
            auth: {
              accessToken: "test-access-token",
              uuid: "0123456789abcdef0123456789abcdef",
              name: "SolkairTester",
            },
          },
          () => {},
          () => {}
        );
        assert.equal(launcher.options.quickPlay.type, "legacy");
      });
      return child;
    }
  }

  const gameDirectory = await mkdtemp(path.join(os.tmpdir(), "solkair-game-launch-"));
  const launcher = new MissingJavaLauncher();
  const version = {
    id: "26.3",
    type: "release",
    releaseTime: "2026-03-01T00:00:00+00:00",
    url: "https://piston-meta.mojang.com/versions/26.3.json",
    metadata: { id: "26.3" },
  };

  try {
    await assert.rejects(
      launcher.launchInstance(
        {
          gameDirectory,
          version,
          minRamMb: 2048,
          maxRamMb: 4096,
          auth: {
            accessToken: "test-access-token",
            uuid: "0123456789abcdef0123456789abcdef",
            name: "SolkairTester",
          },
        },
        () => {},
        () => {}
      ),
      /Java was not found/
    );
  } finally {
    await rm(gameDirectory, { recursive: true, force: true });
  }
});
