import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

process.env.INSFORGE_JWT_SECRET = "unit-test-only-signing-secret";

const sourcePath = join(dirname(fileURLToPath(import.meta.url)), "phone-session.ts");
const source = readFileSync(sourcePath, "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const compiledUrl = `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`;
const { createPhoneSessionToken, verifyPhoneSessionToken } = await import(compiledUrl);

test("phone session tokens are signed with a short-lived authenticated identity", () => {
  const now = Date.UTC(2026, 0, 1);
  const token = createPhoneSessionToken("+919876543210", now);

  assert.deepEqual(verifyPhoneSessionToken(token, now), {
    sub: "phone:+919876543210",
    phone: "+919876543210",
    role: "authenticated",
    aud: "insforge-api",
    iss: "vaishnavi-hotels-phone-otp",
    iat: now / 1000,
    exp: now / 1000 + 60 * 60,
  });
});

test("phone session tokens reject tampering and expired sessions", () => {
  const now = Date.UTC(2026, 0, 1);
  const token = createPhoneSessionToken("+919876543210", now);
  const tampered = `${token.slice(0, -1)}${token.endsWith("a") ? "b" : "a"}`;

  assert.equal(verifyPhoneSessionToken(tampered, now), null);
  assert.equal(verifyPhoneSessionToken(token, now + 60 * 60 * 1000), null);
});
