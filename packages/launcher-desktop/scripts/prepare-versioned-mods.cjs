const { createHash, randomUUID } = require("node:crypto");
const { copyFile, mkdir, readFile, rename, rm, writeFile } = require("node:fs/promises");
const path = require("node:path");
const { SOLKAIR_FABRIC_API_HASHES } = require("../../launcher-core/dist/launcher/solkairModInstaller.js");

const urls = {
  "1.21.11": "https://cdn.modrinth.com/data/P7dR8mSH/versions/aBAd8A8F/fabric-api-0.141.7%2B1.21.11.jar",
  "26.1": "https://cdn.modrinth.com/data/P7dR8mSH/versions/1Tj1Vv5F/fabric-api-0.155.4%2B26.1.2.jar",
  "26.2": "https://cdn.modrinth.com/data/P7dR8mSH/versions/cSTVVyPF/fabric-api-0.161.1%2B26.2.jar",
  "26.3": "https://cdn.modrinth.com/data/P7dR8mSH/versions/nhe4QKNC/fabric-api-0.169.0%2B26.3.jar",
  "26.4": "https://cdn.modrinth.com/data/P7dR8mSH/versions/QTMtwM7B/fabric-api-0.169.3%2B26.4.jar",
};
const output = path.resolve(__dirname, "..", "resources", "client", "versions");
const built = path.resolve(__dirname, "..", "..", "minecraft-client-mod-multiversion", "dist");
const limit = 256 * 1024 * 1024;
const sha512 = (bytes) => createHash("sha512").update(bytes).digest("hex");

async function prepare() {
  await mkdir(output, { recursive: true });
  for (const [version, url] of Object.entries(urls)) {
    const target = path.join(output, `fabric-api-${version}.jar`);
    let existing;
    try {
      existing = await readFile(target);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    if (existing && sha512(existing) !== SOLKAIR_FABRIC_API_HASHES[version]) {
      throw new Error(`Unexpected Fabric API file at ${target}; move it out before rebuilding.`);
    }
    if (!existing) {
      const response = await fetch(url, {
        headers: { "User-Agent": "SolkairLauncher/1.0 (Fabric API distribution)" },
        redirect: "error",
        signal: AbortSignal.timeout(60000),
      });
      if (!response.ok || !response.body) throw new Error(`Fabric API download failed for ${version} (HTTP ${response.status}).`);
      const chunks = [];
      let total = 0;
      for await (const chunk of response.body) {
        total += chunk.byteLength;
        if (total > limit) throw new Error(`Fabric API download for ${version} exceeds the size limit.`);
        chunks.push(Buffer.from(chunk));
      }
      const bytes = Buffer.concat(chunks, total);
      if (sha512(bytes) !== SOLKAIR_FABRIC_API_HASHES[version]) throw new Error(`Fabric API checksum mismatch for ${version}.`);
      const temporary = `${target}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporary, bytes, { flag: "wx" });
        await rename(temporary, target);
      } finally {
        await rm(temporary, { force: true });
      }
    }
    await copyFile(path.join(built, `solkairclient-${version}.jar`), path.join(output, `solkairclient-${version}.jar`));
    console.log(`Prepared client mod and verified Fabric API for ${version}.`);
  }
}

prepare().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
