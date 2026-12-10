import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Download, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { compositeSkin, renderSkinBack, renderSkinFront } from "../skinPreview";
import { getMessages } from "../i18n";
import { formatSkinError, getOverlayLabels, getSkinMessages } from "./skinMessages";

const renameLabels: Record<LauncherLocale, { button: string; skin: string; cape: string }> = {
  en: { button: "Rename", skin: "Rename skin preset", cape: "Rename cape preset" },
  es: { button: "Renombrar", skin: "Renombrar aspecto", cape: "Renombrar capa" },
  ja: { button: "名前を変更", skin: "スキンの名前を変更", cape: "マントの名前を変更" },
  "zh-SG": { button: "重命名", skin: "重命名皮肤", cape: "重命名披风" },
  fr: { button: "Renommer", skin: "Renommer le skin", cape: "Renommer la cape" },
  nl: { button: "Hernoemen", skin: "Skin hernoemen", cape: "Cape hernoemen" },
};

export function SkinPreview({ canvas, model, name, locale }: {
  canvas: HTMLCanvasElement;
  model: PlayerSkin["model"];
  name: string;
  locale: LauncherLocale;
}): JSX.Element {
  const target = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (target.current) renderSkinFront(canvas, target.current, model);
  }, [canvas, model]);
  const label = getSkinMessages(locale).previewSkin;
  return <canvas ref={target} role="img" aria-label={name ? `${name} · ${label}` : label} className="h-36 w-[72px] object-contain [image-rendering:pixelated]" />;
}

function AppearanceControls({ skin, canvas, overlays, locale, onRefresh, onPreviewChange }: {
  skin: PlayerSkin | null;
  canvas: HTMLCanvasElement | null;
  overlays: SkinOverlay[];
  locale: LauncherLocale;
  onRefresh: () => Promise<void>;
  onPreviewChange: (canvas: HTMLCanvasElement | null) => void;
}): JSX.Element {
  const [presets, setPresets] = useState<AppearancePresets | null>(null);
  const [preview, setPreview] = useState<HTMLCanvasElement | null>(null);
  const [model, setModel] = useState<"classic" | "slim">("classic");
  const [importModel, setImportModel] = useState<"classic" | "slim">("classic");
  const [capes, setCapes] = useState<OwnedCape[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ kind: "skins" | "capes"; id: string; name: string } | null>(null);
  const renameText = renameLabels[locale];
  const t = getMessages(locale);
  const text = getSkinMessages(locale);
  const back = useRef<HTMLCanvasElement>(null);
  const localeRef = useRef(locale);

  useEffect(() => { localeRef.current = locale; }, [locale]);

  useEffect(() => {
    let active = true;
    window.solkair.listAppearancePresets().then((value) => {
      if (active) setPresets(value);
    }).catch((error: unknown) => {
      if (active) setMessage(formatSkinError(localeRef.current, "loadPresets", error));
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const preset = presets?.skins.find((item) => item.id === presets.activeSkinId);
    if (!preset || !preset.model) {
      setPreview(canvas);
      onPreviewChange(canvas);
      setModel(skin?.model ?? "classic");
      return () => { active = false; };
    }
    setModel(preset.model);
    setPreview(null);
    onPreviewChange(null);
    compositeSkin({ uuid: skin?.uuid ?? "", dataUrl: preset.dataUrl, model: preset.model, capeDataUrl: skin?.capeDataUrl ?? null }, overlays)
      .then((value) => { if (active) { setPreview(value); onPreviewChange(value); } })
      .catch((error: unknown) => { if (active) setMessage(formatSkinError(localeRef.current, "renderPreset", error)); });
    return () => { active = false; };
  }, [presets, skin, canvas, overlays, onPreviewChange]);

  const cape = presets?.activeCapeId === "profile" ? skin?.capeDataUrl ?? null
    : presets?.capes.find((item) => item.id === presets.activeCapeId)?.dataUrl ?? null;
  useEffect(() => {
    let active = true;
    if (!preview || !back.current) return () => { active = false; };
    const temporary = document.createElement("canvas");
    renderSkinBack(preview, temporary, model, cape).then(() => {
      if (!active || !back.current) return;
      back.current.width = temporary.width;
      back.current.height = temporary.height;
      const context = back.current.getContext("2d");
      if (!context) throw new Error("Skin rendering is unavailable.");
      context.imageSmoothingEnabled = false;
      context.drawImage(temporary, 0, 0);
    }).catch((error: unknown) => {
      if (active) setMessage(formatSkinError(localeRef.current, "renderCape", error));
    });
    return () => { active = false; };
  }, [preview, model, cape]);

  const run = async (action: () => Promise<void>): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try { await action(); }
    catch (error) { setMessage(formatSkinError(locale, "appearance", error)); }
    finally { setBusy(false); }
  };
  const button = "rounded-lg border border-white/15 px-3 py-2 text-xs disabled:opacity-50";
  const select = "min-w-0 flex-1 rounded-lg border border-white/15 bg-[var(--surface-dialog)] px-2 py-2 text-xs";
  const beginRename = (kind: "skins" | "capes", id: string | null | undefined): void => {
    const preset = presets?.[kind].find((item) => item.id === id);
    if (preset) setRenaming({ kind, id: preset.id, name: preset.name });
  };
  return (
    <div className="mb-5 space-y-3">
      {preview && <div className="flex justify-center gap-8 py-3">
        <div className="text-center text-[10px] text-slate-400">{text.front}<SkinPreview canvas={preview} model={model} name={text.front} locale={locale} /></div>
        <div className="text-center text-[10px] text-slate-400">{text.back}<canvas ref={back} role="img" aria-label={text.previewCape} className="block h-36 w-[72px] object-contain [image-rendering:pixelated]" /></div>
      </div>}
      {message && <p role="status" className="text-xs text-amber-300">{message}</p>}
      <p className="text-xs text-slate-300">{text.localHelp}</p>
      <button type="button" className={button} disabled={!preview || busy} onClick={() => {
        if (preview && window.confirm(text.syncConfirm)) void run(async () => {
          await window.solkair.syncAppearancePreview(preview.toDataURL("image/png"), model);
          setMessage(text.synced);
        });
      }}>{text.sync}</button>
      <div className="flex flex-wrap gap-2">
        <select aria-label={text.importModel} value={importModel} onChange={(event) => setImportModel(event.target.value === "slim" ? "slim" : "classic")} className={select}>
          <option value="classic">{text.classic}</option><option value="slim">{text.slim}</option>
        </select>
        <button type="button" className={button} disabled={busy} onClick={() => void run(async () => {
          const value = await window.solkair.importAppearancePreset("skins", importModel);
          if (value) setPresets(value);
        })}>{text.importSkin}</button>
        <button type="button" className={button} disabled={busy} onClick={() => void run(async () => {
          const value = await window.solkair.importAppearancePreset("capes", importModel);
          if (value) setPresets(value);
        })}>{text.importCape}</button>
      </div>
      <div className="flex gap-2">
        <select aria-label={text.previewSkin} className={select} disabled={!presets || busy} value={presets?.activeSkinId ?? ""} onChange={(event) => void run(async () => setPresets(await window.solkair.selectAppearancePreset("skins", event.target.value || null)))}>
          <option value="">{text.profileSkin}</option>
          {presets?.skins.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <button type="button" className={button} disabled={!presets?.activeSkinId || busy} onClick={() => beginRename("skins", presets?.activeSkinId)}>{renameText.button}</button>
        <button type="button" className={button} disabled={!presets?.activeSkinId || busy} onClick={() => void run(async () => {
          setRenaming(null);
          if (presets?.activeSkinId) setPresets(await window.solkair.removeAppearancePreset("skins", presets.activeSkinId));
        })}>{text.remove}</button>
        <button type="button" className={button} disabled={!presets?.activeSkinId || busy} onClick={() => {
          const id = presets?.activeSkinId;
          if (id && window.confirm(text.uploadConfirm)) void run(async () => {
            await window.solkair.uploadAppearanceSkin(id);
            await onRefresh();
            setMessage(text.uploaded);
          });
        }}>{text.upload}</button>
      </div>
      <div className="flex gap-2">
        <select aria-label={text.previewCape} className={select} disabled={!presets || busy} value={presets?.activeCapeId ?? ""} onChange={(event) => void run(async () => setPresets(await window.solkair.selectAppearancePreset("capes", event.target.value || null)))}>
          <option value="profile">{text.profileCape}</option><option value="">{text.noCape}</option>
          {presets?.capes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <button type="button" className={button} disabled={!presets?.activeCapeId || presets.activeCapeId === "profile" || busy} onClick={() => beginRename("capes", presets?.activeCapeId)}>{renameText.button}</button>
        <button type="button" className={button} disabled={!presets?.activeCapeId || presets.activeCapeId === "profile" || busy} onClick={() => void run(async () => {
          setRenaming(null);
          if (presets?.activeCapeId) setPresets(await window.solkair.removeAppearancePreset("capes", presets.activeCapeId));
        })}>{text.remove}</button>
      </div>
      {renaming && <form className="flex flex-wrap gap-2" onSubmit={(event) => {
        event.preventDefault();
        void run(async () => {
          setPresets(await window.solkair.renameAppearancePreset(renaming.kind, renaming.id, renaming.name));
          setRenaming(null);
        });
      }}>
        <input aria-label={renaming.kind === "skins" ? renameText.skin : renameText.cape} autoFocus
          value={renaming.name} maxLength={100} onChange={(event) => setRenaming({ ...renaming, name: event.target.value })}
          className={select} />
        <button type="submit" className={button} disabled={busy || !renaming.name.trim()}>{t.save}</button>
        <button type="button" className={button} disabled={busy} onClick={() => setRenaming(null)}>{t.cancel}</button>
      </form>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={busy} onClick={() => void run(async () => setCapes(await window.solkair.listOwnedCapes()))}>{text.owned}</button>
        {capes && <select aria-label={text.profileCape} className={select} disabled={busy} value={capes.find((item) => item.active)?.id ?? ""} onChange={(event) => {
          const id = event.target.value || null;
          if (window.confirm(id ? text.equipConfirm : text.clearConfirm)) void run(async () => {
            await window.solkair.setOwnedCape(id);
            setCapes(await window.solkair.listOwnedCapes());
            await onRefresh();
            setMessage(text.capeUpdated);
          });
        }}><option value="">{text.noOfficialCape}</option>{capes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}
      </div>
    </div>
  );
}

interface SkinPanelProps {
  locale: LauncherLocale;
  skin: PlayerSkin | null;
  canvas: HTMLCanvasElement | null;
  overlays: SkinOverlay[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onImport: () => Promise<void>;
  onUpdate: (id: string, patch: { enabled?: boolean; opacity?: number; move?: "up" | "down"; remove?: boolean }) => Promise<void>;
  onPreviewOpacity: (id: string, opacity: number) => void;
}

export function SkinPanel(props: SkinPanelProps): JSX.Element {
  const text = getSkinMessages(props.locale);
  const overlayLabels = getOverlayLabels(props.locale);
  const t = getMessages(props.locale);
  const [message, setMessage] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [previewCanvas, setPreviewCanvas] = useState<HTMLCanvasElement | null>(props.canvas);
  const exportSkin = async (): Promise<void> => {
    if (!previewCanvas) return;
    setExporting(true);
    setMessage(null);
    try {
      if (await window.solkair.exportSkin(previewCanvas.toDataURL("image/png"))) setMessage(text.exportDone);
    } catch (error) {
      setMessage(formatSkinError(props.locale, "export", error));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="skin-title" className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[var(--surface-dialog)] shadow-2xl">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div><p className="text-[10px] uppercase tracking-wider text-emerald-400">{text.subtitle}</p><h2 id="skin-title" className="mt-1 text-base font-semibold">{text.title}</h2></div>
          <button type="button" aria-label={t.close} onClick={props.onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/10"><X className="h-4 w-4" /></button>
        </header>
        <div className="min-h-0 overflow-y-auto p-5">
          <AppearanceControls skin={props.skin} canvas={props.canvas} overlays={props.overlays} locale={props.locale} onRefresh={props.onRefresh} onPreviewChange={setPreviewCanvas} />
          <p className="text-xs leading-relaxed text-slate-300">{text.overlaysHelp}</p>
          {props.error && <p role="alert" className="my-3 text-xs text-amber-300">{props.error}</p>}
          {message && <p role="status" className="my-3 text-xs text-slate-300">{message}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={props.busy} onClick={() => void props.onImport()} className="inline-flex items-center gap-1 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950 disabled:opacity-50"><Plus className="h-3.5 w-3.5" /> {text.importOverlay}</button>
            <button type="button" disabled={props.busy} onClick={() => void props.onRefresh()} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-xs disabled:opacity-50"><RefreshCw className="h-3.5 w-3.5" /> {text.refresh}</button>
            <button type="button" disabled={!previewCanvas || props.busy || exporting} onClick={() => void exportSkin()} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-xs disabled:opacity-50"><Download className="h-3.5 w-3.5" /> {text.export}</button>
          </div>
          <p className="mt-3 text-[10px] text-slate-400">{text.overlayHint}</p>
          <div className="mt-3 space-y-2">
            {props.overlays.map((overlay, index) => (
              <div key={overlay.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center gap-2">
                  <input aria-label={overlayLabels.enable(overlay.name)} type="checkbox" checked={overlay.enabled} disabled={props.busy} onChange={(event) => void props.onUpdate(overlay.id, { enabled: event.target.checked })} />
                  <span className="min-w-0 flex-1 truncate text-xs text-slate-200">{overlay.name}</span>
                  <button type="button" aria-label={overlayLabels.up(overlay.name)} disabled={props.busy || index === 0} onClick={() => void props.onUpdate(overlay.id, { move: "up" })} className="p-1 text-slate-300 disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                  <button type="button" aria-label={overlayLabels.down(overlay.name)} disabled={props.busy || index === props.overlays.length - 1} onClick={() => void props.onUpdate(overlay.id, { move: "down" })} className="p-1 text-slate-300 disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                  <button type="button" aria-label={overlayLabels.remove(overlay.name)} disabled={props.busy} onClick={() => void props.onUpdate(overlay.id, { remove: true })} className="p-1 text-slate-300 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
                </div>
                <label className="mt-2 flex items-center gap-2 text-[10px] text-slate-400">
                  {text.opacity} {Math.round(overlay.opacity * 100)}%
                  <input
                    aria-label={overlayLabels.opacity(overlay.name)}
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={overlay.opacity}
                    onChange={(event) => props.onPreviewOpacity(overlay.id, Number(event.target.value))}
                    onPointerUp={(event) => void props.onUpdate(overlay.id, { opacity: Number(event.currentTarget.value) })}
                    onKeyUp={(event) => void props.onUpdate(overlay.id, { opacity: Number(event.currentTarget.value) })}
                    onBlur={(event) => void props.onUpdate(overlay.id, { opacity: Number(event.currentTarget.value) })}
                    className="flex-1"
                  />
                </label>
              </div>
            ))}
            {props.overlays.length === 0 && <p className="text-xs text-slate-500">{text.noOverlays}</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
