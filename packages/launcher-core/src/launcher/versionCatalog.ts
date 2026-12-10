const VERSION_MANIFEST_URL =
  "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json";
const VERSION_CACHE_TTL_MS = 10 * 60 * 1000;
const APPROVED_DOWNLOAD_HOSTS = new Set([
  "launcher.mojang.com",
  "launchermeta.mojang.com",
  "libraries.minecraft.net",
  "piston-data.mojang.com",
  "piston-meta.mojang.com",
  "repo.maven.apache.org",
  "repo1.maven.org",
  "resources.download.minecraft.net",
  "s3.amazonaws.com",
]);

export interface MinecraftVersionSummary {
  id: string;
  type: string;
  releaseTime: string;
}

export interface MinecraftVersion extends MinecraftVersionSummary {
  url: string;
  metadata: Record<string, unknown>;
}

export function getMinecraftJavaMajor(version: MinecraftVersion): number {
  const javaVersion = version.metadata.javaVersion;
  if (
    isRecord(javaVersion) &&
    typeof javaVersion.majorVersion === "number" &&
    Number.isInteger(javaVersion.majorVersion) &&
    javaVersion.majorVersion >= 8 &&
    javaVersion.majorVersion <= 99
  ) {
    return javaVersion.majorVersion;
  }
  throw new Error(
    `Minecraft ${version.id} metadata does not declare a supported Java runtime version.`
  );
}

interface MinecraftVersionManifestEntry extends MinecraftVersionSummary {
  url: string;
}

interface CachedVersionManifest {
  expiresAt: number;
  versions: MinecraftVersionManifestEntry[];
}

export class MinecraftVersionCatalog {
  private cachedManifest: CachedVersionManifest | undefined;

  constructor(private readonly fetchImpl: typeof fetch = globalThis.fetch) {}

  async listVersions(): Promise<MinecraftVersionSummary[]> {
    const manifest = await this.getManifest();
    return manifest.versions.map(({ id, type, releaseTime }) => ({
      id,
      type,
      releaseTime,
    }));
  }

  async getVersion(versionId: string): Promise<MinecraftVersion> {
    if (!isSafeVersionId(versionId)) {
      throw new Error("Invalid Minecraft version identifier.");
    }

    const manifest = await this.getManifest();
    const version = manifest.versions.find((entry) => entry.id === versionId);
    if (!version) {
      throw new Error(`Minecraft version ${versionId} is not in the official version catalog.`);
    }

    const response = await this.fetchImpl(version.url, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(
        `Could not download Minecraft ${versionId} metadata (HTTP ${response.status}).`
      );
    }

    const metadata = await response.json() as unknown;
    if (!isRecord(metadata) || metadata.id !== versionId) {
      throw new Error(`Minecraft ${versionId} metadata is invalid.`);
    }
    validateMetadataUrls(metadata);

    return { ...version, metadata };
  }

  private async getManifest(): Promise<CachedVersionManifest> {
    if (this.cachedManifest && this.cachedManifest.expiresAt > Date.now()) {
      return this.cachedManifest;
    }

    const response = await this.fetchImpl(VERSION_MANIFEST_URL, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`Could not download the Minecraft version catalog (HTTP ${response.status}).`);
    }

    const manifest = await response.json() as unknown;
    if (!isRecord(manifest) || !Array.isArray(manifest.versions)) {
      throw new Error("The official Minecraft version catalog has an invalid format.");
    }

    const versions = manifest.versions.map((candidate): MinecraftVersionManifestEntry => {
      if (!isRecord(candidate)) {
        throw new Error("The official Minecraft version catalog contains an invalid entry.");
      }
      const { id, type, releaseTime, url } = candidate;
      if (
        typeof id !== "string" ||
        !isSafeVersionId(id) ||
        typeof type !== "string" ||
        typeof releaseTime !== "string" ||
        typeof url !== "string"
      ) {
        throw new Error("The official Minecraft version catalog contains an invalid entry.");
      }
      validateOfficialUrl(url);
      return { id, type, releaseTime, url };
    });

    const cachedManifest = {
      expiresAt: Date.now() + VERSION_CACHE_TTL_MS,
      versions,
    };
    this.cachedManifest = cachedManifest;
    return cachedManifest;
  }
}

function isSafeVersionId(value: string): boolean {
  return value !== "." && value !== ".." && /^[A-Za-z0-9._ -]+$/.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateMetadataUrls(value: unknown, path = "metadata"): void {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => validateMetadataUrls(entry, `${path}[${index}]`));
    return;
  }
  if (!isRecord(value)) return;

  for (const [key, entry] of Object.entries(value)) {
    if (key === "url" && typeof entry === "string") {
      validateOfficialUrl(entry);
    } else {
      validateMetadataUrls(entry, `${path}.${key}`);
    }
  }
}

function validateOfficialUrl(value: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Minecraft metadata contains an invalid download URL.");
  }
  if (url.protocol !== "https:" || !APPROVED_DOWNLOAD_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error(`Minecraft metadata contains an untrusted download host: ${url.hostname}.`);
  }
}
