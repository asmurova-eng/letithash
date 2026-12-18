# letithash.com → GitHub Pages (Namecheap)

## 1. Verify the domain in GitHub (protects it from takeover)
GitHub → your avatar → **Settings → Pages → Add a domain** → `letithash.com`.
GitHub will show a TXT record like `_github-pages-challenge-<owner>` with a value.

## 2. Namecheap: Domain List → letithash.com → Manage
- **Nameservers**: `Namecheap BasicDNS`
- **Advanced DNS → Host Records**: delete the default `CNAME www → parkingpage.namecheap.com` and the `URL Redirect @` records, then add:

| Type | Host | Value | TTL |
|---|---|---|---|
| A Record | @ | 185.199.108.153 | Automatic |
| A Record | @ | 185.199.109.153 | Automatic |
| A Record | @ | 185.199.110.153 | Automatic |
| A Record | @ | 185.199.111.153 | Automatic |
| AAAA Record | @ | 2606:50c0:8000::153 | Automatic |
| AAAA Record | @ | 2606:50c0:8001::153 | Automatic |
| AAAA Record | @ | 2606:50c0:8002::153 | Automatic |
| AAAA Record | @ | 2606:50c0:8003::153 | Automatic |
| CNAME Record | www | `<github-username-or-org>.github.io.` | Automatic |
| TXT Record | `_github-pages-challenge-<owner>` | value from step 1 | Automatic |

Replace `<github-username-or-org>` with the owner of the repository. If the repository is in the `emcd-io` org, use `emcd-io.github.io.` (no repository name).

## 3. Repository → Settings → Pages
- **Source**: GitHub Actions
- **Custom domain**: `letithash.com` → Save. GitHub checks DNS (from a few minutes up to 24 h).
- Once the check passes and the certificate is issued, turn on **Enforce HTTPS**.
- `www.letithash.com` will redirect to `letithash.com` automatically.

## 4. Check
```bash
dig +short letithash.com          # 4 addresses 185.199.10x.153
dig +short www.letithash.com      # <owner>.github.io → 185.199...
curl -I https://letithash.com     # HTTP/2 200
```

## Notes
- The `dist/CNAME` file is created by the build from `site.url` in the config. Do not delete it.
- Email: GitHub Pages does not handle email. If you need email on the domain, add MX records separately (for example, Namecheap Email Forwarding).
- If you later move the site to Cloudflare or Vercel, only the DNS records change. The repository stays the same.
