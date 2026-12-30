import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encrypted Edusols vault: session cookies + OPTIONAL remembered credentials.
 *
 * Security policy (see docs/edusols-login.md) — UPDATED with school approval:
 *  - The app may OFFER to remember Edusols credentials (opt-in checkbox with
 *    an explicit risk warning: anyone with this unlocked device/browser
 *    profile could access the Edusols account until logout/clear).
 *  - Stored credentials and session jars are AES-256-GCM encrypted blobs
 *    (SESSION_ENCRYPTION_KEY, 32-byte base64), httpOnly cookies on web/app.
 *    Never plaintext, never logged. Phase 1 moves the credential blob to
 *    the EdusolsCredential DB row keyed by the user's app account
 *    (username = enrollment/teacher ID; see prisma/schema.prisma).
 *  - Sessions use a sliding window: the keeper (lib/edusols/keeper.ts)
 *    probes Edusols and extends expiry while the upstream session lives,
 *    capped at SESSION_MAX_MS from first issue. Edusols may still expire
 *    sooner server-side — the probe detects that and falls back to a
 *    one-captcha re-login using the remembered credentials.
 *
 * Key: generate with
 *   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
 */

export const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24h sliding window
export const SESSION_MAX_MS = 1000 * 60 * 60 * 24 * 30; // 30d hard cap from issue
export const CREDENTIAL_TTL_MS = 1000 * 60 * 60 * 24 * 30; // remembered creds: 30d

export interface StoredSession {
  cookieJar: string;
  csrfToken?: string;
  key?: string;
  issuedAt: number;
  expiresAt: number;
}

export interface StoredCredentials {
  username: string;
  password: string;
  userType: string;
  institute: string;
  savedAt: number;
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

function encryptPayload(value: unknown): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const data = Buffer.concat([
    cipher.update(JSON.stringify(value), "utf8"),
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

function decryptPayload<T>(payload: string): T | null {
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
    return JSON.parse(plain.toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function encryptSession(session: StoredSession): string {
  return encryptPayload(session);
}

export function decryptSession(payload: string): StoredSession | null {
  const session = decryptPayload<StoredSession>(payload);
  if (!session) return null;
  if (Date.now() > session.expiresAt) return null; // expired → keeper/re-login
  return session;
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

/** Slide expiry forward (keeper), never beyond the hard cap from issue. */
export function extendSession(session: StoredSession): StoredSession {
  const cap = session.issuedAt + SESSION_MAX_MS;
  return {
    ...session,
    expiresAt: Math.min(Date.now() + SESSION_TTL_MS, cap),
  };
}

export function encryptCredentials(creds: StoredCredentials): string {
  return encryptPayload(creds);
}

export function decryptCredentials(payload: string): StoredCredentials | null {
  const creds = decryptPayload<StoredCredentials>(payload);
  if (!creds) return null;
  if (Date.now() > creds.expiresAt) return null; // remembered creds expired
  return creds;
}

export function newCredentials(args: {
  username: string;
  password: string;
  userType: string;
  institute: string;
}): StoredCredentials {
  const now = Date.now();
  return { ...args, savedAt: now, expiresAt: now + CREDENTIAL_TTL_MS };
}
