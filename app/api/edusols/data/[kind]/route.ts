import { cookies } from "next/headers";
import { edusolsClient } from "@/lib/edusols/client";
import { decryptSession } from "@/lib/edusols/session";

const KINDS = ["profile", "fees", "attendance", "reportcard", "timetable"] as const;
type Kind = (typeof KINDS)[number];

/**
 * GET /api/edusols/data/{profile|fees|attendance|reportcard|timetable}
 * Requires a live Edusols session (from POST /api/edusols/login).
 * Reads are served through lib/edusols/client.ts — route mapping for the
 * real post-login pages lands after the spike (docs/edusols-login.md);
 * until then the client error carries the Edusols fallback URL.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  const { kind } = await params;
  if (!(KINDS as readonly string[]).includes(kind)) {
    return Response.json(
      { error: `Unknown kind "${kind}". Expected one of: ${KINDS.join(", ")}` },
      { status: 404 },
    );
  }
  let session = null;
  try {
    session = decryptSession((await cookies()).get("edu_session")?.value ?? "");
  } catch {
    return Response.json(
      { error: "Server session encryption not configured (SESSION_ENCRYPTION_KEY)" },
      { status: 500 },
    );
  }
  if (!session) {
    return Response.json(
      {
        error: "No live Edusols session — log in again (captcha required)",
        fallbackUrl: edusolsClient.webFallbackUrl(),
      },
      { status: 401 },
    );
  }
  try {
    const jar = session.cookieJar;
    const data =
      kind === "profile"
        ? await edusolsClient.getProfile(jar)
        : kind === "fees"
          ? await edusolsClient.getFeeDues(jar)
          : kind === "attendance"
            ? await edusolsClient.getAttendance(jar)
            : kind === "reportcard"
              ? await edusolsClient.getReportCard(jar)
              : await edusolsClient.getTimetable(jar);
    return Response.json({ kind: kind as Kind, mode: edusolsClient.mode, data });
  } catch (err) {
    return Response.json(
      {
        error: String(err instanceof Error ? err.message : err),
        fallbackUrl: edusolsClient.webFallbackUrl(),
      },
      { status: 501 },
    );
  }
}
