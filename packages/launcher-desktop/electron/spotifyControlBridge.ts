import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { SpotifyControl, SpotifyPlaybackSnapshot, SpotifyService } from "./spotify";
import type { FriendAlert } from "./presence";
import { parseMinecraftServerAddress } from "./minecraftServerAddress";

interface BridgeFriendEvent {
  id: string;
  type: "friend:online" | "friend:request:incoming" | "presence:server_changed";
  userId: string;
  username: string;
  message: string;
}

interface QueuedFriendAlert {
  message: string;
  event?: BridgeFriendEvent;
}

const MAX_REQUEST_BYTES = 1024;
const ALLOWED_CONTROLS = new Set<SpotifyControl>([
  "toggle",
  "play",
  "pause",
  "next",
  "previous",
]);

export class SpotifyControlBridge {
  private readonly server: Server;
  private readonly token = randomBytes(32).toString("base64url");
  private port: number | undefined;
  private readonly friendAlerts: QueuedFriendAlert[] = [];
  private alertsRevision = 0;
  private sharing = false;
  private sharingRevision = 0;

  constructor(
    private readonly spotify: SpotifyService,
    private readonly sharingEnabled: () => boolean = () => false,
    private readonly onServerChange: (server: { address: string; port: number; name: string } | null) => void = () => {}
  ) {
    this.server = createServer((request, response) => {
      void this.handleRequest(request, response);
    });
    this.server.on("clientError", (_error, socket) => {
      socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
    });
  }

  async listen(): Promise<void> {
    if (this.port !== undefined) return;
    await new Promise<void>((resolve, reject) => {
      const onError = (error: Error): void => reject(error);
      this.server.once("error", onError);
      this.server.listen(0, "127.0.0.1", () => {
        this.server.removeListener("error", onError);
        const address = this.server.address();
        if (!address || typeof address === "string") {
          reject(new Error("Could not start the local Spotify control bridge."));
          return;
        }
        this.port = address.port;
        resolve();
      });
    });
  }

  getJvmArguments(): string[] {
    if (this.port === undefined) {
      throw new Error("The local Spotify control bridge is not running.");
    }
    return [
      `-Dsolkair.spotify.bridge.port=${this.port}`,
      `-Dsolkair.spotify.bridge.token=${this.token}`,
    ];
  }

  close(): void {
    if (this.server.listening) this.server.close();
    this.port = undefined;
  }

  queueFriendAlert(message: string, alert?: FriendAlert): void {
    const clippedMessage = message.slice(0, 160);
    const event: BridgeFriendEvent | undefined = alert ? {
      id: randomUUID(),
      type: alert.kind === "online" ? "friend:online" : alert.kind === "request" ? "friend:request:incoming" : "presence:server_changed",
      userId: alert.userId,
      username: alert.username,
      message: clippedMessage,
    } : undefined;
    this.friendAlerts.push({ message: clippedMessage, ...(event ? { event } : {}) });
    if (this.friendAlerts.length > 20) this.friendAlerts.shift();
  }

  clearFriendAlerts(): void {
    this.friendAlerts.length = 0;
    this.alertsRevision++;
  }

  sharingChanged(enabled: boolean): void {
    if (this.sharing !== enabled) {
      this.sharing = enabled;
      this.sharingRevision++;
    }
  }

  private async handleRequest(
    request: import("node:http").IncomingMessage,
    response: import("node:http").ServerResponse
  ): Promise<void> {
    const remoteAddress = request.socket.remoteAddress;
    if (remoteAddress !== "127.0.0.1" && remoteAddress !== "::ffff:127.0.0.1") {
      this.sendJson(response, 403, { error: "Loopback requests only." });
      return;
    }
    if (!this.authorized(request.headers.authorization)) {
      this.sendJson(response, 401, { error: "Invalid launcher bridge token." });
      return;
    }
    if (request.method === "GET" && request.url === "/friends/state") {
      const alerts = this.friendAlerts.splice(0);
      this.sendJson(response, 200, {
        shareServer: this.sharingEnabled(),
        sharingRevision: this.sharingRevision,
        alertsRevision: this.alertsRevision,
        alerts: alerts.map((alert) => alert.message),
        events: alerts.flatMap((alert) => alert.event ? [alert.event] : []),
      });
      return;
    }
    if (request.method === "POST" && request.url === "/friends/server") {
      if (!this.sharingEnabled()) {
        this.sendJson(response, 403, { error: "Server sharing is disabled." });
        return;
      }
      try {
        const body = await readRequestBody(request);
        if (body.address === null) {
          this.onServerChange(null);
        } else {
          if (typeof body.address !== "string") throw new Error("Invalid Minecraft server address.");
          const target = parseMinecraftServerAddress(body.address);
          this.onServerChange({ ...target, name: "" });
        }
        this.sendJson(response, 200, { ok: true });
      } catch (error) {
        this.sendJson(response, 400, { error: error instanceof Error ? error.message : "Invalid server." });
      }
      return;
    }
    if (request.method === "GET" && request.url === "/spotify/state") {
      this.sendJson(response, 200, this.spotify.getSnapshot());
      return;
    }
    if (request.method !== "POST" || request.url !== "/spotify/control") {
      this.sendJson(response, 404, { error: "Not found." });
      return;
    }

    try {
      const body = await readRequestBody(request);
      const action = body.action;
      if (typeof action !== "string" || !ALLOWED_CONTROLS.has(action as SpotifyControl)) {
        this.sendJson(response, 400, { error: "Unsupported Spotify control." });
        return;
      }
      await this.spotify.control(action as SpotifyControl);
      this.sendJson(response, 200, this.spotify.getSnapshot());
    } catch (error) {
      this.sendJson(response, 400, {
        error: error instanceof Error ? error.message : "Could not control Spotify playback.",
      });
    }
  }

  private authorized(value: string | undefined): boolean {
    if (!value?.startsWith("Bearer ")) return false;
    const supplied = Buffer.from(value.slice(7));
    const expected = Buffer.from(this.token);
    return supplied.length === expected.length && timingSafeEqual(supplied, expected);
  }

  private sendJson(
    response: import("node:http").ServerResponse,
    status: number,
    value: SpotifyPlaybackSnapshot | { error: string } | { shareServer: boolean; sharingRevision: number; alertsRevision: number; alerts: string[]; events: BridgeFriendEvent[] } | { ok: boolean }
  ): void {
    const body = JSON.stringify(value);
    response.writeHead(status, {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": Buffer.byteLength(body),
    });
    response.end(body);
  }
}

async function readRequestBody(
  request: import("node:http").IncomingMessage
): Promise<Record<string, unknown>> {
  let length = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    length += buffer.length;
    if (length > MAX_REQUEST_BYTES) throw new Error("Spotify control request is too large.");
    chunks.push(buffer);
  }
  let value: unknown;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new Error("Spotify control request must contain valid JSON.");
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Spotify control request must be an object.");
  }
  return value as Record<string, unknown>;
}
