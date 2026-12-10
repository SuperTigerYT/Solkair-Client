import { createHash, randomUUID } from "node:crypto";
import { link, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ModrinthProject } from "@solkair/launcher-core";

const API = "https://api.curseforge.com/v1";
const LIMIT = 256 * 1024 * 1024;

export class CurseForgeClient {
  constructor(private readonly key: () => string | undefined, private readonly fetcher: typeof fetch = fetch) {}

  configured(): boolean { return Boolean(this.key()?.trim()); }

  async search(query: string, version: string): Promise<ModrinthProject[]> {
    if (query.trim().length > 100 || !/^[A-Za-z0-9._-]{1,64}$/.test(version)) throw new Error("Invalid CurseForge search.");
    const url = new URL(`${API}/mods/search`);
    url.searchParams.set("gameId", "432");
    url.searchParams.set("classId", "6");
    url.searchParams.set("gameVersion", version);
    url.searchParams.set("modLoaderType", "4");
    url.searchParams.set("searchFilter", query.trim());
    url.searchParams.set("pageSize", "24");
    const body = await this.request(url);
    if (!isRecord(body) || !Array.isArray(body.data)) throw new Error("CurseForge returned invalid search results.");
    return body.data.map((item: unknown) => {
      if (!isRecord(item) || !Number.isSafeInteger(item.id) || typeof item.name !== "string" ||
          typeof item.summary !== "string" || typeof item.slug !== "string" || typeof item.downloadCount !== "number") {
        throw new Error("CurseForge returned an invalid project.");
      }
      return { projectId: String(item.id), title: item.name, description: item.summary, slug: item.slug, downloads: item.downloadCount };
    });
  }

  async install(projectId: string, version: string, gameDirectory: string): Promise<{ fileName: string }> {
    if (!/^[1-9]\d{0,14}$/.test(projectId) || !/^[A-Za-z0-9._-]{1,64}$/.test(version)) throw new Error("Invalid CurseForge project.");
    const url = new URL(`${API}/mods/${projectId}/files`);
    url.searchParams.set("gameVersion", version);
    url.searchParams.set("modLoaderType", "4");
    url.searchParams.set("pageSize", "20");
    const body = await this.request(url);
    if (!isRecord(body) || !Array.isArray(body.data) || !body.data.length) throw new Error("No compatible CurseForge files were found.");
    const file: unknown = body.data[0];
    if (!isRecord(file) || typeof file.fileName !== "string" || !/^[^<>:"/\\|?*\u0000-\u001f]+\.jar$/i.test(file.fileName) ||
        typeof file.downloadUrl !== "string" || !Array.isArray(file.hashes) ||
        typeof file.fileLength !== "number" || !Number.isSafeInteger(file.fileLength) || file.fileLength < 1 || file.fileLength > LIMIT) {
      throw new Error("CurseForge did not provide a downloadable compatible mod file.");
    }
    const hash = file.hashes.find((item: unknown) => isRecord(item) && item.algo === 1 && typeof item.value === "string");
    if (!isRecord(hash) || typeof hash.value !== "string" || !/^[0-9a-f]{40}$/i.test(hash.value)) {
      throw new Error("CurseForge did not provide a valid SHA-1 checksum.");
    }
    let download: URL;
    try { download = new URL(file.downloadUrl); } catch { throw new Error("CurseForge returned an invalid download URL."); }
    if (download.protocol !== "https:" || !["edge.forgecdn.net", "mediafilez.forgecdn.net"].includes(download.hostname) ||
        !/^\/files\/\d+\/\d+\//.test(download.pathname) ||
        download.username || download.password || download.port || download.search || download.hash) {
      throw new Error("CurseForge returned an untrusted download URL.");
    }
    download.hostname = "edge.forgecdn.net";
    const response = await this.fetcher(download, {
      headers: { "x-api-key": this.requireKey() }, redirect: "error", signal: AbortSignal.timeout(60000),
    });
    if (!response.ok || !response.body) throw new Error(`CurseForge download failed (HTTP ${response.status}).`);
    const reader = response.body.getReader();
    const chunks: Buffer[] = [];
    let size = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > LIMIT || size > file.fileLength) {
          await reader.cancel();
          throw new Error("CurseForge download exceeded its declared size.");
        }
        chunks.push(Buffer.from(value));
      }
    } finally { reader.releaseLock(); }
    const bytes = Buffer.concat(chunks, size);
    if (size !== file.fileLength || createHash("sha1").update(bytes).digest("hex") !== hash.value.toLowerCase()) {
      throw new Error("CurseForge download failed checksum verification.");
    }
    const directory = path.join(gameDirectory, "mods");
    await mkdir(directory, { recursive: true });
    const target = path.join(directory, file.fileName);
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, bytes, { flag: "wx" });
      await link(temporary, target);
    } finally { await rm(temporary, { force: true }); }
    return { fileName: file.fileName };
  }

  private requireKey(): string {
    const key = this.key()?.trim();
    if (!key) throw new Error("CurseForge requires a developer API key. Set CURSEFORGE_API_KEY before starting the launcher.");
    return key;
  }

  private async request(url: URL): Promise<unknown> {
    const response = await this.fetcher(url, {
      headers: { "x-api-key": this.requireKey(), Accept: "application/json" },
      redirect: "error", signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`CurseForge API request failed (HTTP ${response.status}).`);
    return response.json() as Promise<unknown>;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
