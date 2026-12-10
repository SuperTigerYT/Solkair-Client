# Spotify Integration File Structure - Visual Guide

## 📊 Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                           SOLKAIR LAUNCHER                                   │
│                                                                                │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │                            main.ts (Entry Point)                       │  │
│  │  • Initializes all services                                           │  │
│  │  • Loads integration settings                                         │  │
│  │  • Manages IPC channels                                               │  │
│  └───────────┬──────────────────────────────────────────────────┬────────┘  │
│              │                                                  │             │
│    ┌─────────▼──────────────────┐              ┌───────────────▼────────┐   │
│    │   SPOTIFY INTEGRATION       │              │  DISCORD INTEGRATION   │   │
│    └────────────────────────────┘              └────────────────────────┘   │
│              │                                               │               │
│    ┌─────────▼──────────────────┐              ┌───────────▼────────────┐   │
│    │  spotifySettings.ts         │              │  discordSettings.ts    │   │
│    │                              │              │                        │   │
│    │ Handles:                    │              │ Handles:               │   │
│    │ • Client ID config          │              │ • Application ID       │   │
│    │ • File I/O                  │              │ • File I/O             │   │
│    │ • Validation                │              │ • Validation           │   │
│    │                              │              │                        │   │
│    │ Exports:                    │              │ Exports:               │   │
│    │ • readSpotifySettings()     │              │ • readDiscordSettings()│   │
│    │ • writeSpotifySettings()    │              │ • writeDiscordSettings│   │
│    │ • validateSpotifyId()       │              │                        │   │
│    │ • DEFAULT_SPOTIFY_...       │              │ • DEFAULT_DISCORD_...  │   │
│    └─────────┬──────────────────┘              └────────────┬───────────┘   │
│              │                                             │                 │
│    ┌─────────▼──────────────────┐              ┌───────────▼────────────┐   │
│    │   spotify.ts                │              │  discordPresence.ts    │   │
│    │                              │              │                        │   │
│    │ SpotifyService Class:       │              │ DiscordPresence Class: │   │
│    │ • OAuth flow (PKCE)         │              │ • Rich presence        │   │
│    │ • Token management          │              │ • Status updates       │   │
│    │ • Playback control          │              │ • IPC communication    │   │
│    │ • Polling (8-sec)           │              │ • Error handling       │   │
│    │ • Snapshot publishing       │              │ • Snapshot publishing  │   │
│    └────────────────────────────┘              └────────────────────────┘   │
│              │                                               │               │
│    ┌─────────▼──────────────────┐              ┌───────────▼────────────┐   │
│    │  spotifyControlBridge.ts    │              │  Launcher UI (React)   │   │
│    │                              │              │                        │   │
│    │ Game Integration:           │              │ Displays:              │   │
│    │ • HTTP server for game      │              │ • Integration status   │   │
│    │ • Token/port via JVM args   │              │ • Connect/settings UI  │   │
│    │ • Playback endpoints        │              │ • Now playing          │   │
│    │                              │              │                        │   │
│    └────────────────────────────┘              └────────────────────────┘   │
│                                                                                │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │              integrationSettings.ts (Lightweight Aggregate)            │  │
│  │                                                                         │  │
│  │  • Re-exports DEFAULT_SPOTIFY_CLIENT_ID                               │  │
│  │  • Re-exports DEFAULT_DISCORD_APPLICATION_ID                          │  │
│  │  • Provides read/writeIntegrationSettings() for backward compatibility │  │
│  │  • Maintains IntegrationSettings interface                            │  │
│  │                                                                         │  │
│  │  ✅ Backward Compatible - Old code still works!                       │  │
│  │  ✅ No breaking changes                                               │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│                                                                                │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow

```
                        ┌─────────────────────────────┐
                        │  Launcher Startup (main.ts) │
                        └──────────────┬──────────────┘
                                       │
                        ┌──────────────▼──────────────┐
                        │  Read Integration Settings   │
                        │  (integrationSettings.ts)    │
                        └──────────────┬──────────────┘
                                       │
                   ┌───────────────────┴────────────────────┐
                   │                                        │
        ┌──────────▼──────────┐              ┌─────────────▼──────────┐
        │ Load Spotify Config  │              │ Load Discord Config    │
        │ (spotifySettings.ts) │              │ (discordSettings.ts)   │
        └──────────┬──────────┘              └───────────┬────────────┘
                   │                                      │
        ┌──────────▼──────────┐              ┌─────────────▼──────────┐
        │ Initialize Spotify  │              │ Initialize Discord     │
        │ Service             │              │ Presence Service       │
        │ (spotify.ts)        │              │ (discordPresence.ts)   │
        └──────────┬──────────┘              └───────────┬────────────┘
                   │                                      │
        ┌──────────▼──────────┐              ┌─────────────▼──────────┐
        │ User can:           │              │ Updates status when:   │
        │ • Connect account   │              │ • Game launches        │
        │ • View now playing  │              │ • Music starts         │
        │ • Control playback  │              │ • User changes status  │
        └─────────────────────┘              └────────────────────────┘
```

---

## 📊 Module Dependencies

```
main.ts
├── Imports from integrationSettings.ts
│   ├── DEFAULT_INTEGRATION_SETTINGS
│   ├── readIntegrationSettings()
│   ├── writeIntegrationSettings()
│   └── IntegrationSettings type
│
├── Imports from spotify.ts
│   ├── SpotifyService
│   └── SpotifyControl
│
└── Imports from discordPresence.ts
    └── DiscordPresenceService

spotify.ts
└── (No imports from settings in current version - could be enhanced)

spotifySettings.ts
└── No internal dependencies (pure utility)

integrationSettings.ts
├── Imports from spotify.ts (types only)
├── Imports from discordPresence.ts (types only)
├── Imports from spotifySettings.ts (types)
└── Imports from discordSettings.ts (types)

spotifyControlBridge.ts
└── Depends on spotify.ts (SpotifyService integration)

discordPresence.ts
└── Depends on presence.ts (PresenceService)
```

---

## 🎯 Configuration Files

```
~/.config/Solkair/launcher/              (Linux/macOS)
%AppData%\Solkair\launcher\              (Windows)
├── integration-settings.json             ← Loads via integrationSettings.ts
│   {
│     "discordApplicationId": "1580004670351343789",
│     "spotifyClientId": "ff2efa5d02f06e5abd8b95868f8fc11"
│   }
│
├── [optional] spotify-tokens.json        ← Encrypted via SafeStorage
│   {
│     "clientId": "ff2efa5d02f06e5abd8b95868f8fc11",
│     "accessToken": "[ENCRYPTED]",
│     "refreshToken": "[ENCRYPTED]",
│     "expiresAt": 1702000000000
│   }
│
└── [optional] launcher-settings.json    ← Launcher config
```

---

## 🔐 Security Architecture

```
                  ┌─────────────────────────────┐
                  │  Spotify OAuth Flow (PKCE)  │
                  └──────────────┬──────────────┘
                                 │
                  ┌──────────────▼──────────────┐
                  │  Generate code_challenge    │
                  │  (Cryptographic proof)      │
                  └──────────────┬──────────────┘
                                 │
                  ┌──────────────▼──────────────┐
                  │  User authenticates         │
                  │  with Spotify               │
                  └──────────────┬──────────────┘
                                 │
                  ┌──────────────▼──────────────┐
                  │  Spotify returns auth code  │
                  └──────────────┬──────────────┘
                                 │
                  ┌──────────────▼──────────────┐
                  │  Exchange code + proof      │
                  │  for access token           │
                  └──────────────┬──────────────┘
                                 │
                  ┌──────────────▼──────────────┐
                  │  Encrypt token with         │
                  │  Electron SafeStorage       │
                  │  (Windows: DPAPI)           │
                  │  (macOS: Keychain)          │
                  │  (Linux: Pass)              │
                  └──────────────┬──────────────┘
                                 │
                  ┌──────────────▼──────────────┐
                  │  Store encrypted token      │
                  │  in ~/.config/Solkair/      │
                  │  (readable by OS only)      │
                  └─────────────────────────────┘
```

---

## 📝 File Purpose Reference

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ File                      │ Purpose              │ Lines │ Type              │
├─────────────────────────────────────────────────────────────────────────────┤
│ spotifySettings.ts        │ Spotify config      │ ~100  │ Configuration     │
│ spotifySettings.js        │ Compiled version    │ ~90   │ Compiled JS       │
│ discordSettings.ts        │ Discord config      │ ~90   │ Configuration     │
│ discordSettings.js        │ Compiled version    │ ~85   │ Compiled JS       │
│ integrationSettings.ts    │ Aggregate (backward │ ~70   │ Aggregate Layer   │
│                           │ compatible)         │       │                   │
│ integrationSettings.js    │ Compiled version    │ ~65   │ Compiled JS       │
│ spotify.ts                │ Spotify service     │ ~400  │ Service Class     │
│ spotifyControlBridge.ts   │ Game integration    │ ~200  │ Game Bridge       │
│ discordPresence.ts        │ Discord service     │ ~300  │ Service Class     │
│ main.ts                   │ Electron entry      │ ~600  │ Main Entry Point  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Key Benefits Illustrated

```
OLD APPROACH:
┌──────────────────────────────────────────┐
│   integrationSettings.ts (ALL-IN-ONE)    │
├──────────────────────────────────────────┤
│ • Spotify Client ID config               │
│ • Discord Application ID config          │
│ • Spotify validation                     │
│ • Discord file I/O                       │
│ • Spotify file I/O                       │
│ • Shared error handling                  │
│ • 150+ lines of mixed concerns           │
└──────────────────────────────────────────┘
❌ Hard to maintain
❌ Difficult to test
❌ Monolithic

NEW APPROACH:
┌────────────────────────┐  ┌────────────────────────┐  ┌──────────────┐
│ spotifySettings.ts     │  │ discordSettings.ts     │  │ integration  │
│ (Spotify config only)  │  │ (Discord config only)  │  │ Settings.ts  │
├────────────────────────┤  ├────────────────────────┤  │ (Aggregate)  │
│ • Client ID            │  │ • Application ID       │  ├──────────────┤
│ • File I/O             │  │ • File I/O             │  │ Re-exports   │
│ • Validation           │  │ • Error handling       │  │ Backward     │
│ • ~100 lines focused   │  │ • ~90 lines focused    │  │ compatible   │
└────────────────────────┘  └────────────────────────┘  │ layer        │
                                                         └──────────────┘
✅ Easy to maintain
✅ Easy to test
✅ Modular & Scalable
✅ Professional
```

---

## 📚 Quick Navigation

| Want to... | Go to... |
|-----------|----------|
| Understand overall structure | 👈 This file |
| See API documentation | [SPOTIFY_SETTINGS_REFACTOR.md](../SPOTIFY_SETTINGS_REFACTOR.md) |
| Understand all changes | [SPOTIFY_INTEGRATION_COMPLETE.md](../SPOTIFY_INTEGRATION_COMPLETE.md) |
| Compare before/after | [INTEGRATION_REFACTOR_BEFORE_AFTER.md](../INTEGRATION_REFACTOR_BEFORE_AFTER.md) |
| Use Spotify in code | [spotify.ts](../packages/launcher-desktop/electron/spotify.ts) |
| Use Spotify config | [spotifySettings.ts](../packages/launcher-desktop/electron/spotifySettings.ts) |

---

Your Spotify integration is now organized, professional, and ready to scale! 🎵🚀
