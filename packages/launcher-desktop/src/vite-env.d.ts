/// <reference types="vite/client" />

interface LauncherInstance {
  id: string;
  name: string;
  mc_version: string;
  modloader: string;
  use_custom_client: number;
}

interface QuickInstance {
  id: string;
  slot: number;
  name: string;
  version: string;
  loader: "vanilla" | "fabric";
  loaderVersion: string | null;
}

interface PresenceUser {
  userId: string;
  username: string;
  status: "online" | "idle" | "do_not_disturb";
  activity: string;
  server: string | null;
  lastSeen: number;
}

interface IncomingFriendRequest {
  userId: string;
  username: string;
  createdAt: number;
}

interface PresenceSnapshot {
  status: "disabled" | "connecting" | "connected" | "disconnected";
  users: PresenceUser[];
  friendIds: string[];
  blockedIds: string[] | null;
  incomingRequests: IncomingFriendRequest[];
  error: string | null;
  shareServer: boolean;
}

interface IntegrationSettings {
  discordApplicationId: string;
  spotifyClientId: string;
}

interface SpotifyPlaylist {
  id: string;
  name: string;
}

interface PlayerSkin {
  uuid: string;
  model: "classic" | "slim";
  dataUrl: string;
  capeDataUrl: string | null;
}

interface AppearancePreset {
  id: string;
  name: string;
  dataUrl: string;
  model?: "classic" | "slim";
}

interface AppearancePresets {
  skins: AppearancePreset[];
  capes: AppearancePreset[];
  activeSkinId: string | null;
  activeCapeId: string | null;
}

interface OwnedCape {
  id: string;
  name: string;
  active: boolean;
}

interface SkinOverlay {
  id: string;
  name: string;
  dataUrl: string;
  enabled: boolean;
  opacity: number;
}

interface SpotifyPlaybackSnapshot {
  configured: boolean;
  connected: boolean;
  isPlaying: boolean;
  trackName: string | null;
  artists: string[];
  album: string | null;
  progressMs: number;
  durationMs: number;
  error: string | null;
}

interface IntegrationsSnapshot {
  settings: IntegrationSettings;
  discord: {
    status: "not_configured" | "connecting" | "connected" | "unavailable";
    error: string | null;
  };
  spotify: SpotifyPlaybackSnapshot;
}

type SpotifyControl = "toggle" | "play" | "pause" | "next" | "previous";

interface LauncherServerProfile {
  id: string;
  name: string;
  address: string;
  port: number;
  instance_id?: string;
  required_mc_version?: string;
  requiredMcVersion?: string;
  featured?: boolean;
}

interface MinecraftServerStatus {
  online: boolean;
  latencyMs?: number;
  playersOnline?: number;
  playersMax?: number;
  version?: string;
  description?: string;
  error?: string;
}

interface LauncherBranding {
  launcherName: string;
  clientName: string;
  version: string;
  logoDataUrl: string;
}

interface LauncherAccount {
  uuid: string;
  username: string;
  microsoftExpiresAt: number;
  skinUrl?: string;
  isDevTestProfile: boolean;
  playerNumber?: number;
}

interface MicrosoftDeviceCodePrompt {
  userCode: string;
  verificationUri: string;
  verificationUriComplete?: string;
  expiresAt: number;
}

interface InstalledModpack {
  id: string;
  name: string;
  versionId: string;
  minecraftVersion: string;
  modloader: string;
  installedAt: number;
}

interface ImportedResourcePack {
  id: string;
  fileName: string;
  sizeBytes: number;
}

interface ContentLibraryListing {
  modpacks: InstalledModpack[];
  resourcePacks: ImportedResourcePack[];
}

type LauncherLocale = "en" | "es" | "ja" | "zh-SG" | "fr" | "nl";
type LauncherTheme = "emerald" | "red" | "purple" | "custom";
type LauncherFont = "system" | "rounded" | "serif" | "monospace";
type ModrinthContentType = "mod" | "resourcepack" | "shader";

interface LauncherSettings {
  locale: LauncherLocale;
  theme: LauncherTheme;
  accentColor: string;
  fontFamily: LauncherFont;
  minecraftDirectory: string;
  logsDirectory: string;
  javaPath: string;
  javaMajor: number | null;
}

interface NewLauncherServerProfile {
  name: string;
  address: string;
  port: number;
  requiredMcVersion?: string;
}

interface ModrinthProject {
  projectId: string;
  title: string;
  description: string;
  slug: string;
  iconUrl?: string;
  downloads: number;
  author?: string;
  license?: string;
}

interface MinecraftVersionSummary {
  id: string;
  type: string;
  releaseTime: string;
}

interface UpdateSnapshot {
  status: "unconfigured" | "idle" | "checking" | "current" | "available" | "downloading" | "ready" | "error";
  version: string | null;
  error: string | null;
}

interface Window {
  solkair: {
    getUpdateState: () => Promise<UpdateSnapshot>;
    checkUpdates: () => Promise<void>;
    downloadUpdate: () => Promise<void>;
    installUpdate: () => Promise<void>;
    onUpdateState: (callback: (snapshot: UpdateSnapshot) => void) => () => void;
    openModrinthProject: (projectId: string, type: ModrinthContentType) => Promise<void>;
    platform: NodeJS.Platform;
    getBranding: () => Promise<LauncherBranding>;
    getSignedInAccount: () => Promise<LauncherAccount | null>;
    onAccountUpdated: (callback: (account: LauncherAccount) => void) => () => void;
    isDevTestProfileEnabled: () => Promise<boolean>;
    activateDevTestProfile: () => Promise<LauncherAccount>;
    startMicrosoftDeviceCodeSignIn: () => Promise<LauncherAccount>;
    cancelMicrosoftDeviceCodeSignIn: () => Promise<void>;
    getContentLibrary: () => Promise<ContentLibraryListing>;
    getLauncherSettings: () => Promise<LauncherSettings>;
    updateLauncherSettings: (patch: Partial<LauncherSettings>) => Promise<LauncherSettings>;
    chooseDirectory: (kind: "minecraft" | "logs") => Promise<string | null>;
    chooseJavaExecutable: () => Promise<string | null>;
    detectJavaVersion: (javaPath: string) => Promise<{ major: number; output: string }>;
    downloadJavaRuntime: (major: 8 | 17 | 21 | 25) => Promise<{ major: number; javaPath: string }>;
    getMinecraftVersions: () => Promise<MinecraftVersionSummary[]>;
    listQuickInstances: () => Promise<QuickInstance[]>;
    removeQuickInstance: (id: string) => Promise<void>;
    listFabricVersions: (version: string) => Promise<string[]>;
    createQuickInstance: (instance: Omit<QuickInstance, "id">) => Promise<QuickInstance>;
    updateQuickInstance: (id: string, instance: Omit<QuickInstance, "id" | "slot">) => Promise<QuickInstance>;
    installInstanceProject: (id: string, projectId: string, type: ModrinthContentType) => Promise<{ fileName: string }>;
    isCurseForgeConfigured: () => Promise<boolean>;
    searchCurseForge: (query: string, version: string) => Promise<ModrinthProject[]>;
    installInstanceCurseForge: (id: string, projectId: string) => Promise<{ fileName: string }>;
    openInstanceFolder: (id: string) => Promise<void>;
    getPresenceSnapshot: () => Promise<PresenceSnapshot>;
    getIntegrationsSnapshot: () => Promise<IntegrationsSnapshot>;
    updateIntegrations: (settings: IntegrationSettings) => Promise<IntegrationsSnapshot>;
    connectSpotify: () => Promise<IntegrationsSnapshot>;
    disconnectSpotify: () => Promise<IntegrationsSnapshot>;
    controlSpotify: (action: SpotifyControl) => Promise<IntegrationsSnapshot>;
    refreshSpotify: () => Promise<IntegrationsSnapshot>;
    listSpotifyPlaylists: () => Promise<SpotifyPlaylist[]>;
    addSpotifyPlaylist: (link: string) => Promise<SpotifyPlaylist[]>;
    removeSpotifyPlaylist: (id: string) => Promise<SpotifyPlaylist[]>;
    playSpotifyPlaylist: (id: string, shuffle: boolean) => Promise<{
      snapshot: IntegrationsSnapshot;
      confirmation: "confirmed" | "unconfirmed";
    }>;
    getPlayerSkin: (refresh: boolean) => Promise<PlayerSkin>;
    listAppearancePresets: () => Promise<AppearancePresets>;
    importAppearancePreset: (kind: "skins" | "capes", model: "classic" | "slim") => Promise<AppearancePresets | null>;
    selectAppearancePreset: (kind: "skins" | "capes", id: string | null) => Promise<AppearancePresets>;
    removeAppearancePreset: (kind: "skins" | "capes", id: string) => Promise<AppearancePresets>;
    renameAppearancePreset: (kind: "skins" | "capes", id: string, name: string) => Promise<AppearancePresets>;
    listOwnedCapes: () => Promise<OwnedCape[]>;
    uploadAppearanceSkin: (id: string) => Promise<void>;
    syncAppearancePreview: (data: string, model: "classic" | "slim") => Promise<void>;
    setOwnedCape: (id: string | null) => Promise<void>;
    listSkinOverlays: () => Promise<SkinOverlay[]>;
    importSkinOverlay: () => Promise<SkinOverlay[] | null>;
    updateSkinOverlay: (id: string, patch: { enabled?: boolean; opacity?: number; move?: "up" | "down"; remove?: boolean }) => Promise<SkinOverlay[]>;
    exportSkin: (dataUrl: string) => Promise<boolean>;
    isBedrockInstalled: () => Promise<boolean>;
    launchBedrock: () => Promise<void>;
    onIntegrationsState: (callback: (snapshot: IntegrationsSnapshot) => void) => () => void;
    requestFriend: (userId: string) => Promise<void>;
    requestFriendByUsername: (username: string) => Promise<void>;
    copyPlayerId: () => Promise<string>;
    respondToFriendRequest: (userId: string, accept: boolean) => Promise<void>;
    removeFriend: (userId: string) => Promise<void>;
    blockFriend: (userId: string, blocked: boolean) => Promise<void>;
    onPresenceState: (callback: (snapshot: PresenceSnapshot) => void) => () => void;
    setFriendServerSharing: (enabled: boolean) => Promise<void>;
    onFriendJoinAlert: (callback: (userId: string) => void) => () => void;
    launchMinecraft: (
      versionId: string,
      serverId?: string,
      serverAddress?: string,
      loader?: "vanilla" | "fabric",
      instanceId?: string
    ) => Promise<{ started: boolean; version: string }>;
    importModpack: () => Promise<InstalledModpack | null>;
    importResourcePack: () => Promise<ImportedResourcePack | null>;
    onContentProgress: (
      callback: (progress: { operation: "modpack"; stage: string; percent: number }) => void
    ) => () => void;
    onMicrosoftDeviceCode: (
      callback: (prompt: MicrosoftDeviceCodePrompt) => void
    ) => () => void;
    launchGame: (instanceId: string, serverId?: string) => Promise<unknown>;
    getInstances: () => Promise<LauncherInstance[]>;
    getServerProfiles: () => Promise<LauncherServerProfile[]>;
    pingServer: (id: string) => Promise<MinecraftServerStatus>;
    addServerProfile: (input: NewLauncherServerProfile) => Promise<LauncherServerProfile>;
    deleteServerProfile: (id: string) => Promise<void>;
    copyServerAddress: (id: string) => Promise<void>;
    openMinecraftFolder: () => Promise<void>;
    openScreenshotsFolder: () => Promise<void>;
    openLogsFolder: () => Promise<void>;
    searchModrinth: (
      query: string,
      mcVersion: string,
      loader: string,
      type: ModrinthContentType
    ) => Promise<ModrinthProject[]>;
    installModrinthProject: (
      projectId: string,
      mcVersion: string,
      loader: string,
      type: ModrinthContentType
    ) => Promise<{ fileName: string; sizeBytes: number; type: ModrinthContentType }>;
    importDroppedContent: (
      filePaths: string[],
      type: "mod" | "resourcepack"
    ) => Promise<{ imported: string[] }>;
    getDroppedFilePaths: (files: File[]) => string[];
    installModpack: (filePath: string, name: string) => Promise<unknown>;
    createBackup: (instanceId: string) => Promise<unknown>;
    onGameLog: (callback: (line: string) => void) => () => void;
    onProgress: (
      callback: (data: { stage: string; current: number; total: number }) => void
    ) => () => void;
  };
}
