import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export type LauncherLocale = "en" | "es" | "ja" | "zh-SG" | "fr" | "nl";
export type LauncherTheme = "emerald" | "red" | "purple" | "custom";
export type LauncherFont = "system" | "rounded" | "serif" | "monospace";

export interface LauncherSettings {
  locale: LauncherLocale;
  theme: LauncherTheme;
  accentColor: string;
  fontFamily: LauncherFont;
  minecraftDirectory: string;
  logsDirectory: string;
  javaPath: string;
  javaMajor: number | null;
}

export interface ServerProfile {
  id: string;
  name: string;
  address: string;
  port: number;
  requiredMcVersion?: string;
  featured: boolean;
}

export interface NewServerProfile {
  name: string;
  address: string;
  port: number;
  requiredMcVersion?: string;
}

interface LauncherState {
  schemaVersion: 1;
  settings: LauncherSettings;
  servers: ServerProfile[];
}

const FEATURED_SERVERS: ServerProfile[] = [
  { id: "featured-hypixel", name: "Hypixel", address: "mc.hypixel.net", port: 25565, featured: true },
  { id: "featured-wynncraft", name: "Wynncraft", address: "play.wynncraft.com", port: 25565, featured: true },
  { id: "featured-cubecraft", name: "CubeCraft", address: "play.cubecraft.net", port: 25565, featured: true },
  { id: "featured-mcc-island", name: "MCC Island", address: "play.mccisland.net", port: 25565, featured: true },
];

const LOCALES = new Set<LauncherLocale>(["en", "es", "ja", "zh-SG", "fr", "nl"]);
const THEMES = new Set<LauncherTheme>(["emerald", "red", "purple", "custom"]);
const FONTS = new Set<LauncherFont>(["system", "rounded", "serif", "monospace"]);

export class LauncherStateStore {
  private cachedState: LauncherState | undefined;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly filePath: string,
    private readonly defaults: Partial<LauncherSettings> = {}
  ) {}

  async getSettings(): Promise<LauncherSettings> {
    const state = await this.load();
    return { ...state.settings };
  }

  async updateSettings(patch: Partial<LauncherSettings>): Promise<LauncherSettings> {
    const state = await this.load();
    const nextState = { ...state, settings: { ...state.settings, ...patch } };
    validateSettings(nextState.settings);
    await this.persist(nextState);
    this.cachedState = nextState;
    return { ...nextState.settings };
  }

  async listServers(): Promise<ServerProfile[]> {
    const state = await this.load();
    return state.servers.map((server) => ({ ...server }));
  }

  async addServer(input: NewServerProfile): Promise<ServerProfile> {
    const name = input.name.trim();
    const address = input.address.trim().replace(/^\[|\]$/g, "");
    if (!name || name.length > 64) {
      throw new Error("Server name must be between 1 and 64 characters.");
    }
    if (!isValidServerAddress(address)) {
      throw new Error("Enter a valid server hostname or IP address without a protocol or path.");
    }
    if (!Number.isInteger(input.port) || input.port < 1 || input.port > 65535) {
      throw new Error("Server port must be a whole number between 1 and 65535.");
    }

    const requiredMcVersion = input.requiredMcVersion?.trim();
    if (requiredMcVersion && !/^[A-Za-z0-9._ -]{1,64}$/.test(requiredMcVersion)) {
      throw new Error("Minecraft version contains unsupported characters.");
    }

    const state = await this.load();
    const server: ServerProfile = {
      id: randomUUID(),
      name,
      address: address.toLowerCase(),
      port: input.port,
      ...(requiredMcVersion ? { requiredMcVersion } : {}),
      featured: false,
    };
    const nextState = { ...state, servers: [...state.servers, server] };
    await this.persist(nextState);
    this.cachedState = nextState;
    return { ...server };
  }

  async deleteServer(id: string): Promise<void> {
    const state = await this.load();
    const serverIndex = state.servers.findIndex((server) => server.id === id);
    if (serverIndex < 0) throw new Error("Server profile was not found.");
    const nextState = {
      ...state,
      servers: state.servers.filter((_server, index) => index !== serverIndex),
    };
    await this.persist(nextState);
    this.cachedState = nextState;
  }

  private async load(): Promise<LauncherState> {
    if (this.cachedState) return this.cachedState;

    let text: string;
    try {
      text = await readFile(this.filePath, "utf8");
    } catch (error) {
      if (!isNodeError(error) || error.code !== "ENOENT") throw error;
      const state = createDefaultState(this.filePath, this.defaults);
      this.cachedState = state;
      return state;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch (error) {
      throw new Error(`Launcher settings file is not valid JSON: ${this.filePath}`, { cause: error });
    }
    const state = parseState(parsed);
    this.cachedState = state;
    return state;
  }

  private async persist(state: LauncherState): Promise<void> {
    const text = JSON.stringify(state, null, 2);
    const pendingWrite = this.writeQueue.catch(() => undefined).then(async () => {
      await mkdir(path.dirname(this.filePath), { recursive: true });
      const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporaryPath, text, { encoding: "utf8", flag: "wx" });
        await rename(temporaryPath, this.filePath);
      } finally {
        await rm(temporaryPath, { force: true });
      }
    });
    this.writeQueue = pendingWrite;
    await pendingWrite;
  }
}

function createDefaultState(
  filePath: string,
  defaults: Partial<LauncherSettings>
): LauncherState {
  const rootDirectory = path.dirname(filePath);
  const settings: LauncherSettings = {
    locale: defaults.locale ?? "en",
    theme: defaults.theme ?? "emerald",
    accentColor: defaults.accentColor ?? "#10b981",
    fontFamily: defaults.fontFamily ?? "system",
    minecraftDirectory: defaults.minecraftDirectory ?? path.join(rootDirectory, "minecraft"),
    logsDirectory: defaults.logsDirectory ?? path.join(rootDirectory, "logs"),
    javaPath: defaults.javaPath ?? "java",
    javaMajor: defaults.javaMajor ?? null,
  };
  validateSettings(settings);
  return {
    schemaVersion: 1,
    settings,
    servers: FEATURED_SERVERS.map((server) => ({ ...server })),
  };
}

function parseState(value: unknown): LauncherState {
  if (!isRecord(value) || value.schemaVersion !== 1 || !isRecord(value.settings)) {
    throw new Error("Launcher settings file has an unsupported format.");
  }
  const settings = {
    ...value.settings,
    fontFamily: value.settings.fontFamily ?? "system",
  } as unknown as LauncherSettings;
  validateSettings(settings);
  if (!Array.isArray(value.servers)) throw new Error("Launcher server list has an invalid format.");
  const servers = value.servers.map(parseServer);
  const ids = new Set<string>();
  for (const server of servers) {
    if (ids.has(server.id)) throw new Error("Launcher server list contains duplicate IDs.");
    ids.add(server.id);
  }
  return { schemaVersion: 1, settings: { ...settings }, servers };
}

function parseServer(value: unknown): ServerProfile {
  if (!isRecord(value)) throw new Error("Launcher server list contains an invalid entry.");
  const { id, name, address, port, requiredMcVersion, featured } = value;
  if (
    typeof id !== "string" ||
    !id ||
    typeof name !== "string" ||
    !name.trim() ||
    typeof address !== "string" ||
    !isValidServerAddress(address) ||
    typeof port !== "number" ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    typeof featured !== "boolean" ||
    (requiredMcVersion !== undefined && typeof requiredMcVersion !== "string")
  ) {
    throw new Error("Launcher server list contains an invalid entry.");
  }
  return {
    id,
    name,
    address,
    port,
    ...(typeof requiredMcVersion === "string" && requiredMcVersion
      ? { requiredMcVersion }
      : {}),
    featured,
  };
}

function validateSettings(settings: LauncherSettings): void {
  if (!LOCALES.has(settings.locale)) throw new Error("Unsupported launcher language.");
  if (!THEMES.has(settings.theme)) throw new Error("Unsupported launcher theme.");
  if (!FONTS.has(settings.fontFamily)) throw new Error("Unsupported launcher font.");
  if (!/^#[0-9a-f]{6}$/i.test(settings.accentColor)) {
    throw new Error("Accent color must be a six-digit hexadecimal color.");
  }
  for (const key of ["minecraftDirectory", "logsDirectory", "javaPath"] as const) {
    if (typeof settings[key] !== "string" || !settings[key].trim()) {
      throw new Error(`${key} must be a non-empty path.`);
    }
  }
  if (
    settings.javaMajor !== null &&
    (!Number.isInteger(settings.javaMajor) || settings.javaMajor < 1 || settings.javaMajor > 99)
  ) {
    throw new Error("Java major version must be a whole number between 1 and 99.");
  }
}

function isValidServerAddress(address: string): boolean {
  if (!address || address.length > 253 || /[\/\\\s?#@]/.test(address)) return false;
  const candidate = address.startsWith("[") && address.endsWith("]")
    ? address.slice(1, -1)
    : address;
  if (candidate.includes(":")) return /^[0-9a-f:]+$/i.test(candidate);
  if (/^\d+(?:\.\d+){3}$/.test(candidate)) {
    return candidate.split(".").every((part) => Number(part) <= 255);
  }
  return candidate.split(".").every((label) =>
    label.length > 0 &&
    label.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
