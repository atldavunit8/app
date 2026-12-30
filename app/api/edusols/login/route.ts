import { cookies } from "next/headers";
import { z } from "zod";
import { INSTITUTE_UNIT8, postLogin } from "@/lib/edusols/login";
import {
  CREDENTIAL_TTL_MS,
  SESSION_TTL_MS,
  decryptCredentials,
  decryptSession,
  encryptCredentials,
  encryptSession,
  newCredentials,
  newSession,
} from "@/lib/edusols/session";

const Body = z.object({
  username: z.string().min(1).max(64).optional(),
  password: z.string().min(1).max(128).optional(),
  captcha: z.string().min(1).max(16),
  userType: z.enum(["academics_admin", "student", "management"]).default("student"),
  dob: z.string().max(16).optional(),
  /** Opt-in: remember credentials (encrypted vault) for one-captcha re-login. */
  remember: z.boolean().default(false),
  /** Re-login using remembered credentials; only captcha is asked of the user. */
  useStoredCredentials: z.boolean().default(false),
});

/**
 * POST /api/edusols/login
 *
 * School is ALWAYS Unit-VIII (DAVUT8) — not user-selectable.
 * Modes:
 *  - Normal: {username, password, captcha, remember?} — password used in
 *    memory to compute Edusols hashes; persisted ONLY if remember=true, as
 *    an AES-256-GCM encrypted httpOnly cookie (UI shows the risk warning).
 *  - Stored: {captcha, useStoredCredentials:true} — keeper-driven re-login
 *    after the upstream session died; credentials come from the vault.
 * On success the Edusols session cookie gets a sliding 24h expiry (keeper
 * extends it while upstream lives; see lib/edusols/keeper.ts).
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid login payload" }, { status: 400 });
  }
  const { captcha, remember, useStoredCredentials, dob } = parsed.data;
  let { username, password, userType } = parsed.data;

  if (useStoredCredentials) {
    const stored = decryptCredentials(
      (await cookies()).get("edu_credentials")?.value ?? "",
    );
    if (!stored) {
      return Response.json(
        { error: "No remembered credentials (or they expired) — log in with username + password" },
        { status: 401 },
      );
    }
    username = stored.username;
    password = stored.password;
    userType = stored.userType as typeof userType;
  }
  if (!username || !password) {
    return Response.json(
      { error: "username + password required (or useStoredCredentials with a fresh captcha)" },
      { status: 400 },
    );
  }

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
    const jarCookies = await cookies();
    jarCookies.set("edu_session", encryptSession(newSession(result.cookieJar)), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
      secure: process.env.NODE_ENV === "production",
    });
    if (remember && !useStoredCredentials) {
      jarCookies.set(
        "edu_credentials",
        encryptCredentials(
          newCredentials({
            username,
            password,
            userType,
            institute: INSTITUTE_UNIT8,
          }),
        ),
        {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: Math.floor(CREDENTIAL_TTL_MS / 1000),
          secure: process.env.NODE_ENV === "production",
        },
      );
    }
    jarCookies.delete("edu_login");
    return Response.json({
      ok: true,
      redirectUrl: result.redirectUrl ?? null,
      remembered: remember || useStoredCredentials,
    });
  } catch (err) {
    return Response.json(
      { error: "Edusols login failed", detail: String(err) },
      { status: 502 },
    );
  }
}
