import { cookies } from "next/headers";
import { refreshStoredSession } from "@/lib/edusols/keeper";
import {
  SESSION_TTL_MS,
  decryptCredentials,
  decryptSession,
  encryptSession,
} from "@/lib/edusols/session";

/**
 * POST /api/edusols/refresh — background session keeper.
 *
 * Call periodically (portal mount, app foreground). Outcomes:
 *  - alive:         upstream session probed OK; cookie expiry slid forward.
 *  - needs-captcha: upstream session died but credentials are remembered →
 *                   client fetches a fresh captcha and POSTs
 *                   /api/edusols/login {captcha, useStoredCredentials:true}.
 *  - expired:       session died, nothing remembered → full login.
 *  - unknown:       transient upstream problem → nothing changed, retry later.
 */
export async function POST() {
  const jar = await cookies();
  const hasCredentials = Boolean(
    decryptCredentials(jar.get("edu_credentials")?.value ?? ""),
  );

  let session = null;
  try {
    session = decryptSession(jar.get("edu_session")?.value ?? "");
  } catch {
    return Response.json(
      { error: "Server session encryption not configured (SESSION_ENCRYPTION_KEY)" },
      { status: 500 },
    );
  }
  if (!session) {
    return Response.json(
      { status: hasCredentials ? "needs-captcha" : "expired", hasCredentials },
      { status: 200 },
    );
  }

  const outcome = await refreshStoredSession(session, hasCredentials);
  if (outcome.status === "alive" && outcome.extendedSession) {
    jar.set("edu_session", encryptSession(outcome.extendedSession), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
      secure: process.env.NODE_ENV === "production",
    });
  }
  return Response.json({
    status: outcome.status,
    detail: outcome.detail,
    hasCredentials,
    expiresAt: outcome.extendedSession?.expiresAt ?? session.expiresAt,
  });
}
