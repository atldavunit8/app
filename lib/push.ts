/**
 * Push notifications via FCM (Android) / APNs (iOS) through Capacitor.
 * Server-side sending uses each platform's credentials from env
 * (FCM_SERVICE_ACCOUNT_JSON / APNS_*). Client registration happens in the
 * Capacitor app shell (app/api/push). No-op with a warning until configured,
 * so the web scaffold runs without Firebase/Apple setup.
 */

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export async function sendPush(
  tokens: string[],
  payload: PushPayload,
): Promise<{ sent: number; skipped: number; reason?: string }> {
  if (tokens.length === 0) return { sent: 0, skipped: 0, reason: "no tokens" };
  const configured = Boolean(
    process.env.FCM_SERVICE_ACCOUNT_JSON || process.env.APNS_KEY_ID,
  );
  if (!configured) {
    // Scaffold behaviour: never fake delivery silently in production logs.
    console.warn(
      `[push] not configured (FCM/APNS env missing); would send to ${tokens.length} device(s): ${payload.title}`,
    );
    return { sent: 0, skipped: tokens.length, reason: "push not configured" };
  }
  // Phase 1: implement FCM HTTP v1 + APNs JWT sends here (per-token results,
  // prune dead tokens from Device.pushToken).
  throw new Error("Push sending not implemented yet — see lib/push.ts Phase 1 note");
}
