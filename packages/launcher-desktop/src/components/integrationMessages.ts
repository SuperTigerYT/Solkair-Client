type IntegrationMessages = {
  services: string; title: string; close: string; discordHelp: string; discordUnconfigured: string;
  discordConnecting: string; discordConnected: string; discordUnavailable: string; spotifyControls: string;
  spotifyHelp: string; connect: string; disconnect: string; connected: string; disconnected: string;
  connectedNotice: string; disconnectedNotice: string; connectFailed: string; disconnectFailed: string;
  vinyls: string; playlistHelp: string; playlistLink: string; add: string; shuffle: string;
  shuffleHelp: string; loading: string; empty: string; play: string; remove: string;
  connectToPlay: string; premium: string; loadFailed: string; addFailed: string; removeFailed: string;
  playFailed: string; started: string; unconfirmed: string; shuffleUnchanged: string; checkDevice: string;
};

const messages: Record<LauncherLocale, IntegrationMessages> = {
  en: {
    services: "Connected services", title: "Integrations", close: "Close integrations",
    discordHelp: "Shows Solkair and your Minecraft version in Discord activity while Minecraft is running. Keep Discord desktop open.",
    discordUnconfigured: "Discord Rich Presence is not configured in the launcher.", discordConnecting: "Connecting to Discord desktop…", discordConnected: "Connected · activity is being shared.", discordUnavailable: "Open Discord desktop to share activity.",
    spotifyControls: "Spotify controls", spotifyHelp: "Connect with Spotify’s secure PKCE browser flow. Playback commands control your active Spotify device.",
    connect: "Connect Spotify", disconnect: "Disconnect Spotify", connected: "Connected", disconnected: "Not connected",
    connectedNotice: "Spotify connected.", disconnectedNotice: "Spotify disconnected.", connectFailed: "Could not connect Spotify.", disconnectFailed: "Could not disconnect Spotify.",
    vinyls: "Playlist vinyls", playlistHelp: "Paste a public Spotify playlist link to save it here.", playlistLink: "Public Spotify playlist link",
    add: "Add", shuffle: "Enable shuffle when playing", shuffleHelp: "When enabled, this turns on shuffle on your Spotify device. Otherwise its current setting is unchanged.",
    loading: "Loading playlists…", empty: "No playlists saved yet.", play: "Play", remove: "Remove", connectToPlay: "Connect Spotify to play",
    premium: "Playback requires Spotify Premium, a connected account, and an active device.", loadFailed: "Could not load playlists.", addFailed: "Could not add playlist.", removeFailed: "Could not remove playlist.", playFailed: "Could not play playlist.",
    started: "Playlist started on Spotify.", unconfirmed: "Spotify accepted the request, but hasn't confirmed the playlist switch.", shuffleUnchanged: "The shuffle setting was left unchanged.", checkDevice: "Check your active device.",
  },
  es: {
    services: "Servicios conectados", title: "Integraciones", close: "Cerrar integraciones",
    discordHelp: "Muestra Solkair y tu versión de Minecraft en Discord mientras juegas. Mantén abierto Discord para escritorio.",
    discordUnconfigured: "Discord Rich Presence no está configurado.", discordConnecting: "Conectando con Discord…", discordConnected: "Conectado · compartiendo actividad.", discordUnavailable: "Abre Discord para compartir tu actividad.",
    spotifyControls: "Controles de Spotify", spotifyHelp: "Conéctate mediante el flujo seguro PKCE de Spotify en el navegador. Los controles usan tu dispositivo activo.",
    connect: "Conectar Spotify", disconnect: "Desconectar Spotify", connected: "Conectado", disconnected: "Desconectado",
    connectedNotice: "Spotify conectado.", disconnectedNotice: "Spotify desconectado.", connectFailed: "No se pudo conectar Spotify.", disconnectFailed: "No se pudo desconectar Spotify.",
    vinyls: "Vinilos de listas", playlistHelp: "Pega un enlace público de Spotify para guardar la lista.", playlistLink: "Enlace público de lista de Spotify",
    add: "Añadir", shuffle: "Activar reproducción aleatoria", shuffleHelp: "Al activarlo, se habilita el modo aleatorio en Spotify. En caso contrario, se mantiene el ajuste actual.",
    loading: "Cargando listas…", empty: "Aún no hay listas guardadas.", play: "Reproducir", remove: "Eliminar", connectToPlay: "Conecta Spotify para reproducir",
    premium: "La reproducción requiere Spotify Premium, una cuenta conectada y un dispositivo activo.", loadFailed: "No se pudieron cargar las listas.", addFailed: "No se pudo añadir la lista.", removeFailed: "No se pudo eliminar la lista.", playFailed: "No se pudo reproducir la lista.",
    started: "Lista iniciada en Spotify.", unconfirmed: "Spotify aceptó la solicitud, pero no confirmó el cambio de lista.", shuffleUnchanged: "El ajuste aleatorio no cambió.", checkDevice: "Comprueba tu dispositivo activo.",
  },
  ja: {
    services: "接続済みサービス", title: "連携", close: "連携を閉じる",
    discordHelp: "Minecraftの実行中、DiscordのアクティビティにSolkairとバージョンを表示します。Discordを開いたままにしてください。",
    discordUnconfigured: "Discord Rich Presenceが設定されていません。", discordConnecting: "Discordに接続中…", discordConnected: "接続済み · アクティビティを共有中。", discordUnavailable: "Discordを開いてアクティビティを共有してください。",
    spotifyControls: "Spotifyコントロール", spotifyHelp: "ブラウザーでSpotifyの安全なPKCE認証を使用します。再生はアクティブなSpotifyデバイスで操作されます。",
    connect: "Spotifyに接続", disconnect: "Spotifyを切断", connected: "接続済み", disconnected: "未接続",
    connectedNotice: "Spotifyに接続しました。", disconnectedNotice: "Spotifyを切断しました。", connectFailed: "Spotifyに接続できませんでした。", disconnectFailed: "Spotifyを切断できませんでした。",
    vinyls: "プレイリストのレコード", playlistHelp: "公開Spotifyプレイリストのリンクを貼り付けて保存します。", playlistLink: "公開Spotifyプレイリストのリンク",
    add: "追加", shuffle: "再生時にシャッフルを有効化", shuffleHelp: "有効にするとSpotifyデバイスでシャッフルがオンになります。無効の場合、現在の設定は変わりません。",
    loading: "プレイリストを読み込み中…", empty: "保存済みプレイリストはありません。", play: "再生", remove: "削除", connectToPlay: "Spotifyに接続して再生",
    premium: "再生にはSpotify Premium、接続済みアカウント、アクティブなデバイスが必要です。", loadFailed: "プレイリストを読み込めませんでした。", addFailed: "プレイリストを追加できませんでした。", removeFailed: "プレイリストを削除できませんでした。", playFailed: "プレイリストを再生できませんでした。",
    started: "Spotifyでプレイリストを開始しました。", unconfirmed: "Spotifyはリクエストを受け付けましたが、プレイリストの切り替えは未確認です。", shuffleUnchanged: "シャッフル設定は変更されていません。", checkDevice: "アクティブなデバイスを確認してください。",
  },
  "zh-SG": {
    services: "已连接的服务", title: "集成", close: "关闭集成",
    discordHelp: "运行 Minecraft 时，在 Discord 动态中显示 Solkair 和游戏版本。请保持 Discord 桌面版开启。",
    discordUnconfigured: "启动器尚未配置 Discord Rich Presence。", discordConnecting: "正在连接 Discord 桌面版…", discordConnected: "已连接 · 正在分享动态。", discordUnavailable: "请打开 Discord 桌面版以分享动态。",
    spotifyControls: "Spotify 控制", spotifyHelp: "通过浏览器使用 Spotify 安全的 PKCE 流程连接。播放命令控制当前活动的 Spotify 设备。",
    connect: "连接 Spotify", disconnect: "断开 Spotify", connected: "已连接", disconnected: "未连接",
    connectedNotice: "Spotify 已连接。", disconnectedNotice: "Spotify 已断开。", connectFailed: "无法连接 Spotify。", disconnectFailed: "无法断开 Spotify。",
    vinyls: "播放列表唱片", playlistHelp: "粘贴公开的 Spotify 播放列表链接以保存。", playlistLink: "公开 Spotify 播放列表链接",
    add: "添加", shuffle: "播放时启用随机播放", shuffleHelp: "启用后将开启 Spotify 设备上的随机播放；否则保持当前设置。",
    loading: "正在加载播放列表…", empty: "尚未保存播放列表。", play: "播放", remove: "移除", connectToPlay: "连接 Spotify 后播放",
    premium: "播放需要 Spotify Premium、已连接的账户和活动设备。", loadFailed: "无法加载播放列表。", addFailed: "无法添加播放列表。", removeFailed: "无法移除播放列表。", playFailed: "无法播放播放列表。",
    started: "Spotify 已开始播放列表。", unconfirmed: "Spotify 已接受请求，但尚未确认切换播放列表。", shuffleUnchanged: "随机播放设置未更改。", checkDevice: "请检查活动设备。",
  },
  fr: {
    services: "Services connectés", title: "Intégrations", close: "Fermer les intégrations",
    discordHelp: "Affiche Solkair et votre version de Minecraft dans l'activité Discord pendant le jeu. Gardez Discord ouvert sur votre ordinateur.",
    discordUnconfigured: "Discord Rich Presence n'est pas configuré.", discordConnecting: "Connexion à Discord…", discordConnected: "Connecté · activité partagée.", discordUnavailable: "Ouvrez Discord pour partager votre activité.",
    spotifyControls: "Commandes Spotify", spotifyHelp: "Connectez-vous avec le flux sécurisé PKCE de Spotify dans le navigateur. Les commandes utilisent votre appareil Spotify actif.",
    connect: "Connecter Spotify", disconnect: "Déconnecter Spotify", connected: "Connecté", disconnected: "Non connecté",
    connectedNotice: "Spotify connecté.", disconnectedNotice: "Spotify déconnecté.", connectFailed: "Impossible de connecter Spotify.", disconnectFailed: "Impossible de déconnecter Spotify.",
    vinyls: "Vinyles de playlists", playlistHelp: "Collez un lien de playlist Spotify publique pour l'enregistrer.", playlistLink: "Lien de playlist Spotify publique",
    add: "Ajouter", shuffle: "Activer la lecture aléatoire", shuffleHelp: "Si activé, la lecture aléatoire est activée sur votre appareil Spotify. Sinon, son réglage actuel reste inchangé.",
    loading: "Chargement des playlists…", empty: "Aucune playlist enregistrée.", play: "Lire", remove: "Supprimer", connectToPlay: "Connectez Spotify pour lire",
    premium: "La lecture nécessite Spotify Premium, un compte connecté et un appareil actif.", loadFailed: "Impossible de charger les playlists.", addFailed: "Impossible d'ajouter la playlist.", removeFailed: "Impossible de supprimer la playlist.", playFailed: "Impossible de lire la playlist.",
    started: "Playlist lancée sur Spotify.", unconfirmed: "Spotify a accepté la demande mais n'a pas confirmé le changement de playlist.", shuffleUnchanged: "Le réglage aléatoire est resté inchangé.", checkDevice: "Vérifiez votre appareil actif.",
  },
  nl: {
    services: "Verbonden diensten", title: "Integraties", close: "Integraties sluiten",
    discordHelp: "Toont Solkair en je Minecraft-versie in Discord tijdens het spelen. Houd Discord op je computer open.",
    discordUnconfigured: "Discord Rich Presence is niet ingesteld.", discordConnecting: "Verbinden met Discord…", discordConnected: "Verbonden · activiteit wordt gedeeld.", discordUnavailable: "Open Discord om activiteit te delen.",
    spotifyControls: "Spotify-bediening", spotifyHelp: "Verbind via Spotify's veilige PKCE-browserproces. De bediening gebruikt je actieve Spotify-apparaat.",
    connect: "Spotify verbinden", disconnect: "Spotify ontkoppelen", connected: "Verbonden", disconnected: "Niet verbonden",
    connectedNotice: "Spotify verbonden.", disconnectedNotice: "Spotify ontkoppeld.", connectFailed: "Spotify verbinden is mislukt.", disconnectFailed: "Spotify ontkoppelen is mislukt.",
    vinyls: "Afspeellijstvinyls", playlistHelp: "Plak een openbare Spotify-afspeellijstlink om deze op te slaan.", playlistLink: "Openbare Spotify-afspeellijstlink",
    add: "Toevoegen", shuffle: "Shuffle inschakelen bij afspelen", shuffleHelp: "Hiermee schakel je shuffle op je Spotify-apparaat in. Anders blijft de huidige instelling behouden.",
    loading: "Afspeellijsten laden…", empty: "Nog geen afspeellijsten opgeslagen.", play: "Afspelen", remove: "Verwijderen", connectToPlay: "Verbind Spotify om af te spelen",
    premium: "Afspelen vereist Spotify Premium, een verbonden account en een actief apparaat.", loadFailed: "Afspeellijsten laden is mislukt.", addFailed: "Afspeellijst toevoegen is mislukt.", removeFailed: "Afspeellijst verwijderen is mislukt.", playFailed: "Afspeellijst afspelen is mislukt.",
    started: "Afspeellijst gestart op Spotify.", unconfirmed: "Spotify heeft het verzoek geaccepteerd, maar de wissel niet bevestigd.", shuffleUnchanged: "De shuffle-instelling is niet gewijzigd.", checkDevice: "Controleer je actieve apparaat.",
  },
};

export function getIntegrationMessages(locale: LauncherLocale): IntegrationMessages {
  return messages[locale];
}
