# DAV Unit-VIII Super App (`atldavunit8/app`)

Official school app for **DAV Public School, Unit-VIII, Bhubaneswar** — replaces
WhatsApp as the notice medium, gives parents/students/teachers one modern UI
over Edusols data, and (via CMS) replicates the `davunit8.org` public website.

- **Edusols stays the system of record.** This app is a new UI + native
  notices/push + rebuilt public site. Fees/entry stay inside Edusols,
  opened in an in-app WebView (browser fallback) — no in-app collection.
- **School is fixed to Unit-VIII** (`DAVUT8`) for the Edusols bridge — never
  user-selectable. Schema is multi-school-ready (`schoolCode`, default `DAVUT8`).
- **Platforms day 1:** hosted Next.js web app wrapped with Capacitor for the
  Play Store / App Store (a PWA alone cannot ship to iOS). Push via
  FCM/APNs.
- **Domain control:** we control **`atldavunit8.org`** — production app at
  **`app.atldavunit8.org`**. `davunit8.org` is **not controlled by this
  project** (existing school site; outbound reference/link only — never
  assume hosting, redirects, or identity from it).
- **No public Edusols API exists** (verified) — integration tiers:
  1. Official API/SSO (vendor email **not possible** — archived in
     `docs/stale/vendor-email.md`; Tier 1 only via school office if revisited)
  2. School-approved exports + Edusols WebView for payments
  3. Live web-session scrape (`docs/edusols-login.md`) — human-solved captcha;
     **school permission obtained**, one student test login available.
     Credentials are stored only opt-in, AES-256-GCM encrypted, with the
     login-risk warning shown in `/portal` (never logged/plaintext).

Original plan (superseded): `docs/stale/plan.md` · Login mechanics:
`docs/edusols-login.md` · **Detailed project report: `docs/PROJECT-REPORT.md`**
(background, verified current-state inventory, 3-tier integration strategy,
security/DPDP, delivery phases, risks) · **DPR (sanction/finance draft):
`docs/DPR.md`** (budget ₹1,70,000 Year-1 on Cloudflare hosting, phase gates,
tranches).

## Scaffold status (this commit)

| Part | State |
|---|---|
| Next.js 16 + TS + Tailwind + ESLint (create-next-app) | ✅ |
| Prisma schema (users/students/notices/CMS/devices/sessions) | ✅ `prisma/schema.prisma` |
| Edusols login math + page/captcha parsing | ✅ `lib/edusols/login.ts`, `captcha.ts` |
| Encrypted session + opt-in credential vault (AES-256-GCM) | ✅ `lib/edusols/session.ts` |
| Background session keeper (probe + sliding expiry + one-captcha re-login) | ✅ `lib/edusols/keeper.ts`, `POST /api/edusols/refresh` |
| HTML-drift watchdog (protected monitor endpoint, alerts on drift/broken only) | ✅ `GET /api/edusols/monitor`, `lib/edusols/monitor-baseline.json`, `scripts/gen-baseline.mjs` |
| Bridge interface + read-only scrape client (post-login routes unmapped until spike) | ✅ `lib/edusols/client.ts` |
| Generic table parser (+ fixture-test pattern) | ✅ `lib/edusols/parsers/tables.ts`, `tests/` |
| API routes: captcha, login, logout, refresh, monitor, data/[kind], notices, push | ✅ `app/api/` |
| Pages: home, `/portal` (Edusols login), `/admin` (console placeholder) | ✅ |
| Notices targeting/validation rules, push & B2 stubs | ✅ `lib/notices.ts`, `push.ts`, `storage.ts` |
| Docker (local dev only), Capacitor config; production on Cloudflare Workers + D1 | ✅ |
| Unified app auth (username/password + email reset), Prisma persistence for notices, FCM/APNs sending, B2 wiring, CMS UI | ⬜ Phase 1 |
| Post-login route mapping + named parsers (student test login in hand; teacher test login still to request — parents share the student login) | ⬜ Phase 0 spike |

## Run locally

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL + SESSION_ENCRYPTION_KEY
                              #   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
                          # DATABASE_URL above is a local SQLite file; production is Cloudflare D1
npx prisma generate
npx prisma migrate dev        # when Phase 1 persistence lands
npm run dev                   # http://localhost:3000
```

Verify: `npm run lint && npm run build && node --test tests/edusols-login.test.mjs`

## Store packaging (Phase 1)

```bash
npm run build
npx cap add android   # appId org.atldavunit8.app (confirm with school first)
npx cap add ios
npx cap sync
```

`capacitor.config.ts` points the shell at the production deployment
(`https://app.atldavunit8.org`) so browser and app behave identically.

## Roles

Principal/Admin, Office, Accountant, Teacher, Student, Parent (multi-child).
One unified app login (no OTP): username = enrollment ID or teacher ID,
auto-generated initial password (forced change), email reset via
Resend + Brevo. Edusols credentials are stored at onboarding in the
encrypted account vault (risk warning shown; Logout clears it); parents
use the student Edusols login underneath (no separate parent Edusols
login exists). Notices are never deleted — expiry only hides them from
the live list — and target school / class / section / house / staff /
parents-of-class with read receipts and urgent acknowledgements.
