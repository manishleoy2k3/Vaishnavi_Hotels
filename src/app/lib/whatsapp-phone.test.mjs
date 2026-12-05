import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const sourcePath = join(dirname(fileURLToPath(import.meta.url)), "whatsapp-phone.ts");
const compiled = ts.transpileModule(readFileSync(sourcePath, "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const phoneModule = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

test("accepts international WhatsApp numbers and removes display formatting", () => {
  assert.equal(phoneModule.normalizeWhatsAppRecipient("+91 98765-43210"), "+919876543210");
  assert.equal(phoneModule.normalizeWhatsAppRecipient("+1 (650) 555-1234"), "+16505551234");
});

test("requires a valid E.164 WhatsApp recipient", () => {
  assert.equal(phoneModule.normalizeWhatsAppRecipient("9876543210"), null);
  assert.equal(phoneModule.normalizeWhatsAppRecipient("+000000000000"), null);
  assert.equal(phoneModule.normalizeWhatsAppRecipient("not a number"), null);
});