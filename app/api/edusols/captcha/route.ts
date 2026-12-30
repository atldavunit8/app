import { cookies } from "next/headers";
import { fetchCaptcha, fetchLoginPage } from "@/lib/edusols/captcha";
import { encryptSession, newSession } from "@/lib/edusols/session";

/**
 * GET /api/edusols/captcha
 * Fetches the Edusols login page + captcha image in one upstream session,
 * returns the image to the user, and stashes {jar, csrf, key} in an
 * encrypted httpOnly cookie for the follow-up POST /api/edusols/login.
 */
export async function GET() {
  try {
    const { cookieJar, info } = await fetchLoginPage();
    const challenge = await fetchCaptcha(cookieJar, info);
    const jar = newSession(challenge.cookieJar, {
      csrfToken: challenge.csrfToken,
      key: challenge.key,
      expiresAt: Date.now() + 10 * 60 * 1000, // captcha session: 10 min
    });
    (await cookies()).set("edu_login", encryptSession(jar), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 10 * 60,
      secure: process.env.NODE_ENV === "production",
    });
    return new Response(Buffer.from(challenge.image), {
      headers: {
        "Content-Type": challenge.contentType,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return Response.json(
      { error: "Could not reach Edusols login", detail: String(err) },
      { status: 502 },
    );
  }
}
