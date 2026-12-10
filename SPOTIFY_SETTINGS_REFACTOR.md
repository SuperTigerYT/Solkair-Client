# Spotify Integration File Structure

## Overview
The Spotify integration has been refactored into separate, modular files for better organization and maintainability. Each service has its own dedicated settings file.

## File Structure

### TypeScript Source Files (packages/launcher-desktop/electron/)

| File | Purpose |
|------|---------|
| `spotifySettings.ts` | **NEW** Spotify-specific configuration, validation, and file I/O |
| `discordSettings.ts` | **NEW** Discord-specific configuration and file I/O |
| `integrationSettings.ts` | **REFACTORED** Lightweight aggregate that imports from dedicated services |
| `spotify.ts` | SpotifyService class: OAuth flow, playback management, token storage |
| `spotifyControlBridge.ts` | HTTP bridge: Allows in-game access to Spotify playback |

### Compiled JavaScript Files (packages/launcher-desktop/dist-electron/)

Same structure as TypeScript, automatically compiled during build.

## Spotify Settings Module (`spotifySettings.ts`)

Handles all Spotify configuration independently:

```typescript
// Read Spotify settings from file
const settings = await readSpotifySettings(filePath);
// Returns: { clientId: "ff2efa5d02f06e5abd8b95868f8fc11" }

// Write Spotify settings to file
await writeSpotifySettings(filePath, { clientId: "new-id" });

// Validate Spotify Client ID format
await validateSpotifyClientId("ff2efa5d02f06e5abd8b95868f8fc11");
// Throws if format is invalid
```

### Configuration
- **Default Client ID**: `ff2efa5d02f06e5abd8b95868f8fc11`
- **Validation Pattern**: 20-128 alphanumeric characters, hyphens, underscores
- **File Mode**: `0o600` (read/write owner only, secure)

## Discord Settings Module (`discordSettings.ts`)

Handles all Discord configuration independently:

```typescript
// Read Discord settings from file
const settings = await readDiscordSettings(filePath);
// Returns: { applicationId: "1580004670351343789" }

// Write Discord settings to file
await writeDiscordSettings(filePath, { applicationId: "new-id" });
```

### Configuration
- **Default Application ID**: `1580004670351343789`
- **File Mode**: `0o600` (read/write owner only, secure)

## Integration Settings Module (`integrationSettings.ts`) - REFACTORED

Lightweight aggregate that re-exports constants from dedicated modules:

```typescript
// Still works exactly as before for backward compatibility
const settings = DEFAULT_INTEGRATION_SETTINGS;
// { discordApplicationId: "1580004670351343789", spotifyClientId: "ff2..." }
```

## Usage in Main Application

### In spotify.ts
```typescript
import type { SpotifySettings } from "./spotifySettings";
import { DEFAULT_SPOTIFY_CLIENT_ID } from "./spotifySettings";

class SpotifyService {
  async initialize(clientId: string): Promise<void> {
    // Use clientId directly
  }
}
```

### In main.ts or other modules
```typescript
import { 
  DEFAULT_SPOTIFY_CLIENT_ID, 
  readSpotifySettings 
} from "./spotifySettings";
import { 
  DEFAULT_DISCORD_APPLICATION_ID, 
  readDiscordSettings 
} from "./discordSettings";

// Load each service independently
const spotifySettings = await readSpotifySettings(spotifyPath);
const discordSettings = await readDiscordSettings(discordPath);
```

## Benefits of Separation

✅ **Single Responsibility**: Each module handles one service's configuration
✅ **Easier Testing**: Can mock/test Spotify settings independently from Discord
✅ **Better Organization**: Adding new integrations doesn't clutter existing files
✅ **Cleaner Imports**: Import only what you need (`spotifySettings` vs full `integrationSettings`)
✅ **Future Scalability**: Easy to add YouTube, Twitch, etc. with same pattern
✅ **Maintenance**: Changes to Spotify validation don't affect Discord logic

## File Organization Pattern

For future integrations, follow this pattern:

```
1. Create xyzSettings.ts (TypeScript)
   - Define service interface and defaults
   - Implement read/write functions
   - Add validation/helpers if needed

2. Create dist-electron/xyzSettings.js (compiled)
   - Generated automatically by build process
   - Or manually compiled during development

3. Update integrationSettings.ts (if needed)
   - Re-export constants if required for backward compatibility
   - Import types if creating aggregate snapshots

4. Create service implementation (xyzService.ts)
   - Uses settings module from step 1
   - Implements core functionality

5. Document in this file
   - Add to file structure table
   - Explain new patterns if different
```

## Migration Guide (if upgrading)

If you're upgrading from the old monolithic structure:

**Old way:**
```typescript
import { 
  readIntegrationSettings, 
  DEFAULT_INTEGRATION_SETTINGS 
} from "./integrationSettings";

const all = await readIntegrationSettings(path);
const spotifyId = all.spotifyClientId;
const discordId = all.discordApplicationId;
```

**New way (more specific):**
```typescript
import { 
  readSpotifySettings, 
  DEFAULT_SPOTIFY_CLIENT_ID 
} from "./spotifySettings";
import { 
  readDiscordSettings, 
  DEFAULT_DISCORD_APPLICATION_ID 
} from "./discordSettings";

const spotify = await readSpotifySettings(spotifyPath);
const discord = await readDiscordSettings(discordPath);
const spotifyId = spotify.clientId;
const discordId = discord.applicationId;
```

Both approaches work, but the new approach is more explicit and scalable.

## Security Notes

- **Client IDs are NOT secrets**: Discord Application ID and Spotify Client ID are public identifiers, not authentication tokens. They cannot authenticate or authorize without additional secret/key.
- **Tokens are encrypted**: Spotify OAuth tokens are encrypted using Electron's SafeStorage (Windows DPAPI on Windows, Keychain on macOS).
- **File Permissions**: Settings files are written with `0o600` (owner read/write only) for all services.
- **Environment Variables**: For production, consider reading from environment variables instead of files.

## Related Files

- [docs/SPOTIFY_FILES_OVERVIEW.md](../SPOTIFY_FILES_OVERVIEW.md) - Detailed Spotify architecture
- [docs/DISCORD_APP_ID.md](../DISCORD_APP_ID.md) - Discord integration details
- [packages/launcher-desktop/electron/spotify.ts](../electron/spotify.ts) - Main Spotify service
- [packages/launcher-desktop/electron/spotifyControlBridge.ts](../electron/spotifyControlBridge.ts) - Game integration
