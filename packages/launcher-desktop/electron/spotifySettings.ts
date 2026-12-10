import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface SpotifySettings {
  clientId: string;
}

export const DEFAULT_SPOTIFY_CLIENT_ID = "005c10a824fc412193c9dc599381bdf3";

export const DEFAULT_SPOTIFY_SETTINGS: SpotifySettings = {
  clientId: DEFAULT_SPOTIFY_CLIENT_ID,
};

export async function readSpotifySettings(filePath: string): Promise<SpotifySettings> {
  try {
    const text = await readFile(filePath, "utf8");
    const value = JSON.parse(text) as unknown;
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error("Spotify settings must be an object.");
    }
    const settings = value as Record<string, unknown>;
    if (
      settings.clientId !== undefined &&
      typeof settings.clientId !== "string"
    ) {
      throw new Error("Spotify Client ID must be a string.");
    }
    return {
      clientId: typeof settings.clientId === "string"
        ? settings.clientId
        : DEFAULT_SPOTIFY_SETTINGS.clientId,
    };
  } catch (error) {
    if (isMissingFile(error)) return { ...DEFAULT_SPOTIFY_SETTINGS };
    throw new Error(
      `Could not read Spotify settings: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export async function writeSpotifySettings(
  filePath: string,
  settings: SpotifySettings
): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(settings, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
}

export async function validateSpotifyClientId(clientId: string): Promise<void> {
  const normalized = clientId.trim();
  if (normalized && !/^[A-Za-z0-9_-]{20,128}$/.test(normalized)) {
    throw new Error("Spotify Client ID format is invalid.");
  }
}

function isMissingFile(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error &&
    (error as { code?: unknown }).code === "ENOENT";
}
