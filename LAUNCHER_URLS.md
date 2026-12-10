# 📍 Launcher URLs - Ready to Use

## GitHub Pages URLs (After You Enable It)

```
Privacy Policy: https://solkair.github.io/launcher/privacy.html
Terms of Service: https://solkair.github.io/launcher/terms.html
```

**Use these URLs in your launcher code!**

---

## SettingsPanel.tsx Code (Copy & Paste)

```tsx
{tab === "legal" && (
  <div className="space-y-4">
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <h3 className="text-sm font-semibold text-white">Legal Documents</h3>
      <p className="mt-2 text-xs leading-relaxed text-slate-400">
        Review our privacy and terms policies.
      </p>
      <div className="mt-4 space-y-2">
        <button
          type="button"
          onClick={() => window.solkair.openExternal("https://solkair.github.io/launcher/privacy.html")}
          className="w-full text-left rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-emerald-400 hover:bg-white/5 hover:text-emerald-300 transition"
        >
          🔒 Privacy Policy →
        </button>
        <button
          type="button"
          onClick={() => window.solkair.openExternal("https://solkair.github.io/launcher/terms.html")}
          className="w-full text-left rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-emerald-400 hover:bg-white/5 hover:text-emerald-300 transition"
        >
          📋 Terms of Service →
        </button>
      </div>
      <p className="mt-3 text-[10px] text-slate-500">
        Last updated: December 8, 2026
      </p>
    </div>
  </div>
)}
```

---

## Setup Checklist

- [ ] **Commit files to GitHub**
  ```bash
  git add privacy.html terms.html PRIVACY_POLICY.md TERMS_OF_SERVICE.md
  git commit -m "docs: add legal documents and redirects"
  git push
  ```

- [ ] **Enable GitHub Pages** (5 min)
  - Go to: https://github.com/solkair/launcher/settings/pages
  - Select: Deploy from a branch
  - Branch: main, Folder: /
  - Wait 1-2 minutes for deployment

- [ ] **Test the URLs**
  - https://solkair.github.io/launcher/privacy.html
  - https://solkair.github.io/launcher/terms.html

- [ ] **Update SettingsPanel.tsx**
  - Add the code above (or similar)
  - Use the GitHub Pages URLs

- [ ] **Test in launcher**
  - Run: `npm run dev`
  - Settings ⚙️ → Legal 📋
  - Click both links
  - Should open in browser

- [ ] **Announce in Discord**
  - Share the links with community
  - Explain legal protection

---

## Alternative URLs (For Later)

If you buy a domain later:

```
Privacy Policy: https://solkair.com/privacy.html
Terms of Service: https://solkair.com/terms.html
```

**No code changes needed!** Just update the HTML files and your launcher links still work. ✨

---

## How the Redirect Works

1. User clicks "Privacy Policy" in launcher
2. Browser opens: `https://solkair.github.io/launcher/privacy.html`
3. HTML file has JavaScript redirect
4. Automatically sends user to: `https://raw.githubusercontent.com/solkair/launcher/main/PRIVACY_POLICY.md`
5. User sees full Privacy Policy in browser

---

## Why This Is Better

✅ **Change hosting anytime** without updating launcher code
✅ **Professional URLs** (custom domain when ready)
✅ **Free** (GitHub Pages costs nothing)
✅ **Fast** (GitHub CDN is worldwide)
✅ **Reliable** (GitHub has 99.99% uptime)
✅ **Easy to manage** (just edit HTML files)

---

## Discord Announcement Template

```
🔒 Privacy & Legal Compliance

We're committed to transparency!

Read our legal documents:
🔐 Privacy Policy: https://solkair.github.io/launcher/privacy.html
📋 Terms of Service: https://solkair.github.io/launcher/terms.html

Also available in launcher:
Settings ⚙️ → Legal 📋 → Click the links

Key highlights:
✅ Your data stays on YOUR device
✅ Fully encrypted & secure
✅ GDPR & CCPA compliant
✅ No tracking, no selling your data

Questions? Reply here or email support@solkair.com
```

---

## README Update (Optional)

Add this to your README.md:

```markdown
## 🔒 Privacy & Legal

- **[Privacy Policy](https://solkair.github.io/launcher/privacy.html)** - How we handle your data
- **[Terms of Service](https://solkair.github.io/launcher/terms.html)** - User agreement
- **[Legal Documentation](./docs/LEGAL.md)** - Additional info

We're committed to privacy and transparency. Your data stays on your device, fully encrypted.
```

---

## Need to Change the Redirect Target Later?

**Super easy!** Just edit the HTML file:

**privacy.html:**
```javascript
// Change this line:
const PRIVACY_URL = "https://raw.githubusercontent.com/solkair/launcher/main/PRIVACY_POLICY.md";

// To this (example):
const PRIVACY_URL = "https://solkair.com/legal/privacy";
```

**Then:**
```bash
git add privacy.html
git commit -m "docs: update privacy redirect target"
git push
```

**That's it!** All launcher users automatically get the new link. ✨

---

## Summary

| Item | URL |
|------|-----|
| **Privacy Policy** | https://solkair.github.io/launcher/privacy.html |
| **Terms of Service** | https://solkair.github.io/launcher/terms.html |
| **Launcher UI** | Settings ⚙️ → Legal 📋 |
| **GitHub Repo** | https://github.com/solkair/launcher |
| **Discord** | [Your Discord Server] |

---

**You're all set!** The redirect system is ready to use. 🚀
