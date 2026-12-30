import { cookies } from "next/headers";
import { z } from "zod";
import { INSTITUTE_UNIT8, postLogin } from "@/lib/edusols/login";
import { decryptSession, encryptSession, newSession } from "@/lib/edusols/session";

const Body = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(128),
  captcha: z.string().min(1).max(16),
  userType: z.enum(["academics_admin", "student", "management"]).default("student"),
  dob: z.string().max(16).optional(),
});

/**
 * POST /api/edusols/login {username, password, captcha, userType?, dob?}
 *
 * School is ALWAYS Unit-VIII (DAVUT8) — not user-selectable.
 * The password is used in memory only to compute Edusols' client-side
 * hashes and is never logged or stored. On success we keep only the
 * encrypted Edusols session cookie (httpOnly, short TTL).
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid login payload" }, { status: 400 });
  }
  const { username, password, captcha, userType, dob } = parsed.data;

  const pending = decryptSession((await cookies()).get("edu_login")?.value ?? "");
  if (!pending?.csrfToken || !pending?.key) {
    return Response.json(
      { error: "Captcha session expired — load a fresh captcha and retry" },
      { status: 401 },
    );
  }

  try {
    const result = await postLogin({
      cookieJar: pending.cookieJar,
      csrfToken: pending.csrfToken,
      key: pending.key,
      username,
      password,
      captcha,
      userType,
      institute: INSTITUTE_UNIT8,
      dob,
    });
    if (result.dbStatus !== "SUCCESS") {
      return Response.json(
        { error: result.dbMessage ?? "Edusols rejected the login", dbStatus: result.dbStatus },
        { status: 401 },
      );
    }
    (await cookies()).set(
      "edu_session",
      encryptSession(newSession(result.cookieJar)),
      {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 4 * 60 * 60,
        secure: process.env.NODE_ENV === "production",
      },
    );
    (await cookies()).delete("edu_login");
    return Response.json({ ok: true, redirectUrl: result.redirectUrl ?? null });
  } catch (err) {
    return Response.json(
      { error: "Edusols login failed", detail: String(err) },
      { status: 502 },
    );
  }
}
