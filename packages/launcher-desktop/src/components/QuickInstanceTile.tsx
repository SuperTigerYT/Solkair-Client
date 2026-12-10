import { useEffect, useRef } from "react";
import { Package, Pencil, Trash2 } from "lucide-react";
import { getMessages } from "../i18n";
import { getHomeMessages } from "./homeMessages";

export function QuickInstanceTile({ instance, locale, selected, menuOpen, disabled, onSelect, onMenuOpen, onMenuClose, onEdit, onDelete }: {
  instance: QuickInstance;
  locale: LauncherLocale;
  selected: boolean;
  menuOpen: boolean;
  disabled: boolean;
  onSelect: () => void;
  onMenuOpen: () => void;
  onMenuClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}): JSX.Element {
  const text = getHomeMessages(locale);
  const t = getMessages(locale);
  const tileRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    const closeOutside = (event: PointerEvent): void => {
      if (event.target instanceof Node && !tileRef.current?.contains(event.target)) onMenuClose();
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [menuOpen, onMenuClose]);

  const openMenu = (): void => {
    onSelect();
    onMenuOpen();
  };
  return (
    <div ref={tileRef} className="relative h-full max-h-[160px] min-h-0 w-full max-w-[160px] min-w-0">
      <button ref={buttonRef} type="button" aria-pressed={selected} aria-haspopup="menu" aria-expanded={menuOpen}
        title={text.selectInstance}
        onClick={() => { onMenuClose(); onSelect(); }}
        onContextMenu={(event) => { event.preventDefault(); openMenu(); }}
        onKeyDown={(event) => {
          if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
            event.preventDefault();
            openMenu();
          }
        }}
        className={`version-slot flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2 transition hover:-translate-y-0.5 ${selected || menuOpen ? "border-emerald-400/80 bg-emerald-500/15 text-emerald-300" : "border-emerald-500/15 bg-emerald-500/[0.045] text-slate-400"}`}>
        <Package className="h-4 w-4" /><span className="max-w-full truncate text-[9px] font-medium">{instance.name}</span><span className="text-[8px] text-slate-500">{instance.version} · {instance.loader}</span>
      </button>
      {menuOpen && <div ref={menuRef} role="menu" aria-label={`${instance.name} ${text.instanceOptions}`}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onMenuClose();
            buttonRef.current?.focus();
          } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
            const index = items.findIndex((item) => item === document.activeElement);
            if (items.length) items[(index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
          } else if (event.key === "Tab") {
            onMenuClose();
          }
        }}
        className="absolute inset-x-1 top-1 z-30 rounded-xl border border-emerald-400/30 bg-[var(--surface-dialog)] p-1 shadow-xl">
        <button type="button" role="menuitem" disabled={disabled} onClick={onEdit} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[10px] text-slate-100 hover:bg-emerald-400/10 focus:bg-emerald-400/10 focus:outline-none disabled:opacity-40">
          <Pencil className="h-3 w-3 text-emerald-300" />{text.edit}
        </button>
        <button type="button" role="menuitem" disabled={disabled} onClick={onDelete} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[10px] text-rose-300 hover:bg-rose-400/10 focus:bg-rose-400/10 focus:outline-none disabled:opacity-40">
          <Trash2 className="h-3 w-3" />{t.delete}
        </button>
      </div>}
    </div>
  );
}
