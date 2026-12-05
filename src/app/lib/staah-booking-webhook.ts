import { normalizeWhatsAppRecipient } from "@/app/lib/whatsapp-phone";

export type BookingPaymentCapturedEvent = {
  eventId: string;
  bookingReference: string;
  propertySlug: "deoghar" | "buxar";
  guestName: string;
  guestPhone: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  totalAmountPaise: number;
  currency: "INR";
  whatsappOptIn: boolean;
  whatsappOptInAt: string | null;
};

export type ParsedBookingWebhook =
  | { kind: "ignored" }
  | { kind: "payment_captured"; event: BookingPaymentCapturedEvent };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function isIsoTimestamp(value: unknown): value is string {
  return typeof value === "string"
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    && !Number.isNaN(Date.parse(value));
}

export function parseStaahBookingWebhook(value: unknown): ParsedBookingWebhook {
  if (!isRecord(value) || typeof value.event_type !== "string") {
    throw new Error("Invalid booking webhook event.");
  }

  if (value.event_type !== "booking.payment_captured") {
    return { kind: "ignored" };
  }

  const booking = value.booking;
  if (!isRecord(booking)) {
    throw new Error("Booking details are missing.");
  }

  const eventId = value.event_id;
  const bookingReference = booking.booking_reference;
  const propertySlug = booking.property_slug;
  const guestName = booking.guest_name;
  const guestPhone = normalizeWhatsAppRecipient(booking.guest_phone);
  const roomName = booking.room_name;
  const checkIn = booking.check_in;
  const checkOut = booking.check_out;
  const totalAmountPaise = booking.total_amount_paise;
  const currency = booking.currency;
  const paymentStatus = booking.payment_status;
  const whatsappOptIn = booking.whatsapp_opt_in;
  const whatsappOptInAt = booking.whatsapp_opt_in_at;

  if (typeof eventId !== "string" || eventId.length < 1 || eventId.length > 200) {
    throw new Error("A valid event_id is required.");
  }
  if (
    typeof bookingReference !== "string"
    || bookingReference.trim().length < 1
    || bookingReference.trim().length > 80
  ) {
    throw new Error("A valid booking_reference is required.");
  }
  if (propertySlug !== "deoghar" && propertySlug !== "buxar") {
    throw new Error("property_slug must be deoghar or buxar.");
  }
  if (typeof guestName !== "string" || guestName.trim().length < 1 || guestName.length > 120) {
    throw new Error("A valid guest_name is required.");
  }
  if (!guestPhone) {
    throw new Error("guest_phone must be a valid E.164 number.");
  }
  if (typeof roomName !== "string" || roomName.trim().length < 1 || roomName.length > 120) {
    throw new Error("A valid room_name is required.");
  }
  if (!isCalendarDate(checkIn) || !isCalendarDate(checkOut) || checkOut <= checkIn) {
    throw new Error("check_in and check_out must be valid, ordered calendar dates.");
  }
  if (!Number.isSafeInteger(totalAmountPaise) || (totalAmountPaise as number) <= 0) {
    throw new Error("total_amount_paise must be a positive integer.");
  }
  if (currency !== "INR" || paymentStatus !== "captured") {
    throw new Error("Only captured INR payments can trigger this notification.");
  }
  if (typeof whatsappOptIn !== "boolean") {
    throw new Error("whatsapp_opt_in must be explicitly true or false.");
  }
  if (whatsappOptIn && !isIsoTimestamp(whatsappOptInAt)) {
    throw new Error("whatsapp_opt_in_at is required when the guest opted in.");
  }
  if (!whatsappOptIn && whatsappOptInAt != null && !isIsoTimestamp(whatsappOptInAt)) {
    throw new Error("whatsapp_opt_in_at must be an ISO timestamp.");
  }

  return {
    kind: "payment_captured",
    event: {
      eventId,
      bookingReference: bookingReference.trim(),
      propertySlug,
      guestName: guestName.trim(),
      guestPhone,
      roomName: roomName.trim(),
      checkIn,
      checkOut,
      totalAmountPaise: totalAmountPaise as number,
      currency,
      whatsappOptIn,
      whatsappOptInAt: typeof whatsappOptInAt === "string" ? whatsappOptInAt : null,
    },
  };
}