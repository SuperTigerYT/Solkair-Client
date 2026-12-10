# 🔗 Redirect System for Legal Documents

This guide shows how to set up easily-redirectible URLs for your Privacy Policy and Terms of Service.

## Quick Start

You have two files in the root directory:
- `privacy.html` - Redirects to your Privacy Policy
- `terms.html` - Redirects to your Terms of Service

## Option 1: GitHub Pages (Recommended - FREE)

### Setup (One-time, 5 minutes)

1. **Enable GitHub Pages:**
   - Go to: https://github.com/solkair/launcher/settings/pages
   - Under "Source", select "Deploy from a branch"
   - Branch: `main`
   - Folder: `/ (root)`
   - Click "Save"

2. **Wait for deployment** (usually 1-2 minutes)
   - You'll see a green checkmark when ready
   - Your site will be at: `https://solkair.github.io/launcher/`

### Your Redirect URLs

After GitHub Pages is set up:

```
Privacy Policy: https://solkair.github.io/launcher/privacy.html
Terms of Service: https://solkair.github.io/launcher/terms.html
```

### In Your Launcher Code

Update `SettingsPanel.tsx`:

```tsx
{tab === "legal" && (
  <div className="space-y-4">
    <button
      type="button"
      onClick={() => window.solkair.openExternal("https://solkair.github.io/launcher/privacy.html")}
      className="..."
    >
      🔒 Privacy Policy →
    </button>
    <button
      type="button"
      onClick={() => window.solkair.openExternal("https://solkair.github.io/launcher/terms.html")}
      className="..."
    >
      📋 Terms of Service →
    </button>
  </div>
)}
```

## Option 2: Custom Domain

If you own `solkair.com`:

### Setup

1. **Buy domain** (if you don't have one)
2. **Point DNS to GitHub Pages:**
   - Go to domain registrar (Namecheap, GoDaddy, etc.)
   - Add these DNS records:
     ```
     A       185.199.108.153
     A       185.199.109.153
     A       185.199.110.153
     A       185.199.111.153
     CNAME   solkair.github.io
     ```
   - Wait 15-30 minutes for DNS to propagate

3. **Update GitHub Pages settings:**
   - Go to: https://github.com/solkair/launcher/settings/pages
   - Under "Custom domain", enter: `solkair.com`
   - Click "Save"
   - Check "Enforce HTTPS"

### Your URLs

```
Privacy Policy: https://solkair.com/privacy.html
Terms of Service: https://solkair.com/terms.html
```

Or use shorter URLs without `.html`:

```
Privacy Policy: https://solkair.com/privacy
Terms of Service: https://solkair.com/terms
```

(Create a `.htaccess` or use GitHub's URL rewriting)

## Option 3: Short URL Service (Instant)

If you want instant short URLs without waiting for GitHub Pages:

### Services (Free Tier Available)

- **Bit.ly** - https://bitly.com (Free)
- **TinyURL** - https://tinyurl.com (Free)
- **Short.io** - https://short.io (Free)
- **Is.gd** - https://is.gd (Free)

### Setup

1. Go to any service above
2. Create account (free)
3. Create short links:
   - Privacy: `https://bit.ly/solkair-privacy`
   - Terms: `https://bit.ly/solkair-terms`

4. Update in launcher code with your short URLs

## Option 4: Self-Hosted (Advanced)

If you have your own server:

### Setup

1. Upload `privacy.html` and `terms.html` to your server
2. Update the URLs inside each HTML file to point to your hosting
3. Use your URLs in launcher: `https://yourserver.com/privacy.html`

## How to Update the Links

The power of redirects is that you can **change where they point without updating your launcher code**!

### To Change Where Privacy Policy Points

1. Open `privacy.html`
2. Change the line:
   ```javascript
   const PRIVACY_URL = "https://raw.githubusercontent.com/solkair/launcher/main/PRIVACY_POLICY.md";
   ```
   To any new URL:
   ```javascript
   const PRIVACY_URL = "https://your-new-domain.com/privacy";
   ```
3. Commit and push to GitHub
4. Done! The launcher link will now redirect to the new location

### Same for Terms

Just edit `terms.html` and update:
```javascript
const TERMS_URL = "https://your-new-url-here";
```

## Real-World Examples

### Example 1: Using GitHub Pages (Recommended for most)

```
Launcher uses: https://solkair.github.io/launcher/privacy.html
Points to: https://raw.githubusercontent.com/solkair/launcher/main/PRIVACY_POLICY.md
Later, change to: https://solkair.com/legal/privacy (custom domain)
Launcher code doesn't change! ✅
```

### Example 2: Switching Hosting Providers

```
Day 1: Redirect points to GitHub (raw.githubusercontent.com)
Day 30: Switch to Notion (notion.so/privacy)
Day 60: Switch to custom website (solkair.com/legal)
Launcher users don't notice - link always works! ✅
```

## Recommended Setup Path

1. **Now:** Commit `privacy.html` and `terms.html` to GitHub
2. **This week:** Enable GitHub Pages (5 min)
3. **This month:** Buy domain `solkair.com` and point to GitHub
4. **Later:** Build custom website and update HTML redirects

## Testing

After uploading to GitHub:

1. **Local Test:**
   ```bash
   # Open in browser
   open privacy.html
   ```

2. **GitHub Test:**
   ```
   https://github.com/solkair/launcher/blob/main/privacy.html
   (Won't redirect in preview, but will on GitHub Pages)
   ```

3. **GitHub Pages Test (after enabling):**
   ```
   https://solkair.github.io/launcher/privacy.html
   (Should redirect to your privacy policy)
   ```

4. **Custom Domain Test (after setup):**
   ```
   https://solkair.com/privacy.html
   (Should redirect to your privacy policy)
   ```

## Troubleshooting

### "Page won't redirect"
- Check that the target URL is correct
- Clear browser cache
- Try in incognito/private mode

### "GitHub Pages not working"
- Go to: https://github.com/solkair/launcher/settings/pages
- Check that "Deploy from a branch" is enabled
- Branch should be `main`, folder should be `/`
- Wait 2-3 minutes after enabling

### "Custom domain not working"
- DNS changes take 15-30 minutes to propagate
- Check DNS records with: https://dns.google
- Verify CNAME points to `solkair.github.io`

## Important Notes

✅ **Advantages:**
- Change URLs without updating launcher code
- Switch hosting providers anytime
- Instant updates for all users
- Professional-looking links
- Free (GitHub Pages)

⚠️ **Keep in mind:**
- Broken redirect = users can't access policy
- Always test redirects before deploying
- Keep the redirect target URL accessible
- Monitor link health periodically

## Next Steps

1. **Now:** Files are ready (`privacy.html`, `terms.html`)
2. **Commit to GitHub:** `git add privacy.html terms.html && git commit -m "docs: add legal redirect files" && git push`
3. **Enable GitHub Pages:** 5-minute setup (see above)
4. **Update Launcher:** Use new GitHub Pages URLs in `SettingsPanel.tsx`
5. **Test:** Click links in launcher settings

---

**Questions?** The HTML files will redirect to raw GitHub URLs for now. Once you enable GitHub Pages, they'll redirect from the GitHub Pages domain instead.
