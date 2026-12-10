import { randomUUID } from "node:crypto";
import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Client, type ILauncherOptions } from "minecraft-launcher-core";
import type { MinecraftVersion } from "./versionCatalog";
import type { FabricProfile } from "./fabricLoader";

export interface LaunchContext {
  gameDirectory: string;
  version: MinecraftVersion;
  fabricProfile?: FabricProfile;
  javaPath?: string;
  server?: {
    address: string;
    port: number;
  };
  jvmArgs?: string[];
  minRamMb: number;
  maxRamMb: number;
  auth: {
    accessToken: string;
    uuid: string;
    name: string;
  };
}

export class GameLauncher extends Client {
  async launchInstance(
    context: LaunchContext,
    onLog: (line: string) => void,
    onProgress: (stage: string, current: number, total: number) => void
  ): Promise<ChildProcessWithoutNullStreams> {
    const versionDirectory = path.join(
      context.gameDirectory,
      "versions",
      context.version.id
    );
    const versionJsonPath = path.join(versionDirectory, `${context.version.id}.json`);
    await mkdir(versionDirectory, { recursive: true });
    await writeFile(versionJsonPath, JSON.stringify(context.version.metadata, null, 2));
    if (context.fabricProfile) {
      if (context.fabricProfile.inheritsFrom !== context.version.id) throw new Error("Fabric profile does not match the selected Minecraft version.");
      const profileDirectory = path.join(context.gameDirectory, "versions", context.fabricProfile.id);
      await mkdir(profileDirectory, { recursive: true });
      await writeFile(path.join(profileDirectory, `${context.fabricProfile.id}.json`), JSON.stringify(context.fabricProfile, null, 2));
    }

    const options: ILauncherOptions = {
      authorization: {
        access_token: context.auth.accessToken,
        client_token: randomUUID(),
        uuid: context.auth.uuid,
        name: context.auth.name,
        user_properties: {},
        meta: { type: "msa" },
      },
      root: context.gameDirectory,
      version: {
        number: context.version.id,
        type: context.version.type,
        ...(context.fabricProfile ? { custom: context.fabricProfile.id } : {}),
      },
      javaPath: context.javaPath ?? "java",
      customArgs: [...(context.fabricProfile?.arguments.jvm ?? []), ...(context.jvmArgs ?? [])],
      ...(context.server
        ? {
            quickPlay: {
            type: getQuickPlayType(context.version.id),
              identifier: formatServerAddress(context.server.address, context.server.port),
            },
          }
        : {}),
      memory: {
        min: `${context.minRamMb}M`,
        max: `${context.maxRamMb}M`,
      },
      overrides: {
        versionJson: versionJsonPath,
        gameDirectory: context.gameDirectory,
      },
    };

    this.on("debug", (message: unknown) => onLog(`[DEBUG] ${String(message)}`));
    this.on("data", (data: unknown) => onLog(String(data)));
    this.on("progress", (value: unknown) => {
      if (typeof value !== "object" || value === null) return;
      const progress = value as { type?: unknown; task?: unknown; total?: unknown };
      if (
        typeof progress.type === "string" &&
        typeof progress.task === "number" &&
        typeof progress.total === "number"
      ) {
        onProgress(progress.type, progress.task, progress.total);
      }
    });

    const process = await this.launch(options);
    if (!process) {
      throw new Error(`Minecraft ${context.version.id} did not start.`);
    }
    await new Promise<void>((resolve, reject) => {
      const onSpawn = (): void => {
        process.off("error", onError);
        resolve();
      };
      const onError = (error: Error & { code?: string }): void => {
        process.off("spawn", onSpawn);
        reject(
          error.code === "ENOENT"
            ? new Error("Java was not found. Install Java and add java.exe to PATH.", { cause: error })
            : error
        );
      };
      process.once("spawn", onSpawn);
      process.once("error", onError);
    });
    return process;
  }
}

function formatServerAddress(address: string, port: number): string {
  const formattedAddress = address.includes(":") && !address.startsWith("[")
    ? `[${address}]`
    : address;
  return port === 25565 ? formattedAddress : `${formattedAddress}:${port}`;
}

function getQuickPlayType(versionId: string): "multiplayer" | "legacy" {
  const releaseMatch = versionId.match(/^1\.(\d+)(?:[.\s-]|$)/);
  if (releaseMatch) return Number(releaseMatch[1]) < 20 ? "legacy" : "multiplayer";
  if (/^(?:[2-9]\d*)\.\d+(?:[.-]|$)/.test(versionId)) return "multiplayer";
  const snapshotMatch = versionId.match(/^(\d{2})w/i);
  if (snapshotMatch) return Number(snapshotMatch[1]) >= 23 ? "multiplayer" : "legacy";
  return "legacy";
}
