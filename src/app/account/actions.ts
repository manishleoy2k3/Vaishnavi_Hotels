"use server";

import { createAdminClient } from "@insforge/sdk";
import { createAuthActions } from "@insforge/sdk/ssr";
import { cookies } from "next/headers";
import {
  getCustomerSession,
  PHONE_SESSION_COOKIE,
  type CustomerSession,
} from "@/app/lib/customer-session";
import { normalizePhoneNumber } from "@/app/lib/phone";
import { getSmsOtpProvider, SmsOtpError } from "@/app/lib/sms-otp";

export type AuthActionResult = {
  ok: boolean;
  message: string;
};

type EmailCustomerSession = Extract<CustomerSession, { userId: string }>;

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function normalizedEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export async function requestEmailOtp(emailInput: string): Promise<AuthActionResult> {
  const email = normalizedEmail(emailInput);
  if (!email) return { ok: false, message: "Enter a valid email address." };

  const auth = createAuthActions({ cookies: await cookies() });
  const { error } = await auth.signInWithOtp({ email });
  if (error) {
    return { ok: false, message: error.message || "We could not send a code. Please try again." };
  }

  return {
    ok: true,
    message: "If this address can receive a code, it will arrive shortly. Check your inbox.",
  };
}

export async function verifyEmailOtp(
  emailInput: string,
  otpInput: string,
): Promise<AuthActionResult> {
  const email = normalizedEmail(emailInput);
  const otp = otpInput.trim();
  if (!email) return { ok: false, message: "Enter a valid email address." };
  if (!/^\d{6}$/.test(otp)) return { ok: false, message: "Enter the six-digit code." };

  const cookieStore = await cookies();
  const auth = createAuthActions({ cookies: cookieStore });
  const { data, error } = await auth.verifyOtp({ email, otp });
  if (error || !data?.user) {
    return { ok: false, message: error?.message || "That code is invalid or has expired." };
  }

  cookieStore.delete(PHONE_SESSION_COOKIE);
  return { ok: true, message: "You are signed in." };
}

async function verifiedEmailSession(): Promise<EmailCustomerSession | null> {
  const session = await getCustomerSession();
  return session?.userId ? session : null;
}

export async function updateCustomerName(nameInput: string): Promise<AuthActionResult> {
  const name = nameInput.trim();
  if (!name || name.length > 80 || /[\u0000-\u001f\u007f]/.test(name)) {
    return { ok: false, message: "Enter a name of up to 80 characters." };
  }

  const session = await verifiedEmailSession();
  if (!session) return { ok: false, message: "Sign in with your email to update your profile." };

  const { error } = await session.client.auth.setProfile({
    ...session.profile,
    name,
  });
  if (error) return { ok: false, message: error.message || "We could not save your name." };
  return { ok: true, message: "Your name has been saved." };
}

export async function verifyAndSaveCustomerPhone(
  phoneInput: string,
  otpInput: string,
): Promise<AuthActionResult> {
  const phone = normalizePhoneNumber(phoneInput);
  const otp = otpInput.trim();
  if (!phone) return { ok: false, message: "Enter a valid mobile number, including its country code." };
  if (!/^\d{6}$/.test(otp)) return { ok: false, message: "Enter the six-digit code." };

  const session = await verifiedEmailSession();
  if (!session) return { ok: false, message: "Sign in with your email to update your mobile number." };

  let verified: boolean;
  try {
    verified = await getSmsOtpProvider().verifyCode(phone, otp);
  } catch (error) {
    if (error instanceof SmsOtpError) {
      return {
        ok: false,
        message: error.kind === "configuration"
          ? "Mobile verification is not configured yet."
          : "The SMS service is unavailable. Please try again.",
      };
    }
    throw error;
  }
  if (!verified) return { ok: false, message: "That code is invalid or has expired." };

  const admin = createAdminClient({
    baseUrl: requiredEnv("INSFORGE_URL"),
    apiKey: requiredEnv("INSFORGE_API_KEY"),
  });
  const { data, error } = await admin.database.rpc("save_verified_customer_phone", {
    p_user_id: session.userId,
    p_phone_number: phone,
  });
  if (error) return { ok: false, message: error.message || "We could not save your mobile number." };
  if (data !== true) return { ok: false, message: "The verified mobile number could not be saved." };
  return { ok: true, message: "Your verified mobile number has been saved." };
}

export type NotificationPreferences = {
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
  whatsappMarketing: boolean;
};

export async function updateNotificationPreferences(
  preferences: NotificationPreferences,
): Promise<AuthActionResult> {
  if (
    typeof preferences?.email !== "boolean"
    || typeof preferences.sms !== "boolean"
    || typeof preferences.whatsapp !== "boolean"
    || typeof preferences.whatsappMarketing !== "boolean"
  ) {
    return { ok: false, message: "Choose a valid notification preference for each channel." };
  }

  const session = await verifiedEmailSession();
  if (!session) return { ok: false, message: "Sign in with your email to update preferences." };
  if (preferences.sms || preferences.whatsapp || preferences.whatsappMarketing) {
    const { data, error } = await session.client.database
      .from("hotel_customer_contacts")
      .select("phone_number")
      .eq("user_id", session.userId)
      .limit(1);
    if (error) return { ok: false, message: "We could not confirm your verified mobile number. Please try again." };
    if (!data?.length) {
      return { ok: false, message: "Verify a mobile number in your profile before enabling SMS or WhatsApp." };
    }
  }

  const existingPreferences = session.profile.notification_preferences
    && typeof session.profile.notification_preferences === "object"
    ? session.profile.notification_preferences as Record<string, unknown>
    : {};
  const wasMarketingOptedIn = existingPreferences.whatsappMarketing === true;
  const existingConsentAt = typeof existingPreferences.whatsappMarketingConsentAt === "string"
    ? existingPreferences.whatsappMarketingConsentAt
    : null;
  const existingOptOutAt = typeof existingPreferences.whatsappMarketingOptOutAt === "string"
    ? existingPreferences.whatsappMarketingOptOutAt
    : null;
  const now = new Date().toISOString();
  const { error } = await session.client.auth.setProfile({
    ...session.profile,
    notification_preferences: {
      ...preferences,
      whatsappMarketingConsentAt: preferences.whatsappMarketing
        ? existingConsentAt ?? now
        : null,
      whatsappMarketingOptOutAt: preferences.whatsappMarketing
        ? null
        : wasMarketingOptedIn
          ? now
          : existingOptOutAt,
    },
  });
  if (error) return { ok: false, message: error.message || "We could not save your preferences." };
  return { ok: true, message: "Your notification preferences have been saved." };
}

export async function signOutCustomer(): Promise<void> {
  const cookieStore = await cookies();
  let signOutError: string | null = null;
  if (cookieStore.get("insforge_access_token")?.value || cookieStore.get("insforge_refresh_token")?.value) {
    const auth = createAuthActions({ cookies: cookieStore });
    const { error } = await auth.signOut();
    signOutError = error?.message ?? null;
  }
  cookieStore.delete(PHONE_SESSION_COOKIE);
  if (signOutError) throw new Error(`Unable to sign out: ${signOutError}`);
}
