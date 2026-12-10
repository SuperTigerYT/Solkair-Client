# ✅ Legal Documents Checklist

**Status:** Ready for customization and deployment

---

## 📋 Files Created

| File | Location | Status | Action |
|------|----------|--------|--------|
| Privacy Policy | `PRIVACY_POLICY.md` | ✅ Created | Customize email/address |
| Terms of Service | `TERMS_OF_SERVICE.md` | ✅ Created | Customize email/address |
| Implementation Guide | `docs/LEGAL.md` | ✅ Created | Reference for linking |
| Link Guide | `docs/HOW_TO_LINK.md` | ✅ Created | How to add to launcher |
| README Update | `README.md` | ✅ Updated | Links added to top |

---

## 🎯 Customization Required

### **PRIORITY: Update These Emails** (3 occurrences each)

#### Privacy Policy (`PRIVACY_POLICY.md`)
```
Line 11:   [privacy@solkair.com](mailto:privacy@solkair.com)
Line 196:  [privacy@solkair.com](mailto:privacy@solkair.com)
Line 273:  Email: [privacy@solkair.com](mailto:privacy@solkair.com)
```

**Replace with:** your-email@solkair.com

#### Terms of Service (`TERMS_OF_SERVICE.md`)
```
Line 161:  Email: support@solkair.com
Line 275:  support@solkair.com
Line 393:  support@solkair.com
```

**Replace with:** your-email@solkair.com

---

### **IMPORTANT: Update Address & Jurisdiction** (1 occurrence each)

#### Both Documents
```
"[Your Address Here]"
"[City, State/Country]"
"[Your Jurisdiction]"
```

**Examples:**
```
123 Main Street
San Francisco, CA 94105
United States

Governed by the laws of California.
```

---

### **UPDATE: Company/Branding Info**

| Placeholder | Location | Replace With |
|-------------|----------|--------------|
| `[solkair.com]` | Throughout | Your actual domain |
| `privacy@solkair.com` | Email sections | Your email |
| `support@solkair.com` | Support sections | Your support email |
| `Your Jurisdiction` | Dispute section | Your legal jurisdiction |
| `[Your Discord Server]` | Contact sections | Your Discord invite link |

---

## 🔧 Quick Find & Replace

Use this in your editor (VS Code):

**Find:** `\[privacy@solkair\.com\]`  
**Replace:** `privacy@yourcompany.com`

**Find:** `\[support@solkair\.com\]`  
**Replace:** `support@yourcompany.com`

**Find:** `\[Your Address Here\]`  
**Replace:** `123 Main Street, San Francisco, CA 94105`

**Find:** `\[Your Jurisdiction\]`  
**Replace:** `the State of California`

---

## 📝 Step-by-Step Customization Guide

### **Step 1: Edit Privacy Policy** (5 minutes)

1. Open: `PRIVACY_POLICY.md`
2. Find & Replace:
   - `[privacy@solkair.com]` → your email
   - `[solkair.com]` → your domain
   - `[Your Address Here]` → your address
   - `[Your Jurisdiction]` → your state/country

3. Update date (line 2):
   - `Last Updated: December 8, 2026` → today's date

4. Save file

### **Step 2: Edit Terms of Service** (5 minutes)

1. Open: `TERMS_OF_SERVICE.md`
2. Find & Replace:
   - `support@solkair.com` → your email
   - `[solkair.com]` → your domain
   - `[Your Address Here]` → your address
   - `[Your Jurisdiction]` → your state/country

3. Update date (line 2):
   - `Last Updated: December 8, 2026` → today's date

4. Save file

### **Step 3: Commit to GitHub** (2 minutes)

```bash
cd "d:\Solkair Client"
git add PRIVACY_POLICY.md TERMS_OF_SERVICE.md docs/
git commit -m "docs: Add privacy policy and terms of service"
git push
```

### **Step 4: Test Links** (5 minutes)

1. Open: https://github.com/solkair/launcher
2. Find: `PRIVACY_POLICY.md` in root
3. Click it → Should show formatted markdown ✅
4. Find: `TERMS_OF_SERVICE.md` in root
5. Click it → Should show formatted markdown ✅

### **Step 5: Add to Launcher UI** (10 minutes)

Follow the instructions in `docs/HOW_TO_LINK.md`:
1. Open: `packages/launcher-desktop/src/components/SettingsPanel.tsx`
2. Add import: `import { FileText } from "lucide-react";`
3. Add "legal" to SettingsTab type
4. Add to TABS array
5. Add tab content (copy from guide)
6. Test: `npm run dev`
7. Settings → Legal tab → Click links ✅

---

## ✅ Verification Checklist

After customization, verify:

- [ ] All `[email@example.com]` are replaced
- [ ] Address is correct
- [ ] Jurisdiction is correct (or removed if not applicable)
- [ ] Dates are current
- [ ] No placeholder brackets `[ ]` remain
- [ ] Links work in GitHub
- [ ] Links work in launcher
- [ ] Links open in browser correctly
- [ ] File formatting is preserved
- [ ] No typos in contact info

---

## 📊 Deployment Timeline

| Phase | Task | Time | Status |
|-------|------|------|--------|
| **Now** | Customize documents | 10 min | 🟡 TODO |
| **Now** | Commit to GitHub | 2 min | 🟡 TODO |
| **Now** | Test links | 5 min | 🟡 TODO |
| **Week 2** | Add to launcher UI | 10 min | 🟡 TODO |
| **Week 3** | Public release | Done | 🟡 TODO |

---

## 🎓 Key Points

**What users will see:**
1. Privacy Policy link in Settings → Legal tab
2. Terms of Service link in Settings → Legal tab
3. Both links open in browser
4. Full formatted documents from GitHub

**What you get:**
✅ Legal protection  
✅ GDPR/CCPA compliance  
✅ Trust with users  
✅ Professional appearance  
✅ No hosting fees (GitHub)  

---

## 🆘 If Something Goes Wrong

### **Link returns 404**
- Check URL is correct
- Verify file name matches exactly
- Push latest changes to GitHub

### **Link won't open in launcher**
- Verify `window.solkair.openExternal()` is working
- Check browser is set as default
- Test manually: https://github.com/solkair/launcher/blob/main/PRIVACY_POLICY.md

### **Document looks wrong**
- Markdown formatting may have broken
- Fix special characters or code blocks
- Re-push to GitHub

---

## 📞 Support

If you need help:
1. Check `docs/HOW_TO_LINK.md` for detailed instructions
2. Check `docs/LEGAL.md` for implementation examples
3. Review GitHub markdown formatting guide
4. Contact your legal advisor for policy review

---

## 🎉 When Ready

Once customized and tested:

1. ✅ Commit to GitHub
2. ✅ Announce in Discord #announcements
3. ✅ Add to website (if applicable)
4. ✅ Include in v0.1.0 release notes
5. ✅ Ready for public launch! 🚀

---

**Estimated total time to complete:** 30 minutes

**Next step:** Open Privacy Policy and start customizing! ⬇️
