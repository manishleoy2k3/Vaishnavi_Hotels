import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const folder = dirname(fileURLToPath(import.meta.url));
const sources = ["whatsapp-phone.ts", "staah-booking-webhook.ts"].map((name) =>
  readFileSync(join(folder, name), "utf8").replace(
    'import { normalizeWhatsAppRecipient } from "@/app/lib/whatsapp-phone";',
    "",
  ),
);
const compiled = ts.transpileModule(sources.join("\n"), {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const webhookModule = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

function validEvent(overrides = {}) {
  return {
    event_id: "evt_123",
    event_type: "booking.payment_captured",
    booking: {
      booking_reference: "VH-1001",
      property_slug: "deoghar",
      guest_name: "Guest Name",
      guest_phone: "+919876543210",
      room_name: "Deluxe Room",
      check_in: "2026-10-10",
      check_out: "2026-10-12",
      total_amount_paise: 300000,
      currency: "INR",
      payment_status: "captured",
      whatsapp_opt_in: true,
      whatsapp_opt_in_at: "2026-09-29T10:00:00Z",
    },
    ...overrides,
  };
}

test("parses a captured INR booking with recorded WhatsApp opt-in", () => {
  const parsed = webhookModule.parseStaahBookingWebhook(validEvent());
  assert.equal(parsed.kind, "payment_captured");
  assert.equal(parsed.event.bookingReference, "VH-1001");
  assert.equal(parsed.event.guestPhone, "+919876543210");
  assert.equal(parsed.event.whatsappOptIn, true);
});

test("ignores unrelated provider events", () => {
  const parsed = webhookModule.parseStaahBookingWebhook(
    validEvent({ event_type: "booking.cancelled" }),
  );
  assert.deepEqual(parsed, { kind: "ignored" });
});

test("rejects a captured payment event without explicit opt-in state", () => {
  const event = validEvent();
  delete event.booking.whatsapp_opt_in;
  assert.throws(
    () => webhookModule.parseStaahBookingWebhook(event),
    /whatsapp_opt_in must be explicitly/,
  );
});

test("rejects un-captured payments and invalid booking dates", () => {
  const unpaid = validEvent();
  unpaid.booking.payment_status = "pending";
  assert.throws(
    () => webhookModule.parseStaahBookingWebhook(unpaid),
    /Only captured INR payments/,
  );

  const invalidDates = validEvent();
  invalidDates.booking.check_out = "2026-10-09";
  assert.throws(
    () => webhookModule.parseStaahBookingWebhook(invalidDates),
    /valid, ordered calendar dates/,
  );
});