import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { ModrinthPicker } from "./ModrinthPicker";
import { getInstanceMessages } from "./instanceMessages";
import { formatError, getVersionTypeLabel } from "../i18n";

type Step = "version" | "loader" | "loaderVersion" | "vanilla" | "mods" | "cosmetics";
type Selection = { project: ModrinthProject; type: ModrinthContentType };

export function InstanceWizard({ slot, versions, locale, onCreated, onClose }: {
  slot: number;
  versions: MinecraftVersionSummary[];
  locale: LauncherLocale;
  onCreated: (instance: QuickInstance) => void;
  onClose: () => void;
}): JSX.Element {
  const [step, setStep] = useState<Step>("version");
  const [version, setVersion] = useState(versions.find((item) => item.type === "release")?.id ?? "");
  const [name, setName] = useState("");
  const [loader, setLoader] = useState<"vanilla" | "fabric">("fabric");
  const [loaderVersions, setLoaderVersions] = useState<string[]>([]);
  const [loaderVersion, setLoaderVersion] = useState("");
  const [kind, setKind] = useState<ModrinthContentType>("mod");
  const [selected, setSelected] = useState<Selection[]>([]);
  const [created, setCreated] = useState<QuickInstance | null>(null);
  const [installed, setInstalled] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = getInstanceMessages(locale);

  useEffect(() => {
    if (step !== "loaderVersion") return;
    let active = true;
    setBusy(true);
    setError(null);
    window.solkair.listFabricVersions(version).then((values) => {
      if (!active) return;
      setLoaderVersions(values);
      setLoaderVersion(values[0] ?? "");
      if (!values.length) setError(`${t.noFabric} ${version}.`);
    }).catch((cause: unknown) => {
      if (active) setError(formatError(t.fabricFailed, cause));
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [step, version, t]);

  const toggle = (project: ModrinthProject): void => {
    setSelected((current) => current.some((item) => item.type === kind && item.project.projectId === project.projectId)
      ? current.filter((item) => item.type !== kind || item.project.projectId !== project.projectId)
      : [...current, { project, type: kind }]);
  };
  const finish = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      let instance = created;
      if (!instance) {
        instance = await window.solkair.createQuickInstance({
          slot, name: name.trim() || `${version} ${loader === "fabric" ? "Fabric" : "Vanilla"}`,
          version, loader, loaderVersion: loader === "fabric" ? loaderVersion : null,
        });
        setCreated(instance);
        onCreated(instance);
      }
      const downloads = selected.map((item) => ({ id: item.project.projectId, type: item.type, title: item.project.title }));
      if (selected.some((item) => item.type === "shader")) {
        for (const [id, title, slug] of [["AANobbMI", "Sodium", "sodium"], ["YL57xq9U", "Iris", "iris"]]) {
          if (!selected.some((item) => item.type === "mod" && (item.project.projectId === id || item.project.slug.toLowerCase() === slug))) {
            downloads.unshift({ id, type: "mod", title });
          }
        }
      }
      const completed = new Set(installed);
      for (const item of downloads) {
        const key = `${item.type}:${item.id}`;
        if (completed.has(key)) continue;
        try {
          await window.solkair.installInstanceProject(instance.id, item.id, item.type);
        } catch (cause) {
          throw new Error(`${t.savedBut} ${item.title}: ${cause instanceof Error ? cause.message : String(cause)}. ${t.retryFolder}`);
        }
        completed.add(key);
        setInstalled([...completed]);
      }
      onClose();
    } catch (cause) {
      setError(formatError(t.instanceFailed, cause));
    } finally { setBusy(false); }
  };
  const button = "rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:bg-white/5 disabled:opacity-40";
  const primary = "rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-40";
  const field = "w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs text-white";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="instance-title" className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[var(--surface-dialog)] shadow-2xl ${step === "mods" || step === "cosmetics" ? "max-w-5xl" : "max-w-2xl"}`}>
        <header className="flex items-center justify-between border-b border-white/10 p-4">
          <div><p className="text-[10px] uppercase tracking-wider text-emerald-400">{t.quickSlot} {slot + 1}</p><h2 id="instance-title" className="text-sm font-semibold">{t.create}</h2></div>
          <button type="button" aria-label={t.close} disabled={busy} onClick={onClose} className={button}><X className="h-4 w-4" /></button>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {error && <p role="alert" className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">{error}</p>}
          {step === "version" && <>
            <label className="block space-y-1 text-xs text-slate-300">{t.name} <input className={field} maxLength={64} value={name} onChange={(event) => setName(event.target.value)} placeholder={t.optional} /></label>
            <label className="block space-y-1 text-xs text-slate-300">{t.version}
              <select className={field} value={version} onChange={(event) => setVersion(event.target.value)}>
                {versions.map((item) => <option key={item.id} value={item.id}>{item.id} · {getVersionTypeLabel(locale, item.type)}</option>)}
              </select>
            </label>
          </>}
          {step === "loader" && <>
            <p className="text-xs text-slate-300">{t.loaderHelp}</p>
            <select aria-label={t.loader} className={field} value={loader} onChange={(event) => setLoader(event.target.value === "vanilla" ? "vanilla" : "fabric")}>
              <option value="fabric">Fabric</option><option value="vanilla">Vanilla</option>
            </select>
            <p className="text-xs text-slate-500">{t.loaderUnavailable}</p>
          </>}
          {step === "loaderVersion" && <label className="block space-y-1 text-xs text-slate-300">{t.fabricVersion}
            <select aria-label={t.fabricVersion} className={field} value={loaderVersion} disabled={busy} onChange={(event) => setLoaderVersion(event.target.value)}>
              {loaderVersions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>}
          {step === "vanilla" && <>
            <p className="text-sm text-slate-100">{t.vanillaQuestion}</p>
            <div className="flex gap-2">
              <button type="button" className={button} onClick={() => { setLoader("vanilla"); setLoaderVersion(""); setSelected((items) => items.filter((item) => item.type === "resourcepack")); setKind("resourcepack"); setStep("cosmetics"); }}>{t.skipMods}</button>
              <button type="button" className={primary} onClick={() => { if (loader === "vanilla") { setLoader("fabric"); setStep("loaderVersion"); } else { setKind("mod"); setStep("mods"); } }}>{t.chooseMods}</button>
            </div>
          </>}
          {(step === "mods" || step === "cosmetics") && <>
            {step === "mods" ? <p className="text-xs text-slate-300">{t.compatibleMods} {version}. {t.dependencies}</p>
              : <p className="text-xs text-slate-300">{t.cosmeticHelp}</p>}
            {step === "cosmetics" && <select aria-label={t.cosmeticType} className={field} value={kind} disabled={busy}
              onChange={(event) => setKind(event.target.value === "shader" ? "shader" : "resourcepack")}>
              <option value="resourcepack">{t.packs}</option><option value="shader" disabled={loader !== "fabric"}>{t.shaders}</option>
            </select>}
            {created && <p className="text-xs text-amber-200">{t.installWarning}</p>}
            <ModrinthPicker version={version} kind={kind} locale={locale} selected={selected} disabled={busy || Boolean(created)} onToggle={toggle}
              onRemove={(item) => setSelected((current) => current.filter((entry) => entry !== item))} />
          </>}
        </div>
        <footer className="flex justify-between gap-2 border-t border-white/10 p-4">
          <button type="button" className={button} disabled={busy || Boolean(created)} onClick={() => {
            setError(null);
            if (step === "version") onClose();
            else if (step === "loader") setStep("version");
            else if (step === "loaderVersion") setStep("loader");
            else if (step === "vanilla") setStep(loader === "fabric" ? "loaderVersion" : "loader");
            else if (step === "mods") setStep("vanilla");
            else { setKind("mod"); setStep(loader === "fabric" ? "mods" : "vanilla"); }
          }}>{t.back}</button>
          {step !== "vanilla" && <button type="button" className={primary} disabled={busy || !version || (step === "loaderVersion" && !loaderVersion)} onClick={() => {
            setError(null);
            if (step === "version") setStep("loader");
            else if (step === "loader") setStep(loader === "fabric" ? "loaderVersion" : "vanilla");
            else if (step === "loaderVersion") setStep("vanilla");
            else if (step === "mods") { setKind("resourcepack"); setStep("cosmetics"); }
            else void finish();
          }}>{busy ? t.working : step === "cosmetics" ? (created ? t.retry : t.createButton) : t.next}</button>}
        </footer>
      </section>
    </div>
  );
}
