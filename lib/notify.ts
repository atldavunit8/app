/**
 * Operator notifications (HTML-drift monitor, keeper failures) + transactional
 * email backbone.
 *
 * Delivery order: Resend → Brevo → optional ALERT_WEBHOOK_URL relay.
 * Recipients/subjects come from env (ALERT_EMAIL_TO, MAIL_FROM). Without any
 * provider configured the alert is logged loudly and reported as
 * undelivered: callers must never pretend an alert was sent when it was not.
 * Same stack sends password-reset and other transactional mail in Phase 1.
 */

export interface Alert {
  kind: "edusols-drift" | "edusols-broken" | "keeper";
  subject: string;
  body: string;
}

const FROM_EMAIL =
  process.env.MAIL_FROM?.match(/<([^>]+)>/)?.[1] ??
  process.env.MAIL_FROM ??
  "no-reply@atldavunit8.org";

async function sendViaResend(alert: Alert): Promise<boolean> {
  const key = process.env.RESEND_API_KEY ?? "";
  const to = process.env.ALERT_EMAIL_TO ?? "";
  if (!key || !to) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to: [to],
      subject: `[DAV Unit-VIII] ${alert.subject}`,
      text: `${alert.body}\n\n(kind: ${alert.kind}, at: ${new Date().toISOString()})`,
    }),
  });
  if (!res.ok) console.error(`[alert] Resend returned ${res.status}`);
  return res.ok;
}

async function sendViaBrevo(alert: Alert): Promise<boolean> {
  const key = process.env.BREVO_API_KEY ?? "";
  const to = process.env.ALERT_EMAIL_TO ?? "";
  if (!key || !to) return false;
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: { email: FROM_EMAIL, name: "DAV Unit-VIII App" },
      to: [{ email: to }],
      subject: `[DAV Unit-VIII] ${alert.subject}`,
      textContent: `${alert.body}\n\n(kind: ${alert.kind}, at: ${new Date().toISOString()})`,
    }),
  });
  if (!res.ok) console.error(`[alert] Brevo returned ${res.status}`);
  return res.ok;
}

async function sendViaWebhook(alert: Alert): Promise<boolean> {
  const url = process.env.ALERT_WEBHOOK_URL ?? "";
  if (!url) return false;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...alert,
      at: new Date().toISOString(),
      app: "davunit8-super-app",
    }),
  });
  if (!res.ok) console.error(`[alert] webhook returned ${res.status}`);
  return res.ok;
}

export async function notify(
  alert: Alert,
): Promise<{ delivered: boolean; reason?: string }> {
  const channels: Array<[string, () => Promise<boolean>]> = [
    ["resend", () => sendViaResend(alert)],
    ["brevo", () => sendViaBrevo(alert)],
    ["webhook", () => sendViaWebhook(alert)],
  ];
  for (const [name, send] of channels) {
    try {
      if (await send()) return { delivered: true };
    } catch (err) {
      console.error(`[alert] ${name} failed: ${String(err)}`);
    }
  }
  console.error(
    `[alert] NO EMAIL/WEBHOOK CONFIGURED — ${alert.subject}\n${alert.body}`,
  );
  return {
    delivered: false,
    reason:
      "no alert channel configured (set RESEND_API_KEY or BREVO_API_KEY + ALERT_EMAIL_TO, or ALERT_WEBHOOK_URL)",
  };
}
