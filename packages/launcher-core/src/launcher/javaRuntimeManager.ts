import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { access, mkdir, readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import AdmZip = require("adm-zip");

const ADOPTIUM_API = "https://api.adoptium.net/v3/assets/latest";
const DOWNLOAD_HOSTS = new Set([
  "github.com",
  "objects.githubusercontent.com",
  "release-assets.githubusercontent.com",
]);
const MAX_RUNTIME_ARCHIVE_BYTES = 500 * 1024 * 1024;

interface AdoptiumPackage {
  link: string;
  checksum: string;
  size: number;
}

export interface InstalledJavaRuntime {
  major: number;
  javaPath: string;
}

export class JavaRuntimeManager {
  constructor(private readonly fetchImpl: typeof fetch = globalThis.fetch) {}

  async install(major: number, runtimeDirectory: string): Promise<InstalledJavaRuntime> {
    if (!Number.isInteger(major) || major < 8 || major > 99) {
      throw new Error("Java runtime major version must be between 8 and 99.");
    }
    if (process.platform !== "win32" || process.arch !== "x64") {
      throw new Error("Managed Java downloads currently support Windows 64-bit only.");
    }

    const installDirectory = path.join(runtimeDirectory, `temurin-${major}`);
    const existingExecutable = await findRuntimeExecutable(installDirectory);
    if (existingExecutable) return { major, javaPath: existingExecutable };

    const metadataUrl = new URL(`${ADOPTIUM_API}/${major}/hotspot`);
    metadataUrl.searchParams.set("architecture", "x64");
    metadataUrl.searchParams.set("image_type", "jre");
    metadataUrl.searchParams.set("os", "windows");
    metadataUrl.searchParams.set("vendor", "eclipse");
    const metadataResponse = await this.fetchImpl(metadataUrl, {
      headers: { Accept: "application/json" },
    });
    if (!metadataResponse.ok) {
      throw new Error(`Could not find a Java ${major} runtime (HTTP ${metadataResponse.status}).`);
    }
    const metadata: unknown = await metadataResponse.json();
    const packageInfo = readAdoptiumPackage(metadata);
    validateDownloadUrl(packageInfo.link);
    if (
      !/^[a-f0-9]{64}$/i.test(packageInfo.checksum) ||
      !Number.isSafeInteger(packageInfo.size) ||
      packageInfo.size <= 0 ||
      packageInfo.size > MAX_RUNTIME_ARCHIVE_BYTES
    ) {
      throw new Error("Adoptium returned invalid Java runtime package metadata.");
    }

    await mkdir(runtimeDirectory, { recursive: true });
    const temporaryId = randomUUID();
    const archivePath = path.join(runtimeDirectory, `.temurin-${major}-${temporaryId}.zip`);
    const stagingDirectory = path.join(runtimeDirectory, `.temurin-${major}-${temporaryId}`);
    try {
      const archiveResponse = await this.fetchImpl(packageInfo.link);
      if (!archiveResponse.ok || !archiveResponse.body) {
        throw new Error(`Could not download Java ${major} (HTTP ${archiveResponse.status}).`);
      }
      validateDownloadUrl(archiveResponse.url || packageInfo.link);
      const length = Number(archiveResponse.headers.get("content-length"));
      if (Number.isFinite(length) && length > MAX_RUNTIME_ARCHIVE_BYTES) {
        throw new Error("The Java runtime download exceeds the 500 MB safety limit.");
      }
      let downloadedBytes = 0;
      const byteLimit = new Transform({
        transform(chunk: Buffer, _encoding, callback) {
          downloadedBytes += chunk.length;
          if (downloadedBytes > MAX_RUNTIME_ARCHIVE_BYTES) {
            callback(new Error("The Java runtime download exceeds the 500 MB safety limit."));
            return;
          }
          callback(null, chunk);
        },
      });
      await pipeline(
        Readable.from(archiveResponse.body as unknown as AsyncIterable<Uint8Array>),
        byteLimit,
        createWriteStream(archivePath, { flags: "wx" })
      );
      if (downloadedBytes !== packageInfo.size) {
        throw new Error("Java runtime download size does not match Adoptium metadata.");
      }
      const checksum = await sha256File(archivePath);
      if (checksum.toLowerCase() !== packageInfo.checksum.toLowerCase()) {
        throw new Error("Java runtime checksum verification failed.");
      }

      const archive = new AdmZip(archivePath);
      validateArchiveEntries(archive.getEntries().map((entry) => entry.entryName));
      await mkdir(stagingDirectory, { recursive: true });
      archive.extractAllTo(stagingDirectory, true);
      const stagedExecutable = await findRuntimeExecutable(stagingDirectory);
      if (!stagedExecutable) throw new Error("The Java runtime archive does not contain java.exe.");

      try {
        await access(installDirectory);
        throw new Error(`A Java ${major} runtime folder already exists but is incomplete.`);
      } catch (error) {
        if (!isNodeError(error) || error.code !== "ENOENT") throw error;
      }
      await rename(stagingDirectory, installDirectory);
      return {
        major,
        javaPath: path.join(installDirectory, path.relative(stagingDirectory, stagedExecutable)),
      };
    } finally {
      await rm(archivePath, { force: true });
      await rm(stagingDirectory, { recursive: true, force: true });
    }
  }
}

export function getCompatibleRuntimeMajor(requiredMajor: number): number {
  if (!Number.isInteger(requiredMajor) || requiredMajor < 8 || requiredMajor > 99) {
    throw new Error(`Unsupported Minecraft Java requirement: ${requiredMajor}.`);
  }
  return requiredMajor === 16 ? 17 : requiredMajor;
}

function readAdoptiumPackage(value: unknown): AdoptiumPackage {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("Adoptium did not return a Java runtime package.");
  }
  const first = value[0];
  if (!isRecord(first) || !isRecord(first.binary) || !isRecord(first.binary.package)) {
    throw new Error("Adoptium returned invalid Java runtime metadata.");
  }
  const { link, checksum, size } = first.binary.package;
  if (typeof link !== "string" || typeof checksum !== "string" || typeof size !== "number") {
    throw new Error("Adoptium returned invalid Java runtime metadata.");
  }
  return { link, checksum, size };
}

async function findRuntimeExecutable(directory: string): Promise<string | undefined> {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return undefined;
    throw error;
  }

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      const nested = await findRuntimeExecutable(entryPath);
      if (nested) return nested;
    } else if (entry.isFile() && entry.name.toLowerCase() === "java.exe") {
      return entryPath;
    }
  }
  return undefined;
}

function validateArchiveEntries(entries: string[]): void {
  for (const entry of entries) {
    const normalized = entry.replace(/\\/g, "/");
    if (
      normalized.startsWith("/") ||
      /^[a-z]:/i.test(normalized) ||
      normalized.split("/").some((part) => part === "..")
    ) {
      throw new Error("Java runtime archive contains an unsafe path.");
    }
  }
}

function validateDownloadUrl(value: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Adoptium returned an invalid Java runtime download URL.");
  }
  if (url.protocol !== "https:" || !DOWNLOAD_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error("Adoptium returned a Java runtime URL from an untrusted host.");
  }
}

function sha256File(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
