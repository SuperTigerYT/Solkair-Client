import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Download, Image as ImageIcon, Package, Search, X } from "lucide-react";
import { formatError, getMessages } from "../i18n";
import { ModrinthAttribution } from "./ModrinthAttribution";
import { getContentMessages } from "./contentMessages";
import { getModrinthMessages } from "./modrinthMessages";
import { getContentProgressLabel } from "./progressMessages";

type ContentPanelTab = "mods" | "modpack" | "resourcepack";

interface ContentPanelProps {
  activeTab: ContentPanelTab;
  locale: LauncherLocale;
  gameVersion: string;
  modLoader: string;
  content: ContentLibraryListing;
  loading: boolean;
  busy: boolean;
  progress: { stage: string; percent: number } | null;
  message: string | null;
  onClose: () => void;
  onSelectTab: (tab: ContentPanelTab) => void;
  onImportModpack: () => Promise<void>;
  onImportResourcePack: () => Promise<void>;
  getDroppedFilePaths: (files: File[]) => string[];
  onDropFiles: (type: "mod" | "resourcepack", paths: string[]) => Promise<void>;
  onSearch: (query: string, type: ModrinthContentType) => Promise<ModrinthProject[]>;
  onInstall: (projectId: string, type: ModrinthContentType) => Promise<void>;
}

export function ContentPanel(props: ContentPanelProps): JSX.Element {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ModrinthProject[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const t = getMessages(props.locale);
  const text = getContentMessages(props.locale);
  const modrinth = getModrinthMessages(props.locale);
  const type: ModrinthContentType = props.activeTab === "resourcepack" ? "resourcepack" : "mod";

  useEffect(() => {
    setQuery("");
    setResults([]);
    setSearchMessage(null);
  }, [props.activeTab]);

  const runSearch = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSearching(true);
    setSearchMessage(null);
    try {
      const nextResults = await props.onSearch(query, type);
      setResults(nextResults);
      if (nextResults.length === 0) setSearchMessage(t.noResults);
    } catch (error) {
      setSearchMessage(formatError(text.searchFailed, error));
    } finally {
      setSearching(false);
    }
  };

  const handleDrop = async (files: FileList): Promise<void> => {
    setDragging(false);
    const paths = props.getDroppedFilePaths(Array.from(files)).filter(Boolean);
    if (paths.length === 0) {
      setSearchMessage(text.dropFailed);
      return;
    }
    await props.onDropFiles(props.activeTab === "resourcepack" ? "resourcepack" : "mod", paths);
  };

  return (
    <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-[2px]">
      <button type="button" aria-label={t.close} onClick={props.onClose} className="absolute inset-0 h-full w-full cursor-default" />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="content-library-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-2xl flex-col border-l border-white/10 bg-[var(--surface-dialog)] shadow-2xl"
      >
        <header className="border-b border-white/10 px-5 pb-4 pt-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-400">{text.library}</p>
              <h2 id="content-library-title" className="mt-1 text-lg font-semibold text-white">{t[props.activeTab === "modpack" ? "modpacks" : props.activeTab === "mods" ? "mods" : "resourcePacks"]}</h2>
            </div>
            <button type="button" aria-label={t.close} onClick={props.onClose} className="rounded-lg px-2 py-1 text-slate-400 transition hover:bg-white/10 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-black/25 p-1">
            <TabButton active={props.activeTab === "mods"} onClick={() => props.onSelectTab("mods")} icon={<Package className="h-3.5 w-3.5" />}>{t.mods}</TabButton>
            <TabButton active={props.activeTab === "modpack"} onClick={() => props.onSelectTab("modpack")} icon={<Package className="h-3.5 w-3.5" />}>{t.modpacks}</TabButton>
            <TabButton active={props.activeTab === "resourcepack"} onClick={() => props.onSelectTab("resourcepack")} icon={<ImageIcon className="h-3.5 w-3.5" />}>{t.resourcePacks}</TabButton>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {props.activeTab === "modpack" ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="text-sm font-semibold text-white">{t.modpacks}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{text.packHelp}</p>
              <button type="button" disabled={props.busy} onClick={() => void props.onImportModpack()} className="mt-4 w-full rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50">
                {props.busy ? text.installing : text.choosePack}
              </button>
              <ul className="mt-3 space-y-2">
                {props.content.modpacks.map((pack) => (
                  <li key={pack.id} className="rounded-lg border border-white/5 bg-black/20 p-3">
                    <div className="truncate text-sm font-medium text-slate-100">{pack.name}</div>
                    <div className="mt-1 text-[11px] text-slate-400">Minecraft {pack.minecraftVersion} · {pack.modloader}</div>
                  </li>
                ))}
                {!props.loading && props.content.modpacks.length === 0 && <p className="text-xs text-slate-500">{text.emptyPacks}</p>}
              </ul>
            </div>
          ) : (
            <>
              <div
                onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
                onDragOver={(event) => event.preventDefault()}
                onDragLeave={(event) => {
                  if (event.currentTarget === event.target) setDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  void handleDrop(event.dataTransfer.files);
                }}
                className={`rounded-xl border border-dashed p-4 text-center transition ${
                  dragging ? "border-emerald-300 bg-emerald-500/10" : "border-white/15 bg-white/[0.025]"
                }`}
              >
                <p className="text-xs text-slate-300">{t.dropHint}</p>
                <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 hover:bg-white/5">
                  {t.chooseFiles}
                  <input
                    type="file"
                    multiple
                    accept={props.activeTab === "resourcepack" ? ".zip" : ".jar"}
                    className="sr-only"
                    onChange={(event) => {
                      if (event.currentTarget.files) void handleDrop(event.currentTarget.files);
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>

              {props.activeTab === "resourcepack" && (
                <button type="button" disabled={props.busy} onClick={() => void props.onImportResourcePack()} className="w-full rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5 disabled:opacity-50">
                  {text.importZip}
                </button>
              )}

              {props.activeTab === "mods" && (
                <section aria-labelledby="bundled-mods-title" className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <h3 id="bundled-mods-title" className="text-sm font-semibold text-white">{text.bundledMods}</h3>
                  <p className="mt-1 text-xs text-slate-400">{text.bundledHelp}</p>
                  <div className="mt-3 text-xs text-slate-300">
                    <p className="font-semibold">Solkair Client Mod</p>
                    <p className="mt-1 text-[10px] text-slate-400">{modrinth.author}: Wick · {modrinth.license}: MIT</p>
                    <p className="text-[10px] text-slate-500">{text.projectUnavailable}</p>
                  </div>
                  <div className="mt-3 text-xs text-slate-300">
                    <p className="font-semibold">Fabric API</p>
                    <ModrinthAttribution locale={props.locale} type="mod" project={{
                      projectId: "P7dR8mSH", title: "Fabric API", slug: "fabric-api",
                      description: "", downloads: 0, author: "FabricMC contributors", license: "Apache-2.0",
                    }} />
                  </div>
                </section>
              )}

              <form onSubmit={(event) => void runSearch(event)} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <h3 className="text-sm font-semibold text-white">{t.searchModrinth}</h3>
                <p className="mt-1 text-[11px] text-slate-500">Minecraft {props.gameVersion} · {props.activeTab === "mods" ? props.modLoader : t.resourcePacks}</p>
                {props.activeTab === "mods" && (
                  <p className="mt-1 text-[10px] text-amber-200/75">
                    {text.modHelp}
                  </p>
                )}
                <div className="mt-3 flex gap-2">
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={props.activeTab === "mods" ? text.searchMods : text.searchPacks} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400/50" />
                  <button type="submit" disabled={searching} aria-label={t.searchModrinth} className="rounded-lg bg-emerald-400 p-2 text-slate-950 hover:bg-emerald-300 disabled:opacity-50">
                    <Search className="h-4 w-4" />
                  </button>
                </div>
              </form>

              {searching && <p className="text-xs text-slate-400">{t.searching}</p>}
              {searchMessage && <p role="status" className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300">{searchMessage}</p>}
              <div className="space-y-2">
                {results.map((project) => (
                  <article key={project.projectId} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    {project.iconUrl ? <img src={project.iconUrl} alt="" className="h-9 w-9 rounded-lg object-cover" /> : <span className="grid h-9 w-9 place-items-center rounded-lg bg-black/30"><Package className="h-4 w-4 text-emerald-300" /></span>}
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-xs font-semibold text-white">{project.title}</h4>
                      <p className="mt-0.5 line-clamp-2 text-[10px] text-slate-400">{project.description}</p>
                      <ModrinthAttribution project={project} type={type} locale={props.locale} />
                      <span className="text-[9px] text-slate-500">{project.downloads.toLocaleString(props.locale)} {modrinth.downloads}</span>
                    </div>
                    <button type="button" disabled={props.busy} onClick={() => void props.onInstall(project.projectId, type)} title={t.install} className="rounded-lg bg-emerald-400 p-2 text-slate-950 hover:bg-emerald-300 disabled:opacity-50">
                      <Download className="h-4 w-4" />
                    </button>
                  </article>
                ))}
              </div>
              {props.activeTab === "resourcepack" && props.content.resourcePacks.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">{text.imported}</h3>
                  <div className="space-y-1">
                    {props.content.resourcePacks.map((pack) => <p key={pack.id} className="truncate rounded-lg bg-black/20 p-2 text-xs text-slate-300">{pack.fileName}</p>)}
                  </div>
                </div>
              )}
            </>
          )}

          {props.message && <p role="status" className="rounded-lg border border-emerald-400/15 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">{props.message}</p>}
          {props.progress && props.busy && (
            <div aria-live="polite">
              <div className="mb-1 flex justify-between text-[11px] text-slate-400"><span>{getContentProgressLabel(props.locale, props.progress.stage)}</span><span>{props.progress.percent}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-emerald-400" style={{ width: `${props.progress.percent}%` }} /></div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function TabButton(props: {
  active: boolean;
  onClick: () => void;
  icon: JSX.Element;
  children: string;
}): JSX.Element {
  return (
    <button type="button" aria-pressed={props.active} onClick={props.onClick} className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-medium transition ${
      props.active ? "bg-emerald-500/20 text-emerald-200" : "text-slate-400 hover:text-white"
    }`}>
      {props.icon}{props.children}
    </button>
  );
}
