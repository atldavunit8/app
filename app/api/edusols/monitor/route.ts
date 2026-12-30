import { timingSafeEqual } from "node:crypto";
import {
  EDUSOLS_BASE,
  REQUIRED_LOGIN_MARKERS,
  extractLoginMarkers,
  fingerprintMarkers,
} from "@/lib/edusols/login";
import { notify } from "@/lib/notify";
import baseline from "@/lib/edusols/monitor-baseline.json";

/**
 * GET /api/edusols/monitor — Edusols HTML-drift watchdog.
 *
 * PROTECTED: requires `Authorization: Bearer <MONITOR_TOKEN>` (env). Point an
 * external cron (any scheduler) at this every 15–60 min. Without the token
 * the route reveals nothing (401) — and with MONITOR_TOKEN unset it is
 * disabled entirely (503), never silently open.
 *
 * False-positive/negative discipline:
 *  - Compares SEMANTIC markers only (form ids, field names, institute codes,
 *    endpoints, hash-function names). Rotating CSRF/key/captcha values are
 *    excluded, so a normal page reload can never look like drift.
 *  - "ok":      fingerprint matches baseline → no alert.
 *  - "drift":   fingerprint differs but every REQUIRED marker still present
 *               → alert "review" (page changed; login may still work).
 *  - "broken":  a required marker is gone (e.g. DAVUT8, postLogin, captcha)
 *               → alert "rebuild needed".
 *  - "unknown": network error / upstream 5xx / empty body → NO alert.
 *               Transient failures can never page anyone.
 * Alerts go through lib/notify.ts (ALERT_WEBHOOK_URL → email/chat relay).
 * Regenerate the baseline after a reviewed change: node scripts/gen-baseline.mjs
 */
function tokenOk(req: Request): boolean {
  const expected = process.env.MONITOR_TOKEN ?? "";
  if (!expected) return false;
  const got = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(got);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  if (!process.env.MONITOR_TOKEN) {
    return Response.json(
      { error: "Monitor disabled: MONITOR_TOKEN not set" },
      { status: 503 },
    );
  }
  if (!tokenOk(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const checkedAt = new Date().toISOString();
  let html: string;
  try {
    const res = await fetch(`${EDUSOLS_BASE}/`, {
      headers: { "User-Agent": "DAVUnit8App monitor/0.1 (drift watchdog)" },
      signal: AbortSignal.timeout(10_000),
      redirect: "manual",
    });
    if (res.status >= 500 || res.status === 0) {
      return Response.json({
        status: "unknown",
        checkedAt,
        detail: `upstream HTTP ${res.status} — no alert sent`,
      });
    }
    html = await res.text();
    if (!html.trim()) {
      return Response.json({
        status: "unknown",
        checkedAt,
        detail: "empty upstream body — no alert sent",
      });
    }
  } catch (err) {
    return Response.json({
      status: "unknown",
      checkedAt,
      detail: `fetch failed (${String(err)}) — no alert sent`,
    });
  }

  const markers = extractLoginMarkers(html);
  const fingerprint = fingerprintMarkers(markers);
  const baselineMarkers = baseline.markers as string[];
  const missingRequired = REQUIRED_LOGIN_MARKERS.filter(
    (m) => !markers.includes(m),
  );
  const added = markers.filter((m) => !baselineMarkers.includes(m));
  const removed = baselineMarkers.filter((m) => !markers.includes(m));

  if (missingRequired.length > 0) {
    const alert = await notify({
      kind: "edusols-broken",
      subject: "Edusols login BROKEN — rebuild needed (required markers missing)",
      body:
        `Missing required markers: ${missingRequired.join(", ")}\n` +
        `Fingerprint ${fingerprint} (baseline ${baseline.fingerprint})\n` +
        `Added: ${added.join(", ") || "—"}\nRemoved: ${removed.join(", ") || "—"}\n` +
        `Checked: ${checkedAt}. Action: inspect dav.edusols.com login page, ` +
        `update lib/edusols parsers, then re-run scripts/gen-baseline.mjs.`,
    });
    return Response.json({
      status: "broken",
      checkedAt,
      fingerprint,
      baselineFingerprint: baseline.fingerprint,
      missingRequired,
      added,
      removed,
      alertSent: alert.delivered,
      alertReason: alert.reason,
    });
  }

  if (fingerprint !== baseline.fingerprint) {
    const alert = await notify({
      kind: "edusols-drift",
      subject: "Edusols login page DRIFTED — review needed",
      body:
        `All required markers still present; fingerprint changed.\n` +
        `Fingerprint ${fingerprint} (baseline ${baseline.fingerprint})\n` +
        `Added: ${added.join(", ") || "—"}\nRemoved: ${removed.join(", ") || "—"}\n` +
        `Checked: ${checkedAt}. Action: verify login still works ` +
        `(scripts/gen-baseline.mjs --dry, then a manual portal login). ` +
        `If the change is benign, regenerate the baseline and commit it.`,
    });
    return Response.json({
      status: "drift",
      checkedAt,
      fingerprint,
      baselineFingerprint: baseline.fingerprint,
      missingRequired,
      added,
      removed,
      alertSent: alert.delivered,
      alertReason: alert.reason,
    });
  }

  return Response.json({
    status: "ok",
    checkedAt,
    fingerprint,
    baselineFingerprint: baseline.fingerprint,
    alertSent: false,
  });
}
