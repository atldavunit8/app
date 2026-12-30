# Project Report — DAV Public School, Unit-VIII Super App

**Status:** Scaffold complete. **School permission obtained; one student
test login available** for the Phase 0 spike. Vendor email is **not
possible** — Tier 1 (official API) only via the school office if revisited. **Scope decision:** Unit-VIII only first;
schema is multi-school-ready for later rollout to other DAV schools.
**Date basis:** Research verified live against davunit8.org and
dav.edusols.com. Behind-login Edusols content is explicitly marked
*unverified* where applicable — no credentials were used during research.

---

## 1. Executive summary

The school runs two systems today, neither of which serves parents well on a
phone:

- **davunit8.org** — a static public website (notice board, admissions, TCs,
  disclosures, gallery, PDF sprawl). **Not controlled by this project** —
  outbound reference only (see domain note in §2.1).
- **dav.edusols.com** (Edusols ERP) — the system of record for students,
  fees, attendance, marks and staff, behind a desktop-era PHP login with a
  captcha and **no public API**.

Day-to-day communication has fallen back to **WhatsApp groups**, which lose
notices, have no read receipts, no targeting discipline, and no archive.

This project builds **one official app** (web + Android/iOS from one codebase):

1. **Native notices with push alerts** — targeted by school / class /
   section / house / staff / parents-of-class, with read receipts and
   "urgent acknowledgement" support. This replaces WhatsApp as the notice
   medium.
2. **A modern read-only UI over Edusols data** — log in once with existing
   Edusols credentials (school always Unit-VIII, `DAVUT8`) plus the Edusols
   captcha; see profile, fee dues, attendance, report cards, timetable.
   Payments and data entry stay inside Edusols until a ledger-safe path
   exists.
3. **Rebuilt public website as a CMS** inside the same app — notice board,
   admissions, calendar, holiday list, TCs, disclosures, gallery — replacing
   the static site and its Google-Drive/PDF link sprawl.

Edusols is **maintained as the system of record**; this app is a new front
end and communication layer, not a rip-and-replace migration.

## 2. Background — what exists today (verified)

### 2.1 davunit8.org (public website — NOT controlled by this project)

> **Domain control:** this project controls **`atldavunit8.org`**; the app
> is deployed at **`app.atldavunit8.org`**. `davunit8.org` belongs to the
> existing school website and is **not controlled by us** — inventory it as
> the replication source and link to it outbound, but never assume hosting,
> DNS, redirects, or identity from it.

Inventoried in full during planning. Contains: dated notice board;
banners/achievements and Class X/XII result highlights; About / Principal's
message / Mission / mandatory disclosures / committees; fee-structure PDFs
(2024–27); sample and previous-year question papers; curriculum; holiday
list, uniform, houses, holiday-homework PDFs; admissions (Nursery, Class XI,
external registration links); faculty lists (PDFs); facilities (hostel, bus
routes, library/e-library, labs); Parent Login → fee page; Staff Login →
dav.edusols.com; photo gallery; DOSA; Transfer Certificates by year (Google
Drive links); recruitment; clubs; tenders. Contact: unit8dav@gmail.com,
0674-2391328.

Pain points: content is static HTML/PDFs; every update needs a webmaster;
TCs live on personal Drive links; parents must cross between 3+ systems.

### 2.2 dav.edusols.com (Edusols ERP)

- Public surface is a PHP/jQuery login only. **No public API, developer
  documentation, or mobile app was found** after targeted web searches.
- Login: username, password, institute dropdown (values include `DAVUT8`
  for Unit-VIII, plus DAVKNG, DAVCSP, DAVPPT, DAVRBC, DAVSCB), captcha.
  `user_type` supports `academics_admin` (default), `student`, `management`.
- School notices state parent username = enrollment number, default password
  = date of birth (`DDMMYYYY`); some schools use `password`/`password@1`.
- Behind-login modules (fees, marks, attendance, timetable, report cards)
  are **standard Edusols modules but unverified for this institute** — exact
  page routes must be mapped in the Phase 0 spike (§9) before parsers are
  written against them.

### 2.3 The WhatsApp problem

Notices sent as chat messages: no targeting audit trail, no expiry, no
acknowledgement tracking for urgent circulars, messages buried within hours,
no guarantee every parent is in the right group, and school communication
mixed with personal chats. The app's notice module is designed to fix each
of these directly (§5.1).

## 3. Goals and non-goals

### Goals

- Replace WhatsApp for official notices (push + in-app archive + receipts).
- Give parents/students/teachers one mobile-friendly read view of their
  Edusols data.
- Replicate davunit8.org functionality in-app via CMS; eventually make the
  app the canonical public site.
- Ship to **both** Play Store and App Store from a single codebase.
- Keep Edusols authoritative: no duplicate fee ledger, no double entry.

### Non-goals (v1)

- Replacing Edusols (no migration of fees/marks/attendance source data).
- Collecting fee payments in-app. Fees stay inside Edusols, shown in an
  in-app WebView (browser fallback); no separate gateway in v1.
- Multi-school launch — data model supports it, rollout is Unit-VIII first.
- Automated captcha solving (§7).

## 4. Key decisions (recorded)

| # | Decision | Rationale |
|---|---|---|
| D1 | Unit-VIII only first, multi-school-ready schema | Prove value, then replicate; every tenant row carries `schoolCode` (default `DAVUT8`) |
| D2 | School-approved access: exports preferred, Tier-3 scrape fallback — **permission obtained**; vendor email not possible | No public API exists and vendor is unreachable by email; school permission de-risks ToS/store review |
| D3 | Android + iOS day 1 via Capacitor wrapper on hosted Next.js | One codebase ships to both stores; PWA alone cannot ship to iOS or guarantee push |
| D4 | "Everything at once" MVP, built in internal phases, launched together after a parallel-run period | Avoids re-training users twice; phases below are build order, not launch splits |
| D5 | Notices native to this app + DB; Edusols data read-only via bridge | Push/receipts must never depend on an Edusols session or captcha |
| D6 | **Opt-in** encrypted credential vault (risk warning shown) + sliding keeper sessions (24h window, 30d cap); passwords never logged/plaintext | Convenience with disclosed device-access risk; Logout clears instantly; keeper minimises logins/captcha friction; at onboarding the Edusols login is stored into the account vault (D8) |
| D7 | Production hosting on **Cloudflare** (Workers Paid, $5/mo ceiling; zone already in the school account) | Cheapest credible option ($0 start vs ~₹6,000/mo VPS); domain already controlled there; Docker remains the local-dev shape |
| D8 | **Unified login:** separate app username/password (enrollment ID / teacher ID), auto-generated initial password with forced change, email reset; Edusols credentials stored at onboarding in the account vault. **No OTP** | One account per person (parent app accounts distinct from student app accounts, both bridging to the student Edusols login — parents have no separate Edusols login); reset/alerts via Resend + Brevo email |

## 5. Functional scope

### 5.1 Notices (WhatsApp replacement) — core module

- Compose with title, body, optional attachment (B2), priority
  (`normal`/`urgent`), scheduling, expiry flag. Notices are **never
  deleted** — expiry only removes them from the live list; they remain in
  the archive.
- Targeting: whole school, class, section, house, staff-only, or
  parents-of-class (`lib/notices.ts` — `NoticeAudience`, validated targets).
- Delivery: in-app inbox + push (FCM Android / APNs iOS via Capacitor).
- Accountability: per-student/user **read receipts**; urgent notices require
  **acknowledgement** (`NoticeRead.ackedAt`).
- Roster for targeting syncs from Edusols exports (Phase 1), so a new
  admission automatically lands in the right audiences.

### 5.2 Edusols bridge (read-only v1)

One interface — `EdusolsClient` in `lib/edusols/client.ts` — with three
implementation tiers (§6). Reads: profile, fee dues, attendance, report
card, timetable. Every screen keeps a visible "Open in Edusols" fallback;
fee payment opens Edusols inside an in-app WebView (browser fallback),
not a separate gateway.

### 5.3 Public website / CMS

Replicate davunit8.org inside the app: notice board (fed by §5.1),
about/disclosures/committees, admissions, fee structures, faculty,
facilities, gallery, TC archive (replacing Drive links with S3), tenders,
recruitment, holiday list/calendar. `CmsPage` model + admin editor (Phase 1).

### 5.4 Portal modules (as Edusols data becomes available)

Homework/classwork circulars, exam schedule + marks/report cards, attendance
view, fee dues + receipts view, timetable + school calendar, circulars
archive, certificates/TC requests, student ID card view, bus-route info.

### 5.5 Roles

Principal/Admin, Office, Accountant, Teacher, Student, Parent (multi-child
switching). Our layer uses one unified username/password login (D8):
username is the enrollment ID (student/parent) or teacher ID, initial
password auto-generated and forced to change, reset by email. Edusols
credentials are captured at onboarding into the account vault and used
only to establish/refresh the bridge session (§7).

## 6. Integration strategy — three tiers

| Tier | Mechanism | Status |
|---|---|---|
| 1. Official API / SSO | Vendor-provided endpoints/keys for institute `DAVUT8` | **Not reachable by email** (draft archived in `docs/stale/vendor-email.md`); only via school office if revisited |
| 2. Exports + WebView | Scheduled CSV/Excel from Edusols admin synced into our DB; fee payment inside Edusols via in-app WebView | School-approved; schema ready |
| 3. Live scrape (fallback) | Backend-for-frontend reproduces the public web login (hashes + human captcha), then read-only HTML parsing with cache | Scaffolded (`lib/edusols/*`); **school permission obtained**, student test login in hand; post-login routes unmapped pending spike |

Tier selection per data domain is independent: e.g. roster via export (Tier 2)
while report cards temporarily scrape (Tier 3) is acceptable. The
`EdusolsClient` interface (`mode: "api" | "export" | "scrape"`) is the seam.

### 6.1 Tier-3 login mechanics (verified from public JS)

Full detail in `docs/edusols-login.md`. Summary:

1. `GET /` → session cookies, CSRF token, rotating `md5keystring`.
2. `GET /captcha/flat?…` in the same session → image shown to the user.
3. `POST /postLogin` (FormData): `encp = MD5(MD5(user#pass)#key)`,
   `secret_salt = SHA512(SHA512(user#pass)#key)`, plus rotating `key`,
   CSRF `_token`, captcha text, `cmbInstitute=DAVUT8`, `user_type`.
4. JSON `{dbStatus, dbMessage, redirect_url}`; follow with cookies.

Implemented in `lib/edusols/login.ts` + `captcha.ts`; routes
`GET /api/edusols/captcha`, `POST /api/edusols/login`,
`GET /api/edusols/data/{profile|fees|attendance|reportcard|timetable}`,
`POST /api/edusols/refresh` (keeper), `POST /api/edusols/logout`,
`GET /api/edusols/monitor` (protected watchdog).

## 7. Security & privacy

- **Passwords:** never logged, never plaintext, never sent to analytics.
  In memory for one login request (hash computation + Edusols' `trim`).
- **Credential vault:** "Remember me" (default OFF, risk warning shown in
  `/portal`) stores credentials AES-256-GCM encrypted (`edu_credentials`
  httpOnly cookie, 30d). Phase 1 (D8) captures the Edusols login at
  onboarding into the account-linked `EdusolsCredential` DB row. Anyone
  with the unlocked device/browser profile could use the saved login
  until **Logout** clears session + credentials instantly.
- **Sessions & keeper:** Edusols cookie jars AES-256-GCM encrypted
  (`SESSION_ENCRYPTION_KEY`), sliding 24h window capped at 30d. The keeper
  (`lib/edusols/keeper.ts`, `POST /api/edusols/refresh`) probes upstream,
  extends live sessions, and downgrades expiry to a one-captcha re-login
  when credentials are remembered; transient errors change nothing.
- **Drift monitor:** protected `GET /api/edusols/monitor` (Bearer
  `MONITOR_TOKEN`, disabled when unset) fingerprints semantic login-page
  markers vs. `lib/edusols/monitor-baseline.json` (rotating values excluded
  → no reload false-positives); alerts emailed via Resend/Brevo
  (`lib/notify.ts`, `ALERT_EMAIL_TO`) only on `drift`/`broken`, never on
  transient `unknown`.
- **Captcha:** human-solved every login. No automation, no solving services —
  this is both an ethical line and a lockout-avoidance measure.
- **App auth:** unified username/password (D8) — enrollment/teacher ID as
  username, auto-generated initial password with forced change, email
  reset (Resend + Brevo); role-based access (admin/office/accounts/
  teacher/student/parent) enforced server-side (Phase 1).
- **Data protection:** student data is sensitive personal data under India's
  DPDP Act — minimise collection, encrypt at rest, role-gate PII, keep an
  access audit trail, using the obtained school permission for the bridge.
  Store-listing review risk from scraping is mitigated by the obtained
  school permission (§9).
- **Secrets:** all keys via env (`.env.example`); `.gitignore` blocks `.env*`
  except the example file.

## 8. Technical architecture

**Stack:** Next.js (App Router, TypeScript) on **Cloudflare Workers**
(OpenNext adapter; Docker standalone remains the local-dev shape) +
Cloudflare D1 (Prisma 7 + `@prisma/adapter-d1`, SQLite dialect), wrapped by
**Capacitor** for Android/iOS. Cheerio for HTML parsing; Zod for request
validation; Backblaze B2 (S3-compatible) storage for attachments/media;
FCM/APNs push; Resend + Brevo email.

```
┌──────────────┐   ┌───────────────────────────────┐   ┌──────────────┐
│ Android / iOS│──▶│ Next.js app (hosted)           │──▶│ PostgreSQL   │
│ (Capacitor)  │   │  ├─ /            public + CMS  │   │ users, notices│
│              │   │  ├─ /portal      Edusols login │   │ CMS, sessions │
└──────────────┘   │  ├─ /admin       console       │   └──────────────┘
       ▲           │  └─ lib/edusols  bridge ───────┼──▶ dav.edusols.com
       │ push      └───────────────────────────────┘     (Tier 3) / API / exports
┌──────────────┐
│ FCM / APNs   │
└──────────────┘
```

**Repository layout** (this repo): `app/` routes+pages · `lib/edusols/`
(login, captcha, client, parsers) · `lib/` (db, notices, push, storage) ·
`prisma/` schema + `prisma.config.ts` · `docs/` (this report, login spec;
superseded docs in `docs/stale/`) · `scripts/` (monitor baseline generator) ·
`tests/` fixture tests.

**Data model** (`prisma/schema.prisma`): `User` (roles, username=enrollment/teacher ID, email, password hash,
must-change flag),
`Student` + `StudentGuardian` (multi-child parents), `Notice` + `NoticeRead`
(receipts/acks), `CmsPage`, `Device` (push tokens), `EdusolsSession`
(encrypted jars). Validated with `prisma validate` in the scaffold.

**Build/run:** `docker-compose.yml` (local dev only; production DB is Cloudflare D1), standalone
`Dockerfile`, `capacitor.config.ts` (`org.atldavunit8.app` on the controlled
domain `atldavunit8.org` — confirm branding with school before store
submission).

## 9. Delivery plan

### Phase 0 — Permissions & spike (days, gating)

1. ✅ **School permission obtained.** (No vendor-email path exists — the
   draft is archived in `docs/stale/vendor-email.md`; Tier 1 only via the
   school office if ever revisited.)
2. ✅ **One student test login available** (enter locally in `/portal` —
   never share credentials in chat/tickets). Still to request: parent +
   teacher test logins for role coverage.
3. Two-day spike: map every post-login Edusols route; save **redacted** HTML
   fixtures (`tests/fixtures/edusols/`); write named parsers
   (`lib/edusols/parsers/`, built on the generic table parser); measure
   session lifetime, captcha failure behaviour, rate limits.
4. Record which tier (§6) applies per data domain.

### Phase 1 — Core build

Unified app auth (D8) + roles; roster sync from exports; notice composer with targeting,
scheduling, attachments, receipts/acks and push (FCM/APNs sending);
Prisma persistence for notices (replacing the scaffold in-memory store);
DB driver adapter for Prisma 7 runtime (@prisma/adapter-d1 on Cloudflare D1); B2 wiring.

### Phase 2 — Content & portals

CMS editor + public pages replicating davunit8.org (incl. TC archive
migration from Drive links, gallery); portal screens fed by bridge parsers;
calendar/timetable; homework circulars.

### Phase 3 — Stores & cutover

Capacitor `android/` + `ios/` projects, store listings/screenshots/privacy
labels, internal testing tracks; **parallel run** — notices go to both
WhatsApp and app for one term-segment; office announces app as official;
WhatsApp groups retired to emergency-only; public pages are served from the
controlled domain (`atldavunit8.org` / `app.atldavunit8.org`) once CMS parity
is reached. davunit8.org is **not controlled by this project**, so no
redirect from it can be assumed — it remains an outbound reference only.

## 10. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Vendor unreachable / no API; scraping contested | Tier-2 exports still deliver roster/fees views, and Tier 3 proceeds under **obtained school permission**; notices + CMS value stands alone |
| Captcha escalates / accounts lock | Human-solved only, low login frequency (session reuse ≤4h), clear re-login UX |
| Edusols HTML changes silently break parsers | Fixture tests, loud failures with Edusols fallback link, never return empty-as-valid data |
| IP throttling from bridge | Cache reads, single session per user, no background polling without a live session |
| Store review rejects "scraping app" | Permission letters on file; app framed as official school channel; deep-link fallback |
| DPDP / student-data exposure | §7 controls; data minimisation; role gating; encrypted sessions |
| WhatsApp habit persistence | Parallel run, principal endorsement, urgent-notice acks make adoption visible |

## 11. Verification performed for this scaffold

- `prisma validate` + `prisma generate` pass (Prisma 7; datasource URL moved
  to `prisma.config.ts` per Prisma 7).
- `node --test tests/edusols-login.test.mjs` — hash formulas, login-page
  parsing, and drift-fingerprint behaviour (rotating values ignored,
  structural drift caught) pass (4 tests).
- `npm run lint` clean; `npm run build` succeeds (Next.js 16.5.3, Turbopack;
  standalone output). Note: Next 16 `cacheComponents` forbids
  `runtime`/`dynamic` segment config — removed from the API routes.
- Keeper/monitor/credential-vault routes (`refresh`, `logout`, `monitor`,
  opt-in remembered login) compile and are wired in `/portal`; monitor
  baseline generated live from dav.edusols.com (20 semantic markers).
- Runtime smoke test: built server serves `/api/notices` JSON and `/portal`
  (HTTP 200).
- Explicitly **not** yet verified: any post-login Edusols page (Phase 0
  spike — student login in hand, exercised locally in `/portal`), keeper
  probe against a real post-login session, push delivery (needs FCM/APNs
  credentials), Prisma runtime queries (needs driver adapter + database,
  Phase 1).

## 12. Open questions / assumptions

1. ✅ Resolved: vendor email not possible; school permission obtained
   directly. Remaining: parent + teacher test logins (one student login in hand).
2. Which `user_type` do parent logins use on this institute's Edusols
   (`student` assumed in the portal form; confirm in spike).
3. ✅ appId `org.atldavunit8.app` confirmed; app name/icon/branding still
   pending with the school. `davunit8.org` is not controlled by this
   project and must not be assumed for hosting/redirects.
4. ✅ Hosting: **Cloudflare** (Workers Paid $5/mo ceiling; zone already in
   the school account). All accounts to be held in the school's name.
5. ✅ Auth: unified username/password, no OTP (D8) — initial password
   auto-generated + forced change, reset by email (Resend + Brevo).
   Open detail: roster must supply emails for reset (confirm in spike).
6. ✅ Fees stay inside Edusols via in-app WebView (browser fallback);
   no in-app collection / Razorpay in v1.

## Appendix A — Implemented API surface (scaffold)

| Route | Purpose | Persistence |
|---|---|---|
| `GET /api/edusols/captcha` | Fetch Edusols login page + captcha image; stash encrypted pending session | cookie only |
| `POST /api/edusols/login` | Hash + submit login (school fixed `DAVUT8`); store encrypted session | cookie only |
| `GET /api/edusols/data/[kind]` | Read via `EdusolsClient` (profile/fees/attendance/reportcard/timetable) | — |
| `POST /api/edusols/refresh` | Keeper: probe upstream, slide session expiry / report needs-captcha | cookie only |
| `POST /api/edusols/logout` | Clear session + remembered credentials from this device | — |
| `GET /api/edusols/monitor` | Protected drift watchdog (Bearer `MONITOR_TOKEN`); alerts only on drift/broken | webhook |
| `GET/POST /api/notices` | List/create notices (target validation) | in-memory scaffold → Prisma Phase 1 |
| `POST /api/push` | Register device push token | stub → `Device` Phase 1 |

## Appendix B — Source documents in this repo

- `docs/stale/plan.md` — original planning document (sections 0–10),
  superseded (see `docs/stale/README.md`).
- `docs/edusols-login.md` — Tier-3 login specification & security policy.
- `docs/stale/vendor-email.md` — vendor email draft, **not sendable**
  (vendor unreachable by email); archived for history.
- `README.md` — run instructions, scaffold status table, store packaging.
