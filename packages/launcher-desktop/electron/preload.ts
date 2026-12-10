import { contextBridge, ipcRenderer, webUtils } from "electron";
import type {
  ActiveAccount,
  ContentLibraryListing,
  ImportedResourcePack,
  InstalledModpack,
  LauncherSettings,
  MinecraftVersionSummary,
  ModrinthContentType,
  ModrinthProject,
  MicrosoftDeviceCodePrompt,
  NewServerProfile,
  ServerProfile,
} from "@solkair/launcher-core";
import type { PresenceSnapshot } from "./presence";
import type { IntegrationSettings, IntegrationSnapshot } from "./integrationSettings";
import type { SpotifyControl } from "./spotify";
import type { SpotifyPlaylist } from "./spotifyPlaylists";
import type { PlayerSkin, SkinOverlay } from "./skinService";
import type { AppearanceKind, AppearancePresets } from "./appearancePresets";
import type { OwnedCape } from "./minecraftAppearance";
import type { QuickInstance } from "./quickInstances";
import type { UpdateSnapshot } from "./updates";

contextBridge.exposeInMainWorld("solkair", {
  platform: process.platform,
  getUpdateState: () => ipcRenderer.invoke("updates:state") as Promise<UpdateSnapshot>,
  checkUpdates: () => ipcRenderer.invoke("updates:check") as Promise<void>,
  downloadUpdate: () => ipcRenderer.invoke("updates:download") as Promise<void>,
  installUpdate: () => ipcRenderer.invoke("updates:install") as Promise<void>,
  onUpdateState: (callback: (snapshot: UpdateSnapshot) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: UpdateSnapshot) => callback(snapshot);
    ipcRenderer.on("updates:state", listener);
    return () => ipcRenderer.removeListener("updates:state", listener);
  },
  getBranding: () => ipcRenderer.invoke("branding:get"),
  getSignedInAccount: () => ipcRenderer.invoke("auth:session:get") as Promise<ActiveAccount | null>,
  onAccountUpdated: (callback: (account: ActiveAccount) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, account: ActiveAccount): void => callback(account);
    ipcRenderer.on("auth:account:updated", listener);
    return () => ipcRenderer.removeListener("auth:account:updated", listener);
  },
  isDevTestProfileEnabled: () => ipcRenderer.invoke("auth:dev-test-profile:enabled") as Promise<boolean>,
  activateDevTestProfile: () =>
    ipcRenderer.invoke("auth:dev-test-profile:activate") as Promise<ActiveAccount>,
  startMicrosoftDeviceCodeSignIn: () =>
    ipcRenderer.invoke("auth:microsoft:device-code:start") as Promise<ActiveAccount>,
  cancelMicrosoftDeviceCodeSignIn: () =>
    ipcRenderer.invoke("auth:microsoft:device-code:cancel") as Promise<void>,
  getContentLibrary: () =>
    ipcRenderer.invoke("content:list") as Promise<ContentLibraryListing>,
  getMinecraftVersions: () =>
    ipcRenderer.invoke("minecraft:versions:list") as Promise<MinecraftVersionSummary[]>,
  listQuickInstances: () => ipcRenderer.invoke("instances:list") as Promise<QuickInstance[]>,
  openModrinthProject: (projectId: string, type: ModrinthContentType) =>
    ipcRenderer.invoke("modrinth:open-project", projectId, type) as Promise<void>,
  removeQuickInstance: (id: string) => ipcRenderer.invoke("instances:remove", id) as Promise<void>,
  listFabricVersions: (version: string) => ipcRenderer.invoke("instances:fabric-versions", version) as Promise<string[]>,
  createQuickInstance: (instance: Omit<QuickInstance, "id">) =>
    ipcRenderer.invoke("instances:create", instance) as Promise<QuickInstance>,
  updateQuickInstance: (id: string, instance: Omit<QuickInstance, "id" | "slot">) =>
    ipcRenderer.invoke("instances:update", id, instance) as Promise<QuickInstance>,
  installInstanceProject: (id: string, projectId: string, type: ModrinthContentType) =>
    ipcRenderer.invoke("instances:install", { id, projectId, type }) as Promise<{ fileName: string }>,
  isCurseForgeConfigured: () => ipcRenderer.invoke("curseforge:configured") as Promise<boolean>,
  searchCurseForge: (query: string, version: string) =>
    ipcRenderer.invoke("curseforge:search", query, version) as Promise<ModrinthProject[]>,
  installInstanceCurseForge: (id: string, projectId: string) =>
    ipcRenderer.invoke("instances:install-curseforge", id, projectId) as Promise<{ fileName: string }>,
  openInstanceFolder: (id: string) => ipcRenderer.invoke("instances:open-folder", id) as Promise<void>,
  getPresenceSnapshot: () =>
    ipcRenderer.invoke("presence:state:get") as Promise<PresenceSnapshot>,
  getIntegrationsSnapshot: () =>
    ipcRenderer.invoke("integrations:state:get") as Promise<IntegrationSnapshot>,
  updateIntegrations: (settings: IntegrationSettings) =>
    ipcRenderer.invoke("integrations:update", settings) as Promise<IntegrationSnapshot>,
  connectSpotify: () =>
    ipcRenderer.invoke("spotify:connect") as Promise<IntegrationSnapshot>,
  disconnectSpotify: () =>
    ipcRenderer.invoke("spotify:disconnect") as Promise<IntegrationSnapshot>,
  controlSpotify: (action: SpotifyControl) =>
    ipcRenderer.invoke("spotify:control", action) as Promise<IntegrationSnapshot>,
  refreshSpotify: () =>
    ipcRenderer.invoke("spotify:refresh") as Promise<IntegrationSnapshot>,
  listSpotifyPlaylists: () =>
    ipcRenderer.invoke("spotify:playlists:list") as Promise<SpotifyPlaylist[]>,
  addSpotifyPlaylist: (link: string) =>
    ipcRenderer.invoke("spotify:playlists:add", link) as Promise<SpotifyPlaylist[]>,
  removeSpotifyPlaylist: (id: string) =>
    ipcRenderer.invoke("spotify:playlists:remove", id) as Promise<SpotifyPlaylist[]>,
  playSpotifyPlaylist: (id: string, shuffle: boolean) =>
    ipcRenderer.invoke("spotify:playlists:play", id, shuffle) as Promise<{
      snapshot: IntegrationSnapshot;
      confirmation: "confirmed" | "unconfirmed";
    }>,
  getPlayerSkin: (refresh: boolean) => ipcRenderer.invoke("skin:get", refresh) as Promise<PlayerSkin>,
  listAppearancePresets: () => ipcRenderer.invoke("appearance:list") as Promise<AppearancePresets>,
  importAppearancePreset: (kind: AppearanceKind, model: "classic" | "slim") => ipcRenderer.invoke("appearance:import", kind, model) as Promise<AppearancePresets | null>,
  selectAppearancePreset: (kind: AppearanceKind, id: string | null) => ipcRenderer.invoke("appearance:select", kind, id) as Promise<AppearancePresets>,
  removeAppearancePreset: (kind: AppearanceKind, id: string) => ipcRenderer.invoke("appearance:remove", kind, id) as Promise<AppearancePresets>,
  renameAppearancePreset: (kind: AppearanceKind, id: string, name: string) => ipcRenderer.invoke("appearance:rename", kind, id, name) as Promise<AppearancePresets>,
  listOwnedCapes: () => ipcRenderer.invoke("appearance:owned-capes") as Promise<OwnedCape[]>,
  uploadAppearanceSkin: (id: string) => ipcRenderer.invoke("appearance:upload-skin", id) as Promise<void>,
  syncAppearancePreview: (data: string, model: "classic" | "slim") =>
    ipcRenderer.invoke("appearance:sync-preview", data, model) as Promise<void>,
  setOwnedCape: (id: string | null) => ipcRenderer.invoke("appearance:set-cape", id) as Promise<void>,
  listSkinOverlays: () => ipcRenderer.invoke("skin:overlays:list") as Promise<SkinOverlay[]>,
  importSkinOverlay: () => ipcRenderer.invoke("skin:overlays:import") as Promise<SkinOverlay[] | null>,
  updateSkinOverlay: (id: string, patch: { enabled?: boolean; opacity?: number; move?: "up" | "down"; remove?: boolean }) =>
    ipcRenderer.invoke("skin:overlays:update", id, patch) as Promise<SkinOverlay[]>,
  exportSkin: (dataUrl: string) => ipcRenderer.invoke("skin:export", dataUrl) as Promise<boolean>,
  isBedrockInstalled: () => ipcRenderer.invoke("bedrock:installed") as Promise<boolean>,
  launchBedrock: () => ipcRenderer.invoke("bedrock:launch") as Promise<void>,
  onIntegrationsState: (callback: (snapshot: IntegrationSnapshot) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: IntegrationSnapshot): void =>
      callback(snapshot);
    ipcRenderer.on("integrations:state", listener);
    return () => ipcRenderer.removeListener("integrations:state", listener);
  },
  requestFriend: (userId: string) => ipcRenderer.invoke("friends:request", userId) as Promise<void>,
  requestFriendByUsername: (username: string) =>
    ipcRenderer.invoke("friends:request:username", username) as Promise<void>,
  copyPlayerId: () => ipcRenderer.invoke("auth:player-id:copy") as Promise<string>,
  respondToFriendRequest: (userId: string, accept: boolean) =>
    ipcRenderer.invoke("friends:respond", { userId, accept }) as Promise<void>,
  removeFriend: (userId: string) => ipcRenderer.invoke("friends:remove", userId) as Promise<void>,
  blockFriend: (userId: string, blocked: boolean) => ipcRenderer.invoke("friends:block", userId, blocked) as Promise<void>,
  setFriendServerSharing: (enabled: boolean) =>
    ipcRenderer.invoke("friends:share-server", enabled) as Promise<void>,
  onFriendJoinAlert: (callback: (userId: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, userId: string): void => callback(userId);
    ipcRenderer.on("friends:join-alert", listener);
    return () => ipcRenderer.removeListener("friends:join-alert", listener);
  },
  onPresenceState: (callback: (snapshot: PresenceSnapshot) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: PresenceSnapshot): void =>
      callback(snapshot);
    ipcRenderer.on("presence:state", listener);
    return () => ipcRenderer.removeListener("presence:state", listener);
  },
  launchMinecraft: (versionId: string, serverId?: string, serverAddress?: string, loader?: "vanilla" | "fabric", instanceId?: string) =>
    ipcRenderer.invoke("minecraft:launch", versionId, serverId, serverAddress, loader, instanceId) as Promise<{
      started: boolean;
      version: string;
    }>,
  importModpack: () =>
    ipcRenderer.invoke("content:import-modpack") as Promise<InstalledModpack | null>,
  importResourcePack: () =>
    ipcRenderer.invoke("content:import-resource-pack") as Promise<ImportedResourcePack | null>,
  onContentProgress: (
    callback: (progress: { operation: "modpack"; stage: string; percent: number }) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      progress: { operation: "modpack"; stage: string; percent: number }
    ): void => callback(progress);
    ipcRenderer.on("content:progress", listener);
    return () => ipcRenderer.removeListener("content:progress", listener);
  },
  onMicrosoftDeviceCode: (callback: (prompt: MicrosoftDeviceCodePrompt) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, prompt: MicrosoftDeviceCodePrompt): void =>
      callback(prompt);
    ipcRenderer.on("auth:microsoft:device-code", listener);
    return () => ipcRenderer.removeListener("auth:microsoft:device-code", listener);
  },
  launchGame: (instanceId: string, serverId?: string) =>
    ipcRenderer.invoke("game:launch", { instanceId, serverId }),
  getInstances: () => ipcRenderer.invoke("instances:list"),
  getServerProfiles: () => ipcRenderer.invoke("servers:list") as Promise<ServerProfile[]>,
  pingServer: (id: string) => ipcRenderer.invoke("servers:status", id),
  addServerProfile: (input: NewServerProfile) => ipcRenderer.invoke("servers:add", input),
  deleteServerProfile: (id: string) => ipcRenderer.invoke("servers:delete", id),
  copyServerAddress: (id: string) => ipcRenderer.invoke("servers:copy", id),
  openMinecraftFolder: () => ipcRenderer.invoke("launcher:open-minecraft-folder"),
  openScreenshotsFolder: () => ipcRenderer.invoke("launcher:open-screenshots-folder"),
  openLogsFolder: () => ipcRenderer.invoke("launcher:open-logs-folder"),
  getLauncherSettings: () => ipcRenderer.invoke("settings:get") as Promise<LauncherSettings>,
  updateLauncherSettings: (patch: Partial<LauncherSettings>) =>
    ipcRenderer.invoke("settings:update", patch) as Promise<LauncherSettings>,
  chooseDirectory: (kind: "minecraft" | "logs") =>
    ipcRenderer.invoke("settings:choose-directory", kind) as Promise<string | null>,
  chooseJavaExecutable: () => ipcRenderer.invoke("settings:choose-java") as Promise<string | null>,
  detectJavaVersion: (javaPath: string) =>
    ipcRenderer.invoke("settings:java:detect", javaPath) as Promise<{ major: number; output: string }>,
  downloadJavaRuntime: (major: 8 | 17 | 21 | 25) =>
    ipcRenderer.invoke("settings:java:download", major) as Promise<{
      major: number;
      javaPath: string;
    }>,
  searchModrinth: (
    query: string,
    mcVersion: string,
    loader: string,
    type: ModrinthContentType
  ) => ipcRenderer.invoke("modrinth:search", { query, mcVersion, loader, type }) as Promise<ModrinthProject[]>,
  installModrinthProject: (
    projectId: string,
    mcVersion: string,
    loader: string,
    type: ModrinthContentType
  ) => ipcRenderer.invoke("modrinth:install", { projectId, mcVersion, loader, type }),
  importDroppedContent: (filePaths: string[], type: "mod" | "resourcepack") =>
    ipcRenderer.invoke("content:import-dropped", { filePaths, type }),
  getDroppedFilePaths: (files: File[]) => files.map((file) => webUtils.getPathForFile(file)),
  installModpack: (filePath: string, name: string) =>
    ipcRenderer.invoke("modpack:install", { filePath, name }),
  createBackup: (instanceId: string) => ipcRenderer.invoke("backup:create", instanceId),
  onGameLog: (callback: (line: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, line: string): void => callback(line);
    ipcRenderer.on("minecraft:log", listener);
    return () => ipcRenderer.removeListener("minecraft:log", listener);
  },
  onProgress: (
    callback: (data: { stage: string; current: number; total: number }) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      data: { stage: string; current: number; total: number }
    ): void => callback(data);
    ipcRenderer.on("minecraft:progress", listener);
    return () => ipcRenderer.removeListener("minecraft:progress", listener);
  }
});
