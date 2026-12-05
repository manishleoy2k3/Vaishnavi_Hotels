import { NextResponse, type NextRequest } from "next/server";
import { createPhoneSessionToken } from "@/app/lib/phone-session";
import { PHONE_SESSION_COOKIE } from "@/app/lib/customer-session";
import { getSmsOtpProvider, SmsOtpError } from "@/app/lib/sms-otp";
import { normalizePhoneNumber } from "@/app/lib/phone";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawPhone = body && typeof body === "object" && "phone" in body
    ? (body as { phone?: unknown }).phone
    : null;
  const otp = body && typeof body === "object" && "otp" in body
    ? (body as { otp?: unknown }).otp
    : null;
  if (
    typeof rawPhone !== "string"
    || typeof otp !== "string"
    || !/^\d{6}$/.test(otp)
  ) {
    return NextResponse.json({ error: "Enter a valid mobile number and six-digit code." }, { status: 400 });
  }
  const phone = normalizePhoneNumber(rawPhone);
  if (!phone) {
    return NextResponse.json({ error: "Enter a valid mobile number, including a country code." }, { status: 400 });
  }

  let isVerified: boolean;
  try {
    isVerified = await getSmsOtpProvider().verifyCode(phone, otp);
  } catch (error) {
    if (error instanceof SmsOtpError) {
      return NextResponse.json(
        { error: error.kind === "configuration" ? "Phone sign-in is not configured yet." : "The SMS provider is unavailable. Please try again." },
        { status: error.kind === "configuration" ? 503 : 502 },
      );
    }
    throw error;
  }

  if (!isVerified) {
    return NextResponse.json({ error: "That code is invalid or has expired." }, { status: 401 });
  }

  const response = NextResponse.json(
    { ok: true, message: "You are signed in." },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set(PHONE_SESSION_COOKIE, createPhoneSessionToken(phone), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });
  response.cookies.delete("insforge_access_token");
  response.cookies.delete("insforge_refresh_token");
  response.cookies.delete("insforge_csrf_token");

  return response;
}
