import { io, type Socket } from "socket.io-client";
import type { ActiveAccount, MinecraftSession } from "@solkair/launcher-core";
import { parseMinecraftServerAddress } from "./minecraftServerAddress";

export type PresenceConnectionStatus = "disabled" | "connecting" | "connected" | "disconnected";
export interface ServerTarget { address: string; port: number; name: string }
export interface PresenceUser {
  userId: string;
  username: string;
  status: "online" | "idle" | "do_not_disturb";
  activity: string;
  server: string | null;
  lastSeen: number;
}
export interface IncomingFriendRequest { userId: string; username: string; createdAt: number }
export interface PresenceSnapshot {
  status: PresenceConnectionStatus;
  users: PresenceUser[];
  friendIds: string[];
  blockedIds: string[] | null;
  incomingRequests: IncomingFriendRequest[];
  error: string | null;
  shareServer: boolean;
}
export interface FriendAlert { userId: string; username: string; kind: "online" | "server" | "request"; server: ServerTarget | null }
export type PlayerNumberListener = (playerNumber: number) => void;

const DEFAULT_URL = "https://solkairclient-e9f4h2gdepc8f9f0.westus3-01.azurewebsites.net";
type PendingOperation = {
  event: "friends:request:sent" | "friends:updated" | "friends:block:done" | "friends:unblock:done";
  matches: (value: unknown) => boolean;
  resolve: () => void;
  reject: (error: Error) => void;
  timeout: NodeJS.Timeout;
};

export class PresenceService {
  private socket: Socket | undefined;
  private retryTimer: NodeJS.Timeout | undefined;
  private generation = 0;
  private attempts = 0;
  private account: ActiveAccount | null = null;
  private listener: ((snapshot: PresenceSnapshot) => void) | undefined;
  private alertListener: ((alert: FriendAlert) => void) | undefined;
  private pending: PendingOperation | undefined;
  private serverTarget: ServerTarget | null = null;
  private incomingRequestIds = new Set<string>();
  private playerNumberListener: PlayerNumberListener | undefined;
  private snapshotValue: PresenceSnapshot = {
    status: "disabled", users: [], friendIds: [], blockedIds: null, incomingRequests: [], error: null, shareServer: false,
  };

  constructor(
    private readonly refresh: (uuid: string) => Promise<MinecraftSession>,
    private readonly fetcher: typeof fetch = fetch,
    private readonly serviceUrl: string = process.env.SOLKAIR_PRESENCE_URL?.trim() || DEFAULT_URL,
    private readonly createSocket: typeof io = io
  ) {}

  getSnapshot(): PresenceSnapshot {
    return { ...this.snapshotValue, users: [...this.snapshotValue.users], friendIds: [...this.snapshotValue.friendIds], blockedIds: this.snapshotValue.blockedIds && [...this.snapshotValue.blockedIds], incomingRequests: [...this.snapshotValue.incomingRequests] };
  }
  subscribe(listener: (snapshot: PresenceSnapshot) => void): () => void {
    this.listener = listener;
    return () => { if (this.listener === listener) this.listener = undefined; };
  }
  onAlert(listener: (alert: FriendAlert) => void): void { this.alertListener = listener; }
  onPlayerNumber(listener: PlayerNumberListener): void { this.playerNumberListener = listener; }

  setAccount(account: ActiveAccount | null): void {
    this.stop();
    this.account = account;
    if (!account) {
      this.update({ status: "disabled", error: null });
      return;
    }
    if (account.isDevTestProfile) {
      this.update({ status: "disabled", error: "Sign in with a Minecraft account to use friends." });
      return;
    }
    this.update({ status: "connecting", error: null });
    void this.connect(this.generation, account);
  }

  private async connect(generation: number, account: ActiveAccount): Promise<void> {
    try {
      const base = new URL(this.serviceUrl);
      if (base.username || base.password || base.search || base.hash ||
          (base.protocol !== "https:" && !(base.protocol === "http:" && ["localhost", "127.0.0.1"].includes(base.hostname)))) {
        throw new Error("Friends service must use HTTPS.");
      }
      const session = await this.refresh(account.uuid);
      if (generation !== this.generation) return;
      const challengeResponse = await this.fetcher(new URL("/auth/challenge", base), {
        method: "POST", signal: AbortSignal.timeout(15000), redirect: "error",
      });
      if (!challengeResponse.ok) throw new Error(`Friends authentication challenge failed (HTTP ${challengeResponse.status}).`);
      const body: unknown = await challengeResponse.json();
      if (!isRecord(body) || typeof body.challenge !== "string" || !/^[a-f0-9]{40}$/.test(body.challenge)) {
        throw new Error("Friends service returned an invalid challenge.");
      }
      if (generation !== this.generation) return;
      const joinResponse = await this.fetcher("https://sessionserver.mojang.com/session/minecraft/join", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken: session.mcAccessToken, selectedProfile: session.uuid.replace(/-/g, ""), serverId: body.challenge }),
        signal: AbortSignal.timeout(15000), redirect: "error",
      });
      if (!joinResponse.ok) throw new Error(`Minecraft session verification failed (HTTP ${joinResponse.status}).`);
      if (generation !== this.generation) return;
      const socket = this.createSocket(base.origin, {
        autoConnect: false, reconnection: false, timeout: 10000,
        auth: { username: session.username, challenge: body.challenge },
      });
      this.socket = socket;
      socket.on("connect", () => {
        if (generation !== this.generation) return;
        this.attempts = 0;
        this.update({ status: "connected", error: null });
        this.publishTarget();
        socket.emit("identity:register", {}, (value: unknown) => {
          if (!isRecord(value) || typeof value.playerNumber !== "number" ||
              !Number.isInteger(value.playerNumber) || value.playerNumber < 1) return;
          this.playerNumberListener?.(value.playerNumber);
        });
      });
      socket.on("connect_error", (error: Error) => this.connectionLost(generation, account, error.message));
      socket.on("disconnect", () => this.connectionLost(generation, account, "Friends service disconnected."));
      socket.on("presence:list", (value: unknown) => this.update({ users: readUsers(value) }));
      socket.on("friends:updated", (value: unknown) => {
        if (!isRecord(value)) return;
        const incomingRequests = readRequests(value.incomingRequests);
        for (const request of incomingRequests) {
          if (!this.incomingRequestIds.has(request.userId)) {
            this.alertListener?.({ userId: request.userId, username: request.username, kind: "request", server: null });
          }
        }
        this.incomingRequestIds = new Set(incomingRequests.map((request) => request.userId));
        this.update({ friendIds: readIds(value.friendIds), incomingRequests,
          blockedIds: Array.isArray(value.blockedIds) ? readIds(value.blockedIds) : null });
        this.completeOperation("friends:updated", value);
      });
      socket.on("friends:request:sent", (value: unknown) => this.completeOperation("friends:request:sent", value));
      socket.on("friends:block:done", (value: unknown) => this.completeOperation("friends:block:done", value));
      socket.on("friends:unblock:done", (value: unknown) => this.completeOperation("friends:unblock:done", value));
      socket.on("presence:error", (value: unknown) => {
        const message = typeof value === "string" ? value : "Friends service rejected the request.";
        this.failOperation(message);
        this.update({ error: message });
      });
      socket.on("friend:online", (value: unknown) => this.alert(value, "online"));
      socket.on("presence:server_changed", (value: unknown) => this.alert(value, "server"));
      socket.connect();
    } catch (error) {
      this.connectionLost(generation, account, error instanceof Error ? error.message : "Could not connect to friends.");
    }
  }

  private connectionLost(generation: number, account: ActiveAccount, message: string): void {
    if (generation !== this.generation || this.retryTimer) return;
    this.socket?.removeAllListeners();
    this.socket?.disconnect();
    this.socket = undefined;
    this.failOperation("Friends connection was lost.");
    this.update({ status: "disconnected", users: [], friendIds: [], blockedIds: null, incomingRequests: [], error: message });
    const delay = Math.min(30000, 2000 * 2 ** Math.min(this.attempts++, 4));
    this.retryTimer = setTimeout(() => {
      this.retryTimer = undefined;
      if (generation !== this.generation) return;
      this.update({ status: "connecting" });
      void this.connect(generation, account);
    }, delay);
  }

  requestFriend(toUserId: string): Promise<void> {
    return this.operation("friends:request", { toUserId }, "friends:request:sent", (value) =>
      isRecord(value) && typeof value.toUserId === "string" &&
      value.toUserId.replace(/-/g, "").toLowerCase() === toUserId.replace(/-/g, "").toLowerCase());
  }
  requestFriendByUsername(toUsername: string): Promise<void> {
    return this.operation("friends:request", { toUsername }, "friends:request:sent", () => true);
  }
  respondToFriendRequest(fromUserId: string, accept: boolean): Promise<void> {
    return this.operation("friends:respond", { fromUserId, accept }, "friends:updated", (value) =>
      isRecord(value) && !readRequests(value.incomingRequests).some((item) => item.userId === fromUserId) &&
      (!accept || readIds(value.friendIds).includes(fromUserId)));
  }
  removeFriend(targetUserId: string): Promise<void> {
    return this.operation("friends:remove", { targetUserId }, "friends:updated", (value) =>
      isRecord(value) && !readIds(value.friendIds).includes(targetUserId));
  }
  blockFriend(targetUserId: string, blocked: boolean): Promise<void> {
    if (this.snapshotValue.blockedIds === null) {
      return Promise.reject(new Error("The friends service does not support blocking yet."));
    }
    const normalized = targetUserId.replace(/-/g, "").toLowerCase();
    return this.operation(blocked ? "friends:block" : "friends:unblock", { targetUserId },
      blocked ? "friends:block:done" : "friends:unblock:done",
      (value) => isRecord(value) && value.targetUserId === normalized);
  }

  setShareServer(enabled: boolean): void {
    if (!enabled) this.serverTarget = null;
    this.update({ shareServer: enabled });
    this.publishTarget();
  }
  setServerTarget(target: ServerTarget | null): void {
    this.serverTarget = target;
    this.publishTarget();
  }
  disconnect(): void {
    this.stop();
    this.account = null;
    this.update({ status: "disabled", error: null, shareServer: false });
  }

  private publishTarget(): void {
    if (this.socket?.connected) this.socket.emit("presence:update", {
      serverTarget: this.snapshotValue.shareServer ? this.serverTarget : null,
    });
  }
  private operation(event: string, payload: object, response: PendingOperation["event"], matches: PendingOperation["matches"]): Promise<void> {
    if (!this.socket?.connected) return Promise.reject(new Error("Connect to the friends service first."));
    if (this.pending) return Promise.reject(new Error("Another friend request is in progress."));
    return new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => this.failOperation("Friends service did not confirm the operation."), 15000);
      this.pending = { event: response, matches, resolve, reject, timeout };
      this.socket!.emit(event, payload);
    });
  }
  private completeOperation(event: PendingOperation["event"], value: unknown): void {
    if (!this.pending || this.pending.event !== event || !this.pending.matches(value)) return;
    const pending = this.pending;
    this.pending = undefined;
    clearTimeout(pending.timeout);
    pending.resolve();
  }
  private failOperation(message: string): void {
    if (!this.pending) return;
    const pending = this.pending;
    this.pending = undefined;
    clearTimeout(pending.timeout);
    pending.reject(new Error(message));
  }
  private alert(value: unknown, kind: FriendAlert["kind"]): void {
    if (!isRecord(value) || typeof value.userId !== "string" || typeof value.username !== "string" ||
        !this.snapshotValue.friendIds.includes(value.userId)) return;
    const server = kind === "server" ? readTarget(value.server) : null;
    this.alertListener?.({ userId: value.userId, username: value.username, kind, server });
  }
  private update(patch: Partial<PresenceSnapshot>): void {
    this.snapshotValue = { ...this.snapshotValue, ...patch };
    this.listener?.(this.getSnapshot());
  }
  private stop(): void {
    this.generation += 1;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = undefined;
    this.socket?.removeAllListeners();
    this.socket?.disconnect();
    this.socket = undefined;
    this.failOperation("Friends connection was closed.");
    this.attempts = 0;
    this.serverTarget = null;
    this.incomingRequestIds.clear();
    this.update({ users: [], friendIds: [], blockedIds: null, incomingRequests: [], shareServer: false });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readIds(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}
function readTarget(value: unknown): ServerTarget | null {
  if (!isRecord(value) || typeof value.address !== "string" || !Number.isInteger(value.port) ||
      typeof value.port !== "number" || typeof value.name !== "string" || value.name.length > 80) return null;
  try {
    const formatted = value.address.includes(":") ? `[${value.address}]:${value.port}` : `${value.address}:${value.port}`;
    const parsed = parseMinecraftServerAddress(formatted);
    return { ...parsed, name: value.name };
  } catch { return null; }
}
function readUsers(value: unknown): PresenceUser[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item) || typeof item.userId !== "string" || typeof item.username !== "string" ||
        (item.status !== "online" && item.status !== "idle" && item.status !== "do_not_disturb")) return [];
    const target = readTarget(item.serverTarget);
    const server = target ? `${target.address.includes(":") ? `[${target.address}]` : target.address}:${target.port}` : null;
    return [{ userId: item.userId, username: item.username, status: item.status,
      activity: typeof item.activity === "string" ? item.activity : "", server,
      lastSeen: typeof item.lastSeen === "number" ? item.lastSeen : 0 }];
  });
}
function readRequests(value: unknown): IncomingFriendRequest[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => isRecord(item) && typeof item.userId === "string"
    ? [{ userId: item.userId, username: typeof item.username === "string" ? item.username : "Player",
      createdAt: typeof item.createdAt === "number" ? item.createdAt : 0 }]
    : []);
}
