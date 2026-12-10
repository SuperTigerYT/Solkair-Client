# 🔗 How to Link to Privacy Policy & Terms of Service

## ✅ Files Created

✅ **[PRIVACY_POLICY.md](../PRIVACY_POLICY.md)** - Complete privacy policy  
✅ **[TERMS_OF_SERVICE.md](../TERMS_OF_SERVICE.md)** - Complete terms of service  
✅ **[README.md](../README.md)** - Updated with links  
✅ **[docs/LEGAL.md](./LEGAL.md)** - Implementation guide  

---

## 🌐 Link Options

### **Option 1: GitHub Links (RECOMMENDED - FREE)**

**Best for:** Early-stage, free hosting

#### Raw GitHub (for embedding):
```
https://raw.githubusercontent.com/solkair/launcher/main/PRIVACY_POLICY.md
https://raw.githubusercontent.com/solkair/launcher/main/TERMS_OF_SERVICE.md
```

#### Formatted GitHub (for browsers):
```
https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md
```

#### Local GitHub Links:
```
./PRIVACY_POLICY.md
./TERMS_OF_SERVICE.md
```

---

### **Option 2: GitHub Pages (RECOMMENDED for Websites)**

**Best for:** Professional website, free hosting

**Setup:**
```bash
# 1. Enable GitHub Pages in repo settings
# 2. Set source to "main branch /docs folder"
# 3. Files automatically available at:
```

```
https://solkair.github.io/launcher/privacy
https://solkair.github.io/launcher/terms
```

**To use with GitHub Pages:**
1. Copy files to `docs/` folder
2. Create `docs/index.md` for homepage
3. Enable in repo → Settings → Pages

---

### **Option 3: Custom Website (PROFESSIONAL)**

**Best for:** Professional branding, full control

```
https://solkair.com/privacy
https://solkair.com/terms
```

**Setup:**
1. Host on Vercel, Netlify, or own server
2. Convert markdown to HTML
3. Add to website footer

---

## 📱 Add Links to Launcher

### **Quick Setup (Copy & Paste)**

Add this to `packages/launcher-desktop/src/components/SettingsPanel.tsx`:

**Step 1:** Add import at top
```tsx
import { FileText } from "lucide-react";
```

**Step 2:** Add "legal" to SettingsTab type
```tsx
type SettingsTab = "general" | "language" | "theme" | "storage" | "java" | "logs" | "legal";
```

**Step 3:** Add to TABS array
```tsx
const TABS: Array<{ id: SettingsTab; icon: typeof Settings2 }> = [
  { id: "general", icon: Settings2 },
  { id: "language", icon: Languages },
  { id: "theme", icon: Palette },
  { id: "storage", icon: FolderOpen },
  { id: "java", icon: Coffee },
  { id: "logs", icon: FileClock },
  { id: "legal", icon: FileText },  // ← ADD THIS
];
```

**Step 4:** Add legal tab content (in the tab === "legal" section)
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
          onClick={() => window.solkair.openExternal("https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md")}
          className="w-full text-left rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-emerald-400 hover:bg-white/5 hover:text-emerald-300 transition"
        >
          🔒 Privacy Policy →
        </button>
        <button
          type="button"
          onClick={() => window.solkair.openExternal("https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md")}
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

## 🎯 Quick Link Reference

### **For Launcher UI:**
```
GitHub: https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
GitHub: https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md
```

### **For Website:**
```
Your Website: https://solkair.com/privacy
Your Website: https://solkair.com/terms
```

### **For Discord:**
```
GitHub Link: https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
Or: Check the launcher Settings → Legal tab
```

### **For Social Media:**
```
"Check our Privacy Policy: https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md"
"Read our Terms: https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md"
```

---

## ✅ Implementation Steps

### **Step 1: Customize Documents** (5 minutes)
- [ ] Open `PRIVACY_POLICY.md`
- [ ] Replace `[privacy@solkair.com]` with your email
- [ ] Replace `[support@solkair.com]` with your email
- [ ] Replace `[Your Address Here]` with your address
- [ ] Replace `[Your Jurisdiction]` with your location
- [ ] Do same for `TERMS_OF_SERVICE.md`

### **Step 2: Choose Hosting** (Choose 1)
- [ ] **GitHub** - Files in repo (easiest)
- [ ] **GitHub Pages** - Website at github.io (professional)
- [ ] **Custom Website** - Your own domain (branded)

### **Step 3: Add to Launcher UI** (10 minutes)
- [ ] Copy code from "Quick Setup" above
- [ ] Paste into SettingsPanel.tsx
- [ ] Test by running `npm run dev`
- [ ] Click Settings → Legal → Privacy Policy
- [ ] Should open in browser

### **Step 4: Publish & Test** (5 minutes)
- [ ] Commit to GitHub
- [ ] Test links work
- [ ] Add to README.md (already done! ✅)
- [ ] Add to Discord #announcements

---

## 🧪 Test Your Links

### **In Launcher:**
1. Run: `npm run dev`
2. Click Settings ⚙️
3. Click Legal tab 📋
4. Click Privacy Policy link
5. Should open in browser ✅

### **In GitHub:**
1. Go to: https://github.com/solkair/launcher
2. Find: PRIVACY_POLICY.md in root
3. Click on it
4. Should show formatted markdown ✅

### **In README:**
1. Go to: https://github.com/solkair/launcher
2. Find links at top of README
3. Click each link
4. Should open correct document ✅

---

## 📊 Link Display Options

### Option A: Settings Tab (Recommended)
```
Settings ⚙️ 
  → General
  → Language
  → Theme
  → Storage
  → Java
  → Logs
  → Legal ← Click here
     [🔒 Privacy Policy →]
     [📋 Terms of Service →]
```

### Option B: Home Screen Footer
```
Solkair Launcher v0.1.0
                        [Privacy] [Terms] [Discord]
```

### Option C: About Dialog
```
About Solkair Launcher
Version 0.1.0
www.solkair.com
[Privacy Policy] [Terms of Service]
```

### Option D: Onboarding Screen
```
Welcome to Solkair!
By using this launcher, you agree to our
[Terms of Service] and [Privacy Policy]
[Accept]  [Decline]
```

---

## 🔐 Security Notes

✅ **Safe to share:**
- Links to GitHub public repo
- Published privacy policy
- Published terms of service

❌ **Never share:**
- Credentials or tokens
- User data or emails
- Database information
- API keys or secrets

---

## 🚀 Next Steps

1. ✅ Customize the documents with your info
2. ✅ Commit to GitHub
3. ✅ Add links to launcher UI
4. ✅ Test all links work
5. ✅ Post in Discord #announcements
6. ✅ Ready for public release!

---

## 📞 Support

Questions about links or policies?
- 📧 Email: privacy@solkair.com
- 💬 Discord: [Your Discord Server]
- 🐛 GitHub Issues: [solkair/launcher/issues]

---

**All set! Your privacy policy and terms of service are now publicly accessible.** 🎉
