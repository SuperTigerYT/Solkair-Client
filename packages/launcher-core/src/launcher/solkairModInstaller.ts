import { createHash, randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { copyFile, lstat, mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import AdmZip = require("adm-zip");

export const SOLKAIR_FABRIC_API_HASHES: Readonly<Record<string, string>> = {
  "1.21.11": "23758d496268e905b228311dd61fe1c5409323f5ae703d618bce47f50553d1bd882aec218a831079ebf98702646a5f1e12a2c50746a6a1e04c0ddccd8f267487",
  "26.1": "db6bf7e28e8f1fb26bcd17408f82f747f61556b77a4b2635aa67fb22815523dba1bdfd1e05d8be126c154a4dc3e9988ab56adbdf06481a7d3168289981e3c60b",
  "26.2": "621b358bee5b9ffd09d70f8a540d78a2383bd3accff0345b1adb9596ea6364fd55aa420ee7624375b2904423e0bcca71c7e5f5776c29fcc1bf8a7a0495b55444",
  "26.3": "de3cf06d71059aeaf57f8e24ef32ca32316ef0d97b499998797807c30d87509868dad221d752658d50f0a4940342cd4dbe11ded3aa7a04b8c9c3c2c2c86b6772",
  "26.4": "4c9ff353ab454881448714bbbeceff68578822fb18455b6f2cd980ab43b3398b00a4bae06957c7f9bdc9ae3b800f27968530100f810eb194cb45cb32245b2f55",
};

const MAX_JAR_BYTES = 256 * 1024 * 1024;
const managedName = (type: "client" | "api", version: string): string =>
  `solkair-managed-${type}-${version}.jar`;
const assetName = (type: "client" | "api", version: string): string =>
  `${type === "client" ? "solkairclient" : "fabric-api"}-${version}.jar`;

interface JarMetadata {
  id: string;
  minecraft: unknown;
}

async function readJar(file: string): Promise<{ bytes: Buffer; metadata: JarMetadata | null }> {
  const info = await lstat(file);
  if (!info.isFile() || info.size > MAX_JAR_BYTES) {
    throw new Error(`Cannot safely inspect mod file: ${file}`);
  }
  const bytes = await readFile(file);
  let zip: AdmZip;
  try {
    zip = new AdmZip(bytes);
  } catch (error) {
    throw new Error(`Cannot read mod archive ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const entry = zip.getEntry("fabric.mod.json");
  if (!entry) return { bytes, metadata: null };
  if (entry.header.size > 1024 * 1024) throw new Error(`Mod metadata is too large: ${file}`);
  let value: unknown;
  try {
    value = JSON.parse(entry.getData().toString("utf8")) as unknown;
  } catch (error) {
    throw new Error(`Invalid Fabric metadata in ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (typeof value !== "object" || value === null || Array.isArray(value) || typeof (value as { id?: unknown }).id !== "string") {
    throw new Error(`Invalid Fabric metadata in ${file}.`);
  }
  const record = value as { id: string; depends?: { minecraft?: unknown } };
  return { bytes, metadata: { id: record.id, minecraft: record.depends?.minecraft } };
}

function hash(bytes: Buffer): string {
  return createHash("sha512").update(bytes).digest("hex");
}

function compareVersions(left: string, right: string): number {
  const a = left.split(".").map(Number);
  const b = right.split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference) return Math.sign(difference);
  }
  return 0;
}

function matchesMinecraftRange(version: string, range: unknown): boolean {
  if (Array.isArray(range)) return range.some((item) => matchesMinecraftRange(version, item));
  if (typeof range !== "string") return false;
  if (range === "*") return true;
  return range.trim().split(/\s+/).every((part) => {
    const match = /^(>=|<=|>|<|=|~)?(\d+(?:\.\d+){0,2})(-)?$/.exec(part);
    if (!match) return false;
    const [, operator = "=", target, prereleaseBoundary] = match;
    const comparison = compareVersions(version, target);
    if (operator === ">=") return comparison >= 0;
    if (operator === "<=") return comparison < 0 || (comparison === 0 && !prereleaseBoundary);
    if (operator === ">") return comparison > 0 || (comparison === 0 && Boolean(prereleaseBoundary));
    if (operator === "<") return comparison < 0;
    if (operator === "~") {
      const components = target.split(".");
      const actual = version.split(".");
      const prefixLength = components.length >= 2 ? 2 : 1;
      return comparison >= 0 && components.slice(0, prefixLength).every((value, i) => value === actual[i]);
    }
    return comparison === 0 && !prereleaseBoundary;
  });
}

export async function installSolkairFabricMods(
  gameDirectory: string,
  resourceDirectory: string,
  version: string,
  loaderVersion: string,
  apiHashes: Readonly<Record<string, string>> = SOLKAIR_FABRIC_API_HASHES
): Promise<void> {
  const versions = Object.keys(apiHashes);
  const supported = Object.prototype.hasOwnProperty.call(apiHashes, version);
  if (supported && (!/^\d+(?:\.\d+){1,2}$/.test(loaderVersion) || compareVersions(loaderVersion, "0.20.1") < 0)) {
    throw new Error("Solkair's client mod requires Fabric Loader 0.20.1 or later. Update this instance's loader.");
  }

  const modsDirectory = path.join(gameDirectory, "mods");
  await mkdir(modsDirectory, { recursive: true });
  const ledgerPath = path.join(gameDirectory, ".solkair-managed-mods.json");
  let ledger: Record<string, string[]> = {};
  try {
    const parsed: unknown = JSON.parse(await readFile(ledgerPath, "utf8"));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed) ||
        Object.entries(parsed).some(([name, hashes]) =>
          !/^solkair-managed-(client|api)-\d+(?:\.\d+){1,2}\.jar$/.test(name) ||
          !Array.isArray(hashes) || hashes.some((value: unknown) =>
            typeof value !== "string" || !/^[a-f0-9]{128}$/.test(value)))) {
      throw new Error("Invalid managed mod ledger.");
    }
    ledger = parsed as Record<string, string[]>;
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
      throw new Error(`Cannot read managed mod ledger ${ledgerPath}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const assets = new Map<string, { path: string; bytes: Buffer }>();
  for (const candidate of versions) {
    for (const type of ["client", "api"] as const) {
      const source = path.join(resourceDirectory, assetName(type, candidate));
      try {
        const jar = await readJar(source);
        if (jar.metadata?.id !== (type === "client" ? "solkairclient" : "fabric-api") ||
            (type === "client" && jar.metadata.minecraft !== candidate) ||
            (type === "api" && hash(jar.bytes) !== apiHashes[candidate])) {
          throw new Error(`Invalid bundled ${type} mod for Minecraft ${candidate}.`);
        }
        assets.set(managedName(type, candidate), { path: source, bytes: jar.bytes });
      } catch (error) {
        if (supported || !(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
      }
    }
  }
  const desiredClient = managedName("client", version);
  const desiredApi = managedName("api", version);
  const desiredClientAsset = assets.get(desiredClient);
  const desiredApiAsset = assets.get(desiredApi);
  if (supported && (!desiredClientAsset || !desiredApiAsset)) throw new Error(`Missing Solkair mod resources for Minecraft ${version}.`);
  let clientPresent = false;
  let apiPresent = false;
  const remove: Array<{ file: string; expected: Buffer }> = [];

  for (const item of await readdir(modsDirectory, { withFileTypes: true })) {
    if (!item.name.toLowerCase().endsWith(".jar")) continue;
    if (!supported && !item.name.startsWith("solkair-managed-")) continue;
    const file = path.join(modsDirectory, item.name);
    const jar = await readJar(file);
    const asset = assets.get(item.name);
    if (item.name.startsWith("solkair-managed-") && !asset) {
      throw new Error(`Unrecognized Solkair-managed mod ${item.name}; move it out of the mods folder before launching.`);
    }
    if (asset) {
      const currentHash = hash(jar.bytes);
      if (!jar.bytes.equals(asset.bytes) && !ledger[item.name]?.includes(currentHash)) {
        throw new Error(`Managed mod ${item.name} was modified; move it out of the mods folder before launching.`);
      }
      if (!jar.bytes.equals(asset.bytes)) {
        remove.push({ file, expected: jar.bytes });
        continue;
      }
      if (supported && item.name === desiredClient) {
        if (clientPresent) throw new Error("Multiple Solkair client mods are installed; keep only one copy.");
        clientPresent = true;
      }
      else if (supported && item.name === desiredApi) {
        if (apiPresent) throw new Error("Multiple Fabric API mods are installed; keep only one compatible copy.");
        apiPresent = true;
      }
      else remove.push({ file, expected: asset.bytes });
      continue;
    }
    if (!supported || !jar.metadata) continue;
    if (jar.metadata.id === "solkairclient" || jar.metadata.id === "solkair_client") {
      if (jar.metadata.id === "solkairclient" && desiredClientAsset && jar.bytes.equals(desiredClientAsset.bytes) && !clientPresent) {
        clientPresent = true;
        continue;
      }
      throw new Error(`Another Solkair mod (${item.name}) is already installed. Move it out of the mods folder before launching.`);
    }
    if (jar.metadata.id === "fabric-api") {
      if (!matchesMinecraftRange(version, jar.metadata.minecraft)) {
        throw new Error(`The installed Fabric API (${item.name}) is not known to support Minecraft ${version}.`);
      }
      if (apiPresent) throw new Error("Multiple Fabric API mods are installed; keep only one compatible copy.");
      apiPresent = true;
    }
  }

  if (supported && desiredClientAsset && desiredApiAsset) {
    for (const [name, asset] of [[desiredClient, desiredClientAsset], [desiredApi, desiredApiAsset]] as const) {
      const assetHash = hash(asset.bytes);
      if (!ledger[name]?.includes(assetHash)) ledger[name] = [...(ledger[name] ?? []), assetHash];
    }
    const temporary = `${ledgerPath}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, JSON.stringify(ledger), { flag: "wx" });
      await rename(temporary, ledgerPath);
    } finally {
      await unlink(temporary).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
      });
    }
  }
  for (const item of remove) {
    const current = await readJar(item.file);
    if (!current.bytes.equals(item.expected)) throw new Error(`Managed mod changed while preparing launch: ${item.file}`);
    await unlink(item.file);
  }
  if (supported && desiredClientAsset && desiredApiAsset) {
    if (!clientPresent) await copyFile(desiredClientAsset.path, path.join(modsDirectory, desiredClient), constants.COPYFILE_EXCL);
    if (!apiPresent) await copyFile(desiredApiAsset.path, path.join(modsDirectory, desiredApi), constants.COPYFILE_EXCL);
  }
}
