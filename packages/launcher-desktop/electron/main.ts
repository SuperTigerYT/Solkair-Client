import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, nativeImage, Notification, safeStorage, shell } from "electron";
import { execFile, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
import {
  JavaRuntimeManager,
  GameLauncher,
  FabricLoader,
  installSolkairFabricMods,
  getCompatibleRuntimeMajor,
  getMinecraftJavaMajor,
  LauncherContentLibrary,
  LauncherStateStore,
  MinecraftVersionCatalog,
  ModrinthClient,
  pingMinecraftServer,
  SolkairMicrosoftAuth,
  SqliteSessionRepository,
  type ActiveAccount,
  type LauncherSettings,
  type ImportedResourcePack,
  type InstalledModpack,
  type MicrosoftDeviceCodePrompt,
  type MinecraftSession,
  type ModrinthContentType,
  type NewServerProfile,
  type ServerProfile,
} from "@solkair/launcher-core";
import type { OpenDialogOptions } from "electron";
import { appendFile, mkdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseMinecraftServerAddress } from "./minecraftServerAddress";
import { PresenceService } from "./presence";
import {
  DEFAULT_INTEGRATION_SETTINGS,
  readIntegrationSettings,
  writeIntegrationSettings,
  type IntegrationSnapshot,
  type IntegrationSettings,
} from "./integrationSettings";
import {
  DiscordPresenceService,
} from "./discordPresence";
import {
  SpotifyService,
  type SpotifyControl,
} from "./spotify";
import { SpotifyControlBridge } from "./spotifyControlBridge";
import { SpotifyPlaylistStore } from "./spotifyPlaylists";
import { BedrockIntegration } from "./bedrock";
import { parsePngDataUrl, SkinService } from "./skinService";
import { AppearancePresetStore } from "./appearancePresets";
import { MinecraftAppearance } from "./minecraftAppearance";
import { QuickInstanceStore, type QuickInstance } from "./quickInstances";
import { CurseForgeClient } from "./curseForge";
import { readInstallerLanguage } from "./installerLanguage";
import { autoUpdater } from "electron-updater";
import { UpdateService } from "./updates";

const execFileAsync = promisify(execFile);
const isDevelopment = !app.isPackaged;
const isDevTestProfileEnabled =
  isDevelopment && process.env.SOLKAIR_ENABLE_DEV_TEST_PROFILE === "1";
const minecraftVersionCatalog = new MinecraftVersionCatalog();
const fabricLoader = new FabricLoader();
const curseForge = new CurseForgeClient(() => process.env.CURSEFORGE_API_KEY);
const modrinthClient = new ModrinthClient();
const javaRuntimeManager = new JavaRuntimeManager();
let sessionRepository: SqliteSessionRepository | undefined;
let launcherStateStore: LauncherStateStore | undefined;
let contentLibrary: LauncherContentLibrary | undefined;
let activeDeviceCodeController: AbortController | undefined;
let minecraftLaunchInProgress = false;
let activeMinecraftProcess: ChildProcess | undefined;
let activeMinecraftAccountUuid: string | undefined;
let integrationSettings: IntegrationSettings = { ...DEFAULT_INTEGRATION_SETTINGS };
let discordPresenceService: DiscordPresenceService | undefined;
let spotifyService: SpotifyService | undefined;
let spotifyControlBridge: SpotifyControlBridge | undefined;
let spotifyPlaylistStore: SpotifyPlaylistStore | undefined;
let skinService: SkinService | undefined;
let appearancePresets: AppearancePresetStore | undefined;
let sessionRefreshQueue: Promise<void> = Promise.resolve();
let sessionRefreshPending = 0;
const minecraftAppearance = new MinecraftAppearance();
const presenceService = new PresenceService((uuid) => refreshMinecraftSession(uuid));
const bedrockIntegration = new BedrockIntegration();
let quickInstances: QuickInstanceStore | undefined;
let updateService = new UpdateService(null);

function getQuickInstances(): QuickInstanceStore {
  if (!quickInstances) quickInstances = new QuickInstanceStore(app.getPath("userData"));
  return quickInstances;
}

function gameMatchesActiveAccount(): boolean {
  return Boolean(activeMinecraftProcess && activeMinecraftAccountUuid &&
    sessionRepository?.getActiveAccount()?.uuid === activeMinecraftAccountUuid);
}

function validateSkinPng(data: Buffer, allowLegacy = false): void {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (
    data.length < 24 || !data.subarray(0, 8).equals(signature) ||
    data.toString("ascii", 12, 16) !== "IHDR" ||
    ![64, 128].includes(data.readUInt32BE(16)) ||
    (data.readUInt32BE(20) !== data.readUInt32BE(16) &&
      !(allowLegacy && data.readUInt32BE(20) * 2 === data.readUInt32BE(16)))
  ) throw new Error("Skin PNG dimensions are invalid. Overlays must be 64×64 or 128×128.");
  const image = nativeImage.createFromBuffer(data);
  const { width, height } = image.getSize();
  if (image.isEmpty() || ![64, 128].includes(width) || (width !== height && !(allowLegacy && height * 2 === width))) {
    throw new Error("Skin PNG dimensions are invalid. Overlays must be 64×64 or 128×128.");
  }
}

function validateCapePng(data: Buffer): void {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (data.length < 24 || !data.subarray(0, 8).equals(signature) ||
      data.toString("ascii", 12, 16) !== "IHDR" ||
      ![64, 128].includes(data.readUInt32BE(16)) ||
      data.readUInt32BE(20) * 2 !== data.readUInt32BE(16)) {
    throw new Error("Cape PNG must be 64×32 or 128×64.");
  }
  const image = nativeImage.createFromBuffer(data);
  const { width, height } = image.getSize();
  if (image.isEmpty() || ![64, 128].includes(width) || height * 2 !== width) {
    throw new Error("Cape PNG must be 64×32 or 128×64.");
  }
}

function getSkinService(): SkinService {
  if (!skinService) skinService = new SkinService(app.getPath("userData"), validateSkinPng, fetch, validateCapePng);
  return skinService;
}

function getAppearancePresets(): AppearancePresetStore {
  if (!appearancePresets) appearancePresets = new AppearancePresetStore(app.getPath("userData"), (data) => validateSkinPng(data, true), validateCapePng);
  return appearancePresets;
}

function refreshMinecraftSession(expectedUuid: string): Promise<MinecraftSession> {
  sessionRefreshPending += 1;
  const result = sessionRefreshQueue.then(async () => {
    if (activeDeviceCodeController) throw new Error("Wait for Microsoft sign-in to finish.");
    if (!sessionRepository || !safeStorage.isEncryptionAvailable()) throw new Error("Secure session storage is unavailable.");
    const account = sessionRepository.getActiveAccount();
    if (!account || account.isDevTestProfile || account.uuid !== expectedUuid) throw new Error("The active Minecraft account changed.");
    const refreshToken = sessionRepository.getActiveRefreshToken((encrypted) => safeStorage.decryptString(Buffer.from(encrypted, "base64")));
    if (!refreshToken) throw new Error("The signed-in Microsoft session is missing. Sign in again.");
    const config = await getMicrosoftAuthConfiguration();
    const session = await new SolkairMicrosoftAuth(config.clientId, config.tenant).refreshSession(refreshToken);
    if (session.uuid !== expectedUuid || sessionRepository.getActiveAccount()?.uuid !== expectedUuid) {
      throw new Error("The refreshed Microsoft account does not match the saved profile. Sign in again.");
    }
    sessionRepository.saveActiveSession(session, (token) => safeStorage.encryptString(token).toString("base64"));
    return session;
  }).finally(() => { sessionRefreshPending -= 1; });
  sessionRefreshQueue = result.then(() => undefined, () => undefined);
  return result;
}

function getSpotifyPlaylistStore(): SpotifyPlaylistStore {
  if (!spotifyPlaylistStore) {
    spotifyPlaylistStore = new SpotifyPlaylistStore(
      path.join(app.getPath("userData"), "spotify-playlists.json")
    );
  }
  return spotifyPlaylistStore;
}

presenceService.subscribe((snapshot) => {
  spotifyControlBridge?.sharingChanged(snapshot.shareServer);
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.webContents.isDestroyed()) {
      window.webContents.send("presence:state", snapshot);
    }
  }
});
presenceService.onPlayerNumber((playerNumber) => {
  const account = sessionRepository?.getActiveAccount();
  if (!account || account.isDevTestProfile || !sessionRepository) return;
  try {
    const updated = sessionRepository.setPlayerNumber(account.uuid, playerNumber);
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.webContents.isDestroyed()) window.webContents.send("auth:account:updated", updated);
    }
  } catch (error) {
    console.error("Could not save assigned player number.", error);
  }
});

const recentFriendAlerts = new Map<string, number>();
presenceService.onAlert((alert) => {
  if (alert.kind === "server" && !alert.server) return;
  const key = `${alert.userId}:${alert.kind}`;
  const now = Date.now();
  for (const [entry, time] of recentFriendAlerts) {
    if (now - time > 30000) recentFriendAlerts.delete(entry);
  }
  if (now - (recentFriendAlerts.get(key) ?? 0) < 10000) return;
  recentFriendAlerts.set(key, now);
  const body = alert.kind === "online"
    ? `${alert.username} is online.`
    : alert.kind === "request"
      ? `${alert.username} sent you a friend request.`
      : `${alert.username} joined a server.`;
  if (gameMatchesActiveAccount()) spotifyControlBridge?.queueFriendAlert(body, alert);
  if (!Notification.isSupported()) return;
  const notification = new Notification({ title: "Solkair Friends", body });
  notification.on("click", () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
    if (!alert.server) return;
    const address = formatServerAddress(alert.server.address, alert.server.port);
    const friend = presenceService.getSnapshot().users.find((user) =>
      user.userId === alert.userId && user.server === address
    );
    if (friend) window.webContents.send("friends:join-alert", friend.userId);
  });
  notification.show();
});

function getIntegrationSnapshot(): IntegrationSnapshot {
  return {
    settings: { ...integrationSettings },
    discord: discordPresenceService?.getSnapshot() ?? { status: "not_configured", error: null },
    spotify: spotifyService?.getSnapshot() ?? {
      configured: false,
      connected: false,
      isPlaying: false,
      trackName: null,
      artists: [],
      album: null,
      progressMs: 0,
      durationMs: 0,
      error: null,
    },
  };
}

function publishIntegrationSnapshot(): void {
  const snapshot = getIntegrationSnapshot();
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.webContents.isDestroyed()) {
      window.webContents.send("integrations:state", snapshot);
    }
  }
}

function getBrandingDirectory(): string {
  return app.isPackaged
    ? path.join(path.dirname(process.execPath), "branding")
    : path.resolve(__dirname, "../../../branding");
}

function getRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Invalid branding configuration: ${label} must be an object.`);
  }
  return value as Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLauncherFont(value: unknown): value is LauncherSettings["fontFamily"] {
  return value === "system" || value === "rounded" || value === "serif" || value === "monospace";
}

function parseSettingsPatch(value: unknown): Partial<LauncherSettings> {
  if (!isRecord(value)) throw new Error("Invalid launcher settings update.");
  const allowedKeys = new Set([
    "locale",
    "theme",
    "accentColor",
    "fontFamily",
    "minecraftDirectory",
    "logsDirectory",
    "javaPath",
    "javaMajor",
  ]);
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) {
    throw new Error("Launcher settings update contains unsupported fields.");
  }

  const patch: Partial<LauncherSettings> = {};
  if ("locale" in value) {
    const locales = ["en", "es", "ja", "zh-SG", "fr", "nl"];
    if (typeof value.locale !== "string" || !locales.includes(value.locale)) {
      throw new Error("Choose a supported launcher language.");
    }
    patch.locale = value.locale as LauncherSettings["locale"];
  }
  if ("theme" in value) {
    const themes = ["emerald", "red", "purple", "custom"];
    if (typeof value.theme !== "string" || !themes.includes(value.theme)) {
      throw new Error("Choose a supported launcher theme.");
    }
    patch.theme = value.theme as LauncherSettings["theme"];
  }
  if ("accentColor" in value) {
    if (typeof value.accentColor !== "string") throw new Error("Invalid accent color.");
    patch.accentColor = value.accentColor;
  }
  if ("fontFamily" in value) {
    if (!isLauncherFont(value.fontFamily)) throw new Error("Choose a supported launcher font.");
    patch.fontFamily = value.fontFamily;
  }
  for (const key of ["minecraftDirectory", "logsDirectory", "javaPath"] as const) {
    if (key in value) {
      if (typeof value[key] !== "string") throw new Error(`Invalid ${key}.`);
      patch[key] = value[key];
    }
  }
  if ("javaMajor" in value) {
    if (
      value.javaMajor !== null &&
      (typeof value.javaMajor !== "number" || !Number.isInteger(value.javaMajor))
    ) {
      throw new Error("Java major version must be a whole number.");
    }
    patch.javaMajor = value.javaMajor as number | null;
  }
  return patch;
}

function parseNewServer(value: unknown): NewServerProfile {
  if (
    !isRecord(value) ||
    typeof value.name !== "string" ||
    typeof value.address !== "string" ||
    typeof value.port !== "number" ||
    (value.requiredMcVersion !== undefined && typeof value.requiredMcVersion !== "string")
  ) {
    throw new Error("Invalid server profile.");
  }
  return {
    name: value.name,
    address: value.address,
    port: value.port,
    ...(typeof value.requiredMcVersion === "string"
      ? { requiredMcVersion: value.requiredMcVersion }
      : {}),
  };
}

function formatServerAddress(address: string, port: number): string {
  const formattedAddress = address.includes(":") && !address.startsWith("[")
    ? `[${address}]`
    : address;
  return port === 25565 ? formattedAddress : `${formattedAddress}:${port}`;
}

async function resolveJavaPath(configuredPath: string, requiredMajor: number): Promise<string> {
  const runtimeMajor = getCompatibleRuntimeMajor(requiredMajor);
  try {
    const { stdout, stderr } = await execFileAsync(configuredPath, ["-version"], {
      timeout: 10000,
      windowsHide: true,
      encoding: "utf8",
    });
    const output = `${stdout}\n${stderr}`;
    if (parseJavaMajor(output) === runtimeMajor) return configuredPath;
  } catch (error) {
    if (!isRecord(error) || error.code !== "ENOENT") {
      throw new Error(
        `Could not run the selected Java executable (${configuredPath}): ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  if (!launcherStateStore) throw new Error("Launcher settings are unavailable.");
  const runtime = await javaRuntimeManager.install(
    runtimeMajor,
    path.join(app.getPath("userData"), "runtimes")
  );
  await launcherStateStore.updateSettings({
    javaPath: runtime.javaPath,
    javaMajor: runtime.major,
  });
  return runtime.javaPath;
}

function parseJavaMajor(output: string): number | undefined {
  const match = output.match(/(?:java|openjdk)[^\r\n]*?["']?(\d+)(?:\.(\d+))?/i);
  if (!match) return undefined;
  const first = Number(match[1]);
  const second = match[2] === undefined ? undefined : Number(match[2]);
  return first === 1 && second !== undefined ? second : first;
}

function getString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Invalid branding configuration: ${key} must be a non-empty string.`);
  }
  return value;
}

async function readBrandingConfig(): Promise<Record<string, unknown>> {
  const configText = await readFile(
    path.join(getBrandingDirectory(), "branding.config.json"),
    "utf8"
  );
  return getRecord(JSON.parse(configText) as unknown, "root");
}

async function loadBranding(): Promise<{
  launcherName: string;
  clientName: string;
  version: string;
  logoDataUrl: string;
}> {
  const brandingDirectory = getBrandingDirectory();
  const config = await readBrandingConfig();
  const identity = getRecord(config.identity, "identity");
  const assets = getRecord(config.assets, "assets");
  const logoPath = path.resolve(brandingDirectory, getString(assets, "clientLogo"));
  const relativeLogoPath = path.relative(brandingDirectory, logoPath);
  if (
    relativeLogoPath === ".." ||
    relativeLogoPath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativeLogoPath)
  ) {
    throw new Error("Invalid branding configuration: clientLogo must stay inside the branding directory.");
  }

  const mimeTypeByExtension: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
  };
  const mimeType = mimeTypeByExtension[path.extname(logoPath).toLowerCase()];
  if (!mimeType) {
    throw new Error("Unsupported branding logo format.");
  }

  const logo = await readFile(logoPath);
  return {
    launcherName: getString(identity, "launcherName"),
    clientName: getString(identity, "clientName"),
    version: getString(identity, "version"),
    logoDataUrl: `data:${mimeType};base64,${logo.toString("base64")}`,
  };
}

async function getMicrosoftAuthConfiguration(): Promise<{ clientId: string; tenant: string }> {
  const environmentClientId = process.env.SOLKAIR_MICROSOFT_CLIENT_ID?.trim();
  const config = await readBrandingConfig();
  const auth = config.auth === undefined ? {} : getRecord(config.auth, "auth");
  const configuredClientId = auth.microsoftClientId;
  let clientId = environmentClientId;
  if (!clientId) {
    if (typeof configuredClientId !== "string") {
      throw new Error("Invalid branding configuration: auth.microsoftClientId must be a string.");
    }
    clientId = configuredClientId.trim();
    if (!clientId) {
      throw new Error(
        "Set auth.microsoftClientId in branding/branding.config.json before signing in."
      );
    }
  }

  const configuredTenant = auth.tenant;
  if (configuredTenant !== undefined && (
    typeof configuredTenant !== "string" || !configuredTenant.trim()
  )) {
    throw new Error("Invalid branding configuration: auth.tenant must be a non-empty string.");
  }
  return {
    clientId,
    tenant: typeof configuredTenant === "string" ? configuredTenant.trim() : "consumers",
  };
}

ipcMain.handle("branding:get", loadBranding);
ipcMain.handle("auth:session:get", (): ActiveAccount | null => {
  if (!sessionRepository) throw new Error("Session storage is unavailable.");
  const account = sessionRepository.getActiveAccount();
  return account?.isDevTestProfile && !isDevTestProfileEnabled ? null : account;
});
ipcMain.handle("auth:dev-test-profile:enabled", (): boolean => isDevTestProfileEnabled);
ipcMain.handle("auth:dev-test-profile:activate", (): ActiveAccount => {
  if (sessionRefreshPending) throw new Error("Wait for Minecraft authentication to finish.");
  if (!isDevTestProfileEnabled) {
    throw new Error("The development test profile is disabled.");
  }
  if (!sessionRepository) throw new Error("Session storage is unavailable.");
  const account = sessionRepository.activateDevTestProfile();
  spotifyControlBridge?.clearFriendAlerts();
  presenceService.setAccount(account);
  return account;
});
ipcMain.handle("auth:microsoft:device-code:start", async (event): Promise<ActiveAccount> => {
  if (sessionRefreshPending) throw new Error("Wait for Minecraft authentication to finish.");
  if (activeDeviceCodeController) {
    throw new Error("A Microsoft sign-in is already in progress.");
  }
  if (!sessionRepository) throw new Error("Session storage is unavailable.");
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error("Secure credential storage is unavailable on this device.");
  }

  const controller = new AbortController();
  const onSenderDestroyed = (): void => controller.abort();
  event.sender.once("destroyed", onSenderDestroyed);
  activeDeviceCodeController = controller;
  try {
    const authConfiguration = await getMicrosoftAuthConfiguration();
    const auth = new SolkairMicrosoftAuth(
      authConfiguration.clientId,
      authConfiguration.tenant
    );
    const session = await auth.beginDeviceCodeLogin(
      (prompt: MicrosoftDeviceCodePrompt) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send("auth:microsoft:device-code", prompt);
        }
      },
      controller.signal
    );
    const account = sessionRepository.saveActiveSession(session, (refreshToken) =>
      safeStorage.encryptString(refreshToken).toString("base64")
    );
    spotifyControlBridge?.clearFriendAlerts();
    presenceService.setAccount(account);
    return account;
  } finally {
    event.sender.removeListener("destroyed", onSenderDestroyed);
    if (activeDeviceCodeController === controller) {
      activeDeviceCodeController = undefined;
    }
  }
});
ipcMain.handle("auth:microsoft:device-code:cancel", (): void => {
  activeDeviceCodeController?.abort();
});
ipcMain.handle("content:list", async () => {
  if (!contentLibrary) throw new Error("Content library is unavailable.");
  return contentLibrary.list();
});
ipcMain.handle("content:import-modpack", async (event): Promise<InstalledModpack | null> => {
  if (!contentLibrary) throw new Error("Content library is unavailable.");
  const parent = BrowserWindow.fromWebContents(event.sender);
  const options: OpenDialogOptions = {
    title: "Import a Modrinth modpack",
    filters: [{ name: "Modrinth modpack", extensions: ["mrpack"] }],
    properties: ["openFile"],
  };
  const selection = parent
    ? await dialog.showOpenDialog(parent, options)
    : await dialog.showOpenDialog(options);
  const selectedPath = selection.filePaths[0];
  if (selection.canceled || !selectedPath) return null;

  return contentLibrary.installModpack(selectedPath, (stage, percent) => {
    if (!event.sender.isDestroyed()) {
      event.sender.send("content:progress", { operation: "modpack", stage, percent });
    }
  });
});
ipcMain.handle(
  "content:import-resource-pack",
  async (): Promise<ImportedResourcePack | null> => {
    if (!contentLibrary) throw new Error("Content library is unavailable.");
    const selection = await dialog.showOpenDialog({
      title: "Import a resource pack",
      filters: [{ name: "Minecraft resource pack", extensions: ["zip"] }],
      properties: ["openFile"],
    });
    const selectedPath = selection.filePaths[0];
    if (selection.canceled || !selectedPath) return null;
    return contentLibrary.importResourcePack(selectedPath);
  }
);

ipcMain.handle("settings:get", async (): Promise<LauncherSettings> => {
  if (!launcherStateStore) throw new Error("Launcher settings are unavailable.");
  return launcherStateStore.getSettings();
});
ipcMain.handle("settings:update", async (_event, value: unknown): Promise<LauncherSettings> => {
  if (!launcherStateStore) throw new Error("Launcher settings are unavailable.");
  return launcherStateStore.updateSettings(parseSettingsPatch(value));
});
ipcMain.handle("settings:choose-directory", async (event, kind: unknown): Promise<string | null> => {
  if (kind !== "minecraft" && kind !== "logs") throw new Error("Choose a valid launcher folder.");
  const parent = BrowserWindow.fromWebContents(event.sender);
  const options: OpenDialogOptions = {
    title: kind === "minecraft" ? "Choose Minecraft download folder" : "Choose log folder",
    properties: ["openDirectory", "createDirectory"],
  };
  const selection = parent
    ? await dialog.showOpenDialog(parent, options)
    : await dialog.showOpenDialog(options);
  return selection.canceled ? null : selection.filePaths[0] ?? null;
});
ipcMain.handle("settings:choose-java", async (event): Promise<string | null> => {
  const parent = BrowserWindow.fromWebContents(event.sender);
  const options: OpenDialogOptions = {
    title: "Choose Java executable",
    filters: [{ name: "Java executable", extensions: process.platform === "win32" ? ["exe"] : ["*"] }],
    properties: ["openFile"],
  };
  const selection = parent
    ? await dialog.showOpenDialog(parent, options)
    : await dialog.showOpenDialog(options);
  return selection.canceled ? null : selection.filePaths[0] ?? null;
});
ipcMain.handle("settings:java:detect", async (_event, value: unknown) => {
  if (typeof value !== "string" || !value.trim()) throw new Error("Choose a Java executable first.");
  const { stdout, stderr } = await execFileAsync(value, ["-version"], {
    timeout: 10000,
    windowsHide: true,
    encoding: "utf8",
  });
  const output = `${stdout}\n${stderr}`.trim();
  const match = output.match(/(?:java|openjdk)[^0-9]*(?:version\s+)?["']?(?:1\.)?(\d+)/i);
  const major = match ? Number(match[1]) : Number.NaN;
  if (!Number.isInteger(major) || major < 1 || major > 99) {
    throw new Error("Could not read the Java major version from this executable.");
  }
  return { major, output };
});
ipcMain.handle("settings:java:download", async (_event, value: unknown) => {
  if (value !== 8 && value !== 17 && value !== 21 && value !== 25) {
    throw new Error("Choose Java 8, 17, 21, or 25 to download.");
  }
  if (!launcherStateStore) throw new Error("Launcher settings are unavailable.");
  const installed = await javaRuntimeManager.install(
    value,
    path.join(app.getPath("userData"), "runtimes")
  );
  await launcherStateStore.updateSettings({
    javaPath: installed.javaPath,
    javaMajor: installed.major,
  });
  return installed;
});
ipcMain.handle("servers:list", async (): Promise<ServerProfile[]> => {
  if (!launcherStateStore) throw new Error("Server profiles are unavailable.");
  return launcherStateStore.listServers();
});
ipcMain.handle("servers:status", async (_event, value: unknown) => {
  if (!launcherStateStore || typeof value !== "string") {
    throw new Error("Select a valid server profile to check.");
  }
  const server = (await launcherStateStore.listServers()).find((item) => item.id === value);
  if (!server) throw new Error("Server profile was not found.");
  return pingMinecraftServer(server.address, server.port);
});
ipcMain.handle("servers:add", async (_event, value: unknown): Promise<ServerProfile> => {
  if (!launcherStateStore) throw new Error("Server profiles are unavailable.");
  return launcherStateStore.addServer(parseNewServer(value));
});
ipcMain.handle("servers:delete", async (_event, value: unknown): Promise<void> => {
  if (!launcherStateStore || typeof value !== "string") {
    throw new Error("Select a valid server profile to remove.");
  }
  await launcherStateStore.deleteServer(value);
});
ipcMain.handle("servers:copy", async (_event, value: unknown): Promise<void> => {
  if (!launcherStateStore || typeof value !== "string") {
    throw new Error("Select a valid server profile to copy.");
  }
  const server = (await launcherStateStore.listServers()).find((item) => item.id === value);
  if (!server) throw new Error("Server profile was not found.");
  clipboard.writeText(formatServerAddress(server.address, server.port));
});
ipcMain.handle("presence:state:get", () => presenceService.getSnapshot());
ipcMain.handle("integrations:state:get", () => getIntegrationSnapshot());
ipcMain.handle("integrations:update", async (_event, value: unknown): Promise<IntegrationSnapshot> => {
  if (!isRecord(value)) throw new Error("Integration settings must be an object.");
  const allowedKeys = new Set(["discordApplicationId", "spotifyClientId"]);
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) {
    throw new Error("Integration settings contain unsupported fields.");
  }
  const discordApplicationId = value.discordApplicationId;
  const spotifyClientId = value.spotifyClientId;
  if (typeof discordApplicationId !== "string" || typeof spotifyClientId !== "string") {
    throw new Error("Discord and Spotify IDs must be strings.");
  }
  const next = {
    discordApplicationId: discordApplicationId.trim(),
    spotifyClientId: spotifyClientId.trim(),
  };
  if (next.discordApplicationId && !/^\d{17,20}$/.test(next.discordApplicationId)) {
    throw new Error("Discord Application ID must be a 17–20 digit ID.");
  }
  if (next.spotifyClientId && !/^[A-Za-z0-9_-]{20,128}$/.test(next.spotifyClientId)) {
    throw new Error("Spotify Client ID format is invalid.");
  }
  if (!spotifyService || !discordPresenceService) {
    throw new Error("Integrations are not initialized.");
  }
  await spotifyService.setClientId(next.spotifyClientId);
  discordPresenceService.setApplicationId(next.discordApplicationId);
  await writeIntegrationSettings(
    path.join(app.getPath("userData"), "integrations.json"),
    next
  );
  integrationSettings = next;
  publishIntegrationSnapshot();
  return getIntegrationSnapshot();
});
ipcMain.handle("spotify:connect", async (): Promise<IntegrationSnapshot> => {
  if (!spotifyService) throw new Error("Spotify integration is unavailable.");
  await spotifyService.connect();
  return getIntegrationSnapshot();
});
ipcMain.handle("spotify:disconnect", async (): Promise<IntegrationSnapshot> => {
  if (!spotifyService) throw new Error("Spotify integration is unavailable.");
  await spotifyService.disconnect();
  return getIntegrationSnapshot();
});
ipcMain.handle("spotify:control", async (_event, value: unknown): Promise<IntegrationSnapshot> => {
  if (!spotifyService) throw new Error("Spotify integration is unavailable.");
  const actions = new Set<SpotifyControl>(["toggle", "play", "pause", "next", "previous"]);
  if (typeof value !== "string" || !actions.has(value as SpotifyControl)) {
    throw new Error("Choose a supported Spotify playback action.");
  }
  await spotifyService.control(value as SpotifyControl);
  return getIntegrationSnapshot();
});
ipcMain.handle("spotify:refresh", async (): Promise<IntegrationSnapshot> => {
  if (!spotifyService) throw new Error("Spotify integration is unavailable.");
  await spotifyService.refreshPlayback();
  return getIntegrationSnapshot();
});
ipcMain.handle("spotify:playlists:list", () => getSpotifyPlaylistStore().list());
ipcMain.handle("spotify:playlists:add", (_event, value: unknown) => {
  if (typeof value !== "string") throw new Error("Paste a public Spotify playlist link.");
  return getSpotifyPlaylistStore().add(value);
});
ipcMain.handle("spotify:playlists:remove", (_event, value: unknown) => {
  if (typeof value !== "string") throw new Error("Invalid Spotify playlist.");
  return getSpotifyPlaylistStore().remove(value);
});
ipcMain.handle("spotify:playlists:play", async (_event, value: unknown, shuffle: unknown) => {
  if (typeof value !== "string") throw new Error("Invalid Spotify playlist.");
  if (typeof shuffle !== "boolean") throw new Error("Invalid Spotify shuffle option.");
  if (!spotifyService) throw new Error("Spotify integration is unavailable.");
  const playlists = await getSpotifyPlaylistStore().list();
  if (!playlists.some((playlist) => playlist.id === value)) throw new Error("Playlist not found.");
  const confirmation = await spotifyService.playPlaylist(value, shuffle);
  return { snapshot: getIntegrationSnapshot(), confirmation };
});
ipcMain.handle("skin:get", async (_event, refresh: unknown) => {
  if (typeof refresh !== "boolean") throw new Error("Invalid skin refresh option.");
  if (!sessionRepository) throw new Error("Session storage is unavailable.");
  const account = sessionRepository.getActiveAccount();
  if (!account || account.isDevTestProfile) throw new Error("Sign in with a Minecraft account to load your skin.");
  return getSkinService().getSkin(account.uuid, refresh, account.username);
});
ipcMain.handle("skin:overlays:list", () => getSkinService().listOverlays());
ipcMain.handle("appearance:list", () => getAppearancePresets().list());
ipcMain.handle("appearance:import", async (event, kind: unknown, model: unknown) => {
  if ((kind !== "skins" && kind !== "capes") ||
      (kind === "skins" && model !== "classic" && model !== "slim")) throw new Error("Invalid appearance preset.");
  const parent = BrowserWindow.fromWebContents(event.sender);
  const options: OpenDialogOptions = { title: `Choose a ${kind === "skins" ? "skin" : "cape"} PNG`, properties: ["openFile"], filters: [{ name: "PNG images", extensions: ["png"] }] };
  const selection = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options);
  if (selection.canceled || !selection.filePaths[0]) return null;
  const file = selection.filePaths[0];
  if ((await stat(file)).size > 2 * 1024 * 1024) throw new Error("PNG is too large.");
  return getAppearancePresets().add(kind, path.basename(file).slice(0, 100), await readFile(file),
    model === "classic" || model === "slim" ? model : undefined);
});
ipcMain.handle("appearance:select", (_event, kind: unknown, id: unknown) => {
  if ((kind !== "skins" && kind !== "capes") || (id !== null && typeof id !== "string")) throw new Error("Invalid appearance preset.");
  return getAppearancePresets().select(kind, id);
});
ipcMain.handle("appearance:remove", (_event, kind: unknown, id: unknown) => {
  if ((kind !== "skins" && kind !== "capes") || typeof id !== "string") throw new Error("Invalid appearance preset.");
  return getAppearancePresets().remove(kind, id);
});
ipcMain.handle("appearance:rename", (_event, kind: unknown, id: unknown, name: unknown) => {
  if ((kind !== "skins" && kind !== "capes") || typeof id !== "string" || typeof name !== "string") {
    throw new Error("Invalid appearance preset.");
  }
  return getAppearancePresets().rename(kind, id, name);
});
function requireAppearanceAccount(): ActiveAccount {
  const account = sessionRepository?.getActiveAccount();
  if (!account || account.isDevTestProfile) throw new Error("Sign in with a Minecraft account first.");
  return account;
}
ipcMain.handle("appearance:owned-capes", async () => {
  const session = await refreshMinecraftSession(requireAppearanceAccount().uuid);
  return minecraftAppearance.listCapes(session.mcAccessToken);
});
ipcMain.handle("appearance:upload-skin", async (_event, id: unknown) => {
  if (typeof id !== "string") throw new Error("Invalid skin preset.");
  const account = requireAppearanceAccount();
  const preset = (await getAppearancePresets().list()).skins.find((item) => item.id === id);
  if (!preset || !preset.model) throw new Error("Skin preset not found.");
  const session = await refreshMinecraftSession(account.uuid);
  await minecraftAppearance.uploadSkin(session.mcAccessToken, parsePngDataUrl(preset.dataUrl), preset.model);
});
ipcMain.handle("appearance:sync-preview", async (_event, data: unknown, model: unknown) => {
  if (typeof data !== "string" || (model !== "classic" && model !== "slim")) throw new Error("Invalid skin preview.");
  const png = parsePngDataUrl(data);
  validateSkinPng(png);
  const image = nativeImage.createFromBuffer(png);
  const size = image.getSize();
  if (image.isEmpty() || size.width !== 64 || size.height !== 64) {
    throw new Error("Minecraft profile skins must be 64 by 64 pixels. HD previews cannot be synced.");
  }
  const session = await refreshMinecraftSession(requireAppearanceAccount().uuid);
  await minecraftAppearance.uploadSkin(session.mcAccessToken, png, model);
});
ipcMain.handle("appearance:set-cape", async (_event, id: unknown) => {
  if (id !== null && typeof id !== "string") throw new Error("Invalid Minecraft cape.");
  const session = await refreshMinecraftSession(requireAppearanceAccount().uuid);
  await minecraftAppearance.setCape(session.mcAccessToken, id);
});
ipcMain.handle("skin:overlays:import", async (event) => {
  const parent = BrowserWindow.fromWebContents(event.sender);
  const options: OpenDialogOptions = { title: "Choose a skin overlay", properties: ["openFile"], filters: [{ name: "PNG images", extensions: ["png"] }] };
  const selection = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options);
  if (selection.canceled || !selection.filePaths[0]) return null;
  const file = selection.filePaths[0];
  if ((await stat(file)).size > 2 * 1024 * 1024) throw new Error("Overlay PNG is too large.");
  return getSkinService().addOverlay(path.basename(file), await readFile(file));
});
ipcMain.handle("skin:overlays:update", (_event, id: unknown, patch: unknown) => {
  if (typeof id !== "string" || !isRecord(patch)) throw new Error("Invalid skin overlay update.");
  const allowed = new Set(["enabled", "opacity", "move", "remove"]);
  if (
    Object.keys(patch).some((key) => !allowed.has(key)) ||
    (patch.enabled !== undefined && typeof patch.enabled !== "boolean") ||
    (patch.opacity !== undefined && (typeof patch.opacity !== "number" || !Number.isFinite(patch.opacity) || patch.opacity < 0 || patch.opacity > 1)) ||
    (patch.move !== undefined && patch.move !== "up" && patch.move !== "down") ||
    (patch.remove !== undefined && typeof patch.remove !== "boolean")
  ) throw new Error("Invalid skin overlay update.");
  return getSkinService().updateOverlay(id, {
    ...(typeof patch.enabled === "boolean" ? { enabled: patch.enabled } : {}),
    ...(typeof patch.opacity === "number" ? { opacity: patch.opacity } : {}),
    ...(patch.move === "up" || patch.move === "down" ? { move: patch.move } : {}),
    ...(typeof patch.remove === "boolean" ? { remove: patch.remove } : {}),
  });
});
ipcMain.handle("skin:export", async (event, data: unknown) => {
  if (typeof data !== "string") throw new Error("Invalid skin PNG data.");
  const png = parsePngDataUrl(data);
  validateSkinPng(png);
  const parent = BrowserWindow.fromWebContents(event.sender);
  const options = { title: "Export skin", defaultPath: "solkair-skin.png", filters: [{ name: "PNG images", extensions: ["png"] }] };
  const selection = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options);
  if (selection.canceled || !selection.filePath) return false;
  const service = getSkinService();
  await mkdir(service.cacheDirectory, { recursive: true });
  const cacheDirectory = (await realpath(service.cacheDirectory)).toLowerCase();
  const parentDirectory = (await realpath(path.dirname(selection.filePath))).toLowerCase();
  if (parentDirectory === cacheDirectory || parentDirectory.startsWith(`${cacheDirectory}${path.sep}`)) {
    throw new Error("Export the skin outside the original skin cache.");
  }
  const temporary = path.join(path.dirname(selection.filePath), `.solkair-skin-${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, png, { flag: "wx" });
    await rename(temporary, selection.filePath);
  } finally {
    await rm(temporary, { force: true });
  }
  return true;
});
ipcMain.handle("bedrock:installed", () => bedrockIntegration.isInstalled());
ipcMain.handle("bedrock:launch", () => bedrockIntegration.launch());
ipcMain.handle("friends:request", (_event, value: unknown) => {
  if (typeof value !== "string") throw new Error("Enter a valid player ID.");
  return presenceService.requestFriend(value.trim());
});
ipcMain.handle("friends:request:username", (_event, value: unknown) => {
  if (typeof value !== "string") throw new Error("Enter a valid username.");
  return presenceService.requestFriendByUsername(value.trim());
});
ipcMain.handle("auth:player-id:copy", (): string => {
  if (!sessionRepository) throw new Error("Session storage is unavailable.");
  const account = sessionRepository.getActiveAccount();
  if (!account || (account.isDevTestProfile && !isDevTestProfileEnabled)) {
    throw new Error("Sign in before copying your player ID.");
  }
  clipboard.writeText(account.uuid);
  return account.uuid;
});
ipcMain.handle("friends:respond", (_event, value: unknown) => {
  if (!isRecord(value) || typeof value.userId !== "string" || typeof value.accept !== "boolean") {
    throw new Error("Invalid friend response.");
  }
  return presenceService.respondToFriendRequest(value.userId, value.accept);
});
ipcMain.handle("friends:remove", (_event, value: unknown) => {
  if (typeof value !== "string") throw new Error("Select a valid friend.");
  return presenceService.removeFriend(value);
});
ipcMain.handle("friends:block", (_event, value: unknown, blocked: unknown) => {
  if (typeof value !== "string" || typeof blocked !== "boolean") throw new Error("Invalid block request.");
  return presenceService.blockFriend(value.trim(), blocked);
});
ipcMain.handle("friends:share-server", (_event, enabled: unknown): void => {
  if (typeof enabled !== "boolean") throw new Error("Invalid server-sharing option.");
  if (enabled && activeMinecraftProcess && !gameMatchesActiveAccount()) {
    throw new Error("The running game belongs to a different account. Close it before sharing.");
  }
  presenceService.setShareServer(enabled);
});
ipcMain.handle("launcher:open-minecraft-folder", async (): Promise<void> => {
  if (!launcherStateStore) throw new Error("Launcher settings are unavailable.");
  const settings = await launcherStateStore.getSettings();
  await mkdir(settings.minecraftDirectory, { recursive: true });
  const error = await shell.openPath(settings.minecraftDirectory);
  if (error) throw new Error(`Could not open the Minecraft folder: ${error}`);
});
ipcMain.handle("launcher:open-screenshots-folder", async (): Promise<void> => {
  if (!launcherStateStore) throw new Error("Launcher settings are unavailable.");
  const settings = await launcherStateStore.getSettings();
  const screenshotsDirectory = path.join(settings.minecraftDirectory, "screenshots");
  await mkdir(screenshotsDirectory, { recursive: true });
  const error = await shell.openPath(screenshotsDirectory);
  if (error) throw new Error(`Could not open the screenshots folder: ${error}`);
});
ipcMain.handle("launcher:open-logs-folder", async (): Promise<void> => {
  if (!launcherStateStore) throw new Error("Launcher settings are unavailable.");
  const settings = await launcherStateStore.getSettings();
  await mkdir(settings.logsDirectory, { recursive: true });
  const error = await shell.openPath(settings.logsDirectory);
  if (error) throw new Error(`Could not open the logs folder: ${error}`);
});
ipcMain.handle("modrinth:search", async (_event, value: unknown) => {
  if (!isRecord(value)) throw new Error("Invalid Modrinth search request.");
  const { query, mcVersion, loader, type } = value;
  if (
    typeof query !== "string" ||
    typeof mcVersion !== "string" ||
    typeof loader !== "string" ||
    (type !== "mod" && type !== "resourcepack" && type !== "shader")
  ) {
    throw new Error("Invalid Modrinth search request.");
  }
  return modrinthClient.searchProjects(query, mcVersion, loader, type);
});
ipcMain.handle("modrinth:open-project", async (_event, projectId: unknown, type: unknown) => {
  if (typeof projectId !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(projectId) ||
      (type !== "mod" && type !== "resourcepack" && type !== "shader")) {
    throw new Error("Invalid Modrinth project.");
  }
  await shell.openExternal(`https://modrinth.com/${type}/${projectId}`);
});
ipcMain.handle("updates:state", () => updateService.getSnapshot());
ipcMain.handle("updates:check", () => updateService.check());
ipcMain.handle("updates:download", () => updateService.download());
ipcMain.handle("updates:install", () => updateService.install());
ipcMain.handle("modrinth:install", async (_event, value: unknown) => {
  if (!isRecord(value)) throw new Error("Invalid Modrinth install request.");
  const { projectId, mcVersion, loader, type } = value;
  if (
    typeof projectId !== "string" ||
    typeof mcVersion !== "string" ||
    typeof loader !== "string" ||
    (type !== "mod" && type !== "resourcepack")
  ) {
    throw new Error("Invalid Modrinth install request.");
  }
  if (!launcherStateStore) throw new Error("Launcher settings are unavailable.");
  const settings = await launcherStateStore.getSettings();
  return modrinthClient.installProject(
    projectId,
    mcVersion,
    loader,
    settings.minecraftDirectory,
    type
  );
});
ipcMain.handle("content:import-dropped", async (_event, value: unknown) => {
  if (
    !contentLibrary ||
    !isRecord(value) ||
    !Array.isArray(value.filePaths) ||
    !value.filePaths.every((item) => typeof item === "string") ||
    (value.type !== "mod" && value.type !== "resourcepack")
  ) {
    throw new Error("Invalid dropped content request.");
  }
  if (!launcherStateStore) throw new Error("Launcher settings are unavailable.");
  const settings = await launcherStateStore.getSettings();
  const imported = await contentLibrary.importDroppedContent(
    value.filePaths,
    value.type,
    settings.minecraftDirectory
  );
  return { imported };
});

ipcMain.handle("minecraft:versions:list", () => minecraftVersionCatalog.listVersions());
ipcMain.handle("instances:list", () => getQuickInstances().list());
ipcMain.handle("instances:remove", (_event, id: unknown) => {
  if (typeof id !== "string") throw new Error("Invalid instance ID.");
  return getQuickInstances().remove(id);
});
ipcMain.handle("instances:fabric-versions", (_event, version: unknown) => {
  if (typeof version !== "string") throw new Error("Choose a valid Minecraft version.");
  return fabricLoader.listVersions(version);
});
async function validateInstanceSettings(value: unknown, existing?: QuickInstance): Promise<Omit<QuickInstance, "id" | "slot">> {
  if (!isRecord(value) || typeof value.name !== "string" ||
      typeof value.version !== "string" || (value.loader !== "vanilla" && value.loader !== "fabric") ||
      (value.loaderVersion !== null && typeof value.loaderVersion !== "string")) {
    throw new Error("Invalid instance settings.");
  }
  if (value.loader === "fabric" && typeof value.loaderVersion !== "string") throw new Error("Choose a Fabric loader version.");
  if (value.loader === "vanilla" && value.loaderVersion !== null) {
    throw new Error("Vanilla Minecraft does not use a mod loader.");
  }
  if (!existing || value.version !== existing.version) await minecraftVersionCatalog.getVersion(value.version);
  if (value.loader === "fabric" && typeof value.loaderVersion === "string" &&
      (!existing || value.version !== existing.version || value.loader !== existing.loader || value.loaderVersion !== existing.loaderVersion)) {
    await fabricLoader.getProfile(value.version, value.loaderVersion);
  }
  return {
    name: value.name, version: value.version,
    loader: value.loader, loaderVersion: value.loaderVersion,
  };
}
ipcMain.handle("instances:create", async (_event, value: unknown) => {
  if (!isRecord(value) || typeof value.slot !== "number") throw new Error("Invalid instance settings.");
  const settings = await validateInstanceSettings(value);
  return getQuickInstances().create({ slot: value.slot, ...settings });
});
ipcMain.handle("instances:update", async (_event, id: unknown, value: unknown) => {
  if (typeof id !== "string") throw new Error("Invalid instance ID.");
  const existing = await getQuickInstances().get(id);
  const settings = await validateInstanceSettings(value, existing);
  return getQuickInstances().update(id, settings);
});
ipcMain.handle("instances:install", async (_event, value: unknown) => {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.projectId !== "string" ||
      (value.type !== "mod" && value.type !== "resourcepack" && value.type !== "shader")) throw new Error("Invalid instance content.");
  const instance = await getQuickInstances().get(value.id);
  if (value.type === "mod" && instance.loader !== "fabric") throw new Error("This instance uses vanilla Minecraft and cannot load mods.");
  if (value.type === "shader" && instance.loader !== "fabric") throw new Error("Shader packs require a Fabric instance with Iris.");
  return modrinthClient.installProject(value.projectId, instance.version, instance.loader,
    getQuickInstances().directory(instance.id), value.type);
});
ipcMain.handle("curseforge:configured", () => curseForge.configured());
ipcMain.handle("curseforge:search", (_event, query: unknown, version: unknown) => {
  if (typeof query !== "string" || typeof version !== "string") throw new Error("Invalid CurseForge search.");
  return curseForge.search(query, version);
});
ipcMain.handle("instances:install-curseforge", async (_event, id: unknown, projectId: unknown) => {
  if (typeof id !== "string" || typeof projectId !== "string") throw new Error("Invalid CurseForge installation.");
  const instance = await getQuickInstances().get(id);
  if (instance.loader !== "fabric") throw new Error("This instance cannot load Fabric mods.");
  return curseForge.install(projectId, instance.version, getQuickInstances().directory(instance.id));
});
ipcMain.handle("instances:open-folder", async (_event, id: unknown) => {
  if (typeof id !== "string") throw new Error("Invalid instance ID.");
  const instance = await getQuickInstances().get(id);
  const error = await shell.openPath(getQuickInstances().directory(instance.id));
  if (error) throw new Error(`Could not open the instance folder: ${error}`);
});
ipcMain.handle("minecraft:launch", async (event, versionId: unknown, serverId: unknown, serverAddress: unknown, loader: unknown, instanceId: unknown) => {
  if (typeof versionId !== "string" || !versionId) {
    throw new Error("Select a Minecraft version before launching.");
  }
  if (loader !== undefined && loader !== "vanilla" && loader !== "fabric") {
    throw new Error("Only vanilla and Fabric launches are currently supported.");
  }
  if (instanceId !== undefined && typeof instanceId !== "string") throw new Error("Invalid instance ID.");
  const directServer = serverAddress === undefined
    ? undefined
    : parseMinecraftServerAddress(serverAddress);
  if (directServer && serverId !== undefined) {
    throw new Error("Choose either a saved server profile or a direct server address.");
  }
  if (minecraftLaunchInProgress) {
    throw new Error("A Minecraft launch is already being prepared.");
  }
  if (activeMinecraftProcess && activeMinecraftProcess.exitCode === null) {
    throw new Error("Minecraft is already running.");
  }
  if (!sessionRepository) throw new Error("Session storage is unavailable.");
  if (!launcherStateStore) throw new Error("Launcher settings are unavailable.");

  const account = sessionRepository.getActiveAccount();
  if (!account) {
    throw new Error("Sign in with a Microsoft account before launching Minecraft.");
  }
  if (account.isDevTestProfile) {
    throw new Error(
      "The offline Dev Test Account cannot authenticate Minecraft. Sign in with Microsoft to play."
    );
  }
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error("Secure credential storage is unavailable on this device.");
  }

  minecraftLaunchInProgress = true;
  try {
    const instance = typeof instanceId === "string" ? await getQuickInstances().get(instanceId) : undefined;
    if (instance && instance.version !== versionId) throw new Error("The selected instance uses a different Minecraft version.");
    const [version, settings, servers] = await Promise.all([
      minecraftVersionCatalog.getVersion(versionId),
      launcherStateStore.getSettings(),
      launcherStateStore.listServers(),
    ]);
    const server = serverId === undefined
      ? undefined
      : typeof serverId === "string"
        ? servers.find((item) => item.id === serverId)
        : undefined;
    if (serverId !== undefined && !server) {
      throw new Error("The selected server profile could not be found.");
    }
    if (server?.requiredMcVersion && server.requiredMcVersion !== version.id) {
      throw new Error(
        `${server.name} requires Minecraft ${server.requiredMcVersion}, not ${version.id}.`
      );
    }
    const targetServer = server ?? directServer;
    const requiredJavaMajor = getMinecraftJavaMajor(version);
    const javaPath = await resolveJavaPath(settings.javaPath, requiredJavaMajor);
    const effectiveLoader = instance?.loader ?? loader;
    const fabricProfile = effectiveLoader === "fabric"
      ? await fabricLoader.getProfile(version.id, instance?.loaderVersion ?? undefined)
      : undefined;
    const session = await refreshMinecraftSession(account.uuid);
    if (fabricProfile) {
      const loaderVersion = fabricProfile.id.slice("fabric-loader-".length, -(version.id.length + 1));
      const resources = isDevelopment
        ? path.join(app.getAppPath(), "resources", "client", "versions")
        : path.join(process.resourcesPath, "client", "versions");
      await installSolkairFabricMods(
        instance ? getQuickInstances().directory(instance.id) : settings.minecraftDirectory,
        resources,
        version.id,
        loaderVersion
      );
    }

    const sendToRenderer = (channel: string, data: unknown): void => {
      if (!event.sender.isDestroyed()) event.sender.send(channel, data);
    };
    const logFileName = `solkair-${Date.now()}-${version.id.replace(/[^A-Za-z0-9._ -]/g, "_")}.log`;
    const logFilePath = path.join(settings.logsDirectory, logFileName);
    await mkdir(settings.logsDirectory, { recursive: true });
    await appendFile(logFilePath, `[${new Date().toISOString()}] Launching Minecraft ${version.id} (${fabricProfile ? "Fabric" : "vanilla"}).\n`);
    const sendLogLine = (line: string): void => {
      const safeLine = line.split(session.mcAccessToken).join("[redacted]");
      sendToRenderer("minecraft:log", safeLine);
      void appendFile(logFilePath, `[${new Date().toISOString()}] ${safeLine}\n`).catch((error: unknown) => {
        console.error("Could not write the Minecraft log file.", error);
        sendToRenderer("minecraft:log", `[ERROR] Could not write launcher logs: ${String(error)}`);
      });
    };
    const launcher = new GameLauncher();
    const child = await launcher.launchInstance(
      {
        gameDirectory: instance ? getQuickInstances().directory(instance.id) : settings.minecraftDirectory,
        version,
        ...(fabricProfile ? { fabricProfile } : {}),
        javaPath,
        jvmArgs: spotifyControlBridge?.getJvmArguments() ?? [],
        ...(targetServer ? { server: targetServer } : {}),
        minRamMb: 2048,
        maxRamMb: 4096,
        auth: {
          accessToken: session.mcAccessToken,
          uuid: session.uuid,
          name: session.username,
        },
      },
      sendLogLine,
      (stage, current, total) =>
        sendToRenderer("minecraft:progress", { stage, current, total })
    );
    activeMinecraftProcess = child;
    activeMinecraftAccountUuid = session.uuid;
    discordPresenceService?.setGameActivity(
      version.id,
      targetServer
        ? formatServerAddress(targetServer.address, targetServer.port)
        : null
    );
    const clearActiveProcess = (): void => {
      if (activeMinecraftProcess !== child) return;
      activeMinecraftProcess = undefined;
      activeMinecraftAccountUuid = undefined;
      discordPresenceService?.setGameActivity();
      presenceService.setServerTarget(null);
      spotifyControlBridge?.clearFriendAlerts();
    };
    child.once("error", (error) => {
      clearActiveProcess();
      sendLogLine(`[ERROR] ${error.message}`);
    });
    child.once("close", (code, signal) => {
      clearActiveProcess();
      sendLogLine(`Minecraft exited (code=${String(code)}, signal=${String(signal)}).`);
      sendToRenderer("minecraft:exit", { version: version.id, code, signal });
    });
    return { started: true, version: version.id };
  } finally {
    minecraftLaunchInProgress = false;
  }
});

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 640,
    minHeight: 500,
    title: "Solkair Launcher",
    backgroundColor: "#0d0f12",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  window.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (isMainFrame) {
      console.error(`Renderer failed to load ${validatedURL} (${errorCode}): ${errorDescription}`);
    }
  });

  if (isDevelopment) {
    void window.loadURL("http://localhost:5173").then(() => {
      window.show();
    }).catch((error: unknown) => {
      console.error("Could not load the development renderer.", error);
    });
  } else {
    void window.loadFile(path.join(__dirname, "../dist/index.html")).then(() => {
      window.show();
    }).catch((error: unknown) => {
      console.error("Could not load the packaged renderer.", error);
    });
  }
}

app.whenReady().then(async () => {
  try {
    await mkdir(app.getPath("userData"), { recursive: true });
    const userDataDirectory = app.getPath("userData");
    const statePath = path.join(userDataDirectory, "launcher-state.json");
    let hasState = true;
    try {
      await stat(statePath);
    } catch (error) {
      if (!isRecord(error) || error.code !== "ENOENT") throw error;
      hasState = false;
    }
    const installerLocale = app.isPackaged && !hasState
      ? await readInstallerLanguage(path.dirname(process.execPath))
      : undefined;
    sessionRepository = new SqliteSessionRepository(
      path.join(userDataDirectory, "solkair.sqlite")
    );
    launcherStateStore = new LauncherStateStore(
      statePath,
      {
        ...(installerLocale ? { locale: installerLocale } : {}),
        minecraftDirectory: path.join(userDataDirectory, "minecraft"),
        logsDirectory: path.join(userDataDirectory, "logs"),
      }
    );
    if (installerLocale) {
      await launcherStateStore.updateSettings({ locale: installerLocale });
    }
    contentLibrary = new LauncherContentLibrary(
      path.join(userDataDirectory, "content")
    );
    integrationSettings = await readIntegrationSettings(
      path.join(userDataDirectory, "integrations.json")
    );
    discordPresenceService = new DiscordPresenceService();
    discordPresenceService.subscribe(publishIntegrationSnapshot);
    discordPresenceService.setApplicationId(integrationSettings.discordApplicationId);
    spotifyService = new SpotifyService(
      path.join(userDataDirectory, "spotify-session.bin"),
      safeStorage,
      (url) => shell.openExternal(url)
    );
    spotifyService.subscribe(publishIntegrationSnapshot);
    await spotifyService.initialize(integrationSettings.spotifyClientId);
    spotifyControlBridge = new SpotifyControlBridge(
      spotifyService,
      () => gameMatchesActiveAccount() && presenceService.getSnapshot().shareServer,
      (target) => {
        if (gameMatchesActiveAccount()) presenceService.setServerTarget(target);
      }
    );
    await spotifyControlBridge.listen();
    const account = sessionRepository.getActiveAccount();
    presenceService.setAccount(
      account?.isDevTestProfile && !isDevTestProfileEnabled ? null : account
    );
  } catch (error) {
    console.error("Could not initialize launcher session storage.", error);
    app.quit();
    return;
  }

  Menu.setApplicationMenu(null);
  createWindow();

  if (app.isPackaged && process.platform === "win32") {
    try {
      await stat(path.join(process.resourcesPath, "app-update.yml"));
      autoUpdater.autoDownload = false;
      autoUpdater.autoInstallOnAppQuit = false;
      autoUpdater.allowPrerelease = false;
      autoUpdater.allowDowngrade = false;
      autoUpdater.disableWebInstaller = true;
      autoUpdater.on("error", (error) => console.error("Launcher update error:", error.message));
      updateService = new UpdateService(autoUpdater);
      updateService.subscribe((snapshot) => {
        for (const window of BrowserWindow.getAllWindows()) {
          if (!window.webContents.isDestroyed()) window.webContents.send("updates:state", snapshot);
        }
      });
      void updateService.check().catch((error: unknown) => console.error("Update check failed:", error));
    } catch (error) {
      if (!isRecord(error) || error.code !== "ENOENT") {
        console.error("Could not configure launcher updates:", error);
        updateService = new UpdateService(null, error instanceof Error ? error.message : "Could not configure launcher updates.");
        for (const window of BrowserWindow.getAllWindows()) {
          if (!window.webContents.isDestroyed()) window.webContents.send("updates:state", updateService.getSnapshot());
        }
      }
    }
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch((error: unknown) => {
  console.error("Could not initialize the launcher.", error);
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  presenceService.disconnect();
  spotifyControlBridge?.close();
  spotifyService?.close();
  discordPresenceService?.close();
  sessionRepository?.close();
  sessionRepository = undefined;
});
