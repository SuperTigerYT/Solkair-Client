export interface FabricProfile {
  id: string;
  inheritsFrom: string;
  mainClass: string;
  libraries: Array<{ name: string; url: string }>;
  arguments: { game: unknown[]; jvm: string[] };
}

export class FabricLoader {
  constructor(private readonly fetchImpl: typeof fetch = globalThis.fetch) {}

  async listVersions(minecraftVersion: string): Promise<string[]> {
    if (!/^[A-Za-z0-9._-]{1,64}$/.test(minecraftVersion) || minecraftVersion.includes("..")) {
      throw new Error("Invalid Minecraft version for Fabric.");
    }
    const base = "https://meta.fabricmc.net/v2/versions/loader/";
    const listResponse = await this.fetchImpl(`${base}${encodeURIComponent(minecraftVersion)}`, {
      signal: AbortSignal.timeout(15000), redirect: "error",
    });
    if (!listResponse.ok) throw new Error(`Could not find Fabric for Minecraft ${minecraftVersion} (HTTP ${listResponse.status}).`);
    const list: unknown = await listResponse.json();
    if (!Array.isArray(list)) throw new Error("Fabric returned an invalid loader list.");
    return list.filter((value: unknown) =>
      isRecord(value) && isRecord(value.loader) && value.loader.stable === true &&
      typeof value.loader.version === "string" && /^[A-Za-z0-9._+-]{1,64}$/.test(value.loader.version) &&
      !value.loader.version.includes(".."))
      .map((value: { loader: { version: string } }) => value.loader.version);
  }

  async getProfile(minecraftVersion: string, requestedVersion?: string): Promise<FabricProfile> {
    const versions = await this.listVersions(minecraftVersion);
    const loaderVersion = requestedVersion ?? versions[0];
    if (!loaderVersion || !versions.includes(loaderVersion)) {
      throw new Error(`No stable Fabric loader is available for Minecraft ${minecraftVersion}. Select vanilla or another version.`);
    }
    const base = "https://meta.fabricmc.net/v2/versions/loader/";
    const response = await this.fetchImpl(`${base}${encodeURIComponent(minecraftVersion)}/${encodeURIComponent(loaderVersion)}/profile/json`, {
      signal: AbortSignal.timeout(15000), redirect: "error",
    });
    if (!response.ok) throw new Error(`Could not download the Fabric profile (HTTP ${response.status}).`);
    const value: unknown = await response.json();
    if (!isRecord(value) || value.id !== `fabric-loader-${loaderVersion}-${minecraftVersion}` ||
        value.inheritsFrom !== minecraftVersion ||
        (value.mainClass !== "net.fabricmc.loader.impl.launch.knot.KnotClient" &&
         value.mainClass !== "net.fabricmc.loader.launch.knot.KnotClient") ||
        !Array.isArray(value.libraries) || !isRecord(value.arguments) ||
        !Array.isArray(value.arguments.game) || !Array.isArray(value.arguments.jvm) ||
        !value.arguments.jvm.every((arg: unknown) => typeof arg === "string" && /^-(?:D|X)[^\r\n]*$/.test(arg))) {
      throw new Error("Fabric returned an invalid loader profile.");
    }
    const libraries = value.libraries.map((library: unknown) => {
      if (!isRecord(library) || typeof library.name !== "string" ||
          !/^[A-Za-z0-9._+-]+:[A-Za-z0-9._+-]+:[A-Za-z0-9._+-]+(?::[A-Za-z0-9._+-]+)?$/.test(library.name) ||
          library.name.includes("..") || library.url !== "https://maven.fabricmc.net/") {
        throw new Error("Fabric returned an invalid library.");
      }
      return { name: library.name, url: library.url };
    });
    return {
      id: value.id,
      inheritsFrom: minecraftVersion,
      mainClass: value.mainClass,
      libraries,
      arguments: { game: value.arguments.game, jvm: value.arguments.jvm },
    };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
