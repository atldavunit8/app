# Detailed Project Report (DPR) — DAV Public School, Unit-VIII Super App

| Item | Detail |
|---|---|
| Project | Official school app for **DAV Public School, Unit-VIII, Bhubaneswar** — native notices + push (replacing WhatsApp), modern read-only portal over Edusols data, and rebuilt public website/CMS |
| Production domain | `app.atldavunit8.org` (controlled domain: `atldavunit8.org`; `davunit8.org` is **not** controlled by this project — reference only) |
| Institute code (Edusols) | `DAVUT8` (fixed, Unit-VIII only in v1) |
| Prepared for | Principal / Management Committee, DAV Public School, Unit-VIII — **for sanction of budget and timeline** |
| Prepared by | `[Name / team — to be filled before submission]` |
| Date | 30 December 2026 |
| Version | 1.1 — for approval (Cloudflare hosting, unified login, Resend+Brevo email folded in) |
| Companion document | `docs/PROJECT-REPORT.md` (technical background, decisions D1–D8, security/DPDP, current-state inventory) |

---

## 1. Decision sought

Approval is sought for:

1. **A Year-1 cash sanction of ₹1,70,000** (Section 8), released in quarterly tranches against phase gates;
2. **Hosting and store enrolments in the school's name** (domain `atldavunit8.org`, Google Play, Apple Developer) so the school retains full ownership of all accounts and data;
3. **Phase 0 access** — one teacher Edusols test login and a sample roster export from the office (parents have no separate Edusols login — they use the student's; one student test login is already in hand; school permission for the Tier-3 bridge has been obtained);
4. **The timeline in Section 7** — build January–June 2027, parallel run April–June 2027, formal launch July 2027.

> **Assumption stated once:** this DPR is costed on the existing internal team building the app (the scaffold in this repository is already complete), with cash required only for infrastructure, store fees, services and a part-time maintenance stipend. Section 8.4 costs the fully-outsourced alternative (₹10.42 lakh) in case that capacity is unavailable. All figures are planning estimates at 2026-27 prices; vendor quotes are to be confirmed before each tranche is drawn.

### Finance summary

| | Year 1 (2027) | From Year 2 (per year) |
|---|---|---|
| **Recommended (internal team): cash sanction sought** | **₹1,70,000** (incl. 10% contingency) | ≈ ₹1,49,900–1,64,900 (incl. maintenance stipend; ≈ ₹29,900–32,900 if maintenance is in-kind) |
| Fully outsourced development (for comparison) | ₹9,10,000 (one-time development ₹7,35,000 + the same running costs) | Same recurring as above |

## 2. Problem

The school runs on three fragmented channels, none of which serves parents well on a phone (detail: `PROJECT-REPORT.md` §2):

- **`dav.edusols.com` (Edusols ERP)** — system of record for students, fees, attendance, marks, but a desktop-era PHP portal with a captcha and **no public API or mobile app**.
- **`davunit8.org`** — a static public website of HTML/PDFs and Google-Drive links; every update needs a webmaster. (Not controlled by this project.)
- **WhatsApp groups** — the de-facto notice medium today: no targeting audit trail, no expiry, no acknowledgement tracking for urgent circulars, messages buried within hours, no archive, and school communication mixed with personal chats.

## 3. Objectives and scope

### 3.1 Objectives

1. Replace WhatsApp for official notices — push + in-app archive + read receipts/urgent acknowledgements.
2. Give parents/students/teachers one mobile-friendly, read-only view of their Edusols data (profile, fee dues, attendance, report card, timetable).
3. Replicate the public website inside the app via a CMS (notices, admissions, calendar, holidays, TCs, disclosures, gallery), served from the controlled domain.
4. Ship to **both** Google Play and the App Store from one codebase (hosted Next.js + Capacitor wrapper; FCM/APNs push).
5. Keep Edusols authoritative — no duplicate fee ledger, no double entry.

### 3.2 In scope (v1)

Notices with targeting (school/class/section/house/staff/parents-of-class), scheduling, attachments (notices are never deleted — expiry only hides them from the live list), read receipts and urgent acks; unified app login (username = enrollment/teacher ID, auto-generated initial password with forced change, email reset — no OTP) with roles (Principal/Admin, Office, Accountant, Teacher, Student, Parent — multi-child); Edusols bridge behind one interface (`EdusolsClient`, tiers in `PROJECT-REPORT.md` §6); CMS editor + migrated public pages; portal reads; store release; parallel run and staff training.

### 3.3 Out of scope (v1)

Replacing Edusols; collecting fee payments in-app (fees stay inside Edusols, opened in an in-app WebView with browser fallback; no Razorpay in v1); automated captcha solving; parent-to-parent chat; multi-school rollout (schema is multi-school-ready, launch is Unit-VIII only); payroll/inventory/hostel modules unless the Phase-0 audit shows real Edusols use.

## 4. Current status (what is already done — no cost)

The scaffold in this repository is complete and verified (`PROJECT-REPORT.md` §11): Next.js 16 + TypeScript + Tailwind app, Prisma/PostgreSQL schema (users/students/notices/CMS/devices/sessions), Edusols login mechanics with human-solved captcha, AES-256-GCM encrypted sessions and opt-in credential vault, session keeper, HTML-drift monitor, bridge interface, generic table parser, Docker (local dev) + Capacitor config; production hosting decided: Cloudflare. School permission for the bridge is obtained and one student test login is in hand; the vendor-email route is not possible (no public API exists).

**Not yet done (the work this DPR funds):** the 2-day post-login spike and named parsers; unified app auth (username/password, forced change, email reset) and Prisma persistence at runtime; roster sync from exports; notices delivery with FCM/APNs sending; B2 wiring; CMS editor and content migration; Capacitor store builds and listings; training and parallel run.

## 5. Proposed solution (summary)

One Next.js application on Cloudflare Workers (Cloudflare D1 database, Backblaze B2 storage, Resend + Brevo email, FCM/APNs push) serves three faces — public site/CMS at `app.atldavunit8.org`, the parent/student/teacher portal, and the admin console — and talks to Edusols through the single `EdusolsClient` interface. Integration is per data domain: school-approved exports preferred (Tier 2), live web-session scrape as fallback under the obtained permission (Tier 3; human captcha only, read-only, "Open in Edusols" fallback on every screen), official API only if the vendor engages via the school office (Tier 1). Full architecture, security and DPDP controls: `PROJECT-REPORT.md` §7–§8.

## 6. Governance and resources

| Role | Responsibility | Cost treatment |
|---|---|---|
| Principal (sponsor) | Approves sanction, phase gates and go-live | In-kind |
| Office (data owner) | Roster/staff exports, fee-view verification, content (disclosures, holiday list, TCs) | In-kind (~20 hrs across the project) |
| Teachers (UAT panel) | Test portal reads, notice targeting checks | In-kind |
| Build team (internal) | All development in Phases 0–3 | In-kind during build; part-time maintenance stipend after launch (§8) |
| Finance/accounts | Tranche release against gate certificates (§9) | In-kind |

Total build effort is estimated at **~50 person-weeks** (Phase 0: 4, Phase 1: 16, Phase 2: 18, Phase 3: 8, parallel run/training: 4) — this is the effort valued at ₹7,35,000 in the outsourced alternative (§8.4).

## 7. Timeline

**Indicative calendar assuming sanction in early January 2027.** If sanction slips, every date shifts by the same amount; durations and gates do not change. Two school-calendar constraints are built in: CBSE Class X/XII examinations (Feb–Mar) limit office/teacher availability for UAT and training, and the April new-session roster rollover is the natural freeze point for the parallel run.

### 7.1 Phase plan

| Phase | Indicative dates | Duration | Key deliverables | Gate to next phase |
|---|---|---|---|---|
| **0 — Spike & setup** | 12–23 Jan 2027 | 2 wks | Parent + teacher test logins received; post-login Edusols routes mapped; redacted HTML fixtures; tier recorded per data domain; hosting procured; Apple/Google enrolments filed (long lead time — started in parallel) | **G0:** spike report — parsers scoped, or fallback to exports-only recorded |
| **1 — Core build** | 26 Jan – 19 Mar 2027 | 8 wks | Unified app auth (username/password, forced change, email reset) + roles; Prisma persistence; roster import from exports; notice composer with targeting/scheduling/attachments; FCM push (Android); B2 wiring; admin console | **G1:** staff demo — a targeted notice reaches test devices with a read receipt |
| **2 — Content & portals** | 9 Mar – 8 May 2027 | 9 wks | CMS editor; public pages migrated (incl. TC archive off Drive links, gallery); portal reads via bridge parsers (profile/fees/attendance/report card/timetable); keeper/monitor hardening; teacher UAT | **G2:** UAT sign-off by office + teacher panel |
| **3 — Stores & cutover prep** | 11 May – 26 Jun 2027 | 7 wks | Capacitor `android/`+`ios/`; store listings, screenshots, privacy labels; internal testing tracks; fixes; office/teacher training | **G3:** store-ready build accepted (review submitted) |
| **Parallel run** | 1 Apr – 30 Jun 2027 | 1 term-segment | Notices sent on **both** WhatsApp and app; install drive at PTMs/admissions; delivery/ack dashboard reviewed weekly | **G4 (go/no-go, 29 Jun):** notice delivery and read-receipt rates meet §10 targets |
| **Formal launch** | 4 Jul 2027 | — | App announced as the official channel; WhatsApp groups retired to emergency-only | — |
| **Hypercare & handover** | Jul – Dec 2027 | 6 mo | Part-time maintenance, drift-monitor response, monthly usage/finance report to management | Year-2 recurring sanction review (§8.3) |

### 7.2 Timeline chart

```mermaid
gantt
    title DAV Unit-VIII Super App — 2027 (indicative, sanction early Jan)
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    section Build
    Phase 0 Spike & setup           :p0, 2027-01-12, 12d
    Phase 1 Core build              :p1, 2027-01-26, 53d
    Phase 2 Content & portals       :p2, 2027-03-09, 61d
    Phase 3 Stores & cutover prep   :p3, 2027-05-11, 47d
    section Adoption
    Parallel run (dual-send)        :a1, 2027-04-01, 91d
    Formal launch                   :milestone, 2027-07-04, 0d
    Hypercare & maintenance         :a2, 2027-07-05, 180d
```

### 7.3 Critical dependencies

| Dependency | Needed by | Owner | If late |
|---|---|---|---|
| Teacher test login (student login in hand; parents use the student Edusols login) | Phase 0, week 1 | School office | Spike slips day-for-day; parsers cannot be scoped |
| Roster export sample, then freeze at session rollover | Phase 1 / late Mar | Office | Notices targeting tested on sample data only |
| Apple Developer + Google Play enrolment approval | Filed in Phase 0; blocks Phase 3 submission | School (accounts in school's name) | Store dates slip; web launch unaffected |
| Final branding (app name/icon, `appId org.atldavunit8.app`) | Phase 3 | Principal | Store listing cannot be submitted |
| Hosting on Cloudflare — accounts in school's name (decision taken) | Phase 0 | Sponsor + build team | Staging spills to local/Docker only |

## 8. Finance requirement

### 8.1 Basis of estimates

- Currency INR; prices at 2026-27 levels, GST/vendor variance absorbed by contingency.
- **Nil-cost items:** Edusols licence (already held by the school); FCM/APNs push delivery (free tiers); TLS certificates (Cloudflare-managed); hardware (existing staff/student devices and laptops are used for testing); the scaffold and Phase-0 research already completed.
- **Excluded:** in-app fee collection (gateway charges would apply only under a future ledger-safe path — currently out of scope, §3.3); multi-school rollout (future per-school cost ≈ the recurring line in §8.3 minus shared hosting).
- Email is Resend + Brevo (free tiers cover pilot-scale reset/alert volumes; paid headroom budgeted in §8.2). There is no OTP/SMS cost — app login is username/password per D8 (`PROJECT-REPORT.md`). Push registration needs no per-message budget (FCM free).

### 8.2 Year-1 cash requirement (recommended, internal team)

**A. Infrastructure and services (12 months)**

| # | Item | Basis | ₹ |
|---|---|---|---:|
| 1 | Production hosting — Cloudflare Workers Paid (cap US$5/mo) + Cloudflare D1, daily backups | ~₹450/mo × 12 | 5,400 |
| 2 | Staging (Cloudflare free tier / preview deployments) | US$0 | 0 |
| 3 | Domain `atldavunit8.org` renewal reserve | 1 yr | 3,500 |
| 4 | Apple Developer Program | US$99/yr | 9,000 |
| 5 | Google Play Console | US$25 one-time | 2,200 |
| 6 | Backblaze B2 storage (S3-compatible; first 10 GB free) — notices, CMS, gallery, TC archive | ~₹250/mo × 12 | 3,000 |
| 7 | Email platform — Resend + Brevo (password resets, transactional mail, monitor alerts) | provision | 5,000 |
| 8 | Uptime, drift-monitor and backup verification | tools/hosting extras | 4,000 |
| | **Subtotal A** | | **32,100** |

**B. Project execution (one-time)**

| # | Item | Basis | ₹ |
|---|---|---|---:|
| 10 | Design/branding and store assets (icons, screenshots) — paid only if not done in-kind | lump sum | 15,000 |
| 11 | Adoption & training (PTM helpdesk, QR posters/handouts, training sessions) | lump sum | 20,000 |
| 12 | Documentation and DPDP/legal review provision | lump sum | 15,000 |
| 13 | Part-time maintenance & support stipend, Jul–Dec 2027 (hypercare) | ₹10,000/mo × 6 | 60,000 |
| 14 | Testing miscellany (SIM/data for devices, printing) | lump sum | 10,000 |
| | **Subtotal B** | | **1,20,000** |

| | ₹ |
|---|---:|
| Subtotal A + B | 1,52,100 |
| Contingency @ 10% (price variance; Edusols HTML-drift rebuild; store re-submission) | 15,210 |
| **Year-1 sanction sought (rounded)** | **1,70,000** |

### 8.3 Recurring requirement (Year 2 onwards)

| Item | ₹ / year |
|---|---:|
| Production hosting — Cloudflare (cap) + backups | 5,400 |
| Staging (free tier) | 0 |
| Domain renewal | 3,500 |
| Apple Developer (annual) | 9,000 |
| Backblaze B2 storage | 3,000 |
| Email — Resend + Brevo | 5,000 |
| Monitoring extras | 4,000 |
| Maintenance stipend (₹10,000/mo) | 1,20,000 |
| **Recurring total** | **1,49,900** (+10% contingency ≈ ₹1,64,900) |

If maintenance reverts to fully in-kind staff time, cash recurring falls to **≈ ₹29,900/year** (≈ ₹32,900 with contingency). Indicative 3-year cash total: **≈ ₹5.0 lakh** with stipend, **≈ ₹2.36 lakh** without. Year-2 spend is sanctioned only after the §10 review of Year-1 adoption metrics.

### 8.4 Outsourced alternative (if internal capacity is unavailable)

One-time external development for the same ~50 person-weeks (§6): lead full-stack developer (Next.js) 5 mo × ₹1,00,000 = ₹5,00,000; UI/content 2 mo × ₹60,000 = ₹1,20,000; QA 1.5 mo × ₹50,000 = ₹75,000; DevOps/store release 0.5 mo × ₹80,000 = ₹40,000 — **₹7,35,000**, plus Subtotal A and Subtotal B minus the ₹60,000 stipend line (beyond-launch support is covered inside the external fees), plus 10% contingency = **₹9,10,000 Year-1 total**. Payment would be milestone-linked: 20% at G0, 30% at G1, 30% at G2, 20% on store acceptance (G3). Any outsourcing contract must assign/code-escrow and all accounts to the school.

### 8.5 Cash-flow by quarter (recommended sanction)

| Quarter (2027) | Spends concentrated | ₹ |
|---|---|---:|
| Q1 (Jan–Mar) | Cloudflare/domain/store enrolments, email setup, Phase 0–1 | 55,000 |
| Q2 (Apr–Jun) | Hosting/email, content migration, adoption drive, store submission | 45,000 |
| Q3 (Jul–Sep) | Launch, hypercare stipend, training materials | 35,000 |
| Q4 (Oct–Dec) | Hypercare stipend, renewals, contingency draw | 35,000 |
| **Total** | | **1,70,000** |

### 8.6 Financial controls

All accounts (domain registrar, cloud, Google Play, Apple) opened **in the school's name** with school-held credentials; quarterly statement of hosting/email/storage consumption against budget; contingency drawn only against a recorded reason (drift rebuild, store rejection, price change); monthly one-page finance+adoption report during the parallel run and hypercare.

## 9. Approvals and release of funds

| Tranche | When | Release condition |
|---|---|---|
| 1 — ₹55,000 | On sanction (Jan) | This DPR approved; G0 spike plan accepted |
| 2 — ₹45,000 | Start Q2 (Apr) | G1 staff demo passed |
| 3 — ₹35,000 | Jul | G3 store-ready build accepted |
| 4 — ₹35,000 | Oct | G4 go-live decision recorded; usage report tabled |

## 10. Outcomes, benefits and review metrics

Benefits are operational (no cash saving is claimed — WhatsApp is free today): every notice targeted, delivered, receipted and archived; urgent circulars acknowledged per parent; one mobile view of Edusols data with an "Open in Edusols" fallback; public information maintained by office staff through the CMS instead of PDF/Drive sprawl. Review at G4 and again after hypercare against:

- % of targeted parents with a usable login (target ≥70% by end of parallel run);
- urgent-notice acknowledgement rate (target ≥90% within 24h);
- notice delivery failure rate (<2%); Edusols-drift incidents responded to within 2 working days;
- monthly active portal users; support tickets per 100 users;
- actual spend vs. §8.5 quarterly plan (variance explained in the monthly report).

## 11. Risks and financial exposure

| Risk | Mitigation | Budget cover |
|---|---|---|
| Edusols HTML changes break parsers | Drift monitor + fixture tests; exports (Tier 2) remain available per domain | Contingency (rebuild effort) |
| Captcha escalation / account lockout | Human-only captcha, session keeper minimises logins | Nil — design control |
| Store rejection ("webview"/credential collection) | School permission on file; native push/portal features; reviewer demo account | Contingency (re-submission) |
| Cloudflare adapter effort / hosting price variance | OpenNext adapter checked in Phase 0 spike; quarterly consumption reports | Contingency 10% |
| Key-person dependency (internal team) | Code and accounts school-owned; hypercare stipend retains support; §8.4 is the fallback | Stipend line |

## 12. Open items for the sanctioning authority

1. ✅ Hosting decided: Cloudflare — confirm all accounts in the school's name (§7.3).
2. `appId org.atldavunit8.app` confirmed; app name/icon/branding still pending (§7.3).
3. Provide the teacher test login and roster export sample (§7.3) — needed in Phase 0 week 1. (No parent Edusols login exists; parents use the student login.)
4. Confirm Resend + Brevo accounts in the school's name (§8.1), that the roster supplies emails for password reset, and the hypercare stipend arrangement (§8.2-B13).
5. Funding head/source for the ₹1,70,000 sanction: `[to be filled by school office]`.

---

## Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared by | | | |
| Principal | | | |
| Management Committee / Sanctioning authority | | | |
| Accounts (for tranche release) | | | |

### Appendix — service-to-budget traceability

Every paid line above maps to a hook already present in `.env.example`: hosting/database (`DATABASE_URL` is local-dev only — production uses the Cloudflare D1 binding), email (`RESEND_API_KEY`/`BREVO_API_KEY`/`MAIL_FROM` per §8.1), push (`FCM_*`/`APNS_*` — delivery free, covered by store fees), storage (Backblaze B2 via `S3_*`), monitoring (`MONITOR_TOKEN`, alerts via email to `ALERT_EMAIL_TO`). `RAZORPAY_*` is intentionally **unfunded and excluded** — fees stay inside Edusols (§3.3).
