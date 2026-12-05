import "server-only";

import { createClient } from "@insforge/sdk";
import { createServerClient } from "@insforge/sdk/ssr";
import { cookies } from "next/headers";
import type { InsForgeClient } from "@insforge/sdk";
import { verifyPhoneSessionToken } from "@/app/lib/phone-session";

export const PHONE_SESSION_COOKIE = "vaishnavi_phone_session";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

type CustomerSessionBase = {
  client: InsForgeClient;
  label: string;
  name: string | null;
  profile: Record<string, unknown>;
};

export type CustomerSession = CustomerSessionBase & (
  | { userId: string; email: string }
  | { userId: null; email: null }
);

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const cookieStore = await cookies();
  const phoneToken = cookieStore.get(PHONE_SESSION_COOKIE)?.value;

  if (phoneToken) {
    const phoneSession = verifyPhoneSessionToken(phoneToken);
    if (phoneSession) {
      return {
        client: createClient({
          baseUrl: requireEnv("NEXT_PUBLIC_INSFORGE_URL"),
          anonKey: requireEnv("NEXT_PUBLIC_INSFORGE_ANON_KEY"),
          accessToken: phoneToken,
        }),
        label: phoneSession.phone,
        userId: null,
        email: null,
        name: null,
        profile: {},
      };
    }
  }

  const client = createServerClient({
    baseUrl: requireEnv("NEXT_PUBLIC_INSFORGE_URL"),
    anonKey: requireEnv("NEXT_PUBLIC_INSFORGE_ANON_KEY"),
    cookies: cookieStore,
  });
  const { data, error } = await client.auth.getCurrentUser();
  if (error) throw new Error(`Unable to validate customer session: ${error.message}`);
  if (!data?.user) return null;
  const profile = data.user.profile ?? {};
  const name = typeof profile.name === "string" ? profile.name.trim() : "";

  return {
    client,
    label: data.user.email ?? "your account",
    userId: data.user.id,
    email: data.user.email,
    name: name || null,
    profile,
  };
}

export async function getCustomerVerifiedPhone(session: CustomerSession): Promise<string | null> {
  if (!session.userId) return null;

  const { data, error } = await session.client.database
    .from("hotel_customer_contacts")
    .select("phone_number")
    .eq("user_id", session.userId)
    .limit(1);
  if (error) throw new Error(`Unable to load verified customer contact: ${error.message}`);

  const contacts = (data ?? []) as Array<{ phone_number: string }>;
  return contacts[0]?.phone_number ?? null;
}
