import { useEffect, useState } from "react";
import { Check, Download, Package, Plus, Search, X } from "lucide-react";
import { formatError } from "../i18n";
import { getModrinthMessages } from "./modrinthMessages";
import { ModrinthAttribution } from "./ModrinthAttribution";

type Selection = { project: ModrinthProject; type: ModrinthContentType };

export function ModrinthPicker({ version, kind, locale, selected, disabled, onToggle, onRemove }: {
  version: string;
  kind: ModrinthContentType;
  locale: LauncherLocale;
  selected: Selection[];
  disabled: boolean;
  onToggle: (project: ModrinthProject) => void;
  onRemove: (selection: Selection) => void;
}): JSX.Element {
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState({ query: "" });
  const [sort, setSort] = useState("relevance");
  const [results, setResults] = useState<ModrinthProject[]>([]);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const t = getModrinthMessages(locale);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setResults([]);
    setFocusedId(null);
    window.solkair.searchModrinth(request.query, version, "fabric", kind).then((projects) => {
      if (!active) return;
      setResults(projects);
      setFocusedId(projects[0]?.projectId ?? null);
    }).catch((cause: unknown) => {
      if (active) setError(formatError(t.searchFailed, cause));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request, version, kind, t]);

  const visible = [...results];
  if (sort === "downloads") visible.sort((a, b) => b.downloads - a.downloads);
  if (sort === "name") visible.sort((a, b) => a.title.localeCompare(b.title, locale));
  const focused = results.find((project) => project.projectId === focusedId);
  const focusedSelected = focused && selected.some((item) => item.type === kind && item.project.projectId === focused.projectId);
  const label = kind === "mod" ? t.mods : kind === "shader" ? t.shaders : t.packs;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">{t.discover}</p>
          <h3 className="mt-1 text-base font-semibold text-white">{t.find} {label}</h3>
          <p className="mt-1 text-[11px] text-slate-400">Minecraft {version}{kind === "mod" ? " · Fabric" : ""} · {t.compatible}</p>
        </div>
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[10px] font-medium text-emerald-200">
          {selected.length} {t.selectedCount}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <form className="flex min-w-[200px] flex-1 gap-2" onSubmit={(event) => {
          event.preventDefault();
          setRequest({ query: query.trim() });
        }}>
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input aria-label={t.searchModrinth} value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder={`${t.search} ${label}…`} className="w-full rounded-xl border border-white/10 bg-black/25 py-2.5 pl-9 pr-3 text-xs text-white outline-none focus:border-emerald-400/50" />
          </div>
          <button type="submit" disabled={disabled || loading} className="rounded-xl bg-emerald-400 px-4 text-xs font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-40">{t.search}</button>
        </form>
        <select aria-label={t.sort} value={sort} onChange={(event) => setSort(event.target.value)}
          className="rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-xs text-slate-200">
          <option value="relevance">{t.relevance}</option>
          <option value="downloads">{t.downloadsSort}</option>
          <option value="name">{t.nameSort}</option>
        </select>
      </div>
      {selected.length > 0 && <div className="flex max-h-20 flex-wrap gap-1.5 overflow-y-auto" aria-label={t.selectedProjects}>
        {selected.map((item) => <button key={`${item.type}:${item.project.projectId}`} type="button" disabled={disabled}
          aria-label={`${t.remove} ${item.project.title}`} onClick={() => onRemove(item)}
          className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-2.5 py-1 text-[10px] text-emerald-200 disabled:opacity-40">
          {item.project.title}<X aria-hidden="true" className="h-3 w-3" />
        </button>)}
      </div>}
      <div className="grid gap-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="min-h-[180px] rounded-2xl border border-white/10 bg-black/20 p-2">
          <div className="flex items-center justify-between px-2 py-1.5 text-[10px] text-slate-500">
            <span>{t.results}</span><span>{t.sortedHere}</span>
          </div>
          {loading && <p role="status" className="p-3 text-xs text-slate-400">{t.searching}</p>}
          {error && <p role="alert" className="p-3 text-xs text-amber-200">{error} {t.retry}</p>}
          {!loading && !error && !results.length && <p className="p-3 text-xs text-slate-400">{t.noResults}</p>}
          <div aria-label={t.results} className="max-h-64 space-y-1 overflow-y-auto">
            {visible.map((project) => {
              const isSelected = selected.some((item) => item.type === kind && item.project.projectId === project.projectId);
              return <button type="button" key={project.projectId} aria-pressed={focusedId === project.projectId}
                onClick={() => setFocusedId(project.projectId)}
                className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition-colors ${focusedId === project.projectId ? "border-emerald-400/30 bg-emerald-400/10" : "border-transparent hover:bg-white/5"}`}>
                <ProjectIcon project={project} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-slate-100">{project.title}</span>
                  <span className="mt-1 block truncate text-[10px] text-slate-400">{project.description}</span>
                </span>
                {isSelected && <Check aria-label={t.selected} className="h-4 w-4 shrink-0 text-emerald-300" />}
              </button>;
            })}
          </div>
        </div>
        <div className="min-h-[180px] rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          {focused ? <div className="flex h-full flex-col items-start">
            <div className="flex w-full items-center gap-3">
              <ProjectIcon project={focused} />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-emerald-300">{t.spotlight}</p>
                <h4 className="truncate text-sm font-semibold text-white">{focused.title}</h4>
              </div>
            </div>
            <p className="mt-4 break-words text-xs leading-relaxed text-slate-300">{focused.description}</p>
            <ModrinthAttribution project={focused} type={kind} locale={locale} />
            <p className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-400"><Download aria-hidden="true" className="h-3 w-3" />{focused.downloads.toLocaleString(locale)} {t.downloads}</p>
            <p className="mt-2 text-[10px] text-slate-500">{t.chosenFile}</p>
            <button type="button" disabled={disabled} onClick={() => onToggle(focused)} aria-pressed={Boolean(focusedSelected)}
              className={`mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-40 ${focusedSelected ? "border border-emerald-400/30 text-emerald-200 hover:bg-white/5" : "bg-emerald-400 text-slate-950 hover:bg-emerald-300"}`}>
              {focusedSelected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {focusedSelected ? t.selectedRemove : t.add}
            </button>
          </div> : <p className="text-xs text-slate-500">{t.chooseProject}</p>}
        </div>
      </div>
    </div>
  );
}

function ProjectIcon({ project }: { project: ModrinthProject }): JSX.Element {
  return project.iconUrl
    ? <img src={project.iconUrl} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
    : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-400/10"><Package aria-hidden="true" className="h-5 w-5 text-emerald-300" /></span>;
}
