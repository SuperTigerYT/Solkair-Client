type ServerMessages = {
  network: string; help: string; example: string; noSelection: string; checking: string;
  online: string; offline: string; noResponse: string; refresh: string;
  checkFailed: string; addFailed: string; updateFailed: string;
};

const messages: Record<LauncherLocale, ServerMessages> = {
  en: { network: "Solkair network", help: "Select a server to join with Play Now, or save your own.", example: "My server", noSelection: "No server selected for quick play.", checking: "Checking status…", online: "Online", offline: "Offline", noResponse: "No response", refresh: "Refresh status", checkFailed: "Could not check server status.", addFailed: "Could not add server.", updateFailed: "Could not update server." },
  es: { network: "Red Solkair", help: "Selecciona un servidor para jugar o guarda uno propio.", example: "Mi servidor", noSelection: "No hay un servidor seleccionado para jugar.", checking: "Comprobando estado…", online: "En línea", offline: "Desconectado", noResponse: "Sin respuesta", refresh: "Actualizar estado", checkFailed: "No se pudo comprobar el estado del servidor.", addFailed: "No se pudo añadir el servidor.", updateFailed: "No se pudo actualizar el servidor." },
  ja: { network: "Solkairネットワーク", help: "プレイするサーバーを選択するか、自分のサーバーを保存します。", example: "マイサーバー", noSelection: "クイックプレイ用のサーバーが選択されていません。", checking: "状態を確認中…", online: "オンライン", offline: "オフライン", noResponse: "応答なし", refresh: "状態を更新", checkFailed: "サーバーの状態を確認できませんでした。", addFailed: "サーバーを追加できませんでした。", updateFailed: "サーバーを更新できませんでした。" },
  "zh-SG": { network: "Solkair 网络", help: "选择要加入的服务器，或保存自己的服务器。", example: "我的服务器", noSelection: "尚未选择快速游玩的服务器。", checking: "正在检查状态…", online: "在线", offline: "离线", noResponse: "无响应", refresh: "刷新状态", checkFailed: "无法检查服务器状态。", addFailed: "无法添加服务器。", updateFailed: "无法更新服务器。" },
  fr: { network: "Réseau Solkair", help: "Choisissez un serveur pour jouer ou enregistrez le vôtre.", example: "Mon serveur", noSelection: "Aucun serveur sélectionné pour le jeu rapide.", checking: "Vérification de l'état…", online: "En ligne", offline: "Hors ligne", noResponse: "Aucune réponse", refresh: "Actualiser l'état", checkFailed: "Impossible de vérifier l'état du serveur.", addFailed: "Impossible d'ajouter le serveur.", updateFailed: "Impossible de modifier le serveur." },
  nl: { network: "Solkair-netwerk", help: "Kies een server om te spelen of sla je eigen server op.", example: "Mijn server", noSelection: "Geen server geselecteerd voor snel spelen.", checking: "Status controleren…", online: "Online", offline: "Offline", noResponse: "Geen reactie", refresh: "Status vernieuwen", checkFailed: "Serverstatus controleren mislukt.", addFailed: "Server toevoegen mislukt.", updateFailed: "Server bijwerken mislukt." },
};

export function getServerMessages(locale: LauncherLocale): ServerMessages {
  return messages[locale];
}
