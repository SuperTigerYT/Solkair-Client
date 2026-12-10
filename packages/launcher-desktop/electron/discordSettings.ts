import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface DiscordSettings {
  applicationId: string;
}

export const DEFAULT_DISCORD_APPLICATION_ID = "1580004670351343789";

export const DEFAULT_DISCORD_SETTINGS: DiscordSettings = {
  applicationId: DEFAULT_DISCORD_APPLICATION_ID,
};

export async function readDiscordSettings(filePath: string): Promise<DiscordSettings> {
  try {
    const text = await readFile(filePath, "utf8");
    const value = JSON.parse(text) as unknown;
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error("Discord settings must be an object.");
    }
    const settings = value as Record<string, unknown>;
    if (
      settings.applicationId !== undefined &&
      typeof settings.applicationId !== "string"
    ) {
      throw new Error("Discord Application ID must be a string.");
    }
    return {
      applicationId: typeof settings.applicationId === "string"
        ? settings.applicationId
        : DEFAULT_DISCORD_SETTINGS.applicationId,
    };
  } catch (error) {
    if (isMissingFile(error)) return { ...DEFAULT_DISCORD_SETTINGS };
    throw new Error(
      `Could not read Discord settings: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export async function writeDiscordSettings(
  filePath: string,
  settings: DiscordSettings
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
