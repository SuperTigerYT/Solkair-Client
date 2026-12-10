type AppStatusMessages = {
  requestSent: (name: string) => string; playerIdCopied: string; requestAccepted: string;
  requestDeclined: string; friendRemoved: string; selectVersion: string;
  notSharing: (name: string) => string; serverChanged: (name: string) => string;
  noLongerSharing: string; preparing: string; logReady: string; started: (version: string) => string;
  startedFor: (version: string, target: string) => string; startedToJoin: (version: string, target: string) => string;
  installed: (name: string) => string; imported: (name: string) => string;
};

const messages: Record<LauncherLocale, AppStatusMessages> = {
  en: {
    requestSent: name => `Friend request sent to ${name}.`, playerIdCopied: "Copied your player ID.",
    requestAccepted: "Friend request accepted.", requestDeclined: "Friend request declined.", friendRemoved: "Friend removed.",
    selectVersion: "Choose a Minecraft version first.", notSharing: name => `${name} is not advertising a joinable server.`,
    serverChanged: name => `${name}'s advertised server has changed. Choose it again.`, noLongerSharing: "That friend is no longer advertising a server.",
    preparing: "Preparing Minecraft", logReady: "Launcher ready. Game output will appear here.", started: version => `Minecraft ${version} started.`,
    startedFor: (version, target) => `Started Minecraft ${version} for ${target}.`, startedToJoin: (version, target) => `Started Minecraft ${version} to join ${target}.`,
    installed: name => `Installed ${name}.`, imported: name => `Imported ${name} to the local library.`,
  },
  es: {
    requestSent: name => `Solicitud de amistad enviada a ${name}.`, playerIdCopied: "ID de jugador copiado.",
    requestAccepted: "Solicitud de amistad aceptada.", requestDeclined: "Solicitud de amistad rechazada.", friendRemoved: "Amigo eliminado.",
    selectVersion: "Elige primero una versión de Minecraft.", notSharing: name => `${name} no comparte un servidor al que puedas unirte.`,
    serverChanged: name => `El servidor compartido por ${name} ha cambiado. Elígelo de nuevo.`, noLongerSharing: "Este amigo ya no comparte un servidor.",
    preparing: "Preparando Minecraft", logReady: "Launcher listo. La salida del juego aparecerá aquí.", started: version => `Minecraft ${version} iniciado.`,
    startedFor: (version, target) => `Minecraft ${version} iniciado para ${target}.`, startedToJoin: (version, target) => `Minecraft ${version} iniciado para unirse a ${target}.`,
    installed: name => `${name} instalado.`, imported: name => `${name} importado a la biblioteca local.`,
  },
  ja: {
    requestSent: name => `${name}にフレンド申請を送信しました。`, playerIdCopied: "プレイヤーIDをコピーしました。",
    requestAccepted: "フレンド申請を承認しました。", requestDeclined: "フレンド申請を拒否しました。", friendRemoved: "フレンドを削除しました。",
    selectVersion: "先にMinecraftバージョンを選択してください。", notSharing: name => `${name}は参加可能なサーバーを共有していません。`,
    serverChanged: name => `${name}が共有するサーバーが変更されました。もう一度選択してください。`, noLongerSharing: "このフレンドはサーバーの共有を終了しました。",
    preparing: "Minecraftを準備中", logReady: "ランチャーの準備ができました。ゲームの出力がここに表示されます。", started: version => `Minecraft ${version}を起動しました。`,
    startedFor: (version, target) => `${target}用にMinecraft ${version}を起動しました。`, startedToJoin: (version, target) => `${target}に参加するためMinecraft ${version}を起動しました。`,
    installed: name => `${name}をインストールしました。`, imported: name => `${name}をローカルライブラリにインポートしました。`,
  },
  "zh-SG": {
    requestSent: name => `已向 ${name} 发送好友请求。`, playerIdCopied: "已复制玩家 ID。",
    requestAccepted: "已接受好友请求。", requestDeclined: "已拒绝好友请求。", friendRemoved: "已移除好友。",
    selectVersion: "请先选择 Minecraft 版本。", notSharing: name => `${name} 未分享可加入的服务器。`,
    serverChanged: name => `${name} 分享的服务器已更改。请重新选择。`, noLongerSharing: "该好友已停止分享服务器。",
    preparing: "正在准备 Minecraft", logReady: "启动器已就绪。游戏输出将显示在这里。", started: version => `Minecraft ${version} 已启动。`,
    startedFor: (version, target) => `已为 ${target} 启动 Minecraft ${version}。`, startedToJoin: (version, target) => `已启动 Minecraft ${version} 以加入 ${target}。`,
    installed: name => `已安装 ${name}。`, imported: name => `已将 ${name} 导入本地资源库。`,
  },
  fr: {
    requestSent: name => `Demande d'ami envoyée à ${name}.`, playerIdCopied: "ID du joueur copié.",
    requestAccepted: "Demande d'ami acceptée.", requestDeclined: "Demande d'ami refusée.", friendRemoved: "Ami retiré.",
    selectVersion: "Choisissez d'abord une version Minecraft.", notSharing: name => `${name} ne partage pas de serveur accessible.`,
    serverChanged: name => `Le serveur partagé par ${name} a changé. Sélectionnez-le à nouveau.`, noLongerSharing: "Cet ami ne partage plus de serveur.",
    preparing: "Préparation de Minecraft", logReady: "Lanceur prêt. La sortie du jeu apparaîtra ici.", started: version => `Minecraft ${version} démarré.`,
    startedFor: (version, target) => `Minecraft ${version} démarré pour ${target}.`, startedToJoin: (version, target) => `Minecraft ${version} démarré pour rejoindre ${target}.`,
    installed: name => `${name} installé.`, imported: name => `${name} importé dans la bibliothèque locale.`,
  },
  nl: {
    requestSent: name => `Vriendschapsverzoek naar ${name} verzonden.`, playerIdCopied: "Speler-ID gekopieerd.",
    requestAccepted: "Vriendschapsverzoek geaccepteerd.", requestDeclined: "Vriendschapsverzoek afgewezen.", friendRemoved: "Vriend verwijderd.",
    selectVersion: "Kies eerst een Minecraft-versie.", notSharing: name => `${name} deelt geen server waaraan je kunt deelnemen.`,
    serverChanged: name => `De gedeelde server van ${name} is gewijzigd. Kies deze opnieuw.`, noLongerSharing: "Deze vriend deelt geen server meer.",
    preparing: "Minecraft voorbereiden", logReady: "Launcher gereed. Speluitvoer verschijnt hier.", started: version => `Minecraft ${version} gestart.`,
    startedFor: (version, target) => `Minecraft ${version} gestart voor ${target}.`, startedToJoin: (version, target) => `Minecraft ${version} gestart om deel te nemen aan ${target}.`,
    installed: name => `${name} geïnstalleerd.`, imported: name => `${name} geïmporteerd in de lokale bibliotheek.`,
  },
};

export function getAppStatusMessages(locale: LauncherLocale): AppStatusMessages {
  return messages[locale];
}
