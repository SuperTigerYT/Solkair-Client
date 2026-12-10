import { useEffect, useState } from "react";
import { Play, RefreshCw, X } from "lucide-react";
import { formatError, getMessages } from "../i18n";
import { getBedrockMessages } from "./bedrockMessages";

interface BedrockPanelProps {
  onClose: () => void;
  locale: LauncherLocale;
}

export function BedrockPanel({ onClose, locale }: BedrockPanelProps): JSX.Element {
  const [installed, setInstalled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const text = getBedrockMessages(locale);
  const t = getMessages(locale);

  const check = async (): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      setInstalled(await window.solkair.isBedrockInstalled());
    } catch (error) {
      setInstalled(null);
      setMessage(formatError(text.checkFailed, error));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { void check(); }, []);

  const launch = async (): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      await window.solkair.launchBedrock();
      setMessage(text.requested);
    } catch (error) {
      setMessage(formatError(text.launchFailed, error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="bedrock-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-[var(--surface-dialog)] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">Minecraft for Windows</p>
            <h2 id="bedrock-title" className="mt-1 text-lg font-semibold text-white">Bedrock Edition</h2>
          </div>
          <button type="button" aria-label={t.close} onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-slate-300">
          {text.description}
        </p>
        <p className="mt-3 text-xs text-slate-400">
          {installed === null ? (busy ? text.checking : text.unavailable)
            : installed ? text.installed : text.missing}
        </p>
        {message && <p role="status" className="mt-3 text-xs text-amber-300">{message}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" disabled={busy || !installed} onClick={() => void launch()} className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-50">
            <Play className="h-3.5 w-3.5 fill-current" /> {text.launch}
          </button>
          <button type="button" disabled={busy} onClick={() => void check()} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5 disabled:opacity-50">
            <RefreshCw className="h-3.5 w-3.5" /> {text.retry}
          </button>
        </div>
      </section>
    </div>
  );
}
