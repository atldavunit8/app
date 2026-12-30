/**
 * Operator notifications (HTML-drift monitor, keeper failures).
 *
 * Delivery: POSTs JSON to ALERT_WEBHOOK_URL when set — point it at any
 * email-relay / chat webhook (e.g. an ntfy topic with email forwarding, a
 * Slack/Discord webhook, or a small mail bridge). Without a webhook the
 * alert is logged loudly and reported as undelivered: the monitor endpoint
 * must never pretend an alert was sent when it was not.
 */

export interface Alert {
  kind: "edusols-drift" | "edusols-broken" | "keeper";
  subject: string;
  body: string;
}

export async function notify(alert: Alert): Promise<{ delivered: boolean; reason?: string }> {
  const url = process.env.ALERT_WEBHOOK_URL ?? "";
  const payload = { ...alert, at: new Date().toISOString(), app: "davunit8-super-app" };
  if (!url) {
    console.error(`[alert] NO WEBHOOK CONFIGURED — ${alert.subject}\n${alert.body}`);
    return { delivered: false, reason: "ALERT_WEBHOOK_URL not set" };
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.error(`[alert] webhook returned ${res.status}: ${alert.subject}`);
      return { delivered: false, reason: `webhook HTTP ${res.status}` };
    }
    return { delivered: true };
  } catch (err) {
    console.error(`[alert] webhook failed: ${String(err)}`);
    return { delivered: false, reason: String(err) };
  }
}
