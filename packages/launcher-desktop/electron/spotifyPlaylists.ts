import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export interface SpotifyPlaylist {
  id: string;
  name: string;
}

export function isSpotifyPlaylistId(value: string): boolean {
  return /^[A-Za-z0-9]{22}$/.test(value);
}

export function parseSpotifyPlaylistLink(value: string): string {
  const input = value.trim();
  const uri = /^spotify:playlist:([A-Za-z0-9]{22})$/.exec(input);
  if (uri) return uri[1];
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("Paste a public Spotify playlist link.");
  }
  const match = /^\/playlist\/([A-Za-z0-9]{22})\/?$/.exec(url.pathname);
  if (
    url.protocol !== "https:" || url.hostname !== "open.spotify.com" ||
    url.port || url.username || url.password || !match
  ) {
    throw new Error("Paste a public Spotify playlist link.");
  }
  return match[1];
}

export class SpotifyPlaylistStore {
  private queue: Promise<void> = Promise.resolve();

  constructor(
    private readonly filePath: string,
    private readonly fetchMetadata: typeof fetch = fetch
  ) {}

  async list(): Promise<SpotifyPlaylist[]> {
    await this.queue;
    return this.read();
  }

  async add(link: string): Promise<SpotifyPlaylist[]> {
    const id = parseSpotifyPlaylistLink(link);
    return this.mutate(async () => {
      const playlists = await this.read();
      if (playlists.some((playlist) => playlist.id === id)) {
        throw new Error("This playlist is already saved.");
      }
      const endpoint = new URL("https://open.spotify.com/oembed");
      endpoint.searchParams.set("url", `https://open.spotify.com/playlist/${id}`);
      const response = await this.fetchMetadata(endpoint, {
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) {
        throw new Error(`Could not load this public playlist from Spotify (HTTP ${response.status}).`);
      }
      const metadata: unknown = await response.json();
      if (
        typeof metadata !== "object" || metadata === null || Array.isArray(metadata) ||
        !("title" in metadata) || typeof metadata.title !== "string" ||
        !metadata.title.trim() || metadata.title.trim().length > 200
      ) {
        throw new Error("Spotify returned an invalid playlist title.");
      }
      const next = [...playlists, { id, name: metadata.title.trim() }];
      await this.write(next);
      return next;
    });
  }

  async remove(id: string): Promise<SpotifyPlaylist[]> {
    if (!isSpotifyPlaylistId(id)) throw new Error("Invalid Spotify playlist.");
    return this.mutate(async () => {
      const playlists = await this.read();
      if (!playlists.some((playlist) => playlist.id === id)) {
        throw new Error("Playlist not found.");
      }
      const next = playlists.filter((playlist) => playlist.id !== id);
      await this.write(next);
      return next;
    });
  }

  private async mutate(action: () => Promise<SpotifyPlaylist[]>): Promise<SpotifyPlaylist[]> {
    const result = this.queue.then(action);
    this.queue = result.then(() => undefined, () => undefined);
    return result;
  }

  private async read(): Promise<SpotifyPlaylist[]> {
    let text: string;
    try {
      text = await readFile(this.filePath, "utf8");
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
        return [];
      }
      throw error;
    }
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value)) throw new Error("Saved Spotify playlists have an invalid format.");
    const ids = new Set<string>();
    return value.map((playlist: unknown) => {
      if (
        typeof playlist !== "object" || playlist === null || Array.isArray(playlist) ||
        !("id" in playlist) || typeof playlist.id !== "string" ||
        !isSpotifyPlaylistId(playlist.id) || ids.has(playlist.id) ||
        !("name" in playlist) || typeof playlist.name !== "string" ||
        !playlist.name.trim() || playlist.name.length > 200
      ) {
        throw new Error("Saved Spotify playlists contain an invalid entry.");
      }
      ids.add(playlist.id);
      return { id: playlist.id, name: playlist.name };
    });
  }

  private async write(playlists: SpotifyPlaylist[]): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryPath, `${JSON.stringify(playlists, null, 2)}\n`, {
        encoding: "utf8", flag: "wx", mode: 0o600,
      });
      await rename(temporaryPath, this.filePath);
    } finally {
      await rm(temporaryPath, { force: true });
    }
  }
}
