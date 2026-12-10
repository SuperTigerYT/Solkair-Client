# Preparing a Windows launcher release

The launcher is currently distributed as an unsigned Windows x64 NSIS installer.
Publish the installer and its updater metadata on a **stable** GitHub Release in
`solkair/launcher`. Do not upload Minecraft game files or credentials.

## Build release assets

1. Update `packages/launcher-desktop/package.json` to the new release version.
2. From the repository root, build the client mods, app, and installer. Replace the
   version/repository only if you are intentionally building for a different feed.

   ```powershell
   npm run build:mod
   npm run build:mod:multiversion
   npm run build
   npm run dist:win --workspace packages\launcher-desktop -- --config.publish.provider=github --config.publish.owner=solkair --config.publish.repo=launcher --publish never
   ```

3. Prepare the exact files to attach to the GitHub Release:

   ```powershell
   npm run release:prepare --workspace @solkair/launcher-desktop
   ```

   This checks that the package version, `latest.yml`, installer size, and updater
   SHA-512 agree. It stages the installer and blockmap under the filenames expected
   by `latest.yml`, and writes `SHA256SUMS.txt`, in `release\github-upload\`.
   Do not edit or rename the staged files after generating the checksums. To stage
   another build, remove only the old `release\github-upload` folder first.

## Publish on GitHub

1. Create a stable release tagged `v<version>` (for example, `v0.1.2`) in
   `https://github.com/solkair/launcher/releases/new`. Do not mark it as a pre-release:
   stable updater clients ignore pre-releases.
2. Attach every file in `release\github-upload\`: the `.exe`, its `.blockmap`,
   `latest.yml`, and `SHA256SUMS.txt`.
3. Add release notes that state the version, notable changes, minimum supported
   Windows version, supported Minecraft/Fabric versions, and known issues. Include
   these install instructions:
   - Download `Solkair-Launcher-Setup-<version>.exe` from the Assets section.
   - Optionally verify the download using the matching line in `SHA256SUMS.txt`:

     ```powershell
     Get-FileHash ".\Solkair-Launcher-Setup-<version>.exe" -Algorithm SHA256
     ```

   - Run the installer, choose an install location, and launch Solkair Launcher from
     the Start menu or desktop shortcut.
   - The installer is unsigned, so Windows SmartScreen may show a warning. Only
     continue if the installer came from the official Solkair release page and its
     checksum matches.
4. After publishing, open the release page and confirm all four assets are present.
   Install the published build on a clean Windows account, then verify its update
   check and an upgrade to a later stable release before announcing it.

The launcher downloads Minecraft files from official metadata when a player launches
the game. Never bundle Minecraft game binaries or assets in the launcher release.
Respect the licenses and redistribution terms of all mods and other included content.
