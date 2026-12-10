# Legal & Compliance

This directory contains legal documents for Solkair Launcher.

## 📋 Documents

- **[Privacy Policy](../PRIVACY_POLICY.md)** - How we collect, use, and protect your data
- **[Terms of Service](../TERMS_OF_SERVICE.md)** - User agreement and acceptable use policy

## 🔗 Web Links

If hosting on a website, use these URLs:

```
https://solkair.com/privacy
https://solkair.com/terms
```

Or if using GitHub Pages:

```
https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md
```

## 📝 Important Notes

1. **These documents are templates** - Customize them with your company information
2. **Update contact information** - Replace placeholder emails with actual support email
3. **Add your jurisdiction** - Add your company location and legal jurisdiction
4. **Mailing address** - Add your actual business address (or use a PO Box)
5. **Review with legal counsel** - Have a lawyer review before public release

## ✏️ Customization Checklist

- [ ] Replace `[privacy@solkair.com]` with your actual email
- [ ] Replace `[support@solkair.com]` with your support email
- [ ] Replace `[Your Address Here]` with actual mailing address
- [ ] Replace `[Your Jurisdiction]` with your legal jurisdiction
- [ ] Update "Last Updated" date
- [ ] Add your website URL (if applicable)
- [ ] Review all third-party service links
- [ ] Ensure compliance with GDPR (if EU users)
- [ ] Ensure compliance with CCPA (if California users)

## 🌐 How to Link in Your Launcher UI

### Option 1: Add Links to Settings (RECOMMENDED)
In `packages/launcher-desktop/src/components/SettingsPanel.tsx`:

```tsx
{tab === "general" && (
  <div className="space-y-4">
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <h3 className="text-sm font-semibold text-white">Legal & Privacy</h3>
      <div className="mt-3 space-y-2">
        <a 
          href="https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md" 
          target="_blank" 
          rel="noopener noreferrer"
          className="block text-xs text-emerald-400 hover:text-emerald-300"
        >
          Privacy Policy →
        </a>
        <a 
          href="https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md" 
          target="_blank" 
          rel="noopener noreferrer"
          className="block text-xs text-emerald-400 hover:text-emerald-300"
        >
          Terms of Service →
        </a>
      </div>
    </div>
  </div>
)}
```

### Option 2: Add to Footer/About Section
Create a new "About" tab in settings with links.

### Option 3: Add to Home Screen
Add a small footer with links at the bottom of the launcher.

## 🌐 Hosting Options

### Free Options:

1. **GitHub (Recommended for now)**
   - Files stored in repo
   - Link: `https://raw.githubusercontent.com/solkair/launcher/main/PRIVACY_POLICY.md`
   - Or: `https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md`

2. **GitHub Pages** (If using GitHub)
   - Create `docs/` folder (you just did!)
   - Enable GitHub Pages in settings
   - Link: `https://solkair.github.io/launcher/privacy`

3. **Vercel/Netlify**
   - Deploy as static site
   - Link: `https://solkair.com/privacy`

### Recommended for Production:
- **Your own website** (solkair.com)
- **GitHub Pages** (professional & free)
- **Google Docs** (shared link, easy to edit)
- **Notion** (public page)

## 🔗 GitHub Raw Links (Best for Embedding)

Use these links in the launcher to point to raw markdown files:

```
https://raw.githubusercontent.com/solkair/launcher/main/PRIVACY_POLICY.md
https://raw.githubusercontent.com/solkair/launcher/main/TERMS_OF_SERVICE.md
```

Or formatted GitHub links:

```
https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md
https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md
```

## 📱 How to Open Links in Launcher (Electron)

### Method 1: Use shell.openExternal (Recommended)
Opens link in user's default browser:

```typescript
// In your component or electron main process
import { shell } from "electron";

const openPrivacyPolicy = async () => {
  await shell.openExternal(
    "https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md"
  );
};

const openTermsOfService = async () => {
  await shell.openExternal(
    "https://github.com/solkair/launcher/blob/main/TERMS_OF_SERVICE.md"
  );
};
```

### Method 2: Preload Script Bridge
Create a preload script to handle opening links:

```typescript
// electron/preload.ts
import { contextBridge, shell } from "electron";

contextBridge.exposeInMainWorld("solkair", {
  openExternal: (url: string) => shell.openExternal(url),
  // ... other methods
});

// In React component:
window.solkair.openExternal("https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md");
```

### Method 3: Simple HTML Link
Since Electron can open http:// links:

```tsx
<a 
  href="https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md" 
  target="_blank" 
  rel="noopener noreferrer"
  className="text-emerald-400 hover:text-emerald-300"
>
  Privacy Policy
</a>
```

## ✅ Implementation Checklist

### Step 1: Customize Documents ✏️
- [ ] Replace `[privacy@solkair.com]` with actual email
- [ ] Replace `[support@solkair.com]` with support email
- [ ] Update mailing address
- [ ] Update jurisdiction
- [ ] Update dates

### Step 2: Choose Hosting 🌐
- [ ] GitHub (files in repo root)
- [ ] GitHub Pages (documentation site)
- [ ] Website (solkair.com)
- [ ] Other: ___________

### Step 3: Add Links to Launcher 🔗
- [ ] Add links to Settings panel
- [ ] Add links to About/Legal section
- [ ] Test links open correctly
- [ ] Add to onboarding/first-launch screen

### Step 4: Publish & Announce 📢
- [ ] Commit files to GitHub
- [ ] Update README with links
- [ ] Post in Discord #announcements
- [ ] Add to website (if applicable)

## 📋 Example: Adding to Settings Panel

Here's exactly how to add it to your launcher:

**File:** `packages/launcher-desktop/src/components/SettingsPanel.tsx`

Find the section where tabs are defined:
```tsx
type SettingsTab = "general" | "language" | "theme" | "storage" | "java" | "logs";
```

Change to:
```tsx
type SettingsTab = "general" | "language" | "theme" | "storage" | "java" | "logs" | "legal";
```

Add to TABS array:
```tsx
const TABS: Array<{ id: SettingsTab; icon: typeof Settings2 }> = [
  { id: "general", icon: Settings2 },
  { id: "language", icon: Languages },
  { id: "theme", icon: Palette },
  { id: "storage", icon: FolderOpen },
  { id: "java", icon: Coffee },
  { id: "logs", icon: FileClock },
  { id: "legal", icon: FileText },  // Add this
];
```

Then add the legal tab content (around line 190):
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

Don't forget to import FileText icon at the top:
```tsx
import {
  Coffee,
  FileClock,
  FileText,  // Add this
  FolderOpen,
  // ... other imports
} from "lucide-react";
```

## 🌍 Multi-Language Support (Optional)

Add to your `i18n.ts`:

```typescript
export interface Messages {
  // ... existing messages
  legal: "Legal";
  privacyPolicy: "Privacy Policy";
  termsOfService: "Terms of Service";
  legalDocuments: "Legal Documents";
  reviewOurPolicies: "Review our privacy and terms policies.";
}
```

## 📞 Support

Questions about these policies?
- 📧 Email: privacy@solkair.com
- 💬 Discord: [Your Discord Server]
- 🐛 GitHub: [Your Repository]

---

**Next Step:** Choose your hosting method and customize the documents with your contact information!
