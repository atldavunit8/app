# DAV Public School Unit-VIII — School Super App: Full Plan & Scaffold Blueprint

> **Status:** Planning document (Plan mode). No application code scaffolded yet.
> **Target repo (to create after switching to Build/coding agent):** `atldavunit8/app`
> (relative to workspace `C:\Users\USER\Documents\dav\atldavunit8\app`)
> **Sources inspected live:** https://davunit8.org/ and https://dav.edusols.com/
> (login mechanics verified from page HTML/JS, 2026-12-30 session; behind-login modules NOT verified — no credentials used).

---

## 0. Decisions locked with user

| Decision | Choice |
|---|---|
| Scope | **Unit-VIII only first** — single-school, but schema/design multi-school-ready later |
| Data access | **School-approved, exports available** — principal/office to share CSV/Excel exports; Edusols vendor contact to be approached |
| Platforms | **Android + iOS day 1** |
| v1 scope | **Everything at once** — notices, website, portal, fees, academics, attendance, admin — built in internal phases, launched together after parallel run |
| Backend strategy | **Keep Edusols as system of record; new app = new UI + notices layer** (preferred) |
| Integration fallback | **Live scrape of Edusols** if no official API/exports (see §5) — API checked, none found publicly |

---

## 1. Problem & goal

Replace three fragmented channels with one school super app:

1. **WhatsApp groups** as the notice medium → in-app notices with push, targeting, delivery/read tracking.
2. **Edusols (dav.edusols.com)** → modern parent/student/teacher portal; Edusols retained as system of record initially.
3. **davunit8.org website** → rebuilt as the public face of the same app (public pages + CMS), hosted from the same codebase.

---

## 2. Current state — verified inventory

### 2.1 davunit8.org (public, fully inventoried)

- **Home:** banner carousel (achievements, result highlights Class X/XII), **Notice Board** with dates (e.g. admission, uniform, bus route, fee structure notices), quick tiles (About School, Online Fee Payment, Mandatory Disclosure, Fee Structure), About / Principal's Message, DAV Management message, OSM Login tile, Events/Achievements/Social Awareness tabs, Photo Gallery, contact (DAV Public School Unit-VIII, P.O. Nayapalli, Bhubaneswar-751012; 0674-2391328; unit8dav@gmail.com), Quick Links, location map, visitor counter.
- **Menus/pages:** About School, Golden Jubilee (YouTube links), Documents & Information, Principal's Message, Mandatory Disclosure (PDF), Mission & Vision, PTCC, EPFO extract, A Word to Parents, DAV United Festival; Academic: Fee Structures 2024-25…2026-27 (PDFs), Sample Papers X & XII (CBSE links), Committees, Previous Year Papers (`/Assignment`), Curriculum, E-Books (davunit8library.in), Holiday List, Uniform, House System, Attendance, Holiday Homework (Class 3–10 PDFs), Online Fee Payment; Admission: Class-I, Nursery/LKG, Class-XI (advertisements, prospectus, external registration links — cbtexam.in, place10x.com); Faculty: Teaching/Non-Teaching staff lists (PDF); Facilities: Hostel, Bus Route, Library + e-Library, Sports, Maths/Science/Computer/ATL Labs, Junior Wing, CCA; LOGIN: Parent Login → fee page, Staff Login → dav.edusols.com; Gallery; DOSA (dosabbsr.org); Transfer Certificates by year (2015-16…2026-27, many Google Drive links); Recruitment; Clubs; Quotation/Tender notices.

**Pain points to fix in rebuild:** content locked in PDFs/Drive links, no search, no mobile app, notices not pushed, duplicate fee/portal entry points.

### 2.2 dav.edusols.com (Edusols) — public surface only

- Title: "Dayanand Anglo-Vedic Education Society" — *Teaching, Operation, Training, Assessment & Learning Platform*.
- Multi-school login dropdown (6 schools). Institute codes (verified from page):
  `DAVKNG` Kalinga Nagar, `DAVCSP` Chandrasekharpur, `DAVPPT` Paradeep Port, `DAVRBC` Rajabagicha Kataka, **`DAVUT8` Unit-VIII Bhubaneswar**, `DAVSCB` SCB Medical.
- Known from public school pages: username = enrollment/admission no.; password = student DOB (`DDMMYYYY`) for parents (some schools use `password`/`password@1` — inconsistent); fee payment flow (current dues, quarterly/half-yearly/annual, gateway choice).
- "Click Here for AI Based Learning" → external `eduarena.ai/refer/?code=3B370B`.
- **Everything behind login (attendance, marks/report cards, staff/admin modules) is UNVERIFIED.** Week-1 audit with a staff demo login + export samples must inventory what Unit-VIII actually uses before replicating anything. Do not rebuild unused modules.

---

## 3. Target product — one codebase, three faces

| Face | Users | Replaces |
|---|---|---|
| Public website (davunit8.org) | Anyone, no login, SEO-indexed | Current website + CMS |
| App / web portal | Parents, students, teachers | Edusols parent/student UI + WhatsApp notices |
| Admin console (web) | Principal, office, accounts, teachers | Edusols back-office (progressively) |

**Roles:** Principal/Admin, Office, Accountant, Teacher, Student, Parent (multi-child switching). Login: mobile OTP + school ID (replaces weak DOB-as-password for *our* layer).

### Module map (v1)

- **Notices (WhatsApp killer):** target by school/class/section/house/staff/all-parents; PDF/photo attachments; priority + expiry; scheduled sends; push + inbox; **read receipts & acknowledgement for urgent notices**; delivery dashboard; audit log. No open parent-to-parent groups (child safety/privacy).
- **Public CMS:** every davunit8.org page in §2.1 as editable page; gallery, events/achievements, admissions, TC archive, recruitment/tenders, mandatory disclosures/CBSE compliance docs.
- **Academics:** timetable, calendar/holidays, homework + submissions, exam schedules, marks (teacher entry) → report cards (parent/student PDF), attendance (teacher marks; parents see %, leave applications).
- **Fees:** dues by head (tuition, transport ₹17,710/yr noted 2026-27, books, etc.), concessions, quarterly/annual plans, **Razorpay** (only when ledger integration allows — see §4), instant receipts, history, reconciliation exports in Edusols format for accounts.
- **ERP/admin:** student/staff records, bulk import/export, class promotion, session rollover, fee structures, reports. Payroll/inventory/hostel/library only if audit shows real Edusols use; otherwise deep-link (e-Library etc.).
- **Extras:** digital ID card, certificate requests (TC/bonafide), bus route display, AI-learning deep link.

---

## 4. Architecture decision: Edusols stays, app is new UI

**Principle:** Edusols remains system of record (students, fees ledger, marks, attendance entered by office/teachers there). New app owns notices/push/website and presents Edusols data read-only. No double-entry: if teachers must enter in Edusols, app shows it read-only; write-back only if API/import supports it. Fee *payment* stays deep-linked to Edusols until a webhook/reconciliation path exists (taking money in Razorpay while ledger lives in Edusols ⇒ accounts mismatch).

### Integration tiers (pick by vendor reply)

| Tier | Mechanism | Verdict |
|---|---|---|
| 1. Official API | Our backend calls Edusols APIs server-side | ✅ Ideal |
| 2. Exports + deep links | Scheduled CSV/Excel export → our read replica; "Pay Fees"/"Report Card" deep-link to Edusols | ✅ Workable |
| 3. Live scrape | Server-side sponsored session per user (see §5) | ⚠️ Fallback only, with risks §6 |

**Phase 0 (1 week, do first):** email Edusols Technologies — `contact@edusols.com` (publicly listed) — ask: (1) API availability + docs + keys for Unit-VIII, (2) export formats/schedule, (3) Excel import for marks/attendance, (4) SSO/trusted login, (5) Unit-VIII test account, (6) written permission for integration/scraping. Their reply selects the tier.

---

## 5. Edusols API check & live-scrape design (verified)

### 5.1 API check result: no public API found

- No API docs, keys, mobile endpoints, or app-store apps found on dav.edusols.com, edusols.com, or via web search.
- Login is classic server-rendered PHP + jQuery AJAX. Only machine endpoints visible on the login page:
  - `GET /` — login page (sets session cookie, CSRF token, captcha)
  - `GET /captcha/flat?<token>` — captcha image
  - `GET /refreshcaptcha` — JSON `{captcha}` (new captcha HTML)
  - `POST /postLogin` — AJAX login, JSON response `{dbStatus, dbMessage, redirect_url}`

### 5.2 Login mechanics (reproduced from their public JS — `md5_5034.js`, `sha512.js`, inline page script)

Per page load, parse fresh (key **rotates** — two different values seen across fetches; never hardcode):

```
key        = md5keystring parsed from inline script   (e.g. "6b34a7660a9d7" / "6b34a771202e5" — example only)
csrf_token = #csrf_token hidden input

encp        = MD5( MD5(username + "#" + password) + "#" + key )
secret_salt = SHA512( SHA512(username + "#" + password) + "#" + key )
```

`POST /postLogin` (multipart FormData, same session cookies):

| Field | Value |
|---|---|
| `user_type` | `academics_admin` (page default) / `student` / `management` (set by `show_login()`) |
| `cmbInstitute` | **`DAVUT8`** (fixed for this app) |
| `username` | user's Edusols username (enrollment no. for parents) |
| `encp` | MD5 hash above |
| `secret_salt` | SHA512 hash above |
| `txtCaptcha` | user-solved captcha text |
| `key` | parsed md5keystring |
| `_token` | csrf_token |
| `trim` | plaintext password (yes — they send it; our backend must handle it only in-memory over TLS, never log/store) |
| `dob` | DOB field (student-type flows) |

Success → `dbStatus == "SUCCESS"` + `redirect_url`; follow redirect with session cookies. Failure → refresh captcha, surface `dbMessage`.

### 5.3 Scrape flow (backend-for-frontend pattern)

```
App ──username/password/captcha──▶ Our backend ──session cookies──▶ Edusols
     ◀── parsed JSON (cached) ───── scraped HTML pages, per-user session
Notices/push/website ──▶ our own DB (independent of Edusols)
```

1. Backend `GET /` → session cookie + CSRF + rotating key → `GET /captcha/flat` (same session) → app displays captcha image; user types it (human-in-the-loop, always).
2. Backend computes hashes exactly as §5.2 → `POST /postLogin` with institute fixed `DAVUT8`.
3. Store **session cookies encrypted at rest, per-user, short TTL** (key in env/KMS). **Never store the password.** On expiry → user re-logs-in with captcha (accepted friction).
4. Fetch post-login pages (fees/dues, receipts, report card, attendance %, profile/timetable) server-side; parse HTML (cheerio) / any JSON endpoints discovered in spike → JSON API for app; cache 5–15 min.
5. After first login, learn child's class/section from profile → register push token → target our own notices. Notices are **natively ours**, never scraped.
6. Every screen keeps an **"Open in Edusols"** deep-link fallback.

**Read/write split:** scrape reads only in v1. Writes (fee payment, marks/attendance entry) stay in Edusols via deep link. Scraping POST write-forms is highest-risk/highest-breakage — defer until Tier 1/2 confirmed.

**Spike before committing (2 days, needs 1 parent + 1 teacher test login):** record network traffic in a real browser login → map post-login routes → reproduce `/postLogin` from a script with hand-solved captcha → measure session lifetime → save **redacted** HTML fixtures for parser tests. Build scraper behind an interface (`EdusolsClient`) so a future official API slots in without app changes.

---

## 6. Risks (accepted knowingly if Tier 3 chosen)

- Captcha escalation (reCAPTCHA etc.) kills scraping overnight; silent HTML changes break parsers (needs contract tests + fallback links).
- Whole-school traffic from one server IP may be throttled/blocked by Edusols.
- No live session ⇒ no background polling for new marks ⇒ push alerts only post-login; notices push is unaffected (ours).
- Automating against a captcha is ToS-fragile; app-store review scrutinizes third-party credential collection. **Written permission letter from school/vendor de-risks both.**
- Legal/privacy (India DPDP Act): encryption in transit/at rest, role audit logs, backups, photo consent for gallery, no card data stored (gateway handles), account-deletion flow (Apple requires), data-minimisation for scrape cache.

---

## 7. Tech stack & store strategy

- **Web/app:** Next.js + TypeScript + PostgreSQL (public pages SSR for SEO; portal/admin app). CMS pages in DB.
- **Store apps:** **Capacitor wrapper** around the same web build → one codebase to Google Play + App Store iOS, native push (FCM/APNs), offline caching (notices/timetable/report cards). Pure PWA cannot ship on iOS App Store and has weak iOS push — Capacitor avoids both.
- Apple: $99/yr developer fee, review lead time, reviewer demo account; app must exceed "webview" (native push/offline/full portal satisfies this).
- **Files:** S3-compatible storage for PDFs/photos (replaces Google Drive links). **Payments:** Razorpay when ledger path exists (school merchant account).
- **Hosting:** single VPS/cloud + managed Postgres + Docker Compose (see §9 scaffold); backups + uptime monitoring.

### Data migration & cutover

Assume exports (no API): students, guardians, staff, classes/sections/subjects, fee dues/transactions, marks. Plan: 2 dry-run imports → cleanup → freeze at session start (April) → **1 term parallel run** (Edusols + WhatsApp still live) → cut over only when fee reconciliation + notice delivery match. WhatsApp dual-sends during transition, then stops; install drive at PTMs/admissions.

### Build sequence (one launch, internal phases)

1. **Phase 0 (wk 1–2):** Edusols audit (demo login + export samples) + vendor email (§4) + school sign-off.
2. **Phase 1:** Foundation — auth/roles, DB, public site/CMS, file storage, notices + push (kills WhatsApp dependency first).
3. **Phase 2:** Portal reads — profile, dues, report cards, attendance, timetable (API/export/scrape per tier) + 2-day scrape spike if Tier 3.
4. **Phase 3:** Writes + fees (only as tier allows), hardening, store submissions, parallel run, training, cutover.

Realistic: ~4–6 months small team; solo longer. Phase gates de-risk the "everything at once" target.

---

## 8. Open items before build

1. Team size / budget / timeline?
2. Test credentials (1 parent + 1 teacher) + export sample from office — determines real Edusols surface.
3. Domain/DNS control for `davunit8.org` + `app.davunit8.org`; app name/branding (icon, display name).
4. School merchant account (PAN/GST/bank) for Razorpay — only needed if fees move in-app.
5. Written permission letter draft for Edusols integration.

---

## 9. Scaffold blueprint for `atldavunit8/app` (execute in Build mode)

Repo root = `atldavunit8/app/`. Single Next.js app + isolated Edusols bridge module (swap-able for API later). Capacitor generated at packaging step, not hand-written.

```
atldavunit8/app/
├── README.md                  # runbook: dev, env, deploy, store release
├── package.json               # Next.js + TS + Capacitor deps (created by scaffold step)
├── next.config.ts
├── tsconfig.json
├── .env.example               # DATABASE_URL, SESSION_ENCRYPTION_KEY, FCM/APNs, Razorpay, S3 — NO secrets committed
├── docker-compose.yml         # postgres + app (dev/prod parity)
├── prisma/
│   └── schema.prisma          # users/roles, students, guardians, classes, notices,
│                              # notice_targets/read_receipts, cms_pages, fees_cache,
│                              # edusols_sessions (ENCRYPTED cookies, TTL — never passwords)
├── app/                       # Next.js App Router
│   ├── (public)/              # davunit8.org replacement: home, about, admissions,
│   │   │                      # notices board, gallery, tc, recruitment, disclosures (SSR/SEO)
│   │   └── notices/[id]/page.tsx
│   ├── (portal)/              # authenticated: dashboard, fees, report-card, attendance,
│   │   │                      # timetable, homework, id-card (parent/student/teacher views)
│   ├── (admin)/               # console: CMS editor, notice composer/targeting,
│   │   │                      # users/roster sync, fee reconciliation export
│   │   └── api/
│   │       ├── auth/          # OTP login for OUR layer
│   │       ├── edusols/
│   │       │   ├── captcha/route.ts    # proxies captcha image w/ session (step 1, §5.3)
│   │       │   ├── login/route.ts      # computes §5.2 hashes server-side, POST /postLogin
│   │       │   └── data/[...path]/route.ts  # cached parsed reads (fees, marks, attendance…)
│   │       ├── notices/route.ts        # create/target/push/read-receipts
│   │       └── push/route.ts           # device token register (FCM/APNs via Capacitor)
│   └── layout.tsx
├── components/                # UI shared by public/portal/admin (shadcn-style, Tailwind)
├── lib/
│   ├── db.ts                  # Prisma client
│   ├── auth.ts                # roles, OTP, session
│   ├── notices.ts             # targeting, scheduling, delivery, ack tracking
│   ├── push.ts                # FCM/APNs sender
│   ├── storage.ts             # S3-compatible uploads (PDF/photo)
│   └── edusols/               # ★ THE BRIDGE — isolated, interface-first
│       ├── client.ts          # EdusolsClient interface (fetchProfile/fetchFees/fetchMarks…)
│       ├── session.ts         # encrypted cookie vault, TTL, expiry → re-login prompt
│       ├── login.ts           # §5.2 hash implementation (MD5/SHA512), key/CSRF parsing
│       ├── captcha.ts         # /captcha/flat + /refreshcaptcha handling
│       └── parsers/           # cheerio parsers per page + REDACTED HTML fixtures in tests/
├── tests/                     # parser contract tests vs fixtures; notice targeting tests
│   └── fixtures/edusols/      # redacted login/dashboard/fee/reportcard HTML (from spike)
├── capacitor.config.ts        # appId e.g. org.davunit8.app (confirm), webDir=out
├── android/  ios/             # GENERATED by `npx cap add android|ios` at packaging step
└── docs/
    ├── edusols-login.md       # §5 of this plan, kept with code
    └── vendor-email.md        # Phase 0 questionnaire (§4) + permission-letter draft
```

**Scaffold execution steps (Build mode, in order):**
1. `git init` in `atldavunit8/app`; add `.gitignore` (env, sessions, `android/ios` build artifacts per Capacitor guidance).
2. `create-next-app` (TS, App Router, Tailwind) at repo root; add Prisma + Postgres via compose; `prisma init` with §9 schema draft.
3. Create `lib/edusols/` skeleton behind interface + `docs/edusols-login.md` (content §5); **no live scrape code beyond spike branch** until test logins + permission confirmed.
4. Public-site pages + CMS schema; admin notice composer; push wiring (FCM Android first, APNs iOS).
5. `npm i @capacitor/core @capacitor/cli @capacitor/push-notifications`; `cap init org.davunit8.app "DAV Unit-VIII"`; add platforms at packaging.
6. Play Console (₹~2k one-time) + Apple Developer ($99/yr) enrolment early — review lead time is on critical path.

**Explicit non-goals for scaffold:** no credential storage, no captcha-solving automation (human-in-loop only), no fee taking until ledger path confirmed, no parent-to-parent chat.

---

## 10. Immediate next actions

1. Switch to Build/coding agent → execute §9 scaffold steps 1–3 (docs + skeleton only).
2. Office: request demo logins (parent+teacher), one export sample, Phase 0 vendor email (§4).
3. Run 2-day scrape spike (§5.3) on a branch; decide Tier 1/2/3 with evidence.
