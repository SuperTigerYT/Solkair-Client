# 🔍 Spotify Client ID Diagnostic Guide

## Your Current Client ID

```
005c10a824fc412193c9dc599381bdf3
```

**Character count:** 32 characters (correct for Spotify)

---

## ✅ Quick Verification Steps

### Step 1: Check the Exact URL Being Sent

When you click "Connect Spotify" in the launcher:
1. Look at the **browser address bar** when it shows the error
2. Copy the full URL
3. Find the `client_id=` parameter
4. **Verify it matches exactly:** `005c10a824fc412193c9dc599381bdf3`

If it doesn't match or has spaces/newlines, that's the problem!

---

### Step 2: Test Direct URL

Copy this URL and paste it directly in your browser:

```
https://accounts.spotify.com/authorize?client_id=005c10a824fc412193c9dc599381bdf3&response_type=code&redirect_uri=http%3A%2F%2F127.0.0.1%3A43821%2Fcallback&scope=user-read-currently-playing%20user-modify-playback-state&state=test123&code_challenge_method=S256&code_challenge=Fu7BvxGavpget5gwccJC3z_Is7a3XWIUHNIYKPuMaXQ
```

**Expected:**
- ✅ Spotify login page appears
- ✅ No "client_id: Invalid" error

**If you still get the error:**
- The Client ID in your Spotify app dashboard is different
- Or your Spotify app was deleted/disabled

---

## 🔧 Diagnostic Checklist

### 1️⃣ Verify in Spotify Developer Dashboard

Go to https://developer.spotify.com/dashboard/applications

- [ ] Find your app (should be named something like "Solkair Launcher")
- [ ] Click on it
- [ ] Check **Client ID** field - should be: `005c10a824fc412193c9dc599381bdf3`
- [ ] Check **Redirect URIs** - should include: `http://127.0.0.1:43821/callback`
- [ ] Check app status - should be **Active** (not "In Development" expired)
- [ ] Check **User Management** - is your Spotify account listed?

### 2️⃣ Check for Hidden Characters

Run this in PowerShell to verify no extra spaces:

```powershell
# Check spotifySettings.ts
$content = Get-Content "D:\Solkair Client\packages\launcher-desktop\electron\spotifySettings.ts" -Raw
$clientId = $content | Select-String 'DEFAULT_SPOTIFY_CLIENT_ID = "([^"]+)"' | % { $_.Matches[0].Groups[1].Value }
Write-Host "Client ID: '$clientId'"
Write-Host "Length: $($clientId.Length)"
Write-Host "Hex: $([System.BitConverter]::ToString([System.Text.Encoding]::UTF8.GetBytes($clientId)))"
```

Should show:
```
Client ID: '005c10a824fc412193c9dc599381bdf3'
Length: 32
Hex: 30-30-35-63-31-30-61-38-32-34-66-63-34-31-32-31-39-33-63-39-64-63-35-39-39-33-38-31-62-64-66-33
```

### 3️⃣ Verify File Compilation

Check that the compiled .js file has the correct Client ID:

```powershell
# Check compiled JavaScript
Get-Content "D:\Solkair Client\packages\launcher-desktop\dist-electron\spotifySettings.js" | 
  Select-String "DEFAULT_SPOTIFY_CLIENT_ID"
```

Should show:
```
exports.DEFAULT_SPOTIFY_CLIENT_ID = "005c10a824fc412193c9dc599381bdf3";
```

### 4️⃣ Check Browser's Network Tab

When you click "Connect Spotify":
1. Open **Developer Tools** (F12)
2. Go to **Network** tab
3. Click "Connect Spotify" in launcher
4. Find the request to `accounts.spotify.com/authorize`
5. Look at **Query String Parameters**
6. Verify `client_id=005c10a824fc412193c9dc599381bdf3`

---

## 🚨 Common Issues & Solutions

### Issue 1: "client_id: Invalid" with New App

**Cause:** Redirect URI not matching

**Solution:**
1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Click your app
3. Go to **Redirect URIs**
4. Make sure this exact URI is listed: `http://127.0.0.1:43821/callback`
5. Save if changed
6. Wait 1-2 minutes
7. Try again

### Issue 2: Old Client ID Still Being Used

**Cause:** Stale cache or not recompiled

**Solution:**
1. Stop dev server (`Ctrl+C`)
2. Delete cache:
   ```powershell
   Remove-Item "D:\Solkair Client\packages\launcher-desktop\dist-electron\*.js" -Force
   ```
3. Restart dev server:
   ```powershell
   cd "D:\Solkair Client"
   npm run dev
   ```

### Issue 3: Spaces or Hidden Characters in Client ID

**Cause:** Extra spaces, tabs, or newlines in config

**Solution:**
1. Open spotifySettings.ts
2. Check line with DEFAULT_SPOTIFY_CLIENT_ID
3. Make sure it looks exactly like this:
   ```typescript
   export const DEFAULT_SPOTIFY_CLIENT_ID = "005c10a824fc412193c9dc599381bdf3";
   ```
4. No spaces before/after the ID
5. Save and restart dev server

### Issue 4: App Doesn't Exist in Spotify Dashboard

**Cause:** App was deleted or not created

**Solution:**
1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Click "Create an App"
3. Fill in app name: "Solkair Launcher"
4. Accept terms, create
5. Copy the new **Client ID**
6. Update all 4 files with the new ID:
   - spotifySettings.ts
   - integrationSettings.ts
   - spotifySettings.js
   - integrationSettings.js
7. Restart dev server

---

## 🧪 Testing the Fix

### Manual Test URL

After fixing, test this exact URL in your browser:

```
https://accounts.spotify.com/authorize?client_id=005c10a824fc412193c9dc599381bdf3&response_type=code&redirect_uri=http%3A%2F%2F127.0.0.1%3A43821%2Fcallback&scope=user-read-currently-playing%20user-modify-playback-state&state=test&code_challenge_method=S256&code_challenge=Fu7BvxGavpget5gwccJC3z_Is7a3XWIUHNIYKPuMaXQ
```

**Expected Result:**
✅ Spotify login page (NOT error page)

---

## 📋 Client ID Configuration Files

All 4 files should contain:

```
005c10a824fc412193c9dc599381bdf3
```

| File | Contains |
|------|----------|
| `packages/launcher-desktop/electron/spotifySettings.ts` | TypeScript source |
| `packages/launcher-desktop/electron/integrationSettings.ts` | TypeScript source |
| `packages/launcher-desktop/dist-electron/spotifySettings.js` | Compiled |
| `packages/launcher-desktop/dist-electron/integrationSettings.js` | Compiled |

---

## 🔐 Spotify App Verification Checklist

- [ ] App exists in [Developer Dashboard](https://developer.spotify.com/dashboard)
- [ ] Client ID matches: `005c10a824fc412193c9dc599381bdf3`
- [ ] Redirect URI includes: `http://127.0.0.1:43821/callback`
- [ ] App status is **Active** (not expired)
- [ ] Your Spotify account has access to the app
- [ ] No spaces/special chars in Client ID
- [ ] Files are compiled (not cached)

---

## 💾 Current Configuration Status

**Client ID:** `005c10a824fc412193c9dc599381bdf3`  
**Redirect URI:** `http://127.0.0.1:43821/callback`  
**OAuth Flow:** PKCE (Proof Key for Code Exchange)  
**Scopes:** `user-read-currently-playing`, `user-modify-playback-state`  

---

## 🆘 Still Getting Error?

If you've checked everything and still get `client_id: Invalid`:

1. **Verify the exact error:**
   - Screenshot the error page
   - Check the full URL in address bar
   - Copy the exact `client_id=` value shown

2. **Check Spotify status:**
   - Is your Spotify app active?
   - Was it recently created/deleted?
   - Any quota limits exceeded?

3. **Try a fresh app:**
   - Create a brand new app in Spotify Developer Dashboard
   - Use its Client ID
   - Update all 4 files
   - Restart dev server
   - Test again

4. **Check Spotify status page:**
   - Visit https://status.spotify.com/
   - Is Spotify API down?

---

## 📞 Get Help

If still stuck:
- Include the exact URL from browser address bar
- Include full error message
- Include Client ID from [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
- Confirm Redirect URI is set correctly

Your configuration looks correct! 🎵
