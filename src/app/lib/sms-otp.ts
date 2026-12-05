import "server-only";

import { timingSafeEqual } from "node:crypto";

export class SmsOtpError extends Error {
  constructor(
    message: string,
    readonly kind: "configuration" | "unavailable",
  ) {
    super(message);
  }
}

export interface SmsOtpProvider {
  sendCode(phone: string): Promise<void>;
  verifyCode(phone: string, otp: string): Promise<boolean>;
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new SmsOtpError(`Missing required environment variable: ${name}`, "configuration");
  return value;
}

async function readProviderResponse(response: Response): Promise<{ type?: string }> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new SmsOtpError("The SMS provider returned an invalid response.", "unavailable");
  }
  if (!body || typeof body !== "object") {
    throw new SmsOtpError("The SMS provider returned an invalid response.", "unavailable");
  }
  return body as { type?: string };
}

class Msg91SmsOtpProvider implements SmsOtpProvider {
  async sendCode(phone: string): Promise<void> {
    const authKey = requiredEnv("MSG91_AUTH_KEY");
    const templateId = requiredEnv("MSG91_TEMPLATE_ID");
    const url = new URL("https://control.msg91.com/api/v5/otp");
    url.searchParams.set("template_id", templateId);
    url.searchParams.set("mobile", phone.slice(1));
    url.searchParams.set("otp_length", "6");
    url.searchParams.set("otp_expiry", "5");

    let response: Response;
    try {
      response = await fetch(url, {
        method: "GET",
        headers: { authkey: authKey, accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
    } catch {
      throw new SmsOtpError("The SMS provider is unavailable.", "unavailable");
    }

    const body = await readProviderResponse(response);
    if (!response.ok || body.type !== "success") {
      throw new SmsOtpError("The SMS provider could not send the code.", "unavailable");
    }
  }

  async verifyCode(phone: string, otp: string): Promise<boolean> {
    const authKey = requiredEnv("MSG91_AUTH_KEY");
    const url = new URL("https://control.msg91.com/api/v5/otp/verify");
    url.searchParams.set("mobile", phone.slice(1));
    url.searchParams.set("otp", otp);

    let response: Response;
    try {
      response = await fetch(url, {
        method: "GET",
        headers: { authkey: authKey, accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
    } catch {
      throw new SmsOtpError("The SMS provider is unavailable.", "unavailable");
    }

    const body = await readProviderResponse(response);
    if (!response.ok && response.status >= 500) {
      throw new SmsOtpError("The SMS provider is unavailable.", "unavailable");
    }
    return response.ok && body.type === "success";
  }
}

class MockSmsOtpProvider implements SmsOtpProvider {
  private readonly code = requiredEnv("SMS_OTP_MOCK_CODE");

  async sendCode(): Promise<void> {}

  async verifyCode(_phone: string, otp: string): Promise<boolean> {
    const expected = Buffer.from(this.code);
    const supplied = Buffer.from(otp);
    return expected.length === supplied.length && timingSafeEqual(expected, supplied);
  }
}

export function assertSmsOtpConfigured(): void {
  const provider = process.env.SMS_OTP_PROVIDER ?? "msg91";
  if (provider === "mock") {
    if (process.env.NODE_ENV === "production") {
      throw new SmsOtpError("The mock SMS provider cannot be used in production.", "configuration");
    }
    const code = requiredEnv("SMS_OTP_MOCK_CODE");
    if (!/^\d{6}$/.test(code)) {
      throw new SmsOtpError("SMS_OTP_MOCK_CODE must contain six digits.", "configuration");
    }
    return;
  }
  if (provider !== "msg91") {
    throw new SmsOtpError("SMS_OTP_PROVIDER must be msg91 or mock.", "configuration");
  }
  requiredEnv("MSG91_AUTH_KEY");
  requiredEnv("MSG91_TEMPLATE_ID");
}

export function getSmsOtpProvider(): SmsOtpProvider {
  assertSmsOtpConfigured();
  const provider = process.env.SMS_OTP_PROVIDER ?? "msg91";
  if (provider === "mock") {
    return new MockSmsOtpProvider();
  }
  return new Msg91SmsOtpProvider();
}
