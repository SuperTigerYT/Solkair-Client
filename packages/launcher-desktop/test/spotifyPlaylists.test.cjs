const assert = require("node:assert/strict");
const { mkdtemp, rmdir, unlink, writeFile } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { SpotifyPlaylistStore, parseSpotifyPlaylistLink } = require("../dist-electron/spotifyPlaylists.js");
const { SpotifyService } = require("../dist-electron/spotify.js");

const ID = "ABCDEFGHIJKLMNOPQRSTUV";

test("accepts Spotify playlist links and rejects other hosts or resource types", () => {
  assert.equal(parseSpotifyPlaylistLink(`https://open.spotify.com/playlist/${ID}?si=123`), ID);
  assert.equal(parseSpotifyPlaylistLink(`spotify:playlist:${ID}`), ID);
  for (const link of [
    `https://open.spotify.com.evil.example/playlist/${ID}`,
    `http://open.spotify.com/playlist/${ID}`,
    `https://open.spotify.com/track/${ID}`,
    `https://user@open.spotify.com/playlist/${ID}`,
    "not a playlist",
  ]) {
    assert.throws(() => parseSpotifyPlaylistLink(link), /public Spotify playlist/);
  }
});

test("saves public playlist titles, rejects duplicates, and persists removal", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-playlists-"));
  const file = path.join(directory, "playlists.json");
  let requests = 0;
  const fetchMetadata = async (url) => {
    requests += 1;
    assert.equal(url.hostname, "open.spotify.com");
    assert.equal(url.searchParams.get("url"), `https://open.spotify.com/playlist/${ID}`);
    return new Response(JSON.stringify({ title: "Test playlist" }), { status: 200 });
  };
  const store = new SpotifyPlaylistStore(file, fetchMetadata);
  try {
    assert.deepEqual(await store.list(), []);
    assert.deepEqual(await store.add(`https://open.spotify.com/playlist/${ID}?si=ignored`), [
      { id: ID, name: "Test playlist" },
    ]);
    await assert.rejects(store.add(`spotify:playlist:${ID}`), /already saved/);
    assert.equal(requests, 1);
    assert.deepEqual(await new SpotifyPlaylistStore(file, fetchMetadata).list(), [
      { id: ID, name: "Test playlist" },
    ]);
    assert.deepEqual(await store.remove(ID), []);
    assert.deepEqual(await new SpotifyPlaylistStore(file, fetchMetadata).list(), []);
  } finally {
    await unlink(file);
    await rmdir(directory);
  }
});

test("does not save a playlist when Spotify rejects its metadata", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-playlists-"));
  const file = path.join(directory, "playlists.json");
  try {
    const store = new SpotifyPlaylistStore(file, async () => new Response(null, { status: 404 }));
    await assert.rejects(store.add(`spotify:playlist:${ID}`), /HTTP 404/);
    assert.deepEqual(await store.list(), []);
  } finally {
    await rmdir(directory);
  }
});

test("serializes concurrent playlist additions and reports corrupt saved data", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-playlists-"));
  const file = path.join(directory, "playlists.json");
  const otherId = "ZYXWVUTSRQPONMLKJIHGFE";
  const store = new SpotifyPlaylistStore(file, async (url) => {
    const playlistUrl = url.searchParams.get("url");
    return new Response(JSON.stringify({ title: playlistUrl.endsWith(ID) ? "First" : "Second" }));
  });
  try {
    await Promise.all([store.add(`spotify:playlist:${ID}`), store.add(`spotify:playlist:${otherId}`)]);
    assert.deepEqual(await store.list(), [{ id: ID, name: "First" }, { id: otherId, name: "Second" }]);
    await writeFile(file, JSON.stringify([{ id: "invalid", name: "Broken" }]));
    await assert.rejects(store.list(), /invalid entry/);
  } finally {
    await unlink(file);
    await rmdir(directory);
  }
});

test("requires a connected Spotify account before playlist playback", async () => {
  const storage = { isEncryptionAvailable: () => true };
  const service = new SpotifyService("unused", storage, async () => {});
  await assert.rejects(service.playPlaylist(ID), /connect your Spotify account/i);
});

test("plays a playlist using the Spotify context URI and retries expired tokens", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-spotify-"));
  const file = path.join(directory, "session");
  const clientId = "test-client";
  const savedFetch = global.fetch;
  const playRequests = [];
  const storage = {
    isEncryptionAvailable: () => true,
    encryptString: (value) => Buffer.from(value),
    decryptString: (value) => value.toString(),
  };
  const service = new SpotifyService(file, storage, async () => {});
  try {
    await writeFile(file, Buffer.from(JSON.stringify({
      clientId, accessToken: "old-token", refreshToken: "refresh-token", expiresAt: Date.now() + 3600000,
    })).toString("base64"));
    global.fetch = async (url, options) => {
      if (String(url).endsWith("/me/player/currently-playing")) {
        return new Response(JSON.stringify({
          is_playing: true, context: { uri: `spotify:playlist:${ID}` },
        }), { status: 200 });
      }
      if (String(url).endsWith("/api/token")) {
        return new Response(JSON.stringify({ access_token: "new-token", expires_in: 3600 }), { status: 200 });
      }
      if (String(url).endsWith("/me/player/play")) {
        playRequests.push(options);
        return new Response(null, { status: playRequests.length === 1 ? 401 : 204 });
      }
      throw new Error("Unexpected Spotify request");
    };
    await service.initialize(clientId);
    assert.equal(await service.playPlaylist(ID), "confirmed");
    assert.equal(playRequests.length, 2);
    assert.equal(playRequests[0].headers.Authorization, "Bearer old-token");
    assert.equal(playRequests[1].headers.Authorization, "Bearer new-token");
    assert.deepEqual(JSON.parse(playRequests[1].body), { context_uri: `spotify:playlist:${ID}` });
  } finally {
    service.close();
    global.fetch = savedFetch;
    await unlink(file);
    await rmdir(directory);
  }
});

async function withSpotifySession(fetchMock, action) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "solkair-spotify-"));
  const file = path.join(directory, "session");
  const previousFetch = global.fetch;
  const storage = {
    isEncryptionAvailable: () => true,
    encryptString: (value) => Buffer.from(value),
    decryptString: (value) => value.toString(),
  };
  const service = new SpotifyService(file, storage, async () => {});
  try {
    await writeFile(file, Buffer.from(JSON.stringify({
      clientId: "test-client", accessToken: "token", refreshToken: "refresh",
      expiresAt: Date.now() + 3600000,
    })).toString("base64"));
    global.fetch = fetchMock;
    await service.initialize("test-client");
    await action(service);
  } finally {
    service.close();
    global.fetch = previousFetch;
    await unlink(file);
    await rmdir(directory);
  }
}

test("enables shuffle only after Spotify confirms the requested playlist", async () => {
  const calls = [];
  await withSpotifySession(async (url) => {
    calls.push(String(url));
    if (String(url).endsWith("/me/player/currently-playing")) {
      return new Response(JSON.stringify({
        is_playing: true, context: { uri: `spotify:playlist:${ID}` },
      }));
    }
    return new Response(null, { status: 204 });
  }, async (service) => {
    assert.equal(await service.playPlaylist(ID, true), "confirmed");
    const play = calls.findIndex((url) => url.endsWith("/me/player/play"));
    const shuffle = calls.findIndex((url) => url.endsWith("/me/player/shuffle?state=true"));
    assert.ok(play >= 0 && shuffle > play);
    assert.ok(calls.slice(play + 1, shuffle).some((url) => url.endsWith("/me/player/currently-playing")));
    calls.length = 0;
    assert.equal(await service.playPlaylist(ID, false), "confirmed");
    assert.ok(!calls.some((url) => url.includes("/me/player/shuffle")));
  });
});

test("reports an unconfirmed playlist switch without changing shuffle", async () => {
  const calls = [];
  await withSpotifySession(async (url) => {
    calls.push(String(url));
    if (String(url).endsWith("/me/player/currently-playing")) {
      return new Response(JSON.stringify({
        is_playing: true, context: { uri: "spotify:album:other" },
      }));
    }
    return new Response(null, { status: 204 });
  }, async (service) => {
    assert.equal(await service.playPlaylist(ID, true), "unconfirmed");
    assert.ok(!calls.some((url) => url.includes("/me/player/shuffle")));
  });
});

test("surfaces Spotify playlist and shuffle errors without claiming full success", async () => {
  let shuffleError = false;
  await withSpotifySession(async (url) => {
    if (String(url).endsWith("/me/player/currently-playing")) {
      return new Response(JSON.stringify({
        is_playing: true, context: { uri: `spotify:playlist:${ID}` },
      }));
    }
    if (String(url).endsWith("/me/player/play") && !shuffleError) {
      return new Response(JSON.stringify({ error: { message: "Restricted device" } }), { status: 403 });
    }
    if (String(url).includes("/me/player/shuffle")) {
      return new Response(JSON.stringify({ error: { message: "Shuffle unavailable" } }), { status: 403 });
    }
    return new Response(null, { status: 204 });
  }, async (service) => {
    await assert.rejects(service.playPlaylist(ID), /HTTP 403.*Restricted device/);
    shuffleError = true;
    await assert.rejects(service.playPlaylist(ID, true), /playlist started.*shuffle.*Shuffle unavailable/i);
  });
});

test("reports when Spotify accepts playback but confirmation fails", async () => {
  let commandSent = false;
  await withSpotifySession(async (url) => {
    if (String(url).endsWith("/me/player/play")) {
      commandSent = true;
      return new Response(null, { status: 204 });
    }
    if (commandSent) {
      return new Response(JSON.stringify({ error: { message: "Permission missing" } }), { status: 403 });
    }
    return new Response(null, { status: 204 });
  }, async (service) => {
    await assert.rejects(service.playPlaylist(ID), /accepted.*confirmation failed.*Permission missing/i);
  });
});

test("keeps ordinary next-track controls independent of playlist shuffle", async () => {
  const commands = [];
  await withSpotifySession(async (url, options) => {
    if (String(url).endsWith("/me/player/currently-playing")) return new Response(null, { status: 204 });
    commands.push({ url: String(url), method: options.method, body: options.body });
    return new Response(null, { status: 204 });
  }, async (service) => {
    await service.control("next");
    assert.deepEqual(commands.map(({ url, method, body }) => ({
      path: new URL(url).pathname, method, body,
    })), [{ path: "/v1/me/player/next", method: "POST", body: undefined }]);
  });
});
