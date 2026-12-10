import { useEffect, useState } from "react";
import { Play, RefreshCw, Sparkles } from "lucide-react";

export const HomeView: React.FC = () => {
  const [instances, setInstances] = useState<LauncherInstance[]>([]);
  const [servers, setServers] = useState<LauncherServerProfile[]>([]);
  const [selectedInstanceId, setSelectedInstanceId] = useState("");
  const [selectedServerId, setSelectedServerId] = useState("");
  const [directJoin, setDirectJoin] = useState(true);
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([window.solkair.getInstances(), window.solkair.getServerProfiles()])
      .then(([nextInstances, nextServers]) => {
        if (!active) return;
        setInstances(nextInstances);
        setServers(nextServers);
        if (nextInstances.length > 0) setSelectedInstanceId(nextInstances[0].id);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Could not load launcher data.");
      });

    return () => {
      active = false;
    };
  }, []);

  const activeInstance = instances.find((instance) => instance.id === selectedInstanceId);
  const activeServer = servers.find((server) => server.id === selectedServerId);
  const versionMismatch = Boolean(
    activeInstance &&
      activeServer?.required_mc_version &&
      activeInstance.mc_version !== activeServer.required_mc_version
  );

  const handleLaunch = async (): Promise<void> => {
    if (!selectedInstanceId || launching) return;
    setLaunching(true);
    setError(null);
    try {
      await window.solkair.launchGame(
        selectedInstanceId,
        directJoin && selectedServerId ? selectedServerId : undefined
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not launch the game.");
    } finally {
      setLaunching(false);
    }
  };

  return (
    <main
      className="relative flex min-h-screen flex-col justify-between bg-cover bg-center p-8 text-gray-100"
      style={{
        backgroundImage:
          "radial-gradient(ellipse at 75% 15%, #1e2430 0, transparent 45%), linear-gradient(to top, #0d0f12, #151921)"
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 rounded-lg border border-[#2a3140] bg-[#151921]/90 px-4 py-2">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <span className="text-sm font-medium">
            Solkair Client v1.4.2{activeInstance ? ` (${activeInstance.modloader})` : ""}
          </span>
          <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300">
            Up to date
          </span>
        </div>
      </div>

      <section className="rounded-xl border border-[#2a3140] bg-[#151921]/95 p-6 shadow-2xl backdrop-blur-md">
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200"
          >
            {error}
          </p>
        )}

        {versionMismatch && activeInstance && activeServer && (
          <p className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-300">
            Server <strong>{activeServer.name}</strong> expects Minecraft{" "}
            <strong>{activeServer.required_mc_version}</strong>, but the selected instance uses{" "}
            <strong>{activeInstance.mc_version}</strong>.
          </p>
        )}

        <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-3">
          <div>
            <label
              htmlFor="client-instance"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-400"
            >
              Client Instance
            </label>
            <select
              id="client-instance"
              value={selectedInstanceId}
              onChange={(event) => setSelectedInstanceId(event.target.value)}
              className="w-full rounded-lg border border-[#2a3140] bg-[#0d0f12] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option value="" disabled>
                {instances.length ? "Select an instance" : "No instances available"}
              </option>
              {instances.map((instance) => (
                <option key={instance.id} value={instance.id}>
                  {instance.name} ({instance.mc_version} • {instance.modloader})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="target-server"
                className="text-xs font-semibold uppercase tracking-wider text-gray-400"
              >
                Target Server (Optional)
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-gray-300">
                <input
                  type="checkbox"
                  checked={directJoin}
                  onChange={(event) => setDirectJoin(event.target.checked)}
                  className="accent-emerald-500"
                />
                Direct Join
              </label>
            </div>
            <select
              id="target-server"
              value={selectedServerId}
              onChange={(event) => {
                const serverId = event.target.value;
                setSelectedServerId(serverId);
                const server = servers.find((item) => item.id === serverId);
                if (server?.instance_id) setSelectedInstanceId(server.instance_id);
              }}
              className="w-full rounded-lg border border-[#2a3140] bg-[#0d0f12] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option value="">Main Menu (No Server)</option>
              {servers.map((server) => (
                <option key={server.id} value={server.id}>
                  {server.name} ({server.address})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => void handleLaunch()}
            disabled={launching || !selectedInstanceId}
            className="flex items-center justify-center gap-3 rounded-lg bg-emerald-500 px-8 py-3 font-bold text-gray-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {launching ? (
              <RefreshCw className="h-5 w-5 animate-spin" />
            ) : (
              <Play className="h-5 w-5 fill-current" />
            )}
            <span>
              {launching
                ? "LAUNCHING..."
                : directJoin && selectedServerId
                  ? "PLAY SERVER"
                  : "PLAY"}
            </span>
          </button>
        </div>
      </section>
    </main>
  );
};