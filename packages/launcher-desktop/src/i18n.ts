type Messages = {
  launcher: string;
  home: string;
  servers: string;
  mods: string;
  modpacks: string;
  resourcePacks: string;
  settings: string;
  versions: string;
  versionType: string;
  searchVersion: string;
  playNow: string;
  signIn: string;
  notSignedIn: string;
  addServer: string;
  serverName: string;
  address: string;
  port: string;
  requiredVersion: string;
  save: string;
  cancel: string;
  close: string;
  featured: string;
  custom: string;
  joinOnLaunch: string;
  noServers: string;
  delete: string;
  copy: string;
  openFolder: string;
  serverAdded: string;
  serverDeleted: string;
  copied: string;
  settingsTitle: string;
  general: string;
  language: string;
  theme: string;
  storage: string;
  java: string;
  logs: string;
  languageLabel: string;
  themeLabel: string;
  accentColor: string;
  fontLabel: string;
  minecraftFolder: string;
  logsFolder: string;
  browse: string;
  open: string;
  currentJava: string;
  detectJava: string;
  downloadJava: string;
  saved: string;
  searchModrinth: string;
  dropHint: string;
  chooseFiles: string;
  install: string;
  noResults: string;
  searching: string;
};

const translations: Record<LauncherLocale, Messages> = {
  en: {
    launcher: "Solkair Launcher", home: "Home", servers: "Servers", mods: "Mods",
    modpacks: "Mod packs", resourcePacks: "Resource packs", settings: "Settings",
    versions: "Minecraft versions", versionType: "Version type", searchVersion: "Find version",
    playNow: "Play Now", signIn: "Sign in with Microsoft", notSignedIn: "Not signed in",
    addServer: "Add server", serverName: "Server name", address: "Address / hostname",
    port: "Port", requiredVersion: "Required Minecraft version (optional)", save: "Save",
    cancel: "Cancel", close: "Close", featured: "Popular servers", custom: "Your servers",
    joinOnLaunch: "Join this server on launch", noServers: "No custom servers yet.",
    delete: "Delete", copy: "Copy address", openFolder: "Open Minecraft folder",
    serverAdded: "Server added.", serverDeleted: "Server deleted.", copied: "Address copied.",
    settingsTitle: "Launcher settings", general: "General", language: "Language",
    theme: "Theme", storage: "Game files", java: "Java", logs: "Logs",
    languageLabel: "Display language", themeLabel: "Color theme", accentColor: "Custom accent", fontLabel: "Launcher font",
    minecraftFolder: "Minecraft download folder", logsFolder: "Logs folder", browse: "Browse",
    open: "Open", currentJava: "Java executable", detectJava: "Detect version",
    downloadJava: "Download Java", saved: "Settings saved.", searchModrinth: "Search Modrinth",
    dropHint: "Drop .jar mods or .zip resource packs here to install them.",
    chooseFiles: "Choose files", install: "Install", noResults: "No results found.",
    searching: "Searching…",
  },
  es: {
    launcher: "Solkair Launcher", home: "Inicio", servers: "Servidores", mods: "Mods",
    modpacks: "Paquetes de mods", resourcePacks: "Paquetes de recursos", settings: "Ajustes",
    versions: "Versiones de Minecraft", versionType: "Tipo de versión", searchVersion: "Buscar versión",
    playNow: "Jugar ahora", signIn: "Iniciar sesión con Microsoft", notSignedIn: "Sin iniciar sesión",
    addServer: "Añadir servidor", serverName: "Nombre del servidor", address: "Dirección / host",
    port: "Puerto", requiredVersion: "Versión requerida (opcional)", save: "Guardar",
    cancel: "Cancelar", close: "Cerrar", featured: "Servidores populares", custom: "Tus servidores",
    joinOnLaunch: "Entrar al iniciar el juego", noServers: "Aún no hay servidores personalizados.",
    delete: "Eliminar", copy: "Copiar dirección", openFolder: "Abrir carpeta de Minecraft",
    serverAdded: "Servidor añadido.", serverDeleted: "Servidor eliminado.", copied: "Dirección copiada.",
    settingsTitle: "Ajustes del launcher", general: "General", language: "Idioma",
    theme: "Tema", storage: "Archivos del juego", java: "Java", logs: "Registros",
    languageLabel: "Idioma de visualización", themeLabel: "Tema de color", accentColor: "Color personalizado", fontLabel: "Fuente del launcher",
    minecraftFolder: "Carpeta de descargas de Minecraft", logsFolder: "Carpeta de registros", browse: "Examinar",
    open: "Abrir", currentJava: "Ejecutable de Java", detectJava: "Detectar versión",
    downloadJava: "Descargar Java", saved: "Ajustes guardados.", searchModrinth: "Buscar en Modrinth",
    dropHint: "Suelta mods .jar o paquetes .zip aquí para instalarlos.",
    chooseFiles: "Elegir archivos", install: "Instalar", noResults: "No se encontraron resultados.",
    searching: "Buscando…",
  },
  ja: {
    launcher: "Solkair Launcher", home: "ホーム", servers: "サーバー", mods: "Mod",
    modpacks: "Modパック", resourcePacks: "リソースパック", settings: "設定",
    versions: "Minecraftバージョン", versionType: "バージョン種別", searchVersion: "バージョン検索",
    playNow: "プレイ", signIn: "Microsoftでサインイン", notSignedIn: "未サインイン",
    addServer: "サーバーを追加", serverName: "サーバー名", address: "アドレス / ホスト",
    port: "ポート", requiredVersion: "必要なMinecraftバージョン（任意）", save: "保存",
    cancel: "キャンセル", close: "閉じる", featured: "人気サーバー", custom: "マイサーバー",
    joinOnLaunch: "起動時にこのサーバーへ接続", noServers: "カスタムサーバーはありません。",
    delete: "削除", copy: "アドレスをコピー", openFolder: "Minecraftフォルダーを開く",
    serverAdded: "サーバーを追加しました。", serverDeleted: "サーバーを削除しました。", copied: "アドレスをコピーしました。",
    settingsTitle: "ランチャー設定", general: "一般", language: "言語",
    theme: "テーマ", storage: "ゲームファイル", java: "Java", logs: "ログ",
    languageLabel: "表示言語", themeLabel: "カラーテーマ", accentColor: "カスタムアクセント", fontLabel: "ランチャーのフォント",
    minecraftFolder: "Minecraftのダウンロード先", logsFolder: "ログフォルダー", browse: "参照",
    open: "開く", currentJava: "Java実行ファイル", detectJava: "バージョンを検出",
    downloadJava: "Javaをダウンロード", saved: "設定を保存しました。", searchModrinth: "Modrinthを検索",
    dropHint: ".jar Modまたは.zipリソースパックをここにドロップしてインストールします。",
    chooseFiles: "ファイルを選択", install: "インストール", noResults: "結果がありません。",
    searching: "検索中…",
  },
  "zh-SG": {
    launcher: "Solkair 启动器", home: "主页", servers: "服务器", mods: "模组",
    modpacks: "模组包", resourcePacks: "资源包", settings: "设置",
    versions: "Minecraft 版本", versionType: "版本类型", searchVersion: "查找版本",
    playNow: "立即游玩", signIn: "使用 Microsoft 登录", notSignedIn: "尚未登录",
    addServer: "添加服务器", serverName: "服务器名称", address: "地址 / 主机名",
    port: "端口", requiredVersion: "所需 Minecraft 版本（可选）", save: "保存",
    cancel: "取消", close: "关闭", featured: "热门服务器", custom: "我的服务器",
    joinOnLaunch: "启动时加入此服务器", noServers: "还没有自定义服务器。",
    delete: "删除", copy: "复制地址", openFolder: "打开 Minecraft 文件夹",
    serverAdded: "服务器已添加。", serverDeleted: "服务器已删除。", copied: "地址已复制。",
    settingsTitle: "启动器设置", general: "常规", language: "语言",
    theme: "主题", storage: "游戏文件", java: "Java", logs: "日志",
    languageLabel: "显示语言", themeLabel: "颜色主题", accentColor: "自定义强调色", fontLabel: "启动器字体",
    minecraftFolder: "Minecraft 下载文件夹", logsFolder: "日志文件夹", browse: "浏览",
    open: "打开", currentJava: "Java 可执行文件", detectJava: "检测版本",
    downloadJava: "下载 Java", saved: "设置已保存。", searchModrinth: "搜索 Modrinth",
    dropHint: "将 .jar 模组或 .zip 资源包拖到这里安装。",
    chooseFiles: "选择文件", install: "安装", noResults: "没有找到结果。",
    searching: "搜索中…",
  },
  fr: {
    launcher: "Solkair Launcher", home: "Accueil", servers: "Serveurs", mods: "Mods",
    modpacks: "Modpacks", resourcePacks: "Packs de ressources", settings: "Paramètres",
    versions: "Versions Minecraft", versionType: "Type de version", searchVersion: "Rechercher une version",
    playNow: "Jouer", signIn: "Se connecter avec Microsoft", notSignedIn: "Non connecté",
    addServer: "Ajouter un serveur", serverName: "Nom du serveur", address: "Adresse / hôte",
    port: "Port", requiredVersion: "Version Minecraft requise (facultatif)", save: "Enregistrer",
    cancel: "Annuler", close: "Fermer", featured: "Serveurs populaires", custom: "Vos serveurs",
    joinOnLaunch: "Rejoindre ce serveur au lancement", noServers: "Aucun serveur personnalisé.",
    delete: "Supprimer", copy: "Copier l'adresse", openFolder: "Ouvrir le dossier Minecraft",
    serverAdded: "Serveur ajouté.", serverDeleted: "Serveur supprimé.", copied: "Adresse copiée.",
    settingsTitle: "Paramètres du launcher", general: "Général", language: "Langue",
    theme: "Thème", storage: "Fichiers du jeu", java: "Java", logs: "Journaux",
    languageLabel: "Langue d'affichage", themeLabel: "Thème de couleur", accentColor: "Couleur personnalisée", fontLabel: "Police du launcher",
    minecraftFolder: "Dossier de téléchargement Minecraft", logsFolder: "Dossier des journaux", browse: "Parcourir",
    open: "Ouvrir", currentJava: "Exécutable Java", detectJava: "Détecter la version",
    downloadJava: "Télécharger Java", saved: "Paramètres enregistrés.", searchModrinth: "Rechercher sur Modrinth",
    dropHint: "Déposez des mods .jar ou des packs .zip ici pour les installer.",
    chooseFiles: "Choisir des fichiers", install: "Installer", noResults: "Aucun résultat.",
    searching: "Recherche…",
  },
  nl: {
    launcher: "Solkair Launcher", home: "Startpagina", servers: "Servers", mods: "Mods",
    modpacks: "Modpacks", resourcePacks: "Resourcepacks", settings: "Instellingen",
    versions: "Minecraft-versies", versionType: "Versietype", searchVersion: "Versie zoeken",
    playNow: "Nu spelen", signIn: "Aanmelden met Microsoft", notSignedIn: "Niet aangemeld",
    addServer: "Server toevoegen", serverName: "Servernaam", address: "Adres / hostnaam",
    port: "Poort", requiredVersion: "Vereiste Minecraft-versie (optioneel)", save: "Opslaan",
    cancel: "Annuleren", close: "Sluiten", featured: "Populaire servers", custom: "Je servers",
    joinOnLaunch: "Deze server openen bij het starten", noServers: "Nog geen eigen servers.",
    delete: "Verwijderen", copy: "Adres kopiëren", openFolder: "Minecraft-map openen",
    serverAdded: "Server toegevoegd.", serverDeleted: "Server verwijderd.", copied: "Adres gekopieerd.",
    settingsTitle: "Launcherinstellingen", general: "Algemeen", language: "Taal",
    theme: "Thema", storage: "Gamebestanden", java: "Java", logs: "Logboeken",
    languageLabel: "Weergavetaal", themeLabel: "Kleurthema", accentColor: "Aangepaste accentkleur", fontLabel: "Lettertype van de launcher",
    minecraftFolder: "Minecraft-downloadmap", logsFolder: "Logboekmap", browse: "Bladeren",
    open: "Openen", currentJava: "Java-uitvoerbaar bestand", detectJava: "Versie detecteren",
    downloadJava: "Java downloaden", saved: "Instellingen opgeslagen.", searchModrinth: "Modrinth doorzoeken",
    dropHint: "Sleep .jar-mods of .zip-resourcepacks hierheen om ze te installeren.",
    chooseFiles: "Bestanden kiezen", install: "Installeren", noResults: "Geen resultaten gevonden.",
    searching: "Zoeken…",
  },
};

export type TranslationKey = keyof Messages;

export function formatError(description: string, error: unknown): string {
  const detail = error instanceof Error ? error.message : error == null ? "" : String(error);
  return detail && detail !== description ? `${description} ${detail}` : description;
}

export function getMessages(locale: LauncherLocale): Messages {
  return translations[locale];
}

const versionTypes: Record<LauncherLocale, Record<string, string>> = {
  en: { release: "Release", snapshot: "Snapshot", old_beta: "Beta", old_alpha: "Alpha" },
  es: { release: "Versión estable", snapshot: "Snapshot", old_beta: "Beta", old_alpha: "Alfa" },
  ja: { release: "正式版", snapshot: "スナップショット", old_beta: "ベータ版", old_alpha: "アルファ版" },
  "zh-SG": { release: "正式版", snapshot: "快照", old_beta: "测试版", old_alpha: "内测版" },
  fr: { release: "Version stable", snapshot: "Snapshot", old_beta: "Bêta", old_alpha: "Alpha" },
  nl: { release: "Uitgave", snapshot: "Snapshot", old_beta: "Bèta", old_alpha: "Alfa" },
};
export function getVersionTypeLabel(locale: LauncherLocale, type: string): string {
  return versionTypes[locale][type] ?? type;
}
