import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type Server } from "node:http";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import type { SafeStorage } from "electron";
import { isSpotifyPlaylistId } from "./spotifyPlaylists";

const SPOTIFY_AUTH_URL = "https://accounts.spotify.com/authorize";
const SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";
const SPOTIFY_API_URL = "https://api.spotify.com/v1";
const SPOTIFY_CALLBACK_PORT = 43821;
const SPOTIFY_REDIRECT_URI = `http://127.0.0.1:${SPOTIFY_CALLBACK_PORT}/callback`;
const SPOTIFY_REQUEST_TIMEOUT_MS = 15_000;
const SPOTIFY_SCOPES = [
  "user-read-currently-playing",
  "user-modify-playback-state",
];
const POLL_INTERVAL_MS = 8_000;

export type SpotifyControl = "toggle" | "play" | "pause" | "next" | "previous";
export type PlaylistConfirmation = "confirmed" | "unconfirmed";

export interface SpotifyPlaybackSnapshot {
  configured: boolean;
  connected: boolean;
  isPlaying: boolean;
  trackName: string | null;
  artists: string[];
  album: string | null;
  progressMs: number;
  durationMs: number;
  error: string | null;
}

interface SpotifyTokens {
  clientId: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

type SnapshotListener = (snapshot: SpotifyPlaybackSnapshot) => void;

interface LoopbackCallback {
  redirectUri: string;
  code: Promise<string>;
  close: () => Promise<void>;
}

export class SpotifyService {
  private clientId = "";
  private tokens: SpotifyTokens | undefined;
  private pollTimer: NodeJS.Timeout | undefined;
  private pollInProgress = false;
  private connecting = false;
  private snapshot: SpotifyPlaybackSnapshot = emptySnapshot(false);
  private readonly listeners = new Set<SnapshotListener>();

  constructor(
    private readonly tokenPath: string,
    private readonly storage: SafeStorage,
    private readonly openExternal: (url: string) => Promise<void>
  ) {}

  getSnapshot(): SpotifyPlaybackSnapshot {
    return { ...this.snapshot, artists: [...this.snapshot.artists] };
  }

  subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  async initialize(clientId: string): Promise<void> {
    this.clientId = clientId.trim();
    this.snapshot = emptySnapshot(Boolean(this.clientId));
    if (!this.clientId) {
      this.publish();
      return;
    }
    this.tokens = await this.readTokens();
    if (this.tokens?.clientId !== this.clientId) {
      this.tokens = undefined;
      await this.deleteTokenFile();
    }
    this.snapshot = emptySnapshot(Boolean(this.clientId));
    this.publish();
    if (this.tokens) {
      await this.refreshPlayback();
      this.startPolling();
    }
  }

  async setClientId(clientId: string): Promise<void> {
    const normalized = clientId.trim();
    if (normalized && !/^[A-Za-z0-9_-]{20,128}$/.test(normalized)) {
      throw new Error("Spotify Client ID format is invalid.");
    }
    if (normalized === this.clientId) return;
    this.stopPolling();
    this.tokens = undefined;
    await this.deleteTokenFile();
    this.clientId = normalized;
    this.snapshot = emptySnapshot(Boolean(normalized));
    this.publish();
  }

  async connect(): Promise<void> {
    if (!this.clientId) throw new Error("Spotify is not configured in the launcher.");
    if (!this.storage.isEncryptionAvailable()) {
      throw new Error("Secure credential storage is unavailable on this device.");
    }
    if (this.connecting) throw new Error("Spotify sign-in is already in progress.");
    this.connecting = true;
    this.updateSnapshot({ ...this.snapshot, error: null });
    let callback: LoopbackCallback | undefined;
    try {
      const state = randomBytes(32).toString("base64url");
      const verifier = randomBytes(32).toString("base64url");
      const challenge = createHash("sha256").update(verifier).digest("base64url");
      callback = await createLoopbackCallback(state);
      const authorizationUrl = new URL(SPOTIFY_AUTH_URL);
      authorizationUrl.search = new URLSearchParams({
        client_id: this.clientId,
        response_type: "code",
        redirect_uri: callback.redirectUri,
        scope: SPOTIFY_SCOPES.join(" "),
        state,
        code_challenge_method: "S256",
        code_challenge: challenge,
      }).toString();
      await this.openExternal(authorizationUrl.toString());
      const code = await callback.code;
      const response = await fetch(SPOTIFY_TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        signal: AbortSignal.timeout(SPOTIFY_REQUEST_TIMEOUT_MS),
        body: new URLSearchParams({
          client_id: this.clientId,
          grant_type: "authorization_code",
          code,
          redirect_uri: callback.redirectUri,
          code_verifier: verifier,
        }),
      });
      const tokenPayload = await readResponseJson(response, "Spotify authorization");
      if (!response.ok) throw spotifyError(tokenPayload, response.status, "Spotify authorization");
      this.tokens = readTokenPayload(tokenPayload, this.clientId);
      await this.writeTokens(this.tokens);
      await this.refreshPlayback();
      this.startPolling();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Spotify sign-in failed.";
      this.updateSnapshot({ ...this.snapshot, error: message });
      throw error;
    } finally {
      try {
        if (callback) await callback.close();
      } finally {
        this.connecting = false;
      }
    }
  }

  async disconnect(): Promise<void> {
    this.stopPolling();
    this.tokens = undefined;
    await this.deleteTokenFile();
    this.snapshot = emptySnapshot(Boolean(this.clientId));
    this.publish();
  }

  close(): void {
    this.stopPolling();
    this.listeners.clear();
  }

  async refreshPlayback(): Promise<SpotifyPlaybackSnapshot> {
    if (!this.tokens || this.pollInProgress) return this.getSnapshot();
    this.pollInProgress = true;
    try {
      let token = await this.getAccessToken();
      let response = await fetch(`${SPOTIFY_API_URL}/me/player/currently-playing`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(SPOTIFY_REQUEST_TIMEOUT_MS),
      });
      if (response.status === 401) {
        token = await this.refreshAccessToken();
        response = await fetch(`${SPOTIFY_API_URL}/me/player/currently-playing`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(SPOTIFY_REQUEST_TIMEOUT_MS),
        });
      }
      if (response.status === 204) {
        this.updateSnapshot({
          ...emptySnapshot(true),
          connected: true,
        });
        return this.getSnapshot();
      }
      const payload = await readResponseJson(response, "Spotify playback status");
      if (!response.ok) throw spotifyError(payload, response.status, "Spotify playback status");
      this.updateSnapshot(readPlayback(payload));
    } catch (error) {
      this.updateSnapshot({
        ...this.snapshot,
        configured: Boolean(this.clientId),
        connected: Boolean(this.tokens),
        error: error instanceof Error ? error.message : "Could not read Spotify playback.",
      });
    } finally {
      this.pollInProgress = false;
    }
    return this.getSnapshot();
  }

  async control(action: SpotifyControl): Promise<void> {
    if (!this.tokens) throw new Error("Connect your Spotify account first.");
    const operation: Record<SpotifyControl, { method: string; path: string }> = {
      toggle: this.snapshot.isPlaying
        ? { method: "PUT", path: "/me/player/pause" }
        : { method: "PUT", path: "/me/player/play" },
      play: { method: "PUT", path: "/me/player/play" },
      pause: { method: "PUT", path: "/me/player/pause" },
      next: { method: "POST", path: "/me/player/next" },
      previous: { method: "POST", path: "/me/player/previous" },
    };
    const { method, path } = operation[action];
    await this.sendPlayerCommand(method, path, `Spotify ${action}`);
  }

  async playPlaylist(id: string, shuffle = false): Promise<PlaylistConfirmation> {
    if (!isSpotifyPlaylistId(id)) throw new Error("Invalid Spotify playlist.");
    await this.sendPlayerCommand(
      "PUT",
      "/me/player/play",
      "Spotify playlist playback",
      JSON.stringify({ context_uri: `spotify:playlist:${id}` })
    );
    let confirmed: boolean;
    try {
      confirmed = await this.confirmPlaylistPlayback(id);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Could not read playback status.";
      throw new Error(`Spotify accepted the playlist request, but confirmation failed: ${detail}`);
    }
    if (!confirmed) return "unconfirmed";
    if (shuffle) {
      try {
        await this.sendPlayerCommand("PUT", "/me/player/shuffle?state=true", "Spotify shuffle");
      } catch (error) {
        const detail = error instanceof Error ? error.message : "Could not enable shuffle.";
        throw new Error(`The playlist started, but shuffle could not be enabled: ${detail}`);
      }
    }
    return "confirmed";
  }

  private async confirmPlaylistPlayback(id: string): Promise<boolean> {
    const expected = `spotify:playlist:${id}`;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (attempt > 0) await delay(500);
      let token = await this.getAccessToken();
      const request = (accessToken: string): Promise<Response> =>
        fetch(`${SPOTIFY_API_URL}/me/player/currently-playing`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: AbortSignal.timeout(SPOTIFY_REQUEST_TIMEOUT_MS),
        });
      let response = await request(token);
      if (response.status === 401) {
        token = await this.refreshAccessToken();
        response = await request(token);
      }
      if (response.status === 204) continue;
      const payload = await readResponseJson(response, "Spotify playback confirmation");
      if (!response.ok) throw spotifyError(payload, response.status, "Spotify playback confirmation");
      if (
        isRecord(payload) && payload.is_playing === true &&
        isRecord(payload.context) && payload.context.uri === expected
      ) return true;
    }
    return false;
  }

  private async sendPlayerCommand(method: string, path: string, label: string, body?: string): Promise<void> {
    if (!this.tokens) throw new Error("Connect your Spotify account first.");
    const request = (token: string): Promise<Response> => fetch(`${SPOTIFY_API_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body } : {}),
      signal: AbortSignal.timeout(SPOTIFY_REQUEST_TIMEOUT_MS),
    });
    let token = await this.getAccessToken();
    let response = await request(token);
    if (response.status === 401) {
      token = await this.refreshAccessToken();
      response = await request(token);
    }
    if (!response.ok && response.status !== 204) {
      const payload = await readResponseJson(response, label);
      const error = spotifyError(payload, response.status, label);
      this.updateSnapshot({ ...this.snapshot, error: error.message });
      throw error;
    }
    this.updateSnapshot({ ...this.snapshot, error: null });
    await delay(350);
    await this.refreshPlayback();
  }

  private async getAccessToken(): Promise<string> {
    if (!this.tokens) throw new Error("Connect your Spotify account first.");
    if (this.tokens.expiresAt > Date.now() + 60_000) return this.tokens.accessToken;
    return this.refreshAccessToken();
  }

  private async refreshAccessToken(): Promise<string> {
    if (!this.tokens) throw new Error("Connect your Spotify account first.");
    const response = await fetch(SPOTIFY_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(SPOTIFY_REQUEST_TIMEOUT_MS),
      body: new URLSearchParams({
        client_id: this.clientId,
        grant_type: "refresh_token",
        refresh_token: this.tokens.refreshToken,
      }),
    });
    const payload = await readResponseJson(response, "Spotify token refresh");
    if (!response.ok) {
      const error = spotifyError(payload, response.status, "Spotify token refresh");
      this.updateSnapshot({ ...this.snapshot, connected: false, error: error.message });
      throw error;
    }
    const refreshed = readTokenPayload(payload, this.clientId, this.tokens.refreshToken);
    this.tokens = refreshed;
    await this.writeTokens(refreshed);
    return refreshed.accessToken;
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => void this.refreshPlayback(), POLL_INTERVAL_MS);
    this.pollTimer.unref();
  }

  private stopPolling(): void {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = undefined;
  }

  private async readTokens(): Promise<SpotifyTokens | undefined> {
    if (!this.storage.isEncryptionAvailable()) return undefined;
    try {
      const encrypted = await readFile(this.tokenPath, "utf8");
      const plain = this.storage.decryptString(Buffer.from(encrypted, "base64"));
      return readStoredTokens(JSON.parse(plain) as unknown);
    } catch (error) {
      if (isMissingFile(error)) return undefined;
      throw new Error(
        `Could not read the encrypted Spotify session: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  private async writeTokens(tokens: SpotifyTokens): Promise<void> {
    await mkdir(path.dirname(this.tokenPath), { recursive: true });
    const encrypted = this.storage.encryptString(JSON.stringify(tokens)).toString("base64");
    await writeFile(this.tokenPath, encrypted, { encoding: "utf8", mode: 0o600 });
  }

  private async deleteTokenFile(): Promise<void> {
    try {
      await unlink(this.tokenPath);
    } catch (error) {
      if (!isMissingFile(error)) throw error;
    }
  }

  private updateSnapshot(snapshot: SpotifyPlaybackSnapshot): void {
    this.snapshot = snapshot;
    this.publish();
  }

  private publish(): void {
    for (const listener of this.listeners) listener(this.getSnapshot());
  }
}

export function emptySnapshot(configured: boolean): SpotifyPlaybackSnapshot {
  return {
    configured,
    connected: false,
    isPlaying: false,
    trackName: null,
    artists: [],
    album: null,
    progressMs: 0,
    durationMs: 0,
    error: null,
  };
}

function readPlayback(value: unknown): SpotifyPlaybackSnapshot {
  if (!isRecord(value)) throw new Error("Spotify returned invalid playback status.");
  const item = isRecord(value.item) ? value.item : undefined;
  return {
    configured: true,
    connected: true,
    isPlaying: value.is_playing === true,
    trackName: item && typeof item.name === "string" ? item.name : null,
    artists: item && Array.isArray(item.artists)
      ? item.artists.flatMap((artist) =>
        isRecord(artist) && typeof artist.name === "string" ? [artist.name] : []
      )
      : [],
    album: item && isRecord(item.album) && typeof item.album.name === "string"
      ? item.album.name
      : null,
    progressMs: typeof value.progress_ms === "number" ? value.progress_ms : 0,
    durationMs: item && typeof item.duration_ms === "number" ? item.duration_ms : 0,
    error: null,
  };
}

function readTokenPayload(
  value: unknown,
  clientId: string,
  fallbackRefreshToken?: string
): SpotifyTokens {
  if (!isRecord(value)) throw new Error("Spotify returned invalid token data.");
  if (typeof value.access_token !== "string" || !value.access_token) {
    throw new Error("Spotify returned no access token.");
  }
  const refreshToken =
    typeof value.refresh_token === "string" && value.refresh_token
      ? value.refresh_token
      : fallbackRefreshToken;
  if (!refreshToken) throw new Error("Spotify returned no refresh token.");
  const expiresIn = value.expires_in;
  if (typeof expiresIn !== "number" || !Number.isFinite(expiresIn) || expiresIn <= 0) {
    throw new Error("Spotify returned an invalid token expiry.");
  }
  return {
    clientId,
    accessToken: value.access_token,
    refreshToken,
    expiresAt: Date.now() + expiresIn * 1000,
  };
}

function readStoredTokens(value: unknown): SpotifyTokens {
  if (
    !isRecord(value) ||
    typeof value.clientId !== "string" ||
    typeof value.accessToken !== "string" ||
    typeof value.refreshToken !== "string" ||
    typeof value.expiresAt !== "number"
  ) {
    throw new Error("Spotify session file is malformed.");
  }
  return {
    clientId: value.clientId,
    accessToken: value.accessToken,
    refreshToken: value.refreshToken,
    expiresAt: value.expiresAt,
  };
}

async function createLoopbackCallback(expectedState: string): Promise<LoopbackCallback> {
  let resolveCode!: (code: string) => void;
  let rejectCode!: (error: Error) => void;
  let settled = false;
  let server: Server;
  const code = new Promise<string>((resolve, reject) => {
    resolveCode = resolve;
    rejectCode = reject;
  });
  void code.catch(() => undefined);
  const timeout = setTimeout(
    () => settleError(new Error("Timed out waiting for Spotify sign-in.")),
    5 * 60 * 1000
  );
  const settleError = (error: Error): void => {
    if (settled) return;
    settled = true;
    clearTimeout(timeout);
    rejectCode(error);
  };
  server = createServer((request, response) => {
    if (settled) {
      response.writeHead(410).end("Sign-in request expired.");
      return;
    }
    const remoteAddress = request.socket.remoteAddress;
    if (remoteAddress !== "127.0.0.1" && remoteAddress !== "::ffff:127.0.0.1") {
      response.writeHead(403).end("Loopback requests only.");
      return;
    }
    const callbackUrl = new URL(request.url ?? "/", "http://127.0.0.1");
    if (callbackUrl.pathname !== "/callback") {
      response.writeHead(404).end("Not found.");
      return;
    }
    const returnedState = callbackUrl.searchParams.get("state");
    if (!returnedState || !constantTimeEquals(returnedState, expectedState)) {
      response.writeHead(400).end("Invalid Spotify sign-in state.");
      settleError(new Error("Spotify sign-in returned an invalid state."));
      return;
    }
    const oauthError = callbackUrl.searchParams.get("error");
    if (oauthError) {
      response.writeHead(400).end("Spotify sign-in was not completed.");
      settleError(new Error(`Spotify sign-in failed: ${oauthError}`));
      return;
    }
    const authorizationCode = callbackUrl.searchParams.get("code");
    if (!authorizationCode) {
      response.writeHead(400).end("Spotify returned no authorization code.");
      settleError(new Error("Spotify sign-in returned no authorization code."));
      return;
    }
    settled = true;
    clearTimeout(timeout);
    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
    }).end("Spotify connected. You can close this tab and return to Solkair Launcher.");
    resolveCode(authorizationCode);
  });
  try {
    await new Promise<void>((resolve, reject) => {
      const onError = (error: Error): void => reject(error);
      server.once("error", onError);
      server.listen(SPOTIFY_CALLBACK_PORT, "127.0.0.1", () => {
        server.removeListener("error", onError);
        resolve();
      });
    });
  } catch (error) {
    clearTimeout(timeout);
    server.close();
    throw error;
  }
  const address = server.address();
  if (!address || typeof address === "string") {
    clearTimeout(timeout);
    server.close();
    throw new Error("Could not start the Spotify sign-in callback listener.");
  }
  return {
    redirectUri: SPOTIFY_REDIRECT_URI,
    code,
    close: () => new Promise<void>((resolve, reject) => {
      clearTimeout(timeout);
      if (!server.listening) return resolve();
      server.close((error) => error ? reject(error) : resolve());
    }),
  };
}

async function readResponseJson(response: Response, label: string): Promise<unknown> {
  if (response.status === 204) return {};
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error(`${label} returned invalid JSON.`);
  }
}

function spotifyError(value: unknown, status: number, label: string): Error {
  let message = `${label} failed with HTTP ${status}.`;
  let reason = "";
  if (isRecord(value)) {
    const error = isRecord(value.error) ? value.error.message : value.error_description;
    if (isRecord(value.error) && typeof value.error.reason === "string") reason = value.error.reason;
    if (typeof error === "string" && error) message = `${label} failed (HTTP ${status}): ${error}`;
  }
  if (status === 404 && (reason === "NO_ACTIVE_DEVICE" || /no active device/i.test(message))) {
    message = "Spotify has no active playback device. Open Spotify and start playback on a device.";
  } else if (status === 404) {
    message += " Check the active device and playlist availability.";
  } else if (status === 403) {
    message += " Check Spotify permissions, Premium, and the active device.";
  }
  return new Error(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMissingFile(error: unknown): boolean {
  return isRecord(error) && error.code === "ENOENT";
}

function constantTimeEquals(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}
