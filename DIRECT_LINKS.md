# 🔗 Direct Links to Use

## GitHub Links (Ready to Use Now)

### **For Launcher UI:**
```
https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md
```

### **For Discord/Social Media:**
```
Privacy: https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
Terms: https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md
```

### **For Website/Embed:**
```
https://raw.githubusercontent.com/solkair/launcher/main/PRIVACY_POLICY.md
https://raw.githubusercontent.com/solkair/launcher/main/TERMS_OF_SERVICE.md
```

### **For Documentation:**
```
./PRIVACY_POLICY.md
./TERMS_OF_SERVICE.md
./docs/LEGAL.md
./docs/HOW_TO_LINK.md
```

---

## Discord Announcement Template

```
📋 Privacy Policy & Terms of Service Now Available!

By using Solkair Launcher, you agree to our Privacy Policy and Terms of Service.

📖 Read the full documents:
  🔒 Privacy Policy: https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
  📋 Terms of Service: https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md

📍 Or access them directly in Launcher:
  Settings ⚙️ → Legal 📋 → Click the links

💡 Key points:
  ✅ Your data stays on your device (encrypted)
  ✅ We never store passwords or payment info
  ✅ Fully GDPR & CCPA compliant
  ✅ You have full control over your data

Questions? Post in #support or email support@solkair.com
```

---

## README Links (Already Added)

```markdown
## 🔗 Important Links

- **[Privacy Policy](./PRIVACY_POLICY.md)** - How we handle your data
- **[Terms of Service](./TERMS_OF_SERVICE.md)** - User agreement and rules
- **[Legal & Compliance](./docs/LEGAL.md)** - Additional legal information
```

---

## Launcher Settings Link Code

**Copy this into `SettingsPanel.tsx`:**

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

## Website Links (For Future Use)

```
https://solkair.com/privacy
https://solkair.com/terms
```

---

## Email Links (For Communications)

```
Privacy Questions: privacy@solkair.com
Support & Terms: support@solkair.com
```

---

## Social Media Posts

### Twitter
```
🔒 Privacy matters! Solkair Launcher keeps your data local & encrypted.
Read our Privacy Policy: https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
#Minecraft #Privacy
```

### Reddit (r/fabricmc or r/Minecraft)
```
Title: [RELEASE] Solkair Launcher - Privacy-first Minecraft launcher

Body:
Hey everyone! We just released our privacy policy and terms of service.

Key highlights:
✅ Your data stays on YOUR device (encrypted)
✅ We DON'T store passwords or payment info
✅ Fully GDPR & CCPA compliant
✅ Open source & transparent

Read them here:
- Privacy: https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
- Terms: https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md

Download: https://github.com/solkair/launcher/releases
Discord: [your server]
```

---

## Status Page / Website Footer

```html
<footer>
  <a href="https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md">
    Privacy Policy
  </a>
  |
  <a href="https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md">
    Terms of Service
  </a>
  |
  <a href="https://github.com/solkair/launcher">
    GitHub
  </a>
  |
  <a href="https://discord.gg/solkair">
    Discord
  </a>
</footer>
```

---

## GitHub Release Notes

```markdown
# Solkair Launcher v0.1.0

## Legal & Compliance ⚖️

We've published our Privacy Policy and Terms of Service:

- 🔒 [Privacy Policy](https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md)
- 📋 [Terms of Service](https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md)

**Key Points:**
- Your data stays on your device (encrypted)
- We don't store passwords or payment info
- Fully GDPR & CCPA compliant
- Open & transparent

By downloading this release, you agree to our Terms of Service.

## Features
- [Other features...]

## Download
[Installer link]
```

---

## Internal Documentation

```markdown
# Legal & Compliance Documentation

Located in: `/docs/`

- **LEGAL.md** - Implementation guide for adding links to launcher
- **HOW_TO_LINK.md** - Different options for sharing links
- **CUSTOMIZATION_CHECKLIST.md** - Step-by-step setup guide
- **LEGAL_DOCUMENTS_COMPLETE.md** - Overview and next steps

## Public Links

- Privacy Policy: https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
- Terms of Service: https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md

## In-App Links

Access via: Settings ⚙️ → Legal 📋
```

---

## Quick Copy-Paste Template

**For ANY communication:**

```
Solkair Launcher now has Privacy Policy & Terms of Service:

🔒 Privacy Policy
https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md

📋 Terms of Service
https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md

Access in app: Settings → Legal
```

---

**All links are ready to use!** ✅

Just customize the email addresses and mailing address in the documents first, 
then start using these links everywhere.
