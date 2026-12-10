import { useState } from "react";
import { Disc3, Music2, X } from "lucide-react";
import { SpotifyPlaylists } from "./SpotifyPlaylists";
import { formatError, getMessages } from "../i18n";
import { getIntegrationMessages } from "./integrationMessages";

interface IntegrationsPanelProps {
  locale: LauncherLocale;
  snapshot: IntegrationsSnapshot;
  busy: boolean;
  onClose: () => void;
  onConnectSpotify: () => Promise<void>;
  onDisconnectSpotify: () => Promise<void>;
  onPlayPlaylist: (id: string, shuffle: boolean) => Promise<"confirmed" | "unconfirmed">;
}

export function IntegrationsPanel(props: IntegrationsPanelProps): JSX.Element {
  const [message, setMessage] = useState<string | null>(null);
  const t = getIntegrationMessages(props.locale);

  const connectSpotify = async (): Promise<void> => {
    setMessage(null);
    try {
      await props.onConnectSpotify();
      setMessage(t.connectedNotice);
    } catch (error) {
      setMessage(formatError(t.connectFailed, error));
    }
  };

  const disconnectSpotify = async (): Promise<void> => {
    setMessage(null);
    try {
      await props.onDisconnectSpotify();
      setMessage(t.disconnectedNotice);
    } catch (error) {
      setMessage(formatError(t.disconnectFailed, error));
    }
  };

  const discordStatus = {
    not_configured: t.discordUnconfigured,
    connecting: t.discordConnecting,
    connected: t.discordConnected,
    unavailable: props.snapshot.discord.error ?? t.discordUnavailable,
  }[props.snapshot.discord.status];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="integrations-title">
      <section className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[var(--surface-dialog)] shadow-2xl">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald-400">{t.services}</p>
            <h2 id="integrations-title" className="mt-1 text-base font-semibold text-white">{t.title}</h2>
          </div>
          <button type="button" onClick={props.onClose} aria-label={t.close} className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 space-y-5 overflow-y-auto p-5">
          <section className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Disc3 className="h-4 w-4 text-indigo-300" />
              Discord Rich Presence
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {t.discordHelp}
            </p>
            <p className="mt-2 text-[10px] text-slate-500">{discordStatus}</p>
          </section>

          <section className="spotify-glass rounded-2xl p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Music2 className="h-4 w-4 text-emerald-300" />
              {t.spotifyControls}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {t.spotifyHelp}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={props.busy || !props.snapshot.spotify.configured}
                onClick={() => void (props.snapshot.spotify.connected ? disconnectSpotify() : connectSpotify())}
                className="rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {props.snapshot.spotify.connected ? t.disconnect : t.connect}
              </button>
              <span className="text-[10px] text-slate-400">
                {props.snapshot.spotify.connected ? t.connected : t.disconnected}
              </span>
            </div>
            {props.snapshot.spotify.error && (
              <p role="status" className="mt-2 text-[10px] text-amber-300">{props.snapshot.spotify.error}</p>
            )}
            <div className="mt-4">
              <SpotifyPlaylists
                locale={props.locale}
                connected={props.snapshot.spotify.connected}
                busy={props.busy}
                onPlay={props.onPlayPlaylist}
              />
            </div>
          </section>

          {message && <p role="status" className="text-xs text-emerald-300">{message}</p>}

          <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
            <button type="button" onClick={props.onClose} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/5">
              {getMessages(props.locale).close}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
