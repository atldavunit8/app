import { EDUSOLS_BASE, extractLoginMarkers } from "./login";
import { extendSession, type StoredSession } from "./session";

/**
 * Background session keeper.
 *
 * Goal: keep the Edusols session live as long as possible without asking the
 * user to re-login. Reality check: only Edusols decides when its server-side
 * session dies, and any fresh login needs a human-solved captcha. So the
 * keeper does exactly what is automatable, and reports the rest honestly:
 *
 *  - "alive":          upstream session accepted a probe → slide our expiry.
 *  - "needs-captcha":  upstream session is gone, but remembered credentials
 *                      exist → UI asks for one captcha, then re-logs-in
 *                      automatically (no password re-typing).
 *  - "expired":        session gone and no remembered credentials → full login.
 *  - "unknown":        network/5xx ambiguity → change nothing, tell nobody
 *                      (avoids false positives/negatives from transient errors).
 */

export type ProbeStatus = "alive" | "needs-captcha" | "expired" | "unknown";

const LOGIN_MARKERS = ["id:cmbInstitute", "field:txtCaptcha", "endpoint:postLogin"];

/**
 * Probe an upstream session jar. A live session lands on a post-login page;
 * a dead one is bounced to the login page (which carries the login markers).
 * Anything ambiguous (network error, 5xx, empty body) is "unknown".
 */
export async function probeSession(
  cookieJar: string,
): Promise<{ status: ProbeStatus; detail: string }> {
  try {
    const res = await fetch(`${EDUSOLS_BASE}/`, {
      headers: {
        Cookie: cookieJar,
        "User-Agent": "DAVUnit8App keeper/0.1 (school portal bridge)",
      },
      redirect: "follow",
    });
    if (res.status >= 500) return { status: "unknown", detail: `upstream ${res.status}` };
    const html = await res.text();
    if (!html) return { status: "unknown", detail: "empty upstream body" };
    const markers = extractLoginMarkers(html);
    const looksLikeLoginPage = LOGIN_MARKERS.every((m) => markers.includes(m));
    if (looksLikeLoginPage) {
      return { status: "expired", detail: "upstream returned the login page" };
    }
    return { status: "alive", detail: "upstream accepted the session" };
  } catch (err) {
    return { status: "unknown", detail: String(err) };
  }
}

export interface RefreshOutcome {
  status: ProbeStatus;
  /** Present when status === "alive": re-issue the cookie with this expiry. */
  extendedSession?: StoredSession;
  detail: string;
}

/**
 * Refresh one stored session. `hasCredentials` = remembered credentials exist,
 * which downgrades "expired" to the gentler "needs-captcha".
 */
export async function refreshStoredSession(
  session: StoredSession,
  hasCredentials: boolean,
): Promise<RefreshOutcome> {
  const probe = await probeSession(session.cookieJar);
  if (probe.status === "alive") {
    return { status: "alive", extendedSession: extendSession(session), detail: probe.detail };
  }
  if (probe.status === "expired") {
    return {
      status: hasCredentials ? "needs-captcha" : "expired",
      detail: probe.detail,
    };
  }
  return { status: "unknown", detail: probe.detail };
}
