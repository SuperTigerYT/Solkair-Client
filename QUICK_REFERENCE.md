# 🎯 QUICK REFERENCE - Privacy & Terms Redirect System

## 📍 Three-Step Setup (15 minutes)

```
STEP 1: Customize          STEP 2: Commit            STEP 3: GitHub Pages
(10 min)                   (2 min)                   (3 min)
│                          │                         │
├─ Edit PRIVACY_POLICY.md ├─ git add .              ├─ Go to Settings
├─ Edit TERMS_OF_SERVICE  ├─ git commit             ├─ Pages section
├─ Replace email/address  ├─ git push               ├─ Enable Pages
└─ Save                   └─ Verify on GitHub       └─ Done!
```

---

## 🔗 Final URLs to Use

**After GitHub Pages is enabled, use these URLs:**

| Document | URL |
|----------|-----|
| **Privacy Policy** | `https://solkair.github.io/launcher/privacy.html` |
| **Terms of Service** | `https://solkair.github.io/launcher/terms.html` |

---

## 📋 What to Customize

**In both PRIVACY_POLICY.md and TERMS_OF_SERVICE.md:**

| Find | Replace With |
|------|---------------|
| `privacy@solkair.com` | Your email address |
| `support@solkair.com` | Your support email |
| `[Your Address Here]` | Your physical address |
| `[Your Jurisdiction]` | Your state/country |
| `solkair.com` | Your domain |

**Time: 5-10 minutes**

---

## 💻 Launcher Code (SettingsPanel.tsx)

```tsx
{tab === "legal" && (
  <div className="space-y-4">
    <button
      onClick={() => window.solkair.openExternal(
        "https://solkair.github.io/launcher/privacy.html"
      )}
      className="..."
    >
      🔒 Privacy Policy →
    </button>
    <button
      onClick={() => window.solkair.openExternal(
        "https://solkair.github.io/launcher/terms.html"
      )}
      className="..."
    >
      📋 Terms of Service →
    </button>
  </div>
)}
```

---

## 🚀 Why Redirects Are Better Than Direct Links

| Aspect | Direct Link | Redirect |
|--------|-------------|----------|
| **Change URL?** | Update launcher code | Edit HTML file only |
| **Switch hosts?** | Update launcher code | Edit HTML file only |
| **User experience** | ❌ Broken if URL changes | ✅ Always works |
| **Launcher updates** | Need rebuild & redeploy | Automatic ✨ |
| **Flexibility** | Low | High |

---

## 📂 File Structure

```
Root/
├── privacy.html                    ← Redirect file (redirects to policy)
├── terms.html                      ← Redirect file (redirects to terms)
├── PRIVACY_POLICY.md               ← Actual policy (long document)
├── TERMS_OF_SERVICE.md             ← Actual terms (long document)
└── docs/
    ├── LEGAL_FILES_COMPLETE.md     ← Overview
    ├── LAUNCHER_URLS.md            ← URLs & code
    ├── REDIRECT_SETUP.md           ← Setup guide
    ├── LEGAL.md                    ← Implementation
    ├── HOW_TO_LINK.md              ← Link options
    ├── CUSTOMIZATION_CHECKLIST.md  ← Changes needed
    └── DIRECT_LINKS.md             ← All URLs
```

---

## ⚙️ GitHub Pages Setup (5 min)

**URL:** https://github.com/solkair/launcher/settings/pages

**Steps:**
1. Click "Pages" in left sidebar
2. Under "Source", select "Deploy from a branch"
3. Branch: `main`
4. Folder: `/` (root)
5. Click "Save"
6. Wait 1-2 minutes for deployment

**Result:** https://solkair.github.io/launcher/ 🎉

---

## 🔄 How Users See It

```
User clicks in Launcher Settings
        ↓
Opens: https://solkair.github.io/launcher/privacy.html
        ↓
HTML file has JavaScript redirect
        ↓
Automatically redirected to:
https://raw.githubusercontent.com/solkair/launcher/main/PRIVACY_POLICY.md
        ↓
Browser displays: Full Privacy Policy ✅
```

---

## 🎯 Checklist Before Launch

- [ ] Customize PRIVACY_POLICY.md (5 min)
- [ ] Customize TERMS_OF_SERVICE.md (5 min)
- [ ] `git add` and `git commit` changes
- [ ] `git push` to GitHub
- [ ] Enable GitHub Pages (5 min)
- [ ] Test URLs in browser
- [ ] Update SettingsPanel.tsx
- [ ] Test in launcher: `npm run dev`
- [ ] Test Settings → Legal → Click links
- [ ] Announce in Discord

---

## 📣 Discord Announcement

```
🔒 Privacy & Terms Now Available!

We're committed to your privacy and transparency.

📋 Read our legal documents:
  Privacy Policy: https://solkair.github.io/launcher/privacy.html
  Terms of Service: https://solkair.github.io/launcher/terms.html

Also available in launcher:
  Settings ⚙️ → Legal 📋

Key points:
✅ Your data stays on your device
✅ Fully encrypted
✅ GDPR & CCPA compliant
✅ No tracking or data selling
```

---

## 🌟 Future Improvements (Optional)

**Month 1:**
- GitHub Pages (current) ✅

**Month 2:**
- Buy domain: `solkair.com`
- Update redirect files to use domain
- URLs become: `https://solkair.com/privacy.html`
- Launcher code doesn't change ✨

**Month 3:**
- Build custom website
- Migrate policies to website
- Update redirect files again
- URLs still work! ✨

---

## 📞 Support

**Questions about setup?**
- See: `docs/REDIRECT_SETUP.md`
- See: `docs/LAUNCHER_URLS.md`
- See: `docs/LEGAL_FILES_COMPLETE.md`

**Need to change redirect target later?**
1. Edit `privacy.html` or `terms.html`
2. Update the URL in the JavaScript
3. `git commit` and `git push`
4. Done! All users redirected automatically ✨

---

## ✅ You're Done!

That's all you need to do. The system handles the rest automatically.

**Current Status:**
✅ Privacy Policy created & ready
✅ Terms of Service created & ready
✅ Redirect system ready
✅ GitHub Pages ready
✅ Documentation complete
✅ Launcher code ready
✅ Discord announcement ready

**Next:** Customize, commit, enable Pages. That's it! 🚀
