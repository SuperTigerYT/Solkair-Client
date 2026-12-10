# Solkair Client Suite

Starter workspace for the Solkair launcher and client mod.

## 🔗 Important Links

- **[Privacy Policy](./PRIVACY_POLICY.md)** - How we handle your data
- **[Terms of Service](./TERMS_OF_SERVICE.md)** - User agreement and rules
- **[Legal & Compliance](./docs/LEGAL.md)** - Additional legal information

## Requirements

- Node.js and npm
- Visual Studio C++ Build Tools on Windows (required to compile `better-sqlite3` when no prebuilt binary is available)
- JDK 25 for builds and an available JDK 21 toolchain for the older Fabric mod; use the checked-in Gradle wrappers

## Launcher

```powershell
npm install
npm run dev
```

Use `npm run build` to build and typecheck the launcher packages.
The installed Electron renderer loads Vite assets with relative paths for `file://`
compatibility. Microsoft Device Code sign-in is connected, and settings, server profiles,
Modrinth search, file import, and launcher logs are available in the desktop UI.

The home screen reads the official Mojang version manifest and includes releases, snapshots,
historical Beta, and Alpha builds. Selecting **Play Now** downloads the selected version's Minecraft files, libraries, and
assets into the configured Minecraft directory, then starts the game. Selecting a server
uses Minecraft Quick Play to connect after launch. This requires an owned Microsoft
Minecraft account.
The version chooser opens with **All versions** selected and searches the live Mojang
catalog, including classic/indev-era entries where metadata is available.

The Servers panel starts with popular Java servers and supports custom profiles with an
optional Minecraft version requirement. Profiles are stored in the launcher's
`launcher-state.json`; each card has select, copy-address, open-Minecraft-folder, and delete
actions. The panel checks server status directly using Minecraft's status protocol and
shows online state, latency, player count, version, or a connection error. The Settings
panel includes English, Spanish, Japanese, Chinese (Singapore),
French, and Dutch; Emerald, Crimson, Amethyst, Ocean, Sunset, Rose, Gold, Arctic, Indigo,
and custom accent themes; System, Rounded, Serif,
and Monospace launcher fonts; Minecraft and log folder
selection; Java detection; and checksum-verified Temurin JRE downloads for Java 8, 17, and
21, and 25 on Windows 64-bit. The launcher reads the required Java major version from the
selected official Minecraft metadata and selects or downloads the matching managed runtime
when the configured Java does not match (Minecraft's Java 16 requirement uses Java 17).
Game output is saved as timestamped files in the configured logs
folder and is also viewable in the launcher.

The **Minecraft Bedrock** button below **View game logs** launches an existing Minecraft
for Windows installation for the current Windows user. It does not install or purchase the
game; Bedrock manages its own account, worlds, and settings.

The signed-in profile card previews the account's Mojang skin, including classic or slim
arms and outer layers. The original PNG is cached locally for offline previews; use
**Customize skin** → **Refresh skin** after changing the account skin. Import transparent
64×64 or 128×128 skin-layout PNGs as ordered layers, toggle them, adjust opacity, and
export the composite. These overlays affect only the launcher preview and exported file:
they do not modify the cached original or upload a skin to Minecraft. Legacy 64×32 skins
are expanded for preview/export. Accounts without a custom skin show the fallback preview.

The customization panel also saves local skin and cape PNG presets and displays front and
back previews. Local capes are preview-only and are not visible in Minecraft or multiplayer.
Select an imported preset to rename or remove it; removing it does not change the Minecraft profile.
Use **Load owned capes** to equip or clear an official cape already owned by the signed-in
account. **Upload** changes the Minecraft profile to the selected imported skin without overlays.
**Sync preview to Minecraft** explicitly uploads the displayed 64×64 composite, including enabled
overlays, after confirmation; 128×128 previews cannot be synced to the Minecraft profile.
Refreshing after syncing may apply enabled overlays again to the newly uploaded profile skin,
so disable them if necessary. Export saves the selected preview with its overlays. Refresh
the skin to update the cached official cape after changing it; profile changes can take time
to appear. Skin and cape profile actions require an authenticated Minecraft account.

Quick Versions contains the latest release, eight optional instance slots, and the version
library. Use a plus slot to choose a Minecraft version, vanilla or Fabric, a Fabric loader
version, mods, and optional resource or shader packs. Each instance has its own game folder,
including separate `mods`, `resourcepacks`, `shaderpacks`, and worlds. Select an instance and
use **Instance folder** to add compatible mods manually. Right-click a filled quick slot (or
focus it and press Shift+F10) to edit it or remove it. Editing keeps its files, but changing
the game version or loader may make existing mods incompatible. Removing a quick slot preserves
its folder and worlds.

Play supports vanilla and Fabric; Forge, NeoForge and Quilt launch profiles are not yet
supported. For the shared Minecraft folder, choose **Fabric** beside Play to load compatible
Fabric mods; vanilla does not load mods. Mods must match the game and loader version.
The instance setup browser searches Modrinth for compatible content; its sort options apply
to the current search results. Downloads are checksum-verified and required Modrinth
dependencies are installed when available. Conflicting pinned dependencies within one
project's dependency tree are reported; compatibility across separately selected mods is not
automatically resolved. CurseForge is hidden from the setup UI pending API approval.
Search results show the author and license reported by Modrinth, when available, and link to
the project page. The Mods library also credits the bundled Solkair client mod and Fabric API.
Attribution for other automatically installed dependencies and imported local files is not
currently retained in the launcher.

Selecting a shader pack in a Fabric instance also installs compatible Iris and Sodium from
Modrinth. Resource packs and shader packs are installed into the instance; enable them in
Minecraft's resource pack and shader settings. Vanilla instances cannot use shaders without
a compatible shader mod. Balm is a library, not a shader loader.

Modpacks can be imported from `.mrpack` files into the launcher's local content library;
importing a pack does not create a playable quick instance. The development-only offline test
profile is not accepted for game launches.

### Offline development profile

The fake account control is available only in unpackaged Electron development builds when
`SOLKAIR_ENABLE_DEV_TEST_PROFILE=1` is set. In PowerShell, enable it before starting:

```powershell
$env:SOLKAIR_ENABLE_DEV_TEST_PROFILE = "1"
npm run dev
```

The profile is clearly labeled and stored separately from Microsoft sessions with a
non-credential placeholder. It is not exposed by packaged builds and cannot supply a
Microsoft refresh token.

### Presence and friends

The desktop app connects to the configured Socket.IO presence service when an account is
active. It defaults to the supplied Azure endpoint; set `SOLKAIR_PRESENCE_URL` before
launching the app to use another compatible service. Minecraft session verification happens
with Mojang; the Minecraft token is not sent to the friends service. The friends control shows connection state,
incoming requests, and online friends. Add friends by username while they are online, or by
their player ID when they are offline; the friends panel can copy your own ID. Joining a
friend uses Solkair's built-in Minecraft launcher, asks which official Minecraft version
to use, and can remember that choice locally for each friend. Solkair does not discover or
launch PrismLauncher profiles; existing PrismLauncher files are left untouched.
The panel can block a friend, requester, or player ID, and unblock a blocked ID.
Blocking removes the friendship and pending requests; unblocking does not restore them.
These controls require the updated friends service to be deployed.

Server sharing is off by default and must be enabled in the Friends panel for each account
session. The client mod reports a multiplayer server only after the game connects, and the
launcher sends it only while sharing is enabled. Friend alerts appear as desktop notifications;
clicking a server alert opens the version/join flow if the advertised server is still current.
The friends service debounces server changes, so stopping sharing can take a few seconds to
reach friends.
On the first successful connection, the launcher emits the authenticated
`identity:register` Socket.IO event. The service must atomically assign the next global
player number and acknowledge with `{ "playerNumber": 1 }` (the developer test profile
uses reserved number `#0`). The launcher stores that number locally and displays it beside
the signed-in account. A service that does not implement this event leaves the number
pending; it must not assign numbers locally because that could create duplicates across
downloads.
For Fabric launches of Minecraft 1.21.11 and 26.1–26.4, the launcher installs the matching
Solkair client mod and Fabric API in the selected game's `mods` folder. This requires Fabric
Loader 0.20.1 or later. Existing compatible Fabric API installations are kept; conflicting or
modified mods are reported rather than overwritten. Other Minecraft versions do not receive
these versioned mods automatically. The existing 1.21.4 Solkair mod remains a separate,
manual installation. Incoming requests, friend-online events, and shared server changes
produce in-game toasts with a level-up sound through an authenticated local bridge. Alerts
are deduplicated and rate-limited.

To prepare the versioned jars before packaging the launcher, use JDK 25 and run
`npm run build:mod:multiversion --prefix packages\launcher-desktop`. This builds the client
mod and downloads checksum-verified Fabric API files from Modrinth. Fabric API is by the
FabricMC contributors, licensed under Apache-2.0; see its
[official project page](https://modrinth.com/mod/fabric-api). The upstream jars include the
license. The new versioned mod provides friend alerts and a configurable FPS HUD;
the additional features of the older 1.21.4 mod have not yet been ported. Live gameplay
verification is still required.

The older 1.21.4 Fabric client mod also includes proximity chat, opened with **V** (change it in
Minecraft's Controls menu). Players with the mod installed can exchange messages when they
are on the same server and dimension within 64 blocks. The game client connects to the same
`SOLKAIR_PRESENCE_URL` service and sends position updates; only nearby players receive each
message. This is a prototype relay, not server-authoritative chat: identities and positions
are not authenticated and can be spoofed.

## Microsoft account authentication

Register the launcher as a public/native client in Microsoft Entra and configure its client
ID externally. Core supports PKCE with a temporary `127.0.0.1` callback through
`authenticateMinecraft`; the desktop UI uses `SolkairMicrosoftAuth` Device Code sign-in
with a QR and manual-code fallback. Both flows check Xbox/XSTS access, Minecraft ownership,
and profile data. `SolkairMicrosoftAuth.refreshSession` uses the stored Microsoft refresh
token. No client secret is needed.

## Discord and Spotify

Open **Integrations** from the launcher home screen to view Discord Rich Presence and
connect Spotify. Discord uses the launcher's configured Application ID; keep the Discord
desktop app running. The activity switches between Solkair Launcher and the Minecraft
version/server while a game is running.

The integration IDs are not shown in the settings UI. Existing nonempty saved IDs are
preserved; blank IDs use the launcher's defaults. Spotify uses the configured Client ID.
The Spotify app must have `http://127.0.0.1:43821/callback` registered as a redirect URI.
Connect through the launcher's PKCE browser flow; the encrypted session is stored locally
with Electron `safeStorage`.
The launcher and Minecraft mod control the active Spotify device, so Spotify must be open
with a playback device available. Playback controls may require Spotify Premium.

In **Integrations**, paste a public Spotify playlist link or `spotify:playlist:` URI to
save it as a vinyl tile. Tiles are stored locally and can be removed or used to start the
playlist on the active Spotify device. Playing requires a connected Spotify Premium account.
**Enable shuffle when playing** turns on shuffle on the active Spotify
device after the playlist starts; when it is off, the device's current shuffle setting is
left unchanged. The launcher reports when Spotify has not confirmed the playlist switch.

The launcher home screen includes previous, play/pause, and next controls. In Minecraft,
press **N** (or change the binding in Minecraft's Controls menu) to open the Spotify
controls. A compact, draggable now-playing HUD is enabled by default; press **H** to open
the HUD layout editor and position it alongside other HUD elements. Game controls use an
authenticated bridge bound to `127.0.0.1`; Spotify credentials and commands are not sent
through the public presence service.

## Minecraft client mod

`npm run build:mod` builds the Fabric mod with the Windows Gradle wrapper and copies
`solkair-client-1.0.jar` to `packages/launcher-desktop/resources/client/`.
The FPS, CPS, ping, coordinates, and keystrokes HUD elements are independently
configurable and draggable in the in-game layout editor (default key: `H`). The shared
`config/solkair-client.json` schema is also represented by launcher-core's
`readClientConfig` and `writeClientConfig` helpers.

## Windows installer

Run `npm run package:win` with JDK 25 and an available JDK 21 toolchain to build both
mod projects, launcher core, desktop UI, and NSIS installer.
The installer offers English, Spanish, Japanese, Simplified Chinese, French, and Dutch.
Its selection sets the launcher language on a new installation; existing saved launcher
settings are preserved. The home-screen history, integrations, and playlist controls support
all six languages; launcher translation coverage is still incomplete.
The installer places the external `branding/` directory alongside the launcher executable
so its branding assets and configuration can be changed without rebuilding. The client
mod JAR is bundled under the install's `resources/client/` directory. The Windows
executable and installer shortcuts use `branding/icons/app.ico`; the dashboard logo is
loaded from the `clientLogo` entry in `branding/branding.config.json`.
Microsoft sign-in uses Device Code authorization with a QR and manual-code fallback.
Set `auth.microsoftClientId` in the external branding config (or `SOLKAIR_MICROSOFT_CLIENT_ID`)
to the public/native client ID from Microsoft Entra, and set `auth.tenant` to `consumers`
for personal Microsoft accounts. The refresh token is encrypted with Electron `safeStorage`
before it is saved in the SQLite session table. Configure the Entra app as a public client
and enable the device-code flow; no client secret is used.

### Launcher updates

Updates use stable GitHub Releases and require an explicitly configured release repository.
Build a release with a higher desktop package version and the chosen repository (replace both
placeholders; do not use this sample feed in a real installer):

```powershell
npm run build:mod
npm run build:mod:multiversion
npm run build
npm run dist:win --workspace packages\launcher-desktop -- --config.publish.provider=github --config.publish.owner=YOUR_OWNER --config.publish.repo=YOUR_REPOSITORY --publish never
```

The resulting installer embeds that repository and checks it on startup. A user must choose
to download, then choose to restart and install; Settings also offers a manual check.
Upload the installer, its `.blockmap`, and `latest.yml` to the stable GitHub Release. The
asset names must exactly match `latest.yml` and the blockmap URL (electron-builder's GitHub
metadata replaces spaces in filenames with hyphens, so rename the installer and blockmap
accordingly when uploading manually). Never publish the placeholder configuration. Installers
without an embedded feed show updates as unconfigured. Old installers without this updater
must be upgraded once manually.

Current Windows builds are unsigned. HTTPS and update checksums detect corrupted downloads but
do not replace code signing; sign releases and verify the installed upgrade before distributing.

Minecraft launches use official version metadata through Solkair's built-in launcher. The
app does not discover or launch PrismLauncher profiles, and existing PrismLauncher files
remain untouched. Quick slots create isolated Solkair-managed instances; instance backup and
performance-profile generation remain scaffolding. Modpacks imported from `.mrpack` files are stored in the
Electron user-data `content` directory; they are not yet attached to separately managed
instances. Java runtime downloads are currently limited to Windows 64-bit; other platforms
can select an existing Java executable.
