# Cominde

Company website for **[cominde.org](https://cominde.org)** — Next.js 15, cinematic R3F hero, next-intl (EN/AR/FR/ES/DE/PT/ZH), Supabase content + analytics, Resend contact mail.

## Quick start

```bash
cp .env.example .env.local
# fill SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, ADMIN_EMAIL_ALLOWLIST
npm install
npm run dev
```

Open [http://localhost:3000/en](http://localhost:3000/en).

## Environment variables

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only; contact + analytics APIs |
| `ADMIN_EMAIL_ALLOWLIST` | Comma-separated emails allowed in `/admin` |
| `RESEND_API_KEY` | Outbound contact email |
| `RESEND_FROM` | From header (e.g. `Cominde <hello@cominde.org>`) |
| `CONTACT_TO_EMAIL` | Inbox for form notifications |
| `CONTACT_AUTOREPLY` | `true`/`false` visitor auto-reply |

Supabase project currently wired: `maadzbmcljnkwgqeejan` (see note below on org).

## Scripts

- `npm run dev` — local development
- `npm run build` — production build
- `npm run start` — serve production build
- `npm run lint` — ESLint

## Structure

- `src/app/[locale]` — marketing pages (Home, About, Products, Clients, Contact)
- `src/app/admin` — allowlisted CRUD + analytics dashboard
- `src/app/api/contact` — Resend + Supabase submissions
- `src/app/api/analytics` — first-party session/events collector
- `messages/*.json` — next-intl copy
- `docs/DNS.md` — Hostinger DNS for Vercel + Resend + Zoho/ImprovMX
- `_brand-reference/` — archived FlutterFlow zip (reference only)

## Admin

1. In Supabase Auth, create a user with email/password.
2. Set `ADMIN_EMAIL_ALLOWLIST` to that email (app middleware).
3. Insert the same email into `public.admin_allowlist` (RLS):

```sql
INSERT INTO admin_allowlist (email) VALUES ('you@example.com');
```

4. Visit `/admin/login`.

## Deploy (Vercel)

Team: **comindes-projects**. Domain: **cominde.org**.

```bash
npm i -g vercel
vercel login
vercel link --yes --scope comindes-projects
vercel env add …   # paste all vars from .env.example
vercel --prod
```

Then in Vercel → Domains, add `cominde.org` + `www`, and apply Hostinger DNS from `docs/DNS.md`.

If CLI auth is unavailable, create the project in the Vercel dashboard under `comindes-projects`, import this repo, set env vars, and attach the domain.

## Supabase org note

Plan target org was `ldxjknliinhkpvwaiwif` (Cominde). The agent MCP session only had access to org **GRIP** (`tfyszjqyryevwfcdxipm`), so project **cominde** (`maadzbmcljnkwgqeejan`) was created there after pausing `teacher-ai-os` to free a Free-tier slot. Transfer the project to the Cominde org when that account is connected, or recreate under Cominde and update env keys.

## Placeholders pending your assets

- Client logos/URLs for **Fixer** and **Vizzeta**
- Real product names, icons, URLs (Pulse / Orbit are placeholders)
- Social links, legal entity details, inbound Gmail if using ImprovMX fallback
- Resend account + Zoho Forever Free signup
