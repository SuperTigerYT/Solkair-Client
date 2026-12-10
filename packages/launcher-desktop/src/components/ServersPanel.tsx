import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Copy, FolderOpen, Plus, RefreshCw, Server, Trash2, X } from "lucide-react";
import { formatError, getMessages } from "../i18n";
import { getServerMessages } from "./serverMessages";

interface ServersPanelProps {
  servers: LauncherServerProfile[];
  selectedServerId: string;
  locale: LauncherLocale;
  onClose: () => void;
  onSelect: (id: string) => void;
  onAdd: (input: NewLauncherServerProfile) => Promise<LauncherServerProfile>;
  onDelete: (id: string) => Promise<void>;
  onCopy: (id: string) => Promise<void>;
  onPing: (id: string) => Promise<MinecraftServerStatus>;
  onOpenFolder: () => Promise<void>;
}

export function ServersPanel(props: ServersPanelProps): JSX.Element {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [port, setPort] = useState("25565");
  const [requiredMcVersion, setRequiredMcVersion] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<Record<string, MinecraftServerStatus | null>>({});
  const t = getMessages(props.locale);
  const text = getServerMessages(props.locale);
  const popular = useMemo(() => props.servers.filter((server) => server.featured), [props.servers]);
  const custom = useMemo(() => props.servers.filter((server) => !server.featured), [props.servers]);

  useEffect(() => {
    let active = true;
    for (const server of props.servers) {
      setStatuses((current) => ({ ...current, [server.id]: null }));
      void props.onPing(server.id).then(
        (status) => {
          if (active) setStatuses((current) => ({ ...current, [server.id]: status }));
        },
        (error: unknown) => {
          if (active) {
            setStatuses((current) => ({
              ...current,
              [server.id]: {
                online: false,
                error: formatError(text.checkFailed, error),
              },
            }));
          }
        }
      );
    }
    return () => {
      active = false;
    };
  }, [props.servers, props.onPing, text]);

  const addServer = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setMessage(null);
    try {
      const added = await props.onAdd({
        name,
        address,
        port: Number(port),
        ...(requiredMcVersion.trim() ? { requiredMcVersion: requiredMcVersion.trim() } : {}),
      });
      props.onSelect(added.id);
      setName("");
      setAddress("");
      setPort("25565");
      setRequiredMcVersion("");
      setAdding(false);
      setMessage(t.serverAdded);
    } catch (error) {
      setMessage(formatError(text.addFailed, error));
    }
  };

  const runServerAction = async (
    server: LauncherServerProfile,
    action: "copy" | "delete"
  ): Promise<void> => {
    setBusyId(server.id);
    setMessage(null);
    try {
      if (action === "delete") {
        await props.onDelete(server.id);
        if (props.selectedServerId === server.id) props.onSelect("");
        setMessage(t.serverDeleted);
      } else {
        await props.onCopy(server.id);
        setMessage(t.copied);
      }
    } catch (error) {
      setMessage(formatError(text.updateFailed, error));
    } finally {
      setBusyId(null);
    }
  };

  const refreshServer = async (server: LauncherServerProfile): Promise<void> => {
    setStatuses((current) => ({ ...current, [server.id]: null }));
    try {
      const status = await props.onPing(server.id);
      setStatuses((current) => ({ ...current, [server.id]: status }));
    } catch (error) {
      setStatuses((current) => ({
        ...current,
        [server.id]: {
          online: false,
          error: formatError(text.checkFailed, error),
        },
      }));
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="server-list-title"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[var(--surface-dialog)] shadow-2xl"
      >
        <header className="flex items-start justify-between border-b border-white/10 px-6 py-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">{text.network}</p>
            <h2 id="server-list-title" className="mt-1 text-lg font-semibold text-white">{t.servers}</h2>
            <p className="mt-1 text-xs text-slate-400">{text.help}</p>
          </div>
          <button type="button" aria-label={t.close} onClick={props.onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {message && <p role="status" className="mb-4 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300">{message}</p>}

          <ServerGroup title={t.featured} servers={popular} selectedId={props.selectedServerId} busyId={busyId} statuses={statuses} t={t} text={text} onSelect={props.onSelect} onAction={runServerAction} onPing={refreshServer} onOpenFolder={() => void props.onOpenFolder()} />

          <div className="mt-6 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">{t.custom}</h3>
            <button type="button" onClick={() => setAdding((current) => !current)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300">
              <Plus className="h-3.5 w-3.5" />{t.addServer}
            </button>
          </div>

          {adding && (
            <form onSubmit={(event) => void addServer(event)} className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.04] p-4">
              <FormField label={t.serverName} value={name} onChange={setName} placeholder={text.example} required />
              <FormField label={t.address} value={address} onChange={setAddress} placeholder="play.example.net" required />
              <FormField label={t.port} value={port} onChange={setPort} type="number" placeholder="25565" required />
              <FormField label={t.requiredVersion} value={requiredMcVersion} onChange={setRequiredMcVersion} placeholder="1.21.1" />
              <div className="col-span-2 flex justify-end gap-2">
                <button type="button" onClick={() => setAdding(false)} className="rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-white/5">{t.cancel}</button>
                <button type="submit" className="rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300">{t.save}</button>
              </div>
            </form>
          )}

          <div className="mt-3">
            {custom.length > 0 ? (
              <div className="grid gap-2">
                {custom.map((server) => (
                  <ServerCard key={server.id} server={server} selected={props.selectedServerId === server.id} busy={busyId === server.id} status={statuses[server.id]} t={t} text={text} onSelect={props.onSelect} onAction={runServerAction} onPing={refreshServer} onOpenFolder={() => void props.onOpenFolder()} />
                ))}
                {custom.length < 3 && Array.from({ length: Math.min(3 - custom.length, 2) }, (_, index) => (
                  <button key={`empty-${index}`} type="button" onClick={() => setAdding(true)} className="flex min-h-16 items-center justify-center gap-2 rounded-xl border border-dashed border-white/10 text-xs text-slate-500 transition hover:border-emerald-400/40 hover:text-emerald-300">
                    <Plus className="h-4 w-4" />{t.addServer}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-500">{t.noServers}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[0, 1].map((slot) => (
                    <button key={slot} type="button" onClick={() => setAdding(true)} className="flex min-h-16 items-center justify-center gap-2 rounded-xl border border-dashed border-white/10 text-xs text-slate-500 transition hover:border-emerald-400/40 hover:text-emerald-300">
                      <Plus className="h-4 w-4" />{t.addServer}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-white/10 px-6 py-4">
          <span className="text-xs text-slate-500">{props.selectedServerId ? t.joinOnLaunch : text.noSelection}</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => void props.onOpenFolder()} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5">
              <FolderOpen className="h-3.5 w-3.5" />{t.openFolder}
            </button>
            <button type="button" onClick={props.onClose} className="rounded-lg bg-white/10 px-4 py-2 text-xs text-white hover:bg-white/15">{t.close}</button>
          </div>
        </footer>
      </section>
    </div>
  );
}

function ServerGroup(props: {
  title: string;
  servers: LauncherServerProfile[];
  selectedId: string;
  busyId: string | null;
  statuses: Record<string, MinecraftServerStatus | null>;
  t: ReturnType<typeof getMessages>;
  text: ReturnType<typeof getServerMessages>;
  onSelect: (id: string) => void;
  onAction: (server: LauncherServerProfile, action: "copy" | "delete") => Promise<void>;
  onPing: (server: LauncherServerProfile) => Promise<void>;
  onOpenFolder: () => void;
}): JSX.Element {
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">{props.title}</h3>
      <div className="grid gap-2 sm:grid-cols-2">
        {props.servers.map((server) => (
          <ServerCard key={server.id} server={server} selected={props.selectedId === server.id} busy={props.busyId === server.id} status={props.statuses[server.id]} t={props.t} text={props.text} onSelect={props.onSelect} onAction={props.onAction} onPing={props.onPing} onOpenFolder={props.onOpenFolder} />
        ))}
      </div>
    </div>
  );
}

function ServerCard(props: {
  server: LauncherServerProfile;
  selected: boolean;
  busy: boolean;
  status?: MinecraftServerStatus | null;
  t: ReturnType<typeof getMessages>;
  text: ReturnType<typeof getServerMessages>;
  onSelect: (id: string) => void;
  onAction: (server: LauncherServerProfile, action: "copy" | "delete") => Promise<void>;
  onPing: (server: LauncherServerProfile) => Promise<void>;
  onOpenFolder: () => void;
}): JSX.Element {
  return (
    <article className={`flex min-w-0 items-center gap-3 rounded-xl border p-3 transition ${
      props.selected ? "border-emerald-400/50 bg-emerald-500/[0.08]" : "border-white/10 bg-white/[0.03]"
    }`}>
      <button type="button" onClick={() => props.onSelect(props.selected ? "" : props.server.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-black/30 text-emerald-300"><Server className="h-4 w-4" /></span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-white">{props.server.name}</span>
          <span className="block truncate text-[11px] text-slate-400">{props.server.address}{props.server.port === 25565 ? "" : `:${props.server.port}`}</span>
          {props.server.requiredMcVersion && <span className="block text-[10px] text-slate-500">Minecraft {props.server.requiredMcVersion}</span>}
          <span className={`mt-1 block truncate text-[10px] ${props.status?.online ? "text-emerald-300" : "text-slate-500"}`}>
            {props.status === null || props.status === undefined
              ? props.text.checking
              : props.status.online
                ? `${props.text.online} · ${props.status.latencyMs ?? 0} ms${props.status.playersOnline === undefined ? "" : ` · ${props.status.playersOnline}/${props.status.playersMax ?? "?"}`}`
                : `${props.text.offline} · ${props.status.error ?? props.text.noResponse}`}
          </span>
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-0.5">
        <ActionButton label={props.text.refresh} disabled={props.busy} onClick={() => void props.onPing(props.server)}><RefreshCw /></ActionButton>
        <ActionButton label={props.t.copy} onClick={() => void props.onAction(props.server, "copy")}><Copy /></ActionButton>
        <ActionButton label={props.t.openFolder} onClick={props.onOpenFolder}><FolderOpen /></ActionButton>
        <ActionButton label={props.t.delete} disabled={props.busy} onClick={() => void props.onAction(props.server, "delete")}><Trash2 /></ActionButton>
      </div>
    </article>
  );
}

function ActionButton(props: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}): JSX.Element {
  return (
    <button type="button" title={props.label} aria-label={props.label} disabled={props.disabled} onClick={props.onClick} className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40">
      {props.children}
    </button>
  );
}

function FormField(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}): JSX.Element {
  return (
    <label className="block min-w-0 text-[11px] text-slate-400">
      {props.label}
      <input
        type={props.type ?? "text"}
        required={props.required}
        min={props.type === "number" ? 1 : undefined}
        max={props.type === "number" ? 65535 : undefined}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        placeholder={props.placeholder}
        className="mt-1 block w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400/50"
      />
    </label>
  );
}
