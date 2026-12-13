# DNS setup for cominde.org (Hostinger)

Domain apex: **cominde.org**  
Hosting: **Vercel** (personal account `joeshwoa` / `joeshwoas-projects`)  
Outbound mail: **Resend** (workspace under `joeshwoa.george@gmail.com`)  
Inbound mail: **pending** — Hostinger Free Business Email (preferred) or ImprovMX → Gmail

Supabase backend stays on Cominde org project `nhhomryojicxncurjrcf` (`cominde-site`).

---

## 1. Vercel (site) — DONE

| Type | Name | Value | TTL |
|------|------|-------|-----|
| A | `@` | `76.76.21.21` | 300 |
| CNAME | `www` | `57ce322f07593193.vercel-dns-017.com` | 14400 |

Live: https://cominde.org (and www)  
Production alias: https://cominde-site-liart.vercel.app

---

## 2. Resend (send) — DONE (subdomain workaround)

Free Resend plan allows **1 domain**. Verified: `mail.aipt.cominde.org` (sending enabled).

Adding `cominde.org` returns: `Your plan includes 1 domain. Upgrade to add more.`

**Production env (working):**

- `RESEND_FROM=Cominde <hello@mail.aipt.cominde.org>`
- `CONTACT_TO_EMAIL=joeshwoa.george@gmail.com`
- `CONTACT_AUTOREPLY=true`

Verified 2026-07-20: production `POST /api/contact` delivers notification + autoreply via Resend (`last_event: delivered`).

Resend DNS for the send subdomain (already on Hostinger):

| Type | Name | Value |
|------|------|-------|
| TXT | `resend._domainkey.mail.aipt` | (DKIM public key from Resend) |
| MX | `send.mail.aipt` | `feedback-smtp.eu-west-1.amazonses.com` (prio 10) |
| TXT | `send.mail.aipt` | `v=spf1 include:amazonses.com ~all` |

To send as `hello@cominde.org` later: remove/replace the AIPT domain on Resend free plan, or upgrade Resend, then add `cominde.org` and its SPF/DKIM.

---

## 3. Inbound (hello@ / contact@) — Hostinger Free Email (DNS applied; mailbox pending)

Hostinger Free Business Email claim for `cominde.org` already wrote apex mail DNS:

| Type | Name | Value | Notes |
|------|------|-------|-------|
| MX | `@` | `mx1.norelay.link.net` (prio 10) | Hostinger onboarding / staging MX |
| TXT | `@` | `v=spf1 include:_spf.mail.hostinger.com ~all` | Hostinger SPF |
| TXT | `_dmarc` | `v=DMARC1; p=none;` | pre-existing |

Final Hostinger production MX (after mailbox setup completes) are typically:

| Type | Name | Value | Priority |
|------|------|-------|----------|
| MX | `@` | `mx1.hostinger.com` | 5 |
| MX | `@` | `mx2.hostinger.com` | 10 |

**Remaining:** finish hPanel onboarding → create `hello@cominde.org` (+ `contact@` alias or second mailbox) and optional forward → `joeshwoa.george@gmail.com`. Form was prefilled; submit blocked by a Chrome extension conflict (Synology autofill) during automation.

### Fallback — ImprovMX

Signup started for `joeshwoa.george@gmail.com`; **blocked on Cloudflare Turnstile**. Prefer finishing Hostinger free email instead (MX/SPF already pointing there). Do not add ImprovMX MX while Hostinger inbound is in use.

---

## 4. Checklist

- [x] Vercel personal project `cominde-site` deployed
- [x] Domains attached in Vercel (`cominde.org`, `www`)
- [x] Hostinger A/CNAME updated → Vercel
- [x] Resend API key + FROM on `mail.aipt.cominde.org` (production contact delivers)
- [ ] Resend domain `cominde.org` (blocked by free 1-domain limit)
- [x] Hostinger inbound MX/SPF written for free email claim
- [ ] Create `hello@` / `contact@` mailboxes (or alias) + optional Gmail forwarder
