type HomeExtraMessages = {
  changeLogs: string; history: string; about: string; downloadInfo: string; connectingMojang: string;
  versionsAvailable: string; viewLogs: string; expectsVersion: string; manageIntegrations: string;
  nothingPlaying: string; nowPlaying: string; paused: string; playbackHelp: string; connect: string;
  previousTrack: string; nextTrack: string; pauseSpotify: string; playSpotify: string; on: string; off: string;
  devAccount: string; placeholderProfile: string; savedAccount: string; skinPrompt: string;
  useDevAccount: string; offlineProfile: string; playTime: string; lastPlayed: string; selectedVersion: string;
  social: string; stevePreview: string; playerNumber: string;
};

const messages: Record<LauncherLocale, HomeExtraMessages> = {
  en: {
    changeLogs: "Change logs", history: "Development history · hourly groups, not installer releases", about: "About this build",
    downloadInfo: "Game files download automatically when a version is launched.", connectingMojang: "Connecting to Mojang…", versionsAvailable: "official versions available", viewLogs: "View game logs", expectsVersion: "expects Minecraft",
    manageIntegrations: "Manage Discord and Spotify integrations", nothingPlaying: "Nothing playing", nowPlaying: "Now playing", paused: "Paused", playbackHelp: "Control playback from here or in Minecraft", connect: "Connect",
    previousTrack: "Previous Spotify track", nextTrack: "Next Spotify track", pauseSpotify: "Pause Spotify", playSpotify: "Play Spotify", on: "on", off: "off",
    devAccount: "Dev Test Account · Offline", placeholderProfile: "Placeholder profile · no Microsoft token", savedAccount: "Microsoft account saved on this device", skinPrompt: "Steve preview · sign in to load your skin",
    useDevAccount: "Use Dev Test Account", offlineProfile: "Offline profile · no real token", playTime: "Play time", lastPlayed: "Last played", selectedVersion: "Selected version", social: "Social", stevePreview: "Steve skin preview", playerNumber: "Solkair player",
  },
  es: {
    changeLogs: "Historial de cambios", history: "Historial de desarrollo · grupos por hora, no versiones del instalador", about: "Acerca de esta compilación",
    downloadInfo: "Los archivos del juego se descargan automáticamente al iniciar una versión.", connectingMojang: "Conectando con Mojang…", versionsAvailable: "versiones oficiales disponibles", viewLogs: "Ver registros del juego", expectsVersion: "requiere Minecraft",
    manageIntegrations: "Administrar integraciones de Discord y Spotify", nothingPlaying: "No se está reproduciendo nada", nowPlaying: "En reproducción", paused: "En pausa", playbackHelp: "Controla la reproducción aquí o en Minecraft", connect: "Conectar",
    previousTrack: "Pista anterior de Spotify", nextTrack: "Pista siguiente de Spotify", pauseSpotify: "Pausar Spotify", playSpotify: "Reproducir Spotify", on: "activado", off: "desactivado",
    devAccount: "Cuenta de prueba · Sin conexión", placeholderProfile: "Perfil de prueba · sin token de Microsoft", savedAccount: "Cuenta Microsoft guardada en este dispositivo", skinPrompt: "Vista de Steve · inicia sesión para cargar tu skin",
    useDevAccount: "Usar cuenta de prueba", offlineProfile: "Perfil sin conexión · sin token real", playTime: "Tiempo jugado", lastPlayed: "Última partida", selectedVersion: "Versión seleccionada", social: "Social", stevePreview: "Vista previa de Steve", playerNumber: "Jugador de Solkair",
  },
  ja: {
    changeLogs: "変更履歴", history: "開発履歴 · 時間ごとの記録（インストーラーのリリースではありません）", about: "このビルドについて",
    downloadInfo: "バージョンの起動時にゲームファイルが自動でダウンロードされます。", connectingMojang: "Mojangに接続中…", versionsAvailable: "件の公式バージョンを利用可能", viewLogs: "ゲームログを表示", expectsVersion: "に必要なMinecraft",
    manageIntegrations: "DiscordとSpotifyの連携を管理", nothingPlaying: "再生中の曲はありません", nowPlaying: "再生中", paused: "一時停止中", playbackHelp: "ここまたはMinecraft内で再生を操作", connect: "接続",
    previousTrack: "Spotifyの前の曲", nextTrack: "Spotifyの次の曲", pauseSpotify: "Spotifyを一時停止", playSpotify: "Spotifyを再生", on: "オン", off: "オフ",
    devAccount: "開発用テストアカウント · オフライン", placeholderProfile: "仮プロフィール · Microsoftトークンなし", savedAccount: "Microsoftアカウントはこのデバイスに保存済み", skinPrompt: "Steveのプレビュー · サインインしてスキンを読み込み",
    useDevAccount: "開発用テストアカウントを使用", offlineProfile: "オフラインプロフィール · 実際のトークンなし", playTime: "プレイ時間", lastPlayed: "最終プレイ", selectedVersion: "選択中のバージョン", social: "交流", stevePreview: "Steveのスキンプレビュー", playerNumber: "Solkairプレイヤー",
  },
  "zh-SG": {
    changeLogs: "更新日志", history: "开发历史 · 按小时分组，并非安装程序版本", about: "关于此构建",
    downloadInfo: "启动某个版本时会自动下载游戏文件。", connectingMojang: "正在连接 Mojang…", versionsAvailable: "个官方版本可用", viewLogs: "查看游戏日志", expectsVersion: "需要 Minecraft",
    manageIntegrations: "管理 Discord 和 Spotify 集成", nothingPlaying: "没有正在播放的内容", nowPlaying: "正在播放", paused: "已暂停", playbackHelp: "在此处或 Minecraft 中控制播放", connect: "连接",
    previousTrack: "Spotify 上一首", nextTrack: "Spotify 下一首", pauseSpotify: "暂停 Spotify", playSpotify: "播放 Spotify", on: "开启", off: "关闭",
    devAccount: "开发测试账户 · 离线", placeholderProfile: "占位配置 · 无 Microsoft 令牌", savedAccount: "Microsoft 账户已保存在此设备上", skinPrompt: "Steve 预览 · 登录后加载皮肤",
    useDevAccount: "使用开发测试账户", offlineProfile: "离线配置 · 无真实令牌", playTime: "游玩时间", lastPlayed: "上次游玩", selectedVersion: "所选版本", social: "社交", stevePreview: "Steve 皮肤预览", playerNumber: "Solkair 玩家",
  },
  fr: {
    changeLogs: "Journal des modifications", history: "Historique de développement · groupes horaires, pas des versions de l'installateur", about: "À propos de cette version",
    downloadInfo: "Les fichiers du jeu sont téléchargés automatiquement au lancement d'une version.", connectingMojang: "Connexion à Mojang…", versionsAvailable: "versions officielles disponibles", viewLogs: "Voir les journaux du jeu", expectsVersion: "nécessite Minecraft",
    manageIntegrations: "Gérer les intégrations Discord et Spotify", nothingPlaying: "Aucune lecture en cours", nowPlaying: "Lecture en cours", paused: "En pause", playbackHelp: "Contrôlez la lecture ici ou dans Minecraft", connect: "Connecter",
    previousTrack: "Titre Spotify précédent", nextTrack: "Titre Spotify suivant", pauseSpotify: "Mettre Spotify en pause", playSpotify: "Lire sur Spotify", on: "actif", off: "inactif",
    devAccount: "Compte de test · Hors ligne", placeholderProfile: "Profil fictif · sans jeton Microsoft", savedAccount: "Compte Microsoft enregistré sur cet appareil", skinPrompt: "Aperçu de Steve · connectez-vous pour charger votre skin",
    useDevAccount: "Utiliser le compte de test", offlineProfile: "Profil hors ligne · sans vrai jeton", playTime: "Temps de jeu", lastPlayed: "Dernière partie", selectedVersion: "Version sélectionnée", social: "Social", stevePreview: "Aperçu du skin Steve", playerNumber: "Joueur Solkair",
  },
  nl: {
    changeLogs: "Wijzigingen", history: "Ontwikkelgeschiedenis · per uur gegroepeerd, geen installerversies", about: "Over deze build",
    downloadInfo: "Spelbestanden worden automatisch gedownload wanneer een versie start.", connectingMojang: "Verbinden met Mojang…", versionsAvailable: "officiële versies beschikbaar", viewLogs: "Spellogboeken bekijken", expectsVersion: "vereist Minecraft",
    manageIntegrations: "Discord- en Spotify-integraties beheren", nothingPlaying: "Er speelt niets", nowPlaying: "Nu aan het spelen", paused: "Gepauzeerd", playbackHelp: "Bedien het afspelen hier of in Minecraft", connect: "Verbinden",
    previousTrack: "Vorig Spotify-nummer", nextTrack: "Volgend Spotify-nummer", pauseSpotify: "Spotify pauzeren", playSpotify: "Spotify afspelen", on: "aan", off: "uit",
    devAccount: "Ontwikkeltestaccount · Offline", placeholderProfile: "Tijdelijk profiel · geen Microsoft-token", savedAccount: "Microsoft-account opgeslagen op dit apparaat", skinPrompt: "Steve-voorbeeld · meld je aan om je skin te laden",
    useDevAccount: "Ontwikkeltestaccount gebruiken", offlineProfile: "Offlineprofiel · geen echt token", playTime: "Speeltijd", lastPlayed: "Laatst gespeeld", selectedVersion: "Gekozen versie", social: "Sociaal", stevePreview: "Steve-skinvoorbeeld", playerNumber: "Solkair-speler",
  },
};

export function getHomeExtraMessages(locale: LauncherLocale): HomeExtraMessages {
  return messages[locale];
}
