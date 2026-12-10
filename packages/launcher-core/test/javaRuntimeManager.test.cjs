const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { mkdtemp, readFile, rm } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const AdmZip = require("adm-zip");
const {
  getCompatibleRuntimeMajor,
  JavaRuntimeManager,
} = require("../dist/launcher/javaRuntimeManager.js");

test("downloads and checksum-verifies Java 25 for current Minecraft releases", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-java-runtime-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const archive = new AdmZip();
  archive.addFile("jdk-test/bin/java.exe", Buffer.from("test runtime executable"));
  const archiveBytes = archive.toBuffer();
  const checksum = createHash("sha256").update(archiveBytes).digest("hex");
  let requests = 0;
  const manager = new JavaRuntimeManager(async (input) => {
    requests += 1;
    if (String(input).includes("api.adoptium.net")) {
      return Response.json([{
        binary: {
          package: {
            link: "https://github.com/adoptium/temurin-test.zip",
            checksum,
            size: archiveBytes.length,
          },
        },
      }]);
    }
    return new Response(archiveBytes, {
      headers: { "content-length": String(archiveBytes.length) },
    });
  });

  const installed = await manager.install(25, directory);
  assert.equal(installed.major, 25);
  assert.match(installed.javaPath, /temurin-25.*java\.exe$/i);
  assert.equal(await readFile(installed.javaPath, "utf8"), "test runtime executable");
  const cached = await manager.install(25, directory);
  assert.equal(cached.javaPath, installed.javaPath);
  assert.equal(requests, 2);
});

test("uses a compatible Java 17 runtime for Minecraft metadata requiring Java 16", () => {
  assert.equal(getCompatibleRuntimeMajor(16), 17);
  assert.equal(getCompatibleRuntimeMajor(25), 25);
  assert.throws(() => getCompatibleRuntimeMajor(7), /Unsupported Minecraft Java requirement/);
});

test("rejects Java runtime downloads from untrusted hosts", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-java-untrusted-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const manager = new JavaRuntimeManager(async () => Response.json([{
    binary: {
      package: {
        link: "https://attacker.example/runtime.zip",
        checksum: "0".repeat(64),
        size: 10,
      },
    },
  }]));
  await assert.rejects(manager.install(17, directory), /untrusted host/);
});

test("rejects unsafe Java archive paths before extraction", async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-java-zip-slip-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const archive = new AdmZip();
  archive.addFile("C:/outside.txt", Buffer.from("unsafe"));
  const archiveBytes = archive.toBuffer();
  const checksum = createHash("sha256").update(archiveBytes).digest("hex");
  const manager = new JavaRuntimeManager(async (input) => {
    if (String(input).includes("api.adoptium.net")) {
      return Response.json([{
        binary: {
          package: {
            link: "https://github.com/adoptium/temurin-test.zip",
            checksum,
            size: archiveBytes.length,
          },
        },
      }]);
    }
    return new Response(archiveBytes);
  });
  await assert.rejects(manager.install(21, directory), /unsafe path/);
});
