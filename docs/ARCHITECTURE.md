# Architecture

Reference layout for the Solkair workspace.

> This is the intended structure. The repository has not been reorganized to match it yet. Currently the launcher lives in `packages/launcher-desktop`, the shared code in `packages/launcher-core`, the mods in `packages/minecraft-client-mod*`, and the backend services in `presence-server/` and `solkair-friends-server/`.

```
SolkairWorkspace/
├── launcher/                          # Electron launcher (Solkair Launcher)
│   ├── src/
│   │   ├── main/
│   │   │   ├── index.js
│   │   │   ├── autoUpdater.js         # electron-updater + GitHub Releases logic
│   │   │   ├── fabricLauncher.js      # Fabric profile/instance launch + mod copy
│   │   │   └── loopbackBridge.js      # Local 127.0.0.1 bridge to Fabric client mod
│   │   ├── preload/
│   │   │   └── preload.js
│   │   └── renderer/
│   │       ├── skinCapeChanger.js     # Local presets + classic/slim + Mojang sync
│   │       ├── friendsPresence.js     # SolkairClient / Azure friends & alerts UI
│   │       └── mediaWidget.js         # Spotify OAuth PKCE & loopback integration
│   ├── assets/
│   │   ├── skins/                     # Local skin presets
│   │   ├── capes/                     # Local cape presets
│   │   ├── backgrounds/
│   │   └── icons/
│   ├── docs/
│   │   ├── RELEASING.md
│   │   ├── INSTALLER_BUILD_GUIDE.md
│   │   └── LEGAL.md
│   ├── release/
│   │   └── github-upload/             # Staged release bundle (not for source commits)
│   │       ├── Solkair-Launcher-Setup-0.1.1.exe
│   │       ├── Solkair-Launcher-Setup-0.1.1.exe.blockmap
│   │       ├── latest.yml
│   │       └── SHA256SUMS.txt
│   └── package.json
│
├── servers/                           # Backend services
│   ├── presence-server/
│   └── solkair-friends-server/        # Express + Socket.IO + Azure Table Storage
│
└── mod/                               # Multi-version Fabric client mod
    ├── settings.gradle
    ├── build.gradle
    ├── gradle.properties
    ├── common/
    │   └── src/main/java/net/solkair/client/
    │       ├── bridge/LauncherBridgeClient.java
    │       ├── model/FriendAlertEvent.java
    │       ├── config/SolkairHudConfig.java
    │       └── state/AlertQueue.java
    ├── versions/
    │   ├── 1.21.11/
    │   │   ├── build.gradle
    │   │   └── src/main/
    │   │       ├── java/net/solkair/client/fabric/
    │   │       │   ├── SolkairModClient.java
    │   │       │   ├── FriendAlertToast.java
    │   │       │   └── SolkairHudOverlay.java
    │   │       └── resources/fabric.mod.json
    │   ├── 26.1/
    │   ├── 26.2/
    │   ├── 26.3/
    │   └── 26.4/
    └── dist/                          # Built versioned .jars for launcher injection
        ├── solkairclient-1.21.11.jar
        ├── solkairclient-26.1.jar
        ├── solkairclient-26.2.jar
        ├── solkairclient-26.3.jar
        └── solkairclient-26.4.jar
```

Build output (`release/`, `dist/`, installers, jars) is not committed. The installer is published as a GitHub Release asset.
