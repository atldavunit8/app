# Edusols login — reverse-engineered mechanics (Tier-3 scrape fallback)

Source: public JS served by `dav.edusols.com` (verified live, no credentials used).
There is **no public Edusols API, developer docs, or mobile app** — searches found none.
This scrape is a fallback only. Preferred integration tiers, in order:

1. **Official API / SSO** from the vendor (ask for it — see `docs/vendor-email.md`).
2. **School-approved exports** (CSV/Excel scheduled from Edusols admin) + deep links back to Edusols for writes/payments.
3. **Live web-session scrape** (this document) — read-only, permission-dependent.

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

## Security policy (non-negotiable)

- **Never store Edusols passwords** — not in DB, logs, or analytics. The password
  exists only in memory during one login request to compute the two hashes.
- Store only the resulting **session cookie jar**, encrypted AES-256-GCM
  (`SESSION_ENCRYPTION_KEY`, 32-byte base64), TTL ≤ 4h (`lib/edusols/session.ts`).
  On expiry the user re-logs-in with a fresh captcha.
- School is always `DAVUT8` — not user-selectable.
- All reads go through `lib/edusols/client.ts` (`EdusolsClient` interface) so a
  future API/export backend can replace the scraper without UI changes.
- Writes (fee payment, marks/attendance entry) stay deep-linked to Edusols
  until a ledger-safe path exists. No Razorpay before that.

## The 2-day spike (Phase 0, needs school permission + test accounts)

1. Get written permission from the school + **1 parent and 1 teacher** test login.
2. Log in via this scaffold, map every post-login route (profile, fees,
   attendance, report card, timetable, notices, calendar).
3. Save **redacted** HTML fixtures under `tests/fixtures/edusols/` (fake names/amounts).
4. Write one named parser per page under `lib/edusols/parsers/`, built on
   `parsers/tables.ts`; add fixture tests.
5. Record session lifetime, captcha failure behaviour, and rate limits.

Until the spike runs, `ScrapeEdusolsClient` reads fail loudly with the Edusols
fallback URL rather than returning empty/wrong data.

## Risks

Captcha escalation/lockout, silent HTML changes breaking parsers (mitigate:
fixture tests + loud failures), IP throttling, no background refresh without a
live session (notices are native to us, so push never depends on Edusols),
vendor ToS / store review (a permission letter de-risks both), DPDP Act duties
for student data.

## Public credential conventions (do not rely on these)

School notices have said parent username = enrollment no., password = DOB as
`DDMMYYYY` (some schools: `password` / `password@1`). Treat as-is; users log in
with whatever credentials they already use on Edusols.
