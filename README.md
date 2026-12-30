# DAV Unit-VIII Super App (`atldavunit8/app`)

Official school app for **DAV Public School, Unit-VIII, Bhubaneswar** — replaces
WhatsApp as the notice medium, gives parents/students/teachers one modern UI
over Edusols data, and (via CMS) replicates the `davunit8.org` public website.

- **Edusols stays the system of record.** This app is a new UI + native
  notices/push + rebuilt public site. Fees/entry stay in Edusols (deep link)
  until a ledger-safe path exists.
- **School is fixed to Unit-VIII** (`DAVUT8`) for the Edusols bridge — never
  user-selectable. Schema is multi-school-ready (`schoolCode`, default `DAVUT8`).
- **Platforms day 1:** hosted Next.js web app wrapped with Capacitor for the
  Play Store / App Store (a PWA alone cannot ship to iOS). Push via
  FCM/APNs.
- **No public Edusols API exists** (verified) — integration tiers:
  1. Official API/SSO (vendor email drafted in `docs/vendor-email.md`)
  2. School-approved exports + deep links
  3. Live web-session scrape (`docs/edusols-login.md`) — human-solved captcha,
     encrypted session cookies only, **passwords never stored**.

Full plan: `docs/plan.md` (copy of the planning doc) · Login mechanics:
`docs/edusols-login.md` · **Detailed project report: `docs/PROJECT-REPORT.md`**
(background, verified current-state inventory, 3-tier integration strategy,
security/DPDP, delivery phases, risks).

## Scaffold status (this commit)

| Part | State |
|---|---|
| Next.js 16 + TS + Tailwind + ESLint (create-next-app) | ✅ |
| Prisma schema (users/students/notices/CMS/devices/sessions) | ✅ `prisma/schema.prisma` |
| Edusols login math + page/captcha parsing | ✅ `lib/edusols/login.ts`, `captcha.ts` |
| Encrypted session vault (AES-256-GCM, short TTL) | ✅ `lib/edusols/session.ts` |
| Bridge interface + read-only scrape client (post-login routes unmapped until spike) | ✅ `lib/edusols/client.ts` |
| Generic table parser (+ fixture-test pattern) | ✅ `lib/edusols/parsers/tables.ts`, `tests/` |
| API routes: captcha, login, data/[kind], notices, push | ✅ `app/api/` |
| Pages: home, `/portal` (Edusols login), `/admin` (console placeholder) | ✅ |
| Notices targeting/validation rules, push & S3 stubs | ✅ `lib/notices.ts`, `push.ts`, `storage.ts` |
| Docker (standalone Next.js + Postgres), Capacitor config | ✅ |
| OTP auth, Prisma persistence for notices, FCM/APNs sending, S3 wiring, CMS UI | ⬜ Phase 1 |
| Post-login route mapping + named parsers (needs parent+teacher test logins) | ⬜ Phase 0 spike |

## Run locally

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL + SESSION_ENCRYPTION_KEY
                              #   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
docker compose up db -d       # Postgres, or point DATABASE_URL at any Postgres
npx prisma generate
npx prisma migrate dev        # when Phase 1 persistence lands
npm run dev                   # http://localhost:3000
```

Verify: `npm run lint && npm run build && node --test tests/edusols-login.test.mjs`

## Store packaging (Phase 1)

```bash
npm run build
npx cap add android   # appId org.davunit8.app (confirm with school first)
npx cap add ios
npx cap sync
```

`capacitor.config.ts` points the shell at the production deployment
(`https://app.davunit8.org`) so browser and app behave identically.

## Roles

Principal/Admin, Office, Accountant, Teacher, Student, Parent (multi-child).
Our layer uses OTP login; Edusols credentials are used only for the bridge
session and never persisted. Notices target school / class / section / house /
staff / parents-of-class with read receipts and urgent acknowledgements.
