import { useEffect, useState, type FormEvent } from "react";
import { Play, Plus, Shuffle, Trash2 } from "lucide-react";
import { formatError } from "../i18n";
import { getIntegrationMessages } from "./integrationMessages";

interface SpotifyPlaylistsProps {
  locale: LauncherLocale;
  connected: boolean;
  busy: boolean;
  onPlay: (id: string, shuffle: boolean) => Promise<"confirmed" | "unconfirmed">;
}

export function SpotifyPlaylists({ locale, connected, busy, onPlay }: SpotifyPlaylistsProps): JSX.Element {
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[]>([]);
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [shuffle, setShuffle] = useState(false);
  const t = getIntegrationMessages(locale);

  useEffect(() => {
    let active = true;
    window.solkair.listSpotifyPlaylists()
      .then((items) => { if (active) setPlaylists(items); })
      .catch((error: unknown) => {
        if (active) setMessage(formatError(t.loadFailed, error));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [t]);

  const add = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setNotice(null);
    try {
      setPlaylists(await window.solkair.addSpotifyPlaylist(link));
      setLink("");
    } catch (error) {
      setMessage(formatError(t.addFailed, error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string): Promise<void> => {
    setSaving(true);
    setMessage(null);
    setNotice(null);
    try {
      setPlaylists(await window.solkair.removeSpotifyPlaylist(id));
    } catch (error) {
      setMessage(formatError(t.removeFailed, error));
    } finally {
      setSaving(false);
    }
  };

  const play = async (id: string): Promise<void> => {
    setMessage(null);
    setNotice(null);
    try {
      const confirmation = await onPlay(id, shuffle);
      setNotice(confirmation === "confirmed"
        ? t.started
        : [t.unconfirmed, shuffle ? t.shuffleUnchanged : "", t.checkDevice].filter(Boolean).join(" "));
    } catch (error) {
      setMessage(formatError(t.playFailed, error));
    }
  };

  return (
    <div className="space-y-3 border-t border-white/10 pt-4">
      <div>
        <h3 className="text-xs font-semibold text-slate-100">{t.vinyls}</h3>
        <p className="mt-1 text-[10px] text-slate-400">
          {t.playlistHelp}
        </p>
      </div>
      <form onSubmit={(event) => void add(event)} className="flex gap-2">
        <input
          aria-label={t.playlistLink}
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder="https://open.spotify.com/playlist/..."
          maxLength={2048}
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[var(--surface-input)] px-3 py-2 text-xs text-white outline-none focus:border-emerald-400/50"
        />
        <button
          type="submit"
          disabled={loading || saving || !link.trim()}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" /> {t.add}
        </button>
      </form>
      {message && <p role="alert" className="text-xs text-amber-300">{message}</p>}
      {notice && <p role="status" className="text-xs text-slate-300">{notice}</p>}
      <button
        type="button"
        aria-pressed={shuffle}
        disabled={busy || saving}
        onClick={() => setShuffle((current) => !current)}
        className={`spotify-shuffle inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs transition disabled:opacity-50 ${shuffle ? "spotify-shuffle-active" : ""}`}
      >
        <Shuffle className="h-3.5 w-3.5" /> {t.shuffle}
      </button>
      <p className="text-[10px] text-slate-400">
        {t.shuffleHelp}
      </p>
      {loading ? (
        <p className="text-[10px] text-slate-500">{t.loading}</p>
      ) : playlists.length === 0 ? (
        <p className="text-[10px] text-slate-500">{t.empty}</p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {playlists.map((playlist) => (
            <div key={playlist.id} className="spotify-tile relative min-w-0 rounded-2xl">
              <button
                type="button"
                disabled={!connected || busy || saving}
                onClick={() => void play(playlist.id)}
                aria-label={`${t.play} ${playlist.name}`}
                title={connected ? `${t.play} ${playlist.name}` : t.connectToPlay}
                className="flex min-h-[140px] w-full flex-col items-center justify-center gap-2 rounded-2xl px-3 py-3 text-center transition hover:bg-white/[0.07] disabled:opacity-60"
              >
                <span className="playlist-vinyl" aria-hidden="true"><Play className="h-4 w-4 fill-current" /></span>
                <span className="w-full truncate text-[10px] font-medium text-slate-200">{playlist.name}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void remove(playlist.id)}
                aria-label={`${t.remove} ${playlist.name}`}
                className="absolute right-2 top-2 rounded-md p-1 text-slate-500 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="text-[10px] text-slate-500">
        {t.premium}
      </p>
    </div>
  );
}
