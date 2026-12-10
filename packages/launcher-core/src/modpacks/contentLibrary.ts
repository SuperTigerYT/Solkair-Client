import AdmZip = require("adm-zip");
import { randomUUID } from "node:crypto";
import type { Dirent } from "node:fs";
import { constants } from "node:fs";
import { copyFile, mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { ModpackInstaller, type ModrinthManifest } from "./installer";

export interface InstalledModpack {
  id: string;
  name: string;
  versionId: string;
  minecraftVersion: string;
  modloader: string;
  installedAt: number;
}

export interface ImportedResourcePack {
  id: string;
  fileName: string;
  sizeBytes: number;
}

export interface ContentLibraryListing {
  modpacks: InstalledModpack[];
  resourcePacks: ImportedResourcePack[];
}

export type DroppedContentType = "mod" | "resourcepack";

const MODPACK_METADATA_FILE = ".solkair-modpack.json";
const RESOURCE_PACK_ID_PATTERN = /^[0-9a-f-]{36}$/i;

export class LauncherContentLibrary {
  private readonly modpacksDirectory: string;
  private readonly resourcePacksDirectory: string;
  private readonly installer: ModpackInstaller;

  constructor(
    private readonly rootDirectory: string,
    installer = new ModpackInstaller()
  ) {
    this.modpacksDirectory = path.join(rootDirectory, "modpacks");
    this.resourcePacksDirectory = path.join(rootDirectory, "resourcepacks");
    this.installer = installer;
  }

  async list(): Promise<ContentLibraryListing> {
    const [modpacks, resourcePacks] = await Promise.all([
      this.listModpacks(),
      this.listResourcePacks(),
    ]);
    return { modpacks, resourcePacks };
  }

  async installModpack(
    sourcePath: string,
    onProgress: (stage: string, percent: number) => void
  ): Promise<InstalledModpack> {
    if (path.extname(sourcePath).toLowerCase() !== ".mrpack") {
      throw new Error("Choose a Modrinth .mrpack file.");
    }

    const id = randomUUID();
    const stagingDirectory = path.join(this.modpacksDirectory, `.installing-${id}`);
    const instanceDirectory = path.join(this.modpacksDirectory, id);
    await mkdir(this.modpacksDirectory, { recursive: true });

    try {
      const manifest: ModrinthManifest = await this.installer.installMrpack(
        sourcePath,
        stagingDirectory,
        onProgress
      );
      const result: InstalledModpack = {
        id,
        name: manifest.name,
        versionId: manifest.versionId,
        minecraftVersion: manifest.dependencies.minecraft,
        modloader: getModloader(manifest.dependencies),
        installedAt: Date.now(),
      };

      await writeFile(
        path.join(stagingDirectory, MODPACK_METADATA_FILE),
        JSON.stringify(result, null, 2),
        { flag: "wx" }
      );
      await rename(stagingDirectory, instanceDirectory);
      return result;
    } finally {
      await rm(stagingDirectory, { recursive: true, force: true });
    }
  }

  async importResourcePack(sourcePath: string): Promise<ImportedResourcePack> {
    if (path.extname(sourcePath).toLowerCase() !== ".zip") {
      throw new Error("Choose a zipped resource pack (.zip).");
    }

    const archive = new AdmZip(sourcePath);
    if (!archive.getEntry("pack.mcmeta")) {
      throw new Error("This ZIP is not a resource pack: pack.mcmeta must be at the archive root.");
    }

    const originalFileName = path.basename(sourcePath);
    const safeFileName = sanitizeFileName(originalFileName);
    const id = randomUUID();
    const destinationName = `${id}__${safeFileName}`;
    const destinationPath = path.join(this.resourcePacksDirectory, destinationName);
    const stagingPath = `${destinationPath}.importing`;

    await mkdir(this.resourcePacksDirectory, { recursive: true });
    try {
      await copyFile(sourcePath, stagingPath);
      await rename(stagingPath, destinationPath);
    } finally {
      await rm(stagingPath, { force: true });
    }

    const file = await stat(destinationPath);
    return { id, fileName: originalFileName, sizeBytes: file.size };
  }

  async importDroppedContent(
    sourcePaths: string[],
    type: DroppedContentType,
    gameDirectory: string
  ): Promise<string[]> {
    if (sourcePaths.length === 0) throw new Error("Drop one or more files to import.");
    if (sourcePaths.length > 50) throw new Error("Import up to 50 files at a time.");
    const extension = type === "mod" ? ".jar" : ".zip";
    const destinationDirectory = path.join(gameDirectory, type === "mod" ? "mods" : "resourcepacks");
    const validatedFiles: Array<{ sourcePath: string; fileName: string }> = [];
    for (const sourcePath of sourcePaths) {
      if (path.extname(sourcePath).toLowerCase() !== extension) {
        throw new Error(`Choose only ${extension} ${type === "mod" ? "mods" : "resource packs"}.`);
      }
      const sourceStat = await stat(sourcePath);
      if (!sourceStat.isFile()) throw new Error("Dropped content must be regular files.");
      if (type === "resourcepack") {
        const archive = new AdmZip(sourcePath);
        if (!archive.getEntry("pack.mcmeta")) {
          throw new Error(`${path.basename(sourcePath)} is not a valid resource pack.`);
        }
      }
      validatedFiles.push({
        sourcePath,
        fileName: sanitizeFileName(path.basename(sourcePath)),
      });
    }

    await mkdir(destinationDirectory, { recursive: true });
    const imported: string[] = [];
    for (const { sourcePath, fileName } of validatedFiles) {
      const destinationPath = await copyWithoutOverwrite(
        sourcePath,
        destinationDirectory,
        fileName
      );
      imported.push(path.basename(destinationPath));
    }
    return imported;
  }

  private async listModpacks(): Promise<InstalledModpack[]> {
    const entries = await readDirectoryOrEmpty(this.modpacksDirectory);
    const modpacks: InstalledModpack[] = [];

    for (const entry of entries) {
      if (!entry.isDirectory() || !RESOURCE_PACK_ID_PATTERN.test(entry.name)) continue;
      const metadataPath = path.join(this.modpacksDirectory, entry.name, MODPACK_METADATA_FILE);
      let metadataText: string;
      try {
        metadataText = await readFile(metadataPath, "utf8");
      } catch (error) {
        if (isNodeError(error) && error.code === "ENOENT") continue;
        throw error;
      }

      const metadata: unknown = JSON.parse(metadataText);
      if (!isInstalledModpack(metadata) || metadata.id !== entry.name) {
        throw new Error(`Invalid launcher modpack metadata in ${entry.name}.`);
      }
      modpacks.push(metadata);
    }

    return modpacks.sort((left, right) => right.installedAt - left.installedAt);
  }

  private async listResourcePacks(): Promise<ImportedResourcePack[]> {
    const entries = await readDirectoryOrEmpty(this.resourcePacksDirectory);
    const resourcePacks: ImportedResourcePack[] = [];

    for (const entry of entries) {
      const separatorIndex = entry.name.indexOf("__");
      if (!entry.isFile() || separatorIndex < 0) continue;

      const id = entry.name.slice(0, separatorIndex);
      const fileName = entry.name.slice(separatorIndex + 2);
      if (!RESOURCE_PACK_ID_PATTERN.test(id) || !fileName.toLowerCase().endsWith(".zip")) continue;

      const file = await stat(path.join(this.resourcePacksDirectory, entry.name));
      resourcePacks.push({ id, fileName, sizeBytes: file.size });
    }

    return resourcePacks.sort((left, right) => left.fileName.localeCompare(right.fileName));
  }
}

function getModloader(dependencies: ModrinthManifest["dependencies"]): string {
  for (const key of ["fabric-loader", "forge", "neoforge", "quilt-loader"] as const) {
    if (dependencies[key]) return key.replace("-loader", "");
  }
  return "vanilla";
}

function sanitizeFileName(fileName: string): string {
  const sanitized = fileName
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "");
  if (!sanitized || sanitized === "." || sanitized === "..") {
    throw new Error("The resource pack filename is not valid.");
  }
  return sanitized;
}

async function copyWithoutOverwrite(
  sourcePath: string,
  destinationDirectory: string,
  fileName: string
): Promise<string> {
  const extension = path.extname(fileName);
  const baseName = path.basename(fileName, extension);
  for (let suffix = 0; suffix < 1000; suffix += 1) {
    const candidate = path.join(
      destinationDirectory,
      suffix === 0 ? fileName : `${baseName} (${suffix})${extension}`
    );
    try {
      await copyFile(sourcePath, candidate, constants.COPYFILE_EXCL);
      return candidate;
    } catch (error) {
      if (!isNodeError(error) || error.code !== "EEXIST") throw error;
    }
  }
  throw new Error(`Could not choose a unique name for ${fileName}.`);
}

async function readDirectoryOrEmpty(directory: string): Promise<Dirent[]> {
  try {
    return await readdir(directory, { withFileTypes: true, encoding: "utf8" });
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return [];
    throw error;
  }
}

function isInstalledModpack(value: unknown): value is InstalledModpack {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.name === "string" &&
    typeof record.versionId === "string" &&
    typeof record.minecraftVersion === "string" &&
    typeof record.modloader === "string" &&
    typeof record.installedAt === "number"
  );
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
