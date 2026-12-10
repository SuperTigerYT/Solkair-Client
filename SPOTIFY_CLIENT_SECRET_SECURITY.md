# ⚠️ Spotify Client Secret - Security Guide

## Important: Client Secret Should NOT Be in Launcher Code

If a client secret has been exposed, rotate it in the Spotify Developer Dashboard.

**⚠️ CRITICAL: Do NOT put this in the launcher code or any client-side files.**

---

## Why Client Secret Must Be Hidden

| Aspect | Details |
|--------|---------|
| **What it does** | Authenticates your Spotify app to Spotify's servers |
| **Who should have it** | Only your backend server (NOT the launcher client) |
| **If exposed** | Anyone could impersonate your app and steal user data |
| **Current approach** | Launcher uses PKCE flow (doesn't need Client Secret) ✅ |

---

## ✅ Your Current Setup (SECURE)

The launcher uses **PKCE OAuth Flow** which is specifically designed for client-side apps:

```
Launcher (Client-Side):
├── Client ID: 005c10a824fc412193c9dc599381bdf3  ✅ Public (OK)
└── NO Client Secret needed                       ✅ Secure

Spotify Authorization:
├── User logs in through browser
├── Authorization code returned to launcher
├── Code exchanged for access token (without needing secret)
└── Token encrypted and stored locally             ✅ Secure
```

---

## 🛑 What NOT To Do

```typescript
// ❌ NEVER DO THIS:
export const SPOTIFY_CLIENT_SECRET = "YOUR_CLIENT_SECRET";

// ❌ NEVER DO THIS:
const response = await fetch("https://accounts.spotify.com/api/token", {
  clientId: "005c10a824fc412193c9dc599381bdf3",
  clientSecret: "YOUR_CLIENT_SECRET",  // ❌ EXPOSED!
});

// ❌ NEVER DO THIS:
// Store in launcher config, environment variables visible to users, etc.
```

---

## ✅ What You Should Do

### Option 1: Use Client Secret in Backend Only (Recommended)

If you need to refresh tokens or access Spotify on behalf of users:

```typescript
// BACKEND (Node.js, Python, etc.) - NEVER expose this
const clientSecret = "YOUR_CLIENT_SECRET";

app.post("/api/spotify/refresh", (req, res) => {
  const { refreshToken } = req.body;
  
  const auth = Buffer.from(
    `${CLIENT_ID}:${clientSecret}`
  ).toString("base64");
  
  // Exchange refresh token for new access token
  // This happens on the backend where the secret is safe
});
```

### Option 2: Keep Secret Safe in Environment Variables

```bash
# .env.local (NEVER commit to git!)
SPOTIFY_CLIENT_ID=005c10a824fc412193c9dc599381bdf3
SPOTIFY_CLIENT_SECRET=YOUR_CLIENT_SECRET

# .gitignore (make sure .env files are ignored)
.env.local
.env
```

### Option 3: Store in Secure Backend Service

Use a backend API to handle Spotify token refresh:

```typescript
// In launcher (safe)
const { newAccessToken } = await fetch("http://your-server.com/spotify/refresh", {
  method: "POST",
  body: JSON.stringify({ refreshToken: currentRefreshToken })
});

// On your backend (secret is safe here)
// Client secret is used here and never exposed to launcher
```

---

## 🔐 Current Implementation Status

### ✅ What We Updated
- Spotify Client ID: `005c10a824fc412193c9dc599381bdf3` (Updated)
- Files updated: spotifySettings.ts, integrationSettings.ts, compiled .js versions

### ✅ What We Did NOT Do
- Did NOT add Client Secret to launcher
- Did NOT add Client Secret to any config files
- Did NOT expose credentials

### ✅ Security Level
Your launcher is using **PKCE (Proof Key for Code Exchange)**, which is:
- ✅ Secure for client-side apps
- ✅ Recommended by Spotify for desktop/mobile apps
- ✅ Does NOT require Client Secret
- ✅ Uses cryptographic proof instead

---

## 📋 Security Checklist

Before going live:

- [ ] Client Secret is NOT in launcher code
- [ ] Client Secret is NOT in git repository
- [ ] Client Secret is NOT in config files
- [ ] Client Secret is only in backend/environment
- [ ] `.env` files are in `.gitignore`
- [ ] Launcher only contains Client ID (`005c10a824fc412193c9dc599381bdf3`)
- [ ] Tokens are encrypted using Electron SafeStorage ✅

---

## 🚀 Your New Client ID Is Ready

Updated files:
- ✅ `spotifySettings.ts`
- ✅ `integrationSettings.ts`
- ✅ `dist-electron/spotifySettings.js`
- ✅ `dist-electron/integrationSettings.js`

New Client ID: `005c10a824fc412193c9dc599381bdf3`

**Your launcher is ready to use the new Spotify app!** 🎵

---

## 📚 More Information

- [Spotify OAuth Documentation](https://developer.spotify.com/documentation/general/guides/authorization/)
- [PKCE Flow Explanation](https://developer.spotify.com/documentation/general/guides/authorization/code-flow/)
- [Best Practices for Secrets Management](https://owasp.org/www-project-top-ten/)

## ⚠️ Important

**Keep your client secret secure:**
1. Never commit it to git
2. Never put it in the launcher
3. Never share it publicly
4. Store only in secure backend services
5. Use environment variables with restricted access

The launcher uses PKCE and does not need the client secret.
