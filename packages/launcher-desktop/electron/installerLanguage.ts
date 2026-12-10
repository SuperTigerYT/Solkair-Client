import { readFile } from "node:fs/promises";
import path from "node:path";
import type { LauncherSettings } from "@solkair/launcher-core";

export async function readInstallerLanguage(directory: string): Promise<LauncherSettings["locale"] | undefined> {
  let value: string;
  try {
    value = (await readFile(path.join(directory, "installer-language.txt"), "utf8")).trim();
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  }
  switch (value) {
    case "en":
    case "es":
    case "ja":
    case "zh-SG":
    case "fr":
    case "nl":
      return value;
    default:
      throw new Error("The installer language setting is invalid.");
  }
}
