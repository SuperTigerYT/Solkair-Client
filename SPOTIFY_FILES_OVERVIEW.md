# 🎵 Spotify Integration - File Structure & Overview

## 📁 Spotify Files Location

```
packages/launcher-desktop/electron/
├── spotify.ts              (Main Spotify OAuth & Playback Service)
├── spotifyControlBridge.ts (Bridge for game server communication)
├── integrationSettings.ts  (Configuration with Client ID)
└── main.ts                 (Initializes Spotify service)
```

---

## 🔧 Core Files

### 1. **spotify.ts** - Main Spotify Service

**Purpose:** Handles all Spotify OAuth authentication and playback management

**Key Classes & Interfaces:**
- `SpotifyService` - Main service class
- `SpotifyPlaybackSnapshot` - Current playback state
- `SpotifyTokens` - OAuth tokens (encrypted)
- `SpotifyControl` - Playback controls (play/pause/next/previous)

**Key Methods:**
```typescript
// Initialize with Client ID
async initialize(clientId: string): Promise<void>

// OAuth connection flow
async connect(): Promise<void>

// Get current playback status
async refreshPlayback(): Promise<SpotifyPlaybackSnapshot>

// Control playback
async control(action: SpotifyControl): Promise<void>

// Disconnect account
async disconnect(): Promise<void>

// Subscribe to status changes
subscribe(listener: SnapshotListener): () => void
```

**Security Features:**
- ✅ Tokens stored encrypted using Electron's SafeStorage
- ✅ PKCE authorization flow (more secure than basic OAuth)
- ✅ Automatic token refresh before expiry
- ✅ 15-second timeout for all API requests
- ✅ Polling interval: 8 seconds for playback status

**OAuth Flow:**
1. User clicks "Connect Spotify"
2. Creates local loopback server on `http://127.0.0.1:43821/callback`
3. Generates random state & PKCE challenge
4. Opens Spotify authorization URL in browser with:
   - Client ID: `ff2efa5d02f06e5abd8b95868f8fc11`
   - Scopes: `user-read-currently-playing`, `user-modify-playback-state`
   - Redirect URI: `http://127.0.0.1:43821/callback`
5. User authorizes in browser
6. Browser redirects to local callback with authorization code
7. Service exchanges code for access token + refresh token
8. Tokens stored encrypted locally
9. User connected! ✅

**Playback Endpoints:**
- Read current track: `GET /v1/me/player/currently-playing`
- Play: `PUT /v1/me/player/play`
- Pause: `PUT /v1/me/player/pause`
- Next: `POST /v1/me/player/next`
- Previous: `POST /v1/me/player/previous`

---

### 2. **spotifyControlBridge.ts** - Minecraft Game Bridge

**Purpose:** Allows the Minecraft game (running in JVM) to control Spotify

**Key Features:**
- Local HTTP bridge on random port (127.0.0.1)
- Passes port & token to game via JVM arguments
- Game can query playback state
- Game can send control commands (play/pause/next)
- Bearer token authentication (prevents unauthorized access)
- Max request size: 1024 bytes
- Loopback-only (127.0.0.1 only)

**JVM Arguments Passed to Game:**
```
-Dsolkair.spotify.bridge.port=12345
-Dsolkair.spotify.bridge.token=base64_encoded_token
```

**Bridge Endpoints:**
```
GET /spotify/state
  └─ Returns current playback snapshot

POST /spotify/control
  └─ Payload: {"action": "play" | "pause" | "next" | "previous" | "toggle"}
  └─ Returns updated snapshot
```

**Security:**
- ✅ Bearer token authentication
- ✅ Loopback-only access (127.0.0.1)
- ✅ Random token generated per session
- ✅ Time-safe comparison (prevents timing attacks)
- ✅ Request size limits

---

### 3. **integrationSettings.ts** - Configuration & Defaults

**Purpose:** Store and manage Spotify Client ID and other integrations

**Key Constants:**
```typescript
DEFAULT_DISCORD_APPLICATION_ID = "1580004670351343789"
DEFAULT_SPOTIFY_CLIENT_ID = "ff2efa5d02f06e5abd8b95868f8fc11"
```

**IntegrationSettings:**
```typescript
{
  discordApplicationId: string;
  spotifyClientId: string;
}
```

**Features:**
- Loads from `integrationSettings.json` file
- Falls back to defaults if file missing
- Validates data types
- Encrypts settings at rest (file mode 0o600)
- Returns safe defaults if corruption detected

---

## 🔄 Data Flow

### Authorization Flow
```
User clicks "Connect"
      ↓
SpotifyService.connect() starts
      ↓
Creates loopback callback server (127.0.0.1:43821)
      ↓
Generates PKCE state & challenge
      ↓
Opens browser: https://accounts.spotify.com/authorize?client_id=...&code_challenge=...
      ↓
User logs in & authorizes
      ↓
Browser redirects to: http://127.0.0.1:43821/callback?code=...&state=...
      ↓
Service receives authorization code
      ↓
Exchanges code for tokens: POST https://accounts.spotify.com/api/token
      ↓
Receives: accessToken, refreshToken, expiresAt
      ↓
Encrypts & stores tokens locally
      ↓
Starts polling playback status (every 8 seconds)
      ↓
Connected! ✅
```

### Playback Status Flow
```
Every 8 seconds:
      ↓
refreshPlayback() calls
      ↓
Checks if accessToken expired
      ↓
If expired: refreshAccessToken() (using refresh token)
      ↓
Fetches: GET /v1/me/player/currently-playing
      ↓
Parses response (track name, artists, album, progress, duration)
      ↓
Updates snapshot
      ↓
Publishes to listeners (UI components)
      ↓
UI updates display (now playing info, progress bar, etc)
```

### Control Flow (Game → Spotify)
```
Game in Minecraft
      ↓
Calls bridge endpoint: POST http://127.0.0.1:12345/spotify/control
      ↓
Sends: {"action": "play"}
      ↓
Includes: Authorization: Bearer token
      ↓
Bridge validates token (time-safe comparison)
      ↓
Calls spotify.control("play")
      ↓
Fetches: PUT /v1/me/player/play
      ↓
Spotify executes command
      ↓
Playback resumes
      ↓
Bridge returns updated snapshot to game
      ↓
Game receives response with current track info
```

---

## 🔐 Security Analysis

### Token Storage
✅ **Encrypted:** Uses Electron SafeStorage (Windows DPAPI)
✅ **File Permissions:** `0o600` (owner read/write only)
✅ **Location:** User data directory (not in public folders)
✅ **Automatic Cleanup:** Deleted when disconnecting

### OAuth Security
✅ **PKCE Flow:** Code challenge instead of client secret
✅ **State Parameter:** Prevents CSRF attacks
✅ **Loopback Server:** Only accepts 127.0.0.1 connections
✅ **Timeout:** 5-minute timeout for authorization
✅ **Automatic Refresh:** Tokens refreshed before expiry

### API Communication
✅ **HTTPS Only:** All Spotify API calls via HTTPS
✅ **Bearer Token:** OAuth token in Authorization header
✅ **Timeout:** 15-second timeout for all requests
✅ **Error Handling:** Graceful degradation on failures

### Bridge Security
✅ **Bearer Token:** Random token per session
✅ **Time-Safe Comparison:** Prevents timing attacks
✅ **Loopback Only:** 127.0.0.1 access only
✅ **Request Limits:** Max 1024 bytes per request

---

## 📊 Playback Snapshot Structure

```typescript
{
  configured: boolean;      // Client ID is set
  connected: boolean;        // User authorized
  isPlaying: boolean;        // Currently playing
  trackName: string | null;  // Current track name
  artists: string[];         // Artist names
  album: string | null;      // Album name
  progressMs: number;        // Current position (ms)
  durationMs: number;        // Total duration (ms)
  error: string | null;      // Error message if any
}
```

---

## 🎮 Game Integration

### How the Game Accesses Spotify

1. **JVM Arguments Passed:**
   ```
   -Dsolkair.spotify.bridge.port=12345
   -Dsolkair.spotify.bridge.token=base64_token
   ```

2. **Game Code Example:**
   ```java
   String port = System.getProperty("solkair.spotify.bridge.port");
   String token = System.getProperty("solkair.spotify.bridge.token");
   
   // GET /spotify/state
   String response = httpGet("http://127.0.0.1:" + port + "/spotify/state", token);
   
   // POST /spotify/control
   httpPost("http://127.0.0.1:" + port + "/spotify/control", 
     "{\"action\":\"play\"}", token);
   ```

3. **Integration Features:**
   - Show now playing in-game
   - Pause music when entering boss fight
   - Resume music after boss
   - Skip to next track from game
   - Show "Currently Playing" in Discord presence

---

## 🔧 Configuration & Customization

### Change Spotify Client ID

**File:** `packages/launcher-desktop/electron/integrationSettings.ts`
```typescript
export const DEFAULT_SPOTIFY_CLIENT_ID = "NEW_CLIENT_ID_HERE";
```

**Then:**
```bash
npm run build:electron
npm run dev
```

### Customize Scopes

**File:** `packages/launcher-desktop/electron/spotify.ts`
```typescript
const SPOTIFY_SCOPES = [
  "user-read-currently-playing",
  "user-modify-playback-state",
  // Add more scopes as needed
];
```

[Available scopes](https://developer.spotify.com/documentation/web-api/concepts/scopes):
- `user-read-currently-playing` - Read current track (included)
- `user-modify-playback-state` - Control playback (included)
- `user-read-private` - User profile
- `user-read-email` - User email
- etc.

### Change Polling Interval

**File:** `packages/launcher-desktop/electron/spotify.ts`
```typescript
const POLL_INTERVAL_MS = 8_000;  // Change to desired milliseconds
```

---

## 🧪 Testing

### Manual Testing

1. **Start dev server:**
   ```bash
   npm run dev
   ```

2. **In launcher settings:**
   - Click "Connect Spotify"
   - Log in with your Spotify account
   - Authorize access
   - Should see playback status

3. **Verify Features:**
   - [ ] Shows current track name
   - [ ] Shows artist names
   - [ ] Shows album name
   - [ ] Shows progress bar (updates every 8s)
   - [ ] Play button works
   - [ ] Pause button works
   - [ ] Skip next button works
   - [ ] Skip previous button works
   - [ ] Tokens saved after restart
   - [ ] Automatically reconnects on startup

### Debug Console

Watch browser console (F12) for:
- Integration status messages
- Spotify connection events
- Playback updates
- Error messages

---

## 🐛 Common Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| "client_id: Invalid" | Wrong Client ID | Check integrationSettings.ts |
| Tokens not saving | File permissions | Check user data directory |
| Refresh timeout | No internet | Check network connectivity |
| Playback not updating | Polling disabled | Check POLL_INTERVAL_MS |
| Bridge not accessible | Port collision | Check if port 43821 available |

---

## 📚 Related Documentation

- **Spotify Web API:** https://developer.spotify.com/documentation/web-api
- **OAuth 2.0 PKCE:** https://tools.ietf.org/html/rfc7636
- **Electron SafeStorage:** https://www.electronjs.org/docs/api/safe-storage

---

## Summary

✅ **Main Service:** `spotify.ts` - OAuth + Playback
✅ **Game Bridge:** `spotifyControlBridge.ts` - Game ↔ Spotify
✅ **Configuration:** `integrationSettings.ts` - Client ID storage
✅ **Security:** Encrypted tokens, PKCE flow, Bearer auth
✅ **Features:** Real-time playback, control from game, auto-refresh

**Current Status:** ✅ Fully functional with correct Client ID
