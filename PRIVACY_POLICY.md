# Privacy Policy

**Last Updated:** December 8, 2026  
**Effective Date:** December 8, 2026  
**Version:** 1.0

---

## 1. Introduction

Solkair Launcher ("we," "us," "our," or "Company") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our launcher application, website, and related services.

**Please read this Privacy Policy carefully.** If you do not agree with our policies and practices, please do not use our services.

---

## 2. Information We Collect

### 2.1 Information You Provide Directly

#### **Microsoft Account Information**
When you sign in with your Microsoft account, we collect:
- Minecraft username
- Minecraft UUID (unique identifier)
- Minecraft profile skin URL
- Microsoft account name (email)
- Access token & refresh token (encrypted and stored locally)
- Server list preferences

**Purpose:** To authenticate you with Minecraft servers and store your game launch preferences.

**How it's stored:** Refresh tokens are encrypted using Electron's `safeStorage` before being saved to your device's local database.

#### **Spotify Integration (Optional)**
When you connect Spotify, we collect:
- Spotify Client ID (provided by you)
- Spotify access token & refresh token
- Current playing track information (title, artists, album)
- Playback state (playing/paused, progress)

**Purpose:** To display now-playing information and allow playback controls in the launcher and in-game.

**How it's stored:** Spotify tokens are encrypted using Electron's `safeStorage` on your local device. We do NOT transmit tokens to external servers.

#### **Discord Integration (Optional)**
When you configure Discord Rich Presence, we collect:
- Discord Application ID (provided by you)

**Purpose:** To display your activity in Discord (e.g., "Playing Minecraft 1.20.1 on Example Server").

**How it's stored:** Stored locally in the launcher configuration file on your device.

#### **Server Profile & Game Settings**
- Server addresses and connection preferences
- Game version selections
- Launcher theme preferences
- Java runtime path
- Minecraft and logs directory paths
- Mod and resource pack selections
- Mod loader preferences (Fabric, Forge, etc.)

**Purpose:** To remember your preferences and provide a personalized launcher experience.

**How it's stored:** Stored locally in JSON configuration files on your device.

#### **Friends & Presence Data (Optional)**
If you use the friend system, we collect:
- Your username
- Your UUID
- Your online status
- Position data (if proximity chat is enabled)
- Friend requests and friend list

**Purpose:** To enable the friend system and proximity chat features.

**How it's stored:** Stored on the Solkair Presence Service (see Section 3.1).

---

### 2.2 Information Collected Automatically

#### **Game Logs**
When you launch Minecraft through Solkair, we automatically create local log files containing:
- Game startup commands
- Game output and console messages
- Mod loading information
- Crash dumps (if the game crashes)

**Purpose:** To help debug issues and troubleshoot problems.

**How it's stored:** Stored locally in your configured logs directory on your device. These files are NOT sent to our servers.

#### **Launcher Analytics (Optional - Future Feature)**
When telemetry is enabled (optional and disabled by default), we may collect:
- Launcher version
- Operating system version
- Game versions launched
- Mods/resource packs used (without identifying content)
- Crash reports
- Feature usage statistics

**Purpose:** To improve the launcher's stability and understand user behavior.

**How it's stored:** Sent to our analytics server if explicitly enabled in settings.

---

## 3. Information Shared With Third Parties

### 3.1 Solkair Presence Service
When you enable the friend system, we transmit to our Solkair Presence Service:
- Your username and UUID
- Online/offline status
- Position data (latitude/longitude equivalent in Minecraft world)
- Friend requests and friend list

**Purpose:** To enable cross-player communication and the friend system.

**Data Security:** The Presence Service is an in-memory prototype in development. Data is NOT persistently stored and is lost when the service restarts. The prototype does NOT authenticate identities; do not use with real accounts or expose publicly until authentication is implemented.

**You can opt-out:** Disable the friend system in launcher settings to prevent this data sharing.

### 3.2 Microsoft Authentication
When you sign in, we transmit to Microsoft:
- Your sign-in credentials (securely via PKCE OAuth)
- Your Minecraft profile request

**Purpose:** To verify your Minecraft account ownership and retrieve your profile.

**Microsoft's Privacy Policy:** https://privacy.microsoft.com/en-us/privacystatement

### 3.3 Spotify
When you connect Spotify, we transmit to Spotify:
- Your authorization request (via secure PKCE flow)
- Playback commands (play, pause, next, previous)

**Purpose:** To authorize your Spotify connection and control playback.

**Spotify's Privacy Policy:** https://www.spotify.com/legal/privacy-policy/

**Important:** Spotify tokens are stored locally on your device and are NOT transmitted to Solkair servers.

### 3.4 Discord
When you use Discord Rich Presence, we transmit to Discord:
- Your Minecraft game activity (version, server, playtime)

**Purpose:** To display your activity in Discord.

**Discord's Privacy Policy:** https://discord.com/privacy

### 3.5 Modrinth
When you search for mods and resource packs, we transmit to Modrinth:
- Your search queries
- Mod/resource pack download requests

**Purpose:** To fetch mod and resource pack data.

**Modrinth's Privacy Policy:** https://modrinth.com/privacy

### 3.6 Mojang/Microsoft (Minecraft)
When you launch Minecraft, we transmit to Mojang:
- Your authentication token
- Your UUID and username
- Game telemetry (if enabled in Minecraft settings)

**Purpose:** To launch and authenticate your Minecraft game.

**Mojang's Privacy Policy:** https://www.microsoft.com/en-us/servicesagreement/

---

## 4. Data Security

### 4.1 Encryption
- **Local Storage:** Sensitive tokens (Microsoft refresh token, Spotify token) are encrypted using Electron's `safeStorage` API, which uses OS-level credential storage.
- **In Transit:** All communication with external services uses HTTPS/TLS encryption.

### 4.2 What We DON'T Store
- ❌ Passwords (we use OAuth tokens instead)
- ❌ IP addresses
- ❌ Screen recordings or player positions (unless proximity chat is enabled)
- ❌ Credit card or payment information
- ❌ Personally identifiable information beyond username/UUID

### 4.3 Data Retention
- **Local data:** Retained on your device indefinitely until you uninstall the launcher or manually delete files.
- **Presence server data:** Not retained (in-memory prototype; lost on restart).
- **Log files:** Retained for 30 days or until manually deleted.
- **Encrypted tokens:** Retained until you disconnect the integration or uninstall the launcher.

---

## 5. Your Rights

### 5.1 Access & Deletion
You have the right to:
- **Access:** View all data stored locally by the launcher (found in `%APPDATA%\Solkair Launcher\` on Windows)
- **Delete:** Remove any integration by disconnecting it in the launcher's Integrations settings
- **Export:** Manually copy your launcher configuration or logs

### 5.2 GDPR Compliance (European Users)
If you are located in the European Union, you have additional rights:
- **Right to Access:** Request a copy of your data
- **Right to Erasure:** Request deletion of your data
- **Right to Portability:** Request your data in a machine-readable format
- **Right to Object:** Object to processing of your data

**To exercise these rights, email:** [privacy@solkair.com](mailto:privacy@solkair.com)

### 5.3 CCPA Compliance (California Users)
If you are a California resident, you have the right to:
- Know what personal information is collected
- Know whether personal information is sold or disclosed
- Delete personal information collected from you
- Opt-out of the sale/disclosure of personal information

**To exercise these rights, email:** [privacy@solkair.com](mailto:privacy@solkair.com)

---

## 6. Children's Privacy

Solkair Launcher is **not intended for children under 13**. We do not knowingly collect information from children under 13. If we become aware that a child under 13 has provided us with information, we will delete such information and terminate the child's account.

**Age Verification:** Minecraft's Terms of Service requires players to be at least 13 years old (or the legal age in their jurisdiction).

---

## 7. Third-Party Services

Solkair Launcher integrates with the following third-party services:

| Service | Purpose | Data Shared | Privacy Policy |
|---------|---------|-------------|-----------------|
| **Microsoft** | Authentication | Account, tokens | [microsoft.com/privacy](https://privacy.microsoft.com) |
| **Spotify** | Music control | OAuth tokens | [spotify.com/privacy](https://www.spotify.com/legal/privacy-policy/) |
| **Discord** | Activity display | Game info | [discord.com/privacy](https://discord.com/privacy) |
| **Modrinth** | Mod search | Search queries | [modrinth.com/privacy](https://modrinth.com/privacy) |
| **Mojang** | Game launch | Auth token | [microsoft.com/privacy](https://privacy.microsoft.com) |

Each third party has its own privacy policy. We are not responsible for their privacy practices.

---

## 8. Data Sharing & Disclosure

We will NOT sell, rent, or lease your personal information to third parties.

We MAY disclose your information in the following cases:
1. **Legal Requirement:** When required by law, court order, or government request
2. **Safety:** To protect the safety and security of our services or users
3. **Business Transfer:** In the event of merger, acquisition, or bankruptcy
4. **Service Providers:** To vendors who help us operate the launcher (with confidentiality agreements)

---

## 9. Changes to This Privacy Policy

We may update this Privacy Policy from time to time. Changes will be effective immediately upon posting to this page. Your continued use of Solkair Launcher after changes constitutes your acceptance of the new Privacy Policy.

We will notify you of significant changes via:
- In-app notification
- Discord announcement
- GitHub release notes

---

## 10. Contact Us

If you have questions about this Privacy Policy or our privacy practices, please contact us at:

**Email:** [privacy@solkair.com](mailto:privacy@solkair.com)  
**Discord:** [Join our server](#) → #support  
**GitHub Issues:** [solkair-launcher/issues](#)

**Mailing Address:**  
Solkair  
[Your Address Here]  
[City, State/Country]

---

## 11. Data Processing Addendum

If you are using Solkair Launcher in a business context (e.g., for a Minecraft server or content creation), please contact us for a Data Processing Addendum (DPA).

---

## 12. Summary

**We collect:**
✅ Microsoft account (for auth)  
✅ Spotify token (optional, encrypted locally)  
✅ Game preferences & settings (locally)  
✅ Game logs (locally, never transmitted)  
✅ Optional: friend/presence data (opt-in)  

**We DON'T collect:**
❌ Passwords  
❌ Payment information  
❌ IP addresses  
❌ Usage analytics (unless explicitly enabled)  
❌ Telemetry by default  

**Your data is:**
🔒 Encrypted (sensitive data)  
📱 Stored locally (on your device)  
🚫 Not sold or shared with third parties  
✏️ Under your control (you can delete anytime)  

---

**By using Solkair Launcher, you agree to this Privacy Policy.**

For questions, contact: [privacy@solkair.com](mailto:privacy@solkair.com)
