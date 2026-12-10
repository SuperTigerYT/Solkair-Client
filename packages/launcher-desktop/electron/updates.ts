import type { AppUpdater } from "electron-updater";

export type UpdateStatus = "unconfigured" | "idle" | "checking" | "current" | "available" | "downloading" | "ready" | "error";
export interface UpdateSnapshot {
  status: UpdateStatus;
  version: string | null;
  error: string | null;
}

type Updater = Pick<AppUpdater, "checkForUpdates" | "downloadUpdate" | "quitAndInstall">;

export class UpdateService {
  private snapshot: UpdateSnapshot;
  private listener: ((snapshot: UpdateSnapshot) => void) | undefined;

  constructor(private readonly updater: Updater | null, configurationError: string | null = null) {
    this.snapshot = { status: updater ? "idle" : "unconfigured", version: null, error: configurationError };
  }

  getSnapshot(): UpdateSnapshot { return { ...this.snapshot }; }
  subscribe(listener: (snapshot: UpdateSnapshot) => void): void { this.listener = listener; }

  async check(): Promise<void> {
    if (!this.updater) throw new Error("Updates are not configured for this installation.");
    if (["checking", "downloading", "ready"].includes(this.snapshot.status)) {
      throw new Error("An update operation is already in progress.");
    }
    this.update({ status: "checking", version: null, error: null });
    try {
      const result = await this.updater.checkForUpdates();
      if (!result) throw new Error("The updater could not check for updates.");
      this.update({ status: result.isUpdateAvailable ? "available" : "current", version: result.updateInfo.version, error: null });
    } catch (error) {
      this.fail(error);
      throw error;
    }
  }

  async download(): Promise<void> {
    if (!this.updater || this.snapshot.status !== "available") throw new Error("No update is available to download.");
    this.update({ ...this.snapshot, status: "downloading", error: null });
    try {
      const files = await this.updater.downloadUpdate();
      if (files.length === 0) throw new Error("The updater did not download an installer.");
      this.update({ ...this.snapshot, status: "ready" });
    } catch (error) {
      this.fail(error);
      throw error;
    }
  }

  install(): void {
    if (!this.updater || this.snapshot.status !== "ready") throw new Error("No update is ready to install.");
    this.updater.quitAndInstall(false, true);
  }

  private fail(error: unknown): void {
    this.update({ ...this.snapshot, status: "error", error: error instanceof Error ? error.message : "Update failed." });
  }
  private update(snapshot: UpdateSnapshot): void {
    this.snapshot = snapshot;
    this.listener?.(this.getSnapshot());
  }
}
