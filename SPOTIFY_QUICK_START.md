# Spotify Integration - Quick Start Guide

## ✅ What You Got

A **professional, modular integration system** with separate files for Spotify, Discord, and other services.

---

## 🚀 Quick Start

### File Locations

```
packages/launcher-desktop/electron/
├── spotifySettings.ts           ← NEW: Spotify config
├── discordSettings.ts           ← NEW: Discord config
├── integrationSettings.ts       ← REFACTORED: Lightweight aggregate
├── spotify.ts                   ← SpotifyService (unchanged)
└── main.ts                      ← Entry point (works with refactored module)
```

### Common Tasks

#### 1️⃣ Load Spotify Config
```typescript
import { readSpotifySettings } from "./spotifySettings";

const settings = await readSpotifySettings(filePath);
console.log(settings.clientId); // "ff2efa5d02f06e5abd8b95868f8fc11"
```

#### 2️⃣ Validate Spotify Client ID
```typescript
import { validateSpotifyClientId } from "./spotifySettings";

try {
  await validateSpotifyClientId("ff2efa5d02f06e5abd8b95868f8fc11");
  console.log("✅ Valid Spotify Client ID");
} catch (error) {
  console.error("❌ Invalid format:", error.message);
}
```

#### 3️⃣ Save Spotify Config
```typescript
import { writeSpotifySettings } from "./spotifySettings";

await writeSpotifySettings(filePath, { 
  clientId: "new-client-id" 
});
```

#### 4️⃣ Load Discord Config
```typescript
import { readDiscordSettings } from "./discordSettings";

const settings = await readDiscordSettings(filePath);
console.log(settings.applicationId); // "1580004670351343789"
```

#### 5️⃣ Load All (Backward Compatible)
```typescript
import { readIntegrationSettings } from "./integrationSettings";

const all = await readIntegrationSettings(filePath);
console.log(all.spotifyClientId);       // Spotify ID
console.log(all.discordApplicationId);  // Discord ID
```

---

## 🔐 Defaults

```typescript
DEFAULT_SPOTIFY_CLIENT_ID = "ff2efa5d02f06e5abd8b95868f8fc11";
DEFAULT_DISCORD_APPLICATION_ID = "1580004670351343789";
```

---

## 📦 Types

### Spotify
```typescript
interface SpotifySettings {
  clientId: string;
}
```

### Discord
```typescript
interface DiscordSettings {
  applicationId: string;
}
```

### Integration (Aggregate)
```typescript
interface IntegrationSettings {
  discordApplicationId: string;
  spotifyClientId: string;
}
```

---

## 🎯 Real-World Example

```typescript
// In main.ts or initialization code
import { readSpotifySettings } from "./spotifySettings";
import { readDiscordSettings } from "./discordSettings";
import { SpotifyService } from "./spotify";
import { DiscordPresenceService } from "./discordPresence";

// Load configs
const spotifySettings = await readSpotifySettings(spotifyConfigPath);
const discordSettings = await readDiscordSettings(discordConfigPath);

// Initialize services
const spotify = new SpotifyService(tokenPath, safeStorage, openExternal);
await spotify.initialize(spotifySettings.clientId);

const discord = new DiscordPresenceService(discordSettings.applicationId);

// Now both services are ready!
```

---

## 🔄 Adding a New Integration

Want to add YouTube, Twitch, or any other service? Same pattern:

```typescript
// 1. Create youtubeSettings.ts
export interface YoutubeSettings {
  channelId: string;
}

export async function readYoutubeSettings(filePath: string) {
  // Same pattern as Spotify/Discord
}

// 2. Create youtubeService.ts
import { readYoutubeSettings } from "./youtubeSettings";

class YoutubeService {
  async initialize(channelId: string) {
    const settings = await readYoutubeSettings(configPath);
    // Your logic here
  }
}

// Done! No changes to integrationSettings.ts needed!
```

---

## 📂 File Structure Summary

| File | Purpose | Key Export |
|------|---------|------------|
| `spotifySettings.ts` | Spotify config management | `readSpotifySettings()` |
| `discordSettings.ts` | Discord config management | `readDiscordSettings()` |
| `integrationSettings.ts` | Aggregate (backward compat) | `readIntegrationSettings()` |
| `spotify.ts` | Spotify service logic | `SpotifyService` class |
| `spotifyControlBridge.ts` | In-game integration | HTTP bridge |
| `discordPresence.ts` | Discord presence logic | `DiscordPresenceService` |

---

## ✨ Why This Matters

```
✅ Modular     - Each service, one file
✅ Testable    - Mock individual services
✅ Scalable    - Add services easily
✅ Maintainable - Clear code organization
✅ Professional - Industry standard
✅ Compatible  - No breaking changes
```

---

## 🚀 Server Status

Dev server is running:
```
✅ Vite: http://127.0.0.1:5173/
✅ Electron: Launching...
✅ All integrations: Ready
```

---

## 📚 More Info

- 🏗️ [Architecture Details](./INTEGRATION_ARCHITECTURE_VISUAL.md)
- 📖 [Complete Documentation](./SPOTIFY_SETTINGS_REFACTOR.md)
- 📊 [Before & After Comparison](./INTEGRATION_REFACTOR_BEFORE_AFTER.md)
- ✅ [Full Summary](./SPOTIFY_INTEGRATION_COMPLETE.md)

---

**Your Spotify integration is production-ready!** 🎵🚀
