import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parsePngDataUrl, type SkinModel } from "./skinService";

export interface AppearancePreset {
  id: string;
  name: string;
  dataUrl: string;
  model?: SkinModel;
}

export interface AppearancePresets {
  skins: AppearancePreset[];
  capes: AppearancePreset[];
  activeSkinId: string | null;
  activeCapeId: string | null;
}

export type AppearanceKind = "skins" | "capes";
type Validator = (data: Buffer) => void;

export class AppearancePresetStore {
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly directory: string,
    private readonly validateSkin: Validator,
    private readonly validateCape: Validator
  ) {}

  async list(): Promise<AppearancePresets> {
    await this.queue;
    return this.read();
  }

  add(kind: AppearanceKind, name: string, png: Buffer, model?: SkinModel): Promise<AppearancePresets> {
    this.validate(kind, png);
    if (!name.trim() || name.length > 100) throw new Error("Preset name is invalid.");
    if (kind === "skins" && model !== "classic" && model !== "slim") throw new Error("Choose a skin model.");
    return this.mutate((state) => {
      if (state[kind].length >= 32) throw new Error("You can save up to 32 presets of each type.");
      const preset: AppearancePreset = {
        id: randomUUID(), name, dataUrl: `data:image/png;base64,${png.toString("base64")}`,
        ...(kind === "skins" ? { model } : {}),
      };
      state[kind].push(preset);
      if (kind === "skins") state.activeSkinId = preset.id;
      else state.activeCapeId = preset.id;
    });
  }

  select(kind: AppearanceKind, id: string | null): Promise<AppearancePresets> {
    return this.mutate((state) => {
      if (id !== null && !(kind === "capes" && id === "profile") && !state[kind].some((item) => item.id === id)) throw new Error("Preset not found.");
      if (kind === "skins") state.activeSkinId = id;
      else state.activeCapeId = id;
    });
  }

  remove(kind: AppearanceKind, id: string): Promise<AppearancePresets> {
    return this.mutate((state) => {
      const index = state[kind].findIndex((item) => item.id === id);
      if (index < 0) throw new Error("Preset not found.");
      state[kind].splice(index, 1);
      if (kind === "skins" && state.activeSkinId === id) state.activeSkinId = null;
      if (kind === "capes" && state.activeCapeId === id) state.activeCapeId = null;
    });
  }

  async rename(kind: AppearanceKind, id: string, name: string): Promise<AppearancePresets> {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 100) throw new Error("Preset name is invalid.");
    return this.mutate((state) => {
      const preset = state[kind].find((item) => item.id === id);
      if (!preset) throw new Error("Preset not found.");
      preset.name = trimmed;
    });
  }

  private validate(kind: AppearanceKind, data: Buffer): void {
    if (data.length > 2 * 1024 * 1024) throw new Error("PNG is too large.");
    (kind === "skins" ? this.validateSkin : this.validateCape)(data);
  }

  private async read(): Promise<AppearancePresets> {
    let text: string;
    try {
      text = await readFile(path.join(this.directory, "appearance-presets.json"), "utf8");
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
        return { skins: [], capes: [], activeSkinId: null, activeCapeId: "profile" };
      }
      throw error;
    }
    const raw: unknown = JSON.parse(text);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Saved appearance presets are invalid.");
    const state = raw as Record<string, unknown>;
    const parse = (kind: AppearanceKind): AppearancePreset[] => {
      const items = state[kind];
      if (!Array.isArray(items) || items.length > 32) throw new Error("Saved appearance presets are invalid.");
      const ids = new Set<string>();
      return items.map((item: unknown) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("Saved appearance preset is invalid.");
        const value = item as Record<string, unknown>;
        if (typeof value.id !== "string" || ids.has(value.id) || typeof value.name !== "string" ||
          !value.name.trim() || value.name.length > 100 || typeof value.dataUrl !== "string" ||
          (kind === "skins" && value.model !== "classic" && value.model !== "slim")) {
          throw new Error("Saved appearance preset is invalid.");
        }
        ids.add(value.id);
        this.validate(kind, parsePngDataUrl(value.dataUrl));
        return {
          id: value.id, name: value.name, dataUrl: value.dataUrl,
          ...(value.model === "classic" || value.model === "slim" ? { model: value.model } : {}),
        };
      });
    };
    const skins = parse("skins");
    const capes = parse("capes");
    const activeSkinId = state.activeSkinId;
    const activeCapeId = state.activeCapeId;
    if ((activeSkinId !== null && (typeof activeSkinId !== "string" || !skins.some((item) => item.id === activeSkinId))) ||
        (activeCapeId !== null && activeCapeId !== "profile" && (typeof activeCapeId !== "string" || !capes.some((item) => item.id === activeCapeId)))) {
      throw new Error("Saved active appearance preset is invalid.");
    }
    return { skins, capes, activeSkinId, activeCapeId };
  }

  private mutate(action: (state: AppearancePresets) => void): Promise<AppearancePresets> {
    const result = this.queue.then(async () => {
      const state = await this.read();
      action(state);
      await mkdir(this.directory, { recursive: true });
      const target = path.join(this.directory, "appearance-presets.json");
      const temporary = `${target}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporary, JSON.stringify(state), { flag: "wx" });
        await rename(temporary, target);
      } finally {
        await rm(temporary, { force: true });
      }
      return state;
    });
    this.queue = result.then(() => undefined, () => undefined);
    return result;
  }
}
