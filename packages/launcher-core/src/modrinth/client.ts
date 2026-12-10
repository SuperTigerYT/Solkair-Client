import { createHash, randomUUID } from "node:crypto";
import { access, mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import AdmZip = require("adm-zip");

const API_BASE = "https://api.modrinth.com/v2";
const MODRINTH_DOWNLOAD_HOSTS = new Set(["cdn.modrinth.com"]);
const MAX_PROJECT_FILE_BYTES = 256 * 1024 * 1024;

export type ModrinthContentType = "mod" | "resourcepack" | "shader";

export interface ModrinthProject {
  projectId: string;
  title: string;
  description: string;
  slug: string;
  iconUrl?: string;
  downloads: number;
  author?: string;
  license?: string;
}

export interface ModrinthInstallResult {
  fileName: string;
  sizeBytes: number;
  type: ModrinthContentType;
}

interface ModrinthFile {
  filename: string;
  primary?: boolean;
  url: string;
  size?: number;
  hashes: Record<string, string>;
}

export class ModrinthClient {
  constructor(private readonly fetchImpl: typeof fetch = globalThis.fetch) {}

  async searchProjects(
    query: string,
    gameVersion: string,
    loader: string,
    contentType: ModrinthContentType = "mod"
  ): Promise<ModrinthProject[]> {
    const trimmedQuery = query.trim();
    if (trimmedQuery.length > 100) throw new Error("Search query must be 100 characters or fewer.");
    if (!/^[A-Za-z0-9._ -]{1,32}$/.test(gameVersion)) {
      throw new Error("Select a valid Minecraft version before searching Modrinth.");
    }
    if (contentType === "mod" && !["fabric", "forge", "neoforge", "quilt"].includes(loader)) {
      throw new Error("Choose a supported mod loader before searching for mods.");
    }

    const facets = [[`project_type:${contentType}`], [`versions:${gameVersion}`]];
    if (contentType === "mod") facets.push([`categories:${loader}`]);
    const url = new URL(`${API_BASE}/search`);
    url.searchParams.set("query", trimmedQuery);
    url.searchParams.set("facets", JSON.stringify(facets));
    url.searchParams.set("limit", "24");

    const response = await this.fetchImpl(url, {
      headers: { "User-Agent": "SolkairLauncher/1.0 (Modrinth content browser)" },
    });
    if (!response.ok) throw new Error(`Modrinth search failed (HTTP ${response.status}).`);
    const payload: unknown = await response.json();
    if (!isRecord(payload) || !Array.isArray(payload.hits)) {
      throw new Error("Modrinth returned an invalid search response.");
    }

    return payload.hits.map(parseProject);
  }

  async installProject(
    projectId: string,
    gameVersion: string,
    loader: string,
    gameDirectory: string,
    contentType: ModrinthContentType = "mod"
  ): Promise<ModrinthInstallResult> {
    return this.installRecursive(projectId, gameVersion, loader, gameDirectory, contentType, new Map(), undefined);
  }

  private async installRecursive(
    projectId: string,
    gameVersion: string,
    loader: string,
    gameDirectory: string,
    contentType: ModrinthContentType,
    visited: Map<string, string | undefined>,
    versionId: string | undefined
  ): Promise<ModrinthInstallResult> {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(projectId)) {
      throw new Error("Invalid Modrinth project identifier.");
    }
    if (!/^[A-Za-z0-9._ -]{1,32}$/.test(gameVersion)) {
      throw new Error("Select a valid Minecraft version before installing content.");
    }
    if (contentType === "mod" && !["fabric", "forge", "neoforge", "quilt"].includes(loader)) {
      throw new Error("Choose a supported mod loader before installing a mod.");
    }

    if (versionId !== undefined && !/^[A-Za-z0-9_-]{1,64}$/.test(versionId)) throw new Error("Invalid Modrinth dependency version.");
    const versionsUrl = versionId
      ? new URL(`${API_BASE}/version/${encodeURIComponent(versionId)}`)
      : new URL(`${API_BASE}/project/${encodeURIComponent(projectId)}/version`);
    if (!versionId) {
      versionsUrl.searchParams.set("game_versions", JSON.stringify([gameVersion]));
      if (contentType === "mod") versionsUrl.searchParams.set("loaders", JSON.stringify([loader]));
    }
    const versionsResponse = await this.fetchImpl(versionsUrl, {
      headers: { "User-Agent": "SolkairLauncher/1.0 (Modrinth content browser)" },
    });
    if (!versionsResponse.ok) {
      throw new Error(`Could not load compatible Modrinth files (HTTP ${versionsResponse.status}).`);
    }
    const versionPayload: unknown = await versionsResponse.json();
    const selectedVersion: unknown = versionId ? versionPayload : Array.isArray(versionPayload) ? versionPayload[0] : undefined;
    if (!isRecord(selectedVersion) || !Array.isArray(selectedVersion.files) ||
        (versionId && (selectedVersion.project_id !== projectId ||
          !Array.isArray(selectedVersion.game_versions) || !selectedVersion.game_versions.includes(gameVersion) ||
          !Array.isArray(selectedVersion.loaders) || !selectedVersion.loaders.includes(loader)))) {
      throw new Error("No compatible files were found for this Minecraft version and mod loader.");
    }

    if (contentType === "mod" && !visited.has(projectId)) {
      if (visited.size >= 100) throw new Error("Too many required mod dependencies.");
      visited.set(projectId, versionId ?? (typeof selectedVersion.id === "string" ? selectedVersion.id : undefined));
      if (selectedVersion.dependencies !== undefined && !Array.isArray(selectedVersion.dependencies)) {
        throw new Error("Modrinth returned invalid mod dependencies.");
      }
      for (const dependency of selectedVersion.dependencies ?? []) {
        if (!isRecord(dependency) || dependency.dependency_type !== "required") continue;
        if (dependency.version_id !== null && dependency.version_id !== undefined && typeof dependency.version_id !== "string") {
          throw new Error("A required mod dependency cannot be resolved automatically.");
        }
        const pinnedVersion = typeof dependency.version_id === "string" ? dependency.version_id : undefined;
        let dependencyProject = typeof dependency.project_id === "string" ? dependency.project_id : undefined;
        if (!dependencyProject && pinnedVersion) {
          if (!/^[A-Za-z0-9_-]{1,64}$/.test(pinnedVersion)) throw new Error("Invalid Modrinth dependency version.");
          const response = await this.fetchImpl(`${API_BASE}/version/${encodeURIComponent(pinnedVersion)}`, {
            headers: { "User-Agent": "SolkairLauncher/1.0 (Modrinth content browser)" },
          });
          if (!response.ok) throw new Error(`Could not resolve a required mod dependency (HTTP ${response.status}).`);
          const pinned: unknown = await response.json();
          if (isRecord(pinned) && typeof pinned.project_id === "string") dependencyProject = pinned.project_id;
        }
        if (!dependencyProject) throw new Error("A required mod dependency cannot be resolved automatically.");
        if (visited.has(dependencyProject)) {
          if (pinnedVersion && visited.get(dependencyProject) !== pinnedVersion) {
            throw new Error(`Conflicting required versions for Modrinth project ${dependencyProject}.`);
          }
        } else {
          await this.installRecursive(dependencyProject, gameVersion, loader, gameDirectory, "mod", visited, pinnedVersion);
        }
      }
    }
    const files = selectedVersion.files.map(parseFile);
    const file = files.find((candidate) => candidate.primary) ?? files[0];
    if (!file) throw new Error("Modrinth did not provide a downloadable content file.");
    const requiredExtension = contentType === "mod" ? ".jar" : ".zip";
    if (path.extname(file.filename).toLowerCase() !== requiredExtension) {
      throw new Error(`Modrinth returned a file that is not a ${requiredExtension} file.`);
    }
    validateDownloadUrl(file.url);
    if (file.size !== undefined && file.size > MAX_PROJECT_FILE_BYTES) {
      throw new Error("The selected Modrinth file exceeds the 256 MB safety limit.");
    }

    const downloadResponse = await this.fetchImpl(file.url, {
      headers: { "User-Agent": "SolkairLauncher/1.0 (Modrinth content browser)" },
    });
    if (!downloadResponse.ok || !downloadResponse.body) {
      throw new Error(`Could not download ${file.filename} (HTTP ${downloadResponse.status}).`);
    }
    validateDownloadUrl(downloadResponse.url || file.url);
    const contentLength = Number(downloadResponse.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > MAX_PROJECT_FILE_BYTES) {
      throw new Error("The selected Modrinth file exceeds the 256 MB safety limit.");
    }
    const bytes = await readResponseBody(downloadResponse, MAX_PROJECT_FILE_BYTES);
    verifyHash(bytes, file.hashes);

    if (contentType === "resourcepack") {
      const archive = new AdmZip(bytes);
      if (!archive.getEntry("pack.mcmeta")) {
        throw new Error("The downloaded file is not a valid Minecraft resource pack.");
      }
    }
    if (contentType === "shader") {
      const archive = new AdmZip(bytes);
      if (!archive.getEntries().some((entry) => /^shaders\/.+\.(?:vsh|fsh)$/i.test(entry.entryName))) {
        throw new Error("The downloaded file is not a valid shader pack.");
      }
    }

    const subdirectory = contentType === "mod" ? "mods" : contentType === "shader" ? "shaderpacks" : "resourcepacks";
    const destinationDirectory = path.join(gameDirectory, subdirectory);
    await mkdir(destinationDirectory, { recursive: true });
    const fileName = sanitizeFileName(file.filename);
    const intendedPath = path.join(destinationDirectory, fileName);
    if (contentType === "mod") {
      try {
        const existing = await stat(intendedPath);
        if (existing.isFile() && existing.size === bytes.length && (await readFile(intendedPath)).equals(bytes)) {
          return { fileName, sizeBytes: bytes.length, type: contentType };
        }
        throw new Error(`A different mod named ${fileName} already exists in this instance.`);
      } catch (error) {
        if (!isNodeError(error) || error.code !== "ENOENT") throw error;
      }
    }
    const destinationPath = contentType === "mod" ? intendedPath : await chooseAvailablePath(destinationDirectory, fileName);
    const temporaryPath = `${destinationPath}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryPath, bytes, { flag: "wx" });
      await rename(temporaryPath, destinationPath);
    } finally {
      await rm(temporaryPath, { force: true });
    }

    return { fileName: path.basename(destinationPath), sizeBytes: bytes.length, type: contentType };
  }
}

function parseProject(value: unknown): ModrinthProject {
  if (!isRecord(value)) throw new Error("Modrinth returned an invalid project.");
  const { project_id: projectId, title, description, slug, icon_url: iconUrl, downloads, author, license } = value;
  if (
    typeof projectId !== "string" ||
    typeof title !== "string" ||
    typeof description !== "string" ||
    typeof slug !== "string" ||
    typeof downloads !== "number"
  ) {
    throw new Error("Modrinth returned an invalid project.");
  }
  if (typeof iconUrl === "string") validateImageUrl(iconUrl);
  return {
    projectId,
    title,
    description,
    slug,
    ...(typeof iconUrl === "string" ? { iconUrl } : {}),
    downloads,
    ...(typeof author === "string" && author.trim() ? { author } : {}),
    ...(typeof license === "string" && license.trim() ? { license } : {}),
  };
}

function parseFile(value: unknown): ModrinthFile {
  if (!isRecord(value) || !isRecord(value.hashes)) {
    throw new Error("Modrinth returned an invalid file entry.");
  }
  const { filename, url, primary, size, hashes } = value;
  if (
    typeof filename !== "string" ||
    typeof url !== "string" ||
    (primary !== undefined && typeof primary !== "boolean") ||
    (size !== undefined && typeof size !== "number") ||
    !Object.values(hashes).every((hash) => typeof hash === "string")
  ) {
    throw new Error("Modrinth returned an invalid file entry.");
  }
  return {
    filename,
    url,
    ...(typeof primary === "boolean" ? { primary } : {}),
    ...(typeof size === "number" ? { size } : {}),
    hashes: hashes as Record<string, string>,
  };
}

function validateDownloadUrl(value: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Modrinth returned an invalid download URL.");
  }
  if (url.protocol !== "https:" || !MODRINTH_DOWNLOAD_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error("Modrinth returned a download URL from an untrusted host.");
  }
}

function validateImageUrl(value: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Modrinth returned an invalid project image URL.");
  }
  if (url.protocol !== "https:" || !["cdn.modrinth.com", "cdn-raw.modrinth.com"].includes(url.hostname)) {
    throw new Error("Modrinth returned a project image from an untrusted host.");
  }
}

function verifyHash(bytes: Buffer, hashes: Record<string, string>): void {
  const algorithm = typeof hashes.sha512 === "string"
    ? "sha512"
    : typeof hashes.sha1 === "string"
      ? "sha1"
      : undefined;
  if (!algorithm) throw new Error("Modrinth did not provide a supported file checksum.");
  const expected = hashes[algorithm].toLowerCase();
  const actual = createHash(algorithm).update(bytes).digest("hex");
  if (actual !== expected) throw new Error("Modrinth file checksum verification failed.");
}

async function readResponseBody(response: Response, maxBytes: number): Promise<Buffer> {
  if (!response.body) throw new Error("Modrinth returned an empty download.");
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new Error("The selected Modrinth file exceeds the 256 MB safety limit.");
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, totalBytes);
}

function sanitizeFileName(value: string): string {
  const name = path.basename(value).replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_");
  if (!name || name === "." || name === "..") throw new Error("Modrinth returned an invalid filename.");
  return name;
}

async function chooseAvailablePath(directory: string, fileName: string): Promise<string> {
  const extension = path.extname(fileName);
  const baseName = path.basename(fileName, extension);
  for (let suffix = 0; suffix < 1000; suffix += 1) {
    const candidate = path.join(
      directory,
      suffix === 0 ? fileName : `${baseName} (${suffix})${extension}`
    );
    try {
      await access(candidate);
    } catch (error) {
      if (isNodeError(error) && error.code === "ENOENT") return candidate;
      throw error;
    }
  }
  throw new Error("Could not choose a unique file name for the downloaded content.");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
