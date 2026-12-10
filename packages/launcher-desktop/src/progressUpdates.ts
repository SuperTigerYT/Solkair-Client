export const progressUpdates = [
  { version: "1.0.0", hour: "2026-12-07T20:00:00Z", summary: "Expanded launcher settings and explored instance management." },
  { version: "1.0.1", hour: "2026-12-07T21:00:00Z", summary: "Started friends presence and in-game proximity chat." },
  { version: "1.0.2", hour: "2026-12-07T23:00:00Z", summary: "Added Minecraft server-address handling and tests." },
  { version: "1.0.3", hour: "2026-12-08T02:00:00Z", summary: "Added Discord presence and Spotify integration services." },
  { version: "1.0.4", hour: "2026-12-08T03:00:00Z", summary: "Added launcher and in-game Spotify controls and HUD work." },
  { version: "1.0.5", hour: "2026-12-08T23:00:00Z", summary: "Worked on Spotify sign-in and launcher legal documents." },
  { version: "1.0.6", hour: "2026-12-09T00:00:00Z", summary: "Separated integration configuration and prepared legal redirects." },
  { version: "1.0.7", hour: "2026-12-09T01:00:00Z", summary: "Built the authenticated Azure friends service and storage layer." },
  { version: "1.0.8", hour: "2026-12-09T02:00:00Z", summary: "Improved responsive layouts, themes, playlists, Bedrock access and skin previews." },
  { version: "1.0.9", hour: "2026-12-09T03:00:00Z", summary: "Tested Azure friend storage and added local appearance presets." },
  { version: "1.0.10", hour: "2026-12-09T04:00:00Z", summary: "Connected friends authentication, added skin syncing and began Fabric instance setup." },
] as const;

type ProgressUpdate = typeof progressUpdates[number];
type ProgressVersion = ProgressUpdate["version"];

const localizedSummaries: Record<Exclude<LauncherLocale, "en">, Record<ProgressVersion, string>> = {
  es: {
    "1.0.0": "Se ampliaron los ajustes y se exploró la gestión de instancias.",
    "1.0.1": "Se inició la presencia de amigos y el chat de proximidad en el juego.",
    "1.0.2": "Se añadieron el manejo de direcciones de servidores y sus pruebas.",
    "1.0.3": "Se añadieron servicios de presencia de Discord e integración con Spotify.",
    "1.0.4": "Se añadieron controles de Spotify para el launcher y el juego, y se trabajó en el HUD.",
    "1.0.5": "Se trabajó en el inicio de sesión de Spotify y los documentos legales del launcher.",
    "1.0.6": "Se separó la configuración de integraciones y se prepararon redirecciones legales.",
    "1.0.7": "Se creó el servicio autenticado de amigos en Azure y su almacenamiento.",
    "1.0.8": "Se mejoraron los diseños adaptables, temas, listas, acceso a Bedrock y vistas de skins.",
    "1.0.9": "Se probó el almacenamiento de amigos en Azure y se añadieron preajustes de apariencia locales.",
    "1.0.10": "Se conectó la autenticación de amigos, se añadió la sincronización de skins y se inició la configuración de instancias Fabric.",
  },
  ja: {
    "1.0.0": "ランチャー設定を拡張し、インスタンス管理を検討しました。",
    "1.0.1": "フレンドのプレゼンスとゲーム内近接チャットの開発を開始しました。",
    "1.0.2": "Minecraftのサーバーアドレス処理とテストを追加しました。",
    "1.0.3": "DiscordプレゼンスとSpotify連携サービスを追加しました。",
    "1.0.4": "ランチャーとゲーム内のSpotify操作を追加し、HUDを開発しました。",
    "1.0.5": "Spotifyログインとランチャーの法的文書に取り組みました。",
    "1.0.6": "連携設定を分離し、法的ページへのリダイレクトを準備しました。",
    "1.0.7": "認証付きAzureフレンドサービスとストレージ層を構築しました。",
    "1.0.8": "レスポンシブ表示、テーマ、プレイリスト、Bedrockへのアクセス、スキンプレビューを改善しました。",
    "1.0.9": "Azureフレンドストレージをテストし、ローカル外観プリセットを追加しました。",
    "1.0.10": "フレンド認証を接続し、スキン同期を追加してFabricインスタンスの設定を開始しました。",
  },
  "zh-SG": {
    "1.0.0": "扩展启动器设置并探索实例管理。",
    "1.0.1": "开始开发好友在线状态和游戏内近距离聊天。",
    "1.0.2": "添加 Minecraft 服务器地址处理及测试。",
    "1.0.3": "添加 Discord 在线状态和 Spotify 集成服务。",
    "1.0.4": "添加启动器和游戏内 Spotify 控制，并开展 HUD 开发。",
    "1.0.5": "开发 Spotify 登录和启动器法律文件。",
    "1.0.6": "分离集成配置并准备法律页面重定向。",
    "1.0.7": "构建经过身份验证的 Azure 好友服务和存储层。",
    "1.0.8": "改进响应式布局、主题、播放列表、Bedrock 访问和皮肤预览。",
    "1.0.9": "测试 Azure 好友存储并添加本地外观预设。",
    "1.0.10": "接入好友身份验证，添加皮肤同步并开始配置 Fabric 实例。",
  },
  fr: {
    "1.0.0": "Extension des paramètres du lanceur et exploration de la gestion des instances.",
    "1.0.1": "Début de la présence des amis et du chat de proximité en jeu.",
    "1.0.2": "Ajout de la gestion des adresses de serveurs Minecraft et de tests.",
    "1.0.3": "Ajout des services de présence Discord et d'intégration Spotify.",
    "1.0.4": "Ajout des commandes Spotify dans le lanceur et en jeu, et travail sur le HUD.",
    "1.0.5": "Travail sur la connexion Spotify et les documents juridiques du lanceur.",
    "1.0.6": "Séparation de la configuration des intégrations et préparation des redirections légales.",
    "1.0.7": "Création du service d'amis Azure authentifié et de sa couche de stockage.",
    "1.0.8": "Amélioration des mises en page adaptatives, thèmes, playlists, accès Bedrock et aperçus de skins.",
    "1.0.9": "Test du stockage des amis Azure et ajout de préréglages d'apparence locaux.",
    "1.0.10": "Connexion de l'authentification des amis, ajout de la synchronisation des skins et début de la configuration des instances Fabric.",
  },
  nl: {
    "1.0.0": "Launcherinstellingen uitgebreid en instantiebeheer verkend.",
    "1.0.1": "Begonnen met vriendenaanwezigheid en nabijheidschat in het spel.",
    "1.0.2": "Verwerking van Minecraft-serveradressen en tests toegevoegd.",
    "1.0.3": "Discord-aanwezigheid en Spotify-integratiediensten toegevoegd.",
    "1.0.4": "Spotify-bediening voor de launcher en het spel toegevoegd en aan de HUD gewerkt.",
    "1.0.5": "Gewerkt aan Spotify-aanmelding en juridische documenten voor de launcher.",
    "1.0.6": "Integratieconfiguratie gescheiden en juridische omleidingen voorbereid.",
    "1.0.7": "De geauthenticeerde Azure-vriendendienst en opslaglaag gebouwd.",
    "1.0.8": "Responsieve indelingen, thema's, afspeellijsten, Bedrock-toegang en skinvoorbeelden verbeterd.",
    "1.0.9": "Azure-vriendenopslag getest en lokale uiterlijke voorinstellingen toegevoegd.",
    "1.0.10": "Vriendenauthenticatie gekoppeld, skinsynchronisatie toegevoegd en begonnen met Fabric-instanties.",
  },
};

export function getProgressSummary(update: ProgressUpdate, locale: LauncherLocale): string {
  return locale === "en" ? update.summary : localizedSummaries[locale][update.version];
}
