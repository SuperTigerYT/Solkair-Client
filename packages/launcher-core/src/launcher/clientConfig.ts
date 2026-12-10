import { promises as fs } from "node:fs";
import path from "node:path";

export interface HudElementConfig {
  enabled: boolean;
  x: number;
  y: number;
  scale: number;
}

export interface ClientConfig {
  accentColor: number;
  backgroundColor: number;
  modules: Record<string, boolean>;
  hudElements: Record<string, HudElementConfig>;
}

export function createDefaultClientConfig(): ClientConfig {
  return {
    accentColor: 0xff10b981,
    backgroundColor: 0x900d0f12,
    modules: {},
    hudElements: {
      fps: { enabled: true, x: 6, y: 6, scale: 1 },
      cps: { enabled: true, x: 6, y: 24, scale: 1 },
      ping: { enabled: true, x: 6, y: 42, scale: 1 },
      coords: { enabled: true, x: 6, y: 60, scale: 1 },
      keystrokes: { enabled: true, x: 6, y: 82, scale: 1 },
    },
  };
}

export function getClientConfigPath(instanceDirectory: string): string {
  return path.join(instanceDirectory, "config", "solkair-client.json");
}

export async function readClientConfig(instanceDirectory: string): Promise<ClientConfig> {
  const configPath = getClientConfigPath(instanceDirectory);
  let contents: string;

  try {
    contents = await fs.readFile(configPath, "utf8");
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return createDefaultClientConfig();
    }
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error(`Invalid Solkair client config JSON at ${configPath}.`, { cause: error });
  }

  return normalizeClientConfig(parsed, configPath);
}

export async function writeClientConfig(
  instanceDirectory: string,
  config: ClientConfig
): Promise<void> {
  const configPath = getClientConfigPath(instanceDirectory);
  const normalized = normalizeClientConfig(config, configPath);
  await fs.mkdir(path.dirname(configPath), { recursive: true });
  await fs.writeFile(configPath, `${JSON.stringify(normalized, null, 2)}\n`, "utf8");
}

function normalizeClientConfig(value: unknown, configPath: string): ClientConfig {
  if (!isRecord(value)) {
    throw new Error(`Invalid Solkair client config at ${configPath}: expected an object.`);
  }

  const config = createDefaultClientConfig();
  if ("accentColor" in value) config.accentColor = readColor(value.accentColor, "accentColor", configPath);
  if ("backgroundColor" in value) {
    config.backgroundColor = readColor(value.backgroundColor, "backgroundColor", configPath);
  }

  if ("modules" in value) {
    if (!isRecord(value.modules)) {
      throw new Error(`Invalid Solkair client config at ${configPath}: modules must be an object.`);
    }
    for (const [id, enabled] of Object.entries(value.modules)) {
      if (typeof enabled !== "boolean") {
        throw new Error(`Invalid module state "${id}" in Solkair client config.`);
      }
      config.modules[id] = enabled;
    }
  }

  if ("hudElements" in value) {
    if (!isRecord(value.hudElements)) {
      throw new Error(`Invalid Solkair client config at ${configPath}: hudElements must be an object.`);
    }
    for (const [id, element] of Object.entries(value.hudElements)) {
      config.hudElements[id] = normalizeHudElement(element, id, configPath);
    }
  } else if (isRecord(value.hud)) {
    migrateLegacyHud(value.hud, config, configPath);
  }

  return config;
}

function normalizeHudElement(value: unknown, id: string, configPath: string): HudElementConfig {
  if (!isRecord(value)) {
    throw new Error(`Invalid HUD element "${id}" in Solkair client config at ${configPath}.`);
  }

  const enabled = value.enabled === undefined ? true : value.enabled;
  const x = value.x === undefined ? 10 : value.x;
  const y = value.y === undefined ? 10 : value.y;
  const scale = value.scale === undefined ? 1 : value.scale;

  if (typeof enabled !== "boolean"
    || typeof x !== "number"
    || !Number.isInteger(x)
    || typeof y !== "number"
    || !Number.isInteger(y)
    || typeof scale !== "number"
    || !Number.isFinite(scale)
    || scale < 0.5
    || scale > 2) {
    throw new Error(`Invalid values for HUD element "${id}" in Solkair client config.`);
  }

  return { enabled, x: Math.max(0, x), y: Math.max(0, y), scale };
}

function migrateLegacyHud(
  legacyHud: Record<string, unknown>,
  config: ClientConfig,
  configPath: string
): void {
  if (typeof legacyHud.accentColor === "number") {
    config.accentColor = readColor(legacyHud.accentColor, "hud.accentColor", configPath);
  }
  migrateLegacyElement(legacyHud, config, "fps", "showFps", "fpsX", "fpsY");
  migrateLegacyElement(legacyHud, config, "coords", "showCoordinates", "coordsX", "coordsY");
}

function migrateLegacyElement(
  source: Record<string, unknown>,
  config: ClientConfig,
  id: string,
  enabledKey: string,
  xKey: string,
  yKey: string
): void {
  const element = config.hudElements[id];
  if (typeof source[enabledKey] === "boolean") element.enabled = source[enabledKey];
  const x = source[xKey];
  const y = source[yKey];
  if (typeof x === "number" && Number.isInteger(x)) element.x = Math.max(0, x);
  if (typeof y === "number" && Number.isInteger(y)) element.y = Math.max(0, y);
}

function readColor(value: unknown, key: string, configPath: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 0xffffffff) {
    throw new Error(`Invalid color "${key}" in Solkair client config at ${configPath}.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error && typeof error.code === "string";
}
