import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getInstanceMessages } from "./instanceMessages";
import { formatError, getMessages, getVersionTypeLabel } from "../i18n";

export function EditInstanceDialog({ instance, versions, locale, onSaved, onClose }: {
  instance: QuickInstance;
  versions: MinecraftVersionSummary[];
  locale: LauncherLocale;
  onSaved: (instance: QuickInstance) => void;
  onClose: () => void;
}): JSX.Element {
  const [name, setName] = useState(instance.name);
  const [version, setVersion] = useState(instance.version);
  const [loader, setLoader] = useState(instance.loader);
  const [loaderVersion, setLoaderVersion] = useState(instance.loaderVersion ?? "");
  const [loaderVersions, setLoaderVersions] = useState<string[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = getInstanceMessages(locale);
  const common = getMessages(locale);

  useEffect(() => {
    if (loader !== "fabric") return;
    let active = true;
    setLoadingVersions(true);
    setError(null);
    window.solkair.listFabricVersions(version).then((values) => {
      if (!active) return;
      setLoaderVersions(values);
      setLoaderVersion((current) => current || values[0] || "");
      if (!values.length) setError(`${t.noFabric} ${version}.`);
    }).catch((cause: unknown) => {
      if (active) setError(formatError(t.fabricFailed, cause));
    }).finally(() => { if (active) setLoadingVersions(false); });
    return () => { active = false; };
  }, [loader, version, t]);

  const field = "w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs text-white";
  const save = async (): Promise<void> => {
    setSaving(true);
    setError(null);
    try {
      const updated = await window.solkair.updateQuickInstance(instance.id, {
        name: name.trim(), version, loader, loaderVersion: loader === "fabric" ? loaderVersion : null,
      });
      onSaved(updated);
    } catch (cause) {
      setError(formatError(t.editFailed, cause));
    } finally { setSaving(false); }
  };
  const options = loaderVersion && !loaderVersions.includes(loaderVersion) ? [loaderVersion, ...loaderVersions] : loaderVersions;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="edit-instance-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-[var(--surface-dialog)] shadow-2xl">
        <header className="flex items-center justify-between border-b border-white/10 p-4">
          <div><p className="text-[10px] uppercase tracking-wider text-emerald-400">{t.quickSlot} {instance.slot + 1}</p><h2 id="edit-instance-title" className="text-sm font-semibold">{t.edit}</h2></div>
          <button type="button" aria-label={common.close} disabled={saving} onClick={onClose} className="rounded-lg border border-white/15 p-2 text-slate-300 disabled:opacity-40"><X className="h-4 w-4" /></button>
        </header>
        <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="space-y-4 p-5">
          {error && <p role="alert" className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">{error}</p>}
          <label className="block space-y-1 text-xs text-slate-300">{t.name}
            <input autoFocus className={field} maxLength={64} required value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="block space-y-1 text-xs text-slate-300">{t.version}
            <select className={field} value={version} onChange={(event) => {
              const next = event.target.value;
              setVersion(next);
              setLoaderVersions([]);
              setLoaderVersion(next === instance.version && loader === instance.loader ? instance.loaderVersion ?? "" : "");
            }}>
              {!versions.some((item) => item.id === version) && <option value={version}>{version}</option>}
              {versions.map((item) => <option key={item.id} value={item.id}>{item.id} · {getVersionTypeLabel(locale, item.type)}</option>)}
            </select>
          </label>
          <label className="block space-y-1 text-xs text-slate-300">{t.loader}
            <select className={field} value={loader} onChange={(event) => {
              const next = event.target.value === "fabric" ? "fabric" : "vanilla";
              setLoader(next);
              setLoaderVersions([]);
              setLoaderVersion(next === instance.loader && version === instance.version ? instance.loaderVersion ?? "" : "");
            }}><option value="vanilla">Vanilla</option><option value="fabric">Fabric</option></select>
          </label>
          {loader === "fabric" && <label className="block space-y-1 text-xs text-slate-300">{t.fabricVersion}
            <select className={field} value={loaderVersion} disabled={loadingVersions && !loaderVersion} onChange={(event) => setLoaderVersion(event.target.value)}>
              {!loaderVersion && <option value="">{t.chooseLoader}</option>}
              {options.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>}
          <p className="text-[11px] leading-relaxed text-slate-400">{t.editHelp}</p>
          <div className="flex justify-end gap-2">
            <button type="button" disabled={saving} onClick={onClose} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 disabled:opacity-40">{common.cancel}</button>
            <button type="submit" disabled={saving || !name.trim() || (loader === "fabric" && !loaderVersion)} className="rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 disabled:opacity-40">{saving ? t.saving : t.saveChanges}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
