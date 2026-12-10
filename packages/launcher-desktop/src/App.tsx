import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { CSSProperties } from "react";
import {
  Camera,
  Check,
  ChevronRight,
  Copy,
  Disc3,
  FileText,
  Image as ImageIcon,
  Library,
  Music2,
  Package,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings,
  SlidersHorizontal,
  SkipBack,
  SkipForward,
  Sparkles,
  UserRound,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { ContentPanel } from "./components/ContentPanel";
import { IntegrationsPanel } from "./components/IntegrationsPanel";
import { ServersPanel } from "./components/ServersPanel";
import { SettingsPanel } from "./components/SettingsPanel";
import { BedrockPanel } from "./components/BedrockPanel";
import { SkinPanel, SkinPreview } from "./components/SkinPanel";
import { InstanceWizard } from "./components/InstanceWizard";
import { EditInstanceDialog } from "./components/EditInstanceDialog";
import { QuickInstanceTile } from "./components/QuickInstanceTile";
import { formatError, getMessages, getVersionTypeLabel } from "./i18n";
import { compositeSkin } from "./skinPreview";
import { getProgressSummary, progressUpdates } from "./progressUpdates";
import { UpdateControls } from "./components/UpdateControls";
import { getFriendMessages } from "./components/friendMessages";
import { getVersionMessages } from "./components/versionMessages";
import { getHomeMessages } from "./components/homeMessages";
import { getHomeExtraMessages } from "./components/homeExtraMessages";
import { getIntegrationMessages } from "./components/integrationMessages";
import { getAppStatusMessages } from "./components/appStatusMessages";
import { getAppErrorMessages } from "./components/appErrorMessages";
import { getGameProgressLabel } from "./components/progressMessages";
import { getDialogMessages } from "./components/dialogMessages";

type ActivePanel = "servers" | "mods" | "modpack" | "resourcepack" | "settings" | "logs" | "bedrock" | null;

const FONT_FAMILY_BY_ID: Record<LauncherFont, string> = {
  system: 'Inter, "Segoe UI", sans-serif',
  rounded: '"Trebuchet MS", "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  monospace: '"Cascadia Code", Consolas, monospace',
};
const QUICK_TOOLS = [
  { id: "modpack" as const, icon: Package },
  { id: "resourcepack" as const, icon: ImageIcon },
  { id: "servers" as const, icon: Server },
  { id: "screenshots" as const, icon: Camera },
];
const REMEMBERED_FRIEND_VERSION_KEY = "solkair.friend-version.";
const blockMessages: Record<LauncherLocale, { block: string; unblock: string; blocked: string; unavailable: string; confirm: string; done: string; undone: string }> = {
  en: { block: "Block", unblock: "Unblock", blocked: "Blocked players", unavailable: "Blocking requires an updated friends service.", confirm: "Block this player? This removes any friendship or pending request.", done: "Player blocked.", undone: "Player unblocked." },
  es: { block: "Bloquear", unblock: "Desbloquear", blocked: "Jugadores bloqueados", unavailable: "El bloqueo requiere actualizar el servicio de amigos.", confirm: "¿Bloquear a este jugador? Se eliminará la amistad o solicitud pendiente.", done: "Jugador bloqueado.", undone: "Jugador desbloqueado." },
  ja: { block: "ブロック", unblock: "解除", blocked: "ブロック中のプレイヤー", unavailable: "ブロックにはフレンドサービスの更新が必要です。", confirm: "このプレイヤーをブロックしますか？フレンド関係や申請は削除されます。", done: "ブロックしました。", undone: "ブロックを解除しました。" },
  "zh-SG": { block: "屏蔽", unblock: "解除屏蔽", blocked: "已屏蔽的玩家", unavailable: "屏蔽功能需要更新好友服务。", confirm: "屏蔽此玩家？好友关系或待处理请求将被删除。", done: "已屏蔽玩家。", undone: "已解除屏蔽。" },
  fr: { block: "Bloquer", unblock: "Débloquer", blocked: "Joueurs bloqués", unavailable: "Le blocage nécessite une mise à jour du service d'amis.", confirm: "Bloquer ce joueur ? L'amitié ou la demande en attente sera supprimée.", done: "Joueur bloqué.", undone: "Joueur débloqué." },
  nl: { block: "Blokkeren", unblock: "Deblokkeren", blocked: "Geblokkeerde spelers", unavailable: "Blokkeren vereist een bijgewerkte vriendenservice.", confirm: "Deze speler blokkeren? De vriendschap of aanvraag wordt verwijderd.", done: "Speler geblokkeerd.", undone: "Speler gedeblokkeerd." },
};

function getVisibleVersions(
  versions: MinecraftVersionSummary[],
  typeFilter: string,
  search: string
): MinecraftVersionSummary[] {
  const normalizedSearch = search.trim().toLowerCase();
  return versions.filter((version) =>
    (typeFilter === "all" || version.type === typeFilter) &&
    version.id.toLowerCase().includes(normalizedSearch)
  );
}

export function App(): JSX.Element {
  const [versions, setVersions] = useState<MinecraftVersionSummary[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState("");
  const [versionTypeFilter, setVersionTypeFilter] = useState("all");
  const [versionSearch, setVersionSearch] = useState("");
  const [versionBrowserOpen, setVersionBrowserOpen] = useState(false);
  const [modLoader, setModLoader] = useState("fabric");
  const [launchLoader, setLaunchLoader] = useState<"vanilla" | "fabric">("vanilla");
  const [quickInstances, setQuickInstances] = useState<QuickInstance[]>([]);
  const [selectedQuickInstanceId, setSelectedQuickInstanceId] = useState<string | null>(null);
  const selectedQuickInstanceIdRef = useRef<string | null>(null);
  const [instanceWizardSlot, setInstanceWizardSlot] = useState<number | null>(null);
  const [instanceMenuId, setInstanceMenuId] = useState<string | null>(null);
  const [editingInstanceId, setEditingInstanceId] = useState<string | null>(null);
  const closeInstanceMenu = useCallback(() => setInstanceMenuId(null), []);
  const [versionsLoading, setVersionsLoading] = useState(true);
  const [gameLaunching, setGameLaunching] = useState(false);
  const [gameProgress, setGameProgress] = useState<{
    stage: string;
    current: number;
    total: number;
  } | null>(null);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [branding, setBranding] = useState<LauncherBranding | null>(null);
  const [signedInAccount, setSignedInAccount] = useState<LauncherAccount | null>(null);
  const [presence, setPresence] = useState<PresenceSnapshot>({
    status: "disabled",
    users: [],
    friendIds: [],
    blockedIds: null,
    incomingRequests: [],
    error: null,
    shareServer: false,
  });
  const [integrations, setIntegrations] = useState<IntegrationsSnapshot>({
    settings: { discordApplicationId: "", spotifyClientId: "" },
    discord: { status: "not_configured", error: null },
    spotify: {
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
  });
  const [integrationsOpen, setIntegrationsOpen] = useState(false);
  const [integrationBusy, setIntegrationBusy] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [friendRequestsExpanded, setFriendRequestsExpanded] = useState(false);
  const [friendUsername, setFriendUsername] = useState("");
  const [friendUserId, setFriendUserId] = useState("");
  const [joinFriend, setJoinFriend] = useState<PresenceUser | null>(null);
  const [joinVersionId, setJoinVersionId] = useState("");
  const [rememberFriendVersion, setRememberFriendVersion] = useState(false);
  const [friendActionPending, setFriendActionPending] = useState(false);
  const [deviceCode, setDeviceCode] = useState<MicrosoftDeviceCodePrompt | null>(null);
  const [signInPending, setSignInPending] = useState(false);
  const [devTestProfileEnabled, setDevTestProfileEnabled] = useState(false);
  const [settings, setSettings] = useState<LauncherSettings | null>(null);
  const [servers, setServers] = useState<LauncherServerProfile[]>([]);
  const [selectedServerId, setSelectedServerId] = useState("");
  const [contentLibrary, setContentLibrary] = useState<ContentLibraryListing>({
    modpacks: [],
    resourcePacks: [],
  });
  const [contentLoading, setContentLoading] = useState(false);
  const [contentBusy, setContentBusy] = useState(false);
  const [contentProgress, setContentProgress] = useState<{
    operation: "modpack";
    stage: string;
    percent: number;
  } | null>(null);
  const [contentMessage, setContentMessage] = useState<string | null>(null);
  const [gameLogs, setGameLogs] = useState<string[]>([]);
  const [skin, setSkin] = useState<PlayerSkin | null>(null);
  const [skinCanvas, setSkinCanvas] = useState<HTMLCanvasElement | null>(null);
  const [skinOverlays, setSkinOverlays] = useState<SkinOverlay[]>([]);
  const [skinError, setSkinError] = useState<string | null>(null);
  const [skinBusy, setSkinBusy] = useState(false);
  const [skinRendering, setSkinRendering] = useState(false);
  const [skinPanelOpen, setSkinPanelOpen] = useState(false);

  const visibleVersions = getVisibleVersions(versions, versionTypeFilter, versionSearch);
  const latestVersion = versions.find((version) => version.type === "release");
  const selectedQuickInstance = quickInstances.find((item) => item.id === selectedQuickInstanceId);
  const editingInstance = quickInstances.find((item) => item.id === editingInstanceId);
  const selectedVersion = versions.find((version) => version.id === selectedVersionId);
  const selectedServer = servers.find((server) => server.id === selectedServerId);
  const onlineFriends = presence.users.filter((user) => presence.friendIds.includes(user.userId));
  const language = settings?.locale ?? "en";
  const t = getMessages(language);
  const blockText = blockMessages[language];
  const friendsText = getFriendMessages(language);
  const homeText = getHomeMessages(language);
  const homeExtra = getHomeExtraMessages(language);
  const integrationText = getIntegrationMessages(language);
  const statusText = getAppStatusMessages(language);
  const errorText = getAppErrorMessages(language);
  const errorTextRef = useRef(errorText);
  const versionText = getVersionMessages(language);
  const dialogText = getDialogMessages(language);
  const contentTab =
    activePanel === "mods" || activePanel === "modpack" || activePanel === "resourcepack"
      ? activePanel
      : null;
  const themeColor = settings?.accentColor ?? "#10b981";
  const themeStyle = {
    "--accent-color": themeColor,
    "--launcher-font": FONT_FAMILY_BY_ID[settings?.fontFamily ?? "system"],
  } as CSSProperties;

  useEffect(() => {
    errorTextRef.current = errorText;
  }, [errorText]);

  useEffect(() => {
    selectedQuickInstanceIdRef.current = selectedQuickInstanceId;
  }, [selectedQuickInstanceId]);

  useEffect(() => {
    let active = true;
    const unsubscribeDeviceCode = window.solkair.onMicrosoftDeviceCode((prompt) => {
      if (active) setDeviceCode(prompt);
    });
    const unsubscribeProgress = window.solkair.onProgress(setGameProgress);
    const unsubscribeContent = window.solkair.onContentProgress(setContentProgress);
    const unsubscribeLogs = window.solkair.onGameLog((line) => {
      if (active) setGameLogs((current) => [...current.slice(-399), line]);
    });
    const unsubscribePresence = window.solkair.onPresenceState((snapshot) => {
      if (active) setPresence(snapshot);
    });
    const unsubscribeIntegrations = window.solkair.onIntegrationsState((snapshot) => {
      if (active) setIntegrations(snapshot);
    });
    const unsubscribeAccount = window.solkair.onAccountUpdated((account) => {
      if (active) setSignedInAccount(account);
    });
    window.solkair.getIntegrationsSnapshot()
      .then((snapshot) => {
        if (active) setIntegrations(snapshot);
      })
      .catch((error: unknown) => {
        if (active) {
          setNotice(formatError(errorTextRef.current.integrationsRead, error));
        }
      });
    window.solkair.getPresenceSnapshot()
      .then((snapshot) => {
        if (active) setPresence(snapshot);
      })
      .catch((error: unknown) => {
        if (active) {
          setPresence((current) => ({
            ...current,
            status: "disconnected",
            error: formatError(errorTextRef.current.presenceRead, error),
          }));
        }
      });
    window.solkair.listQuickInstances().then((items) => {
      if (active) setQuickInstances(items);
    }).catch((error: unknown) => {
      if (active) setNotice(formatError(errorTextRef.current.instancesLoad, error));
    });

    Promise.all([
      window.solkair.getBranding(),
      window.solkair.getSignedInAccount(),
      window.solkair.isDevTestProfileEnabled(),
      window.solkair.getMinecraftVersions(),
      window.solkair.getLauncherSettings(),
      window.solkair.getServerProfiles(),
      window.solkair.getContentLibrary(),
    ])
      .then(([nextBranding, account, devEnabled, availableVersions, preferences, serverList, library]) => {
        if (!active) return;
        setBranding(nextBranding);
        setSignedInAccount(account);
        setDevTestProfileEnabled(devEnabled);
        setVersions(availableVersions);
        setSettings(preferences);
        setServers(serverList);
        setContentLibrary(library);
        const latestRelease = availableVersions.find((version) => version.type === "release");
        setSelectedVersionId(latestRelease?.id ?? availableVersions[0]?.id ?? "");
      })
      .catch((error: unknown) => {
        if (active) setNotice(formatError(errorTextRef.current.launcherLoad, error));
      })
      .finally(() => {
        if (active) setVersionsLoading(false);
      });

    return () => {
      active = false;
      unsubscribeDeviceCode();
      unsubscribeProgress();
      unsubscribeContent();
      unsubscribeLogs();
      unsubscribePresence();
      unsubscribeIntegrations();
      unsubscribeAccount();
    };
  }, []);

  const refreshContentLibrary = async (): Promise<void> => {
    setContentLibrary(await window.solkair.getContentLibrary());
  };

  const performIntegrationAction = async (
    action: () => Promise<IntegrationsSnapshot>
  ): Promise<void> => {
    if (integrationBusy) throw new Error("A Spotify action is already in progress.");
    setIntegrationBusy(true);
    try {
      setIntegrations(await action());
    } catch (error) {
      setNotice(formatError(errorText.integrationsUpdate, error));
      throw error;
    } finally {
      setIntegrationBusy(false);
    }
  };

  const runSpotifyControl = async (action: SpotifyControl): Promise<void> => {
    try {
      await performIntegrationAction(() => window.solkair.controlSpotify(action));
    } catch {
      // The shared action helper surfaces the error in the launcher notice.
    }
  };

  const connectSpotifyFromHome = async (): Promise<void> => {
    try {
      await performIntegrationAction(() => window.solkair.connectSpotify());
    } catch {
      // The shared action helper surfaces the error in the launcher notice.
    }
  };

  const startSignIn = async (): Promise<void> => {
    if (signInPending) return;
    setNotice(null);
    setSignInPending(true);
    try {
      setSignedInAccount(await window.solkair.startMicrosoftDeviceCodeSignIn());
      setDeviceCode(null);
    } catch (error) {
      setNotice(formatError(errorText.signIn, error));
      setDeviceCode(null);
    } finally {
      setSignInPending(false);
    }
  };

  const activateDevTestProfile = async (): Promise<void> => {
    if (!devTestProfileEnabled || signInPending) return;
    setNotice(null);
    try {
      setSignedInAccount(await window.solkair.activateDevTestProfile());
    } catch (error) {
      setNotice(formatError(errorText.devProfile, error));
    }
  };

  const cancelSignIn = async (): Promise<void> => {
    try {
      await window.solkair.cancelMicrosoftDeviceCodeSignIn();
    } catch (error) {
      setNotice(formatError(errorText.cancelSignIn, error));
    }
    setDeviceCode(null);
  };

  const runFriendAction = async (
    action: () => Promise<void>,
    successMessage: string
  ): Promise<boolean> => {
    if (friendActionPending) return false;
    setFriendActionPending(true);
    setPresence((current) => ({ ...current, error: null }));
    try {
      await action();
      setNotice(successMessage);
      return true;
    } catch (error) {
      const message = formatError(errorText.friendsUpdate, error);
      setPresence((current) => ({ ...current, error: message }));
      return false;
    } finally {
      setFriendActionPending(false);
    }
  };

  const sendFriendRequestById = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const targetUserId = friendUserId.trim();
    if (!targetUserId) return;
    const sent = await runFriendAction(
      () => window.solkair.requestFriend(targetUserId),
      statusText.requestSent(targetUserId)
    );
    if (sent) setFriendUserId("");
  };

  const sendFriendRequestByUsername = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    const username = friendUsername.trim();
    if (!username) return;
    const sent = await runFriendAction(
      () => window.solkair.requestFriendByUsername(username),
      statusText.requestSent(username)
    );
    if (sent) setFriendUsername("");
  };

  const copyPlayerId = async (): Promise<void> => {
    try {
      await window.solkair.copyPlayerId();
      setNotice(statusText.playerIdCopied);
    } catch (error) {
      setNotice(formatError(errorText.copyId, error));
    }
  };

  const respondToFriendRequest = (userId: string, accept: boolean): void => {
    void runFriendAction(
      () => window.solkair.respondToFriendRequest(userId, accept),
      accept ? statusText.requestAccepted : statusText.requestDeclined
    );
  };

  const removeFriend = (userId: string): void => {
    void runFriendAction(
      () => window.solkair.removeFriend(userId),
      statusText.friendRemoved
    );
  };
  const setBlocked = (userId: string, blocked: boolean): void => {
    if (blocked && !window.confirm(blockText.confirm)) return;
    void runFriendAction(() => window.solkair.blockFriend(userId, blocked), blocked ? blockText.done : blockText.undone);
  };

  const joinFriendWithVersion = async (
    friend: PresenceUser,
    versionId: string,
    remember: boolean
  ): Promise<void> => {
    const version = versions.find((item) => item.id === versionId);
    if (!version) {
      setNotice(statusText.selectVersion);
      return;
    }
    if (!friend.server) {
      setNotice(statusText.notSharing(friend.username));
      return;
    }
    let current: PresenceSnapshot;
    try {
      current = await window.solkair.getPresenceSnapshot();
    } catch (error) {
      setNotice(formatError(errorText.verifyServer, error));
      return;
    }
    if (!current.friendIds.includes(friend.userId) ||
        !current.users.some((user) => user.userId === friend.userId && user.server === friend.server)) {
      setNotice(statusText.serverChanged(friend.username));
      setJoinFriend(null);
      return;
    }
    const started = await launchMinecraft(friend.server, version.id);
    if (!started) return;
    try {
      const key = `${REMEMBERED_FRIEND_VERSION_KEY}${friend.userId}`;
      if (remember) localStorage.setItem(key, version.id);
      else localStorage.removeItem(key);
    } catch (error) {
      setNotice(formatError(errorText.saveVersion, error));
    }
    setJoinFriend(null);
  };

  const openFriendJoin = (friend: PresenceUser, chooseVersion = false): void => {
    if (!friend.server) return;
    let remembered: string | null = null;
    try {
      remembered = localStorage.getItem(
        `${REMEMBERED_FRIEND_VERSION_KEY}${friend.userId}`
      );
    } catch (error) {
      setNotice(formatError(errorText.readVersion, error));
    }
    const validRemembered = versions.some((version) => version.id === remembered);
    if (
      !chooseVersion &&
      validRemembered &&
      remembered
    ) {
      void joinFriendWithVersion(friend, remembered, true);
      return;
    }
    setJoinFriend(friend);
    setJoinVersionId(
      validRemembered
        ? remembered!
        : selectedVersionId || versions.find((version) => version.type === "release")?.id || ""
    );
    setRememberFriendVersion(validRemembered);
  };

  useEffect(() => window.solkair.onFriendJoinAlert((userId) => {
    void window.solkair.getPresenceSnapshot().then((snapshot) => {
      const friend = snapshot.users.find((item) => item.userId === userId && snapshot.friendIds.includes(userId));
      if (!friend?.server) {
        setNotice(statusText.noLongerSharing);
        return;
      }
      setFriendsOpen(true);
      openFriendJoin(friend);
    }).catch((error: unknown) => setNotice(formatError(errorTextRef.current.openFriendServer, error)));
  }), [versions, selectedVersionId, gameLaunching, launchLoader, selectedQuickInstanceId, quickInstances, statusText]);

  const launchMinecraft = async (
    serverAddress?: string,
    versionId?: string
  ): Promise<boolean> => {
    const version = versionId
      ? versions.find((item) => item.id === versionId)
      : selectedVersion;
    if (!version || gameLaunching) return false;
    setSelectedVersionId(version.id);
    setNotice(null);
    setGameLaunching(true);
    setGameProgress({ stage: statusText.preparing, current: 0, total: 0 });
    try {
      const result = await window.solkair.launchMinecraft(
        version.id,
        serverAddress ? undefined : selectedServerId || undefined,
        serverAddress,
        launchLoader,
        selectedQuickInstance?.version === version.id ? selectedQuickInstance.id : undefined
      );
      setNotice(serverAddress
        ? statusText.startedToJoin(result.version, serverAddress)
        : selectedServer
          ? statusText.startedFor(result.version, selectedServer.name)
          : statusText.started(result.version));
      setActivePanel("logs");
      return true;
    } catch (error) {
      setNotice(formatError(errorText.launch, error));
      return false;
    } finally {
      setGameLaunching(false);
      setGameProgress(null);
    }
  };

  const changeVersionFilter = (typeFilter: string): void => {
    setVersionTypeFilter(typeFilter);
    const matches = getVisibleVersions(versions, typeFilter, versionSearch);
    if (!matches.some((version) => version.id === selectedVersionId)) {
      setSelectedVersionId(matches[0]?.id ?? "");
    }
  };

  const changeVersionSearch = (search: string): void => {
    setVersionSearch(search);
    const matches = getVisibleVersions(versions, versionTypeFilter, search);
    if (!matches.some((version) => version.id === selectedVersionId)) {
      setSelectedVersionId(matches[0]?.id ?? "");
    }
  };

  const importModpack = async (): Promise<void> => {
    if (contentBusy) return;
    setContentBusy(true);
    setContentMessage(null);
    setContentProgress(null);
    try {
      const installed = await window.solkair.importModpack();
      if (installed) {
        await refreshContentLibrary();
        setContentMessage(statusText.installed(installed.name));
      }
    } catch (error) {
      setContentMessage(formatError(errorText.importModpack, error));
    } finally {
      setContentBusy(false);
      setContentProgress(null);
    }
  };

  const importResourcePack = async (): Promise<void> => {
    if (contentBusy) return;
    setContentBusy(true);
    setContentMessage(null);
    try {
      const imported = await window.solkair.importResourcePack();
      if (imported) {
        await refreshContentLibrary();
        setContentMessage(statusText.imported(imported.fileName));
      }
    } catch (error) {
      setContentMessage(formatError(errorText.importPack, error));
    } finally {
      setContentBusy(false);
    }
  };

  const importDroppedFiles = async (type: "mod" | "resourcepack", paths: string[]): Promise<void> => {
    setContentBusy(true);
    setContentMessage(null);
    try {
      const result = await window.solkair.importDroppedContent(paths, type);
      setContentMessage(statusText.installed(result.imported.join(", ")));
    } catch (error) {
      setContentMessage(formatError(errorText.importFiles, error));
    } finally {
      setContentBusy(false);
    }
  };

  const searchModrinth = async (
    query: string,
    type: ModrinthContentType
  ): Promise<ModrinthProject[]> => {
    if (!selectedVersion) throw new Error(statusText.selectVersion);
    return window.solkair.searchModrinth(query, selectedVersion.id, modLoader, type);
  };

  const installModrinthProject = async (
    projectId: string,
    type: ModrinthContentType
  ): Promise<void> => {
    if (!selectedVersion || contentBusy) return;
    setContentBusy(true);
    setContentMessage(null);
    try {
      const installed = await window.solkair.installModrinthProject(
        projectId,
        selectedVersion.id,
        modLoader,
        type
      );
      setContentMessage(statusText.installed(installed.fileName));
    } catch (error) {
      setContentMessage(formatError(errorText.installProject, error));
    } finally {
      setContentBusy(false);
    }
  };

  const addServer = async (input: NewLauncherServerProfile): Promise<LauncherServerProfile> => {
    const added = await window.solkair.addServerProfile(input);
    setServers((current) => [...current, added]);
    return added;
  };

  const deleteServer = async (id: string): Promise<void> => {
    await window.solkair.deleteServerProfile(id);
    setServers((current) => current.filter((server) => server.id !== id));
  };

  const pingServer = useCallback(
    (id: string): Promise<MinecraftServerStatus> => window.solkair.pingServer(id),
    []
  );

  const updateSettings = async (patch: Partial<LauncherSettings>): Promise<LauncherSettings> => {
    const next = await window.solkair.updateLauncherSettings(patch);
    setSettings(next);
    return next;
  };

  const chooseDirectory = (kind: "minecraft" | "logs"): Promise<string | null> =>
    window.solkair.chooseDirectory(kind);

  const chooseJava = (): Promise<string | null> => window.solkair.chooseJavaExecutable();

  const detectJava = async (javaPath: string): Promise<{ major: number; output: string }> => {
    return window.solkair.detectJavaVersion(javaPath);
  };

  const downloadJava = async (major: 8 | 17 | 21 | 25): Promise<{ major: number; javaPath: string }> => {
    const runtime = await window.solkair.downloadJavaRuntime(major);
    const next = await window.solkair.getLauncherSettings();
    setSettings(next);
    return runtime;
  };

  useEffect(() => {
    let active = true;
    setSkin(null);
    setSkinCanvas(null);
    setSkinError(null);
    if (!signedInAccount || signedInAccount.isDevTestProfile) {
      setSkinPanelOpen(false);
      setSkinBusy(false);
      return () => { active = false; };
    }
    setSkinBusy(true);
    Promise.all([window.solkair.getPlayerSkin(false), window.solkair.listSkinOverlays()])
      .then(([nextSkin, overlays]) => {
        if (active) {
          setSkin(nextSkin);
          setSkinOverlays(overlays);
        }
      })
      .catch((error: unknown) => {
        if (active) setSkinError(formatError(errorTextRef.current.skinLoad, error));
      })
      .finally(() => { if (active) setSkinBusy(false); });
    return () => { active = false; };
  }, [signedInAccount?.uuid, signedInAccount?.isDevTestProfile]);

  useEffect(() => {
    let active = true;
    if (!skin) {
      setSkinCanvas(null);
      setSkinRendering(false);
      return () => { active = false; };
    }
    setSkinRendering(true);
    compositeSkin(skin, skinOverlays)
      .then((canvas) => { if (active) setSkinCanvas(canvas); })
      .catch((error: unknown) => {
        if (active) {
          setSkinCanvas(null);
          setSkinError(formatError(errorTextRef.current.skinRender, error));
        }
      })
      .finally(() => { if (active) setSkinRendering(false); });
    return () => { active = false; };
  }, [skin, skinOverlays]);

  const refreshSkin = async (): Promise<void> => {
    setSkinBusy(true);
    setSkinError(null);
    try {
      const [nextSkin, overlays] = await Promise.all([
        window.solkair.getPlayerSkin(true),
        window.solkair.listSkinOverlays(),
      ]);
      setSkin(nextSkin);
      setSkinOverlays(overlays);
    } catch (error) {
      setSkinError(formatError(errorText.skinRefresh, error));
    } finally {
      setSkinBusy(false);
    }
  };

  const importOverlay = async (): Promise<void> => {
    setSkinBusy(true);
    setSkinError(null);
    try {
      const overlays = await window.solkair.importSkinOverlay();
      if (overlays) setSkinOverlays(overlays);
    } catch (error) {
      setSkinError(formatError(errorText.overlayImport, error));
    } finally {
      setSkinBusy(false);
    }
  };

  const updateOverlay = async (id: string, patch: { enabled?: boolean; opacity?: number; move?: "up" | "down"; remove?: boolean }): Promise<void> => {
    setSkinBusy(true);
    setSkinError(null);
    try {
      setSkinOverlays(await window.solkair.updateSkinOverlay(id, patch));
    } catch (error) {
      setSkinError(formatError(errorText.overlayUpdate, error));
      try {
        setSkinOverlays(await window.solkair.listSkinOverlays());
      } catch (reloadError) {
        setSkinError(formatError(errorText.overlayRestore, reloadError));
      }
    } finally {
      setSkinBusy(false);
    }
  };

  return (
    <div
      data-theme={settings?.theme ?? "emerald"}
      style={themeStyle}
      className="app-theme flex h-screen min-w-0 flex-col overflow-hidden bg-[var(--surface-app)] text-slate-100"
    >
      <UpdateControls locale={language} compact />
      <div className="launcher-layout grid min-h-0 flex-1 grid-cols-[minmax(150px,16%)_minmax(0,1fr)_218px] gap-3 p-3">
        <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-emerald-500/20 bg-[var(--surface-panel)] shadow-lg">
          <div className="flex items-center gap-2 border-b border-emerald-500/15 bg-emerald-950/25 px-3 py-3">
            <FileText className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/90">{homeExtra.changeLogs}</span>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-[10px] text-slate-300/85">
            <p className="text-[9px] text-slate-500">{homeExtra.history}</p>
            {[...progressUpdates].reverse().map((update) => (
              <article key={update.version} className="rounded-xl border border-white/5 bg-black/25 p-2.5">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-[10px] font-medium text-emerald-400">
                  <span>v{update.version}</span>
                  <time className="text-[9px] font-normal text-slate-500" dateTime={update.hour}>
                    {new Date(update.hour).toLocaleString(language, { month: "short", day: "numeric", hour: "numeric" })}
                  </time>
                </div>
                <p className="leading-relaxed text-slate-400">{getProgressSummary(update, language)}</p>
              </article>
            ))}
            <article className="rounded-xl border border-white/5 bg-black/20 p-2.5">
              <div className="mb-1 text-[10px] font-medium text-slate-300">{homeExtra.about}</div>
              <p className="leading-relaxed text-slate-400">
                {homeExtra.downloadInfo}
              </p>
              <p className="mt-2 text-[9px] text-slate-500">
                {versionsLoading ? homeExtra.connectingMojang : `${versions.length} ${homeExtra.versionsAvailable}`}
              </p>
            </article>
          </div>
          <button
            type="button"
            onClick={() => setActivePanel("logs")}
            className="mx-3 mb-2 rounded-lg border border-white/5 px-2.5 py-2 text-left text-[10px] text-slate-400 transition hover:border-emerald-400/20 hover:bg-white/[0.03] hover:text-emerald-200"
          >
            {homeExtra.viewLogs}
          </button>
          <button
            type="button"
            onClick={() => setActivePanel("bedrock")}
            className="mx-3 mb-3 rounded-lg border border-white/5 px-2.5 py-2 text-left text-[10px] text-slate-400 transition hover:border-emerald-400/20 hover:bg-white/[0.03] hover:text-emerald-200"
          >
            Minecraft Bedrock
          </button>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-col gap-3">
          <section className="launcher-hero relative flex max-h-[440px] min-h-[220px] flex-[0_0_44%] flex-col justify-between overflow-hidden rounded-2xl border border-emerald-400/20 px-4 py-3 shadow-xl">
            <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full bg-[var(--accent-color)] opacity-[0.12] blur-3xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div className="inline-flex min-w-0 items-center gap-2 rounded-full border border-white/10 bg-black/45 px-2.5 py-1.5 backdrop-blur-md">
                <span className="grid h-5 w-5 shrink-0 place-items-center overflow-hidden rounded-full bg-white text-emerald-700">
                  {branding?.logoDataUrl
                    ? <img src={branding.logoDataUrl} alt="" className="h-full w-full object-contain" />
                    : <Sparkles className="h-3 w-3" />}
                </span>
                <span className="max-w-32 truncate text-[10px] font-medium text-emerald-200">{branding?.clientName ?? "Solkair Client"}</span>
                <span className="text-[10px] text-slate-300">·</span>
                <span className="text-[10px] text-slate-200">
                  {selectedVersion?.id ?? "—"}
                </span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-slate-300">
                  {selectedVersion ? getVersionTypeLabel(language, selectedVersion.type) : "Minecraft"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePanel("servers")}
                className="rounded-full border border-white/10 bg-black/35 px-2.5 py-1.5 text-[9px] text-slate-300 transition hover:border-emerald-400/30 hover:text-emerald-200"
              >
                {selectedServer ? `${homeText.server} · ${selectedServer.name}` : homeText.chooseServer}
              </button>
            </div>

            <div className="relative flex flex-wrap items-center justify-center gap-3 pb-1">
              <div role="group" aria-label={homeText.launchMode} className="flex items-center gap-1 rounded-full border border-white/10 bg-black/20 p-1">
                {(["vanilla", "fabric"] as const).map((mode) => (
                  <button key={mode} type="button" aria-pressed={launchLoader === mode}
                    onClick={() => setLaunchLoader(mode)} disabled={gameLaunching || Boolean(selectedQuickInstance)}
                    className={`rounded-full px-3 py-1.5 text-[10px] font-medium transition disabled:cursor-not-allowed ${
                      launchLoader === mode ? "bg-emerald-400/20 text-emerald-200" : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                    }`}>
                    {mode === "vanilla" ? "Vanilla" : "Fabric"}
                  </button>
                ))}
              </div>
              {selectedQuickInstance && <button type="button" onClick={() => void window.solkair.openInstanceFolder(selectedQuickInstance.id).catch((error: unknown) =>
                setNotice(formatError(errorText.instanceFolder, error))
              )} className="rounded-lg border border-white/10 px-2 py-2 text-xs text-slate-300">{homeText.instanceFolder}</button>}
              <button
                type="button"
                onClick={() => void launchMinecraft()}
                disabled={gameLaunching || versionsLoading || !selectedVersion}
                className="flex min-w-32 cursor-pointer items-center justify-center gap-2 rounded-full bg-emerald-400 px-6 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:-translate-y-0.5 hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-50"
              >
                {gameLaunching
                  ? <RefreshCw className="h-4 w-4 animate-spin" />
                  : <Play className="h-4 w-4 fill-current" />}
                <span>
                  {gameLaunching
                    ? homeText.launching
                    : selectedServer ? homeText.playServer : t.playNow}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActivePanel("settings")}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-slate-950/70 px-5 py-2.5 text-xs font-medium text-slate-100 transition hover:border-emerald-400/30 hover:bg-slate-900"
              >
                <Settings className="h-3.5 w-3.5 text-emerald-300" />
                <span>{t.settings}</span>
              </button>
            </div>

            {selectedServer?.requiredMcVersion && selectedVersion &&
              selectedServer.requiredMcVersion !== selectedVersion.id && (
                <p role="alert" className="relative mx-auto max-w-lg rounded-lg border border-amber-400/20 bg-amber-500/10 px-3 py-1.5 text-center text-[9px] text-amber-200">
                  {selectedServer.name} {homeExtra.expectsVersion} {selectedServer.requiredMcVersion}.
                </p>
              )}
            {gameProgress && (
              <p className="relative text-center text-[9px] text-emerald-200">
                {gameProgress.total > 0
                  ? `${getGameProgressLabel(language, gameProgress.stage)}: ${Math.min(gameProgress.current, gameProgress.total)} / ${gameProgress.total}`
                  : getGameProgressLabel(language, gameProgress.stage)}
              </p>
            )}
          </section>

          <section className="flex min-h-0 flex-1 flex-col rounded-2xl border border-emerald-500/20 bg-[var(--surface-panel)] p-3.5 shadow-lg">
            <div className="flex items-center justify-between gap-3 px-1 pb-3">
              <h1 className="text-xs font-semibold text-slate-100">{homeText.quickVersions}</h1>
              <button
                type="button"
                onClick={() => setVersionBrowserOpen(true)}
                className="inline-flex items-center gap-1 text-[9px] text-slate-400 transition hover:text-emerald-300"
              >
                {versionsLoading ? homeText.loadingCatalog : versionText.browse}
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
            <div className="my-auto grid max-h-[340px] min-h-0 w-full max-w-[900px] flex-1 grid-cols-5 grid-rows-2 place-items-center gap-2.5 self-center">
              {Array.from({ length: 10 }, (_, index) => {
                if (index === 9) {
                  return (
                    <button
                      key="version-library"
                      type="button"
                      onClick={() => setVersionBrowserOpen(true)}
                      className="version-slot flex h-full max-h-[160px] min-h-0 w-full max-w-[160px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.07] px-1.5 py-2 text-emerald-200 transition hover:-translate-y-0.5 hover:border-emerald-400/50 hover:bg-emerald-500/[0.12]"
                    >
                      <Library className="h-5 w-5" />
                      <span className="text-[9px] font-medium">{versionText.all}</span>
                      <span className="text-[8px] text-slate-500">{versions.length}</span>
                    </button>
                  );
                }

                if (index > 0) {
                  const slot = index - 1;
                  const instance = quickInstances.find((item) => item.slot === slot);
                  if (instance) {
                    return <QuickInstanceTile key={instance.id} instance={instance} locale={language} selected={selectedQuickInstanceId === instance.id}
                      menuOpen={instanceMenuId === instance.id} disabled={gameLaunching} onMenuClose={closeInstanceMenu}
                      onMenuOpen={() => setInstanceMenuId(instance.id)}
                      onSelect={() => { setSelectedQuickInstanceId(instance.id); setSelectedVersionId(instance.version); setLaunchLoader(instance.loader); }}
                      onEdit={() => { closeInstanceMenu(); setEditingInstanceId(instance.id); }}
                      onDelete={() => {
                        closeInstanceMenu();
                        if (!window.confirm(homeText.removeSlot)) return;
                        void window.solkair.removeQuickInstance(instance.id).then(() => {
                          setQuickInstances((items) => items.filter((item) => item.id !== instance.id));
                          if (selectedQuickInstanceIdRef.current === instance.id) {
                            setSelectedQuickInstanceId(null);
                            setLaunchLoader("vanilla");
                          }
                        }).catch((error: unknown) => setNotice(formatError(errorText.removeSlot, error)));
                      }} />;
                  }
                  return (
                    <button
                      type="button"
                      key={`empty-version-${slot}`}
                      aria-label={`${homeText.addQuickVersion} ${slot + 1}`}
                      onClick={() => setInstanceWizardSlot(slot)}
                      className="version-slot flex h-full max-h-[160px] min-h-0 w-full max-w-[160px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-emerald-500/20 bg-emerald-500/[0.025] text-slate-500 hover:border-emerald-400/50 hover:text-emerald-300"
                    >
                      <Plus className="h-5 w-5" /><span className="text-[9px]">{homeText.addVersion}</span>
                    </button>
                  );
                }
                const version = latestVersion;
                if (!version) return <div key="latest-release" className="text-xs text-slate-500">{homeText.loading}</div>;
                const selected = version.id === selectedVersionId && !selectedQuickInstanceId;
                return (
                  <button
                    key={version.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => { setSelectedQuickInstanceId(null); setSelectedVersionId(version.id); setLaunchLoader("vanilla"); }}
                    title={`Minecraft ${version.id}`}
                    className={`version-slot flex h-full max-h-[160px] min-h-0 w-full max-w-[160px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2 transition hover:-translate-y-0.5 hover:border-emerald-400/40 ${
                      selected
                        ? "border-emerald-400/80 bg-emerald-500/15 text-emerald-300 shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent-color)_50%,transparent)]"
                        : "border-emerald-500/15 bg-emerald-500/[0.045] text-slate-500 hover:bg-emerald-500/[0.08]"
                    }`}
                  >
                    <Package className="h-4 w-4" />
                    <span className="max-w-full truncate text-[9px] font-medium">{version.id}</span>
                    <span className="text-[8px] text-slate-500">{homeText.latestRelease}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 px-1 pt-3 text-[9px] text-slate-500">
              <span>
                {selectedVersion
                  ? `${homeText.selected}: ${selectedVersion.id} · ${getVersionTypeLabel(language, selectedVersion.type)}`
                  : homeText.chooseVersion}
              </span>
              {selectedServer && <span className="truncate text-emerald-300/80">{homeText.server}: {selectedServer.name}</span>}
            </div>
          </section>
        </main>

        <aside className="flex min-h-0 flex-col gap-2.5 overflow-y-auto">
          <button
            type="button"
            onClick={() => void startSignIn()}
            disabled={signInPending}
            className="flex min-h-[46px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-emerald-400/20 bg-[var(--surface-control)] px-3 py-2 leading-tight shadow transition hover:bg-[var(--surface-control-hover)] disabled:cursor-wait disabled:opacity-60"
          >
            <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300">
              <UserRound className="h-3 w-3" />
              {signInPending ? homeText.waitingMicrosoft : signedInAccount ? homeText.switchAccount : t.signIn}
            </span>
            <span className="text-[9px] text-slate-400">{homeText.microsoftHint}</span>
          </button>

          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/15 bg-[var(--surface-panel)] p-2">
            <button
              type="button"
              aria-label={homeText.openFriends}
              title={`${friendsText.friends} · ${presence.status === "connected"
                ? `${onlineFriends.length} ${friendsText.online}`
                : presence.status === "connecting" ? friendsText.connecting
                  : presence.status === "disabled" ? friendsText.signIn : friendsText.offline}`}
              onClick={() => setFriendsOpen(true)}
              className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-emerald-400/20 bg-[var(--surface-control)] text-emerald-300 transition hover:border-emerald-400/45 hover:bg-[var(--surface-control-hover)]"
            >
              <Users className="h-4 w-4" />
              <span
                className={`absolute right-1 top-1 h-2 w-2 rounded-full ring-2 ring-[var(--surface-control)] ${
                  presence.status === "connected" && onlineFriends.length > 0
                    ? "bg-emerald-400"
                    : "bg-slate-500"
                }`}
              />
              {presence.incomingRequests.length > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-amber-400 px-1 text-[8px] font-bold text-slate-950">
                  {presence.incomingRequests.length}
                </span>
              )}
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-slate-200">{friendsText.friends}</p>
              <p className="truncate text-[9px] text-slate-500">
                {presence.status === "connected"
                  ? `${onlineFriends.length} ${friendsText.online}`
                  : presence.status === "connecting"
                    ? friendsText.connecting
                    : presence.status === "disabled"
                      ? friendsText.signIn
                      : friendsText.offline}
              </p>
            </div>
          </div>

          <section className="spotify-glass rounded-2xl p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-200">
                <Music2 className="h-3.5 w-3.5 text-emerald-300" />
                Spotify
              </p>
              <button
                type="button"
                aria-label={homeExtra.manageIntegrations}
                title={homeExtra.manageIntegrations}
                onClick={() => setIntegrationsOpen(true)}
                className="rounded-md p-1 text-slate-500 transition hover:bg-white/5 hover:text-emerald-200"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1 truncate text-[10px] font-medium text-slate-100">
              {integrations.spotify.connected
                ? integrations.spotify.trackName ?? homeExtra.nothingPlaying
                : integrationText.connect}
            </p>
            <p className="truncate text-[9px] text-slate-500">
              {integrations.spotify.connected
                ? integrations.spotify.artists.join(", ") || (integrations.spotify.isPlaying ? homeExtra.nowPlaying : homeExtra.paused)
                : integrations.spotify.error ?? homeExtra.playbackHelp}
            </p>
            <div className="mt-2 flex items-center justify-between">
              {!integrations.spotify.connected ? (
                <button
                  type="button"
                  disabled={!integrations.spotify.configured || integrationBusy}
                  onClick={() => void connectSpotifyFromHome()}
                  className="rounded-lg border border-emerald-400/20 px-2 py-1 text-[9px] font-medium text-emerald-300 transition hover:bg-emerald-500/10 disabled:opacity-40"
                >
                  {homeExtra.connect}
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={homeExtra.previousTrack}
                    disabled={integrationBusy}
                    onClick={() => void runSpotifyControl("previous")}
                    className="grid h-6 w-6 place-items-center rounded-md text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-40"
                  >
                    <SkipBack className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={integrations.spotify.isPlaying ? homeExtra.pauseSpotify : homeExtra.playSpotify}
                    disabled={integrationBusy}
                    onClick={() => void runSpotifyControl("toggle")}
                    className="grid h-6 w-6 place-items-center rounded-md bg-emerald-400 text-slate-950 transition hover:bg-emerald-300 disabled:opacity-40"
                  >
                    {integrations.spotify.isPlaying
                      ? <Pause className="h-3 w-3" />
                      : <Play className="h-3 w-3 fill-current" />}
                  </button>
                  <button
                    type="button"
                    aria-label={homeExtra.nextTrack}
                    disabled={integrationBusy}
                    onClick={() => void runSpotifyControl("next")}
                    className="grid h-6 w-6 place-items-center rounded-md text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-40"
                  >
                    <SkipForward className="h-3 w-3" />
                  </button>
                </div>
              )}
              <span className="flex items-center gap-1 text-[8px] text-slate-500">
                <Disc3 className={`h-3 w-3 ${integrations.discord.status === "connected" ? "text-indigo-300" : ""}`} />
                Discord {integrations.discord.status === "connected" ? homeExtra.on : homeExtra.off}
              </span>
            </div>
          </section>

          <section className="flex min-h-[220px] flex-1 flex-col items-center justify-between rounded-2xl border border-emerald-500/20 bg-[var(--surface-panel)] p-3 shadow-lg">
            <div className="flex min-h-[110px] flex-1 items-center justify-center overflow-hidden">
              {skinCanvas && skin ? <SkinPreview canvas={skinCanvas} model={skin.model} name={signedInAccount?.username ?? ""} locale={language} /> : <SteveFallback label={homeExtra.stevePreview} />}
            </div>
            <div className="w-full pt-2.5 text-center">
              <p className="truncate text-xs font-semibold text-white">{signedInAccount?.username ?? t.notSignedIn}</p>
              {signedInAccount && (
                <p className="mt-1 text-[9px] font-semibold text-emerald-300">
                  {homeExtra.playerNumber} #{signedInAccount.isDevTestProfile ? 0 : signedInAccount.playerNumber ?? "…"}
                </p>
              )}
              {signedInAccount?.isDevTestProfile && (
                <span className="mt-1 inline-flex rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-amber-300">
                  {homeExtra.devAccount}
                </span>
              )}
              <p className="mt-1 text-[9px] text-slate-500">
                {signedInAccount?.isDevTestProfile
                  ? homeExtra.placeholderProfile
                  : signedInAccount ? homeExtra.savedAccount : homeExtra.skinPrompt}
              </p>
              {skinError && <p role="status" className="mt-1 text-[9px] text-amber-300">{skinError}</p>}
              {signedInAccount && !signedInAccount.isDevTestProfile && (
                <button type="button" onClick={() => setSkinPanelOpen(true)} className="mt-2 rounded-lg border border-white/15 px-2 py-1 text-[10px] text-slate-200 hover:bg-white/10">
                  {homeText.customizeSkin}
                </button>
              )}
            </div>
          </section>

          {devTestProfileEnabled && (
            <button
              type="button"
              onClick={() => void activateDevTestProfile()}
              disabled={signInPending}
              className="flex min-h-[44px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-amber-400/25 bg-[#302719] px-3 py-2 leading-tight transition hover:bg-[#3b301d] disabled:opacity-50"
            >
              <span className="text-[9px] font-semibold text-amber-300">{homeExtra.useDevAccount}</span>
              <span className="text-[9px] text-slate-400">{homeExtra.offlineProfile}</span>
            </button>
          )}

          <div className="space-y-1 rounded-2xl border border-emerald-500/20 bg-[var(--surface-panel)] p-2 shadow-lg">
            {QUICK_TOOLS.map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setNotice(null);
                  if (id === "screenshots") {
                    void window.solkair.openScreenshotsFolder().catch((error: unknown) => {
                      setNotice(formatError(errorText.screenshots, error));
                    });
                  } else {
                    setContentMessage(null);
                    setActivePanel(id);
                  }
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[10px] font-medium text-slate-200 transition hover:bg-white/[0.06] hover:text-emerald-200"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span className="flex-1 truncate">{id === "modpack" ? t.modpacks : id === "resourcepack" ? t.resourcePacks : id === "servers" ? t.servers : homeText.screenshots}</span>
                <ChevronRight className="h-3 w-3 text-slate-600" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActivePanel("settings")}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[10px] font-medium text-slate-200 transition hover:bg-white/[0.06] hover:text-emerald-200"
            >
              <Settings className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="flex-1 truncate">{t.settingsTitle}</span>
              <ChevronRight className="h-3 w-3 text-slate-600" />
            </button>
          </div>
        </aside>
      </div>

      <footer className="flex h-8 shrink-0 flex-wrap items-center justify-center gap-x-3 border-t border-emerald-500/15 bg-[var(--surface-app)] px-3 text-[9px] text-slate-400">
        <span>{homeExtra.playTime}: <strong className="font-medium text-emerald-300">—</strong></span>
        <span className="text-emerald-500/40">|</span>
        <span>{homeExtra.lastPlayed}: <strong className="font-medium text-slate-200">—</strong></span>
        <span className="text-emerald-500/40">|</span>
        <span>{homeExtra.selectedVersion}: <strong className="font-medium text-emerald-300">{selectedVersion?.id ?? "—"}</strong></span>
      </footer>

      {notice && (
        <div role="status" className="fixed bottom-12 left-1/2 z-40 max-w-lg -translate-x-1/2 rounded-xl border border-white/10 bg-[#101816] px-4 py-3 text-xs text-slate-200 shadow-xl">
          {notice}
          <button type="button" aria-label={t.close} onClick={() => setNotice(null)} className="ml-3 text-emerald-300 hover:text-white">×</button>
        </div>
      )}

      {integrationsOpen && (
        <IntegrationsPanel
          locale={language}
          snapshot={integrations}
          busy={integrationBusy}
          onClose={() => setIntegrationsOpen(false)}
          onConnectSpotify={() =>
            performIntegrationAction(() => window.solkair.connectSpotify())
          }
          onDisconnectSpotify={() =>
            performIntegrationAction(() => window.solkair.disconnectSpotify())
          }
          onPlayPlaylist={async (id, shuffle) => {
            let confirmation: "confirmed" | "unconfirmed" = "unconfirmed";
            await performIntegrationAction(async () => {
              const result = await window.solkair.playSpotifyPlaylist(id, shuffle);
              confirmation = result.confirmation;
              return result.snapshot;
            });
            return confirmation;
          }}
        />
      )}
      {skinPanelOpen && (
        <SkinPanel
          key={signedInAccount?.uuid}
          locale={language}
          skin={skin}
          canvas={skinCanvas}
          overlays={skinOverlays}
          busy={skinBusy || skinRendering}
          error={skinError}
          onClose={() => setSkinPanelOpen(false)}
          onRefresh={refreshSkin}
          onImport={importOverlay}
          onUpdate={updateOverlay}
          onPreviewOpacity={(id, opacity) => setSkinOverlays((current) =>
            current.map((overlay) => overlay.id === id ? { ...overlay, opacity } : overlay)
          )}
        />
      )}

      {friendsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="friends-title">
          <section className="flex max-h-[min(720px,90vh)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0b1110] shadow-2xl">
            <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald-400">{homeExtra.social}</p>
                <h2 id="friends-title" className="mt-1 text-base font-semibold text-white">{friendsText.title}</h2>
              </div>
              <button type="button" onClick={() => setFriendsOpen(false)} aria-label={t.close} className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
              <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.025] px-3 py-2 text-xs">
                <span className={`h-2 w-2 rounded-full ${
                  presence.status === "connected" ? "bg-emerald-400" : "bg-slate-500"
                }`} />
                <span className="font-medium text-slate-200">
                  {presence.status === "connected"
                    ? friendsText.connected
                    : presence.status === "connecting"
                      ? friendsText.connecting
                      : presence.status === "disabled"
                        ? friendsText.signIn
                        : friendsText.unavailable}
                </span>
                {presence.status === "connected" && (
                  <span className="ml-auto text-[10px] text-slate-500">{onlineFriends.length} {friendsText.online}</span>
                )}
              </div>
              {!signedInAccount && (
                <p className="rounded-xl border border-amber-400/15 bg-amber-500/[0.04] px-3 py-2 text-xs text-amber-200/80">
                  {friendsText.accountRequired}
                </p>
              )}
              {presence.error && (
                <p role="status" className="rounded-xl border border-rose-400/20 bg-rose-500/[0.06] px-3 py-2 text-xs text-rose-200">
                  {presence.error}
                </p>
              )}
              <label className="flex items-start gap-2 text-xs text-slate-300">
                <input type="checkbox" checked={presence.shareServer} disabled={presence.status !== "connected"}
                  onChange={(event) => {
                    void window.solkair.setFriendServerSharing(event.target.checked).catch((error: unknown) =>
                      setNotice(formatError(errorText.serverSharing, error))
                    );
                  }} />
                <span>{friendsText.share}</span>
              </label>

              <section className="space-y-3">
                <form onSubmit={(event) => void sendFriendRequestByUsername(event)} className="space-y-1.5">
                  <label htmlFor="friend-username" className="block text-[10px] font-medium text-slate-300">{friendsText.username}</label>
                  <div className="flex gap-2">
                    <input
                      id="friend-username"
                      value={friendUsername}
                      onChange={(event) => setFriendUsername(event.target.value)}
                      placeholder={friendsText.username}
                      maxLength={32}
                      className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-xs text-white outline-none placeholder:text-slate-600 focus:border-emerald-400/50"
                    />
                    <button
                      type="submit"
                      disabled={presence.status !== "connected" || friendActionPending || !friendUsername.trim()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {friendsText.add}
                    </button>
                  </div>
                </form>
                <form onSubmit={(event) => void sendFriendRequestById(event)} className="space-y-1.5">
                  <label htmlFor="friend-user-id" className="block text-[10px] font-medium text-slate-300">{friendsText.playerId}</label>
                  <div className="flex gap-2">
                    <input
                      id="friend-user-id"
                      value={friendUserId}
                      onChange={(event) => setFriendUserId(event.target.value)}
                      placeholder={friendsText.playerId}
                      maxLength={128}
                      className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-xs text-white outline-none placeholder:text-slate-600 focus:border-emerald-400/50"
                    />
                    <button
                      type="submit"
                      disabled={presence.status !== "connected" || friendActionPending || !friendUserId.trim()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {friendsText.add}
                    </button>
                    <button type="button" disabled={presence.status !== "connected" || presence.blockedIds === null || friendActionPending || !friendUserId.trim()}
                      onClick={() => setBlocked(friendUserId.trim(), true)}
                      className="rounded-xl border border-rose-400/20 px-3 py-2 text-xs text-rose-300 disabled:opacity-40">{blockText.block}</button>
                  </div>
                </form>
                <button
                  type="button"
                  disabled={!signedInAccount}
                  onClick={() => void copyPlayerId()}
                  className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-white/[0.025] px-3 py-2.5 text-left text-[10px] text-slate-400 transition hover:border-emerald-400/20 hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {signedInAccount?.uuid ?? friendsText.yourId}
                  </span>
                  <Copy className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span className="shrink-0 text-emerald-300">{friendsText.copyId}</span>
                </button>
                <p className="text-[9px] text-slate-500">
                  {friendsText.idHelp}
                </p>
              </section>

              {friendRequestsExpanded && (
                <section>
                  <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-amber-300">{friendsText.requests}</h3>
                  <div className="space-y-2">
                    {presence.incomingRequests.map((request) => (
                      <article key={request.userId} className="flex items-center gap-2 rounded-xl border border-amber-400/10 bg-amber-500/[0.035] p-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-slate-200">{request.username}</p>
                          <p className="truncate text-[9px] text-slate-500">{request.userId}</p>
                        </div>
                        <button
                          type="button"
                          aria-label={`${friendsText.accept} ${request.username}`}
                          disabled={presence.status !== "connected" || friendActionPending}
                          onClick={() => respondToFriendRequest(request.userId, true)}
                          className="grid h-8 w-8 place-items-center rounded-lg border border-emerald-400/20 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-40"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`${friendsText.decline} ${request.username}`}
                          disabled={presence.status !== "connected" || friendActionPending}
                          onClick={() => respondToFriendRequest(request.userId, false)}
                          className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/5 disabled:opacity-40"
                        >
                          <X className="h-4 w-4" />
                        </button>
                        <button type="button" disabled={presence.status !== "connected" || presence.blockedIds === null || friendActionPending}
                          onClick={() => setBlocked(request.userId, true)} className="rounded-lg border border-rose-400/20 px-2 py-1 text-[10px] text-rose-300 disabled:opacity-40">
                          {blockText.block}
                        </button>
                      </article>
                    ))}
                    {presence.incomingRequests.length === 0 && (
                      <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-xs text-slate-500">
                        {friendsText.noRequests}
                      </p>
                    )}
                  </div>
                </section>
              )}

              <section>
                <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{friendsText.friends}</h3>
                <div className="space-y-2">
                  {presence.friendIds.map((userId) => {
                    const friend = presence.users.find((user) => user.userId === userId);
                    return (
                      <article key={userId} className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.025] p-3">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${
                          friend ? "bg-emerald-400" : "bg-slate-600"
                        }`} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-slate-200">{friend?.username ?? userId}</p>
                          <p className="truncate text-[9px] text-slate-500">
                            {friend
                              ? friend.activity || friend.status
                              : `${userId} · ${friendsText.offline}`}
                          </p>
                        </div>
                        {friend && (
                          <button
                            type="button"
                            disabled={!friend.server || versionsLoading || !versions.length || gameLaunching}
                            onClick={() => openFriendJoin(friend)}
                            title={friend.server ? `${friendsText.join} ${friend.username}` : friendsText.noServer}
                            className="rounded-lg border border-emerald-400/20 px-2.5 py-1.5 text-[10px] font-medium text-emerald-300 transition hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {friendsText.join}
                          </button>
                        )}
                        {friend && (
                          <button
                            type="button"
                            disabled={!friend.server || versionsLoading || !versions.length || gameLaunching}
                            onClick={() => openFriendJoin(friend, true)}
                            title={friendsText.chooseVersion}
                            className="rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-slate-400 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {friendsText.choose}
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`${friendsText.remove} ${friend?.username ?? userId}`}
                          disabled={presence.status !== "connected" || friendActionPending}
                          onClick={() => removeFriend(userId)}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-40"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" disabled={presence.status !== "connected" || presence.blockedIds === null || friendActionPending}
                          onClick={() => setBlocked(userId, true)} className="rounded-lg border border-rose-400/20 px-2 py-1 text-[10px] text-rose-300 disabled:opacity-40">
                          {blockText.block}
                        </button>
                      </article>
                    );
                  })}
                  {presence.friendIds.length === 0 && (
                    <p className="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-xs text-slate-500">
                      {friendsText.noFriends}
                    </p>
                  )}
                </div>
              </section>
              <section>
                <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{blockText.blocked}</h3>
                {presence.status === "connected" && presence.blockedIds === null && <p className="text-xs text-amber-300">{blockText.unavailable}</p>}
                {presence.blockedIds?.map((userId) => <div key={userId} className="flex items-center gap-2 rounded-xl border border-white/5 p-2">
                  <span className="min-w-0 flex-1 truncate text-xs text-slate-300">{userId}</span>
                  <button type="button" disabled={friendActionPending || presence.status !== "connected"} onClick={() => setBlocked(userId, false)}
                    className="rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-300 disabled:opacity-40">{blockText.unblock}</button>
                </div>)}
              </section>
              <p className="text-[9px] leading-relaxed text-slate-600">
                {friendsText.remembered}
              </p>
            </div>
            <footer className="flex items-center justify-between border-t border-white/10 px-5 py-3">
              <button
                type="button"
                onClick={() => setFriendRequestsExpanded((expanded) => !expanded)}
                className={`rounded-xl border px-3 py-2 text-xs transition ${
                  friendRequestsExpanded
                    ? "border-amber-400/25 bg-amber-500/[0.06] text-amber-200"
                    : "border-white/10 text-slate-300 hover:bg-white/5"
                }`}
              >
                {friendsText.requests} ({presence.incomingRequests.length})
              </button>
              <button type="button" onClick={() => setFriendsOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:bg-white/5">
                {t.close}
              </button>
            </footer>
          </section>
        </div>
      )}

      {joinFriend && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="join-friend-title">
          <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0b1110] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald-400">{friendsText.joinFriend}</p>
                <h2 id="join-friend-title" className="mt-1 text-base font-semibold text-white">
                  {friendsText.chooseVersion} {joinFriend.username}
                </h2>
                <p className="mt-1 break-all text-[10px] text-slate-500">{joinFriend.server}</p>
              </div>
              <button type="button" onClick={() => setJoinFriend(null)} aria-label={t.close} className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            {versions.length > 0 ? (
              <form
                className="mt-5 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void joinFriendWithVersion(joinFriend, joinVersionId, rememberFriendVersion);
                }}
              >
                <label className="block text-xs text-slate-300">
                  {t.versions}
                  <select
                    value={joinVersionId}
                    onChange={(event) => setJoinVersionId(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#101816] px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400/50"
                  >
                    {versions.map((version) => (
                      <option key={version.id} value={version.id}>
                        {version.id} · {getVersionTypeLabel(language, version.type)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-400">
                  <input
                    type="checkbox"
                    checked={rememberFriendVersion}
                    onChange={(event) => setRememberFriendVersion(event.target.checked)}
                    className="accent-emerald-400"
                  />
                  {friendsText.remember} {joinFriend.username}
                </label>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setJoinFriend(null)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5">
                    {t.cancel}
                  </button>
                  <button type="submit" disabled={!joinVersionId || gameLaunching} className="rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50">
                    {gameLaunching ? friendsText.starting : friendsText.join}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-4">
                <p className="text-xs text-slate-400">
                  {versionsLoading ? friendsText.loading : friendsText.noVersions}
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {versionBrowserOpen && (
        <VersionBrowser
          locale={language}
          versions={visibleVersions}
          totalVersions={versions.length}
          search={versionSearch}
          typeFilter={versionTypeFilter}
          selectedVersionId={selectedVersionId}
          modLoader={modLoader}
          loading={versionsLoading}
          onSearch={changeVersionSearch}
          onTypeFilter={changeVersionFilter}
          onModLoader={setModLoader}
          onSelect={(id) => {
            setSelectedQuickInstanceId(null);
            setLaunchLoader("vanilla");
            setSelectedVersionId(id);
            setVersionBrowserOpen(false);
          }}
          onClose={() => setVersionBrowserOpen(false)}
        />
      )}
      {instanceWizardSlot !== null && <InstanceWizard slot={instanceWizardSlot} versions={versions} locale={language}
        onCreated={(instance) => {
          setQuickInstances((current) => [...current.filter((item) => item.id !== instance.id), instance]);
          setSelectedQuickInstanceId(instance.id);
          setSelectedVersionId(instance.version);
          setLaunchLoader(instance.loader);
        }} onClose={() => setInstanceWizardSlot(null)} />}
      {editingInstance && <EditInstanceDialog instance={editingInstance} versions={versions} locale={language} onSaved={(instance) => {
        setQuickInstances((current) => current.map((item) => item.id === instance.id ? instance : item));
        if (selectedQuickInstanceId === instance.id) {
          setSelectedVersionId(instance.version);
          setLaunchLoader(instance.loader);
        }
        setEditingInstanceId(null);
      }} onClose={() => setEditingInstanceId(null)} />}

      {activePanel === "servers" && settings && (
        <ServersPanel
          servers={servers}
          selectedServerId={selectedServerId}
          locale={language}
          onClose={() => setActivePanel(null)}
          onSelect={setSelectedServerId}
          onAdd={addServer}
          onDelete={deleteServer}
          onCopy={(id) => window.solkair.copyServerAddress(id)}
          onPing={pingServer}
          onOpenFolder={() => window.solkair.openMinecraftFolder()}
        />
      )}

      {contentTab && settings && (
        <ContentPanel
          activeTab={contentTab}
          locale={language}
          gameVersion={selectedVersionId}
          modLoader={modLoader}
          content={contentLibrary}
          loading={contentLoading}
          busy={contentBusy}
          progress={contentProgress}
          message={contentMessage}
          onClose={() => setActivePanel(null)}
          onSelectTab={(tab) => setActivePanel(tab)}
          onImportModpack={importModpack}
          onImportResourcePack={importResourcePack}
          getDroppedFilePaths={(files) => window.solkair.getDroppedFilePaths(files)}
          onDropFiles={importDroppedFiles}
          onSearch={searchModrinth}
          onInstall={installModrinthProject}
        />
      )}

      {activePanel === "settings" && settings && (
        <SettingsPanel
          settings={settings}
          onClose={() => setActivePanel(null)}
          onUpdate={updateSettings}
          onChooseDirectory={chooseDirectory}
          onChooseJava={chooseJava}
          onDetectJava={detectJava}
          onDownloadJava={downloadJava}
          onOpenLogs={() => window.solkair.openLogsFolder()}
        />
      )}

      {activePanel === "logs" && (
        <LogsPanel
          locale={language}
          lines={[statusText.logReady, ...gameLogs].slice(-400)}
          onClose={() => setActivePanel(null)}
          onOpenFolder={() => window.solkair.openLogsFolder()}
        />
      )}
      {activePanel === "bedrock" && <BedrockPanel locale={language} onClose={() => setActivePanel(null)} />}

      {deviceCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="microsoft-sign-in-title">
          <section className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0b1110] p-6 text-center shadow-2xl">
            <h2 id="microsoft-sign-in-title" className="text-lg font-semibold text-white">{dialogText.phoneSignIn}</h2>
            <p className="mt-2 text-sm text-slate-300">{dialogText.scanCode}</p>
            <div className="mx-auto my-5 inline-flex rounded-xl bg-white p-3">
              <QRCodeSVG value={deviceCode.verificationUriComplete ?? deviceCode.verificationUri} size={192} level="M" includeMargin />
            </div>
            <p className="text-xs uppercase tracking-wider text-slate-400">{dialogText.deviceCode}</p>
            <p className="mt-1 rounded-lg bg-black/30 py-2 text-xl font-bold tracking-[0.2em] text-emerald-300">{deviceCode.userCode}</p>
            <p className="mt-3 break-all text-xs text-slate-400">{deviceCode.verificationUri}</p>
            <p className="mt-2 text-xs text-slate-500">{dialogText.expiresAt} {new Date(deviceCode.expiresAt).toLocaleTimeString(language)}.</p>
            <button type="button" onClick={() => void cancelSignIn()} className="mt-5 rounded-lg border border-white/15 px-5 py-2 text-sm text-slate-200 transition hover:bg-white/5">{t.cancel}</button>
          </section>
        </div>
      )}
    </div>
  );
}

function LogsPanel(props: {
  locale: LauncherLocale;
  lines: string[];
  onClose: () => void;
  onOpenFolder: () => Promise<void>;
}): JSX.Element {
  const t = getMessages(props.locale);
  const text = getDialogMessages(props.locale);
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="logs-title" className="flex h-[min(700px,90vh)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0b1110] shadow-2xl">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-400">{text.minecraftOutput}</p>
            <h2 id="logs-title" className="mt-1 text-base font-semibold text-white">{t.logs}</h2>
          </div>
          <button type="button" onClick={() => void props.onOpenFolder()} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5">{t.open} {t.logsFolder}</button>
          <button type="button" onClick={props.onClose} className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/5">{t.close}</button>
        </header>
        <div className="min-h-0 flex-1 overflow-auto bg-black/40 p-4 font-mono text-[11px] leading-relaxed text-slate-300">
          {props.lines.map((line, index) => <p key={`${index}-${line}`} className="whitespace-pre-wrap break-all">{line}</p>)}
        </div>
      </section>
    </div>
  );
}

function SteveFallback({ label }: { label: string }): JSX.Element {
  return (
    <div aria-label={label} className="relative h-36 w-20">
      <div className="absolute left-1/2 top-1 h-10 w-10 -translate-x-1/2 border-2 border-[#603d2e] bg-[#c9946f]">
        <div className="absolute inset-x-0 top-0 h-2 bg-[#573a2d]" />
        <div className="absolute left-2 top-4 h-1 w-1 bg-[#332923]" />
        <div className="absolute right-2 top-4 h-1 w-1 bg-[#332923]" />
        <div className="absolute bottom-1 left-1/2 h-1 w-3 -translate-x-1/2 bg-[#6f3e35]" />
      </div>
      <div className="absolute left-1/2 top-11 h-12 w-10 -translate-x-1/2 border-2 border-[#31516a] bg-[#47799a]" />
      <div className="absolute left-0 top-11 h-11 w-4 border-2 border-[#31516a] bg-[#47799a]" />
      <div className="absolute right-0 top-11 h-11 w-4 border-2 border-[#31516a] bg-[#47799a]" />
      <div className="absolute bottom-0 left-2 h-12 w-7 border-2 border-[#273c4d] bg-[#365d79]" />
      <div className="absolute bottom-0 right-2 h-12 w-7 border-2 border-[#273c4d] bg-[#365d79]" />
    </div>
  );
}

function VersionBrowser(props: {
  locale: LauncherLocale;
  versions: MinecraftVersionSummary[];
  totalVersions: number;
  search: string;
  typeFilter: string;
  selectedVersionId: string;
  modLoader: string;
  loading: boolean;
  onSearch: (search: string) => void;
  onTypeFilter: (filter: string) => void;
  onModLoader: (loader: string) => void;
  onSelect: (id: string) => void;
  onClose: () => void;
}): JSX.Element {
  const t = getMessages(props.locale);
  const text = getVersionMessages(props.locale);
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="version-browser-title"
        className="flex max-h-[min(760px,92vh)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-emerald-500/25 bg-[#0b1110] shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald-400">{text.catalog}</p>
            <h2 id="version-browser-title" className="mt-1 text-base font-semibold text-white">{text.browse}</h2>
          </div>
          <button type="button" onClick={props.onClose} className="rounded-lg px-3 py-2 text-xs text-slate-400 transition hover:bg-white/5 hover:text-white">{t.close}</button>
        </header>

        <div className="grid gap-3 border-b border-white/10 p-4 sm:grid-cols-[minmax(0,1fr)_150px_130px]">
          <label className="text-[10px] text-slate-400">
            {t.searchVersion}
            <span className="mt-1 flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-3 focus-within:border-emerald-400/50">
              <Search className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <input
                type="search"
                autoFocus
                value={props.search}
                onChange={(event) => props.onSearch(event.target.value)}
                placeholder="1.21.1, 26w… or b1.7.3"
                className="min-w-0 flex-1 bg-transparent py-2 text-xs text-white outline-none placeholder:text-slate-600"
              />
            </span>
          </label>
          <label className="text-[10px] text-slate-400">
            {t.versionType}
            <select
              value={props.typeFilter}
              onChange={(event) => props.onTypeFilter(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-white/10 bg-[#111917] px-3 py-2 text-xs text-white outline-none focus:border-emerald-400/50"
            >
              <option value="all">{text.all}</option>
              <option value="release">{getVersionTypeLabel(props.locale, "release")}</option>
              <option value="snapshot">{getVersionTypeLabel(props.locale, "snapshot")}</option>
              <option value="old_beta">{getVersionTypeLabel(props.locale, "old_beta")}</option>
              <option value="old_alpha">{getVersionTypeLabel(props.locale, "old_alpha")}</option>
            </select>
          </label>
          <label className="text-[10px] text-slate-400">
            {text.loader}
            <select
              value={props.modLoader}
              onChange={(event) => props.onModLoader(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-white/10 bg-[#111917] px-3 py-2 text-xs text-white outline-none focus:border-emerald-400/50"
            >
              <option value="fabric">Fabric</option>
              <option value="forge">Forge</option>
              <option value="neoforge">NeoForge</option>
              <option value="quilt">Quilt</option>
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between px-5 py-2 text-[10px] text-slate-500">
          <span>{props.loading ? text.loading : `${props.versions.length} ${text.matches} · ${props.totalVersions} ${text.total}`}</span>
          <span>{text.download}</span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          {props.versions.length ? (
            <div className="grid gap-1">
              {props.versions.map((version) => {
                const selected = version.id === props.selectedVersionId;
                return (
                  <button
                    key={version.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => props.onSelect(version.id)}
                    className={`grid grid-cols-[minmax(0,1fr)_90px_100px] items-center gap-3 rounded-lg border px-3 py-2 text-left transition ${
                      selected
                        ? "border-emerald-400/40 bg-emerald-500/10"
                        : "border-transparent hover:border-white/10 hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className={`truncate text-xs font-medium ${selected ? "text-emerald-200" : "text-slate-200"}`}>{version.id}</span>
                    <span className="text-[10px] text-slate-400">{getVersionTypeLabel(props.locale, version.type)}</span>
                    <span className="text-right text-[10px] text-slate-500">{version.releaseTime.slice(0, 10)}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="px-3 py-8 text-center text-xs text-slate-500">
              {props.loading ? text.wait : text.noMatches}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
