import { createAdminClient } from "@insforge/sdk";
import { NextResponse, type NextRequest } from "next/server";
import { hashPhoneForRateLimit } from "@/app/lib/phone-session";
import { assertSmsOtpConfigured, getSmsOtpProvider, SmsOtpError } from "@/app/lib/sms-otp";
import { normalizePhoneNumber } from "@/app/lib/phone";

export const runtime = "nodejs";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 1024) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawPhone = body && typeof body === "object" && "phone" in body
    ? (body as { phone?: unknown }).phone
    : null;
  if (typeof rawPhone !== "string") {
    return NextResponse.json({ error: "Enter a valid mobile number." }, { status: 400 });
  }
  const phone = normalizePhoneNumber(rawPhone);
  if (!phone) {
    return NextResponse.json({ error: "Enter a valid mobile number, including a country code." }, { status: 400 });
  }

  let smsProvider;
  try {
    assertSmsOtpConfigured();
    smsProvider = getSmsOtpProvider();
  } catch (error) {
    if (error instanceof SmsOtpError && error.kind === "configuration") {
      return NextResponse.json(
        { error: "Mobile OTP is not configured. Add the MSG91 Auth Key and DLT template ID to the server environment, then restart the app." },
        { status: 503 },
      );
    }
    throw error;
  }

  const limiter = createAdminClient({
    baseUrl: requiredEnv("INSFORGE_URL"),
    apiKey: requiredEnv("INSFORGE_API_KEY"),
  });
  const { data: allowed, error: limitError } = await limiter.database.rpc(
    "consume_phone_otp_limit",
    { p_phone_hash: hashPhoneForRateLimit(phone) },
  );
  if (limitError) {
    return NextResponse.json({ error: "Phone sign-in is temporarily unavailable." }, { status: 503 });
  }
  if (allowed !== true) {
    return NextResponse.json(
      { error: "Please wait before requesting another code." },
      { status: 429 },
    );
  }

  try {
    await smsProvider.sendCode(phone);
  } catch (error) {
    if (error instanceof SmsOtpError) {
      return NextResponse.json(
        { error: error.kind === "configuration" ? "Phone sign-in is not configured yet." : "We could not send a code. Please try again later." },
        { status: error.kind === "configuration" ? 503 : 502 },
      );
    }
    throw error;
  }

  return NextResponse.json(
    { ok: true, message: "If this number can receive a code, it will arrive shortly." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
