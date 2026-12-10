import { useEffect, useState } from "react";
import {
  Coffee,
  FileClock,
  FolderOpen,
  Languages,
  Palette,
  Settings2,
  X,
} from "lucide-react";
import { formatError, getMessages } from "../i18n";
import { UpdateControls } from "./UpdateControls";
import { getSettingsMessages } from "./settingsMessages";
import { getThemeName, type ThemeName } from "./themeMessages";

type SettingsTab = "general" | "language" | "theme" | "storage" | "java" | "logs";

interface SettingsPanelProps {
  settings: LauncherSettings;
  onClose: () => void;
  onUpdate: (patch: Partial<LauncherSettings>) => Promise<LauncherSettings>;
  onChooseDirectory: (kind: "minecraft" | "logs") => Promise<string | null>;
  onChooseJava: () => Promise<string | null>;
  onDetectJava: (javaPath: string) => Promise<{ major: number; output: string }>;
  onDownloadJava: (major: 8 | 17 | 21 | 25) => Promise<{ major: number; javaPath: string }>;
  onOpenLogs: () => Promise<void>;
}

const TABS: Array<{ id: SettingsTab; icon: typeof Settings2 }> = [
  { id: "general", icon: Settings2 },
  { id: "language", icon: Languages },
  { id: "theme", icon: Palette },
  { id: "storage", icon: FolderOpen },
  { id: "java", icon: Coffee },
  { id: "logs", icon: FileClock },
];

const LOCALE_OPTIONS: Array<{ id: LauncherLocale; label: string }> = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
  { id: "ja", label: "日本語" },
  { id: "zh-SG", label: "中文（新加坡）" },
  { id: "fr", label: "Français" },
  { id: "nl", label: "Nederlands" },
];

const THEMES: Array<{ label: ThemeName; theme: LauncherTheme; accentColor: string }> = [
  { theme: "emerald", label: "Emerald", accentColor: "#10b981" },
  { theme: "red", label: "Crimson", accentColor: "#ef4444" },
  { theme: "purple", label: "Amethyst", accentColor: "#a855f7" },
  { theme: "custom", label: "Ocean", accentColor: "#38bdf8" },
  { theme: "custom", label: "Sunset", accentColor: "#fb923c" },
  { theme: "custom", label: "Rose", accentColor: "#f472b6" },
  { theme: "custom", label: "Gold", accentColor: "#fbbf24" },
  { theme: "custom", label: "Arctic", accentColor: "#2dd4bf" },
  { theme: "custom", label: "Indigo", accentColor: "#818cf8" },
];

const FONT_OPTIONS: LauncherFont[] = ["system", "rounded", "serif", "monospace"];

export function SettingsPanel(props: SettingsPanelProps): JSX.Element {
  const [tab, setTab] = useState<SettingsTab>("general");
  const [draft, setDraft] = useState(props.settings);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [javaOutput, setJavaOutput] = useState("");
  const t = getMessages(draft.locale);
  const labels = getSettingsMessages(draft.locale);

  useEffect(() => setDraft(props.settings), [props.settings]);

  const save = async (): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      setDraft(await props.onUpdate(draft));
      setMessage(t.saved);
    } catch (error) {
      setMessage(formatError(labels.saveFailed, error));
    } finally {
      setBusy(false);
    }
  };

  const chooseDirectory = async (kind: "minecraft" | "logs"): Promise<void> => {
    try {
      const selectedPath = await props.onChooseDirectory(kind);
      if (selectedPath) {
        setDraft((current) => ({
          ...current,
          [kind === "minecraft" ? "minecraftDirectory" : "logsDirectory"]: selectedPath,
        }));
      }
    } catch (error) {
      setMessage(formatError(labels.folderFailed, error));
    }
  };

  const chooseJava = async (): Promise<void> => {
    try {
      const javaPath = await props.onChooseJava();
      if (javaPath) setDraft((current) => ({ ...current, javaPath }));
    } catch (error) {
      setMessage(formatError(labels.javaChooseFailed, error));
    }
  };

  const detectJava = async (): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      const detected = await props.onDetectJava(draft.javaPath);
      setDraft((current) => ({ ...current, javaMajor: detected.major }));
      setJavaOutput(detected.output);
      setMessage(`${labels.javaDetected} ${detected.major}`);
    } catch (error) {
      setMessage(formatError(labels.javaDetectFailed, error));
    } finally {
      setBusy(false);
    }
  };

  const downloadJava = async (major: 8 | 17 | 21 | 25): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      const installed = await props.onDownloadJava(major);
      setDraft((current) => ({
        ...current,
        javaPath: installed.javaPath,
        javaMajor: installed.major,
      }));
      setMessage(`${labels.javaInstalled} ${installed.major}`);
    } catch (error) {
      setMessage(formatError(labels.javaDownloadFailed, error));
    } finally {
      setBusy(false);
    }
  };

  const setTheme = (theme: LauncherTheme, accentColor: string): void => {
    setDraft((current) => ({ ...current, theme, accentColor }));
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="launcher-settings-title"
        className="flex h-[min(760px,92vh)] w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-[var(--surface-dialog)] shadow-2xl"
      >
        <nav className="flex w-52 shrink-0 flex-col gap-1 border-r border-white/10 bg-black/20 p-3">
          <div className="flex items-center justify-between px-2 py-3">
            <span className="text-sm font-semibold text-white">{t.settings}</span>
            <button type="button" aria-label={t.close} onClick={props.onClose} className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
          {TABS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs transition ${
                tab === id ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t[id]}
            </button>
          ))}
        </nav>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="border-b border-white/10 px-6 py-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">
              Solkair Launcher
            </p>
            <h2 id="launcher-settings-title" className="mt-1 text-lg font-semibold text-white">
              {t.settingsTitle} · {t[tab]}
            </h2>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            {tab === "general" && (
              <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <h3 className="text-sm font-semibold text-white">{t.general}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {labels.description}
                </p>
                <UpdateControls locale={draft.locale} />
              </div>
            )}

            {tab === "language" && (
              <div>
                <label className="mb-3 block text-xs font-medium text-slate-300">{t.languageLabel}</label>
                <div className="grid grid-cols-2 gap-2">
                  {LOCALE_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={draft.locale === option.id}
                      onClick={() => setDraft((current) => ({ ...current, locale: option.id }))}
                      className={`rounded-xl border p-3 text-left text-sm transition ${
                        draft.locale === option.id
                          ? "border-emerald-400/50 bg-emerald-500/10 text-white"
                          : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-slate-500">
                  {labels.languageHint}
                </p>
              </div>
            )}

            {tab === "theme" && (
              <div className="space-y-5">
                <div>
                  <label className="mb-3 block text-xs font-medium text-slate-300">{t.themeLabel}</label>
                  <div className="grid grid-cols-3 gap-3">
                    {THEMES.map((option) => (
                      <button
                        key={option.label}
                        type="button"
                        aria-pressed={draft.theme === option.theme && draft.accentColor.toLowerCase() === option.accentColor}
                        onClick={() => setTheme(option.theme, option.accentColor)}
                        className={`rounded-xl border p-3 text-left text-xs transition ${
                          draft.theme === option.theme && draft.accentColor.toLowerCase() === option.accentColor
                            ? "border-white/40 bg-white/10" : "border-white/10 bg-white/[0.03]"
                        }`}
                      >
                        <span className="mb-2 block h-8 rounded-lg" style={{ background: `linear-gradient(135deg, ${option.accentColor}55, #090b10)` }}>
                          <span className="ml-2 mt-2 inline-block h-3 w-3 rounded-full" style={{ backgroundColor: option.accentColor }} />
                        </span>
                        {getThemeName(draft.locale, option.label)}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-300">
                  <span>{t.accentColor}</span>
                  <input
                    type="color"
                    value={draft.accentColor}
                    onChange={(event) => setTheme("custom", event.target.value)}
                    className="h-8 w-12 cursor-pointer rounded border-0 bg-transparent"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-300">
                  <span>{t.fontLabel}</span>
                  <select
                    value={draft.fontFamily}
                    onChange={(event) => {
                      const font = FONT_OPTIONS.find((option) => option === event.target.value);
                      if (font) setDraft((current) => ({ ...current, fontFamily: font }));
                    }}
                    className="rounded-lg border border-white/10 bg-[var(--surface-dialog)] px-3 py-2 text-xs text-white outline-none focus:border-emerald-400/50"
                  >
                    {FONT_OPTIONS.map((font) => (
                      <option key={font} value={font}>{labels[font]}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {tab === "storage" && (
              <div className="space-y-4">
                <PathSetting
                  label={t.minecraftFolder}
                  pathValue={draft.minecraftDirectory}
                  browseLabel={t.browse}
                  onBrowse={() => void chooseDirectory("minecraft")}
                />
              </div>
            )}

            {tab === "java" && (
              <div className="space-y-4">
                <PathSetting
                  label={t.currentJava}
                  pathValue={draft.javaPath}
                  browseLabel={t.browse}
                  onBrowse={() => void chooseJava()}
                />
                <p className="text-xs text-slate-400">
                  {draft.javaMajor ? `${labels.javaSelected} ${draft.javaMajor}` : labels.javaNotDetected}
                </p>
                <button type="button" disabled={busy} onClick={() => void detectJava()} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:bg-white/5 disabled:opacity-50">
                  {busy ? labels.working : t.detectJava}
                </button>
                {javaOutput && <pre className="max-h-24 overflow-auto rounded-lg bg-black/30 p-2 text-[10px] text-slate-400">{javaOutput}</pre>}
                <div className="border-t border-white/10 pt-4">
                  <p className="mb-2 text-xs font-medium text-slate-300">{t.downloadJava} (Temurin JRE)</p>
                  <div className="flex flex-wrap gap-2">
                    {([8, 17, 21, 25] as const).map((major) => (
                      <button key={major} type="button" disabled={busy} onClick={() => void downloadJava(major)} className="rounded-lg bg-white/10 px-3 py-2 text-xs text-white hover:bg-white/15 disabled:opacity-50">
                        Java {major}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] text-slate-500">{labels.checksumHint}</p>
                </div>
              </div>
            )}

            {tab === "logs" && (
              <div className="space-y-4">
                <PathSetting
                  label={t.logsFolder}
                  pathValue={draft.logsDirectory}
                  browseLabel={t.browse}
                  onBrowse={() => void chooseDirectory("logs")}
                />
                <button type="button" onClick={() => void props.onOpenLogs()} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:bg-white/5">
                  {t.open} {t.logsFolder}
                </button>
                <p className="text-[11px] text-slate-500">{labels.logsHint}</p>
              </div>
            )}
          </div>

          <footer className="flex items-center justify-between gap-3 border-t border-white/10 px-6 py-4">
            <p role="status" className="min-w-0 truncate text-xs text-slate-400">{message ?? ""}</p>
            <div className="flex shrink-0 gap-2">
              <button type="button" onClick={props.onClose} className="rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-white/5">{t.close}</button>
              <button type="button" disabled={busy} onClick={() => void save()} className="rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-50">{busy ? "…" : t.save}</button>
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
}

function PathSetting(props: {
  label: string;
  pathValue: string;
  browseLabel: string;
  onBrowse: () => void;
}): JSX.Element {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-slate-300">{props.label}</label>
      <div className="flex gap-2">
        <input readOnly value={props.pathValue} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs text-slate-300 outline-none" />
        <button type="button" onClick={props.onBrowse} className="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:bg-white/5">{props.browseLabel}</button>
      </div>
    </div>
  );
}
