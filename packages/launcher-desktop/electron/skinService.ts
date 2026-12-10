import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export type SkinModel = "classic" | "slim";
export interface PlayerSkin {
  uuid: string;
  model: SkinModel;
  dataUrl: string;
  capeDataUrl: string | null;
}

export interface SkinOverlay {
  id: string;
  name: string;
  dataUrl: string;
  enabled: boolean;
  opacity: number;
}

export type ValidateSkinPng = (data: Buffer, allowLegacy?: boolean) => void;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_LAYERS = 16;

export class SkinService {
  private queue: Promise<void> = Promise.resolve();
  private skinQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly directory: string,
    private readonly validatePng: ValidateSkinPng,
    private readonly fetcher: typeof fetch = fetch,
    private readonly validateCape: (data: Buffer) => void = () => { throw new Error("Cape validation is unavailable."); }
  ) {}

  async getSkin(uuid: string, forceRefresh = false, username?: string): Promise<PlayerSkin> {
    const result = this.skinQueue.then(() => this.loadSkin(uuid, forceRefresh, username));
    this.skinQueue = result.then(() => undefined, () => undefined);
    return result;
  }

  private async loadSkin(uuid: string, forceRefresh: boolean, username?: string): Promise<PlayerSkin> {
    if (!uuid && username) {
      if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) throw new Error("The Minecraft username is invalid.");
      const lookup = await this.fetcher(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(username)}`, {
        signal: AbortSignal.timeout(15000), redirect: "error",
      });
      if (!lookup.ok) throw new Error(`Minecraft username lookup failed (HTTP ${lookup.status}).`);
      const profile: unknown = JSON.parse((await readLimited(lookup, 256 * 1024)).toString("utf8"));
      if (!isRecord(profile) || typeof profile.id !== "string") throw new Error("Mojang returned an invalid player UUID.");
      uuid = profile.id;
    }
    const id = uuid.replace(/-/g, "").toLowerCase();
    if (!/^[0-9a-f]{32}$/.test(id)) throw new Error("The Minecraft account UUID is invalid.");
    if (!forceRefresh) {
      const cached = await this.readCachedSkin(id);
      if (cached) return cached;
    }

    const profileResponse = await this.fetcher(
      `https://sessionserver.mojang.com/session/minecraft/profile/${id}`,
      { signal: AbortSignal.timeout(15000), redirect: "error" }
    );
    if (!profileResponse.ok) throw new Error(`Mojang skin lookup failed (HTTP ${profileResponse.status}).`);
    const profile: unknown = JSON.parse((await readLimited(profileResponse, 256 * 1024)).toString("utf8"));
    if (!isRecord(profile) || !Array.isArray(profile.properties)) throw new Error("Mojang returned an invalid skin profile.");
    const property: unknown = profile.properties.find((item: unknown) =>
      isRecord(item) && item.name === "textures" && typeof item.value === "string"
    );
    if (!isRecord(property) || typeof property.value !== "string") throw new Error("Mojang returned no skin textures.");
    const decoded: unknown = JSON.parse(Buffer.from(property.value, "base64").toString("utf8"));
    const textures = isRecord(decoded) && isRecord(decoded.textures) ? decoded.textures : undefined;
    const skin = textures && isRecord(textures.SKIN) ? textures.SKIN : undefined;
    if (!skin || typeof skin.url !== "string") throw new Error("This account has no custom skin to preview.");
    const url = textureUrl(skin.url);
    const imageResponse = await this.fetcher(url, { signal: AbortSignal.timeout(15000), redirect: "error" });
    if (!imageResponse.ok) throw new Error(`Minecraft skin download failed (HTTP ${imageResponse.status}).`);
    const png = await readLimited(imageResponse, MAX_IMAGE_BYTES);
    this.validatePng(png, true);
    let capeDataUrl: string | null = null;
    if (textures && textures.CAPE !== undefined) {
      if (!isRecord(textures.CAPE) || typeof textures.CAPE.url !== "string") throw new Error("Mojang returned an invalid cape texture.");
      const capeResponse = await this.fetcher(textureUrl(textures.CAPE.url), { signal: AbortSignal.timeout(15000), redirect: "error" });
      if (!capeResponse.ok) throw new Error(`Minecraft cape download failed (HTTP ${capeResponse.status}).`);
      const cape = await readLimited(capeResponse, MAX_IMAGE_BYTES);
      this.validateCape(cape);
      capeDataUrl = pngDataUrl(cape);
    }
    const model: SkinModel = isRecord(skin.metadata) && skin.metadata.model === "slim" ? "slim" : "classic";
    await mkdir(this.cacheDirectory, { recursive: true });
    await atomicWrite(path.join(this.cacheDirectory, `${id}.png`), png);
    await atomicWrite(path.join(this.cacheDirectory, `${id}.json`), JSON.stringify({
      model, sha256: createHash("sha256").update(png).digest("hex"), capeDataUrl,
    }));
    return { uuid: id, model, dataUrl: pngDataUrl(png), capeDataUrl };
  }

  async listOverlays(): Promise<SkinOverlay[]> {
    await this.queue;
    return this.readOverlays();
  }

  async addOverlay(name: string, png: Buffer): Promise<SkinOverlay[]> {
    if (png.length > MAX_IMAGE_BYTES) throw new Error("Overlay PNG is too large.");
    this.validatePng(png);
    return this.mutate(async (overlays) => {
      if (overlays.length >= MAX_LAYERS) throw new Error("You can add up to 16 skin overlays.");
      return [...overlays, {
        id: randomUUID(), name: name.slice(0, 100), dataUrl: pngDataUrl(png), enabled: true, opacity: 1,
      }];
    });
  }

  async updateOverlay(id: string, patch: { enabled?: boolean; opacity?: number; move?: "up" | "down"; remove?: boolean }): Promise<SkinOverlay[]> {
    return this.mutate(async (overlays) => {
      const index = overlays.findIndex((overlay) => overlay.id === id);
      if (index < 0) throw new Error("Skin overlay not found.");
      if (patch.remove) return overlays.filter((overlay) => overlay.id !== id);
      const next = overlays.map((overlay) => overlay.id === id ? {
        ...overlay,
        ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
        ...(patch.opacity !== undefined ? { opacity: patch.opacity } : {}),
      } : overlay);
      const target = patch.move === "up" ? index - 1 : patch.move === "down" ? index + 1 : index;
      if (target >= 0 && target < next.length && target !== index) {
        [next[index], next[target]] = [next[target], next[index]];
      }
      return next;
    });
  }

  get cacheDirectory(): string {
    return path.join(this.directory, "cache", "skins");
  }

  private async readCachedSkin(id: string): Promise<PlayerSkin | null> {
    let png: Buffer;
    let metaText: string;
    try {
      png = await readFile(path.join(this.cacheDirectory, `${id}.png`));
      metaText = await readFile(path.join(this.cacheDirectory, `${id}.json`), "utf8");
    } catch (error) {
      if (isMissing(error)) return null;
      throw error;
    }
    const meta: unknown = JSON.parse(metaText);
    if (
      png.length > MAX_IMAGE_BYTES || !isRecord(meta) ||
      (meta.model !== "classic" && meta.model !== "slim") ||
      meta.sha256 !== createHash("sha256").update(png).digest("hex")
    ) throw new Error("The cached Minecraft skin is invalid. Refresh it to download it again.");
    this.validatePng(png, true);
    const capeDataUrl = meta.capeDataUrl ?? null;
    if (capeDataUrl !== null) {
      if (typeof capeDataUrl !== "string") throw new Error("The cached Minecraft cape is invalid.");
      this.validateCape(parsePngDataUrl(capeDataUrl));
    }
    return { uuid: id, model: meta.model, dataUrl: pngDataUrl(png), capeDataUrl };
  }

  private async readOverlays(): Promise<SkinOverlay[]> {
    let text: string;
    try {
      text = await readFile(path.join(this.directory, "skin-overlays.json"), "utf8");
    } catch (error) {
      if (isMissing(error)) return [];
      throw error;
    }
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value) || value.length > MAX_LAYERS) throw new Error("Saved skin overlays are invalid.");
    const ids = new Set<string>();
    return value.map((overlay: unknown) => {
      if (
        !isRecord(overlay) || typeof overlay.id !== "string" || ids.has(overlay.id) ||
        typeof overlay.name !== "string" || !overlay.name || overlay.name.length > 100 ||
        typeof overlay.dataUrl !== "string" || typeof overlay.enabled !== "boolean" ||
        typeof overlay.opacity !== "number" || overlay.opacity < 0 || overlay.opacity > 1
      ) throw new Error("Saved skin overlays contain an invalid entry.");
      const png = parsePngDataUrl(overlay.dataUrl);
      this.validatePng(png);
      ids.add(overlay.id);
      return { id: overlay.id, name: overlay.name, dataUrl: overlay.dataUrl, enabled: overlay.enabled, opacity: overlay.opacity };
    });
  }

  private async mutate(action: (overlays: SkinOverlay[]) => Promise<SkinOverlay[]>): Promise<SkinOverlay[]> {
    const result = this.queue.then(async () => {
      const next = await action(await this.readOverlays());
      await mkdir(this.directory, { recursive: true });
      await atomicWrite(path.join(this.directory, "skin-overlays.json"), JSON.stringify(next));
      return next;
    });
    this.queue = result.then(() => undefined, () => undefined);
    return result;
  }
}

function textureUrl(value: string): URL {
  const url = new URL(value);
  if (
    !["http:", "https:"].includes(url.protocol) || url.hostname !== "textures.minecraft.net" ||
    url.port || url.username || url.password || !/^\/texture\/[a-f0-9]{32,64}$/i.test(url.pathname) ||
    url.search || url.hash
  ) throw new Error("Mojang returned an invalid skin texture URL.");
  url.protocol = "https:";
  return url;
}

export function parsePngDataUrl(value: string): Buffer {
  if (!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value) || value.length > MAX_IMAGE_BYTES * 1.4) {
    throw new Error("Invalid skin PNG data.");
  }
  const png = Buffer.from(value.slice("data:image/png;base64,".length), "base64");
  if (png.length > MAX_IMAGE_BYTES) throw new Error("Skin PNG is too large.");
  return png;
}

async function readLimited(response: Response, limit: number): Promise<Buffer> {
  if (!response.body) throw new Error("The skin server returned no data.");
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        throw new Error("The skin server returned too much data.");
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}

async function atomicWrite(filePath: string, data: string | Buffer): Promise<void> {
  const temporary = `${filePath}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, data, { flag: "wx" });
    await rename(temporary, filePath);
  } finally {
    await rm(temporary, { force: true });
  }
}

function pngDataUrl(png: Buffer): string {
  return `data:image/png;base64,${png.toString("base64")}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMissing(error: unknown): boolean {
  return isRecord(error) && error.code === "ENOENT";
}
