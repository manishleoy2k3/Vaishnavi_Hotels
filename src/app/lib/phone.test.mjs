import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const sourcePath = join(dirname(fileURLToPath(import.meta.url)), "phone.ts");
const compiled = ts.transpileModule(readFileSync(sourcePath, "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const phoneModule = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

test("normalizes common Indian mobile formats to E.164", () => {
  assert.equal(phoneModule.normalizePhoneNumber("9876543210"), "+919876543210");
  assert.equal(phoneModule.normalizePhoneNumber("+91 98765-43210"), "+919876543210");
  assert.equal(phoneModule.normalizePhoneNumber("919876543210"), "+919876543210");
});

test("rejects invalid and unsupported local phone formats", () => {
  assert.equal(phoneModule.normalizePhoneNumber("12345"), null);
  assert.equal(phoneModule.normalizePhoneNumber("09876543210"), null);
  assert.equal(phoneModule.normalizePhoneNumber("+000000000000"), null);
});
