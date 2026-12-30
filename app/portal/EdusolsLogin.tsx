"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Parent/student/teacher entry: Edusols credentials + human-solved captcha.
 * School is fixed to DAV Unit-VIII (DAVUT8) server-side — not selectable.
 *
 * Remember-me (opt-in, OFF by default): credentials are stored ONLY as an
 * AES-256-GCM encrypted httpOnly cookie (30d) so an expired session can be
 * restored with a single captcha. The risk is stated next to the checkbox:
 * anyone with this unlocked device/browser profile can use the saved login
 * until Logout. Logout clears session + saved credentials immediately.
 */
export default function EdusolsLogin() {
  const [captchaKey, setCaptchaKey] = useState(0);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [remember, setRemember] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Keeper found remembered credentials but the Edusols session died. */
  const [needsStoredRelogin, setNeedsStoredRelogin] = useState(false);
  const [storedCaptcha, setStoredCaptcha] = useState("");

  const refreshCaptcha = useCallback(() => {
    setCaptcha("");
    setStoredCaptcha("");
    setCaptchaKey((k) => k + 1);
  }, []);

  // Background keeper on mount: extend a live session silently, or detect
  // that only a captcha stands between us and re-login with saved creds.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/edusols/refresh", { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (data.status === "alive") {
          setStatus("Edusols session is active on this device (auto-extended).");
        } else if (data.status === "needs-captcha") {
          setNeedsStoredRelogin(true);
          setStatus(
            "Your Edusols session expired, but credentials are remembered — type the captcha below to reconnect (no password needed).",
          );
        }
      } catch {
        /* keeper is best-effort; the normal form remains available */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function postLogin(payload: Record<string, unknown>): Promise<boolean> {
    const res = await fetch("/api/edusols/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setStatus(
        "Logged in to Edusols (Unit-VIII). Session is live for this device — try the data links below.",
      );
      setPassword("");
      setNeedsStoredRelogin(false);
      return true;
    }
    setStatus(`Login failed: ${data.error ?? res.status}`);
    refreshCaptcha();
    return false;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus("Logging in to Edusols…");
    try {
      await postLogin({ username, password, captcha, userType: "student", remember });
    } catch {
      setStatus("Network error — please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function onStoredRelogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus("Reconnecting with remembered credentials…");
    try {
      await postLogin({ captcha: storedCaptcha, useStoredCredentials: true });
    } catch {
      setStatus("Network error — please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function onLogout() {
    await fetch("/api/edusols/logout", { method: "POST" }).catch(() => null);
    setNeedsStoredRelogin(false);
    setRemember(false);
    setPassword("");
    setStatus("Logged out — session and any remembered credentials cleared from this device.");
  }

  const captchaImg = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={captchaKey}
        src={`/api/edusols/captcha?t=${captchaKey}`}
        alt="Edusols captcha"
        className="h-12 rounded border border-zinc-300 bg-white"
      />
      <button type="button" onClick={refreshCaptcha} className="text-sm underline">
        New captcha
      </button>
    </>
  );

  return (
    <section className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold">Edusols login — DAV Unit-VIII</h2>
      <p className="mt-1 text-sm text-zinc-500">
        Use your existing Edusols username (enrollment no.) and password.
        School is fixed to Unit-VIII. Passwords are hashed in transit to
        Edusols and stored only if you tick “Remember me” below.
      </p>

      {needsStoredRelogin && (
        <form
          onSubmit={onStoredRelogin}
          className="mt-4 flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950"
        >
          <p className="text-sm font-medium">Reconnect with saved login</p>
          <label className="text-sm">
            Captcha (type what you see)
            <div className="mt-1 flex items-center gap-3">{captchaImg}</div>
            <input
              value={storedCaptcha}
              onChange={(e) => setStoredCaptcha(e.target.value)}
              required
              autoComplete="off"
              className="mt-2 w-full rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {busy ? "Reconnecting…" : "Reconnect (captcha only)"}
          </button>
        </form>
      )}

      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3">
        <label className="text-sm">
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </label>
        <label className="text-sm">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </label>
        <label className="text-sm">
          Captcha (type what you see)
          {needsStoredRelogin ? (
            <span className="mt-1 block text-xs text-zinc-500">
              Use the captcha in the “Reconnect with saved login” box above.
            </span>
          ) : (
            <>
              <div className="mt-1 flex items-center gap-3">{captchaImg}</div>
              <input
                value={captcha}
                onChange={(e) => setCaptcha(e.target.value)}
                required
                autoComplete="off"
                className="mt-2 w-full rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </>
          )}
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            Remember my Edusols login on this device (encrypted, 30 days) so I
            only retype a captcha when the session expires.
          </span>
        </label>
        {remember && (
          <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
            <strong>Login risk:</strong> your Edusols credentials will be saved
            encrypted on this device/browser. Anyone who can use this unlocked
            device or browser profile could open your Edusols account until you
            tap Logout below (which clears them instantly) or 30 days pass.
            Don’t tick this on shared/family computers you don’t control.
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {busy ? "Logging in…" : "Login to Edusols"}
        </button>
      </form>

      <button type="button" onClick={onLogout} className="mt-3 text-sm underline">
        Log out &amp; forget saved login on this device
      </button>

      {status && <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">{status}</p>}
      <p className="mt-4 text-xs text-zinc-500">
        Data (after login):{" "}
        {["profile", "fees", "attendance", "reportcard", "timetable"].map((k) => (
          <a key={k} className="underline" href={`/api/edusols/data/${k}`}>
            {k}
          </a>
        )).reduce<React.ReactNode[]>((acc, el, i) => (i === 0 ? [el] : [...acc, " · ", el]), [])}
        {" · "}
        <a className="underline" href="https://dav.edusols.com" target="_blank" rel="noreferrer">
          Open in Edusols
        </a>
      </p>
    </section>
  );
}
