import { z } from "zod";

const Body = z.object({
  platform: z.enum(["android", "ios", "web"]),
  token: z.string().min(16).max(4096),
});

/**
 * POST /api/push {platform, token} — register a device push token
 * (from Capacitor PushNotifications on Android/iOS).
 * Phase 1: require app auth and persist to Device (prisma/schema.prisma).
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid push registration" }, { status: 400 });
  }
  return Response.json(
    { registered: true, ...parsed.data, tokenPreview: parsed.data.token.slice(0, 8) + "…" },
    { status: 201 },
  );
}
