"use client";

import { useCallback, useState } from "react";

/**
 * Parent/student/teacher entry: Edusols credentials + human-solved captcha.
 * School is fixed to DAV Unit-VIII (DAVUT8) server-side — not selectable.
 * Credentials go only to our /api/edusols/login (see lib/edusols/login.ts);
 * the password is never stored by this app.
 */
export default function EdusolsLogin() {
  const [captchaKey, setCaptchaKey] = useState(0);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refreshCaptcha = useCallback(() => {
    setCaptcha("");
    setCaptchaKey((k) => k + 1);
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus("Logging in to Edusols…");
    try {
      const res = await fetch("/api/edusols/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, captcha, userType: "student" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus("Logged in to Edusols (Unit-VIII). Session is live for this device — try the data links below.");
        setPassword("");
      } else {
        setStatus(`Login failed: ${data.error ?? res.status}`);
        refreshCaptcha();
      }
    } catch {
      setStatus("Network error — please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold">Edusols login — DAV Unit-VIII</h2>
      <p className="mt-1 text-sm text-zinc-500">
        Use your existing Edusols username (enrollment no.) and password.
        School is fixed to Unit-VIII. We never store your password.
      </p>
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
          <div className="mt-1 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={captchaKey}
              src={`/api/edusols/captcha?t=${captchaKey}`}
              alt="Edusols captcha"
              className="h-12 rounded border border-zinc-300 bg-white"
            />
            <button
              type="button"
              onClick={refreshCaptcha}
              className="text-sm underline"
            >
              New captcha
            </button>
          </div>
          <input
            value={captcha}
            onChange={(e) => setCaptcha(e.target.value)}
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
          {busy ? "Logging in…" : "Login to Edusols"}
        </button>
      </form>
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
