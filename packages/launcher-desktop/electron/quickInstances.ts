import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export interface QuickInstance {
  id: string;
  slot: number;
  name: string;
  version: string;
  loader: "vanilla" | "fabric";
  loaderVersion: string | null;
}

export class QuickInstanceStore {
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly root: string) {}

  directory(id: string): string {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      throw new Error("Invalid instance ID.");
    }
    return path.join(this.root, "instances", id);
  }

  async list(): Promise<QuickInstance[]> {
    await this.queue;
    return this.read();
  }

  async get(id: string): Promise<QuickInstance> {
    const result = (await this.list()).find((item) => item.id === id);
    if (!result) throw new Error("Instance not found.");
    return result;
  }

  create(input: Omit<QuickInstance, "id">): Promise<QuickInstance> {
    const result = this.queue.then(async () => {
      const entries = await this.read();
      const entry = parseInstance({ ...input, id: randomUUID() });
      if (entries.some((item) => item.slot === entry.slot)) throw new Error("This quick slot is already occupied.");
      await mkdir(this.directory(entry.id), { recursive: true });
      await this.write([...entries, entry]);
      return entry;
    });
    this.queue = result.then(() => undefined, () => undefined);
    return result;
  }

  update(id: string, input: Omit<QuickInstance, "id" | "slot">): Promise<QuickInstance> {
    const result = this.queue.then(async () => {
      const entries = await this.read();
      const index = entries.findIndex((item) => item.id === id);
      if (index < 0) throw new Error("Instance not found.");
      const entry = parseInstance({ ...input, id, slot: entries[index].slot });
      entries[index] = entry;
      await this.write(entries);
      return entry;
    });
    this.queue = result.then(() => undefined, () => undefined);
    return result;
  }

  remove(id: string): Promise<void> {
    const result = this.queue.then(async () => {
      const entries = await this.read();
      if (!entries.some((item) => item.id === id)) throw new Error("Instance not found.");
      await this.write(entries.filter((item) => item.id !== id));
    });
    this.queue = result.then(() => undefined, () => undefined);
    return result;
  }

  private async read(): Promise<QuickInstance[]> {
    let text: string;
    try {
      text = await readFile(path.join(this.root, "quick-instances.json"), "utf8");
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") return [];
      throw error;
    }
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value) || value.length > 8) throw new Error("The instance list is invalid.");
    const entries = value.map(parseInstance);
    if (new Set(entries.map((item) => item.slot)).size !== entries.length ||
        new Set(entries.map((item) => item.id)).size !== entries.length) {
      throw new Error("The instance list contains duplicates.");
    }
    return entries;
  }

  private async write(entries: QuickInstance[]): Promise<void> {
    await mkdir(this.root, { recursive: true });
    const target = path.join(this.root, "quick-instances.json");
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, JSON.stringify(entries, null, 2), { flag: "wx" });
      await rename(temporary, target);
    } finally {
      await rm(temporary, { force: true });
    }
  }
}

function parseInstance(value: unknown): QuickInstance {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid instance.");
  const item = value as Record<string, unknown>;
  if (typeof item.id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.id) ||
      typeof item.slot !== "number" || !Number.isInteger(item.slot) || item.slot < 0 || item.slot > 7 ||
      typeof item.name !== "string" || !item.name.trim() || item.name.length > 64 ||
      typeof item.version !== "string" || !/^[A-Za-z0-9._-]{1,64}$/.test(item.version) || item.version.includes("..") ||
      (item.loader !== "vanilla" && item.loader !== "fabric") ||
      (item.loader === "vanilla" && item.loaderVersion !== null) ||
      (item.loader === "fabric" && (typeof item.loaderVersion !== "string" ||
        !/^[A-Za-z0-9._+-]{1,64}$/.test(item.loaderVersion) || item.loaderVersion.includes("..")))) {
    throw new Error("Invalid instance settings.");
  }
  return { id: item.id, slot: item.slot, name: item.name, version: item.version,
    loader: item.loader, loaderVersion: item.loaderVersion as string | null };
}
