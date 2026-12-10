import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { DiscordPresenceSnapshot } from "./discordPresence";
import type { SpotifyPlaybackSnapshot } from "./spotify";
import type { SpotifySettings } from "./spotifySettings";
import type { DiscordSettings } from "./discordSettings";

export interface IntegrationSettings {
  discordApplicationId: string;
  spotifyClientId: string;
}

export const DEFAULT_DISCORD_APPLICATION_ID = "1580004670351343789";
export const DEFAULT_SPOTIFY_CLIENT_ID = "005c10a824fc412193c9dc599381bdf3";

export interface IntegrationSnapshot {
  settings: IntegrationSettings;
  discord: DiscordPresenceSnapshot;
  spotify: SpotifyPlaybackSnapshot;
}

export const DEFAULT_INTEGRATION_SETTINGS: IntegrationSettings = {
  discordApplicationId: DEFAULT_DISCORD_APPLICATION_ID,
  spotifyClientId: DEFAULT_SPOTIFY_CLIENT_ID,
};

export async function readIntegrationSettings(filePath: string): Promise<IntegrationSettings> {
  try {
    const text = await readFile(filePath, "utf8");
    const value = JSON.parse(text) as unknown;
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error("Integration settings must be an object.");
    }
    const settings = value as Record<string, unknown>;
    if (
      (settings.discordApplicationId !== undefined &&
        typeof settings.discordApplicationId !== "string") ||
      (settings.spotifyClientId !== undefined &&
        typeof settings.spotifyClientId !== "string")
    ) {
      throw new Error("Integration IDs must be strings.");
    }
    return {
      discordApplicationId: typeof settings.discordApplicationId === "string" && settings.discordApplicationId.trim()
        ? settings.discordApplicationId
        : DEFAULT_INTEGRATION_SETTINGS.discordApplicationId,
      spotifyClientId: typeof settings.spotifyClientId === "string" && settings.spotifyClientId.trim()
        ? settings.spotifyClientId
        : DEFAULT_INTEGRATION_SETTINGS.spotifyClientId,
    };
  } catch (error) {
    if (isMissingFile(error)) return { ...DEFAULT_INTEGRATION_SETTINGS };
    throw new Error(
      `Could not read integration settings: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export async function writeIntegrationSettings(
  filePath: string,
  settings: IntegrationSettings
): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(settings, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
}

function isMissingFile(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error &&
    (error as { code?: unknown }).code === "ENOENT";
}
