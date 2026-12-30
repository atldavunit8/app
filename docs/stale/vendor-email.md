# Phase 0 — email to the Edusols vendor

Send from the school office to **contact@edusols.com** (school-approved
integration is the agreed data-access route). Goal: Tier-1 API or Tier-2
exports, so the Tier-3 scrape in `docs/edusols-login.md` is never needed.

---

Subject: Integration request — DAV Public School Unit-VIII (DAVUT8): API / data export / SSO for parent app

Dear Edusols team,

DAV Public School, Unit-VIII, Bhubaneswar is building an official parent/
student/teacher app (web + Android/iOS) to replace WhatsApp notice circulation
and give parents a modern read view of Edusols data. Edusols would remain our
system of record.

We request, for institute **DAVUT8**:

1. **API access** — any REST/API endpoints or developer documentation for
   read access to profile, fee dues/receipts, attendance, marks/report cards,
   and timetable? Credentials/keys and rate limits if available.
2. **Data exports** — scheduled CSV/Excel exports (students, guardians,
   fee dues, attendance, marks, timetable) and a supported import path, if API
   access is not available.
3. **SSO / deep links** — supported login URLs per module so ourapp can hand
   off losslessly for payments and data entry.
4. **Test account** — one parent and one staff demo login for DAVUT8 so we can
   validate integration against a safe dataset.
5. **Permission confirmation** — if we must integrate via the existing web
   login for a read-only parent view, please confirm this is acceptable, and
   advise any supported alternative.

We will not store user passwords; sessions are encrypted and short-lived, and
all payments/entry remain inside Edusols unless you provide a safer path.

School contact: unit8dav@gmail.com · 0674-2391328

Thank you.

---

Reply handling: API → implement `EdusolsClient` Tier-1 in `lib/edusols/client.ts`.
Exports → scheduled sync into Prisma tables + deep links. Refusal/silence →
proceed with Tier-3 scrape only under written school permission (Spike, Phase 0).
