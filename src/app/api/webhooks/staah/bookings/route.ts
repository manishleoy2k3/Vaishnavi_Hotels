import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@insforge/sdk";
import { properties } from "@/app/lib/hotel-data";
import { parseStaahBookingWebhook } from "@/app/lib/staah-booking-webhook";
import { getWhatsAppProvider, WhatsAppError } from "@/app/lib/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = 16_384;

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function isAuthorized(request: Request): boolean | null {
  const expectedSecret = process.env.STAAH_BOOKING_WEBHOOK_SECRET;
  if (!expectedSecret || expectedSecret.length < 32) return null;

  const match = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") ?? "");
  if (!match) return false;

  const expected = Buffer.from(expectedSecret);
  const supplied = Buffer.from(match[1]);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

function formatDate(value: string): string {
  const [year, month, day] = value.split("-");
  return `${day} ${new Date(Date.UTC(Number(year), Number(month) - 1)).toLocaleString("en-IN", {
    month: "short",
    timeZone: "UTC",
  })} ${year}`;
}

function amountInRupees(amountPaise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amountPaise / 100);
}

function createAdminDatabaseClient() {
  return createAdminClient({
    baseUrl: requiredEnv("INSFORGE_URL"),
    apiKey: requiredEnv("INSFORGE_API_KEY"),
  }).database;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Request body is too large." }, { status: 413 });
  }

  const authorized = isAuthorized(request);
  if (authorized === null) {
    return Response.json(
      { error: "The STAAH webhook is not configured on this server." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!authorized) {
    return Response.json(
      { error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (Buffer.byteLength(rawBody, "utf8") > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Request body is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsedEvent;
  try {
    parsedEvent = parseStaahBookingWebhook(body);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Invalid booking event." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (parsedEvent.kind === "ignored") {
    return Response.json(
      { ok: true, status: "ignored" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const { event } = parsedEvent;
  let database: ReturnType<typeof createAdminDatabaseClient>;
  try {
    database = createAdminDatabaseClient();
  } catch {
    return Response.json(
      { error: "Booking notifications are not configured on this server." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let claimStatus: unknown;
  try {
    const claim = await database.rpc(
      "claim_hotel_whatsapp_payment_confirmation",
      {
        p_booking_reference: event.bookingReference,
        p_provider_event_id: event.eventId,
        p_whatsapp_opt_in: event.whatsappOptIn,
        p_whatsapp_opt_in_at: event.whatsappOptInAt,
      },
    );
    if (claim.error) {
      return Response.json(
        { error: "Booking notification tracking is unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    claimStatus = claim.data;
  } catch {
    return Response.json(
      { error: "Booking notification tracking is unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (claimStatus === "skipped") {
    return Response.json(
      { ok: true, status: "skipped_no_whatsapp_consent" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  if (claimStatus !== "claimed") {
    return Response.json(
      { ok: true, status: claimStatus === "already_sent" ? "already_sent" : "already_processing" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const property = properties[event.propertySlug];
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(property.address)}`;
  const templateName = process.env.WHATSAPP_BOOKING_TEMPLATE_NAME?.trim();
  const languageCode = process.env.WHATSAPP_BOOKING_TEMPLATE_LANGUAGE?.trim() || "en";

  try {
    if (!templateName) {
      throw new WhatsAppError(
        "WHATSAPP_BOOKING_TEMPLATE_NAME is not configured.",
        "configuration",
      );
    }

    const result = await getWhatsAppProvider().sendTemplate(
      event.guestPhone,
      templateName,
      languageCode,
      [
        { type: "text", text: event.guestName },
        { type: "text", text: event.bookingReference },
        { type: "text", text: property.name },
        { type: "text", text: event.roomName },
        { type: "text", text: formatDate(event.checkIn) },
        { type: "text", text: formatDate(event.checkOut) },
        { type: "text", text: amountInRupees(event.totalAmountPaise) },
        { type: "text", text: property.address },
        { type: "text", text: mapUrl },
      ],
    );

    let completed = false;
    try {
      const completion = await database.rpc(
        "complete_hotel_whatsapp_payment_confirmation",
        {
          p_booking_reference: event.bookingReference,
          p_whatsapp_message_id: result.messageId,
        },
      );
      completed = !completion.error && completion.data === true;
    } catch {
      completed = false;
    }
    if (!completed) {
      return Response.json(
        { ok: true, status: "accepted_by_meta_tracking_pending", messageId: result.messageId },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return Response.json(
      { ok: true, status: "accepted_by_meta", messageId: result.messageId },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const errorCode = error instanceof WhatsAppError ? error.kind : "unavailable";
    try {
      await database.rpc("fail_hotel_whatsapp_payment_confirmation", {
        p_booking_reference: event.bookingReference,
        p_error_code: errorCode,
      });
    } catch {
      // Keep the provider response generic; STAAH can retry the event.
    }

    return Response.json(
      { error: "The booking WhatsApp notification could not be sent." },
      { status: error instanceof WhatsAppError && error.kind === "configuration" ? 503 : 502 },
    );
  }
}