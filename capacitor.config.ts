import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Store apps (Play + App Store, day 1) wrap the hosted Next.js app:
 * the shell loads the production URL so API routes, SSR pages and push
 * all work identically in browser and app. appId must be confirmed with
 * the school before store submission (Play: org.atldavunit8.app placeholder).
 * Controlled domain is atldavunit8.org — davunit8.org is NOT controlled by
 * this project and must not be used for app hosting/identity.
 *
 * Generate native projects at packaging time:
 *   npx cap add android
 *   npx cap add ios
 */
const config: CapacitorConfig = {
  appId: "org.atldavunit8.app",
  appName: "DAV Unit-VIII",
  webDir: "public",
  server: {
    // Production deployment of this Next.js app (controlled domain).
    url: "https://app.atldavunit8.org",
    cleartext: false,
  },
  ios: {
    contentInset: "always",
  },
};

export default config;
