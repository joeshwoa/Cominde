# Vercel deploy — cominde.org

**Target:** personal Vercel account (`joeshwoa.george@gmail.com`), Hobby/personal project.  
Domain: **cominde.org** (apex + www) — attach to that personal project.

Supabase stays on **Cominde org** `ldxjknliinhkpvwaiwif` (project `cominde-site` / `nhhomryojicxncurjrcf`).

## CLI

```bash
cd /Volumes/PortableSSD/Projects/Next/Cominde

# Auth as joeshwoa.george@gmail.com (personal) — not comindes-projects
vercel logout
vercel login

vercel link --yes   # create/link personal project, e.g. cominde-site
# set env from .env.local (do not commit secrets)
vercel env add … production
vercel --prod
```

## Dashboard

1. Log into Vercel as **joeshwoa.george@gmail.com**
2. **Add New… → Project** (personal account, not Cominde team)
3. Deploy this directory / connect Git if available
4. Paste env vars from `.env.example` / `.env.local`
5. **Settings → Domains** → `cominde.org` + `www.cominde.org`
6. Hostinger DNS per `docs/DNS.md`

## After deploy

- [x] HTTPS on apex + www
- [ ] `/en` and `/ar` load
- [ ] Contact + analytics env present
- [ ] `/admin/login` with allowlisted email

## Google Search Console

1. Open [Google Search Console](https://search.google.com/search-console)
2. Add property: **Domain** `cominde.org` (preferred) or **URL prefix** `https://cominde.org`
3. Domain verification: add this TXT record at Hostinger DNS for `@` (started 2026-07-24):

   ```
   Type: TXT
   Name: @
   Value: google-site-verification=Hzftmr26R3kfXdkP0u9e4g7B9Jh_K-aPVwSOu8vb9fg
   ```

4. After DNS propagates, click **Confirm** in GSC
5. Submit sitemap `https://cominde.org/sitemap.xml`
6. Confirm `robots.txt` allows crawl (`https://cominde.org/robots.txt`)

Site already emits per-locale canonicals, hreflang (incl. `x-default`), Organization + WebSite JSON-LD, and client ItemList (Fixer / Vezeeta without private CRM URLs).
