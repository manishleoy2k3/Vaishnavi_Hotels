import { getCustomerSession } from "@/app/lib/customer-session";

type BookingInvoiceSource = {
  booking_reference: string;
  property_slug: "deoghar" | "buxar";
  room_name: string;
  guest_name: string;
  check_in: string;
  check_out: string;
  adults: number;
  children: number;
  payment_status: string;
  total_amount_paise: number;
};

const SAMPLE_BOOKING: BookingInvoiceSource = {
  booking_reference: "DEMO-BOOKING-001",
  property_slug: "deoghar",
  room_name: "Sample Room",
  guest_name: "Sample Guest",
  check_in: "2026-10-15",
  check_out: "2026-10-16",
  adults: 2,
  children: 0,
  payment_status: "sample only",
  total_amount_paise: 850000,
};

function pdfText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, "?")
    .slice(0, 120)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(new Date(`${value}T12:00:00+05:30`));
}

function formatAmount(value: number): string {
  return `INR ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value / 100)}`;
}

function createSampleInvoicePdf(booking: BookingInvoiceSource): string {
  const property = booking.property_slug === "deoghar" ? "The Vaishnavi Deoghar" : "The Vaishnavi Buxar";
  const issuedOn = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const guestCount = `${booking.adults} adults${booking.children ? `, ${booking.children} children` : ""}`;
  const lines = [
    "q 0.08 0.22 0.16 rg 0 650 612 142 re f Q",
    "BT /F2 20 Tf 0.98 0.97 0.93 rg 1 0 0 1 48 742 Tm (THE VAISHNAVI HOTELS) Tj ET",
    `BT /F1 11 Tf 0.92 0.91 0.86 rg 1 0 0 1 48 716 Tm (${pdfText(property)}) Tj ET`,
    "BT /F2 24 Tf 0.08 0.22 0.16 rg 1 0 0 1 48 602 Tm (SAMPLE INVOICE) Tj ET",
    "BT /F2 11 Tf 0.55 0.35 0.10 rg 1 0 0 1 48 578 Tm (SAMPLE ONLY - NOT A TAX INVOICE) Tj ET",
    `BT /F1 11 Tf 0.20 0.24 0.21 rg 1 0 0 1 48 536 Tm (Sample number: SAMPLE-${pdfText(booking.booking_reference)}) Tj ET`,
    `BT /F1 11 Tf 0.20 0.24 0.21 rg 1 0 0 1 48 516 Tm (Issued: ${pdfText(issuedOn)}) Tj ET`,
    "0.82 0.82 0.78 RG 0.7 w 48 492 m 564 492 l S",
    "BT /F2 12 Tf 0.08 0.22 0.16 rg 1 0 0 1 48 466 Tm (GUEST AND STAY DETAILS) Tj ET",
    `BT /F1 11 Tf 0.20 0.24 0.21 rg 1 0 0 1 48 438 Tm (Guest: ${pdfText(booking.guest_name)}) Tj ET`,
    `BT /F1 11 Tf 0.20 0.24 0.21 rg 1 0 0 1 48 416 Tm (Booking reference: ${pdfText(booking.booking_reference)}) Tj ET`,
    `BT /F1 11 Tf 0.20 0.24 0.21 rg 1 0 0 1 48 394 Tm (Room: ${pdfText(booking.room_name)}) Tj ET`,
    `BT /F1 11 Tf 0.20 0.24 0.21 rg 1 0 0 1 48 372 Tm (Check-in: ${pdfText(formatDate(booking.check_in))}) Tj ET`,
    `BT /F1 11 Tf 0.20 0.24 0.21 rg 1 0 0 1 48 350 Tm (Check-out: ${pdfText(formatDate(booking.check_out))}) Tj ET`,
    `BT /F1 11 Tf 0.20 0.24 0.21 rg 1 0 0 1 48 328 Tm (Guests: ${pdfText(guestCount)}) Tj ET`,
    `BT /F1 11 Tf 0.20 0.24 0.21 rg 1 0 0 1 48 306 Tm (Payment status: ${pdfText(booking.payment_status.replaceAll("_", " "))}) Tj ET`,
    "0.82 0.82 0.78 RG 0.7 w 48 278 m 564 278 l S",
    "BT /F2 12 Tf 0.08 0.22 0.16 rg 1 0 0 1 48 250 Tm (BOOKING AMOUNT - SAMPLE) Tj ET",
    `BT /F2 18 Tf 0.08 0.22 0.16 rg 1 0 0 1 48 216 Tm (${pdfText(formatAmount(booking.total_amount_paise))}) Tj ET`,
    "BT /F1 10 Tf 0.35 0.37 0.34 rg 1 0 0 1 48 174 Tm (This demonstration document uses booking details and does not replace an issued invoice.) Tj ET",
    "BT /F1 10 Tf 0.35 0.37 0.34 rg 1 0 0 1 48 158 Tm (Taxes and payment receipts are not represented by this sample.) Tj ET",
  ].join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${Buffer.byteLength(lines, "ascii")} >>\nstream\n${lines}\nendstream`,
  ];
  let document = "%PDF-1.4\n";
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(document, "ascii"));
    document += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }

  const crossReferenceOffset = Buffer.byteLength(document, "ascii");
  document += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  document += offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  document += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${crossReferenceOffset}\n%%EOF`;
  return document;
}

export async function GET(request: Request) {
  const session = await getCustomerSession();
  if (!session) return Response.json({ error: "Sign in to download a sample invoice." }, { status: 401 });

  const bookingId = new URL(request.url).searchParams.get("bookingId");
  let booking = SAMPLE_BOOKING;

  if (bookingId) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bookingId)) {
      return Response.json({ error: "Booking not found." }, { status: 404 });
    }

    const { data, error } = await session.client.database
      .from("hotel_bookings")
      .select("booking_reference, property_slug, room_name, guest_name, check_in, check_out, adults, children, payment_status, total_amount_paise")
      .eq("id", bookingId)
      .limit(1);

    if (error) throw new Error(`Unable to load booking for sample invoice: ${error.message}`);
    const customerBooking = ((data ?? []) as BookingInvoiceSource[])[0];
    if (!customerBooking) return Response.json({ error: "Booking not found." }, { status: 404 });
    booking = customerBooking;
  }

  const pdf = new TextEncoder().encode(createSampleInvoicePdf(booking));
  const fileReference = booking.booking_reference.replace(/[^a-z0-9-]/gi, "-").slice(0, 80);
  return new Response(pdf, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="sample-invoice-${fileReference}.pdf"`,
      "Content-Length": String(pdf.byteLength),
      "Content-Type": "application/pdf",
    },
  });
}
