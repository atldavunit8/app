import { EDUSOLS_BASE, mergeCookies, parseLoginPage } from "./login";

/**
 * Step 1 of the scrape login: GET / (session + CSRF + rotating key),
 * then GET the captcha image in the SAME session. The image is shown to the
 * user, who types the characters — there is no automated captcha solving.
 */
export interface CaptchaChallenge {
  cookieJar: string;
  csrfToken: string;
  key: string;
  /** Captcha image bytes (PNG/JPEG as served by Edusols). */
  image: ArrayBuffer;
  contentType: string;
}

export async function fetchLoginPage(): Promise<{
  cookieJar: string;
  info: ReturnType<typeof parseLoginPage>;
}> {
  const res = await fetch(`${EDUSOLS_BASE}/`, {
    headers: { "User-Agent": "DAVUnit8App/0.1 (school portal bridge)" },
    redirect: "manual",
  });
  const html = await res.text();
  const cookieJar = mergeCookies("", res.headers.get("set-cookie"));
  return { cookieJar, info: parseLoginPage(html) };
}

export async function fetchCaptcha(
  cookieJar: string,
  info: ReturnType<typeof parseLoginPage>,
): Promise<CaptchaChallenge> {
  const url = info.captchaImageUrl
    ? info.captchaImageUrl.startsWith("http")
      ? info.captchaImageUrl
      : `${EDUSOLS_BASE}${info.captchaImageUrl}`
    : `${EDUSOLS_BASE}/captcha/flat?x`;
  const res = await fetch(url, {
    headers: { Cookie: cookieJar, Referer: `${EDUSOLS_BASE}/` },
  });
  return {
    cookieJar: mergeCookies(cookieJar, res.headers.get("set-cookie")),
    csrfToken: info.csrfToken,
    key: info.key,
    image: await res.arrayBuffer(),
    contentType: res.headers.get("content-type") ?? "image/png",
  };
}
