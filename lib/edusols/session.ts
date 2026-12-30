import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encrypted Edusols session-cookie vault.
 *
 * Policy (see docs/edusols-login.md): we store each user's Edusols *session
 * cookies* encrypted (AES-256-GCM) with a short TTL — NEVER their password.
 * On expiry the user re-logs-in (human-solved captcha each time).
 *
 * Key: SESSION_ENCRYPTION_KEY — 32 bytes, base64. Generate:
 *   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
 */

export const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4h max; Edusols may expire sooner

export interface StoredSession {
  cookieJar: string;
  csrfToken?: string;
  key?: string;
  issuedAt: number;
  expiresAt: number;
}

function encryptionKey(): Buffer {
  const raw = process.env.SESSION_ENCRYPTION_KEY ?? "";
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) {
    throw new Error(
      "SESSION_ENCRYPTION_KEY must be 32 bytes base64 (see .env.example)",
    );
  }
  return buf;
}

export function encryptSession(session: StoredSession): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const data = Buffer.concat([
    cipher.update(JSON.stringify(session), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    "v1",
    iv.toString("base64url"),
    tag.toString("base64url"),
    data.toString("base64url"),
  ].join(".");
}

export function decryptSession(payload: string): StoredSession | null {
  try {
    const [version, ivB64, tagB64, dataB64] = payload.split(".");
    if (version !== "v1" || !ivB64 || !tagB64 || !dataB64) return null;
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(ivB64, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64url")),
      decipher.final(),
    ]);
    const session = JSON.parse(plain.toString("utf8")) as StoredSession;
    if (Date.now() > session.expiresAt) return null; // expired → re-login
    return session;
  } catch {
    return null;
  }
}

export function newSession(
  cookieJar: string,
  extra: Partial<StoredSession> = {},
): StoredSession {
  const now = Date.now();
  return {
    cookieJar,
    issuedAt: now,
    expiresAt: now + SESSION_TTL_MS,
    ...extra,
  };
}
