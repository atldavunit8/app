import { cookies } from "next/headers";

/**
 * POST /api/edusols/logout — clears the Edusols session AND any remembered
 * credentials from this device/browser. Effective immediately.
 */
export async function POST() {
  const jar = await cookies();
  jar.delete("edu_session");
  jar.delete("edu_credentials");
  jar.delete("edu_login");
  return Response.json({ ok: true });
}
