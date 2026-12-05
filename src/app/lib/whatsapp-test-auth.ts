import "server-only";
import { timingSafeEqual } from "node:crypto";

export function authorizeWhatsAppTestRequest(request: Request): boolean | null {
  const expectedSecret = process.env.WHATSAPP_TEST_SECRET;
  if (!expectedSecret || expectedSecret.length < 32) return null;

  const match = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") ?? "");
  if (!match) return false;

  const expected = Buffer.from(expectedSecret);
  const supplied = Buffer.from(match[1]);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}