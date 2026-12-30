# Edusols login — reverse-engineered mechanics (Tier-3 scrape fallback)

Source: public JS served by `dav.edusols.com` (verified live, no credentials used).
There is **no public Edusols API, developer docs, or mobile app** — searches found none.
This scrape is a fallback only. Preferred integration tiers, in order:

1. **Official API / SSO** from the vendor — **not reachable by email** (the
   vendor-email draft is archived at `docs/stale/vendor-email.md`); revisit
   only via the school office.
2. **School-approved exports** (CSV/Excel scheduled from Edusols admin) + deep links back to Edusols for writes/payments.
3. **Live web-session scrape** (this document) — read-only. **School permission
   has been obtained**, and one student test login is available for the spike.

## Login flow (reproduced in `lib/edusols/login.ts`)

1. `GET https://dav.edusols.com/` → session cookies, `csrf_token` hidden field,
   and an inline `md5keystring` value. **The key and CSRF token rotate on every
   page load** — parse them fresh each time (`parseLoginPage`), never hard-code.
2. `GET /captcha/flat?<token>` (image URL parsed from the page; `/refreshcaptcha`
   returns it as JSON) → captcha image in the **same** session. A human types
   the characters. We never solve captchas automatically.
3. `POST /postLogin` (multipart FormData) in that session:

   | Field | Value |
   |---|---|
   | `user_type` | `academics_admin` (default), `student`, or `management` |
   | `cmbInstitute` | `DAVUT8` for Unit-VIII (dropdown also lists DAVKNG, DAVCSP, DAVPPT, DAVRBC, DAVSCB) |
   | `username` | enrollment no. for parents |
   | `encp` | `MD5(MD5(username#password) # key)` hex (`md5_5034.js`) |
   | `secret_salt` | `SHA512(SHA512(username#password) # key)` hex (`sha512.js`) |
   | `txtCaptcha` | human-solved captcha text |
   | `key` | the rotating `md5keystring` from step 1 |
   | `_token` | CSRF token from step 1 |
   | `trim` | plaintext password (Edusols expects it; we hold it in memory only) |
   | `dob` | optional |

4. Response JSON: `{dbStatus: "SUCCESS"|"FAILURE", dbMessage, redirect_url}`.
   Follow with the session cookies.

## Security policy (updated — school-approved, opt-in credential vault)

- **Passwords are never logged, never plaintext, never sent to analytics.**
  They may be *stored* only in the opt-in vault below. In memory they exist
  for one login request to compute the two hashes (+ Edusols' `trim` field).
- **Opt-in "Remember me" (default OFF):** if the user ticks it in `/portal`,
  username + password + user_type are stored as an AES-256-GCM encrypted
  httpOnly cookie (`edu_credentials`, 30 days; `SESSION_ENCRYPTION_KEY`,
  32-byte base64; `lib/edusols/session.ts`). The UI shows the risk warning
  first: anyone with this unlocked device/browser profile could use the saved
  login until **Logout** (`POST /api/edusols/logout` clears session +
  credentials immediately) or 30 days pass. Phase 1 captures the Edusols
  login at onboarding into the account-linked `EdusolsCredential` DB row
  under the unified app login (username/password — decision D8 in
  `PROJECT-REPORT.md`; no OTP).
- **Sessions:** the Edusols session cookie jar is likewise AES-256-GCM
  encrypted (`edu_session`, httpOnly) with a **sliding 24h window, hard cap
  30 days from issue**. The keeper (next section) probes Edusols and extends
  while the upstream session lives; Edusols may still kill it server-side
  sooner — the probe detects that honestly.
- School is always `DAVUT8` — not user-selectable.
- All reads go through `lib/edusols/client.ts` (`EdusolsClient` interface) so a
  future API/export backend can replace the scraper without UI changes.
- Writes stay in Edusols: fee payment opens Edusols in an in-app WebView
  (browser fallback) — no separate collection/Razorpay in v1.

## Session keeper & HTML-drift monitor

**Keeper** (`lib/edusols/keeper.ts`, `POST /api/edusols/refresh` — call on
portal mount / app foreground): probes the upstream session.
`alive` → slide our expiry forward (cap 30d from issue) · `needs-captcha` →
upstream died but credentials remembered: UI shows one captcha and re-logs-in
via `{captcha, useStoredCredentials:true}` (no password re-typing) ·
`expired` → full login · `unknown` (network/5xx) → change nothing.
A fresh login always needs a human captcha — the keeper never fakes one.

**Monitor** (`GET /api/edusols/monitor`, watchdog for HTML changes):
- **Protected:** `Authorization: Bearer <MONITOR_TOKEN>` (env; timing-safe
  compare). Unset token → 503 disabled; wrong token → 401. Point an external
  cron at it every 15–60 min.
- Compares **semantic markers only** (field/id names, institute codes,
  endpoints, hash-function names — `extractLoginMarkers` in
  `lib/edusols/login.ts`) against `lib/edusols/monitor-baseline.json`.
  Rotating CSRF/key/captcha values are excluded, so reloads cannot
  false-positive.
- `ok` fingerprint match → no alert · `drift` fingerprint changed but all
  REQUIRED markers present → alert "review" · `broken` a required marker
  gone → alert "rebuild needed" · `unknown` network/5xx/empty → **no alert**
  (transient failures never page anyone).
- Alerts via `lib/notify.ts` → `ALERT_WEBHOOK_URL` (email/chat relay).
  After a reviewed benign change: `node scripts/gen-baseline.mjs` and commit
  the new baseline.

## The 2-day spike (Phase 0 — permission obtained, student test login in hand)

1. ✅ School permission obtained. ✅ One **student** test login available
   (enter it locally in `/portal` — never share it in chat/tickets).
   Still to request from school: parent + teacher test logins.
2. Log in via this scaffold, map every post-login route (profile, fees,
   attendance, report card, timetable, notices, calendar).
3. Save **redacted** HTML fixtures under `tests/fixtures/edusols/` (fake names/amounts).
4. Write one named parser per page under `lib/edusols/parsers/`, built on
   `parsers/tables.ts`; add fixture tests.
5. Record session lifetime, captcha failure behaviour, and rate limits.

Until the spike runs, `ScrapeEdusolsClient` reads fail loudly with the Edusols
fallback URL rather than returning empty/wrong data.

## Risks

Captcha escalation/lockout (mitigated by keeper session reuse — far fewer
logins), silent HTML changes breaking parsers (mitigated by the drift monitor
above + fixture tests + loud failures), IP throttling, upstream session expiry
the keeper cannot override (falls back to one-captcha re-login; notices are
native to us, so push never depends on Edusols), store review (school
permission obtained de-risks it), DPDP Act duties for student data, and the
disclosed device-access risk of the opt-in credential vault (§Security).

## Public credential conventions (do not rely on these)

School notices have said parent username = enrollment no., password = DOB as
`DDMMYYYY` (some schools: `password` / `password@1`). Treat as-is; users log in
with whatever credentials they already use on Edusols.
