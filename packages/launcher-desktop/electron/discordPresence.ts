import { randomUUID } from "node:crypto";
import { connect, type Socket } from "node:net";
import os from "node:os";
import path from "node:path";

export type DiscordConnectionStatus = "not_configured" | "connecting" | "connected" | "unavailable";

export interface DiscordPresenceSnapshot {
  status: DiscordConnectionStatus;
  error: string | null;
}

type SnapshotListener = (snapshot: DiscordPresenceSnapshot) => void;

const RETRY_DELAY_MS = 15_000;
const MAX_RPC_FRAME_BYTES = 1_000_000;

export class DiscordPresenceService {
  private socket: Socket | undefined;
  private retryTimer: NodeJS.Timeout | undefined;
  private applicationId = "";
  private details = "In Solkair Launcher";
  private state = "Ready to play";
  private startedAt: number | undefined;
  private connected = false;
  private closed = false;
  private receiveBuffer = Buffer.alloc(0);
  private snapshot: DiscordPresenceSnapshot = {
    status: "not_configured",
    error: null,
  };
  private readonly listeners = new Set<SnapshotListener>();

  getSnapshot(): DiscordPresenceSnapshot {
    return { ...this.snapshot };
  }

  subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  setApplicationId(value: string): void {
    const applicationId = value.trim();
    if (applicationId && !/^\d{17,20}$/.test(applicationId)) {
      throw new Error("Discord Application ID must be a 17–20 digit ID.");
    }
    if (this.applicationId === applicationId) return;
    this.applicationId = applicationId;
    this.disconnectSocket();
    if (!applicationId) {
      this.updateSnapshot({ status: "not_configured", error: null });
      return;
    }
    this.connect();
  }

  setGameActivity(version?: string, server?: string | null): void {
    if (version) {
      this.details = `Playing Minecraft ${version}`;
      this.state = server ? `On ${server}` : "In a singleplayer world";
      this.startedAt = Date.now();
    } else {
      this.details = "In Solkair Launcher";
      this.state = "Ready to play";
      this.startedAt = undefined;
    }
    this.sendActivity();
  }

  close(): void {
    this.closed = true;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = undefined;
    this.disconnectSocket();
    this.updateSnapshot({
      status: this.applicationId ? "unavailable" : "not_configured",
      error: null,
    });
  }

  private connect(): void {
    if (this.closed || !this.applicationId || this.socket) return;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = undefined;
    this.updateSnapshot({ status: "connecting", error: null });
    const candidates = getDiscordIpcPaths();
    this.tryConnect(candidates, 0);
  }

  private tryConnect(paths: string[], index: number): void {
    if (this.closed || !this.applicationId || this.socket) return;
    if (index >= paths.length) {
      this.updateSnapshot({
        status: "unavailable",
        error: "Open the Discord desktop app to show Rich Presence.",
      });
      this.scheduleRetry();
      return;
    }
    const socket = connect(paths[index]);
    let settled = false;
    const fail = (): void => {
      if (settled) return;
      settled = true;
      socket.removeAllListeners();
      socket.destroy();
      this.tryConnect(paths, index + 1);
    };
    socket.once("connect", () => {
      settled = true;
      this.socket = socket;
      this.receiveBuffer = Buffer.alloc(0);
      socket.on("data", (chunk) => this.handleData(socket, chunk));
      socket.once("error", (error) => this.handleSocketFailure(socket, error));
      socket.once("close", () => this.handleSocketFailure(socket));
      this.sendFrame(0, { v: 1, client_id: this.applicationId });
      const readyTimeout = setTimeout(() => {
        if (this.socket === socket && !this.connected) {
          this.handleSocketFailure(socket, new Error("Discord RPC handshake timed out."));
        }
      }, 5000);
      readyTimeout.unref();
      socket.once("close", () => clearTimeout(readyTimeout));
    });
    socket.once("error", fail);
  }

  private handleData(socket: Socket, chunk: Buffer): void {
    if (this.socket !== socket) return;
    this.receiveBuffer = Buffer.concat([this.receiveBuffer, chunk]);
    while (this.receiveBuffer.length >= 8) {
      const opcode = this.receiveBuffer.readUInt32LE(0);
      const payloadLength = this.receiveBuffer.readUInt32LE(4);
      if (payloadLength > MAX_RPC_FRAME_BYTES) {
        this.handleSocketFailure(socket, new Error("Discord RPC sent an oversized frame."));
        return;
      }
      if (this.receiveBuffer.length < payloadLength + 8) return;
      const payload = this.receiveBuffer.subarray(8, payloadLength + 8);
      this.receiveBuffer = this.receiveBuffer.subarray(payloadLength + 8);
      if (opcode === 2) {
        this.handleSocketFailure(socket, new Error("Discord closed the Rich Presence connection."));
        return;
      }
      if (opcode === 3) {
        this.sendFrame(4, payload);
        continue;
      }
      if (opcode !== 1) continue;
      try {
        const message = JSON.parse(payload.toString("utf8")) as {
          evt?: unknown;
          data?: { code?: unknown; message?: unknown };
        };
        if (message.evt === "READY") {
          this.connected = true;
          this.updateSnapshot({ status: "connected", error: null });
          this.sendActivity();
        } else if (message.evt === "ERROR") {
          const error = message.data?.message;
          this.updateSnapshot({
            status: "unavailable",
            error: typeof error === "string" ? error : "Discord rejected the Rich Presence update.",
          });
        }
      } catch {
        this.handleSocketFailure(socket, new Error("Discord returned invalid RPC data."));
        return;
      }
    }
  }

  private sendActivity(): void {
    if (!this.socket || !this.connected) return;
    this.sendFrame(1, {
      cmd: "SET_ACTIVITY",
      args: {
        pid: process.pid,
        activity: {
          type: 0,
          details: this.details,
          state: this.state,
          ...(this.startedAt
            ? { timestamps: { start: Math.floor(this.startedAt / 1000) } }
            : {}),
        },
      },
      nonce: randomUUID(),
    });
  }

  private sendFrame(opcode: number, value: unknown): void {
    if (!this.socket || this.socket.destroyed) return;
    const payload = Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value));
    const frame = Buffer.allocUnsafe(payload.length + 8);
    frame.writeUInt32LE(opcode, 0);
    frame.writeUInt32LE(payload.length, 4);
    payload.copy(frame, 8);
    this.socket.write(frame);
  }

  private handleSocketFailure(socket: Socket, error?: Error): void {
    if (this.socket !== socket) return;
    this.socket = undefined;
    this.connected = false;
    socket.removeAllListeners();
    socket.destroy();
    if (this.applicationId && !this.closed) {
      this.updateSnapshot({
        status: "unavailable",
        error: error?.message ?? "Discord desktop app disconnected.",
      });
      this.scheduleRetry();
    }
  }

  private scheduleRetry(): void {
    if (this.retryTimer || this.closed || !this.applicationId) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = undefined;
      this.connect();
    }, RETRY_DELAY_MS);
    this.retryTimer.unref();
  }

  private disconnectSocket(): void {
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = undefined;
    const socket = this.socket;
    this.socket = undefined;
    this.connected = false;
    if (socket) {
      socket.removeAllListeners();
      socket.destroy();
    }
  }

  private updateSnapshot(snapshot: DiscordPresenceSnapshot): void {
    this.snapshot = snapshot;
    for (const listener of this.listeners) listener(this.getSnapshot());
  }
}

function getDiscordIpcPaths(): string[] {
  if (process.platform === "win32") {
    return Array.from({ length: 10 }, (_, index) => `\\\\?\\pipe\\discord-ipc-${index}`);
  }
  const paths = Array.from({ length: 10 }, (_, index) => `/tmp/discord-ipc-${index}`);
  if (process.platform === "linux") {
    const runtimeDirectory = process.env.XDG_RUNTIME_DIR || path.join("/run/user", String(process.getuid?.() ?? ""));
    paths.unshift(...Array.from({ length: 10 }, (_, index) =>
      path.join(runtimeDirectory, `discord-ipc-${index}`)
    ));
  }
  if (process.platform === "darwin") {
    paths.unshift(...Array.from({ length: 10 }, (_, index) =>
      path.join(os.homedir(), "Library", "Application Support", "discord", `discord-ipc-${index}`)
    ));
  }
  return paths;
}
