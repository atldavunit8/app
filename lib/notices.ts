/**
 * Notices — the WhatsApp replacement. Native to this app (never scraped).
 * Targeting, scheduling, push delivery, read receipts and urgent acks.
 * DB-backed implementation lands with Phase 1 (prisma/schema.prisma: Notice,
 * NoticeRead); this module holds the shared types + targeting rules.
 * Notices are NEVER deleted. `expiresAt` is a display flag only: expired
 * notices leave the live list but stay in the archive forever.
 */

export type NoticeAudience =
  | "SCHOOL"
  | "CLASS"
  | "SECTION"
  | "HOUSE"
  | "STAFF"
  | "PARENTS_OF_CLASS";

export interface NoticeTarget {
  audience: NoticeAudience;
  className?: string;
  section?: string;
  house?: string;
}

export interface NoticeDraft {
  title: string;
  body: string;
  attachmentUrl?: string;
  priority: "normal" | "urgent";
  target: NoticeTarget;
  expiresAt?: Date;
  scheduledAt?: Date;
}

export function validateNoticeTarget(target: NoticeTarget): string | null {
  const scoped: NoticeAudience[] = ["CLASS", "SECTION", "PARENTS_OF_CLASS"];
  if (scoped.includes(target.audience) && !target.className) {
    return `${target.audience} notices require className`;
  }
  if (target.audience === "SECTION" && !target.section) {
    return "SECTION notices require section";
  }
  if (target.audience === "HOUSE" && !target.house) {
    return "HOUSE notices require house";
  }
  return null;
}

/**
 * Who receives a notice. Implemented against the roster (synced from
 * Edusols exports) in Phase 1 — kept pure so it can be unit-tested:
 * a recipient matches if audience is SCHOOL/STAFF, or class/section/house match.
 */
export interface NoticeRecipient {
  userId: string;
  role: string;
  className?: string;
  section?: string;
  house?: string;
}

export function matchesTarget(r: NoticeRecipient, t: NoticeTarget): boolean {
  switch (t.audience) {
    case "SCHOOL":
      return true;
    case "STAFF":
      return r.role === "TEACHER" || r.role === "OFFICE" || r.role === "ADMIN";
    case "CLASS":
    case "PARENTS_OF_CLASS":
      return r.className === t.className;
    case "SECTION":
      return r.className === t.className && r.section === t.section;
    case "HOUSE":
      return r.house === t.house;
  }
}
