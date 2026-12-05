import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const sourcePath = join(dirname(fileURLToPath(import.meta.url)), "whatsapp-template.ts");
const compiled = ts.transpileModule(readFileSync(sourcePath, "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const templateModule = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

test("builds positional body parameters and dynamic payment/map URL buttons", () => {
  assert.deepEqual(
    templateModule.buildWhatsAppTemplateComponents(
      ["Guest", "OFFER-1", "Deoghar", "INR 2,500"],
      [
        { index: 0, value: "pay/test-token" },
        { index: 1, value: "R.R.%20Baxi%20Road%2C%20Deoghar" },
      ],
    ),
    [
      {
        type: "body",
        parameters: [
          { type: "text", text: "Guest" },
          { type: "text", text: "OFFER-1" },
          { type: "text", text: "Deoghar" },
          { type: "text", text: "INR 2,500" },
        ],
      },
      {
        type: "button",
        sub_type: "url",
        index: "0",
        parameters: [{ type: "text", text: "pay/test-token" }],
      },
      {
        type: "button",
        sub_type: "url",
        index: "1",
        parameters: [{ type: "text", text: "R.R.%20Baxi%20Road%2C%20Deoghar" }],
      },
    ],
  );
});

test("rejects duplicate URL button indices and empty body parameters", () => {
  assert.throws(
    () => templateModule.buildWhatsAppTemplateComponents(["Guest"], [
      { index: 0, value: "one" },
      { index: 0, value: "two" },
    ]),
    /URL button parameters are invalid/,
  );
  assert.throws(
    () => templateModule.buildWhatsAppTemplateComponents([]),
    /requires 1 to 100 body parameters/,
  );
});