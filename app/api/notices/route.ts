import { z } from "zod";
import { validateNoticeTarget, type NoticeDraft } from "@/lib/notices";

/**
 * Scaffold store: in-memory only (lost on restart). Phase 1 replaces this
 * with Prisma (Notice/NoticeRead in prisma/schema.prisma) + targeted push.
 */
type StoredNotice = NoticeDraft & { id: string; createdAt: string };
const store: StoredNotice[] = [];

const Body = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(10000),
  attachmentUrl: z.string().url().optional(),
  priority: z.enum(["normal", "urgent"]).default("normal"),
  target: z.object({
    audience: z.enum(["SCHOOL", "CLASS", "SECTION", "HOUSE", "STAFF", "PARENTS_OF_CLASS"]),
    className: z.string().max(16).optional(),
    section: z.string().max(16).optional(),
    house: z.string().max(32).optional(),
  }),
  expiresAt: z.string().datetime().optional(),
  scheduledAt: z.string().datetime().optional(),
});

export function GET() {
  return Response.json({ notices: store });
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid notice payload" }, { status: 400 });
  }
  const targetError = validateNoticeTarget(parsed.data.target);
  if (targetError) {
    return Response.json({ error: targetError }, { status: 400 });
  }
  const notice: StoredNotice = {
    ...parsed.data,
    expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : undefined,
    scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : undefined,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  store.unshift(notice);
  return Response.json(
    { notice, persisted: false, note: "Scaffold in-memory store — Phase 1 uses Prisma + push" },
    { status: 201 },
  );
}
