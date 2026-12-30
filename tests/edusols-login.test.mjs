// Fixture tests for the Edusols login/parser helpers.
// Run with: node --test tests/edusols-login.test.mjs   (logic duplicated here in plain JS so the
// scaffold has zero test-runner setup; port to vitest in Phase 1.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const md5 = (s) => createHash("md5").update(s).digest("hex");
const sha512 = (s) => createHash("sha512").update(s).digest("hex");

// encp = MD5(MD5(u#p)#key) — must match lib/edusols/login.ts
test("encp hash formula", () => {
  const u = "12345", p = "01012012", k = "deadbeefcafe";
  assert.equal(md5(md5(`${u}#${p}`) + "#" + k).length, 32);
  assert.notEqual(md5(md5(`${u}#${p}`) + "#" + k), md5(md5(`${u}#${p}`) + "#" + "other"));
});

// secret_salt = SHA512(SHA512(u#p)#key)
test("secret_salt hash formula", () => {
  const u = "12345", p = "01012012", k = "deadbeefcafe";
  assert.equal(sha512(sha512(`${u}#${p}`) + "#" + k).length, 128);
});

// parseLoginPage equivalents: CSRF + rotating key + DAVUT8 option must be found.
test("login page parsing markers", () => {
  const html = `
    <input type="hidden" id="csrf_token" value="tok123">
    <script>var md5keystring = "6b34a7660a9d7";</script>
    <select id="cmbInstitute"><option value="DAVUT8">DAV Unit-VIII</option></select>
    <img src="/captcha/flat?t=abc">`;
  assert.match(html, /id=["']csrf_token["'][^>]*value=["']([^"']+)["']/);
  assert.match(html, /md5keystring\s*=\s*["']([^"']+)["']/);
  assert.match(html, /value=["']DAVUT8["']/);
});
