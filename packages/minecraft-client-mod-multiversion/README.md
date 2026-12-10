# Solkair multi-version client mod

Run `gradlew.bat build` with JDK 25 to build the five exact-version Fabric
client mods in `dist`. The 1.21.11 jar runs on Java 21; 26.1–26.4 require
Java 25. Each jar needs Fabric Loader 0.20.1 or later and a matching Fabric
API. These are separate from the existing 1.21.4 Solkair client mod.

The launcher supplies the local bridge connection and secret when it launches
the game. The mod queues friend alerts until a world is loaded, limits repeated
alerts, and only reports a multiplayer server when launcher sharing is enabled.
Alerts use Minecraft's advancement toast background and level-up sound. The
status HUD currently shows FPS.

Optional `config/solkair-hud.properties` settings are `friendAlerts=true`,
`hudEnabled=true`, `x=6`, and `y=6`. Restart the game after changing them.
Invalid settings are reported rather than silently ignored.

Run `npm run build:mod:multiversion --prefix packages\launcher-desktop` from the
suite root to prepare these jars and checksum-verified Fabric API dependencies
for launcher packaging. The launcher installs the matching pair for supported
Fabric launches, and refuses to overwrite conflicting or modified mods.
Live in-game verification is still required.
