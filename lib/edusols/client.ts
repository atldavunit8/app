/**
 * Edusols bridge interface.
 *
 * The app talks to Edusols ONLY through this interface, so a future official
 * API (Tier 1) or export sync (Tier 2) can replace the web-session scraper
 * (Tier 3, see docs/edusols-login.md) without touching UI code.
 *
 * Reads only in v1. Writes (fee payment, marks/attendance entry) stay in
 * Edusols via deep link until a ledger-safe path exists.
 */

export interface EdusolsProfile {
  name?: string;
  admissionNo?: string;
  className?: string;
  section?: string;
  [key: string]: unknown;
}

export interface EdusolsFeeRow {
  head: string;
  amount?: number;
  due?: number;
  [key: string]: unknown;
}

export interface EdusolsClient {
  readonly mode: "scrape" | "api" | "export";
  getProfile(sessionJar: string): Promise<EdusolsProfile>;
  getFeeDues(sessionJar: string): Promise<EdusolsFeeRow[]>;
  getAttendance(sessionJar: string): Promise<Record<string, unknown>>;
  getReportCard(sessionJar: string): Promise<Record<string, unknown>>;
  getTimetable(sessionJar: string): Promise<Record<string, unknown>>;
  /** Where the user can always fall back to the real Edusols UI. */
  webFallbackUrl(path?: string): string;
}

/**
 * Tier-3 scraper. Post-login page routes are NOT yet mapped — that requires
 * the 2-day spike with parent+teacher test logins (docs/edusols-login.md).
 * Until then every read fails loudly with re-login/fallback guidance instead
 * of silently returning wrong data.
 */
export class ScrapeEdusolsClient implements EdusolsClient {
  readonly mode = "scrape" as const;

  webFallbackUrl(path = "/"): string {
    return `https://dav.edusols.com${path.startsWith("/") ? path : "/" + path}`;
  }

  private notMapped(kind: string): never {
    throw new Error(
      `Edusols route for "${kind}" not mapped yet — run the login spike ` +
        `(docs/edusols-login.md) and add a parser under lib/edusols/parsers/. ` +
        `Fallback: ${this.webFallbackUrl()}`,
    );
  }

  getProfile(): Promise<EdusolsProfile> {
    return Promise.reject(new Error(this.notMapped("profile")));
  }
  getFeeDues(): Promise<EdusolsFeeRow[]> {
    return Promise.reject(new Error(this.notMapped("fees")));
  }
  getAttendance(): Promise<Record<string, unknown>> {
    return Promise.reject(new Error(this.notMapped("attendance")));
  }
  getReportCard(): Promise<Record<string, unknown>> {
    return Promise.reject(new Error(this.notMapped("report-card")));
  }
  getTimetable(): Promise<Record<string, unknown>> {
    return Promise.reject(new Error(this.notMapped("timetable")));
  }
}

export const edusolsClient: EdusolsClient = new ScrapeEdusolsClient();
