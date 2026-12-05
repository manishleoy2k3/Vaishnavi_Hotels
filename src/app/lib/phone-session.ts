import { createHmac, timingSafeEqual } from "node:crypto";

const ISSUER = "vaishnavi-hotels-phone-otp";
const AUDIENCE = "insforge-api";
const SESSION_LIFETIME_SECONDS = 60 * 60;

export type PhoneSession = {
  sub: string;
  phone: string;
  role: "authenticated";
  aud: typeof AUDIENCE;
  iss: typeof ISSUER;
  iat: number;
  exp: number;
};

function isPhoneSession(value: unknown, now: number): value is PhoneSession {
  if (!value || typeof value !== "object") return false;
  const claims = value as Record<string, unknown>;
  const currentTime = Math.floor(now / 1000);
  return (
    typeof claims.phone === "string"
    && /^\+[1-9]\d{7,14}$/.test(claims.phone)
    && claims.sub === `phone:${claims.phone}`
    && claims.role === "authenticated"
    && claims.aud === AUDIENCE
    && claims.iss === ISSUER
    && typeof claims.exp === "number"
    && claims.exp > currentTime
    && typeof claims.iat === "number"
    && claims.iat <= currentTime
  );
}

function requireSecret(): string {
  const secret = process.env.INSFORGE_JWT_SECRET;
  if (!secret) {
    throw new Error("Missing required environment variable: INSFORGE_JWT_SECRET");
  }
  return secret;
}

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

export function createPhoneSessionToken(phone: string, now = Date.now()): string {
  const issuedAt = Math.floor(now / 1000);
  const payload: PhoneSession = {
    sub: `phone:${phone}`,
    phone,
    role: "authenticated",
    aud: AUDIENCE,
    iss: ISSUER,
    iat: issuedAt,
    exp: issuedAt + SESSION_LIFETIME_SECONDS,
  };
  const message = `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}`;
  const signature = createHmac("sha256", requireSecret()).update(message).digest("base64url");
  return `${message}.${signature}`;
}

export function verifyPhoneSessionToken(token: string, now = Date.now()): PhoneSession | null {
  const [header, payload, signature, extra] = token.split(".");
  if (!header || !payload || !signature || extra) return null;

  const message = `${header}.${payload}`;
  const expected = createHmac("sha256", requireSecret()).update(message).digest();
  let supplied: Buffer;
  try {
    supplied = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  return isPhoneSession(decoded, now) ? decoded : null;
}

export function hashPhoneForRateLimit(phone: string): string {
  const secret = process.env.OTP_RATE_LIMIT_SECRET;
  if (!secret) {
    throw new Error("Missing required environment variable: OTP_RATE_LIMIT_SECRET");
  }
  return createHmac("sha256", secret).update(phone).digest("hex");
}
