import { useEffect, useState } from "react";
import { formatError } from "../i18n";

type Messages = { title: string; unconfigured: string; idle: string; checking: string; current: string; available: string; downloading: string; ready: string; error: string; check: string; download: string; restart: string };
const messages: Record<LauncherLocale, Messages> = {
  en: { title: "Launcher updates", unconfigured: "Updates are not configured for this installation.", idle: "Check for launcher updates.", checking: "Checking for updates…", current: "The launcher is up to date.", available: "An update is available.", downloading: "Downloading update…", ready: "Update downloaded. Restart to install.", error: "Update failed.", check: "Check for updates", download: "Download update", restart: "Restart and install" },
  es: { title: "Actualizaciones del launcher", unconfigured: "Las actualizaciones no están configuradas para esta instalación.", idle: "Busca actualizaciones del launcher.", checking: "Buscando actualizaciones…", current: "El launcher está actualizado.", available: "Hay una actualización disponible.", downloading: "Descargando actualización…", ready: "Actualización descargada. Reinicia para instalarla.", error: "La actualización falló.", check: "Buscar actualizaciones", download: "Descargar actualización", restart: "Reiniciar e instalar" },
  ja: { title: "ランチャーの更新", unconfigured: "このインストールでは更新が設定されていません。", idle: "ランチャーの更新を確認します。", checking: "更新を確認中…", current: "ランチャーは最新です。", available: "更新があります。", downloading: "更新をダウンロード中…", ready: "ダウンロード完了。再起動してインストールします。", error: "更新に失敗しました。", check: "更新を確認", download: "更新をダウンロード", restart: "再起動してインストール" },
  "zh-SG": { title: "启动器更新", unconfigured: "此安装未配置更新。", idle: "检查启动器更新。", checking: "正在检查更新…", current: "启动器已是最新版本。", available: "有可用更新。", downloading: "正在下载更新…", ready: "更新已下载。重启后安装。", error: "更新失败。", check: "检查更新", download: "下载更新", restart: "重启并安装" },
  fr: { title: "Mises à jour du lanceur", unconfigured: "Les mises à jour ne sont pas configurées pour cette installation.", idle: "Recherchez des mises à jour du lanceur.", checking: "Recherche de mises à jour…", current: "Le lanceur est à jour.", available: "Une mise à jour est disponible.", downloading: "Téléchargement de la mise à jour…", ready: "Mise à jour téléchargée. Redémarrez pour l'installer.", error: "La mise à jour a échoué.", check: "Rechercher des mises à jour", download: "Télécharger", restart: "Redémarrer et installer" },
  nl: { title: "Launcherupdates", unconfigured: "Updates zijn niet ingesteld voor deze installatie.", idle: "Controleer op launcherupdates.", checking: "Updates controleren…", current: "De launcher is bijgewerkt.", available: "Er is een update beschikbaar.", downloading: "Update downloaden…", ready: "Update gedownload. Herstart om te installeren.", error: "Update mislukt.", check: "Controleren op updates", download: "Update downloaden", restart: "Herstarten en installeren" },
};

export function UpdateControls({ locale, compact = false }: { locale: LauncherLocale; compact?: boolean }): JSX.Element | null {
  const [snapshot, setSnapshot] = useState<UpdateSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const t = messages[locale];
  useEffect(() => {
    let active = true;
    let receivedEvent = false;
    const unsubscribe = window.solkair.onUpdateState((value) => {
      receivedEvent = true;
      if (active) setSnapshot(value);
    });
    void window.solkair.getUpdateState().then((value) => { if (active && !receivedEvent) setSnapshot(value); })
      .catch((cause: unknown) => { if (active) setError(formatError(t.error, cause)); });
    return () => { active = false; unsubscribe(); };
  }, [t]);
  if (compact && !error && !snapshot?.error && (!snapshot || !["available", "downloading", "ready", "error"].includes(snapshot.status))) return null;
  const action = (operation: () => Promise<void>): void => {
    setError(null);
    void operation().catch((cause: unknown) => setError(formatError(t.error, cause)));
  };
  return <section className="rounded-xl border border-emerald-400/20 bg-[var(--surface-dialog)] p-3 text-xs">
    <h3 className="font-semibold text-white">{t.title}</h3>
    <p role="status" className="mt-1 text-slate-300">{snapshot ? t[snapshot.status] : t.checking} {snapshot?.version ? `(${snapshot.version})` : ""}</p>
    {(error || snapshot?.error) && <p role="alert" className="mt-1 break-words text-amber-300">{error || snapshot?.error}</p>}
    <div className="mt-2 flex gap-2">
      {!compact && snapshot && !["unconfigured", "checking", "downloading", "ready"].includes(snapshot.status) &&
        <button type="button" className="rounded-lg border border-white/15 px-3 py-2" onClick={() => action(window.solkair.checkUpdates)}>{t.check}</button>}
      {snapshot?.status === "available" && <button type="button" className="rounded-lg bg-emerald-400 px-3 py-2 text-slate-950" onClick={() => action(window.solkair.downloadUpdate)}>{t.download}</button>}
      {snapshot?.status === "ready" && <button type="button" className="rounded-lg bg-emerald-400 px-3 py-2 text-slate-950" onClick={() => action(window.solkair.installUpdate)}>{t.restart}</button>}
    </div>
  </section>;
}
