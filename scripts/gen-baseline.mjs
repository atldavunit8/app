// Generates lib/edusols/monitor-baseline.json from the LIVE Edusols login page.
// Run: node scripts/gen-baseline.mjs [--dry]
// Keep extractMarkers() in sync with extractLoginMarkers() in lib/edusols/login.ts.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export function extractMarkers(html) {
  const markers = new Set();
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
    for (const m of select[0].matchAll(/<option[^>]*value=["']([^"']*)["']/gi)) {
      if (m[1]) markers.add(`institute:${m[1]}`);
    }
  }
  for (const t of ["academics_admin", "management"]) {
    if (html.includes(`"${t}"`) || html.includes(`'${t}'`)) {
      markers.add(`usertype:${t}`);
    }
  }
  for (const m of html.matchAll(/src=["']([^"']+)["']/gi)) {
    const base = m[1].split("?")[0].split("/").pop().toLowerCase();
    if (base.includes("md5") || base.includes("sha512")) markers.add(`script:${base}`);
  }
  if (html.includes("/postLogin")) markers.add("endpoint:postLogin");
  if (html.includes("/refreshcaptcha")) markers.add("endpoint:refreshcaptcha");
  if (html.includes("/captcha/flat")) markers.add("endpoint:captcha-flat");
  if (html.includes("encryptLoginPassword")) markers.add("fn:encryptLoginPassword");
  if (html.includes("encryptSha2LoginPassword")) markers.add("fn:encryptSha2LoginPassword");
  return [...markers].sort();
}

export function fingerprint(markers) {
  return createHash("sha256").update([...markers].sort().join("\n")).digest("hex");
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const res = await fetch("https://dav.edusols.com/", {
    headers: { "User-Agent": "DAVUnit8App monitor-baseline/0.1" },
  });
  const html = await res.text();
  const markers = extractMarkers(html);
  const baseline = {
    generatedAt: new Date().toISOString(),
    source: "https://dav.edusols.com/ (login page, semantic markers only; rotating csrf/key/captcha values excluded)",
    fingerprint: fingerprint(markers),
    markers,
  };
  console.log(JSON.stringify(baseline, null, 2));
  if (!process.argv.includes("--dry")) {
    const out = join(dirname(fileURLToPath(import.meta.url)), "..", "lib", "edusols", "monitor-baseline.json");
    writeFileSync(out, JSON.stringify(baseline, null, 2) + "\n");
    console.log(`\nWrote ${out}`);
  }
}
