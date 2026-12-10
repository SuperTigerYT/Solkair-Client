export const launcherCoreVersion = "0.1.0";

export {
  getRequiredJavaMajor,
  validatePerformanceProfile,
} from "./performance/validator";
export type { ValidationResult } from "./performance/validator";
export {
  authenticateMinecraft,
  authenticateMinecraftWithDeviceCode,
  SolkairMicrosoftAuth,
} from "./auth/microsoftAuth";
export type {
  MicrosoftDeviceCodeOptions,
  MicrosoftDeviceCodePrompt,
  MinecraftAuthResult,
  MinecraftProfile,
  MinecraftSession,
  MicrosoftAuthOptions,
} from "./auth/microsoftAuth";
export { SqliteSessionRepository } from "./database/sessionRepository";
export type { ActiveAccount } from "./database/sessionRepository";
export {
  createDefaultClientConfig,
  getClientConfigPath,
  readClientConfig,
  writeClientConfig,
} from "./launcher/clientConfig";
export {
  getMinecraftJavaMajor,
  MinecraftVersionCatalog,
} from "./launcher/versionCatalog";
export { GameLauncher } from "./launcher/runner";
export { FabricLoader } from "./launcher/fabricLoader";
export { installSolkairFabricMods } from "./launcher/solkairModInstaller";
export type { FabricProfile } from "./launcher/fabricLoader";
export type { LaunchContext } from "./launcher/runner";
export type {
  MinecraftVersion,
  MinecraftVersionSummary,
} from "./launcher/versionCatalog";
export { LauncherStateStore } from "./launcher/launcherStateStore";
export {
  getCompatibleRuntimeMajor,
  JavaRuntimeManager,
} from "./launcher/javaRuntimeManager";
export { pingMinecraftServer } from "./launcher/serverStatus";
export type {
  LauncherLocale,
  LauncherFont,
  LauncherSettings,
  LauncherTheme,
  NewServerProfile,
  ServerProfile,
} from "./launcher/launcherStateStore";
export type { MinecraftServerStatus } from "./launcher/serverStatus";
export type {
  ClientConfig,
  HudElementConfig,
} from "./launcher/clientConfig";
export { LauncherContentLibrary } from "./modpacks/contentLibrary";
export type {
  ContentLibraryListing,
  DroppedContentType,
  ImportedResourcePack,
  InstalledModpack,
} from "./modpacks/contentLibrary";
export { ModrinthClient } from "./modrinth/client";
export type {
  ModrinthContentType,
  ModrinthInstallResult,
  ModrinthProject,
} from "./modrinth/client";
