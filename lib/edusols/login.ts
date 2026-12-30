import { createHash } from "node:crypto";

/**
 * Edusols (dav.edusols.com) login mechanics, reproduced from its public JS:
 *  - md5_5034.js:    encryptLoginPassword(key,u,p) = MD5(MD5(u+"#"+p)+"#"+key)
 *  - sha512.js:      encryptSha2LoginPassword(key,u,p) =
 *                    SHA512(SHA512(u+"#"+p)+"#"+key)   (hex strings, CryptoJS default)
 *  - inline script:  POST /postLogin (FormData), GET /refreshcaptcha,
 *                    GET /captcha/flat?<token>; the `key` (md5keystring) and the
 *                    CSRF token ROTATE per page load — always parse them fresh.
 * See docs/edusols-login.md. Never log the password; it is persisted only
 * inside the opt-in AES-256-GCM credential vault (lib/edusols/session.ts).
 */

export const EDUSOLS_BASE = "https://dav.edusols.com";
/** Unit-VIII institute code, verified from the login dropdown values. */
export const INSTITUTE_UNIT8 = "DAVUT8";

export function md5hex(input: string): string {
  return createHash("md5").update(input).digest("hex");
}
export function sha512hex(input: string): string {
  return createHash("sha512").update(input).digest("hex");
}

/** encp field: MD5(MD5(username#password)#key) */
export function encryptLoginPassword(
  key: string,
  username: string,
  password: string,
): string {
  return md5hex(md5hex(`${username}#${password}`) + "#" + key);
}

/** secret_salt field: SHA512(SHA512(username#password)#key) */
export function encryptSha2LoginPassword(
  key: string,
  username: string,
  password: string,
): string {
  return sha512hex(sha512hex(`${username}#${password}`) + "#" + key);
}

export interface LoginPageInfo {
  csrfToken: string;
  /** Rotating md5keystring parsed from the inline script. */
  key: string;
  institutes: Array<{ value: string; label: string }>;
  captchaImageUrl: string | null;
}

export function parseLoginPage(html: string): LoginPageInfo {
  const csrf = html.match(/id=["']csrf_token["'][^>]*value=["']([^"']+)["']/);
  const key = html.match(/md5keystring\s*=\s*["']([^"']+)["']/);
  const captcha = html.match(/((?:https?:\/\/[^\s"']+)?\/captcha\/flat\?[^\s"']+)/);
  const institutes: LoginPageInfo["institutes"] = [];
  const select = html.match(/<select[^>]*id=["']cmbInstitute["'][\s\S]*?<\/select>/i);
  if (select) {
    for (const m of select[0].matchAll(
      /<option[^>]*value=["']([^"']*)["'][^>]*>([^<]+)<\/option>/gi,
    )) {
      institutes.push({ value: m[1], label: m[2].trim() });
    }
  }
  if (!csrf) throw new Error("Edusols login page: csrf_token not found (page changed?)");
  if (!key) throw new Error("Edusols login page: md5keystring not found (page changed?)");
  return {
    csrfToken: csrf[1],
    key: key[1],
    institutes,
    captchaImageUrl: captcha ? captcha[1] : null,
  };
}

/**
 * Semantic markers of the login page for drift monitoring (monitor endpoint).
 * Rotating values (CSRF token, md5keystring, captcha token) are EXCLUDED so
 * the fingerprint is stable across page loads; only structure/names/endpoints
 * count. Keep in sync with scripts/gen-baseline.mjs.
 */
export function extractLoginMarkers(html: string): string[] {
  const markers = new Set<string>();
  const fields = [
    "user_type", "cmbInstitute", "username", "encp", "secret_salt",
    "txtCaptcha", "_token", "trim", "dob",
  ];
  for (const f of fields) {
    if (html.includes(`name="${f}"`) || html.includes(`name='${f}'`)) {
      markers.add(`field:${f}`);
    }
  }
  if (/id=["']cmbInstitute["']/.test(html)) markers.add("id:cmbInstitute");
  if (/id=["']csrf_token["']/.test(html)) markers.add("id:csrf_token");
  const select = html.match(/<select[^>]*id=["']cmbInstitute["'][\s\S]*?<\/select>/i);
  if (select) {
    for (const m of select[0].matchAll(
      /<option[^>]*value=["']([^"']*)["']/gi,
    )) {
      if (m[1]) markers.add(`institute:${m[1]}`);
    }
  }
  for (const t of ["academics_admin", "management"]) {
    if (html.includes(`"${t}"`) || html.includes(`'${t}'`)) {
      markers.add(`usertype:${t}`);
    }
  }
  for (const m of html.matchAll(/src=["']([^"']+)["']/gi)) {
    const base = m[1].split("?")[0].split("/").pop()?.toLowerCase() ?? "";
    if (base.includes("md5") || base.includes("sha512")) {
      markers.add(`script:${base}`);
    }
  }
  if (html.includes("/postLogin")) markers.add("endpoint:postLogin");
  if (html.includes("/refreshcaptcha")) markers.add("endpoint:refreshcaptcha");
  if (html.includes("/captcha/flat")) markers.add("endpoint:captcha-flat");
  if (html.includes("encryptLoginPassword")) markers.add("fn:encryptLoginPassword");
  if (html.includes("encryptSha2LoginPassword")) markers.add("fn:encryptSha2LoginPassword");
  return [...markers].sort();
}

export function fingerprintMarkers(markers: string[]): string {
  return createHash("sha256")
    .update([...markers].sort().join("\n"))
    .digest("hex");
}

/** Markers whose absence means the login flow itself is broken (not just drift). */
export const REQUIRED_LOGIN_MARKERS = [
  "institute:DAVUT8",
  "id:cmbInstitute",
  "id:csrf_token",
  "field:username",
  "field:txtCaptcha",
  "endpoint:postLogin",
  "endpoint:captcha-flat",
  "fn:encryptLoginPassword",
  "fn:encryptSha2LoginPassword",
] as const;

/** Merge a Set-Cookie header value into a simple cookie jar string. */
export function mergeCookies(jar: string, setCookie: string | null): string {
  if (!setCookie) return jar;
  const map = new Map<string, string>();
  for (const part of jar.split(";").map((s) => s.trim()).filter(Boolean)) {
    const i = part.indexOf("=");
    if (i > 0) map.set(part.slice(0, i), part.slice(i + 1));
  }
  for (const chunk of setCookie.split(/,(?=\s*[^;,]+?=)/)) {
    const pair = chunk.split(";")[0].trim();
    const i = pair.indexOf("=");
    if (i > 0) map.set(pair.slice(0, i), pair.slice(i + 1));
  }
  return [...map.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

export interface PostLoginResult {
  dbStatus: string;
  dbMessage?: string;
  redirectUrl?: string;
  cookieJar: string;
}

/**
 * One login attempt against POST /postLogin using an existing session jar
 * (obtained from GET /). The caller supplies the human-solved captcha text.
 * Password is used only to compute hashes + Edusols' `trim` field, in memory.
 */
export async function postLogin(args: {
  cookieJar: string;
  csrfToken: string;
  key: string;
  username: string;
  password: string;
  captcha: string;
  userType?: string; // academics_admin | student | management
  institute?: string; // default DAVUT8
  dob?: string;
}): Promise<PostLoginResult> {
  const form = new FormData();
  form.append("user_type", args.userType ?? "academics_admin");
  form.append("cmbInstitute", args.institute ?? INSTITUTE_UNIT8);
  form.append("username", args.username);
  form.append("encp", encryptLoginPassword(args.key, args.username, args.password));
  form.append(
    "secret_salt",
    encryptSha2LoginPassword(args.key, args.username, args.password),
  );
  form.append("txtCaptcha", args.captcha);
  form.append("key", args.key);
  form.append("_token", args.csrfToken);
  form.append("trim", args.password);
  form.append("dob", args.dob ?? "");

  const res = await fetch(`${EDUSOLS_BASE}/postLogin`, {
    method: "POST",
    headers: { Cookie: args.cookieJar, Referer: `${EDUSOLS_BASE}/` },
    body: form,
    redirect: "manual",
  });
  const jar = mergeCookies(args.cookieJar, res.headers.get("set-cookie"));
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return {
    dbStatus: String(data.dbStatus ?? res.status),
    dbMessage: typeof data.dbMessage === "string" ? data.dbMessage : undefined,
    redirectUrl:
      typeof data.redirect_url === "string" ? (data.redirect_url as string) : undefined,
    cookieJar: jar,
  };
}
